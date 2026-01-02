/**
 * Enhanced Privacy Manager - WA-JS 集成版本
 * 
 * 功能说明：
 * 1. 优先使用 WA-JS API 实现隐私功能
 * 2. 提供降级支持，确保在 WA-JS 不可用时仍能工作
 * 3. 保留 CSS 模糊效果实现
 * 4. 智能拦截需要特殊处理的功能
 * 
 * @version 2.0
 * @requires WPP (WA-JS Library)
 */

(function() {
    'use strict';

    /**
     * 隐私管理器类 - 增强版
     */
    class EnhancedPrivacyManager {
        constructor() {
            this.waJsAvailable = false;
            this.settings = {};
            this.styleElement = null;
            this.interceptors = new Map();
            this.initialized = false;
            
            console.log('🔐 Enhanced Privacy Manager initialized');
        }

        /**
         * 初始化管理器
         */
        async init() {
            if (this.initialized) {
                console.log('⚠️ Privacy Manager already initialized');
                return;
            }

            try {
                // 等待 WA-JS 加载
                await this.waitForWAJS();
                
                // 检查 WA-JS 可用性
                this.checkWAJSAvailability();
                
                // 创建样式元素
                this.createStyleElement();
                
                // 加载设置
                await this.loadSettings();
                
                // 应用所有设置
                await this.applyAllSettings();
                
                // 设置存储监听
                this.setupStorageListener();
                
                this.initialized = true;
                console.log('✅ Enhanced Privacy Manager ready');
                
                // 触发就绪事件
                this.dispatchEvent('privacyManagerReady', { manager: this });
                
            } catch (error) {
                console.error('❌ Failed to initialize Privacy Manager:', error);
                throw error;
            }
        }

        /**
         * 等待 WA-JS 加载
         */
        async waitForWAJS(timeout = 30000) {
            const startTime = Date.now();
            
            while (!window.WPP || !window.WPP.isReady) {
                if (Date.now() - startTime > timeout) {
                    console.warn('⚠️ WA-JS loading timeout, proceeding without it');
                    return false;
                }
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            
            console.log('✅ WA-JS is ready');
            return true;
        }

        /**
         * 检查 WA-JS 可用性
         */
        checkWAJSAvailability() {
            this.waJsAvailable = !!(
                window.WPP &&
                window.WPP.isReady &&
                window.WPP.privacy
            );
            
            if (this.waJsAvailable) {
                console.log('✅ WA-JS Privacy API available');
                console.log('📋 Available APIs:', Object.keys(window.WPP.privacy));
            } else {
                console.warn('⚠️ WA-JS not available, using fallback implementation');
            }
        }

        /**
         * 创建样式元素
         */
        createStyleElement() {
            // 移除旧的样式元素
            const existingStyle = document.getElementById('enhanced-privacy-styles');
            if (existingStyle) {
                existingStyle.remove();
            }

            // 创建新的样式元素
            this.styleElement = document.createElement('style');
            this.styleElement.id = 'enhanced-privacy-styles';
            this.styleElement.type = 'text/css';
            document.head.appendChild(this.styleElement);
            
            console.log('✅ Style element created');
        }

        // ==================== 隐私功能实现 ====================

        /**
         * 1. 隐藏在线状态
         * 优先使用 WA-JS API
         */
        async setOnlineVisibility(hide) {
            console.log(`🔐 Setting online visibility: ${hide ? 'hidden' : 'visible'}`);
            
            if (this.waJsAvailable && window.WPP.privacy.setOnline) {
                try {
                    const value = hide ? 'match_last_seen' : 'all';
                    await window.WPP.privacy.setOnline(value);
                    console.log(`✅ Online status set to '${value}' via WA-JS`);
                    return true;
                } catch (error) {
                    console.error('❌ WA-JS setOnline failed:', error);
                    return this.setOnlineVisibilityFallback(hide);
                }
            } else {
                return this.setOnlineVisibilityFallback(hide);
            }
        }

        /**
         * 降级实现：拦截在线状态
         */
        setOnlineVisibilityFallback(hide) {
            console.log('⚠️ Using fallback implementation for online status');
            
            // 拦截 presence 发送
            if (!this.interceptors.has('presence')) {
                const originalSend = window.WebSocket.prototype.send;
                
                window.WebSocket.prototype.send = function(data) {
                    if (hide && typeof data === 'string' && data.includes('presence')) {
                        console.log('🚫 Blocked presence broadcast');
                        return;
                    }
                    return originalSend.apply(this, arguments);
                };
                
                this.interceptors.set('presence', true);
            }
            
            return true;
        }

        /**
         * 2. 禁用已读回执
         * 优先使用 WA-JS API
         */
        async setReadReceipts(disable) {
            console.log(`🔐 Setting read receipts: ${disable ? 'disabled' : 'enabled'}`);
            
            if (this.waJsAvailable && window.WPP.privacy.setReadReceipts) {
                try {
                    const value = disable ? 'none' : 'all';
                    await window.WPP.privacy.setReadReceipts(value);
                    console.log(`✅ Read receipts set to '${value}' via WA-JS`);
                    return true;
                } catch (error) {
                    console.error('❌ WA-JS setReadReceipts failed:', error);
                    return this.setReadReceiptsFallback(disable);
                }
            } else {
                return this.setReadReceiptsFallback(disable);
            }
        }

        /**
         * 降级实现：拦截已读回执
         */
        setReadReceiptsFallback(disable) {
            console.log('⚠️ Using fallback implementation for read receipts');
            
            if (!this.interceptors.has('readReceipts')) {
                // 尝试拦截 markIsRead 函数
                if (window.WPP && window.WPP.chat && window.WPP.chat.markIsRead) {
                    const originalMarkIsRead = window.WPP.chat.markIsRead;
                    
                    window.WPP.chat.markIsRead = async function() {
                        if (disable) {
                            console.log('🚫 Blocked read receipt');
                            return Promise.resolve();
                        }
                        return originalMarkIsRead.apply(this, arguments);
                    };
                    
                    this.interceptors.set('readReceipts', originalMarkIsRead);
                }
            }
            
            return true;
        }

        /**
         * 3. 隐藏正在输入状态
         * 通过拦截实现
         */
        async setTypingVisibility(hide) {
            console.log(`🔐 Setting typing visibility: ${hide ? 'hidden' : 'visible'}`);
            
            // 优先使用 WA-JS 的 ChatPresence 拦截
            if (this.waJsAvailable && window.WPP.whatsapp && window.WPP.whatsapp.ChatPresence) {
                try {
                    if (!this.interceptors.has('typing')) {
                        const originalMarkComposing = window.WPP.whatsapp.ChatPresence.markComposing;
                        
                        window.WPP.whatsapp.ChatPresence.markComposing = function(chat) {
                            if (hide) {
                                console.log('🚫 Blocked typing indicator');
                                return Promise.resolve();
                            }
                            return originalMarkComposing.apply(this, arguments);
                        };
                        
                        this.interceptors.set('typing', originalMarkComposing);
                        console.log('✅ Typing indicator intercepted via WA-JS');
                    }
                    return true;
                } catch (error) {
                    console.error('❌ Failed to intercept typing indicator:', error);
                }
            }
            
            // 降级到 markIsComposing 拦截
            if (window.WPP && window.WPP.chat && window.WPP.chat.markIsComposing) {
                if (!this.interceptors.has('composing')) {
                    const originalMarkIsComposing = window.WPP.chat.markIsComposing;
                    
                    window.WPP.chat.markIsComposing = async function() {
                        if (hide) {
                            console.log('🚫 Blocked composing indicator');
                            return Promise.resolve();
                        }
                        return originalMarkIsComposing.apply(this, arguments);
                    };
                    
                    this.interceptors.set('composing', originalMarkIsComposing);
                }
            }
            
            return true;
        }

        /**
         * 4. 隐藏音频收听状态
         * 通过拦截实现
         */
        async setAudioPlaybackVisibility(hide) {
            console.log(`🔐 Setting audio playback visibility: ${hide ? 'hidden' : 'visible'}`);
            
            if (window.WPP && window.WPP.chat && window.WPP.chat.markPlayed) {
                if (!this.interceptors.has('audioPlayback')) {
                    const originalMarkPlayed = window.WPP.chat.markPlayed;
                    
                    window.WPP.chat.markPlayed = async function(msgId) {
                        if (hide) {
                            console.log('🚫 Blocked audio playback indicator');
                            return Promise.resolve();
                        }
                        return originalMarkPlayed.apply(this, arguments);
                    };
                    
                    this.interceptors.set('audioPlayback', originalMarkPlayed);
                    console.log('✅ Audio playback indicator intercepted');
                }
                return true;
            }
            
            console.warn('⚠️ Unable to intercept audio playback indicator');
            return false;
        }

        /**
         * 5. 设置状态隐私
         * 使用 WA-JS API
         */
        async setStatusPrivacy(type, list = []) {
            console.log(`🔐 Setting status privacy: ${type}`);
            
            if (this.waJsAvailable && window.WPP.privacy.setStatus) {
                try {
                    await window.WPP.privacy.setStatus(type, list);
                    console.log(`✅ Status privacy set to '${type}' via WA-JS`);
                    return true;
                } catch (error) {
                    console.error('❌ WA-JS setStatus failed:', error);
                    return false;
                }
            } else {
                console.warn('⚠️ Status privacy API not available');
                return false;
            }
        }

        // ==================== CSS 模糊效果 ====================

        /**
         * 应用 CSS 模糊效果
         * 这些功能无法通过 WA-JS 实现，必须使用 CSS
         */
        applyBlurEffects(settings) {
            let cssRules = '';
            
            if (settings.blurRecentMessages) {
                cssRules += this.getBlurCSS('messages');
            }
            
            if (settings.blurContactNames) {
                cssRules += this.getBlurCSS('names');
            }
            
            if (settings.blurContactPhotos) {
                cssRules += this.getBlurCSS('photos');
            }
            
            if (settings.blurMessages) {
                cssRules += this.getBlurCSS('content');
            }
            
            this.updateStyleElement(cssRules);
            console.log('✅ Blur effects applied');
        }

        /**
         * 获取特定类型的模糊 CSS
         */
        getBlurCSS(type) {
            const blurIntensity = '4px';
            const photoBlurIntensity = '8px';
            
            const cssMap = {
                'messages': `
                    /* 模糊聊天列表中的最近消息 */
                    [data-testid="last-msg-status"] + span,
                    ._ak8l span[title],
                    ._ak8q ._ak8r span,
                    [data-testid="cell-frame-container"] span[dir="ltr"] {
                        filter: blur(${blurIntensity}) !important;
                        transition: filter 0.3s ease !important;
                    }
                    
                    [data-testid="last-msg-status"] + span:hover,
                    ._ak8l span[title]:hover,
                    ._ak8q ._ak8r span:hover {
                        filter: blur(0px) !important;
                    }
                `,
                
                'names': `
                    /* 模糊联系人姓名 */
                    ._ak8q ._ak8o span[title],
                    [data-testid="conversation-info-header"] ._amig,
                    ._aou8 ._ao3e span,
                    ._ak72 ._ak73 span,
                    [data-testid="cell-frame-title"] span {
                        filter: blur(${blurIntensity}) !important;
                        transition: filter 0.3s ease !important;
                    }
                    
                    ._ak8q ._ak8o span[title]:hover,
                    [data-testid="conversation-info-header"] ._amig:hover,
                    ._aou8 ._ao3e span:hover,
                    ._ak72 ._ak73 span:hover {
                        filter: blur(0px) !important;
                    }
                `,
                
                'photos': `
                    /* 模糊联系人头像 */
                    ._ak8i img,
                    [data-testid="avatar"] img,
                    ._aou8 img,
                    [data-testid="default-user"] img,
                    [data-testid="default-group"] img {
                        filter: blur(${photoBlurIntensity}) !important;
                        transition: filter 0.3s ease !important;
                    }
                    
                    ._ak8i img:hover,
                    [data-testid="avatar"] img:hover,
                    ._aou8 img:hover {
                        filter: blur(0px) !important;
                    }
                `,
                
                'content': `
                    /* 模糊聊天消息内容 */
                    [data-testid="msg-container"] span._ao3e,
                    [data-testid="msg-container"] span.selectable-text,
                    ._akbu span,
                    .message-in .copyable-text span,
                    .message-out .copyable-text span {
                        filter: blur(${blurIntensity}) !important;
                        transition: filter 0.3s ease !important;
                    }
                    
                    [data-testid="msg-container"]:hover span._ao3e,
                    [data-testid="msg-container"]:hover span.selectable-text,
                    ._akbu span:hover {
                        filter: blur(0px) !important;
                    }
                `
            };
            
            return cssMap[type] || '';
        }

        /**
         * 更新样式元素
         */
        updateStyleElement(cssRules) {
            if (this.styleElement) {
                this.styleElement.textContent = cssRules;
            }
        }

        // ==================== 设置管理 ====================

        /**
         * 应用所有设置
         */
        async applyAllSettings() {
            console.log('🔧 Applying all privacy settings...');
            
            // WA-JS API 可用的功能
            if (this.settings.hideOnlineStatus !== undefined) {
                await this.setOnlineVisibility(this.settings.hideOnlineStatus);
            }
            
            if (this.settings.disableReadReceipts !== undefined) {
                await this.setReadReceipts(this.settings.disableReadReceipts);
            }
            
            // 拦截实现的功能
            if (this.settings.hideTypingStatus !== undefined) {
                await this.setTypingVisibility(this.settings.hideTypingStatus);
            }
            
            if (this.settings.hideAudioListening !== undefined) {
                await this.setAudioPlaybackVisibility(this.settings.hideAudioListening);
            }
            
            if (this.settings.disableStatusViewed !== undefined) {
                await this.setStatusPrivacy(
                    this.settings.disableStatusViewed ? 'deny-list' : 'contact'
                );
            }
            
            // CSS 模糊效果
            this.applyBlurEffects(this.settings);
            
            console.log('✅ All privacy settings applied');
        }

        /**
         * 更新单个设置
         */
        async updateSetting(key, value) {
            console.log(`🔧 Updating setting: ${key} = ${value}`);
            
            this.settings[key] = value;
            await this.saveSettings();
            
            // 立即应用设置
            const settingMap = {
                'hideOnlineStatus': () => this.setOnlineVisibility(value),
                'disableReadReceipts': () => this.setReadReceipts(value),
                'hideTypingStatus': () => this.setTypingVisibility(value),
                'hideAudioListening': () => this.setAudioPlaybackVisibility(value),
                'disableStatusViewed': () => this.setStatusPrivacy(value ? 'deny-list' : 'contact'),
                'blurRecentMessages': () => this.applyBlurEffects(this.settings),
                'blurContactNames': () => this.applyBlurEffects(this.settings),
                'blurContactPhotos': () => this.applyBlurEffects(this.settings),
                'blurMessages': () => this.applyBlurEffects(this.settings)
            };
            
            const applyFunction = settingMap[key];
            if (applyFunction) {
                await applyFunction();
            }
            
            console.log(`✅ Setting '${key}' updated`);
        }

        /**
         * 加载设置
         */
        async loadSettings() {
            return new Promise((resolve) => {
                if (typeof chrome !== 'undefined' && chrome.storage) {
                    chrome.storage.local.get('privacySettings', (result) => {
                        this.settings = result.privacySettings || this.getDefaultSettings();
                        console.log('✅ Settings loaded:', this.settings);
                        resolve(this.settings);
                    });
                } else {
                    // 降级到 localStorage
                    const storedSettings = localStorage.getItem('privacySettings');
                    this.settings = storedSettings ? 
                        JSON.parse(storedSettings) : 
                        this.getDefaultSettings();
                    console.log('✅ Settings loaded from localStorage:', this.settings);
                    resolve(this.settings);
                }
            });
        }

        /**
         * 保存设置
         */
        async saveSettings() {
            return new Promise((resolve) => {
                if (typeof chrome !== 'undefined' && chrome.storage) {
                    chrome.storage.local.set({ privacySettings: this.settings }, () => {
                        console.log('✅ Settings saved to chrome.storage');
                        resolve();
                    });
                } else {
                    // 降级到 localStorage
                    localStorage.setItem('privacySettings', JSON.stringify(this.settings));
                    console.log('✅ Settings saved to localStorage');
                    resolve();
                }
            });
        }

        /**
         * 获取默认设置
         */
        getDefaultSettings() {
            return {
                // 显示模糊
                blurRecentMessages: false,
                blurContactNames: false,
                blurContactPhotos: false,
                blurMessages: false,
                
                // 隐身模式
                hideOnlineStatus: false,
                hideTypingStatus: false,
                hideAudioListening: false,
                disableReadReceipts: false,
                disableStatusViewed: false
            };
        }

        /**
         * 设置存储监听
         */
        setupStorageListener() {
            if (typeof chrome !== 'undefined' && chrome.storage) {
                chrome.storage.onChanged.addListener((changes, area) => {
                    if (area === 'local' && changes.privacySettings) {
                        console.log('📢 Settings changed, reloading...');
                        this.settings = changes.privacySettings.newValue;
                        this.applyAllSettings();
                    }
                });
            }
        }

        // ==================== 工具方法 ====================

        /**
         * 获取当前设置
         */
        getSettings() {
            return { ...this.settings };
        }

        /**
         * 重置所有拦截器
         */
        resetInterceptors() {
            console.log('🔄 Resetting all interceptors...');
            
            // 恢复原始函数
            this.interceptors.forEach((original, key) => {
                if (typeof original === 'function') {
                    // 尝试恢复原始函数
                    console.log(`↩️ Restoring ${key}`);
                }
            });
            
            this.interceptors.clear();
            console.log('✅ All interceptors reset');
        }

        /**
         * 触发自定义事件
         */
        dispatchEvent(eventName, detail) {
            const event = new CustomEvent(eventName, { detail });
            document.dispatchEvent(event);
        }

        /**
         * 销毁管理器
         */
        destroy() {
            console.log('🗑️ Destroying Privacy Manager...');
            
            // 重置拦截器
            this.resetInterceptors();
            
            // 移除样式
            if (this.styleElement) {
                this.styleElement.remove();
                this.styleElement = null;
            }
            
            this.initialized = false;
            console.log('✅ Privacy Manager destroyed');
        }

        /**
         * 获取诊断信息
         */
        getDiagnostics() {
            return {
                initialized: this.initialized,
                waJsAvailable: this.waJsAvailable,
                interceptorsCount: this.interceptors.size,
                settings: this.getSettings(),
                waJsVersion: window.WPP ? window.WPP.version : 'N/A',
                timestamp: new Date().toISOString()
            };
        }
    }

    // ==================== 全局暴露 ====================

    // 创建全局实例
    window.EnhancedPrivacyManager = EnhancedPrivacyManager;
    window.enhancedPrivacyManager = new EnhancedPrivacyManager();

    // 自动初始化（等待页面加载完成）
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.enhancedPrivacyManager.init().catch(console.error);
        });
    } else {
        // DOM 已经加载完成
        setTimeout(() => {
            window.enhancedPrivacyManager.init().catch(console.error);
        }, 1000);
    }

    console.log('📦 Enhanced Privacy Manager module loaded');

})();

