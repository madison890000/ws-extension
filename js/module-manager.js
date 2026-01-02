/**
 * WhatsUp+ Module Manager
 * 统一的模块管理和懒加载系统
 * 
 * @version 1.0.0
 * @author WhatsUp+ Team
 */

(function(window) {
    'use strict';

    /**
     * 模块管理器类
     */
    class ModuleManager {
        constructor() {
            this.modules = new Map();
            this.loadingPromises = new Map();
            this.dependencies = new Map();
            this.initialized = false;
        }

        /**
         * 初始化模块管理器
         */
        init() {
            if (this.initialized) {
                console.warn('[ModuleManager] Already initialized');
                return;
            }

            if (window.WupeDebug) {
                WupeDebug.log('[ModuleManager] Initializing...');
            }
            
            // 注册所有模块
            this.registerAllModules();
            
            this.initialized = true;
            if (window.WupeDebug) {
                WupeDebug.log('[ModuleManager] ✅ Initialized with', this.modules.size, 'modules');
            }
        }

        /**
         * 注册所有模块
         */
        registerAllModules() {
            // 消息群发模块
            this.register('message-broadcast', {
                name: '消息群发',
                description: '批量发送消息到多个联系人或群组',
                path: 'modules/01-message-broadcast',
                css: ['styles.css'],
                scripts: [
                    'locales.js',
                    'storage.js',
                    'core.js',
                    'ui.js',
                    'integration.js',
                    'index.js'
                ],
                globalVar: 'MessageBroadcast',
                dependencies: [],
                priority: 1
            });

            // 自动化回复模块
            this.register('automation', {
                name: '自动化回复',
                description: '基于规则的自动回复系统',
                path: 'modules/02-automation',
                css: ['styles.css'],
                scripts: [
                    'locales.js',
                    'core.js',
                    'ui.js',
                    'integration.js',
                    'index.js'
                ],
                globalVar: 'AutomationRules',
                dependencies: [],
                priority: 2
            });

            // 代理网络模块
            this.register('proxy-network', {
                name: '代理网络',
                description: '代理网络管理和配置',
                path: 'modules/03-proxy-network',
                css: ['styles.css'],
                scripts: [
                    'locales.js',
                    'core.js',
                    'ui.js',
                    'integration.js',
                    'index.js'
                ],
                globalVar: 'ProxyNetwork',
                dependencies: [],
                priority: 3
            });

            // 联系人管理模块
            this.register('contact-management', {
                name: '联系人管理',
                description: '联系人导入导出和管理',
                path: 'modules/04-contact-management',
                css: ['styles.css'],
                scripts: [
                    'export-contacts.js'
                ],
                globalVar: 'ContactManagement',
                dependencies: [],
                priority: 2
            });

            // 隐私管理器模块
            this.register('privacy-manager', {
                name: '隐私管理器',
                description: '隐私保护和隐身模式',
                path: 'modules/18-privacy-manager',
                css: ['styles.css'],
                scripts: [
                    'locales.js',
                    'storage.js',
                    'simple-core.js',
                    'simple-modal.js',
                    'index.js'
                ],
                globalVar: 'PrivacyManager',
                dependencies: [],
                priority: 1
            });

            // 发送给非联系人模块
            this.register('send-to-non-contact', {
                name: '发送给非联系人',
                description: '通过手机号直接发送消息',
                path: 'modules/send-to-non-contact',
                css: ['styles.css'],
                scripts: [
                    'countries.js',
                    'locales.js',
                    'ui.js',
                    'integration.js',
                    'index.js'
                ],
                globalVar: 'SendToNonContact',
                globalFunction: 'openNonContactDialog', // 全局函数名
                dependencies: [],
                priority: 1
            });

            // 发布状态模块
            this.register('post-status', {
                name: '发布状态',
                description: '发布WhatsApp状态',
                path: 'modules/post-status',
                css: ['styles.css'],
                scripts: [
                    'locales.js',
                    'core.js',
                    'ui.js',
                    'integration.js',
                    'index.js'
                ],
                globalVar: 'PostStatus',
                dependencies: [],
                priority: 2
            });

            // 群组管理模块
            this.register('group-management', {
                name: '群组管理',
                description: '群组工具和管理功能',
                path: 'modules/05-group-management',
                css: ['styles.css'],
                scripts: [
                    'locales.js',
                    'storage.js',
                    'core.js',
                    'tools-for-groups.js',
                    'tools-for-groups-methods.js',
                    'tools-for-groups-operations.js',
                    'tools-for-groups-utils.js',
                    'ui.js',
                    'index.js'
                ],
                globalVar: 'GroupManagement',
                dependencies: [],
                priority: 2
            });

            // 联系人导出模块
            this.register('export-contacts', {
                name: '导出联系人',
                description: '导出WhatsApp联系人',
                path: 'modules/04-contact-management',
                css: ['styles.css'],
                scripts: [
                    'export-contacts.js'
                ],
                globalVar: 'ExportContacts',
                globalFunction: 'exportContactsToExcel',
                dependencies: [],
                priority: 2
            });

            // 聊天机器人流程模块
            this.register('chatbot-flow', {
                name: '聊天机器人流程',
                description: '可视化流程设计器',
                path: 'modules/20-chatbot-flow',
                css: ['styles.css'],
                scripts: [
                    'locales.js',
                    'storage.js',
                    'nodes.js',
                    'core.js',
                    'ui.js',
                    'integration.js',
                    'index.js'
                ],
                globalVar: 'ChatbotFlow',
                dependencies: [],
                priority: 3
            });
        }

        /**
         * 注册模块
         * @param {string} moduleId - 模块ID
         * @param {Object} config - 模块配置
         */
        register(moduleId, config) {
            if (this.modules.has(moduleId)) {
                console.warn(`[ModuleManager] Module ${moduleId} already registered`);
                return;
            }

            const moduleConfig = {
                id: moduleId,
                loaded: false,
                loading: false,
                instance: null,
                error: null,
                loadTime: null,
                ...config
            };

            this.modules.set(moduleId, moduleConfig);
            
            if (window.WupeDebug) {
                window.WupeDebug.log(`Module registered: ${moduleId}`);
            }
        }

        /**
         * 加载模块
         * @param {string} moduleId - 模块ID
         * @returns {Promise<any>} 模块实例
         */
        async load(moduleId) {
            const module = this.modules.get(moduleId);
            
            if (!module) {
                throw new Error(`Module ${moduleId} not found`);
            }

            // 如果已加载，直接返回
            if (module.loaded && module.instance) {
                return module.instance;
            }

            // 如果正在加载，返回加载Promise
            if (module.loading && this.loadingPromises.has(moduleId)) {
                return this.loadingPromises.get(moduleId);
            }

            // 开始加载
            module.loading = true;
            const startTime = Date.now();

            const loadPromise = (async () => {
                try {
                    if (window.WupeDebug) {
                        WupeDebug.log(`[ModuleManager] Loading module: ${moduleId}`);
                    }
                    
                    // 检查依赖
                    await this.loadDependencies(module);
                    
                    // 加载CSS
                    if (module.css && module.css.length > 0) {
                        await this.loadStyles(module);
                    }
                    
                    // 加载JavaScript
                    if (module.scripts && module.scripts.length > 0) {
                        await this.loadScripts(module);
                    }
                    
                    // 等待模块初始化
                    await this.waitForModule(module);
                    
                    // 获取模块实例
                    const instance = module.globalVar ? window[module.globalVar] : true;
                    
                    module.instance = instance;
                    module.loaded = true;
                    module.loading = false;
                    module.loadTime = Date.now() - startTime;
                    module.error = null;
                    
                    if (window.WupeDebug) {
                        WupeDebug.log(`[ModuleManager] ✅ Module ${moduleId} loaded in ${module.loadTime}ms`);
                    }
                    
                    return instance;
                    
                } catch (error) {
                    module.loading = false;
                    module.error = error;
                    
                    console.error(`[ModuleManager] ❌ Failed to load module ${moduleId}:`, error);
                    
                    if (window.WupeErrorHandler) {
                        window.WupeErrorHandler.handle(error, {
                            module: 'ModuleManager',
                            moduleId: moduleId,
                            action: 'load'
                        });
                    }
                    
                    throw error;
                }
            })();

            this.loadingPromises.set(moduleId, loadPromise);
            
            try {
                const result = await loadPromise;
                return result;
            } finally {
                this.loadingPromises.delete(moduleId);
            }
        }

        /**
         * 加载模块依赖
         * @param {Object} module - 模块配置
         */
        async loadDependencies(module) {
            if (!module.dependencies || module.dependencies.length === 0) {
                return;
            }

            if (window.WupeDebug) {
                WupeDebug.log(`[ModuleManager] Loading dependencies for ${module.id}:`, module.dependencies);
            }

            for (const depId of module.dependencies) {
                await this.load(depId);
            }
        }

        /**
         * 加载样式文件
         * @param {Object} module - 模块配置
         */
        async loadStyles(module) {
            const promises = module.css.map(cssFile => {
                const href = `${module.path}/${cssFile}`;
                return this.loadStyleFile(href);
            });

            await Promise.all(promises);
        }

        /**
         * 加载单个样式文件
         * @param {string} href - CSS文件路径
         */
        loadStyleFile(href) {
            return new Promise((resolve, reject) => {
                // 检查是否已加载
                const existingLink = document.querySelector(`link[href="${chrome.runtime.getURL(href)}"]`);
                if (existingLink) {
                    resolve();
                    return;
                }

                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = chrome.runtime.getURL(href);
                link.onload = () => {
                    if (window.WupeDebug) {
                        window.WupeDebug.log(`CSS loaded: ${href}`);
                    }
                    resolve();
                };
                link.onerror = () => {
                    reject(new Error(`Failed to load CSS: ${href}`));
                };
                document.head.appendChild(link);
            });
        }

        /**
         * 加载脚本文件
         * @param {Object} module - 模块配置
         */
        async loadScripts(module) {
            // 按顺序加载脚本
            for (const scriptFile of module.scripts) {
                const src = `${module.path}/${scriptFile}`;
                await this.loadScriptFile(src);
            }
        }

        /**
         * 加载单个脚本文件
         * @param {string} src - JavaScript文件路径
         */
        loadScriptFile(src) {
            return new Promise((resolve, reject) => {
                // 检查是否已加载
                const existingScript = document.querySelector(`script[src="${chrome.runtime.getURL(src)}"]`);
                if (existingScript) {
                    resolve();
                    return;
                }

                const script = document.createElement('script');
                script.src = chrome.runtime.getURL(src);
                script.onload = () => {
                    if (window.WupeDebug) {
                        window.WupeDebug.log(`Script loaded: ${src}`);
                    }
                    resolve();
                };
                script.onerror = () => {
                    reject(new Error(`Failed to load script: ${src}`));
                };
                document.head.appendChild(script);
            });
        }

        /**
         * 等待模块初始化
         * @param {Object} module - 模块配置
         */
        waitForModule(module) {
            if (!module.globalVar) {
                return Promise.resolve();
            }

            return new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error(`Module ${module.id} initialization timeout`));
                }, 10000); // 10秒超时

                const checkInterval = setInterval(() => {
                    const moduleInstance = window[module.globalVar];
                    
                    if (moduleInstance) {
                        // 检查是否有initialized属性
                        if (moduleInstance.initialized === true || typeof moduleInstance.initialized === 'undefined') {
                            clearInterval(checkInterval);
                            clearTimeout(timeout);
                            resolve();
                        }
                    }
                }, 100);
            });
        }

        /**
         * 检查模块是否已加载
         * @param {string} moduleId - 模块ID
         * @returns {boolean}
         */
        isLoaded(moduleId) {
            const module = this.modules.get(moduleId);
            return module ? module.loaded : false;
        }

        /**
         * 检查模块是否正在加载
         * @param {string} moduleId - 模块ID
         * @returns {boolean}
         */
        isLoading(moduleId) {
            const module = this.modules.get(moduleId);
            return module ? module.loading : false;
        }

        /**
         * 获取模块信息
         * @param {string} moduleId - 模块ID
         * @returns {Object|null}
         */
        getModuleInfo(moduleId) {
            return this.modules.get(moduleId) || null;
        }

        /**
         * 获取所有模块信息
         * @returns {Array}
         */
        getAllModules() {
            return Array.from(this.modules.values());
        }

        /**
         * 获取已加载的模块
         * @returns {Array}
         */
        getLoadedModules() {
            return this.getAllModules().filter(m => m.loaded);
        }

        /**
         * 预加载模块（不阻塞）
         * @param {string} moduleId - 模块ID
         */
        preload(moduleId) {
            this.load(moduleId).catch(error => {
                console.warn(`[ModuleManager] Preload failed for ${moduleId}:`, error);
            });
        }

        /**
         * 批量预加载模块
         * @param {Array<string>} moduleIds - 模块ID数组
         */
        preloadMultiple(moduleIds) {
            moduleIds.forEach(id => this.preload(id));
        }

        /**
         * 卸载模块
         * @param {string} moduleId - 模块ID
         * @returns {boolean} 是否成功卸载
         */
        async unload(moduleId) {
            const module = this.modules.get(moduleId);
            
            if (!module) {
                console.warn(`[ModuleManager] Module ${moduleId} not found`);
                return false;
            }

            if (!module.loaded) {
                console.warn(`[ModuleManager] Module ${moduleId} is not loaded`);
                return false;
            }

            try {
                if (window.WupeDebug) {
                    WupeDebug.log(`[ModuleManager] Unloading module: ${moduleId}`);
                }

                // 调用模块的清理方法（如果存在）
                if (module.instance && typeof module.instance.destroy === 'function') {
                    module.instance.destroy();
                }

                if (module.instance && typeof module.instance.cleanup === 'function') {
                    module.instance.cleanup();
                }

                // 移除全局变量
                if (module.globalVar && window[module.globalVar]) {
                    delete window[module.globalVar];
                }

                // 移除样式表（可选，通常保留样式）
                if (module.removeStyles && module.css) {
                    module.css.forEach(cssFile => {
                        const href = chrome.runtime.getURL(`${module.path}/${cssFile}`);
                        const link = document.querySelector(`link[href="${href}"]`);
                        if (link) {
                            link.remove();
                        }
                    });
                }

                // 重置模块状态
                module.loaded = false;
                module.instance = null;
                module.loadTime = null;

                if (window.WupeDebug) {
                    WupeDebug.log(`[ModuleManager] ✅ Module ${moduleId} unloaded`);
                }
                return true;

            } catch (error) {
                console.error(`[ModuleManager] ❌ Failed to unload module ${moduleId}:`, error);
                
                if (window.WupeErrorHandler) {
                    window.WupeErrorHandler.handle(error, {
                        module: 'ModuleManager',
                        moduleId: moduleId,
                        action: 'unload'
                    });
                }
                
                return false;
            }
        }

        /**
         * 重新加载模块
         * @param {string} moduleId - 模块ID
         * @returns {Promise<any>} 模块实例
         */
        async reload(moduleId) {
            await this.unload(moduleId);
            return await this.load(moduleId);
        }
    }

    // 创建全局单例
    window.WupeModuleManager = new ModuleManager();

    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.WupeModuleManager.init();
        });
    } else {
        window.WupeModuleManager.init();
    }

    if (window.WupeDebug) {
        WupeDebug.log('[ModuleManager] ✅ Initialized');
    }

})(window);

