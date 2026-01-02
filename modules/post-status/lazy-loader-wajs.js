/**
 * Post Status Module - Lazy Loader (WA-JS Version)
 * 基于 WA-JS 的懒加载器
 * 
 * @description 按需加载 Post Status 模块的 WA-JS 实现
 */

(function() {
    'use strict';

    class PostStatusLazyLoaderWAJS {
        constructor() {
            this.isLoaded = false;
            this.isLoading = false;
            this.loadPromise = null;
            this.moduleInstance = null;
            this.basePath = this.detectBasePath();
        }

        /**
         * 检测模块基础路径
         */
        detectBasePath() {
            // 尝试从当前脚本路径检测
            const scripts = document.querySelectorAll('script[src]');
            for (const script of scripts) {
                const src = script.getAttribute('src');
                if (src && src.includes('post-status')) {
                    const parts = src.split('/');
                    parts.pop(); // 移除文件名
                    return parts.join('/');
                }
            }
            
            // 默认路径
            return '/modules/post-status';
        }

        /**
         * 加载模块
         */
        async load() {
            if (this.isLoaded) {
                return this.moduleInstance;
            }

            if (this.isLoading) {
                return this.loadPromise;
            }

            this.isLoading = true;
            this.loadPromise = this.performLoad();

            try {
                const result = await this.loadPromise;
                this.isLoaded = true;
                this.isLoading = false;
                return result;
            } catch (error) {
                this.isLoading = false;
                throw error;
            }
        }

        /**
         * 执行加载
         */
        async performLoad() {
            try {
                console.log('[PostStatus-LazyLoader] Loading WA-JS version...');

                // 1. 检查 WA-JS 是否可用
                await this.ensureWAJS();

                // 2. 加载样式
                await this.loadStyles();

                // 3. 加载依赖
                await this.loadDependencies();

                // 4. 加载核心脚本
                await this.loadScripts();

                // 5. 等待模块初始化
                await this.waitForModule();

                // 6. 获取模块实例
                this.moduleInstance = window.postStatusModuleWAJS || window.postStatusModule;

                console.log('✅ Post Status Module (WA-JS) loaded successfully');

                return this.moduleInstance;

            } catch (error) {
                console.error('❌ Failed to load Post Status Module (WA-JS):', error);
                throw error;
            }
        }

        /**
         * 确保 WA-JS 已加载
         */
        async ensureWAJS() {
            if (typeof WPP !== 'undefined') {
                console.log('[PostStatus-LazyLoader] WA-JS already loaded');
                
                // 等待 WPP 就绪
                if (!WPP.isReady) {
                    console.log('[PostStatus-LazyLoader] Waiting for WPP to be ready...');
                    await this.waitForWPPReady();
                }
                
                return;
            }

            console.warn('[PostStatus-LazyLoader] WA-JS not found!');
            console.log('[PostStatus-LazyLoader] Attempting to load WA-JS...');

            // 尝试加载 WA-JS
            try {
                await this.loadScript('https://github.com/wppconnect-team/wa-js/releases/download/nightly/wppconnect-wa.js');
                await this.waitForWPPReady();
                console.log('✅ WA-JS loaded successfully');
            } catch (error) {
                throw new Error('Failed to load WA-JS: ' + error.message);
            }
        }

        /**
         * 等待 WPP 就绪
         */
        waitForWPPReady() {
            return new Promise((resolve, reject) => {
                let attempts = 0;
                const maxAttempts = 30;

                const check = () => {
                    attempts++;

                    if (typeof WPP !== 'undefined' && WPP.isReady) {
                        resolve();
                        return;
                    }

                    if (attempts >= maxAttempts) {
                        reject(new Error('Timeout waiting for WPP to be ready'));
                        return;
                    }

                    setTimeout(check, 1000);
                };

                check();
            });
        }

        /**
         * 加载样式
         */
        async loadStyles() {
            const styles = [
                `${this.basePath}/styles.css`
            ];

            for (const href of styles) {
                if (!document.querySelector(`link[href="${href}"]`)) {
                    await this.loadStylesheet(href);
                }
            }
        }

        /**
         * 加载依赖
         */
        async loadDependencies() {
            // 检查必需的库
            const dependencies = {
                'jQuery': '$',
                'Dropzone': 'Dropzone',
                'alertify': 'alertify',
                'toastr': 'toastr'
            };

            for (const [name, globalVar] of Object.entries(dependencies)) {
                if (typeof window[globalVar] === 'undefined') {
                    console.warn(`[PostStatus-LazyLoader] ${name} not found, some features may not work`);
                }
            }
        }

        /**
         * 加载脚本
         */
        async loadScripts() {
            const scripts = [
                `${this.basePath}/locales.js`,
                `${this.basePath}/ui-adapter.js`,
                `${this.basePath}/core-wajs.js`,
                `${this.basePath}/ui.js`,
                `${this.basePath}/integration.js`,
                `${this.basePath}/index-wajs.js`
            ];

            for (const src of scripts) {
                if (!document.querySelector(`script[src="${src}"]`)) {
                    await this.loadScript(src);
                }
            }
        }

        /**
         * 等待模块初始化
         */
        async waitForModule() {
            return new Promise((resolve, reject) => {
                let attempts = 0;
                const maxAttempts = 30;

                const check = () => {
                    attempts++;

                    // 检查模块是否已加载
                    if (window.postStatusModuleWAJS || window.postStatusModule) {
                        const module = window.postStatusModuleWAJS || window.postStatusModule;
                        
                        // 检查是否已初始化
                        if (module.state && module.state.initialized) {
                            resolve();
                            return;
                        }
                    }

                    if (attempts >= maxAttempts) {
                        reject(new Error('Timeout waiting for module to initialize'));
                        return;
                    }

                    if (attempts % 5 === 0) {
                        console.log(`[PostStatus-LazyLoader] Waiting for module... ${attempts}/${maxAttempts}`);
                    }

                    setTimeout(check, 1000);
                };

                check();
            });
        }

        /**
         * 加载外部样式表
         */
        loadStylesheet(href) {
            return new Promise((resolve, reject) => {
                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = href;
                link.onload = () => resolve();
                link.onerror = () => reject(new Error(`Failed to load stylesheet: ${href}`));
                document.head.appendChild(link);
            });
        }

        /**
         * 加载外部脚本
         */
        loadScript(src) {
            return new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = src;
                script.async = false; // 保持顺序
                script.onload = () => {
                    console.log(`[PostStatus-LazyLoader] ✅ Loaded: ${src}`);
                    resolve();
                };
                script.onerror = () => {
                    console.error(`[PostStatus-LazyLoader] ❌ Failed to load: ${src}`);
                    reject(new Error(`Failed to load script: ${src}`));
                };
                document.head.appendChild(script);
            });
        }

        /**
         * 加载并显示模块
         */
        async loadAndShow() {
            try {
                const module = await this.load();
                
                if (module && typeof module.show === 'function') {
                    module.show();
                    return module;
                } else {
                    throw new Error('Module loaded but show method not available');
                }
            } catch (error) {
                console.error('[PostStatus-LazyLoader] Error:', error);
                
                // 显示错误提示
                if (typeof alertify !== 'undefined') {
                    alertify.error('Failed to load Post Status module: ' + error.message);
                } else {
                    alert('Failed to load Post Status module: ' + error.message);
                }
                
                throw error;
            }
        }

        /**
         * 卸载模块
         */
        unload() {
            if (this.moduleInstance && typeof this.moduleInstance.destroy === 'function') {
                this.moduleInstance.destroy();
            }

            this.isLoaded = false;
            this.isLoading = false;
            this.loadPromise = null;
            this.moduleInstance = null;

            console.log('[PostStatus-LazyLoader] Module unloaded');
        }

        /**
         * 获取加载状态
         */
        getStatus() {
            return {
                loaded: this.isLoaded,
                loading: this.isLoading,
                module: !!this.moduleInstance,
                api: 'WAJS',
                wppReady: typeof WPP !== 'undefined' && WPP.isReady
            };
        }
    }

    /**
     * 创建全局实例
     */
    if (typeof window !== 'undefined') {
        window.PostStatusLazyLoaderWAJS = PostStatusLazyLoaderWAJS;
        window.postStatusLazyLoaderWAJS = new PostStatusLazyLoaderWAJS();
        
        // 提供便捷的全局函数
        window.loadPostStatusWAJS = async function() {
            return await window.postStatusLazyLoaderWAJS.loadAndShow();
        };

        console.log('✅ Post Status Lazy Loader (WA-JS) ready');
    }

})();

