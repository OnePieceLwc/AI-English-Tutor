class AvatarController {
    constructor(containerId) {
        this.containerId = containerId;
        this.avatar = null;
        this.isConnected = false;
        this.isSpeaking = false;
        this.isListening = false;
        this.isInitializing = false;
        this.initTimeout = null;
        this.retryCount = 0;
        this.maxRetries = 3;

        this.callbacks = {
            onStateChange: null,
            onStatusChange: null,
            onConnect: null,
            onDisconnect: null,
            onSpeakingStart: null,
            onSpeakingEnd: null,
            onError: null,
            onVoiceStateChange: null
        };
    }

    init(onDownloadProgress) {
        return new Promise(async (resolve, reject) => {
            if (this.isInitializing) {
                reject(new Error('Avatar is already initializing'));
                return;
            }

            if (this.isConnected && this.avatar) {
                console.warn('Avatar already connected, skipping initialization');
                resolve();
                return;
            }

            this.isInitializing = true;
            const timeoutId = setTimeout(() => {
                if (this.isInitializing) {
                    this.isInitializing = false;
                    this.cleanup();
                    reject(new Error('Avatar initialization timeout (30 seconds)'));
                }
            }, 30000);

            try {
                const containerId = this.containerId.startsWith('#') ? this.containerId.substring(1) : this.containerId;
                const container = document.getElementById(containerId);
                if (!container) {
                    throw new Error('Avatar container not found: ' + containerId);
                }

                container.innerHTML = '';

                this.avatar = new XmovAvatar({
                    containerId: this.containerId,
                    appId: CONFIG.avatar.appId,
                    appSecret: CONFIG.avatar.appSecret,
                    gatewayServer: CONFIG.avatar.gatewayServer,
                    onStateChange: (state) => this.handleStateChange(state),
                    onStatusChange: (status) => this.handleStatusChange(status),
                    onMessage: (message) => this.handleMessage(message),
                    onVoiceStateChange: (status) => this.handleVoiceStateChange(status),
                    enableLogger: true
                });

                await this.avatar.init({
                    onDownloadProgress: (progress) => {
                        if (onDownloadProgress) {
                            onDownloadProgress(progress);
                        }
                    }
                });

                clearTimeout(timeoutId);
                this.isConnected = true;
                this.isInitializing = false;
                this.retryCount = 0;

                if (this.callbacks.onConnect) {
                    this.callbacks.onConnect();
                }
                resolve();
            } catch (error) {
                clearTimeout(timeoutId);
                this.isInitializing = false;
                this.isConnected = false;
                console.error('Avatar initialization error:', error);

                if (this.retryCount < this.maxRetries) {
                    this.retryCount++;
                    console.log(`Retrying avatar initialization (attempt ${this.retryCount}/${this.maxRetries})`);
                    await new Promise(resolve => setTimeout(resolve, 2000));
                    try {
                        await this.init(onDownloadProgress);
                        resolve();
                        return;
                    } catch (retryError) {
                        console.error('Retry failed:', retryError);
                    }
                }

                this.cleanup();
                reject(error);
            }
        });
    }

    speak(text) {
        return new Promise(async (resolve, reject) => {
            if (!this.isConnected || !this.avatar) {
                reject(new Error('Avatar not connected'));
                return;
            }

            try {
                this.isSpeaking = true;
                if (this.callbacks.onSpeakingStart) {
                    this.callbacks.onSpeakingStart();
                }

                await this.avatar.speak(text);

                resolve();
            } catch (error) {
                console.error('Avatar speak error:', error);
                this.isSpeaking = false;
                reject(error);
            }
        });
    }

    stopSession() {
        return new Promise(async (resolve, reject) => {
            try {
                if (this.avatar) {
                    try {
                        if (typeof this.avatar.disconnect === 'function') {
                            await this.avatar.disconnect();
                        } else if (typeof this.avatar.destroy === 'function') {
                            await this.avatar.destroy();
                        } else if (typeof this.avatar.stop === 'function') {
                            await this.avatar.stop();
                        } else if (typeof this.avatar.close === 'function') {
                            await this.avatar.close();
                        } else {
                            console.warn('No disconnect method found, clearing avatar instance');
                        }
                    } catch (disconnectError) {
                        console.error('Disconnect method error:', disconnectError);
                    }
                }

                this.cleanup();

                if (this.callbacks.onDisconnect) {
                    this.callbacks.onDisconnect();
                }
                resolve();
            } catch (error) {
                console.error('Avatar stop session error:', error);
                this.cleanup();
                resolve();
            }
        });
    }

    cleanup() {
        const containerId = this.containerId.startsWith('#') ? this.containerId.substring(1) : this.containerId;
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = '';
        }

        this.avatar = null;
        this.isConnected = false;
        this.isSpeaking = false;
        this.isListening = false;
        this.isInitializing = false;
        this.retryCount = 0;
    }

    handleStateChange(state) {
        console.log('Avatar state change:', state);
        if (this.callbacks.onStateChange) {
            this.callbacks.onStateChange(state);
        }
    }

    handleStatusChange(status) {
        console.log('Avatar status change:', status);
        if (this.callbacks.onStatusChange) {
            this.callbacks.onStatusChange(status);
        }
    }

    handleMessage(message) {
        console.log('Avatar message:', message);
    }

    handleVoiceStateChange(status) {
        console.log('Avatar voice state:', status);
        if (this.callbacks.onVoiceStateChange) {
            this.callbacks.onVoiceStateChange(status);
        }
        
        if (status === 'start') {
            this.isSpeaking = true;
        } else if (status === 'end') {
            this.isSpeaking = false;
            if (this.callbacks.onSpeakingEnd) {
                this.callbacks.onSpeakingEnd();
            }
        }
    }

    on(event, callback) {
        if (this.callbacks.hasOwnProperty(event)) {
            this.callbacks[event] = callback;
        }
    }

    getStatus() {
        return {
            isConnected: this.isConnected,
            isSpeaking: this.isSpeaking,
            isListening: this.isListening
        };
    }
}