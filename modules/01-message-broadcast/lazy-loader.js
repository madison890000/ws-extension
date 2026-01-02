/**
 * 01-message-broadcast - 按需加载器
 * 延迟加载消息群发模块，仅在用户点击时加载
 */

(function(window) {
    'use strict';

    // 模块状态
    let moduleLoaded = false;
    let moduleLoading = false;
    let moduleError = null;

    /**
     * 按需加载消息群发模块
     * @returns {Promise<Object>} 模块对象
     */
    async function loadMessageBroadcastModule() {
        try {
            // 优先使用 ModuleManager（如果可用）
            if (window.WupeModuleManager && window.WupeModuleManager.initialized) {
                if (window.WupeDebug) {
                    WupeDebug.log('[MessageBroadcast] 使用 ModuleManager 加载');
                }
                return await window.WupeModuleManager.load('message-broadcast');
            }

            // 降级到原有加载方式
            if (window.WupeDebug) {
                WupeDebug.log('[MessageBroadcast] ModuleManager 不可用，使用传统加载方式');
            }
            return await legacyLoad();

        } catch (error) {
            console.error('[MessageBroadcast] ❌ 模块加载失败:', error);
            
            if (window.WupeErrorHandler) {
                window.WupeErrorHandler.handle(error, {
                    module: 'MessageBroadcastLoader',
                    action: 'load',
                    userMessage: '消息群发模块加载失败'
                });
            }
            
            throw error;
        }
    }

    /**
     * 传统加载方式（降级方案）
     */
    async function legacyLoad() {
        // 如果已经加载，直接返回
        if (moduleLoaded && window.MessageBroadcast) {
            if (window.WupeDebug) {
                WupeDebug.log('[MessageBroadcast] ✅ 模块已加载，直接使用');
            }
            return window.MessageBroadcast;
        }

        // 如果正在加载，等待加载完成
        if (moduleLoading) {
            if (window.WupeDebug) {
                WupeDebug.log('[MessageBroadcast] ⏳ 模块正在加载中，等待...');
            }
            return new Promise((resolve, reject) => {
                const checkInterval = setInterval(() => {
                    if (moduleLoaded && window.MessageBroadcast) {
                        clearInterval(checkInterval);
                        resolve(window.MessageBroadcast);
                    } else if (moduleError) {
                        clearInterval(checkInterval);
                        reject(moduleError);
                    }
                }, 100);

                setTimeout(() => {
                    clearInterval(checkInterval);
                    reject(new Error('模块加载超时'));
                }, 30000);
            });
        }

        moduleLoading = true;
        if (window.WupeDebug) {
            WupeDebug.log('[MessageBroadcast] 🚀 开始按需加载模块...');
        }

        try {
            if (typeof toastr !== 'undefined') {
                toastr.info('正在加载消息群发模块...', '', {
                    timeOut: 2000,
                    progressBar: true
                });
            }

            // 1. 加载依赖检查
            const dependencies = await checkDependencies();
            if (!dependencies.allMet) {
                throw new Error(`缺少依赖: ${dependencies.missing.join(', ')}`);
            }

            // 2. 加载CSS样式文件
            const modulePath = 'modules/01-message-broadcast/';
            const stylesheets = [
                'styles.css',
                'styles-enhanced.css',
                'styles-fix.css'  // 修复对话框样式问题
            ];

            if (window.WupeDebug) {
                WupeDebug.log('[MessageBroadcast] 加载样式文件...');
            }
            
            for (const cssFile of stylesheets) {
                await loadStylesheet(modulePath + cssFile);
            }

            // 3. 加载JavaScript文件
            const scripts = [
                'locales.js',
                'storage.js',
                'wa-js-helper.js',       // WA-JS 桥接器辅助函数
                'send-engine-store.js',  // Store API发送引擎
                'core.js',
                'ui.js',
                'integration.js',
                'index.js'
            ];

            if (window.WupeLoader) {
                if (window.WupeDebug) {
                    WupeDebug.log('[MessageBroadcast] 使用 WupeLoader 加载脚本');
                }
                for (const scriptFile of scripts) {
                    await window.WupeLoader.loadScript(modulePath + scriptFile);
                }
            } else {
                if (window.WupeDebug) {
                    WupeDebug.log('[MessageBroadcast] 使用传统方式加载脚本');
                }
                for (const scriptFile of scripts) {
                    await loadScript(modulePath + scriptFile);
                }
            }

            // 4. 等待模块初始化
            await waitForModule();

            // 5. 初始化模块
            if (window.MessageBroadcast && typeof window.MessageBroadcast.init === 'function') {
                const initResult = window.MessageBroadcast.init();
                if (initResult === false) {
                    throw new Error('模块初始化失败');
                }
            }

            moduleLoaded = true;
            moduleLoading = false;

            if (window.WupeDebug) {
                WupeDebug.log('[MessageBroadcast] ✅ 模块加载完成');
            }
            
            if (typeof toastr !== 'undefined') {
                toastr.success('消息群发模块已就绪', '', {
                    timeOut: 1000
                });
            }

            return window.MessageBroadcast;

        } catch (error) {
            moduleError = error;
            moduleLoading = false;
            throw error;
        }
    }

    /**
     * 检查依赖项
     * @returns {Promise<Object>} 依赖检查结果
     */
    async function checkDependencies() {
        const required = [
            { name: 'jQuery', check: () => typeof jQuery !== 'undefined' },
            { name: 'Swal', check: () => typeof Swal !== 'undefined' },
            { name: 'toastr', check: () => typeof toastr !== 'undefined' }
        ];

        const optional = [
            { name: 'WUPE', check: () => !!window.WUPE },
            { name: 'Dropzone', check: () => typeof Dropzone !== 'undefined' },
            { name: 'XLSX', check: () => typeof XLSX !== 'undefined' }
        ];

        const missing = [];
        const missingOptional = [];

        // 检查必需依赖
        for (const dep of required) {
            if (!dep.check()) {
                missing.push(dep.name);
            }
        }

        // 检查可选依赖（可以动态加载）
        for (const dep of optional) {
            if (!dep.check()) {
                missingOptional.push(dep.name);
            }
        }

        if (missingOptional.length > 0) {
            console.warn('[MessageBroadcast] 缺少可选依赖（可以动态加载）:', missingOptional);
            
            // 尝试动态加载可选依赖
            if (window.WupeLoader) {
                for (const depName of missingOptional) {
                    try {
                        if (depName === 'Dropzone') {
                            await window.WupeLoader.loadScript('js/public/dropzone.min.js');
                        } else if (depName === 'XLSX') {
                            await window.WupeLoader.loadScript('js/public/xlsx.full.min.js');
                        }
                    } catch (error) {
                        console.warn(`[MessageBroadcast] 无法加载 ${depName}:`, error);
                    }
                }
            }
        }

        return {
            allMet: missing.length === 0,
            missing: missing,
            missingOptional: missingOptional
        };
    }

    /**
     * 动态加载样式表
     * @param {string} href - 样式表路径
     * @returns {Promise} 加载promise
     */
    function loadStylesheet(href) {
        return new Promise((resolve, reject) => {
            // 检查是否已经加载
            const existingLink = document.querySelector(`link[href*="${href}"]`);
            if (existingLink) {
                if (window.WupeDebug) {
                    WupeDebug.log(`[MessageBroadcast] ${href} 样式已加载，跳过`);
                }
                resolve();
                return;
            }

            const link = document.createElement('link');
            link.setAttribute('rel', 'stylesheet');
            link.setAttribute('type', 'text/css');
            link.setAttribute('href', chrome.runtime.getURL(href));
            link.setAttribute('id', 'msg-broadcast-style-' + href.replace(/[\/\.]/g, '-'));

            link.onload = () => {
                if (window.WupeDebug) {
                    WupeDebug.log(`[MessageBroadcast] ${href} 样式已加载`);
                }
                resolve();
            };

            link.onerror = (error) => {
                console.error(`[MessageBroadcast] ${href} 样式加载失败:`, error);
                // 样式文件加载失败不阻塞模块，只记录警告
                console.warn(`[MessageBroadcast] 样式文件加载失败，模块将继续`);
                resolve(); // 继续执行
            };

            (document.head || document.documentElement).appendChild(link);
        });
    }

    /**
     * 动态加载脚本
     * @param {string} src - 脚本路径
     * @returns {Promise} 加载promise
     */
    function loadScript(src) {
        return new Promise((resolve, reject) => {
            // 检查是否已经加载
            const existingScript = document.querySelector(`script[src*="${src}"]`);
            if (existingScript) {
                    if (window.WupeDebug) {
                        WupeDebug.log(`[MessageBroadcast] ${src} 已加载，跳过`);
                    }
                resolve();
                return;
            }

            const script = document.createElement('script');
            script.setAttribute('type', 'text/javascript');
            script.setAttribute('src', chrome.runtime.getURL(src));
            script.setAttribute('id', 'msg-broadcast-' + src.replace(/[\/\.]/g, '-'));

            script.onload = () => {
                    if (window.WupeDebug) {
                        WupeDebug.log(`[MessageBroadcast] ${src} 已加载`);
                    }
                resolve();
            };

            script.onerror = (error) => {
                console.error(`[MessageBroadcast] ${src} 加载失败:`, error);
                reject(new Error(`Failed to load ${src}`));
            };

            // 关键：使用 document.body（参考原版WhatsUp）
            (document.body || document.documentElement).appendChild(script);
        });
    }

    /**
     * 等待模块对象可用
     * @returns {Promise} 等待promise
     */
    function waitForModule() {
        return new Promise((resolve, reject) => {
            let attempts = 0;
            const maxAttempts = 50; // 5秒超时

            const checkInterval = setInterval(() => {
                attempts++;

                if (window.MessageBroadcast) {
                    clearInterval(checkInterval);
                    resolve();
                } else if (attempts >= maxAttempts) {
                    clearInterval(checkInterval);
                    reject(new Error('等待模块超时'));
                }
            }, 100);
        });
    }

    /**
     * 显示消息群发对话框
     * 自动加载模块并显示
     */
    async function showMessageBroadcast() {
        try {
            // 加载模块
            const module = await loadMessageBroadcastModule();

            // 显示UI
            if (module && typeof module.show === 'function') {
                module.show();
            } else {
                throw new Error('模块未正确初始化');
            }

        } catch (error) {
            console.error('[MessageBroadcast] 显示失败:', error);

            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    icon: 'error',
                    title: '加载失败',
                    text: '消息群发模块加载失败: ' + error.message,
                    confirmButtonText: '确定'
                });
            } else {
                alert('消息群发模块加载失败: ' + error.message);
            }
        }
    }

    /**
     * 卸载模块（用于调试）
     */
    function unloadModule() {
        if (window.WupeDebug) {
            WupeDebug.log('[MessageBroadcast] 卸载模块...');
        }

        // 移除全局对象
        delete window.MessageBroadcast;
        delete window.MessageBroadcastUI;
        delete window.MessageBroadcastCore;
        delete window.MessageBroadcastStorage;
        delete window.MessageBroadcastIntegration;
        delete window.MessageBroadcastLocales;
        delete window.getMessageBroadcastText;

        // 移除脚本标签
        const scripts = document.querySelectorAll('script[src*="01-message-broadcast"]');
        scripts.forEach(script => script.remove());

        // 移除样式标签
        const stylesheets = document.querySelectorAll('link[href*="01-message-broadcast"]');
        stylesheets.forEach(link => link.remove());

        moduleLoaded = false;
        moduleLoading = false;
        moduleError = null;

        if (window.WupeDebug) {
            WupeDebug.log('[MessageBroadcast] ✅ 模块已卸载');
        }
    }

    // 暴露全局接口
    window.MessageBroadcastLoader = {
        load: loadMessageBroadcastModule,
        show: showMessageBroadcast,
        unload: unloadModule,
        isLoaded: () => moduleLoaded,
        isLoading: () => moduleLoading,
        getError: () => moduleError
    };

    // 在菜单中注册（延迟注册，不预加载模块）
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', registerMenuItem);
    } else {
        registerMenuItem();
    }

    /**
     * 注册菜单项（轻量级，不加载模块）
     */
    function registerMenuItem() {
        // 等待菜单容器加载
        const checkMenu = setInterval(() => {
            const menuContainer = document.querySelector('#wupe-main-menu');
            if (menuContainer) {
                clearInterval(checkMenu);
                injectMenuItem(menuContainer);
            }
        }, 1000);

        // 30秒后停止检查
        setTimeout(() => clearInterval(checkMenu), 30000);
    }

    /**
     * 注入菜单项
     * @param {Element} menuContainer - 菜单容器
     */
    function injectMenuItem(menuContainer) {
        // 检查是否已存在
        if (document.getElementById('wupe-message-broadcast')) {
            return;
        }

        const menuItem = document.createElement('li');
        menuItem.className = 'wupe-menu-item';
        menuItem.innerHTML = `
            <a href="#" id="wupe-message-broadcast" class="wupe-menu-link">
                <i class="mdi mdi-send-circle"></i>
                <span>发送自动消息</span>
            </a>
        `;

        menuContainer.appendChild(menuItem);

        // 绑定点击事件 - 按需加载
        document.getElementById('wupe-message-broadcast').addEventListener('click', async (e) => {
            e.preventDefault();
            if (window.WupeDebug) {
                WupeDebug.log('[MessageBroadcast] 菜单点击，开始按需加载...');
            }
            
            // 调用按需加载和显示
            await showMessageBroadcast();
        });

        console.log('[MessageBroadcast] ✅ 菜单项已注册（按需加载模式）');
    }

    console.log('[MessageBroadcast] ⚡ 按需加载器已就绪');
    console.log('[MessageBroadcast] ✅ MessageBroadcastLoader 已暴露:', typeof window.MessageBroadcastLoader);

})(window);

