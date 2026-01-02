/**
 * Privacy Manager Integration Layer
 * 集成层 - 将 PrivacyManagerWaJS 集成到现有的 SimplePrivacyManager 中
 * 
 * 功能:
 * 1. 保持向后兼容 - SimplePrivacyManager API 不变
 * 2. 内部使用 PrivacyManagerWaJS 实现（WA-JS API）
 * 3. 自动降级到 WUPE API（如果 WA-JS 不可用）
 * 4. 保留 CSS 模糊功能（SimplePrivacyCore）
 * 
 * @version 1.0
 * @date 2025-01-08
 */

(function(window) {
    'use strict';

    const logger = {
        prefix: '[PrivacyIntegration]',
        log: (...args) => console.log(logger.prefix, ...args),
        success: (...args) => console.log(`%c${logger.prefix} ✅`, 'color: #00a884; font-weight: bold;', ...args),
        error: (...args) => console.error(logger.prefix, ...args)
    };

    /**
     * 增强 SimplePrivacyManager
     * 将其方法重定向到 PrivacyManagerWaJS
     */
    function enhanceSimplePrivacyManager() {
        if (!window.SimplePrivacyManager) {
            logger.error('SimplePrivacyManager not found');
            return;
        }

        if (window.SimplePrivacyManager._enhanced) {
            logger.log('SimplePrivacyManager already enhanced');
            return;
        }

        logger.log('🔧 增强 SimplePrivacyManager...');

        // 保存原始方法
        const originalUpdateSettings = window.SimplePrivacyManager.updateSettings;
        const originalInit = window.SimplePrivacyManager.init;

        // 标记为已增强
        window.SimplePrivacyManager._enhanced = true;
        window.SimplePrivacyManager._waJsManager = null;

        /**
         * 增强 init 方法
         */
        window.SimplePrivacyManager.init = async function() {
            logger.log('🚀 初始化增强版 SimplePrivacyManager...');

            try {
                // 调用原始 init
                if (originalInit) {
                    await originalInit.call(this);
                }

                // 初始化 WA-JS 管理器
                if (window.privacyManagerWaJS) {
                    this._waJsManager = window.privacyManagerWaJS;
                    const initSuccess = await this._waJsManager.init();
                    
                    if (initSuccess) {
                        logger.success('WA-JS 隐私管理器已启用');
                    } else {
                        logger.error('WA-JS 隐私管理器初始化失败，将使用WUPE API');
                    }
                } else {
                    logger.error('PrivacyManagerWaJS not found');
                }

                this.isInitialized = true;

                // 触发初始化完成事件
                document.dispatchEvent(new CustomEvent('privacyManagerReady', {
                    detail: { manager: this }
                }));

            } catch (error) {
                logger.error('初始化失败:', error);
                throw error;
            }
        };

        /**
         * 增强 updateSettings 方法
         * 将设置更新路由到 WA-JS 管理器
         */
        window.SimplePrivacyManager.updateSettings = async function(settings) {
            logger.log('🔧 更新设置...');

            try {
                // 分离 CSS 模糊设置和隐私控制设置
                const blurSettings = {};
                const privacySettings = {};

                for (const [key, value] of Object.entries(settings)) {
                    if (key.startsWith('blur')) {
                        blurSettings[key] = value;
                    } else {
                        privacySettings[key] = value;
                    }
                }

                // 1. 处理 CSS 模糊设置（使用 SimplePrivacyCore）
                if (Object.keys(blurSettings).length > 0) {
                    logger.log('应用 CSS 模糊设置...');
                    
                    if (blurSettings.blurRecentMessages !== undefined) {
                        localStorage.setItem("blurrecentmsgs", blurSettings.blurRecentMessages.toString());
                        window.SimplePrivacyCore?.applyBlurRecentMessages(blurSettings.blurRecentMessages);
                    }
                    
                    if (blurSettings.blurContactNames !== undefined) {
                        localStorage.setItem("blurcontactnames", blurSettings.blurContactNames.toString());
                        window.SimplePrivacyCore?.applyBlurContactNames(blurSettings.blurContactNames);
                    }
                    
                    if (blurSettings.blurContactPhotos !== undefined) {
                        localStorage.setItem("blurcontactphotos", blurSettings.blurContactPhotos.toString());
                        window.SimplePrivacyCore?.applyBlurContactPhotos(blurSettings.blurContactPhotos);
                    }
                    
                    if (blurSettings.blurMessages !== undefined) {
                        localStorage.setItem("blurmessages", blurSettings.blurMessages.toString());
                        window.SimplePrivacyCore?.applyBlurMessages(blurSettings.blurMessages);
                    }
                }

                // 2. 处理隐私控制设置（优先使用 WA-JS）
                if (Object.keys(privacySettings).length > 0) {
                    logger.log('应用隐私控制设置...');

                    if (this._waJsManager && this._waJsManager.initialized) {
                        // 使用 WA-JS 管理器
                        logger.log('使用 WA-JS API...');
                        
                        for (const [key, value] of Object.entries(privacySettings)) {
                            await this._waJsManager.updateSetting(key, value);
                        }
                        
                    } else {
                        // 降级到 WUPE API（调用原始方法）
                        logger.log('降级到 WUPE API...');
                        
                        if (originalUpdateSettings) {
                            await originalUpdateSettings.call(this, privacySettings);
                        }
                    }
                }

                logger.success('设置更新完成');

            } catch (error) {
                logger.error('更新设置失败:', error);
                throw error;
            }
        };

        /**
         * 添加便捷方法 - 直接控制隐私功能
         */
        window.SimplePrivacyManager.setOnlineStatus = async function(hide) {
            if (this._waJsManager && this._waJsManager.initialized) {
                return await this._waJsManager.setOnlineVisibility(hide);
            } else {
                // 降级到 WUPE
                if (window.WUPE && window.WUPE.priv) {
                    window.WUPE.priv.online(hide);
                    return true;
                }
                return false;
            }
        };

        window.SimplePrivacyManager.setReadReceipts = async function(disable) {
            if (this._waJsManager && this._waJsManager.initialized) {
                return await this._waJsManager.setReadReceipts(disable);
            } else {
                // 降级到 WUPE
                if (window.WUPE && window.WUPE.priv) {
                    window.WUPE.priv.visualizou(disable);
                    return true;
                }
                return false;
            }
        };

        window.SimplePrivacyManager.setTypingStatus = async function(hide) {
            if (this._waJsManager && this._waJsManager.initialized) {
                return await this._waJsManager.setTypingVisibility(hide);
            } else {
                // 降级到 WUPE
                if (window.WUPE && window.WUPE.priv) {
                    window.WUPE.priv.digitando(hide);
                    return true;
                }
                return false;
            }
        };

        window.SimplePrivacyManager.setAudioPlayback = async function(hide) {
            if (this._waJsManager && this._waJsManager.initialized) {
                return await this._waJsManager.setAudioPlaybackVisibility(hide);
            } else {
                // 降级到 WUPE
                if (window.WUPE && window.WUPE.priv) {
                    window.WUPE.priv.ouvindo(hide);
                    return true;
                }
                return false;
            }
        };

        window.SimplePrivacyManager.setStatusViewed = async function(disable) {
            if (this._waJsManager && this._waJsManager.initialized) {
                return await this._waJsManager.setStatusViewedReceipts(disable);
            } else {
                // 降级到 WUPE
                if (window.WUPE && window.WUPE.priv) {
                    window.WUPE.priv.viustatus(disable);
                    return true;
                }
                return false;
            }
        };

        /**
         * 获取诊断信息
         */
        window.SimplePrivacyManager.getDiagnostics = function() {
            const diagnostics = {
                enhanced: this._enhanced,
                initialized: this.isInitialized,
                waJsAvailable: !!(this._waJsManager && this._waJsManager.initialized),
                wupeAvailable: !!(window.WUPE && window.WUPE.priv),
                coreAvailable: !!window.SimplePrivacyCore,
                timestamp: new Date().toISOString()
            };

            if (this._waJsManager) {
                diagnostics.waJs = this._waJsManager.getDiagnostics();
            }

            return diagnostics;
        };

        logger.success('SimplePrivacyManager 增强完成');
    }

    /**
     * 等待依赖加载完成后增强
     */
    function waitAndEnhance() {
        const checkInterval = setInterval(() => {
            // 检查所有依赖是否已加载
            const hasSimplePrivacyManager = !!window.SimplePrivacyManager;
            const hasPrivacyManagerWaJS = !!window.privacyManagerWaJS;
            const hasSimplePrivacyCore = !!window.SimplePrivacyCore;

            if (hasSimplePrivacyManager && hasPrivacyManagerWaJS && hasSimplePrivacyCore) {
                clearInterval(checkInterval);
                
                logger.log('📦 所有依赖已加载');
                logger.log({
                    SimplePrivacyManager: hasSimplePrivacyManager,
                    PrivacyManagerWaJS: hasPrivacyManagerWaJS,
                    SimplePrivacyCore: hasSimplePrivacyCore
                });
                
                // 执行增强
                enhanceSimplePrivacyManager();
                
                // 自动初始化
                setTimeout(() => {
                    if (window.SimplePrivacyManager && !window.SimplePrivacyManager.isInitialized) {
                        logger.log('🚀 自动初始化 SimplePrivacyManager...');
                        window.SimplePrivacyManager.init().catch(error => {
                            logger.error('自动初始化失败:', error);
                        });
                    }
                }, 1000);
            }
        }, 100);

        // 10秒超时
        setTimeout(() => {
            clearInterval(checkInterval);
            
            if (!window.SimplePrivacyManager || !window.SimplePrivacyManager._enhanced) {
                logger.error('依赖加载超时，部分功能可能不可用');
                logger.error({
                    SimplePrivacyManager: !!window.SimplePrivacyManager,
                    PrivacyManagerWaJS: !!window.privacyManagerWaJS,
                    SimplePrivacyCore: !!window.SimplePrivacyCore
                });
            }
        }, 10000);
    }

    // 开始等待和增强
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', waitAndEnhance);
    } else {
        waitAndEnhance();
    }

    logger.log('✅ Privacy Manager Integration Layer 已加载');

})(window);

