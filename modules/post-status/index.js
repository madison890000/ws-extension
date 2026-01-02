/**
 * Post Status Module - Main Entry Point
 * Post Status功能的主入口文件
 */

(function() {
    'use strict';

    // 模块配置
    const MODULE_CONFIG = {
        name: 'PostStatus',
        version: '1.0.0',
        description: 'WhatsApp Status posting functionality',
        dependencies: ['WUPE', 'alertify', 'toastr'],
        debug: false
    };

    // 模块状态
    let moduleState = {
        initialized: false,
        ready: false,
        error: null
    };

    /**
     * 主模块类
     */
    class PostStatusModule {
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
                this.log('Initializing Post Status Module...');
                
                // 检查依赖
                await this.checkDependencies();
                
                // 初始化组件
                await this.initializeComponents();
                
                // 设置事件监听
                this.setupEventListeners();
                
                // 标记为已初始化
                this.state.initialized = true;
                this.state.ready = true;
                
                this.log('Post Status Module initialized successfully');
                
                // 触发初始化完成事件
                this.dispatchEvent('moduleInitialized', {
                    module: this.config.name,
                    version: this.config.version
                });
                
                return true;
                
            } catch (error) {
                this.error('Failed to initialize Post Status Module:', error);
                console.error(error); // 确保堆栈被打印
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

            // 检查WUPE API（可能需要等待）
            if (typeof window.WUPE === 'undefined') {
                this.log('WUPE API not ready, waiting...');
                await this.waitForWUPE();
            }

            if (missing.length > 0) {
                throw new Error(`Missing dependencies: ${missing.join(', ')}`);
            }

            this.log('All dependencies are available');
        }

        /**
         * 等待WUPE API准备就绪（支持降级模式）
         */
        waitForWUPE() {
            return new Promise((resolve, reject) => {
                let attempts = 0;
                const maxAttempts = 15; // 减少到15秒
                
                const checkWUPE = () => {
                    attempts++;
                    
                    // 检查WUPE API是否可用
                    if (typeof window.WUPE !== 'undefined') {
                        if (window.WUPE.status || window.WUPE._mode) {
                            this.log(`WUPE API is ready (mode: ${window.WUPE._mode || 'unknown'})`);
                            resolve();
                            return;
                        }
                    }
                    
                    // 检查是否有wupeApi实例
                    if (typeof window.wupeApi !== 'undefined' && window.wupeApi.isInitialized) {
                        this.log('WUPE API instance detected as initialized');
                        // 再等待一点时间让WUPE对象创建
                        setTimeout(() => {
                            if (typeof window.WUPE !== 'undefined') {
                                resolve();
                            } else {
                                this.log('WUPE object still not available, but API instance is ready');
                                resolve(); // 允许继续，可能在降级模式下工作
                            }
                        }, 1000);
                        return;
                    }
                    
                    if (attempts >= maxAttempts) {
                        this.log('WUPE API timeout, but continuing with module initialization');
                        resolve(); // 不再拒绝，允许模块继续初始化
                        return;
                    }
                    
                    if (attempts % 5 === 0) {
                        this.log(`Waiting for WUPE API... attempt ${attempts}/${maxAttempts}`);
                    }
                    
                    setTimeout(checkWUPE, 1000);
                };
                
                checkWUPE();
            });
        }

        /**
         * 初始化组件
         */
        async initializeComponents() {
            this.log('Initializing components...');
            
            // 初始化数据库
            if (typeof window.postStatusDB !== 'undefined') {
                try {
                    await window.postStatusDB.init();
                    this.log('Database initialized successfully');
                    
                    // 尝试从 localStorage 迁移数据
                    try {
                        const result = await window.postStatusDB.migrateFromLocalStorage();
                        if (result.migratedCount > 0) {
                            this.log(`Migrated ${result.migratedCount} scheduled statuses from localStorage`);
                        }
                    } catch (migrateError) {
                        this.log('Migration from localStorage failed (this is normal if no old data exists):', migrateError.message);
                    }
                } catch (error) {
                    this.log('Database initialization failed:', error);
                    // 不阻止模块初始化，允许降级到 localStorage
                }
            }
            
            // 初始化核心功能
            if (typeof window.postStatusCore !== 'undefined') {
                this.components.core = window.postStatusCore;
                this.components.core.init();
            } else {
                throw new Error('Post Status Core not found');
            }

            // 初始化UI组件
            if (typeof window.postStatusUI !== 'undefined') {
                this.components.ui = window.postStatusUI;
                this.components.ui.init();
            } else {
                throw new Error('Post Status UI not found');
            }

            // 初始化集成组件
            if (typeof window.postStatusIntegration !== 'undefined') {
                this.components.integration = window.postStatusIntegration;
                this.components.integration.init();
            } else {
                throw new Error('Post Status Integration not found');
            }

            this.log('All components initialized');
        }

        /**
         * 设置事件监听
         */
        setupEventListeners() {
            // 监听WhatsApp Web状态变化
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
         * WhatsApp准备就绪处理
         */
        onWhatsAppReady() {
            // 确保集成组件正常工作
            if (this.components.integration) {
                this.components.integration.init();
            }
        }

        /**
         * 页面隐藏处理
         */
        onPageHidden() {
            this.log('Page hidden');
            // 暂停不必要的操作
        }

        /**
         * 页面显示处理
         */
        onPageVisible() {
            this.log('Page visible');
            // 恢复操作
        }

        /**
         * 处理模块错误
         */
        handleModuleError(error) {
            // 尝试恢复
            if (!this.state.ready && this.state.initialized) {
                this.log('Attempting to recover from error...');
                setTimeout(() => {
                    this.init();
                }, 5000);
            }
        }

        /**
         * 获取模块状态
         */
        getStatus() {
            const wupeStatus = this.getWUPEStatus();
            return {
                ...this.state,
                config: this.config,
                components: Object.keys(this.components),
                whatsappReady: wupeStatus.available,
                wupeMode: wupeStatus.mode,
                wupeDetails: wupeStatus
            };
        }

        /**
         * 获取WUPE状态详情
         */
        getWUPEStatus() {
            if (typeof window.WUPE !== 'undefined') {
                return {
                    available: true,
                    mode: window.WUPE._mode || 'unknown',
                    hasStatus: !!window.WUPE.status,
                    hasChat: !!window.WUPE.chat,
                    hasPriv: !!window.WUPE.priv
                };
            } else if (typeof window.wupeApi !== 'undefined') {
                return {
                    available: false,
                    mode: 'api-only',
                    initialized: window.wupeApi.isInitialized,
                    hasStatus: false,
                    hasChat: false,
                    hasPriv: false
                };
            } else {
                return {
                    available: false,
                    mode: 'none',
                    initialized: false,
                    hasStatus: false,
                    hasChat: false,
                    hasPriv: false
                };
            }
        }

        /**
         * 显示Post Status界面
         */
        show() {
            // 检查模块状态
            if (!this.state.ready) {
                const wupeStatus = this.getWUPEStatus();
                this.error('Module not ready. WUPE status:', wupeStatus);
                
                // 如果WUPE API可用，尝试再次初始化
                if (wupeStatus.available) {
                    this.log('WUPE is available, attempting to reinitialize...');
                    this.init().then((success) => {
                        if (success) {
                            this.log('Reinitialization completed, trying to show UI again');
                            this.show();
                        } else {
                            this.error('Reinitialization failed: init() returned false. Check initialization logs for details.');
                        }
                    }).catch(error => {
                        this.error('Reinitialization failed:', error);
                    });
                }
                return false;
            }

            // 检查UI组件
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

            // 也触发DOM事件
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
                console.log(`[${this.config.name}]`, ...args);
            }
        }

        /**
         * 错误记录
         */
        error(...args) {
            console.error(`[${this.config.name}]`, ...args);
        }

        /**
         * 销毁模块
         */
        destroy() {
            this.log('Destroying Post Status Module...');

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
                error: null
            };

            this.components = {};

            this.log('Post Status Module destroyed');
        }
    }

    /**
     * 模块初始化函数
     */
    function initializePostStatusModule() {
        // 检查是否已经初始化
        if (window.postStatusModule) {
            return window.postStatusModule;
        }

        // 创建模块实例
        const module = new PostStatusModule();
        
        // 添加到全局
        window.postStatusModule = module;

        // 智能初始化 - 等待 WhatsApp 和 WhatsUp+ 准备就绪
        const smartInit = () => {
            const checkReadiness = () => {
                const whatsappReady = document.querySelector('#side') !== null;
                const whatsupReady = document.getElementById('whatsup-dropdown-menu') !== null;
                
                if (whatsappReady) {
                    module.init();
                    return true;
                }
                return false;
            };

            // 立即检查
            if (checkReadiness()) {
                return;
            }

            // 定期检查
            let attempts = 0;
            const maxAttempts = 30;
            
            const checkInterval = setInterval(() => {
                attempts++;
                
                if (checkReadiness()) {
                    clearInterval(checkInterval);
                } else if (attempts >= maxAttempts) {
                    console.warn('⚠️ Timeout waiting for readiness, initializing anyway...');
                    module.init();
                    clearInterval(checkInterval);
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
        window.PostStatusModule = PostStatusModule;
        window.initializePostStatusModule = initializePostStatusModule;
        
        // 自动初始化
        initializePostStatusModule();
        
    } else if (typeof module !== 'undefined' && module.exports) {
        // Node.js环境
        module.exports = {
            PostStatusModule,
            initializePostStatusModule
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
            }
        };
    }

})();
