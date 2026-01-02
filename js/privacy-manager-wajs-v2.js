/**
 * Privacy Manager WA-JS V2
 * 基于WA-JS API的隐私管理器
 * 
 * 阶段1: 简单替换 - 使用WA-JS API实现在线状态和已读回执
 * 阶段2: 拦截增强 - 实现输入状态、音频播放、状态查看拦截
 * 
 * 依赖: 
 * - WA-JS (通过 WaJsLoader 加载)
 * - SimplePrivacyCore (CSS模糊效果)
 * 
 * @version 2.0
 * @date 2025-01-08
 */

(function(window) {
    'use strict';

    // ========================================
    // 日志工具
    // ========================================
    
    const logger = {
        prefix: '[PrivacyWaJS]',
        log: (...args) => console.log(logger.prefix, ...args),
        warn: (...args) => console.warn(logger.prefix, ...args),
        error: (...args) => console.error(logger.prefix, ...args),
        success: (...args) => console.log(`%c${logger.prefix} ✅`, 'color: #00a884; font-weight: bold;', ...args)
    };

    // ========================================
    // Privacy Manager WA-JS V2 类
    // ========================================
    
    class PrivacyManagerWaJS {
        constructor() {
            this.initialized = false;
            this.waJsAvailable = false;
            this.WPP = null;
            
            // 拦截器存储
            this.interceptors = {
                typing: null,
                recording: null,
                audioPlayed: null,
                statusViewed: null
            };
            
            // 设置状态
            this.settings = {
                // 阶段1: WA-JS API直接支持
                hideOnlineStatus: false,
                disableReadReceipts: false,
                
                // 阶段2: 需要拦截实现
                hideTypingStatus: false,
                hideAudioListening: false,
                disableStatusViewed: false,
                
                // CSS模糊（不在此处理，由SimplePrivacyCore处理）
                // blurRecentMessages, blurContactNames, blurContactPhotos, blurMessages
            };
            
            logger.log('PrivacyManagerWaJS 实例创建完成');
        }

        /**
         * 初始化管理器
         */
        async init() {
            if (this.initialized) {
                logger.warn('PrivacyManagerWaJS already initialized');
                return true;
            }

            try {
                logger.log('🚀 初始化 PrivacyManagerWaJS...');
                
                // 1. 等待并加载 WA-JS
                await this.loadWAJS();
                
                // 2. 加载保存的设置
                await this.loadSettings();
                
                // 3. 应用阶段1设置（WA-JS API）
                await this.applyPhase1Settings();
                
                // 4. 应用阶段2设置（拦截器）
                await this.applyPhase2Settings();
                
                // 5. 设置存储监听
                this.setupStorageListener();
                
                this.initialized = true;
                logger.success('PrivacyManagerWaJS 初始化完成！');
                
                // 触发就绪事件
                this.dispatchEvent('ready', { manager: this });
                
                return true;
                
            } catch (error) {
                logger.error('初始化失败:', error);
                this.initialized = false;
                return false;
            }
        }

        /**
         * 加载 WA-JS
         */
        async loadWAJS() {
            logger.log('📦 加载 WA-JS...');
            
            try {
                // 检查 WaJsLoader 是否存在
                if (!window.WaJsLoader) {
                    throw new Error('WaJsLoader not found');
                }
                
                // 使用 WaJsLoader 加载 WA-JS
                this.WPP = await window.WaJsLoader.load();
                
                if (!this.WPP) {
                    throw new Error('WPP object not available');
                }
                
                // 检查必需的 API
                this.waJsAvailable = !!(
                    this.WPP.isReady &&
                    this.WPP.privacy
                );
                
                if (!this.waJsAvailable) {
                    throw new Error('WPP.privacy API not available');
                }
                
                logger.success('WA-JS 加载完成', {
                    version: this.WPP.version,
                    hasPrivacy: !!this.WPP.privacy,
                    hasChat: !!this.WPP.chat,
                    hasWhatsapp: !!this.WPP.whatsapp
                });
                
                return true;
                
            } catch (error) {
                logger.error('WA-JS 加载失败:', error);
                this.waJsAvailable = false;
                return false;
            }
        }

        // ==================== 阶段1: WA-JS API 直接实现 ====================

        /**
         * 设置在线状态可见性
         * 使用 WPP.privacy.setOnline()
         * 
         * @param {boolean} hide - true=隐藏, false=显示
         */
        async setOnlineVisibility(hide) {
            logger.log(`🔐 设置在线状态: ${hide ? '隐藏' : '显示'}`);
            
            if (!this.waJsAvailable) {
                logger.error('WA-JS 不可用');
                return this.setOnlineVisibilityFallback(hide);
            }
            
            try {
                const value = hide ? 'match_last_seen' : 'all';
                await this.WPP.privacy.setOnline(value);
                
                this.settings.hideOnlineStatus = hide;
                await this.saveSettings();
                
                logger.success(`在线状态已设置为: ${value}`);
                return true;
                
            } catch (error) {
                logger.error('设置在线状态失败:', error);
                return this.setOnlineVisibilityFallback(hide);
            }
        }

        /**
         * 降级方案：使用WUPE API设置在线状态
         */
        setOnlineVisibilityFallback(hide) {
            logger.warn('使用降级方案: WUPE.priv.online()');
            
            if (window.WUPE && window.WUPE.priv) {
                try {
                    window.WUPE.priv.online(hide);
                    this.settings.hideOnlineStatus = hide;
                    return true;
                } catch (error) {
                    logger.error('降级方案也失败:', error);
                    return false;
                }
            }
            
            logger.error('WUPE API 也不可用');
            return false;
        }

        /**
         * 设置已读回执
         * 使用 WPP.privacy.setReadReceipts()
         * 
         * @param {boolean} disable - true=禁用, false=启用
         */
        async setReadReceipts(disable) {
            logger.log(`🔐 设置已读回执: ${disable ? '禁用' : '启用'}`);
            
            if (!this.waJsAvailable) {
                logger.error('WA-JS 不可用');
                return this.setReadReceiptsFallback(disable);
            }
            
            try {
                const value = disable ? 'none' : 'all';
                await this.WPP.privacy.setReadReceipts(value);
                
                this.settings.disableReadReceipts = disable;
                await this.saveSettings();
                
                logger.success(`已读回执已设置为: ${value}`);
                return true;
                
            } catch (error) {
                logger.error('设置已读回执失败:', error);
                return this.setReadReceiptsFallback(disable);
            }
        }

        /**
         * 降级方案：使用WUPE API设置已读回执
         */
        setReadReceiptsFallback(disable) {
            logger.warn('使用降级方案: WUPE.priv.visualizou()');
            
            if (window.WUPE && window.WUPE.priv) {
                try {
                    window.WUPE.priv.visualizou(disable);
                    this.settings.disableReadReceipts = disable;
                    return true;
                } catch (error) {
                    logger.error('降级方案也失败:', error);
                    return false;
                }
            }
            
            logger.error('WUPE API 也不可用');
            return false;
        }

        // ==================== 阶段2: 拦截器实现 ====================

        /**
         * 设置输入状态可见性
         * 通过拦截 ChatPresence.markComposing 实现
         * 
         * @param {boolean} hide - true=隐藏, false=显示
         */
        async setTypingVisibility(hide) {
            logger.log(`🔐 设置输入状态: ${hide ? '隐藏' : '显示'}`);
            
            if (!this.waJsAvailable) {
                logger.error('WA-JS 不可用');
                return this.setTypingVisibilityFallback(hide);
            }
            
            try {
                // 检查 ChatPresence 是否存在
                if (!this.WPP.whatsapp || !this.WPP.whatsapp.ChatPresence) {
                    logger.warn('ChatPresence 不可用，尝试降级方案');
                    return this.setTypingVisibilityFallback(hide);
                }
                
                const ChatPresence = this.WPP.whatsapp.ChatPresence;
                
                if (hide) {
                    // 隐藏输入状态 - 拦截 markComposing
                    if (!this.interceptors.typing) {
                        // 保存原始方法
                        this.interceptors.typing = ChatPresence.markComposing;
                        
                        // 替换为空方法
                        ChatPresence.markComposing = function() {
                            logger.log('🚫 已拦截输入状态 (markComposing)');
                            return Promise.resolve();
                        };
                        
                        logger.success('输入状态拦截器已启动');
                    }
                } else {
                    // 显示输入状态 - 恢复原始方法
                    if (this.interceptors.typing) {
                        ChatPresence.markComposing = this.interceptors.typing;
                        this.interceptors.typing = null;
                        logger.success('输入状态拦截器已停止');
                    }
                }
                
                this.settings.hideTypingStatus = hide;
                await this.saveSettings();
                
                return true;
                
            } catch (error) {
                logger.error('设置输入状态失败:', error);
                return this.setTypingVisibilityFallback(hide);
            }
        }

        /**
         * 降级方案：使用WUPE API设置输入状态
         */
        setTypingVisibilityFallback(hide) {
            logger.warn('使用降级方案: WUPE.priv.digitando()');
            
            if (window.WUPE && window.WUPE.priv) {
                try {
                    window.WUPE.priv.digitando(hide);
                    this.settings.hideTypingStatus = hide;
                    return true;
                } catch (error) {
                    logger.error('降级方案也失败:', error);
                    return false;
                }
            }
            
            logger.error('WUPE API 也不可用');
            return false;
        }

        /**
         * 设置音频播放状态可见性
         * 通过拦截 chat.markPlayed 实现
         * 
         * @param {boolean} hide - true=隐藏, false=显示
         */
        async setAudioPlaybackVisibility(hide) {
            logger.log(`🔐 设置音频播放状态: ${hide ? '隐藏' : '显示'}`);
            
            if (!this.waJsAvailable) {
                logger.error('WA-JS 不可用');
                return this.setAudioPlaybackVisibilityFallback(hide);
            }
            
            try {
                // 检查 chat.markPlayed 是否存在
                if (!this.WPP.chat || !this.WPP.chat.markPlayed) {
                    logger.warn('chat.markPlayed 不可用，尝试降级方案');
                    return this.setAudioPlaybackVisibilityFallback(hide);
                }
                
                if (hide) {
                    // 隐藏音频播放状态 - 拦截 markPlayed
                    if (!this.interceptors.audioPlayed) {
                        // 保存原始方法
                        this.interceptors.audioPlayed = this.WPP.chat.markPlayed;
                        
                        // 替换为空方法
                        this.WPP.chat.markPlayed = function() {
                            logger.log('🚫 已拦截音频播放回执 (markPlayed)');
                            return Promise.resolve();
                        };
                        
                        logger.success('音频播放拦截器已启动');
                    }
                } else {
                    // 显示音频播放状态 - 恢复原始方法
                    if (this.interceptors.audioPlayed) {
                        this.WPP.chat.markPlayed = this.interceptors.audioPlayed;
                        this.interceptors.audioPlayed = null;
                        logger.success('音频播放拦截器已停止');
                    }
                }
                
                this.settings.hideAudioListening = hide;
                await this.saveSettings();
                
                return true;
                
            } catch (error) {
                logger.error('设置音频播放状态失败:', error);
                return this.setAudioPlaybackVisibilityFallback(hide);
            }
        }

        /**
         * 降级方案：使用WUPE API设置音频播放状态
         */
        setAudioPlaybackVisibilityFallback(hide) {
            logger.warn('使用降级方案: WUPE.priv.ouvindo()');
            
            if (window.WUPE && window.WUPE.priv) {
                try {
                    window.WUPE.priv.ouvindo(hide);
                    this.settings.hideAudioListening = hide;
                    return true;
                } catch (error) {
                    logger.error('降级方案也失败:', error);
                    return false;
                }
            }
            
            logger.error('WUPE API 也不可用');
            return false;
        }

        /**
         * 设置状态查看回执
         * 通过 WPP.privacy.setStatus() 实现
         * 
         * @param {boolean} disable - true=禁用, false=启用
         */
        async setStatusViewedReceipts(disable) {
            logger.log(`🔐 设置状态查看回执: ${disable ? '禁用' : '启用'}`);
            
            if (!this.waJsAvailable) {
                logger.error('WA-JS 不可用');
                return this.setStatusViewedReceiptsFallback(disable);
            }
            
            try {
                // 使用 setStatus 设置状态隐私
                // 'contact' = 仅联系人, 'deny-list' = 拒绝列表
                const value = disable ? 'deny-list' : 'contact';
                const list = disable ? [] : []; // 空列表
                
                await this.WPP.privacy.setStatus(value, list);
                
                this.settings.disableStatusViewed = disable;
                await this.saveSettings();
                
                logger.success(`状态查看回执已设置为: ${value}`);
                return true;
                
            } catch (error) {
                logger.error('设置状态查看回执失败:', error);
                return this.setStatusViewedReceiptsFallback(disable);
            }
        }

        /**
         * 降级方案：使用WUPE API设置状态查看回执
         */
        setStatusViewedReceiptsFallback(disable) {
            logger.warn('使用降级方案: WUPE.priv.viustatus()');
            
            if (window.WUPE && window.WUPE.priv) {
                try {
                    window.WUPE.priv.viustatus(disable);
                    this.settings.disableStatusViewed = disable;
                    return true;
                } catch (error) {
                    logger.error('降级方案也失败:', error);
                    return false;
                }
            }
            
            logger.error('WUPE API 也不可用');
            return false;
        }

        // ==================== 设置管理 ====================

        /**
         * 应用阶段1设置（WA-JS API）
         */
        async applyPhase1Settings() {
            logger.log('📋 应用阶段1设置 (WA-JS API)...');
            
            try {
                // 在线状态
                if (this.settings.hideOnlineStatus) {
                    await this.setOnlineVisibility(true);
                }
                
                // 已读回执
                if (this.settings.disableReadReceipts) {
                    await this.setReadReceipts(true);
                }
                
                logger.success('阶段1设置应用完成');
                
            } catch (error) {
                logger.error('应用阶段1设置失败:', error);
            }
        }

        /**
         * 应用阶段2设置（拦截器）
         */
        async applyPhase2Settings() {
            logger.log('📋 应用阶段2设置 (拦截器)...');
            
            try {
                // 输入状态
                if (this.settings.hideTypingStatus) {
                    await this.setTypingVisibility(true);
                }
                
                // 音频播放状态
                if (this.settings.hideAudioListening) {
                    await this.setAudioPlaybackVisibility(true);
                }
                
                // 状态查看回执
                if (this.settings.disableStatusViewed) {
                    await this.setStatusViewedReceipts(true);
                }
                
                logger.success('阶段2设置应用完成');
                
            } catch (error) {
                logger.error('应用阶段2设置失败:', error);
            }
        }

        /**
         * 应用所有设置
         */
        async applyAllSettings() {
            logger.log('📋 应用所有设置...');
            
            await this.applyPhase1Settings();
            await this.applyPhase2Settings();
            
            logger.success('所有设置应用完成');
        }

        /**
         * 更新单个设置
         */
        async updateSetting(key, value) {
            logger.log(`🔧 更新设置: ${key} = ${value}`);
            
            this.settings[key] = value;
            
            // 根据设置键调用相应的方法
            const settingMap = {
                'hideOnlineStatus': () => this.setOnlineVisibility(value),
                'disableReadReceipts': () => this.setReadReceipts(value),
                'hideTypingStatus': () => this.setTypingVisibility(value),
                'hideAudioListening': () => this.setAudioPlaybackVisibility(value),
                'disableStatusViewed': () => this.setStatusViewedReceipts(value)
            };
            
            const applyFunction = settingMap[key];
            if (applyFunction) {
                await applyFunction();
            }
            
            await this.saveSettings();
            
            logger.success(`设置 '${key}' 已更新`);
        }

        /**
         * 批量更新设置
         */
        async updateSettings(newSettings) {
            logger.log('🔧 批量更新设置...');
            
            this.settings = { ...this.settings, ...newSettings };
            await this.saveSettings();
            await this.applyAllSettings();
            
            logger.success('批量设置更新完成');
        }

        /**
         * 获取当前设置
         */
        getSettings() {
            return { ...this.settings };
        }

        /**
         * 加载设置
         */
        async loadSettings() {
            logger.log('📥 加载设置...');
            
            try {
                // 从 localStorage 加载（兼容现有系统）
                this.settings = {
                    hideOnlineStatus: localStorage.getItem('esconderonline') === 'true',
                    disableReadReceipts: localStorage.getItem('habilitatickazul') === 'true',
                    hideTypingStatus: localStorage.getItem('esconderescrevendo') === 'true',
                    hideAudioListening: localStorage.getItem('escondeouviuaudio') === 'true',
                    disableStatusViewed: localStorage.getItem('desabilitaviustatus') === 'true'
                };
                
                logger.success('设置加载完成', this.settings);
                
            } catch (error) {
                logger.error('加载设置失败:', error);
            }
        }

        /**
         * 保存设置
         */
        async saveSettings() {
            try {
                // 保存到 localStorage（兼容现有系统）
                localStorage.setItem('esconderonline', this.settings.hideOnlineStatus.toString());
                localStorage.setItem('habilitatickazul', this.settings.disableReadReceipts.toString());
                localStorage.setItem('esconderescrevendo', this.settings.hideTypingStatus.toString());
                localStorage.setItem('escondeouviuaudio', this.settings.hideAudioListening.toString());
                localStorage.setItem('desabilitaviustatus', this.settings.disableStatusViewed.toString());
                
                logger.log('✅ 设置已保存');
                
            } catch (error) {
                logger.error('保存设置失败:', error);
            }
        }

        /**
         * 设置存储监听
         */
        setupStorageListener() {
            // 监听 localStorage 变化
            window.addEventListener('storage', (event) => {
                if (event.key && event.key.startsWith('esconder') || event.key === 'habilitatickazul' || event.key === 'desabilitaviustatus') {
                    logger.log('📢 检测到设置变化，重新加载...');
                    this.loadSettings().then(() => {
                        this.applyAllSettings();
                    });
                }
            });
        }

        // ==================== 工具方法 ====================

        /**
         * 重置所有设置
         */
        async resetSettings() {
            logger.log('🔄 重置所有设置...');
            
            this.settings = {
                hideOnlineStatus: false,
                disableReadReceipts: false,
                hideTypingStatus: false,
                hideAudioListening: false,
                disableStatusViewed: false
            };
            
            // 清除所有拦截器
            await this.clearAllInterceptors();
            
            // 应用重置后的设置
            await this.applyAllSettings();
            
            logger.success('所有设置已重置');
        }

        /**
         * 清除所有拦截器
         */
        async clearAllInterceptors() {
            logger.log('🧹 清除所有拦截器...');
            
            try {
                // 恢复输入状态
                if (this.interceptors.typing && this.WPP.whatsapp.ChatPresence) {
                    this.WPP.whatsapp.ChatPresence.markComposing = this.interceptors.typing;
                    this.interceptors.typing = null;
                }
                
                // 恢复音频播放
                if (this.interceptors.audioPlayed && this.WPP.chat) {
                    this.WPP.chat.markPlayed = this.interceptors.audioPlayed;
                    this.interceptors.audioPlayed = null;
                }
                
                logger.success('所有拦截器已清除');
                
            } catch (error) {
                logger.error('清除拦截器失败:', error);
            }
        }

        /**
         * 获取诊断信息
         */
        getDiagnostics() {
            return {
                initialized: this.initialized,
                waJsAvailable: this.waJsAvailable,
                wppVersion: this.WPP?.version || 'N/A',
                settings: this.getSettings(),
                interceptors: {
                    typing: !!this.interceptors.typing,
                    audioPlayed: !!this.interceptors.audioPlayed
                },
                apis: {
                    privacy: !!this.WPP?.privacy,
                    chat: !!this.WPP?.chat,
                    whatsapp: !!this.WPP?.whatsapp
                },
                timestamp: new Date().toISOString()
            };
        }

        /**
         * 触发自定义事件
         */
        dispatchEvent(eventName, detail) {
            const event = new CustomEvent(`privacyManagerWaJS:${eventName}`, {
                detail: detail
            });
            window.dispatchEvent(event);
        }

        /**
         * 销毁管理器
         */
        destroy() {
            logger.log('🗑️ 销毁 PrivacyManagerWaJS...');
            
            this.clearAllInterceptors();
            this.initialized = false;
            
            logger.success('PrivacyManagerWaJS 已销毁');
        }
    }

    // ========================================
    // 导出全局单例
    // ========================================
    
    window.PrivacyManagerWaJS = PrivacyManagerWaJS;
    window.privacyManagerWaJS = new PrivacyManagerWaJS();
    
    logger.log('✅ PrivacyManagerWaJS 已加载');
    
})(window);

