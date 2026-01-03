class AIController {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.conversationHistory = [];
        this.systemPrompt = CONFIG.systemPrompt;
    }

    setApiKey(apiKey) {
        this.apiKey = apiKey;
    }

    setSystemPrompt(prompt) {
        this.systemPrompt = prompt;
    }

    getConversationHistory() {
        return this.conversationHistory;
    }

    clearConversation() {
        this.conversationHistory = [];
    }

    addMessage(role, content) {
        this.conversationHistory.push({ role, content });

        if (this.conversationHistory.length > 20) {
            this.conversationHistory = this.conversationHistory.slice(-20);
        }

        storage.saveConversationHistory(this.conversationHistory);
    }

    async sendMessage(userMessage, onStreamChunk) {
        if (!this.apiKey) {
            throw new Error('API Key not set');
        }

        this.addMessage('user', userMessage);

        const messages = [
            { role: 'system', content: this.systemPrompt },
            ...this.conversationHistory
        ];

        try {
            const response = await fetch(`${CONFIG.glm.apiEndpoint}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({
                    model: CONFIG.glm.model,
                    messages: messages,
                    stream: true,
                    temperature: 0.7,
                    max_tokens: 500
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error?.message || 'API request failed');
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let assistantMessage = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value);
                const lines = chunk.split('\n');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);
                        if (data === '[DONE]') continue;

                        try {
                            const parsed = JSON.parse(data);
                            const content = parsed.choices?.[0]?.delta?.content;
                            if (content) {
                                assistantMessage += content;
                                if (onStreamChunk) {
                                    onStreamChunk(content);
                                }
                            }
                        } catch (e) {
                            console.error('Parse error:', e);
                        }
                    }
                }
            }

            this.addMessage('assistant', assistantMessage);
            return assistantMessage;

        } catch (error) {
            console.error('AI API error:', error);
            throw error;
        }
    }

    parseTranslation(message) {
        const translationMatch = message.match(/\[中文翻译:\s*(.*?)\]/);
        if (translationMatch) {
            const translation = translationMatch[1];
            const englishText = message.replace(translationMatch[0], '').trim();
            return {
                english: englishText,
                chinese: translation
            };
        }
        return {
            english: message,
            chinese: ''
        };
    }
}