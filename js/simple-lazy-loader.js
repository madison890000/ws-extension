/**
 * Simple Lazy Loader
 * 极简懒加载器 - 直接失败，不降级
 * 
 * @version 2.0.0
 */

(function(window) {
    'use strict';

    /**
     * 极简懒加载器
     */
    window.SimpleLazyLoader = {
        loaded: new Set(),
        loading: new Map(),

        /**
         * 加载模块
         */
        async load(moduleName, scripts, styles = [], basePath = '') {
            const key = moduleName;

            if (this.loaded.has(key)) {
                if (window.WupeDebug) {
                    WupeDebug.log(`[LazyLoader] ✅ ${moduleName} 已加载`);
                }
                return;
            }

            if (this.loading.has(key)) {
                return this.loading.get(key);
            }

            if (window.WupeDebug) {
                WupeDebug.log(`[LazyLoader] 🚀 加载 ${moduleName}...`);
            }

            const loadPromise = (async () => {
                try {
                    for (const style of styles) {
                        await this.loadCSS(basePath + style);
                    }

                    for (const script of scripts) {
                        await this.loadScript(basePath + script);
                    }

                    this.loaded.add(key);
                    if (window.WupeDebug) {
                        WupeDebug.log(`[LazyLoader] ✅ ${moduleName} 加载完成`);
                    }
                    
                } catch (error) {
                    console.error(`[LazyLoader] ❌ ${moduleName} 失败:`, error);
                    throw error;
                } finally {
                    this.loading.delete(key);
                }
            })();

            this.loading.set(key, loadPromise);
            return loadPromise;
        },

        /**
         * 加载脚本（参考原版WhatsUp的injectScript方法）
         */
        loadScript(src) {
            return new Promise((resolve, reject) => {
                const url = chrome.runtime.getURL(src);
                const scriptId = 'lazy-' + src.replace(/[\/\.]/g, '-');
                
                // 检查是否已加载
                if (document.getElementById(scriptId)) {
                    if (window.WupeDebug) {
                        WupeDebug.log(`[LazyLoader] ⏭️ ${src} 已存在`);
                    }
                    resolve();
                    return;
                }

                // 参考原版WhatsUp：注入到document.body
                const script = document.createElement('script');
                script.setAttribute('type', 'text/javascript');
                script.setAttribute('src', url);
                script.setAttribute('id', scriptId);
                
                script.onload = () => {
                    if (window.WupeDebug) {
                        WupeDebug.log(`[LazyLoader] ✅ ${src} 已加载`);
                    }
                    resolve();
                };
                
                script.onerror = (error) => {
                    console.error(`[LazyLoader] ❌ ${src} 加载失败`, error);
                    reject(new Error(`Failed to load: ${src}`));
                };
                
                // 关键：添加到document.body而不是document.head
                (document.body || document.documentElement).appendChild(script);
            });
        },

        /**
         * 加载CSS
         */
        loadCSS(href) {
            return new Promise((resolve) => {
                const url = chrome.runtime.getURL(href);
                
                // 检查是否已存在
                if (document.querySelector(`link[href="${url}"]`)) {
                    resolve();
                    return;
                }

                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = url;
                link.onload = resolve;
                link.onerror = resolve; // CSS 加载失败不阻塞
                document.head.appendChild(link);
            });
        },

        /**
         * 等待函数可用
         * @param {string|Function} checkFn - 检查函数或全局变量名
         * @param {number} timeout - 超时时间（毫秒）
         * @returns {Promise}
         */
        waitFor(checkFn, timeout = 3000) {
            return new Promise((resolve, reject) => {
                const startTime = Date.now();
                const check = typeof checkFn === 'string' 
                    ? () => typeof window[checkFn] !== 'undefined'
                    : checkFn;

                const interval = setInterval(() => {
                    if (check()) {
                        clearInterval(interval);
                        resolve();
                    } else if (Date.now() - startTime > timeout) {
                        clearInterval(interval);
                        reject(new Error('Timeout waiting for condition'));
                    }
                }, 50);
            });
        },

        /**
         * 加载并调用（极简版 - 明确失败，不降级）
         */
        async loadAndCall(config) {
            const {
                moduleName,
                scripts,
                styles = [],
                basePath = '',
                functionName,
                initClass,
                dependencies = {}
            } = config;

            // 1. 加载依赖库
            if (dependencies.XLSX && typeof XLSX === 'undefined') {
                await this.loadScript('js/public/xlsx.full.min.js');
            }
            if (dependencies.alertify && typeof alertify === 'undefined') {
                await this.loadScript('js/public/alertify.min.js');
                await this.loadCSS('css/alertify.min.css');
            }
            if (dependencies.Dropzone && typeof Dropzone === 'undefined') {
                await this.loadScript('js/public/dropzone.min.js');
                await this.loadCSS('css/dropzone.min.css');
            }

            // 2. 加载模块文件
            await this.load(moduleName, scripts, styles, basePath);

            // 3. 等待脚本执行（onload触发后脚本才开始执行）
            await new Promise(resolve => setTimeout(resolve, 300));

            // 4. 检查函数是否存在
            if (typeof window[functionName] !== 'function') {
                throw new Error(`函数 ${functionName} 未注册`);
            }

            // 5. 调用函数
            if (window.WupeDebug) {
                WupeDebug.log(`[LazyLoader] ✅ 调用 ${functionName}()`);
            }
            window[functionName]();
        }
    };

    if (window.WupeDebug) {
        WupeDebug.log('[SimpleLazyLoader] ✅ Initialized');
    }

})(window);

