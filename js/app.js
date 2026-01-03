class EnglishTutorApp {
    constructor() {
        this.avatarController = null;
        this.aiController = null;
        this.isProcessing = false;
        this.recognition = null;
        this.isRecording = false;

        this.init();
    }

    init() {
        this.initAvatar();
        this.initAI();
        this.bindEvents();
        this.loadSettings();
    }

    initAvatar() {
        this.avatarController = new AvatarController('#avatar-container');

        this.avatarController.on('onConnect', () => {
            this.updateConnectionStatus(true);
            this.hideLoading();
            this.showConnectButton(false);
        });

        this.avatarController.on('onDisconnect', () => {
            this.updateConnectionStatus(false);
            this.showConnectButton(true);
        });

        this.avatarController.on('onStateChange', (state) => {
            console.log('Avatar state:', state);
        });

        this.avatarController.on('onSpeakingStart', () => {
            this.disableInput(true);
        });

        this.avatarController.on('onSpeakingEnd', () => {
            this.disableInput(false);
        });
    }

    initAI() {
        const apiKey = storage.getApiKey();
        this.aiController = new AIController(apiKey);
        const history = storage.getConversationHistory();
        if (history.length > 0) {
            this.aiController.conversationHistory = history;
        }
    }

    bindEvents() {
        document.getElementById('connect-btn').addEventListener('click', () => this.connectAvatar());
        document.getElementById('disconnect-btn').addEventListener('click', () => this.disconnectAvatar());
        document.getElementById('send-btn').addEventListener('click', () => this.sendMessage());
        document.getElementById('message-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        document.getElementById('clear-btn').addEventListener('click', () => this.clearChat());
        document.getElementById('settings-btn').addEventListener('click', () => this.openSettings());
        document.getElementById('close-settings').addEventListener('click', () => this.closeSettings());
        document.getElementById('save-settings').addEventListener('click', () => this.saveSettings());
        document.getElementById('use-test-key').addEventListener('click', () => this.useTestKey());
        document.getElementById('toggle-api-key').addEventListener('click', () => this.toggleApiKeyVisibility());
        document.getElementById('voice-speed').addEventListener('input', (e) => {
            document.querySelector('.range-value').textContent = `${e.target.value}x`;
        });

        document.querySelectorAll('.question-btn').forEach(btn => {
            btn.addEventListener('click', () => this.usePreviewQuestion(btn));
        });

        document.getElementById('history-btn').addEventListener('click', () => this.openHistory());
        document.getElementById('close-history').addEventListener('click', () => this.closeHistory());
        document.getElementById('close-history-btn').addEventListener('click', () => this.closeHistory());
        document.getElementById('export-btn').addEventListener('click', () => this.exportConversation());
    }

    loadSettings() {
        const apiKey = storage.getApiKey();
        const learningLevel = storage.getLearningLevel();
        const voiceSpeed = storage.getVoiceSpeed();

        if (apiKey) {
            document.getElementById('api-key').value = apiKey;
        }

        document.getElementById('learning-level').value = learningLevel;
        document.getElementById('voice-speed').value = voiceSpeed;
        document.querySelector('.range-value').textContent = `${voiceSpeed}x`;
    }

    async connectAvatar() {
        const apiKey = storage.getApiKey();
        if (!apiKey) {
            this.openSettings();
            this.showNotification('请先设置 GLM API KEY', 'error');
            return;
        }

        this.showLoading();
        this.showConnectButton(false);

        try {
            await this.avatarController.init((progress) => {
                this.updateProgress(progress);
            });
        } catch (error) {
            console.error('Connect avatar error:', error);
            this.hideLoading();
            this.showConnectButton(true);
            this.showNotification('连接数字人失败: ' + error.message, 'error');
        }
    }

    async disconnectAvatar() {
        try {
            await this.avatarController.stopSession();
            this.showNotification('已断开数字人连接', 'success');
        } catch (error) {
            console.error('Disconnect avatar error:', error);
            this.showNotification('断开连接失败: ' + error.message, 'error');
        }
    }

    async sendMessage() {
        const input = document.getElementById('message-input');
        const message = input.value.trim();

        if (!message || this.isProcessing) return;

        this.isProcessing = true;
        input.value = '';

        this.addMessageToUI('user', message);

        try {
            let fullResponse = '';

            const aiMessageElement = this.addMessageToUI('ai', '');

            await this.aiController.sendMessage(message, (chunk) => {
                fullResponse += chunk;
                this.updateAIMessage(aiMessageElement, fullResponse);
            });

            const parsed = this.aiController.parseTranslation(fullResponse);

            this.updateAIMessageWithTranslation(aiMessageElement, parsed.english, parsed.chinese);

            if (parsed.english) {
                await this.avatarController.speak(parsed.english);
            }

        } catch (error) {
            console.error('Send message error:', error);
            this.showNotification('发送消息失败: ' + error.message, 'error');
            this.addMessageToUI('ai', 'Sorry, I encountered an error. Please try again.');
        } finally {
            this.isProcessing = false;
        }
    }

    addMessageToUI(role, content) {
        const chatHistory = document.getElementById('chat-history');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message-bubble ${role}-message`;

        const avatarIcon = document.createElement('div');
        avatarIcon.className = 'avatar-icon';
        avatarIcon.innerHTML = role === 'ai' ? '<i class="fas fa-robot"></i>' : '<i class="fas fa-user"></i>';

        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';

        if (content) {
            const p = document.createElement('p');
            p.textContent = content;
            messageContent.appendChild(p);
        }

        messageDiv.appendChild(avatarIcon);
        messageDiv.appendChild(messageContent);

        chatHistory.appendChild(messageDiv);
        chatHistory.scrollTop = chatHistory.scrollHeight;

        return messageContent;
    }

    updateAIMessage(element, content) {
        const p = element.querySelector('p');
        if (p) {
            p.textContent = content;
        }
    }

    updateAIMessageWithTranslation(element, english, chinese) {
        let p = element.querySelector('p');
        if (!p) {
            p = document.createElement('p');
            element.appendChild(p);
        }
        p.textContent = english;

        if (chinese) {
            let translation = element.querySelector('.translation');
            if (!translation) {
                translation = document.createElement('p');
                translation.className = 'translation';
                element.appendChild(translation);
            }
            translation.textContent = chinese;
        }
    }

    clearChat() {
        document.getElementById('chat-history').innerHTML = `
            <div class="welcome-message">
                <div class="message-bubble ai-message">
                    <div class="avatar-icon">
                        <i class="fas fa-robot"></i>
                    </div>
                    <div class="message-content">
                        <p>Hello! Welcome to your AI English Tutor. I'm here to help you practice your English speaking skills. Let's start by introducing ourselves!</p>
                        <p class="translation">你好！欢迎来到AI英语口语陪练。我来帮助你练习英语口语。让我们先做个自我介绍吧！</p>
                    </div>
                </div>
            </div>
        `;
        this.aiController.clearConversation();
        storage.saveConversationHistory([]);
        this.showNotification('对话已清空', 'success');
    }

    openSettings() {
        document.getElementById('settings-modal').classList.add('active');
    }

    closeSettings() {
        document.getElementById('settings-modal').classList.remove('active');
    }

    saveSettings() {
        const apiKey = document.getElementById('api-key').value.trim();
        const learningLevel = document.getElementById('learning-level').value;
        const voiceSpeed = document.getElementById('voice-speed').value;

        if (apiKey) {
            storage.saveApiKey(apiKey);
            this.aiController.setApiKey(apiKey);
        }

        storage.saveLearningLevel(learningLevel);
        storage.saveVoiceSpeed(voiceSpeed);

        this.closeSettings();
        this.showNotification('设置已保存', 'success');
    }

    useTestKey() {
        document.getElementById('api-key').value = CONFIG.glm.testApiKey;
    }

    toggleApiKeyVisibility() {
        const input = document.getElementById('api-key');
        const icon = document.querySelector('#toggle-api-key i');

        if (input.type === 'password') {
            input.type = 'text';
            icon.className = 'fas fa-eye-slash';
        } else {
            input.type = 'password';
            icon.className = 'fas fa-eye';
        }
    }

    updateConnectionStatus(connected) {
        const statusDot = document.getElementById('status-dot');
        const statusText = document.getElementById('status-text');

        if (connected) {
            statusDot.classList.add('online');
            statusText.textContent = '在线';
        } else {
            statusDot.classList.remove('online');
            statusText.textContent = '离线';
        }
    }

    showConnectButton(show) {
        const connectBtn = document.getElementById('connect-btn');
        const disconnectBtn = document.getElementById('disconnect-btn');

        if (show) {
            connectBtn.style.display = 'flex';
            disconnectBtn.style.display = 'none';
        } else {
            connectBtn.style.display = 'none';
            disconnectBtn.style.display = 'flex';
        }
    }

    showLoading(message) {
        const loadingIndicator = document.getElementById('loading-indicator');
        loadingIndicator.style.display = 'block';

        const loadingText = loadingIndicator.querySelector('.loading-text');
        if (loadingText && message) {
            loadingText.textContent = message;
        }

        document.getElementById('avatar-placeholder').style.display = 'none';
        document.getElementById('progress').style.width = '0%';
    }

    hideLoading() {
        document.getElementById('loading-indicator').style.display = 'none';
    }

    updateProgress(progress) {
        document.getElementById('progress').style.width = `${progress}%`;
    }

    disableInput(disabled) {
        document.getElementById('message-input').disabled = disabled;
        document.getElementById('send-btn').disabled = disabled;
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;

        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 25px;
            background: ${type === 'success' ? '#4caf50' : type === 'error' ? '#f44336' : '#2196f3'};
            color: white;
            border-radius: 10px;
            box-shadow: 0 5px 20px rgba(0, 0, 0, 0.3);
            display: flex;
            align-items: center;
            gap: 10px;
            z-index: 10000;
            animation: slideIn 0.3s ease;
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    usePreviewQuestion(btn) {
        const question = btn.getAttribute('data-question');
        document.getElementById('message-input').value = question;
        document.getElementById('message-input').focus();
        this.showNotification('话题已加载到输入框', 'info');
    }

    openHistory() {
        const history = this.aiController.getConversationHistory();
        const historyList = document.getElementById('history-list');

        if (history.length === 0) {
            historyList.innerHTML = `
                <div class="empty-history">
                    <i class="fas fa-comments"></i>
                    <p>暂无对话记录</p>
                </div>
            `;
        } else {
            historyList.innerHTML = '';
            history.forEach((item, index) => {
                const historyItem = document.createElement('div');
                historyItem.className = 'history-item';

                const isUser = item.role === 'user';
                const roleLabel = isUser ? '用户' : 'AI';
                const roleClass = isUser ? 'user' : 'ai';
                const timestamp = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });

                const parsed = this.aiController.parseTranslation(item.content);
                const content = parsed.english || item.content;
                const translation = parsed.chinese;

                historyItem.innerHTML = `
                    <div class="history-header">
                        <span class="history-role ${roleClass}">${roleLabel}</span>
                        <span class="history-time">${timestamp}</span>
                    </div>
                    <div class="history-content">${content}</div>
                    ${translation ? `<div class="history-translation">${translation}</div>` : ''}
                `;

                historyList.appendChild(historyItem);
            });
        }

        document.getElementById('history-modal').classList.add('active');
    }

    closeHistory() {
        document.getElementById('history-modal').classList.remove('active');
    }

    exportConversation() {
        const history = this.aiController.getConversationHistory();

        if (history.length === 0) {
            this.showNotification('暂无对话记录可导出', 'error');
            return;
        }

        let exportText = '=== AI英语口语陪练对话记录 ===\n';
        exportText += `导出时间: ${new Date().toLocaleString('zh-CN')}\n\n`;

        history.forEach((item, index) => {
            const isUser = item.role === 'user';
            const role = isUser ? '用户' : 'AI';
            const parsed = this.aiController.parseTranslation(item.content);
            const content = parsed.english || item.content;
            const translation = parsed.chinese;

            exportText += `[${role}]\n`;
            exportText += `${content}\n`;
            if (translation) {
                exportText += `[中文翻译] ${translation}\n`;
            }
            exportText += '\n' + '-'.repeat(50) + '\n\n';
        });

        const blob = new Blob([exportText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `对话记录_${new Date().toISOString().slice(0, 10)}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        this.showNotification('对话记录已导出', 'success');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new EnglishTutorApp();
});