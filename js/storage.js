class StorageManager {
    constructor() {
        this.prefix = 'english_tutor_';
    }

    set(key, value) {
        try {
            const serialized = JSON.stringify(value);
            localStorage.setItem(this.prefix + key, serialized);
            return true;
        } catch (error) {
            console.error('Storage save error:', error);
            return false;
        }
    }

    get(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(this.prefix + key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.error('Storage read error:', error);
            return defaultValue;
        }
    }

    remove(key) {
        try {
            localStorage.removeItem(this.prefix + key);
            return true;
        } catch (error) {
            console.error('Storage remove error:', error);
            return false;
        }
    }

    clear() {
        try {
            const keys = Object.keys(localStorage);
            keys.forEach(key => {
                if (key.startsWith(this.prefix)) {
                    localStorage.removeItem(key);
                }
            });
            return true;
        } catch (error) {
            console.error('Storage clear error:', error);
            return false;
        }
    }

    saveApiKey(apiKey) {
        return this.set(CONFIG.storage.keys.glmApiKey, apiKey);
    }

    getApiKey() {
        return this.get(CONFIG.storage.keys.glmApiKey, '');
    }

    saveConversationHistory(history) {
        return this.set(CONFIG.storage.keys.conversationHistory, history);
    }

    getConversationHistory() {
        return this.get(CONFIG.storage.keys.conversationHistory, []);
    }

    saveLearningLevel(level) {
        return this.set(CONFIG.storage.keys.learningLevel, level);
    }

    getLearningLevel() {
        return this.get(CONFIG.storage.keys.learningLevel, 'beginner');
    }

    saveVoiceSpeed(speed) {
        return this.set(CONFIG.storage.keys.voiceSpeed, speed);
    }

    getVoiceSpeed() {
        return this.get(CONFIG.storage.keys.voiceSpeed, 1.0);
    }

    saveAvatarConnected(connected) {
        return this.set(CONFIG.storage.keys.avatarConnected, connected);
    }

    getAvatarConnected() {
        return this.get(CONFIG.storage.keys.avatarConnected, false);
    }
}

const storage = new StorageManager();