/**
 * WUPE Store 预加载脚本
 * 在页面上下文中预加载常用的 Store 模块
 * 提高功能可用性和稳定性
 * 
 * 使用方法:
 * 1. 将此文件放到 js/ 目录
 * 2. 在 manifest.json 的 web_accessible_resources 中添加此文件
 * 3. 在 mainscript.js 中注入此脚本（在其他脚本之前）
 * 4. 重新加载扩展
 */

(function() {
    'use strict';
    
    
    /**
     * 核心模块映射表
     * key: 友好名称, value: 实际模块名
     */
    const CORE_MODULES = {
        // === 消息相关 ===
        'SendMsgChatAction': 'WAWebSendMsgChatAction',
        'SendTextMsgAction': 'WAWebSendTextMsgAction',
        'SendMediaMsgAction': 'WAWebSendMediaMsgAction',
        
        // === 数据集合 ===
        'ChatCollection': 'WAWebChatCollection',
        'ContactCollection': 'WAWebContactCollection',
        'MsgCollection': 'WAWebMsgCollection',
        'StatusCollection': 'WAWebStatusCollection',
        
        // === 用户和状态 ===
        'UserPrefs': 'WAWebUserPrefsMeUser',
        'Presence': 'WAWebPresence',
        'Cmd': 'WAWebCmd',
        
        // === 媒体处理 ===
        'MediaUpload': 'WAWebMediaUpload',
        'MediaPrep': 'WAWebMediaPrep',
        'MediaDownload': 'WAWebMediaDownload',
        
        // === 群组管理 ===
        'GroupUtils': 'WAWebGroupUtils',
        'GroupMetadata': 'WAWebGroupMetadata',
        'GroupInvite': 'WAWebGroupInvite',
        
        // === 其他重要模块 ===
        'ChatState': 'WAWebChatState',
        'Wap': 'WAWebWapQuery',
        'MsgKey': 'WAWebMsgKey'
    };
    
    /**
     * 等待 require 函数可用
     */
    function waitForRequire() {
        return new Promise((resolve) => {
            let attempts = 0;
            const maxAttempts = 50;
            
            const check = () => {
                attempts++;
                
                if (typeof window.require === 'function') {
                    resolve(true);
                } else if (attempts >= maxAttempts) {
                    console.warn('[WUPE-Store-Preload] ⚠️ require 超时');
                    resolve(false);
                } else {
                    setTimeout(check, 100);
                }
            };
            
            check();
        });
    }
    
    /**
     * 预加载单个模块
     */
    function loadModule(key, moduleName) {
        try {
            const module = window.require(moduleName);
            if (module) {
                return { success: true, module };
            } else {
                return { success: false, reason: '模块返回 null' };
            }
        } catch (error) {
            return { success: false, reason: error.message };
        }
    }
    
    /**
     * 预加载所有核心模块
     */
    async function preloadModules() {
        
        // 等待 require 可用
        const requireReady = await waitForRequire();
        if (!requireReady) {
            console.error('[WUPE-Store-Preload] ❌ require 不可用，无法预加载');
            return null;
        }
        
        const loadedModules = {};
        const failedModules = [];
        let loadCount = 0;
        
        // 加载所有模块
        for (const [key, moduleName] of Object.entries(CORE_MODULES)) {
            const result = loadModule(key, moduleName);
            
            if (result.success) {
                loadedModules[key] = result.module;
                loadCount++;
            } else {
                failedModules.push({ key, moduleName, reason: result.reason });
                // 不再打印每个失败的模块，在统计中汇总显示
            }
        }
        
        // 计算统计信息
        const stats = {
            total: Object.keys(CORE_MODULES).length,
            loaded: loadCount,
            failed: failedModules.length,
            successRate: Math.round((loadCount / Object.keys(CORE_MODULES).length) * 100)
        };
        
        if (stats.failed > 0) {
            // Some legacy modules not loaded (normal, new API works fine)
        }
        
        // 创建增强的 Store 对象
        window.StoreEnhanced = {
            // 预加载的模块
            ...loadedModules,
            
            // 模块映射表
            _moduleMap: CORE_MODULES,
            
            // 已加载的模块列表
            _loaded: Object.keys(loadedModules),
            
            // 失败的模块列表
            _failed: failedModules,
            
            // 统计信息
            _stats: stats,
            
            /**
             * 获取模块（带缓存和降级）
             */
            getModule(name) {
                // 1. 从预加载的模块获取
                if (loadedModules[name]) {
                    return loadedModules[name];
                }
                
                // 2. 从原生 Store 获取
                if (window.Store && window.Store[name]) {
                    return window.Store[name];
                }
                
                // 3. 尝试 require
                try {
                    const moduleName = CORE_MODULES[name];
                    if (moduleName) {
                        const module = window.require(moduleName);
                        if (module) {
                            // 缓存起来
                            loadedModules[name] = module;
                            return module;
                        }
                    }
                } catch (e) {
                    console.warn(`[WUPE-Store-Preload] 无法加载模块 ${name}:`, e.message);
                }
                
                return null;
            },
            
            /**
             * 检查模块是否可用
             */
            hasModule(name) {
                return !!this.getModule(name);
            },
            
            /**
             * 获取所有已加载的模块名称
             */
            getLoadedModules() {
                return [...this._loaded];
            },
            
            /**
             * 获取统计信息
             */
            getStats() {
                return { ...this._stats };
            },
            
            /**
             * 重新加载失败的模块 (手动调用，不自动重试)
             * 使用方法: window.StoreEnhanced.retryFailedModules()
             */
            retryFailedModules() {
                
                if (this._failed.length === 0) {
                    return { retrySuccess: 0, stillFailed: 0 };
                }
                
                const stillFailed = [];
                let retrySuccess = 0;
                
                for (const failed of this._failed) {
                    const result = loadModule(failed.key, failed.moduleName);
                    
                    if (result.success) {
                        loadedModules[failed.key] = result.module;
                        this._loaded.push(failed.key);
                        retrySuccess++;
                        // Retry successful for ${failed.key}
                    } else {
                        stillFailed.push(failed);
                    }
                }
                
                this._failed = stillFailed;
                this._stats.loaded += retrySuccess;
                this._stats.failed = stillFailed.length;
                this._stats.successRate = Math.round((this._stats.loaded / this._stats.total) * 100);
                
                // Manual retry completed: ${retrySuccess} success, ${stillFailed.length} still failed
                
                return {
                    retrySuccess,
                    stillFailed: stillFailed.length
                };
            }
        };
        
        // Store preload completed
        
        return window.StoreEnhanced;
    }
    
    /**
     * 确保原生 Store 也可用
     */
    async function ensureNativeStore() {
        
        let attempts = 0;
        const maxAttempts = 50;
        
        return new Promise((resolve) => {
            const check = () => {
                attempts++;
                
                if (window.Store && window.Store.Chat && window.Store.Contact) {
                    resolve(true);
                } else if (attempts >= maxAttempts) {
                    console.warn('[WUPE-Store-Preload] ⚠️ 原生 Store 未完全就绪');
                    resolve(false);
                } else {
                    setTimeout(check, 100);
                }
            };
            
            check();
        });
    }
    
    /**
     * 初始化
     */
    async function initialize() {
        
        // 1. 等待原生 Store
        await ensureNativeStore();
        
        // 2. 预加载模块
        const storeEnhanced = await preloadModules();
        
        if (storeEnhanced) {
            // 失败的模块说明
            if (storeEnhanced._failed.length > 0) {
                // Some legacy modules failed to load (normal, using new API)
                // Manual retry available: StoreEnhanced.retryFailedModules()
            }
            
            // 触发就绪事件
            window.dispatchEvent(new CustomEvent('wupeStorePreloaded', {
                detail: storeEnhanced.getStats()
            }));
            
        } else {
            console.error('[WUPE-Store-Preload] ❌ 初始化失败');
        }
    }
    
    // 启动初始化
    initialize();
    
})();

