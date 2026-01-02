/**
 * Privacy Manager Module - Main Entry Point
 * 隐私管理器模块 - 主入口文件
 * 
 * 基于WhatsUp原版的Privacy功能一比一复刻
 * 使用简化的实现，直接整合到模块中
 */

/**
 * Simple Privacy Manager - 直接整合版本
 * 基于原版实现的简化隐私管理器
 */
window.SimplePrivacyManager = {
    isInitialized: false,
    
    // 初始化
    async init() {
        if (this.isInitialized) {
            return;
        }

        try {
            
            // 加载核心功能
            if (window.SimplePrivacyCore) {
            }
            
            // 加载模态框组件
            if (window.SimplePrivacyModal) {
            }
            
            this.isInitialized = true;
            
            // 触发初始化完成事件
            document.dispatchEvent(new CustomEvent('privacyManagerReady', {
                detail: { manager: this }
            }));
            
        } catch (error) {
            console.error('❌ Failed to initialize Simple Privacy Manager:', error);
            throw error;
        }
    },
    
    // 显示隐私设置
    show() {
        if (!this.isInitialized) {
            console.warn('Privacy Manager not initialized, initializing now...');
            this.init();
        }
        
        if (window.SimplePrivacyModal) {
            window.SimplePrivacyModal.showPrivacyModal();
        } else {
            console.error('SimplePrivacyModal not available');
        }
    },
    
    // 显示隐私设置模态框（别名）
    showPrivacyModal() {
        this.show();
    },
    
    // 获取当前设置
    getSettings() {
        return {
            blurRecentMessages: localStorage.getItem("blurrecentmsgs") === "true",
            blurContactNames: localStorage.getItem("blurcontactnames") === "true",
            blurContactPhotos: localStorage.getItem("blurcontactphotos") === "true",
            blurMessages: localStorage.getItem("blurmessages") === "true",
            hideOnlineStatus: localStorage.getItem("esconderonline") === "true",
            hideTypingStatus: localStorage.getItem("esconderescrevendo") === "true",
            hideReadReceipts: localStorage.getItem("habilitatickazul") === "true",
            hideAudioListened: localStorage.getItem("escondeouviuaudio") === "true",
            disableStatusViewed: localStorage.getItem("desabilitaviustatus") === "true",
            contactOnlineNotify: localStorage.getItem("contactonlinenotify") === "true",
            specificContactNotify: localStorage.getItem("specificcontactnotify") === "true"
        };
    },
    
    // 更新设置
    async updateSettings(settings) {
        for (const [key, value] of Object.entries(settings)) {
            switch (key) {
                case 'blurRecentMessages':
                    localStorage.setItem("blurrecentmsgs", value.toString());
                    window.SimplePrivacyCore?.applyBlurRecentMessages(value);
                    break;
                case 'blurContactNames':
                    localStorage.setItem("blurcontactnames", value.toString());
                    window.SimplePrivacyCore?.applyBlurContactNames(value);
                    break;
                case 'blurContactPhotos':
                    localStorage.setItem("blurcontactphotos", value.toString());
                    window.SimplePrivacyCore?.applyBlurContactPhotos(value);
                    break;
                case 'blurMessages':
                    localStorage.setItem("blurmessages", value.toString());
                    window.SimplePrivacyCore?.applyBlurMessages(value);
                    break;
                case 'hideOnlineStatus':
                    localStorage.setItem("esconderonline", value.toString());
                    if (window.WUPE && window.WUPE.priv) {
                        window.WUPE.priv.online(value);
                    }
                    break;
                case 'hideTypingStatus':
                    localStorage.setItem("esconderescrevendo", value.toString());
                    if (window.WUPE && window.WUPE.priv) {
                        window.WUPE.priv.digitando(value);
                    }
                    break;
                case 'hideReadReceipts':
                    localStorage.setItem("habilitatickazul", value.toString());
                    if (window.WUPE && window.WUPE.priv) {
                        window.WUPE.priv.visualizou(value);
                    }
                    break;
                case 'hideAudioListened':
                    localStorage.setItem("escondeouviuaudio", value.toString());
                    if (window.WUPE && window.WUPE.priv) {
                        window.WUPE.priv.ouvindo(value);
                    }
                    break;
                case 'disableStatusViewed':
                    localStorage.setItem("desabilitaviustatus", value.toString());
                    if (window.WUPE && window.WUPE.priv) {
                        window.WUPE.priv.viustatus(value);
                    }
                    break;
                case 'contactOnlineNotify':
                    localStorage.setItem("contactonlinenotify", value.toString());
                    if (window.SimplePrivacyCore) {
                        window.SimplePrivacyCore.enableContactOnlineNotify(value);
                    }
                    break;
                case 'specificContactNotify':
                    localStorage.setItem("specificcontactnotify", value.toString());
                    if (window.SimplePrivacyCore) {
                        const specificContacts = window.SimplePrivacyModal?.getSelectedSpecificContacts() || [];
                        window.SimplePrivacyCore.enableSpecificContactNotify(value, specificContacts);
                    }
                    break;
            }
        }
    },
    
    // 重置设置
    resetSettings() {
        if (window.SimplePrivacyCore) {
            window.SimplePrivacyCore.resetAllSettings();
        }
    },
    
    // 销毁
    destroy() {
        this.isInitialized = false;
        console.log('Simple Privacy Manager destroyed');
    }
};

// 自动初始化
window.SimplePrivacyManager.init();
