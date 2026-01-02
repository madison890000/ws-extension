/**
 * WA-JS Page Loader - 页面上下文中的WA-JS加载器
 * 
 * 此脚本运行在页面上下文中（通过script标签注入）
 * 负责加载 wppconnect-wa.js 并初始化 WPP 对象
 * 
 * 版本: 1.0.0
 * 创建: 2025-01-02
 */

(function() {
    'use strict';
    
    console.log('[WA-JS-PageLoader] 🚀 页面上下文加载器启动');
    
    // ========================================
    // 配置
    // ========================================
    
    const CONFIG = {
        SCRIPT_PATH: 'js/public/wppconnect-wa.js',
        LOAD_TIMEOUT: 30000,        // 30秒超时
        READY_CHECK_INTERVAL: 200,  // 200ms检查间隔
        DEBUG_MODE: true
    };
    
    // ========================================
    // 日志工具
    // ========================================
    
    const logger = {
        log: (...args) => {
            if (CONFIG.DEBUG_MODE) {
                console.log('[WA-JS-PageLoader]', ...args);
            }
        },
        warn: (...args) => console.warn('[WA-JS-PageLoader]', ...args),
        error: (...args) => console.error('[WA-JS-PageLoader]', ...args),
        success: (...args) => {
            if (CONFIG.DEBUG_MODE) {
                console.log('[WA-JS-PageLoader] ✅', ...args);
            }
        }
    };
    
    // ========================================
    // 保存扩展ID（首次执行时）
    // ========================================
    
    let EXTENSION_ID = null;
    
    // 尝试从当前脚本获取扩展ID
    if (document.currentScript && document.currentScript.src) {
        const match = document.currentScript.src.match(/chrome-extension:\/\/([^\/]+)/);
        if (match) {
            EXTENSION_ID = match[1];
            logger.log('✅ 从 currentScript 获取到扩展ID:', EXTENSION_ID);
        }
    }
    
    // 如果失败，从已有的扩展脚本中查找
    if (!EXTENSION_ID) {
        const extensionScripts = Array.from(document.scripts).filter(s => 
            s.src && s.src.includes('chrome-extension://')
        );
        
        if (extensionScripts.length > 0) {
            const match = extensionScripts[0].src.match(/chrome-extension:\/\/([^\/]+)/);
            if (match) {
                EXTENSION_ID = match[1];
                logger.log('✅ 从已有脚本获取到扩展ID:', EXTENSION_ID);
            }
        }
    }
    
    if (!EXTENSION_ID) {
        logger.error('❌ 无法获取扩展ID，WA-JS加载器将无法工作');
        logger.log('提示: 请确保此脚本通过扩展注入');
    }
    
    // ========================================
    // 检查是否已加载
    // ========================================
    
    if (window.WPP && window.WPP.isReady) {
        logger.success('WPP 已经加载并就绪');
        dispatchLoadedEvent();
        return;
    }
    
    if (window.__WA_JS_PAGE_LOADER_INITIALIZED__) {
        logger.warn('WA-JS 页面加载器已经初始化，跳过');
        return;
    }
    
    window.__WA_JS_PAGE_LOADER_INITIALIZED__ = true;
    
    // ========================================
    // 加载器类
    // ========================================
    
    class WPPPageLoader {
        constructor() {
            this.isLoading = false;
            this.isLoaded = false;
            this.loadStartTime = null;
            this.loadEndTime = null;
            this.loadDuration = 0;
        }
        
        /**
         * 开始加载 WPP
         */
        async load() {
            if (this.isLoaded) {
                logger.log('WPP 已加载');
                return window.WPP;
            }
            
            if (this.isLoading) {
                logger.log('WPP 正在加载中，等待...');
                return await this.waitForWPP();
            }
            
            this.isLoading = true;
            this.loadStartTime = performance.now();
            
            try {
                logger.log('🔄 开始加载 WPP...');
                
                // 1. 注入脚本
                await this.injectScript();
                
                // 2. 等待 WPP 就绪
                const wpp = await this.waitForWPP();
                
                this.isLoaded = true;
                this.loadEndTime = performance.now();
                this.loadDuration = this.loadEndTime - this.loadStartTime;
                
                logger.success(`WPP 加载完成 (耗时: ${Math.round(this.loadDuration)}ms)`);
                
                // 触发加载完成事件
                dispatchLoadedEvent();
                
                return wpp;
                
            } catch (error) {
                logger.error('❌ WPP 加载失败:', error);
                dispatchErrorEvent(error);
                throw error;
            } finally {
                this.isLoading = false;
            }
        }
        
        /**
         * 注入 wppconnect-wa.js 脚本
         */
        injectScript() {
            return new Promise((resolve, reject) => {
                // 检查脚本是否已存在
                const existing = document.querySelector('script[src*="wppconnect-wa.js"]');
                if (existing) {
                    logger.log('wppconnect-wa.js 脚本已存在');
                    resolve();
                    return;
                }
                
                logger.log('📦 注入 wppconnect-wa.js 脚本到页面上下文...');
                
                // 使用保存的扩展ID
                if (!EXTENSION_ID) {
                    logger.error('❌ 扩展ID未保存，无法注入脚本');
                    reject(new Error('扩展ID不可用'));
                    return;
                }
                
                logger.log('使用扩展ID:', EXTENSION_ID);
                
                const script = document.createElement('script');
                script.src = `chrome-extension://${EXTENSION_ID}/${CONFIG.SCRIPT_PATH}`;
                script.async = true;
                script.id = 'wppconnect-wa-script';
                
                script.onload = () => {
                    logger.success('wppconnect-wa.js 脚本加载完成');
                    resolve();
                };
                
                script.onerror = (error) => {
                    logger.error('wppconnect-wa.js 脚本加载失败:', error);
                    reject(new Error('wppconnect-wa.js 加载失败'));
                };
                
                // 注入到页面
                (document.head || document.documentElement).appendChild(script);
            });
        }
        
        /**
         * 等待 WPP 对象就绪
         */
        waitForWPP() {
            return new Promise((resolve, reject) => {
                logger.log('⏳ 等待 WPP 对象初始化...');
                
                const startTime = Date.now();
                let attempts = 0;
                
                const checkReady = setInterval(() => {
                    attempts++;
                    
                    // 检查超时
                    if (Date.now() - startTime > CONFIG.LOAD_TIMEOUT) {
                        clearInterval(checkReady);
                        const error = new Error(`WPP 初始化超时 (等待了 ${CONFIG.LOAD_TIMEOUT}ms)`);
                        logger.error('❌', error.message);
                        reject(error);
                        return;
                    }
                    
                    // 检查 WPP 对象
                    if (window.WPP) {
                        if (window.WPP.isReady) {
                            clearInterval(checkReady);
                            logger.success('✅ WPP 对象已就绪');
                            this.logWPPInfo();
                            resolve(window.WPP);
                        } else {
                            // WPP 存在但还没 ready
                            logger.log(`  WPP 存在但未就绪 (尝试 ${attempts}/${Math.floor(CONFIG.LOAD_TIMEOUT / CONFIG.READY_CHECK_INTERVAL)})`);
                        }
                    } else {
                        // WPP 还不存在
                        if (attempts % 10 === 0) {
                            logger.log(`  等待 WPP 对象... (尝试 ${attempts})`);
                        }
                    }
                }, CONFIG.READY_CHECK_INTERVAL);
            });
        }
        
        /**
         * 打印 WPP 信息
         */
        logWPPInfo() {
            try {
                if (!window.WPP) return;
                
                logger.log('📊 WPP 信息:');
                logger.log('  - 版本:', window.WPP.version || '未知');
                logger.log('  - isReady:', window.WPP.isReady);
                
                // 列出可用的模块
                const modules = Object.keys(window.WPP).filter(key => 
                    typeof window.WPP[key] === 'object' && 
                    window.WPP[key] !== null &&
                    !key.startsWith('_')
                );
                
                logger.log('  - 可用模块 (' + modules.length + '):', modules.slice(0, 10).join(', ') + (modules.length > 10 ? '...' : ''));
                
                // 检查关键模块
                const criticalModules = ['chat', 'conn', 'contact', 'group', 'msg'];
                const availableModules = criticalModules.filter(m => window.WPP[m]);
                
                logger.log('  - 关键模块:', availableModules.join(', '));
                
                if (availableModules.length < criticalModules.length) {
                    const missing = criticalModules.filter(m => !window.WPP[m]);
                    logger.warn('  ⚠️ 缺少模块:', missing.join(', '));
                }
                
            } catch (error) {
                logger.warn('无法获取 WPP 信息:', error.message);
            }
        }
        
        /**
         * 获取加载状态
         */
        getStatus() {
            return {
                isLoading: this.isLoading,
                isLoaded: this.isLoaded,
                loadDuration: this.loadDuration,
                wppAvailable: !!window.WPP,
                wppReady: !!(window.WPP && window.WPP.isReady)
            };
        }
    }
    
    // ========================================
    // 事件触发
    // ========================================
    
    /**
     * 触发加载完成事件
     */
    function dispatchLoadedEvent() {
        const event = new CustomEvent('wppLoaded', {
            detail: {
                wpp: window.WPP,
                timestamp: Date.now(),
                version: window.WPP?.version || 'unknown'
            }
        });
        window.dispatchEvent(event);
        document.dispatchEvent(event);
        
        logger.success('🎉 触发 wppLoaded 事件');
    }
    
    /**
     * 触发错误事件
     */
    function dispatchErrorEvent(error) {
        const event = new CustomEvent('wppLoadError', {
            detail: {
                error: error.message,
                timestamp: Date.now()
            }
        });
        window.dispatchEvent(event);
        document.dispatchEvent(event);
        
        logger.error('💥 触发 wppLoadError 事件');
    }
    
    // ========================================
    // 创建全局实例并自动加载
    // ========================================
    
    const loader = new WPPPageLoader();
    window.__WPP_PAGE_LOADER__ = loader;
    
    // 自动开始加载
    logger.log('🔄 自动开始加载 WPP...');
    
    // 使用 setTimeout 确保页面已完全加载
    setTimeout(() => {
        loader.load().catch(error => {
            logger.error('自动加载失败:', error);
        });
    }, 1000);
    
    // 暴露便捷方法到全局
    window.loadWPP = () => loader.load();
    window.getWPPStatus = () => loader.getStatus();
    window.getExtensionId = () => EXTENSION_ID;
    
    logger.success('✅ WPP 页面加载器已初始化');
    logger.log('💡 手动加载: window.loadWPP()');
    logger.log('💡 查看状态: window.getWPPStatus()');
    logger.log('💡 查看扩展ID: window.getExtensionId()');
    
})();

