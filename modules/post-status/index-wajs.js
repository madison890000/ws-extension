/**
 * Post Status Module - Main Entry Point (WA-JS Implementation)
 * 基于 WA-JS 的 Post Status 主入口文件
 * 
 * @version 2.0.0
 * @requires WPP (WA-JS)
 */

(function() {
    'use strict';

    // 模块配置
    const MODULE_CONFIG = {
        name: 'PostStatus',
        version: '2.0.0',
        description: 'WhatsApp Status posting functionality (WA-JS)',
        dependencies: ['WPP', 'alertify', 'toastr'],
        api: 'WAJS',
        debug: false
    };

    // 模块状态
    let moduleState = {
        initialized: false,
        ready: false,
        error: null,
        apiType: 'WAJS'
    };

    /**
     * 主模块类
     */
    class PostStatusModuleWAJS {
        constructor() {
            this.config = MODULE_CONFIG;
            this.state = moduleState;
            this.components = {};
            this.eventListeners = new Map();
        }

        /**
         * 初始化模块
         */
        async init() {
            try {
                this.log('Initializing Post Status Module (WA-JS)...');
                
                // 检查依赖
                await this.checkDependencies();
                
                // 初始化组件
                await this.initializeComponents();
                
                // 设置事件监听
                this.setupEventListeners();
                
                // 标记为已初始化
                this.state.initialized = true;
                this.state.ready = true;
                
                this.log('✅ Post Status Module (WA-JS) initialized successfully');
                
                // 触发初始化完成事件
                this.dispatchEvent('moduleInitialized', {
                    module: this.config.name,
                    version: this.config.version,
                    api: this.config.api
                });
                
                return true;
                
            } catch (error) {
                this.error('Failed to initialize Post Status Module:', error);
                this.state.error = error.message;
                return false;
            }
        }

        /**
         * 检查依赖
         */
        async checkDependencies() {
            const missing = [];
            
            // 检查必需的全局对象
            const requiredGlobals = {
                'jQuery': '$',
                'Alertify': 'alertify',
                'Toastr': 'toastr'
            };

            for (const [name, globalVar] of Object.entries(requiredGlobals)) {
                if (typeof window[globalVar] === 'undefined') {
                    missing.push(name);
                }
            }

            // 检查 WA-JS API
            if (typeof window.WPP === 'undefined') {
                this.log('WPP (WA-JS) not ready, waiting...');
                await this.waitForWPP();
            }

            if (missing.length > 0) {
                throw new Error(`Missing dependencies: ${missing.join(', ')}`);
            }

            this.log('✅ All dependencies are available');
        }

        /**
         * 等待 WPP (WA-JS) 准备就绪
         */
        waitForWPP() {
            return new Promise((resolve, reject) => {
                let attempts = 0;
                const maxAttempts = 30;
                
                const checkWPP = () => {
                    attempts++;
                    
                    // 检查 WPP API是否可用
                    if (typeof window.WPP !== 'undefined') {
                        if (window.WPP.isReady || window.WPP.status) {
                            this.log(`WPP (WA-JS) is ready (version: ${WPP.version || 'unknown'})`);
                            resolve();
                            return;
                        }
                    }
                    
                    if (attempts >= maxAttempts) {
                        // 不再拒绝，允许继续初始化
                        this.log('WPP (WA-JS) timeout, but continuing...');
                        resolve();
                        return;
                    }
                    
                    if (attempts % 5 === 0) {
                        this.log(`Waiting for WPP... attempt ${attempts}/${maxAttempts}`);
                    }
                    
                    setTimeout(checkWPP, 1000);
                };
                
                checkWPP();
            });
        }

        /**
         * 初始化组件
         */
        async initializeComponents() {
            this.log('Initializing components...');
            
            // 初始化核心功能 (WA-JS version)
            if (typeof window.postStatusCoreWAJS !== 'undefined') {
                this.components.core = window.postStatusCoreWAJS;
                await this.components.core.init();
                this.log('✅ Core (WA-JS) initialized');
            } else if (typeof window.postStatusCore !== 'undefined') {
                this.components.core = window.postStatusCore;
                await this.components.core.init();
                this.log('✅ Core initialized');
            } else {
                throw new Error('Post Status Core not found');
            }

            // 初始化UI组件（UI组件与API无关，可以共用）
            if (typeof window.postStatusUI !== 'undefined') {
                this.components.ui = window.postStatusUI;
                this.components.ui.init();
                this.log('✅ UI initialized');
            } else {
                throw new Error('Post Status UI not found');
            }

            // 初始化集成组件
            if (typeof window.postStatusIntegration !== 'undefined') {
                this.components.integration = window.postStatusIntegration;
                this.components.integration.init();
                this.log('✅ Integration initialized');
            } else {
                this.log('⚠️ Post Status Integration not found (optional)');
            }

            this.log('✅ All components initialized');
        }

        /**
         * 设置事件监听
         */
        setupEventListeners() {
            // 监听 WhatsApp Web 状态变化
            this.addEventListener('whatsappReady', () => {
                this.log('WhatsApp Web is ready');
                this.onWhatsAppReady();
            });

            // 监听模块错误
            this.addEventListener('moduleError', (event) => {
                this.error('Module error:', event.detail);
                this.handleModuleError(event.detail);
            });

            // 监听页面卸载
            window.addEventListener('beforeunload', () => {
                this.destroy();
            });

            // 监听页面可见性变化
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    this.onPageHidden();
                } else {
                    this.onPageVisible();
                }
            });
        }

        /**
         * WhatsApp 准备就绪处理
         */
        onWhatsAppReady() {
            if (this.components.integration) {
                this.components.integration.init();
            }
        }

        /**
         * 页面隐藏处理
         */
        onPageHidden() {
            this.log('Page hidden');
        }

        /**
         * 页面显示处理
         */
        onPageVisible() {
            this.log('Page visible');
        }

        /**
         * 处理模块错误
         */
        handleModuleError(error) {
            // 错误时不自动重试，由用户手动触发
            this.error('Module error occurred:', error);
        }

        /**
         * 获取模块状态
         */
        getStatus() {
            const wppStatus = this.getWPPStatus();
            return {
                ...this.state,
                config: this.config,
                components: Object.keys(this.components),
                whatsappReady: wppStatus.available,
                apiType: 'WAJS',
                wppDetails: wppStatus
            };
        }

        /**
         * 获取 WPP (WA-JS) 状态详情
         */
        getWPPStatus() {
            if (typeof window.WPP !== 'undefined') {
                return {
                    available: true,
                    version: WPP.version || 'unknown',
                    isReady: WPP.isReady || false,
                    modules: {
                        status: !!WPP.status,
                        chat: !!WPP.chat,
                        conn: !!WPP.conn,
                        contact: !!WPP.contact,
                        group: !!WPP.group
                    }
                };
            } else {
                return {
                    available: false,
                    version: 'N/A',
                    isReady: false,
                    modules: {}
                };
            }
        }

        /**
         * 显示 Post Status 界面
         */
        show() {
            // 检查模块状态
            if (!this.state.ready) {
                const wppStatus = this.getWPPStatus();
                this.error('Module not ready. WPP status:', wppStatus);
                
                // 如果 WPP 可用，尝试再次初始化
                if (wppStatus.available) {
                    this.log('WPP is available, attempting to reinitialize...');
                    this.init().then(() => {
                        this.log('Reinitialization completed, trying to show UI again');
                        this.show();
                    }).catch(error => {
                        this.error('Reinitialization failed:', error);
                        if (typeof alertify !== 'undefined') {
                            alertify.error('Failed to initialize Post Status. Please refresh the page.');
                        }
                    });
                }
                return false;
            }

            // 检查 UI 组件
            if (this.components.ui) {
                this.log('Showing Post Status UI');
                this.components.ui.show();
                return true;
            } else {
                this.error('UI component not available');
                
                // 尝试重新初始化组件
                this.initializeComponents().then(() => {
                    if (this.components.ui) {
                        this.log('UI component reinitialized, showing interface');
                        this.components.ui.show();
                    }
                }).catch(error => {
                    this.error('Failed to reinitialize components:', error);
                });
                
                return false;
            }
        }

        /**
         * 发送文本状态
         */
        async sendTextStatus(text, options = {}) {
            if (!this.state.ready) {
                throw new Error('Module not ready');
            }

            if (!this.components.core) {
                throw new Error('Core component not available');
            }

            return await this.components.core.sendTextStatus({
                text: text,
                ...options
            });
        }

        /**
         * 发送媒体状态
         */
        async sendMediaStatus(files, options = {}) {
            if (!this.state.ready) {
                throw new Error('Module not ready');
            }

            if (!this.components.core) {
                throw new Error('Core component not available');
            }

            return await this.components.core.sendMediaStatus(files, options);
        }

        /**
         * 添加事件监听器
         */
        addEventListener(event, callback) {
            if (!this.eventListeners.has(event)) {
                this.eventListeners.set(event, []);
            }
            this.eventListeners.get(event).push(callback);
        }

        /**
         * 移除事件监听器
         */
        removeEventListener(event, callback) {
            if (this.eventListeners.has(event)) {
                const listeners = this.eventListeners.get(event);
                const index = listeners.indexOf(callback);
                if (index > -1) {
                    listeners.splice(index, 1);
                }
            }
        }

        /**
         * 触发事件
         */
        dispatchEvent(event, data = {}) {
            if (this.eventListeners.has(event)) {
                this.eventListeners.get(event).forEach(callback => {
                    try {
                        callback({ type: event, detail: data });
                    } catch (error) {
                        this.error('Error in event listener:', error);
                    }
                });
            }

            // 也触发 DOM 事件
            if (typeof window !== 'undefined') {
                const customEvent = new CustomEvent(`postStatus:${event}`, {
                    detail: data
                });
                window.dispatchEvent(customEvent);
            }
        }

        /**
         * 日志记录
         */
        log(...args) {
            if (this.config.debug || window.postStatusDebug) {
                console.log(`[${this.config.name}-WAJS]`, ...args);
            }
        }

        /**
         * 错误记录
         */
        error(...args) {
            console.error(`[${this.config.name}-WAJS]`, ...args);
        }

        /**
         * 销毁模块
         */
        destroy() {
            this.log('Destroying Post Status Module (WA-JS)...');

            // 销毁组件
            Object.values(this.components).forEach(component => {
                if (component && typeof component.destroy === 'function') {
                    component.destroy();
                }
            });

            // 清理事件监听器
            this.eventListeners.clear();

            // 重置状态
            this.state = {
                initialized: false,
                ready: false,
                error: null,
                apiType: 'WAJS'
            };

            this.components = {};

            this.log('✅ Post Status Module (WA-JS) destroyed');
        }
    }

    /**
     * 模块初始化函数
     */
    function initializePostStatusModuleWAJS() {
        // 检查是否已经初始化
        if (window.postStatusModuleWAJS) {
            return window.postStatusModuleWAJS;
        }

        // 创建模块实例
        const module = new PostStatusModuleWAJS();
        
        // 添加到全局
        window.postStatusModuleWAJS = module;
        
        // 也提供通用别名
        window.postStatusModule = module;

        // 监听 WPP 加载完成事件
        window.addEventListener('wppLoaded', (event) => {
            console.log('✅ [PostStatus-WAJS] WPP loaded event received, initializing...');
            module.init().catch(error => {
                console.error('❌ [PostStatus-WAJS] Failed to initialize after WPP loaded:', error);
            });
        });
        
        // 智能初始化 - 等待 WhatsApp 和 WPP 准备就绪
        const smartInit = () => {
            const checkReadiness = () => {
                const whatsappReady = document.querySelector('#side') !== null;
                const wppReady = typeof WPP !== 'undefined' && (WPP.isReady || WPP.status);
                
                if (whatsappReady && wppReady) {
                    console.log('✅ [PostStatus-WAJS] WhatsApp Web and WPP ready, initializing...');
                    module.init();
                    return true;
                } else if (whatsappReady) {
                    console.log('⏳ [PostStatus-WAJS] WhatsApp Web ready, waiting for WPP...');
                }
                return false;
            };

            // 立即检查
            if (checkReadiness()) {
                return;
            }

            // 定期检查（减少到20秒，因为有 wppLoaded 事件监听）
            let attempts = 0;
            const maxAttempts = 20;
            
            const checkInterval = setInterval(() => {
                attempts++;
                
                if (checkReadiness()) {
                    clearInterval(checkInterval);
                } else if (attempts >= maxAttempts) {
                    console.log('⏳ [PostStatus-WAJS] Waiting for wppLoaded event...');
                    clearInterval(checkInterval);
                    // 不再自动初始化，等待 wppLoaded 事件
                }
            }, 1000);
        };

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', smartInit);
        } else {
            // 延迟一点确保其他模块加载完成
            setTimeout(smartInit, 2000);
        }

        return module;
    }

    /**
     * 模块导出
     */
    if (typeof window !== 'undefined') {
        // 浏览器环境
        window.PostStatusModuleWAJS = PostStatusModuleWAJS;
        window.initializePostStatusModuleWAJS = initializePostStatusModuleWAJS;
        
        // 自动初始化
        initializePostStatusModuleWAJS();
        
    } else if (typeof module !== 'undefined' && module.exports) {
        // Node.js环境
        module.exports = {
            PostStatusModuleWAJS,
            initializePostStatusModuleWAJS
        };
    }

    /**
     * 全局API暴露
     */
    if (typeof window !== 'undefined') {
        // 提供简化的全局API
        window.PostStatus = {
            show: () => {
                return window.postStatusModule?.show() || false;
            },
            sendText: (text, options) => {
                return window.postStatusModule?.sendTextStatus(text, options);
            },
            sendMedia: (files, options) => {
                return window.postStatusModule?.sendMediaStatus(files, options);
            },
            getStatus: () => {
                return window.postStatusModule?.getStatus() || { ready: false };
            },
            api: 'WAJS',
            version: MODULE_CONFIG.version
        };
        
        console.log('✅ Post Status Module (WA-JS) loaded - Version', MODULE_CONFIG.version);
    }

})();

