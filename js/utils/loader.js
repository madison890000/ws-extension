/**
 * WhatsUp+ Resource Loader
 * 统一的资源加载工具
 * 
 * @version 1.0.0
 * @author WhatsUp+ Team
 */

(function(window) {
    'use strict';

    /**
     * 资源加载器类
     */
    class ResourceLoader {
        constructor() {
            this.loadedScripts = new Set();
            this.loadedStyles = new Set();
            this.loadingPromises = new Map();
        }

        /**
         * 加载脚本文件
         * @param {string} src - 脚本路径
         * @param {Object} options - 加载选项
         * @returns {Promise<void>}
         */
        async loadScript(src, options = {}) {
            const {
                useExtensionUrl = true,
                async = true,
                defer = false,
                cache = true
            } = options;

            const fullUrl = useExtensionUrl ? chrome.runtime.getURL(src) : src;

            // 如果已加载，直接返回
            if (cache && this.loadedScripts.has(fullUrl)) {
                if (window.WupeDebug) {
                    window.WupeDebug.log(`Script already loaded: ${src}`);
                }
                return;
            }

            // 如果正在加载，返回现有Promise
            if (this.loadingPromises.has(fullUrl)) {
                return this.loadingPromises.get(fullUrl);
            }

            // 创建加载Promise
            const loadPromise = new Promise((resolve, reject) => {
                // 检查DOM中是否已存在
                const existing = document.querySelector(`script[src="${fullUrl}"]`);
                if (existing) {
                    if (cache) {
                        this.loadedScripts.add(fullUrl);
                    }
                    resolve();
                    return;
                }

                const script = document.createElement('script');
                script.src = fullUrl;
                script.async = async;
                script.defer = defer;

                script.onload = () => {
                    if (cache) {
                        this.loadedScripts.add(fullUrl);
                    }
                    if (window.WupeDebug) {
                        window.WupeDebug.log(`Script loaded: ${src}`);
                    }
                    resolve();
                };

                script.onerror = () => {
                    const error = new Error(`Failed to load script: ${src}`);
                    if (window.WupeErrorHandler) {
                        window.WupeErrorHandler.handle(error, {
                            module: 'ResourceLoader',
                            resource: src,
                            type: 'script',
                            showToUser: false
                        });
                    }
                    reject(error);
                };

                document.head.appendChild(script);
            });

            this.loadingPromises.set(fullUrl, loadPromise);

            try {
                await loadPromise;
            } finally {
                this.loadingPromises.delete(fullUrl);
            }
        }

        /**
         * 批量加载脚本
         * @param {Array<string>} scripts - 脚本路径数组
         * @param {Object} options - 加载选项
         * @returns {Promise<void>}
         */
        async loadScripts(scripts, options = {}) {
            const { parallel = false } = options;

            if (parallel) {
                // 并行加载
                await Promise.all(scripts.map(src => this.loadScript(src, options)));
            } else {
                // 顺序加载
                for (const src of scripts) {
                    await this.loadScript(src, options);
                }
            }
        }

        /**
         * 加载CSS样式
         * @param {string} href - CSS路径
         * @param {Object} options - 加载选项
         * @returns {Promise<void>}
         */
        async loadCSS(href, options = {}) {
            const {
                useExtensionUrl = true,
                cache = true,
                media = 'all'
            } = options;

            const fullUrl = useExtensionUrl ? chrome.runtime.getURL(href) : href;

            // 如果已加载，直接返回
            if (cache && this.loadedStyles.has(fullUrl)) {
                if (window.WupeDebug) {
                    window.WupeDebug.log(`CSS already loaded: ${href}`);
                }
                return;
            }

            // 如果正在加载，返回现有Promise
            if (this.loadingPromises.has(fullUrl)) {
                return this.loadingPromises.get(fullUrl);
            }

            // 创建加载Promise
            const loadPromise = new Promise((resolve, reject) => {
                // 检查DOM中是否已存在
                const existing = document.querySelector(`link[href="${fullUrl}"]`);
                if (existing) {
                    if (cache) {
                        this.loadedStyles.add(fullUrl);
                    }
                    resolve();
                    return;
                }

                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = fullUrl;
                link.media = media;

                link.onload = () => {
                    if (cache) {
                        this.loadedStyles.add(fullUrl);
                    }
                    if (window.WupeDebug) {
                        window.WupeDebug.log(`CSS loaded: ${href}`);
                    }
                    resolve();
                };

                link.onerror = () => {
                    const error = new Error(`Failed to load CSS: ${href}`);
                    if (window.WupeErrorHandler) {
                        window.WupeErrorHandler.handle(error, {
                            module: 'ResourceLoader',
                            resource: href,
                            type: 'css',
                            showToUser: false
                        });
                    }
                    reject(error);
                };

                document.head.appendChild(link);
            });

            this.loadingPromises.set(fullUrl, loadPromise);

            try {
                await loadPromise;
            } finally {
                this.loadingPromises.delete(fullUrl);
            }
        }

        /**
         * 批量加载CSS
         * @param {Array<string>} styles - CSS路径数组
         * @param {Object} options - 加载选项
         * @returns {Promise<void>}
         */
        async loadStyles(styles, options = {}) {
            // CSS可以并行加载
            await Promise.all(styles.map(href => this.loadCSS(href, options)));
        }

        /**
         * 检查脚本是否已加载
         * @param {string} src - 脚本路径
         * @param {boolean} useExtensionUrl - 是否使用扩展URL
         * @returns {boolean}
         */
        isScriptLoaded(src, useExtensionUrl = true) {
            const fullUrl = useExtensionUrl ? chrome.runtime.getURL(src) : src;
            return this.loadedScripts.has(fullUrl);
        }

        /**
         * 检查CSS是否已加载
         * @param {string} href - CSS路径
         * @param {boolean} useExtensionUrl - 是否使用扩展URL
         * @returns {boolean}
         */
        isCSSLoaded(href, useExtensionUrl = true) {
            const fullUrl = useExtensionUrl ? chrome.runtime.getURL(href) : href;
            return this.loadedStyles.has(fullUrl);
        }

        /**
         * 移除脚本
         * @param {string} src - 脚本路径
         * @param {boolean} useExtensionUrl - 是否使用扩展URL
         */
        removeScript(src, useExtensionUrl = true) {
            const fullUrl = useExtensionUrl ? chrome.runtime.getURL(src) : src;
            const script = document.querySelector(`script[src="${fullUrl}"]`);
            
            if (script) {
                script.remove();
                this.loadedScripts.delete(fullUrl);
                if (window.WupeDebug) {
                    window.WupeDebug.log(`Script removed: ${src}`);
                }
                return true;
            }
            
            return false;
        }

        /**
         * 移除CSS
         * @param {string} href - CSS路径
         * @param {boolean} useExtensionUrl - 是否使用扩展URL
         */
        removeCSS(href, useExtensionUrl = true) {
            const fullUrl = useExtensionUrl ? chrome.runtime.getURL(href) : href;
            const link = document.querySelector(`link[href="${fullUrl}"]`);
            
            if (link) {
                link.remove();
                this.loadedStyles.delete(fullUrl);
                if (window.WupeDebug) {
                    window.WupeDebug.log(`CSS removed: ${href}`);
                }
                return true;
            }
            
            return false;
        }

        /**
         * 获取已加载的脚本列表
         * @returns {Array<string>}
         */
        getLoadedScripts() {
            return Array.from(this.loadedScripts);
        }

        /**
         * 获取已加载的样式列表
         * @returns {Array<string>}
         */
        getLoadedStyles() {
            return Array.from(this.loadedStyles);
        }

        /**
         * 清除所有记录（不删除DOM元素）
         */
        clearCache() {
            this.loadedScripts.clear();
            this.loadedStyles.clear();
            if (window.WupeDebug) {
                WupeDebug.log('[ResourceLoader] Cache cleared');
            }
        }

        /**
         * 获取加载统计
         * @returns {Object}
         */
        getStats() {
            return {
                scripts: this.loadedScripts.size,
                styles: this.loadedStyles.size,
                loading: this.loadingPromises.size
            };
        }
    }

    // 创建全局单例
    window.WupeLoader = new ResourceLoader();

    if (window.WupeDebug) {
        WupeDebug.log('[ResourceLoader] ✅ Initialized');
    }

})(window);

