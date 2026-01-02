/**
 * WA-JS Loader - WPPConnect/wa-js 懒加载器
 * 
 * 功能:
 * - 按需加载 wppconnect-wa.js 脚本
 * - 等待 WPP 对象初始化完成
 * - 提供加载状态查询
 * - 避免重复加载
 * 
 * 版本: 1.0.0
 * 创建: 2025-01-01
 */

(function(window) {
    'use strict';
    
    // ========================================
    // 配置
    // ========================================
    
    const CONFIG = {
        WA_JS_PATH: 'js/public/wppconnect-wa.js',
        LOAD_TIMEOUT: 60000,        // 60秒超时（增加）
        READY_CHECK_INTERVAL: 500,  // 500ms检查间隔（减少频率）
        DEBUG_MODE: true
    };
    
    // ========================================
    // 日志工具
    // ========================================
    
    const logger = {
        log: (...args) => {
            if (CONFIG.DEBUG_MODE) {
                console.log('[WaJsLoader]', ...args);
            }
        },
        warn: (...args) => console.warn('[WaJsLoader]', ...args),
        error: (...args) => console.error('[WaJsLoader]', ...args),
        success: (...args) => {
            if (CONFIG.DEBUG_MODE) {
                console.log('[WaJsLoader] ✅', ...args);
            }
        }
    };
    
    // ========================================
    // WaJsLoader 类
    // ========================================
    
    class WaJsLoader {
        constructor() {
            this.isLoaded = false;        // 是否已加载
            this.isLoading = false;       // 是否正在加载
            this.loadPromise = null;      // 加载Promise（避免重复加载）
            this.wpp = null;              // WPP对象引用
            this.loadStartTime = null;    // 加载开始时间
            this.loadEndTime = null;      // 加载结束时间
            this.loadDuration = 0;        // 加载耗时（毫秒）
        }
        
        /**
         * 加载 WA-JS
         * @returns {Promise<Object>} WPP对象
         */
        async load() {
            // 如果已加载，直接返回
            if (this.isLoaded && this.wpp) {
                logger.log('WA-JS已加载，直接返回');
                return this.wpp;
            }
            
            // 如果正在加载，等待完成
            if (this.isLoading && this.loadPromise) {
                logger.log('WA-JS正在加载中，等待完成...');
                return await this.loadPromise;
            }
            
            // 开始新的加载
            logger.log('🔄 开始加载 WA-JS...');
            this.loadStartTime = performance.now();
            this.isLoading = true;
            
            this.loadPromise = this._performLoad();
            
            try {
                const wpp = await this.loadPromise;
                this.isLoaded = true;
                this.wpp = wpp;
                
                this.loadEndTime = performance.now();
                this.loadDuration = this.loadEndTime - this.loadStartTime;
                
                logger.success(`WA-JS加载完成 (耗时: ${Math.round(this.loadDuration)}ms)`);
                
                // 触发加载完成事件
                this._dispatchEvent('loaded', {
                    duration: this.loadDuration,
                    wpp: this.wpp
                });
                
                return wpp;
                
            } catch (error) {
                logger.error('❌ WA-JS加载失败:', error);
                this._dispatchEvent('loadFailed', { error });
                throw error;
            } finally {
                this.isLoading = false;
                this.loadPromise = null;
            }
        }
        
        /**
         * 执行实际的加载操作
         * @private
         * @returns {Promise<Object>} WPP对象
         */
        async _performLoad() {
            // 1. 检查是否已经存在WPP对象
            if (window.WPP && window.WPP.isReady) {
                logger.log('检测到已加载的WPP对象');
                return window.WPP;
            }
            
            // 2. 注入脚本
            await this._injectScript();
            
            // 3. 等待WPP对象就绪
            const wpp = await this._waitForWPP();
            
            return wpp;
        }
        
        /**
         * 注入 WA-JS 脚本到页面
         * @private
         * @returns {Promise<void>}
         */
        _injectScript() {
            return new Promise((resolve, reject) => {
                // 检查脚本是否已存在
                const existingScript = document.querySelector(`script[src*="wppconnect-wa.js"]`);
                if (existingScript) {
                    logger.log('脚本标签已存在，跳过注入');
                    resolve();
                    return;
                }
                
                logger.log('📦 注入 WA-JS 脚本...');
                
                const script = document.createElement('script');
                script.src = chrome.runtime.getURL(CONFIG.WA_JS_PATH);
                script.async = true;
                
                script.onload = () => {
                    logger.success('脚本加载完成');
                    resolve();
                };
                
                script.onerror = (error) => {
                    logger.error('脚本加载失败');
                    reject(new Error('WA-JS脚本加载失败'));
                };
                
                // 注入到页面
                (document.head || document.documentElement).appendChild(script);
            });
        }
        
        /**
         * 等待 WPP 对象初始化完成
         * @private
         * @returns {Promise<Object>} WPP对象
         */
        _waitForWPP() {
            return new Promise((resolve, reject) => {
                logger.log('⏳ 等待 WPP 对象初始化...');
                
                const startTime = Date.now();
                
                const checkReady = setInterval(() => {
                    // 检查超时
                    if (Date.now() - startTime > CONFIG.LOAD_TIMEOUT) {
                        clearInterval(checkReady);
                        reject(new Error(`WPP初始化超时 (${CONFIG.LOAD_TIMEOUT}ms)`));
                        return;
                    }
                    
                    // 检查WPP对象
                    if (window.WPP && window.WPP.isReady) {
                        clearInterval(checkReady);
                        logger.success('WPP对象已就绪');
                        
                        // 打印WPP版本信息
                        this._logWPPInfo();
                        
                        resolve(window.WPP);
                    }
                }, CONFIG.READY_CHECK_INTERVAL);
            });
        }
        
        /**
         * 打印 WPP 信息
         * @private
         */
        _logWPPInfo() {
            try {
                if (window.WPP) {
                    logger.log('WPP 信息:');
                    logger.log('  - 版本:', window.WPP.version || '未知');
                    logger.log('  - isReady:', window.WPP.isReady);
                    logger.log('  - 可用模块:', Object.keys(window.WPP).filter(k => typeof window.WPP[k] === 'object').join(', '));
                }
            } catch (error) {
                // 忽略错误
            }
        }
        
        /**
         * 获取 WPP 对象（如果已加载）
         * @returns {Object|null} WPP对象或null
         */
        getWPP() {
            return this.wpp;
        }
        
        /**
         * 检查是否已加载
         * @returns {boolean}
         */
        isWPPLoaded() {
            return this.isLoaded && this.wpp !== null;
        }
        
        /**
         * 检查是否正在加载
         * @returns {boolean}
         */
        isWPPLoading() {
            return this.isLoading;
        }
        
        /**
         * 获取加载统计信息
         * @returns {Object}
         */
        getStats() {
            return {
                isLoaded: this.isLoaded,
                isLoading: this.isLoading,
                loadDuration: this.loadDuration,
                loadStartTime: this.loadStartTime,
                loadEndTime: this.loadEndTime
            };
        }
        
        /**
         * 触发自定义事件
         * @private
         * @param {string} eventName - 事件名称
         * @param {Object} detail - 事件详情
         */
        _dispatchEvent(eventName, detail) {
            const event = new CustomEvent(`waJsLoader:${eventName}`, {
                detail: detail
            });
            window.dispatchEvent(event);
        }
        
        /**
         * 监听事件
         * @param {string} eventName - 事件名称
         * @param {Function} callback - 回调函数
         */
        on(eventName, callback) {
            window.addEventListener(`waJsLoader:${eventName}`, (event) => {
                callback(event.detail);
            });
        }
    }
    
    // ========================================
    // 导出全局单例
    // ========================================
    
    window.WaJsLoader = new WaJsLoader();
    
    logger.log('✅ WaJsLoader 已初始化');
    
})(window);

