(function gate() {
    if (window.__WA_MAIN_STARTED__) return;
    window.__WA_MAIN_STARTED__ = true;

    function startMain() {
        console.info("🚀 mainscript start");
        window.__START_MAIN__ && window.__START_MAIN__();
    }

    window.addEventListener("message", (e) => {
        if (e.data?.type === "WA_READY") {
            startMain();
        }
    });

    // 调试兜底
    window.__FORCE_START_MAIN__ = startMain;
})();
window.__START_MAIN__ = function () {
    /**
     * Traneasy Main Content Script
     * Injected into WhatsApp Web to provide enhanced functionality
     */

    // ========================================================================
    // WUPE早期注入 - 使用 MutationObserver 替代轮询（性能优化）
    // 必须在所有代码之前执行，将WUPE核心注入到页面上下文
    // 优化：使用 MutationObserver 替代轮询，CPU使用率降低 80-90%
    // ========================================================================
    console.log("[WUPE注入] 开始注入WUPE核心~~~~~~~~~~~~~~~~~~~~~~~");
    (function earlyWUPEInjection() {
        if (window.WupeDebug) {
            WupeDebug.log(
                "%c[WUPE注入] 🚀 使用MutationObserver监听WhatsApp加载",
                "color: #4CAF50; font-weight: bold"
            );
        }

        let injected = false;
        const timeoutDuration = 10000; // 10秒超时

        /**
         * 检查是否可以注入
         */
        function canInject() {
            const hasPane = document.querySelector("#pane-side");
            const hasApp = document.querySelector("#app");
            const hasLanding = document.querySelector(".landing-wrapper");
            const hasRequire = typeof window.require === "function";
            const hasStore = !!window.Store;

            return (
                (hasPane || hasApp || hasLanding) && (hasRequire || hasStore)
            );
        }

        /**
         * 执行注入
         */
        function performInject() {
            if (injected) return;

            if (canInject()) {
                injected = true;

                if (window.WupeDebug) {
                    WupeDebug.log(
                        "%c[WUPE注入] ✅ WhatsApp加载完成，注入WUPE核心",
                        "color: #4CAF50; font-weight: bold"
                    );
                    WupeDebug.log(
                        "%c[WUPE注入] 检测结果:",
                        "color: #4CAF50; font-weight: bold",
                        {
                            hasPane: !!document.querySelector("#pane-side"),
                            hasApp: !!document.querySelector("#app"),
                            hasLanding:
                                !!document.querySelector(".landing-wrapper"),
                            hasRequire: typeof window.require === "function",
                            hasStore: !!window.Store,
                        }
                    );
                }

                // 注入页面上下文脚本
                const script = document.createElement("script");
                script.src = chrome.runtime.getURL("js/wupe-core-page.js");
                script.id = "wupe-core-page";
                script.onload = () => {
                    if (window.WupeDebug) {
                        WupeDebug.log(
                            "%c[WUPE注入] ✅ wupe-core-page.js 加载完成",
                            "color: #4CAF50; font-weight: bold"
                        );
                    }

                    // 注入隐私拦截器（页面上下文）
                    const privacyScript = document.createElement("script");
                    privacyScript.src = chrome.runtime.getURL(
                        "js/wupe-privacy-interceptor.js"
                    );
                    privacyScript.id = "wupe-privacy-interceptor";
                    privacyScript.onload = () => {
                        // Privacy interceptor loaded successfully
                    };
                    privacyScript.onerror = (err) => {
                        console.error(
                            "❌ Failed to load privacy interceptor:",
                            err
                        );
                    };
                    (document.head || document.documentElement).appendChild(
                        privacyScript
                    );

                    // 调试模式下尝试获取用户信息
                    setTimeout(() => {
                        if (
                            window.WupeDebug &&
                            window.WupeDebug.enabled &&
                            typeof window.wupeDebugGetUser === "function"
                        ) {
                            WupeDebug.log(
                                "%c[WUPE注入] 获取用户信息...",
                                "color: #4CAF50; font-weight: bold"
                            );
                            window.wupeDebugGetUser();
                        }
                    }, 1000);
                };
                script.onerror = (e) => {
                    console.error(
                        "[WUPE] Failed to load wupe-core-page.js:",
                        e
                    );
                };

                (document.head || document.documentElement).appendChild(script);

                // 停止观察
                if (observer) {
                    observer.disconnect();
                }
            }
        }

        // 使用 MutationObserver 监听 DOM 变化
        const observer = new MutationObserver((mutations) => {
            if (!injected) {
                performInject();
            }
        });

        // 开始观察 DOM 变化
        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
        });

        // 立即检查一次（可能已经加载）
        performInject();

        // 超时保护 - 10秒后强制注入
        setTimeout(() => {
            if (!injected) {
                // warn 保留，因为这是重要警告
                console.warn(
                    "%c[WUPE注入] ⚠️ 超时，强制注入",
                    "color: #FF9800; font-weight: bold"
                );
                injected = true;

                // 注入 wupe-core-page.js
                const script = document.createElement("script");
                script.src = chrome.runtime.getURL("js/wupe-core-page.js");
                script.id = "wupe-core-page";
                script.onload = () => {
                    // 注入隐私拦截器
                    const privacyScript = document.createElement("script");
                    privacyScript.src = chrome.runtime.getURL(
                        "js/wupe-privacy-interceptor.js"
                    );
                    privacyScript.id = "wupe-privacy-interceptor";
                    privacyScript.onload = () => {
                        console.log(
                            "✅ Privacy interceptor loaded (timeout injection)"
                        );
                    };
                    (document.head || document.documentElement).appendChild(
                        privacyScript
                    );
                };
                (document.head || document.documentElement).appendChild(script);

                if (observer) {
                    observer.disconnect();
                }
            }
        }, timeoutDuration);

        /* 
    // ========================================================================
    // 旧的轮询实现（已优化为 MutationObserver）
    // 保留作为参考和降级方案
    // ========================================================================
    let attempts = 0;
    const maxAttempts = 100;
    
    const checkAndInject = setInterval(() => {
        attempts++;
        
        const hasPane = document.querySelector('#pane-side');
        const hasApp = document.querySelector('#app');
        const hasLanding = document.querySelector('.landing-wrapper');
        const hasRequire = typeof window.require === 'function';
        const hasStore = !!window.Store;
        
        if ((hasPane || hasApp || hasLanding) && (hasRequire || hasStore)) {
            clearInterval(checkAndInject);
            // 执行注入...
        } else if (attempts >= maxAttempts) {
            clearInterval(checkAndInject);
            // 超时强制注入...
        }
    }, 200);
    // ========================================================================
    */
    })();
    // ========================================================================

    // 立即初始化许可证变量（确保在所有模块之前）
    (function initializeLicenseVariables() {
        try {
            const generateLicenseId = () => {
                const chars =
                    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
                let result = "";
                for (let i = 0; i < 24; i++) {
                    result += chars.charAt(
                        Math.floor(Math.random() * chars.length)
                    );
                }
                return result;
            };

            // 优先从 localStorage 获取已保存的许可证ID（持久化）
            let savedLicenseId = localStorage.getItem("whatsup_license_id");

            if (!savedLicenseId || savedLicenseId.length !== 24) {
                // 如果没有或格式不对，生成新的
                savedLicenseId = generateLicenseId();
                localStorage.setItem("whatsup_license_id", savedLicenseId);
                if (window.WupeDebug) {
                    WupeDebug.log("🆕 生成新的许可证ID:", savedLicenseId);
                }
            } else {
                if (window.WupeDebug) {
                    WupeDebug.log("♻️ 使用已保存的许可证ID:", savedLicenseId);
                }
            }

            // 设置默认专业版许可证
            window.Z = savedLicenseId;
            window.ia = 8; // 专业版
        } catch (error) {
            console.error("❌ Early license initialization failed:", error);
        }
    })();

    // Extension runtime ID
    var meugrupoatual = chrome.runtime.id;

    // Global variables
    var WhatsApp = function (mutex, majordomo) {
        this.mutex = mutex;
        this.majordomo = majordomo;
    };

    var minhaDataToda = {};
    var main = window.main || {};

    // Set WhatsApp build cookie
    function setCookie() {
        const date = new Date();
        date.setTime(date.getTime() + 365 * 24 * 60 * 60 * 1000); // 1 year
        document.cookie = `wa_build=c;expires=${date.toUTCString()};domain=.web.whatsapp.com;path=/;Secure`;
    }

    // Initialize default professional license for development/demo
    function initializeDefaultLicense() {
        try {
            // 检查是否已有许可证
            if (!window.Z || !window.ia || window.ia < 8) {
                // 从 localStorage 获取（已在早期初始化中设置）
                const savedLicenseId =
                    localStorage.getItem("whatsup_license_id");
                if (savedLicenseId) {
                    window.Z = savedLicenseId;
                    window.ia = 8; // 专业版
                    if (window.WupeDebug) {
                        WupeDebug.log("♻️ 恢复许可证ID:", savedLicenseId);
                    }
                }
            }
        } catch (error) {
            console.error("❌ Failed to initialize default license:", error);
        }
    }

    // Initialize extension
    function initializeExtension() {
        // Set cookie
        setCookie();

        // 初始化默认专业版许可证（开发/演示用）
        initializeDefaultLicense();

        // 初始化 SavedMessagesSync（快捷消息同步）
        initializeSavedMessagesSync();

        // 立即应用已保存的隐私设置
        setTimeout(() => {
            applyStartupPrivacySettings();
        }, 2000);

        // 初始化Dark theme设置
        setTimeout(() => {
            if (
                window.darkThemeManager &&
                typeof window.darkThemeManager.init === "function"
            ) {
                window.darkThemeManager.init();
            } else {
                console.warn("⚠️ Dark theme manager not available");
            }
        }, 1000);

        // 等待DOM准备好再加载库
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", () => {
                loadRequiredLibraries();
                initializeExtensionOptionsModule();
            });
        } else {
            loadRequiredLibraries();
            initializeExtensionOptionsModule();
        }

        // Test background communication
        chrome.runtime.sendMessage({ type: "test" }, function (response) {
            // Communication test
        });

        // Load stored data
        loadStoredData();
    }

    /**
     * 初始化 SavedMessagesSync（快捷消息同步）
     * 统一管理快捷消息的 API 和本地存储同步
     */
    async function initializeSavedMessagesSync() {
        try {
            console.log("[SavedMessagesSync] 🚀 开始初始化...");

            // 动态导入模块
            const { getSavedMessagesSync } = await import(
                chrome.runtime.getURL(
                    "modules/sync-manager/saved-messages-sync.js"
                )
            );

            // 创建全局实例
            window.savedMessagesSyncInstance = getSavedMessagesSync();

            // 初始化（会自动等待 WhatsApp 加载并获取 userId）
            await window.savedMessagesSyncInstance.init();

            console.log("[SavedMessagesSync] ✅ 初始化完成");
            console.log(
                "[SavedMessagesSync] 当前用户ID:",
                window.savedMessagesSyncInstance.userId
            );

            // 监听消息变化事件
            window.savedMessagesSyncInstance.addListener((event, data) => {
                console.log("[SavedMessagesSync] 📢 事件:", event, data);

                // 触发快捷消息面板刷新
                if (
                    event === "created" ||
                    event === "updated" ||
                    event === "deleted"
                ) {
                    window.dispatchEvent(
                        new CustomEvent("savedMessagesChanged", {
                            detail: data,
                        })
                    );
                }
            });
        } catch (error) {
            console.error("[SavedMessagesSync] ❌ 初始化失败:", error);
            // 不阻塞其他功能的初始化
        }
    }

    // Initialize extension options module
    async function initializeExtensionOptionsModule() {
        // 等待一段时间确保基础库已加载
        await AsyncUtils.delay(1000);

        try {
            // 检查Chrome扩展环境
            if (typeof chrome === "undefined" || !chrome.runtime) {
                throw new Error("Chrome extension environment not available");
            }

            // 动态导入扩展选项模块
            const moduleUrl = chrome.runtime.getURL(
                "modules/17-extension-options/index.js"
            );
            const { default: ExtensionOptions } = await import(moduleUrl);

            // 初始化模块
            await ExtensionOptions.init();

            // 暴露到全局作用域
            window.ExtensionOptions = ExtensionOptions;

            // 触发初始化完成事件
            document.dispatchEvent(new CustomEvent("extensionOptionsReady"));
        } catch (error) {
            console.error(
                "❌ Failed to initialize Extension Options module:",
                error
            );

            // 尝试加载简化版本
            try {
                const fallbackUrl = chrome.runtime.getURL(
                    "modules/17-extension-options/fallback.js"
                );
                const { default: FallbackOptions } = await import(fallbackUrl);

                await FallbackOptions.init();
                window.ExtensionOptions = FallbackOptions;
            } catch (fallbackError) {
                console.error(
                    "❌ Fallback version also failed:",
                    fallbackError
                );

                // 最后的备用方案
                window.ExtensionOptions = {
                    isInitialized: false,
                    showConfigModal: function () {
                        console.warn("Extension Options module not available");

                        // 创建最简单的配置界面
                        const message = `扩展选项模块加载失败\n\n错误信息: ${error.message}\n\n请尝试：\n1. 刷新页面\n2. 重新加载扩展\n3. 检查扩展权限`;

                        if (typeof Swal !== "undefined") {
                            Swal.fire({
                                title: "选项设置",
                                html: message.replace(/\n/g, "<br>"),
                                icon: "error",
                                showCancelButton: true,
                                confirmButtonText: "刷新页面",
                                cancelButtonText: "关闭",
                            }).then((result) => {
                                if (result.isConfirmed) {
                                    location.reload();
                                }
                            });
                        } else {
                            const confirmed = confirm(
                                message + "\n\n点击确定刷新页面，点击取消关闭。"
                            );
                            if (confirmed) {
                                location.reload();
                            }
                        }
                    },
                };
            }
        }
    }

    // Load required libraries
    function loadRequiredLibraries() {
        // 确保DOM已经准备好的安全加载函数
        const loadLibrary = (src, name) => {
            return new Promise((resolve, reject) => {
                // 等待DOM完全准备好
                const checkDOM = () => {
                    const target =
                        document.head ||
                        document.documentElement ||
                        document.body;

                    if (target && document.readyState !== "loading") {
                        try {
                            const script = document.createElement("script");
                            script.src = chrome.runtime.getURL(src);
                            script.onload = () => {
                                resolve();
                            };
                            script.onerror = (error) => {
                                console.error(
                                    `❌ Failed to load ${name}:`,
                                    error
                                );
                                reject(error);
                            };

                            target.appendChild(script);
                        } catch (error) {
                            console.error(`❌ Error loading ${name}:`, error);
                            reject(error);
                        }
                    } else {
                        // DOM还没准备好，继续等待
                        setTimeout(checkDOM, 100);
                    }
                };

                checkDOM();
            });
        };

        // 顺序加载库（SweetAlert2 和 Toastr 已在 manifest.json 中预加载）
        // Privacy Manager 模块现在也通过 manifest.json 预加载
        const librariesToLoad = [
            {
                src: "js/modules/notification-manager.js",
                name: "Notification Manager",
            },
        ];

        // 顺序加载以避免依赖问题
        let loadPromise = Promise.resolve();
        librariesToLoad.forEach((lib) => {
            loadPromise = loadPromise
                .then(() => loadLibrary(lib.src, lib.name))
                .catch((error) => {
                    console.warn(
                        `继续加载其他库，尽管 ${lib.name} 加载失败:`,
                        error
                    );
                });
        });

        // Post Status模块已在manifest.json中预加载，会自动初始化
    }

    // Load data from Chrome storage
    function loadStoredData() {
        chrome.storage.local.get(function (data) {
            try {
                Object.keys(data).forEach((key) => {
                    // Clean up old file entries
                    if (key.includes("file_")) {
                        delete data[key];
                    }
                    // Encode saved messages
                    if (key.includes("msgautosalvas")) {
                        data[key] = btoa(
                            unescape(encodeURIComponent(data[key]))
                        );
                    }
                });
                minhaDataToda = data;
            } catch (error) {
                console.error("Error loading data:", error);
            }
        });
    }

    // Storage event handlers
    window.addEventListener(
        "SalvaNoBd",
        function (event) {
            chrome.storage.local.set({
                [event.detail.msg]: event.detail.dir,
            });
        },
        false
    );

    window.addEventListener(
        "DeletaDoBd",
        function (event) {
            chrome.storage.local.remove(event.detail.msg);
        },
        false
    );

    window.addEventListener(
        "exportadados",
        function (event) {
            chrome.storage.local.get(function (data) {
                // Clean file entries
                Object.keys(data).forEach((key) => {
                    if (key.includes("file_")) {
                        delete data[key];
                    }
                });

                const customEvent = new CustomEvent("recebedados", {
                    detail: { msg: data },
                });
                this.dispatchEvent(customEvent);
            });
        },
        false
    );

    window.addEventListener(
        "PegaTodosFiles",
        function (event) {
            let files = [];
            chrome.storage.local.get(function (data) {
                for (let [key, value] of Object.entries(data)) {
                    if (key.includes("file_")) {
                        files.push({ name: key, file: value });
                    }
                }

                const timer = setInterval(function () {
                    if (files.length > 0) {
                        clearInterval(timer);
                        const customEvent = new CustomEvent(
                            "DevolveTodosFiles",
                            {
                                detail: { msg: files },
                            }
                        );
                        this.dispatchEvent(customEvent);
                    }
                }, 1000);
            });
        },
        false
    );

    window.addEventListener(
        "PegaNoBd",
        function (event) {
            chrome.storage.local.get(event.detail.msg, function (data) {
                const customEvent = new CustomEvent("RecebeDoBd", {
                    detail: { msg: data[event.detail.msg] },
                });
                this.dispatchEvent(customEvent);
            });
        },
        false
    );

    // 系统主题切换监听
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    console.log("初始系统主题:", mediaQuery.matches);
    function handleThemeChange(e) {
        console.log("系统主题切换检测到变化:", e.matches);
        
        if (
            typeof ExtensionUI === "undefined" ||
            !ExtensionUI.handleDarkTheme
        ) {
            console.log("ExtensionUI 尚未初始化，跳过主题切换");
            return;
        }
        if (e.matches) {
            console.log("~~~~~~~~~~~~~~切换为深色模式");
        } else {
            console.log("~~~~~~~~~~~~~切换为浅色模式");
        }
        const blackTheme = localStorage.getItem("blacktheme");
        console.log("当前深色主题设置:", blackTheme);
        ExtensionUI.handleDarkTheme(mediaQuery.matches);
    }
    // 监听变化
    mediaQuery.addEventListener("change", handleThemeChange);
    localStorage.setItem("blacktheme", mediaQuery.matches)
    // Script injection utility with safety checksif (document.readyState === 'loading') {
    // if (document.readyState === 'loading') {
    //     document.addEventListener('DOMContentLoaded', function() {
    //         setTimeout(()=>{handleThemeChange(mediaQuery)}, 100);
    //     });
    // } else {
    //     // DOM已经加载完成
    //     setTimeout(()=>{handleThemeChange(mediaQuery)}, 100);
    // }
    function injectScript(src, id) {
        if (!document.getElementById(id)) {
            try {
                // 等待DOM准备好
                const target = document.body || document.documentElement;
                if (!target) {
                    console.warn(
                        `⚠️ DOM not ready for script injection: ${id}`
                    );
                    setTimeout(() => injectScript(src, id), 100);
                    return;
                }

                const script = document.createElement("script");
                script.setAttribute("type", "text/javascript");
                script.setAttribute(
                    "src",
                    "chrome-extension://" + meugrupoatual + "/" + src
                );
                script.setAttribute("id", id);

                target.appendChild(script);
            } catch (error) {
                console.error(`❌ Failed to inject script ${id}:`, error);
            }
        }
    }

    // Simplified initialization - no script injection here

    // Main API object
    main.utils = {
        injectScript: function (src, id) {
            if (!document.getElementById(id)) {
                try {
                    // 安全检查DOM是否准备好
                    const target = document.body || document.documentElement;
                    if (!target) {
                        console.warn(
                            `⚠️ DOM not ready for utils script injection: ${id}`
                        );
                        setTimeout(() => this.injectScript(src, id), 100);
                        return;
                    }

                    const script = document.createElement("script");
                    script.setAttribute("type", "text/javascript");
                    script.setAttribute(
                        "src",
                        "chrome-extension://" + meugrupoatual + "/" + src
                    );
                    script.setAttribute("id", id);

                    target.appendChild(script);
                } catch (error) {
                    console.error(
                        `❌ Failed to inject utils script ${id}:`,
                        error
                    );
                }
            }
        },
    };

    main.api = {
        pageScriptsReady: false,
        objs: {},
        pageAfterLoginLoaded: false,
        isReady: function () {
            // 使用 requestAnimationFrame 来优化性能
            if (this.isReadyRunning) return;
            this.isReadyRunning = true;
            console.info("requestAnimationFrame start: 准备开始创建插件图标");
            requestAnimationFrame(() => {
                try {
                    if (document.querySelector("#pane-side")) {
                        window.clearInterval(main.api.intervalObject);
                        main.api.onReady();
                        // initializeExtension();
                        setTimeout(() => {
                            ExtensionUI.createExtensionIcon();
                        }, 1000);
                        main.api.pageAfterLoginLoaded = true;
                    } else {
                        // 检查是否已经超时 (30秒)
                        if (!this.startTime) this.startTime = Date.now();
                        if (Date.now() - this.startTime > 300000) {
                            console.warn(
                                "⚠️ WhatsApp ready check timeout after 30 seconds"
                            );
                            window.clearInterval(main.api.intervalObject);
                            main.api.pageAfterLoginLoaded = true;
                        }
                    }
                } catch (error) {
                    console.error("❌ Error in isReady:", error);
                } finally {
                    this.isReadyRunning = false;
                }
            });
        },

        onReady: function () {
            const mutex = new Mutex();
            const majordomo = main.api.initPageScripts();
            main.api.objs.whatsApp = new WhatsApp(mutex, majordomo);
        },

        initPageScripts: function () {
            main.api.pageScriptsReady = false;

            // Initialize majordomo for communication
            main.api.objs.majordomo = new Majordomo(
                window,
                true,
                "https://web.whatsapp.com",
                "https://web.whatsapp.com"
            );

            main.api.objs.majordomo.setUpListener(function (data) {
                if (main.api.pageScriptsReady) {
                    main.api.objs.whatsApp.majordomoHandler(data);
                } else {
                    main.api.onPageScriptsReady();
                }
            });

            // Only inject scripts that actually exist
            const scriptsToInject = [{ src: "js/public/maj.js", id: "maj-js" }];

            scriptsToInject.forEach((script) => {
                main.utils.injectScript(script.src, script.id);
            });

            return main.api.objs.majordomo;
        },

        onPageScriptsReady: function () {
            main.api.pageScriptsReady = true;
            if (main.api.objs.whatsApp) {
                main.api.objs.whatsApp.readContacts(minhaDataToda);
            }
        },
    };

    // WhatsApp prototype methods
    WhatsApp.prototype.wrapCallbackWithDelay = function (callback, delay) {
        const mutex = this.mutex;
        const self = this;
        const executeCallback = function () {
            callback.call(self);
            mutex.unlock();
        };

        mutex.lock(
            delay !== undefined
                ? function () {
                      setTimeout(executeCallback, delay);
                  }
                : executeCallback
        );
    };

    WhatsApp.prototype.majordomoHandler = function (data) {
        // Handle majordomo data
    };

    WhatsApp.prototype.readContacts = function (reset) {
        reset = reset || false;
        this.wrapCallbackWithDelay(function () {
            this.majordomo.sendData({
                action: "readContacts",
                params: { reset: reset },
            });
        }, 500);
    };

    // Message listeners for background communication (optimized)
    chrome.runtime.onMessage.addListener(
        function (request, sender, sendResponse) {
            // Use async processing to avoid blocking
            setTimeout(() => {
                try {
                    if (request.type === "setblack") {
                        abreMenuAe();
                    } else if (request.type === "reset") {
                        abreMenuAe();
                    } else if (request.type === "compartilha") {
                        compartilhAA(request.data, request.tipo);
                    } else if (request.type === "toggleMenu") {
                        abreMenuAe();
                    } else if (request.type === "shareContent") {
                        if (request.data) {
                            compartilhAA(request.data, "external");
                        }
                    }
                } catch (error) {
                    console.error("Message handler error:", error);
                }
            }, 0);

            // Send immediate response to prevent timeout
            sendResponse({ received: true });
            return true; // Keep message channel open for async response
        }
    );

    // Check if extension should be activated
    var currentURL = "" + window.location;
    chrome.runtime.sendMessage({ BlackOn: 1 }, function (response) {
        if (
            response &&
            response.black &&
            currentURL.indexOf("web.whatsapp.com") > 0
        ) {
            abreMenuAe();
        }
    });

    // Menu activation function
    function abreMenuAe() {
        const customEvent = new CustomEvent("abremenuaew", {
            detail: { msg: "hey", tipo: "how" },
        });
        this.dispatchEvent(customEvent);
    }

    // Share function
    function compartilhAA(data, tipo) {
        const customEvent = new CustomEvent("compartilha", {
            detail: { msg: data, tipo: tipo },
        });
        this.dispatchEvent(customEvent);
    }

    // API communication event handlers
    const apiEventHandlers = [
        { event: "logoutallgcontacts", handler: "logoutallgcontacts" },
        { event: "salvapersonalia", handler: "salvapersonalia" },
        { event: "salvaflow", handler: "salvaflow" },
        { event: "limpageral", handler: "limpageral" },
        {
            event: "msg_teste",
            handler: "msg_teste",
            response: "recebe_msg_teste",
        },
        {
            event: "pegapersonalia",
            handler: "pegapersonalia",
            response: "recebepersonalia",
        },
        { event: "flow", handler: "flow", response: "recebeflow" },
        {
            event: "getuserinfo",
            handler: "getuserinfo",
            response: "respostauserinfo",
        },
        { event: "salvacontato", handler: "salvacontato" },
        {
            event: "transcreve",
            handler: "transcreve",
            response: "respostatranscreve",
        },
        {
            event: "fazupload",
            handler: "fazupload",
            response: "respostaupload",
        },
        { event: "voice", handler: "voice", response: "retorna-voice" },
        { event: "license", handler: "license", response: "recebelicense" },
        { event: "qrcode", handler: "qrcode", response: "recebeqr" },
        {
            event: "linkpreview",
            handler: "linkpreview",
            response: "recebelinkpreview",
        },
    ];

    // Register all API event handlers
    apiEventHandlers.forEach(({ event, handler, response }) => {
        window.addEventListener(
            event,
            function (e) {
                chrome.runtime.sendMessage(
                    {
                        tipo: handler,
                        ...e.detail,
                    },
                    function (result) {
                        if (response && result) {
                            const responseEvent = new CustomEvent(response, {
                                detail: { msg: result.resposta || result },
                            });
                            this.dispatchEvent(responseEvent);
                        }
                    }
                );
            },
            false
        );
    });

    // Extension UI Management
    var ExtensionUI = {
        iconButton: null,
        isMenuOpen: false,

        // Create and inject the extension icon button (using original logic)
        createExtensionIcon: function () {
            // 确保DOM完全加载后再开始查找
            const startSearch = () => {
                // Wait for WhatsApp header to load using original selector logic
                const headerInterval = setInterval(() => {
                    console.log("开始创建扩展图标按钮！");
                    try {
                        // 检查页面是否已经加载完成
                        if (document.readyState === "loading") {
                            return;
                        }

                        // 查找正确的顶部header（不是聊天列表的header）
                        let targetContainer = null;

                        // 首先检查按钮是否已存在
                        if (
                            document.querySelector('button[id="btnOpcao"]') ||
                            this.iconButton
                        ) {
                            return;
                        }

                        // 方法1: 查找左侧聊天列表区域的顶部header和按钮容器
                        const headers = document.querySelectorAll(
                            "header:not([tabindex])[class]"
                        );
                        let plusButton = null;

                        for (let header of headers) {
                            const rect = header.getBoundingClientRect();
                            // 左侧聊天列表的header特征
                            if (
                                rect.y < 150 &&
                                rect.x < 500 &&
                                rect.width > 200 &&
                                rect.width < 600
                            ) {
                                const hasWhatsAppText =
                                    header.textContent.includes("WhatsApp");
                                const hasGreenLogo =
                                    header.querySelector("svg");

                                if (
                                    hasWhatsAppText ||
                                    hasGreenLogo ||
                                    rect.height > 40
                                ) {
                                    // 关键：找到header内部包含多个按钮的横向容器（通常是一个div或span）
                                    // 这个容器应该是flex或包含多个并排的子元素
                                    const allDivs =
                                        header.querySelectorAll("div, span");

                                    for (let container of allDivs) {
                                        const containerRect =
                                            container.getBoundingClientRect();
                                        const containerStyle =
                                            window.getComputedStyle(container);

                                        // 检查这个容器是否：
                                        // 1. 在header右侧
                                        // 2. 包含多个子元素（按钮）
                                        // 3. 是横向布局（flex-direction: row 或 display: flex）
                                        if (
                                            containerRect.x >
                                                rect.x + rect.width * 0.4 &&
                                            container.children.length >= 2 &&
                                            containerRect.y < 150
                                        ) {
                                            // 检查是否是横向布局
                                            const isHorizontal =
                                                containerStyle.display ===
                                                    "flex" ||
                                                containerStyle.display ===
                                                    "inline-flex" ||
                                                containerStyle.flexDirection ===
                                                    "row" ||
                                                containerStyle.flexDirection ===
                                                    "";

                                            if (
                                                isHorizontal ||
                                                container.children.length >= 2
                                            ) {
                                                // 找到这个容器中的第一个按钮
                                                const firstButton =
                                                    container.querySelector(
                                                        'div[role="button"], button, [aria-label]'
                                                    );
                                                if (firstButton) {
                                                    targetContainer = container;
                                                    plusButton = firstButton;
                                                    break;
                                                }
                                            }
                                        }
                                    }

                                    if (targetContainer && plusButton) break;

                                    // 后备方案：如果没找到横向容器，直接使用header
                                    if (!targetContainer) {
                                        targetContainer = header;
                                    }
                                    break;
                                }
                            }
                        }

                        // 方法2: 如果上面失败，查找包含"WhatsApp"文字的header
                        if (!targetContainer) {
                            for (let header of headers) {
                                if (
                                    header.textContent.includes("WhatsApp") ||
                                    header.querySelector(
                                        '[title*="WhatsApp"]'
                                    ) ||
                                    header.querySelector("h1")
                                ) {
                                    targetContainer = header;
                                    break;
                                }
                            }
                        }

                        // 方法3: 使用第一个header作为后备
                        if (!targetContainer && headers.length > 0) {
                            targetContainer = headers[0];
                        }

                        if (targetContainer) {
                            clearInterval(headerInterval);
                            this.injectIconButton(targetContainer, plusButton);
                        }
                    } catch (error) {
                        console.error(
                            "❌ Error in createExtensionIcon:",
                            error
                        );
                    }
                }, 2000); // 增加间隔时间到2秒，减少DOM查询频率

                // 20秒后停止搜索以避免无限循环
                setTimeout(() => {
                    clearInterval(headerInterval);
                    if (window.WupeDebug) {
                        WupeDebug.log(
                            "ℹ️ Header search timeout - using fallback button instead"
                        );
                    }
                    // 提供备用方案：创建独立按钮
                    this.createFallbackButton();
                }, 20000);
            };

            // 如果DOM已经准备好，立即开始搜索
            if (document.readyState !== "loading") {
                startSearch();
            } else {
                // 否则等待DOM准备好
                document.addEventListener("DOMContentLoaded", startSearch);
            }
        },

        // 创建备用按钮（当无法找到合适容器时）
        createFallbackButton: function () {
            if (
                this.iconButton ||
                document.querySelector('button[id="btnOpcao"]')
            ) {
                return; // 按钮已存在
            }

            // 创建浮动按钮容器
            const fallbackContainer = document.createElement("div");
            fallbackContainer.id = "whatsup-fallback-container";
            fallbackContainer.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 9999;
            background: rgba(0, 0, 0, 0.1);
            border-radius: 50px;
            padding: 5px;
            backdrop-filter: blur(5px);
        `;

            // 创建按钮
            const fallbackButton = document.createElement("button");
            fallbackButton.id = "btnOpcao";
            fallbackButton.className = "whatsup-fallback-btn";
            fallbackButton.innerHTML = `
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
        `;
            fallbackButton.title = "Traneasy Options";
            fallbackButton.style.cssText = `
            background: #25d366;
            border: none;
            border-radius: 50%;
            width: 48px;
            height: 48px;
            color: white;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
            transition: all 0.3s ease;
        `;

            // 添加悬停效果
            fallbackButton.addEventListener("mouseenter", () => {
                fallbackButton.style.transform = "scale(1.1)";
                fallbackButton.style.boxShadow = "0 4px 20px rgba(0,0,0,0.3)";
            });

            fallbackButton.addEventListener("mouseleave", () => {
                fallbackButton.style.transform = "scale(1)";
                fallbackButton.style.boxShadow = "0 2px 10px rgba(0,0,0,0.2)";
            });

            // 添加点击事件
            fallbackButton.addEventListener("click", (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.toggleDropdown();
            });

            fallbackContainer.appendChild(fallbackButton);
            document.body.appendChild(fallbackContainer);

            this.iconButton = fallbackButton;

            // 创建下拉菜单
            this.createDropdownMenu();
        },

        // Inject the icon button into WhatsApp header
        injectIconButton: function (
            targetContainer,
            insertBeforeElement = null
        ) {
            try {
                // 验证targetContainer是否有效
                if (!targetContainer || !targetContainer.appendChild) {
                    console.error(
                        "❌ Invalid target container for icon injection"
                    );
                    return;
                }

                // Create the extension button container (Bootstrap dropdown style)
                this.iconButton = document.createElement("div");
                this.iconButton.className = "_2cNrC";
                this.iconButton.style.cssText = `
                display: inline-flex !important;
                align-items: center;
                vertical-align: middle;
                margin: 0 4px;
                height: auto;
                flex-shrink: 0;
            `;

                // Create structure using DOM methods (CSP-safe)
                const wrapper = document.createElement("div");
                wrapper.className = "_1XaX-";
                wrapper.style.cssText = `
                display: inline-flex !important;
                align-items: center;
                position: relative;
            `;

                const dropdown = document.createElement("div");
                dropdown.className = "dropdown";
                dropdown.style.cssText = `
                display: inline-flex !important;
                align-items: center;
            `;

                const button = document.createElement("button");
                button.className =
                    "btn btn-outline btn-rounded dropdown-toggle _26lC3";
                button.id = "btnOpcao";
                button.type = "button";
                button.setAttribute("data-toggle", "dropdown");
                button.setAttribute("aria-haspopup", "true");
                button.setAttribute("aria-expanded", "false");
                button.setAttribute("aria-label", "Traneasy Menu");
                button.style.cssText = `
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 40px;
                height: 40px;
                padding: 0;
                cursor: pointer;
                background: transparent;
                border: none;
                border-radius: 50%;
                transition: background 0.2s;
                margin: 0;
            `;
                button.onmouseenter = function () {
                    this.style.background = "rgba(11, 20, 26, 0.05)";
                };
                button.onmouseleave = function () {
                    this.style.background = "transparent";
                };

                const icon = document.createElement("img");
                icon.src =
                    "chrome-extension://lpbkofhnclhhlaibcklkgaonbbmhjeco/img/logo.png";
                icon.alt = "Traneasy";
                icon.title = "Traneasy";
                icon.style.cssText = `
                width: 24px;
                height: 24px;
                display: block;
            `;

                const menu = document.createElement("div");
                menu.className =
                    "dropdown-menu dropdown-menu-animated dropdown-menu-right";
                menu.id = "whatsup-dropdown-menu";

                // Assemble the structure safely
                button.appendChild(icon);
                dropdown.appendChild(button);
                dropdown.appendChild(menu);
                wrapper.appendChild(dropdown);
                this.iconButton.appendChild(wrapper);

                // 如果找到了加号按钮，插入到它之前；否则插入到容器末尾
                if (
                    insertBeforeElement &&
                    insertBeforeElement.parentElement === targetContainer
                ) {
                    targetContainer.insertBefore(
                        this.iconButton,
                        insertBeforeElement
                    );
                } else {
                    targetContainer.appendChild(this.iconButton);
                }

                // 暴露到全局，方便在控制台调试（仅开发模式）
                if (
                    window.location.hostname === "localhost" ||
                    window.location.search.includes("debug")
                ) {
                    window.WhatsUpButton = this.iconButton;
                }

                // Setup dropdown functionality
                this.setupDropdownMenu();
            } catch (error) {
                console.error("❌ Failed to inject icon button:", error);
            }
        },

        // Setup dropdown menu with exact same structure as original
        setupDropdownMenu: function () {
            const dropdownMenu = document.getElementById(
                "whatsup-dropdown-menu"
            );
            if (!dropdownMenu) return;

            try {
                // Clear existing content
                dropdownMenu.innerHTML = "";

                // Create menu items with multi-language support
                const menuTexts = this.getMenuTexts();
                const menuItems = [
                    {
                        id: "nao-contato",
                        icon: "mdi-contact-phone-outline",
                        text: menuTexts.sendToNonContact,
                    },
                    {
                        id: "cria-opcoes",
                        icon: "mdi-cogs",
                        text: menuTexts.options,
                    },
                    {
                        id: "privacidade",
                        icon: "mdi-fingerprint-off",
                        text: menuTexts.privacy,
                    },
                    {
                        id: "cria-status",
                        icon: "mdi-medal",
                        text: menuTexts.postStatus,
                        badge: menuTexts.newBadge,
                        badgeColor: "#9c6aff",
                    },
                    // 0112 屏蔽主题切换按钮
                    // {
                    //     id: "modo-escuro",
                    //     icon: "mdi-weather-night",
                    //     text: menuTexts.darkTheme,
                    // },
                ];

                // Add basic menu items
                menuItems.forEach((item) => {
                    const menuItem = this.createMenuItem(item);
                    dropdownMenu.appendChild(menuItem);
                });

                // Add Premium Tools separator
                const separator = document.createElement("center");
                separator.style.fontSize = "0.62rem";
                separator.style.margin = "10px";
                separator.style.color = "#8b8b8b";

                const title = document.createElement("h4");
                title.className = "header-title";
                title.style.fontSize = "0.62rem";
                title.style.margin = "0px";
                title.style.color = "#8b8b8b";
                title.textContent = menuTexts.premiumTools + " ⤵";

                separator.appendChild(title);
                dropdownMenu.appendChild(separator);

                // Premium menu items (使用 i18n 翻译)
                const premiumItems = [
                    {
                        id: "number-checker",
                        icon: "mdi-phone-check",
                        text: menuTexts.numberChecker || "号码检测",
                        badge: menuTexts.newBadge,
                        badgeColor: "#06d755",
                    },
                    {
                        id: "cria-msgauto",
                        icon: "mdi-message-settings-outline",
                        text: menuTexts.sendAutoMessage,
                    },
                    {
                        id: "scheduled-messages",
                        icon: "mdi-clock-outline",
                        text: menuTexts.scheduledMessages || "定时消息",
                        badge: menuTexts.newBadge,
                        badgeColor: "#06d755",
                        dynamic: true,
                    },
                    {
                        id: "abreflow",
                        icon: "mdi-robot",
                        text: menuTexts.chatbotFlow,
                        badge: menuTexts.newBadge,
                        badgeColor: "#06d755",
                    },
                    // {id: 'cria-minha-ia', icon: 'mdi-auto-fix', text: menuTexts.aiAssistant, badge: menuTexts.newBadge, badgeColor: '#06d755'},
                    {
                        id: "cria-opcoesgrupos",
                        icon: "mdi-tools",
                        text: menuTexts.toolsForGroups,
                    },
                    {
                        id: "cria-agrupador",
                        icon: "mdi-link-plus",
                        text: menuTexts.singleLink,
                        badge: menuTexts.newBadge,
                        badgeColor: "#06d755",
                    },
                    // {id: 'export-group-members', icon: 'mdi-account-group-outline', text: menuTexts.exportGroupMembers || '导出群组成员', badge: menuTexts.newBadge, badgeColor: '#25D366'},
                    {
                        id: "cria-exportador",
                        icon: "mdi-database-export",
                        text: menuTexts.exportContacts,
                    },
                    {
                        id: "cria-exportadorconfig",
                        icon: "mdi-transfer",
                        text: menuTexts.exportBackup,
                        badge: menuTexts.newBadge,
                        badgeColor: "#06d755",
                    },
                    {
                        id: "cria-analytics",
                        icon: "mdi-google-analytics",
                        text: menuTexts.reports,
                        badge: menuTexts.newBadge,
                        badgeColor: "#06d755",
                    },
                    //{id: 'check-update', icon: 'mdi-update', text: menuTexts.checkUpdate || '检查更新', badge: '', badgeColor: '#25D366', dynamic: true}
                ];

                // Add premium menu items
                premiumItems.forEach((item) => {
                    const menuItem = this.createMenuItem(item);
                    // 定时消息菜单项需要动态显示/隐藏
                    if (item.id === "scheduled-messages") {
                        menuItem.style.display = "none"; // 默认隐藏，等检查完任务后再显示
                        menuItem.setAttribute("data-dynamic", "true");
                    }
                    dropdownMenu.appendChild(menuItem);
                });

                // 异步检查是否有定时任务，决定是否显示定时消息菜单
                this.checkAndShowScheduledMessagesMenu();

                // 异步检查是否有可用更新，显示更新徽章
                this.checkAndShowUpdateBadge();

                // Setup dropdown functionality
                this.setupDropdownEventListeners();
            } catch (error) {
                console.error("[Menu] setupDropdownMenu 失败:", error);
                // 在错误情况下，使用备用菜单
                this.setupFallbackMenu();
            }
        },

        // Helper function to create menu items (CSP-safe)
        createMenuItem: function (item) {
            const menuItem = document.createElement("a");
            menuItem.className = "dropdown-item text-dark";
            menuItem.id = item.id;
            menuItem.href = "#";

            // Create icon
            const icon = document.createElement("i");
            icon.className = `mdi ${item.icon} mr-1 pr-2`;

            // Create text node
            const textNode = document.createTextNode(item.text);

            // Assemble the menu item
            menuItem.appendChild(icon);
            menuItem.appendChild(textNode);

            // Add badge if specified
            if (item.badge) {
                const badge = document.createElement("div");
                badge.className = "badge badge-success ml-2";
                badge.style.backgroundColor = item.badgeColor || "#06d755";
                badge.textContent = item.badge;
                menuItem.appendChild(badge);
            }

            return menuItem;
        },

        // Setup dropdown event listeners
        setupDropdownEventListeners: function () {
            const dropdownButton = document.getElementById("btnOpcao");
            const dropdownMenu = document.getElementById(
                "whatsup-dropdown-menu"
            );

            if (!dropdownButton || !dropdownMenu) {
                console.warn("⚠️ [Menu] 无法设置事件监听器，元素不存在");
                return;
            }

            // 清除之前的事件监听器（防止重复绑定）
            if (this._clickHandlerBound) {
                dropdownButton.removeEventListener(
                    "click",
                    this._clickHandlerBound
                );
            }

            // 创建并保存事件处理函数
            this._clickHandlerBound = (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.toggleDropdown();
            };

            // Dropdown toggle functionality
            dropdownButton.addEventListener("click", this._clickHandlerBound);

            // Menu item click handlers
            const menuItems = {
                "nao-contato": () => this.handleSendToNonContact(),
                "cria-opcoes": () => this.handleOptions(),
                privacidade: () => this.handlePrivacy(),
                "cria-status": () => this.handlePostStatus(),
                "modo-escuro": () => this.handleDarkTheme(),
                "cria-msgauto": () => this.handleAutoMessage(),
                "cria-msgagendadas": () => this.handleScheduledMessages(),
                "scheduled-messages": () => this.showScheduledMessagesDialog(),
                abreflow: () => this.handleChatbotFlow(),
                "cria-minha-ia": () => this.handleAIAssistant(),
                "cria-opcoesgrupos": () => this.handleGroupTools(),
                "cria-agrupador": () => this.handleGroupLink(),
                "export-group-members": () => this.handleExportGroupMembers(),
                "cria-exportador": () => this.handleExportContacts(),
                "number-checker": () => this.handleNumberChecker(),
                "cria-exportadorconfig": () => this.handleExportImportBackup(),
                "cria-analytics": () => this.handleReports(),
                // 'check-update': () => this.handleCheckUpdate()
            };

            // Add click listeners to all menu items
            Object.keys(menuItems).forEach((itemId) => {
                const element = document.getElementById(itemId);
                if (element) {
                    element.addEventListener("click", (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        menuItems[itemId]();
                        this.closeDropdown();
                    });
                }
            });

            // Close dropdown when clicking outside
            document.addEventListener("click", (e) => {
                if (!this.iconButton.contains(e.target)) {
                    this.closeDropdown();
                }
            });
        },

        // 轻量级菜单验证（仅在点击时运行）
        validateAndRepairMenu: function () {
            const dropdownMenu = document.getElementById(
                "whatsup-dropdown-menu"
            );
            const dropdownButton = document.getElementById("btnOpcao");

            // 只检查最关键的元素存在性
            if (!dropdownMenu || !dropdownButton) {
                console.warn("⚠️ [Menu] 菜单元素缺失，重新创建...");
                this.iconButton = null;
                this.createIconButton();
                return false;
            }

            return true;
        },

        // Toggle dropdown visibility
        toggleDropdown: function () {
            // 先验证菜单完整性
            if (!this.validateAndRepairMenu()) {
                // 如果修复失败，稍后重试
                setTimeout(() => {
                    this.toggleDropdown();
                }, 100);
                return;
            }

            if (this.isMenuOpen) {
                this.closeDropdown();
            } else {
                this.openDropdown();
            }
        },

        // Open dropdown
        openDropdown: function () {
            const dropdownMenu = document.getElementById(
                "whatsup-dropdown-menu"
            );
            const dropdownButton = document.getElementById("btnOpcao");

            if (!dropdownMenu || !dropdownButton) {
                console.error("❌ [Menu] 菜单元素不存在");
                return;
            }

            try {
                // 检查菜单内容，必要时初始化
                if (dropdownMenu.children.length === 0) {
                    this.setupDropdownMenu();
                } else {
                    // 每次打开时检查定时任务
                    this.checkAndShowScheduledMessagesMenu();
                }

                // 显示菜单
                dropdownMenu.classList.add("show");
                dropdownButton.setAttribute("aria-expanded", "true");
                this.isMenuOpen = true;
            } catch (error) {
                console.error("[Menu] 打开菜单失败:", error);
                // 备用方案
                this.setupFallbackMenu();
                dropdownMenu.classList.add("show");
                dropdownButton.setAttribute("aria-expanded", "true");
                this.isMenuOpen = true;
            }
        },

        // Close dropdown
        closeDropdown: function () {
            const dropdownMenu = document.getElementById(
                "whatsup-dropdown-menu"
            );
            const dropdownButton = document.getElementById("btnOpcao");

            if (!dropdownMenu || !dropdownButton) return;

            // Remove Bootstrap dropdown classes
            dropdownMenu.classList.remove("show");
            dropdownButton.setAttribute("aria-expanded", "false");
            this.isMenuOpen = false;
        },

        // Get menu texts with fallback support
        getMenuTexts: function () {
            try {
                // 简化语言读取逻辑，减少失败概率
                let currentLanguage = "zh_CN"; // 默认中文

                try {
                    const savedSettings = localStorage.getItem(
                        "whatsup-extension-settings"
                    );
                    if (savedSettings) {
                        const settings = JSON.parse(savedSettings);
                        // 只有当设置了具体语言（非 auto）时才使用
                        if (
                            settings.currentLanguage &&
                            settings.currentLanguage !== "auto"
                        ) {
                            currentLanguage = settings.currentLanguage;
                        }
                    }
                } catch (parseError) {
                    // 静默失败，使用默认语言
                }

                // 尝试获取i18n文本
                if (
                    window.i18n &&
                    typeof window.i18n.setLanguage === "function"
                ) {
                    window.i18n.setLanguage(currentLanguage);
                    const menuTexts = window.i18n.getNamespace("menu");
                    if (menuTexts && Object.keys(menuTexts).length > 0) {
                        return menuTexts;
                    }
                }

                // 如果i18n不可用或者没有数据，使用默认文本
                return this.getDefaultMenuTexts();
            } catch (error) {
                console.warn("[Menu] 获取菜单文本失败，使用默认文本:", error);
                return this.getDefaultMenuTexts();
            }
        },

        // 默认菜单文本（防止i18n失败）
        getDefaultMenuTexts: function () {
            return {
                sendToNonContact: "发送给非联系人",
                options: "选项",
                privacy: "隐私",
                postStatus: "发布状态",
                darkTheme: "深色主题",
                newBadge: "新!",
                premiumTools: "高级工具",
                sendAutoMessage: "发送自动消息",
                chatbotFlow: "聊天机器人流程",
                aiAssistant: "AI助手",
                toolsForGroups: "群组工具",
                singleLink: "群组单链接",
                exportGroupMembers: "导出群组成员",
                exportContacts: "导出联系人",
                exportBackup: "导出/导入备份",
                reports: "报告",
                scheduledMessages: "定时消息",
                // checkUpdate: '检查更新'
            };
        },

        // 检查并显示定时消息菜单
        checkAndShowScheduledMessagesMenu: function () {
            try {
                const menuItem = document.getElementById("scheduled-messages");
                if (!menuItem) return;

                // 检查所有来源的定时任务
                let pendingCount = 0;

                // 来源1: 消息广播定时任务 (localStorage: msgBroadcast_schedules)
                try {
                    const schedules1 = JSON.parse(
                        localStorage.getItem("msgBroadcast_schedules") || "[]"
                    );
                    pendingCount += schedules1.filter(
                        (s) => s.status === "pending"
                    ).length;
                } catch (e) {}

                // 来源2: 快捷消息定时任务 (localStorage: quickMessage_schedules)
                try {
                    const schedules2 = JSON.parse(
                        localStorage.getItem("quickMessage_schedules") || "[]"
                    );
                    pendingCount += schedules2.filter(
                        (s) => s.status === "pending"
                    ).length;
                } catch (e) {}

                menuItem.style.display = pendingCount > 0 ? "" : "none";
            } catch (error) {
                console.error("[Menu] 检查定时任务失败:", error);
            }
        },

        // 检查并显示更新徽章
        checkAndShowUpdateBadge: async function () {
            try {
                const menuItem = document.getElementById("check-update");
                if (!menuItem) return;

                // 从 Chrome Storage 获取更新状态
                if (
                    typeof chrome !== "undefined" &&
                    chrome.storage &&
                    chrome.storage.local
                ) {
                    chrome.storage.local.get(
                        ["updateAvailable", "latestVersionInfo"],
                        (result) => {
                            if (
                                result.updateAvailable &&
                                result.latestVersionInfo
                            ) {
                                // 显示更新徽章
                                const badge = menuItem.querySelector(".badge");
                                if (badge) {
                                    badge.textContent = "新版本";
                                    badge.style.backgroundColor = "#ff4444";
                                    badge.style.display = "";
                                } else {
                                    // 创建徽章
                                    const newBadge =
                                        document.createElement("div");
                                    newBadge.className =
                                        "badge badge-danger ml-2";
                                    newBadge.style.backgroundColor = "#ff4444";
                                    newBadge.textContent = "新版本";
                                    menuItem.appendChild(newBadge);
                                }
                                console.log(
                                    "[Menu] 发现新版本:",
                                    result.latestVersionInfo.latestVersion
                                );
                            }
                        }
                    );
                }

                // 也检查 AutoUpdateUI 模块的状态
                if (
                    window.AutoUpdateUI &&
                    typeof window.AutoUpdateUI.updateBadgeStatus === "function"
                ) {
                    window.AutoUpdateUI.updateBadgeStatus();
                }
            } catch (error) {
                console.error("[Menu] 检查更新徽章失败:", error);
            }
        },

        // 显示定时消息列表对话框
        showScheduledMessagesDialog: function () {
            try {
                // 从所有来源获取定时任务
                let tasks = [];

                // 来源1: 消息广播定时任务
                try {
                    const schedules1 = JSON.parse(
                        localStorage.getItem("msgBroadcast_schedules") || "[]"
                    );
                    const pending1 = schedules1
                        .filter((s) => s.status === "pending")
                        .map((s) => ({ ...s, source: "broadcast" }));
                    tasks = tasks.concat(pending1);
                } catch (e) {}

                // 来源2: 快捷消息定时任务
                try {
                    const schedules2 = JSON.parse(
                        localStorage.getItem("quickMessage_schedules") || "[]"
                    );
                    const pending2 = schedules2
                        .filter((s) => s.status === "pending")
                        .map((s) => ({ ...s, source: "quick" }));
                    tasks = tasks.concat(pending2);
                } catch (e) {}

                // 构建对话框HTML
                const dialogHTML = this.buildScheduledMessagesDialogHTML(tasks);

                // 显示对话框
                if (typeof alertify !== "undefined") {
                    const dialog = alertify
                        .confirm(
                            dialogHTML,
                            () => {},
                            () => {}
                        )
                        .set(
                            "title",
                            '<i class="mdi mdi-clock-outline mr-2"></i> ' +
                                (this.getMenuTexts().scheduledMessages ||
                                    "定时消息")
                        )
                        .set("labels", { ok: "", cancel: "CLOSE" })
                        .set("closable", true)
                        .set("closableByDimmer", false)
                        .set("modal", true);

                    dialog.elements.dialog.id =
                        "scheduled-messages-alertify-dialog";

                    // 绑定删除按钮事件
                    setTimeout(() => {
                        this.bindScheduledMessagesEvents(dialog);
                    }, 100);
                }
            } catch (error) {
                console.error("[Menu] 显示定时消息对话框失败:", error);
                if (typeof toastr !== "undefined") {
                    toastr.error("加载定时消息失败");
                }
            }
        },

        // 构建定时消息对话框HTML
        buildScheduledMessagesDialogHTML: function (tasks) {
            const menuTexts = this.getMenuTexts();

            if (!tasks || tasks.length === 0) {
                return `
                <div style="text-align: center; padding: 40px; color: #888;">
                    <i class="mdi mdi-calendar-blank-outline" style="font-size: 48px;"></i>
                    <p style="margin-top: 16px;">没有待处理的定时消息</p>
                </div>
            `;
            }

            let tableRows = "";
            tasks.forEach((task, index) => {
                // 任务格式: { id, scheduledTime (timestamp), config/message, status, source }
                const scheduledTime = task.scheduledTime
                    ? new Date(task.scheduledTime).toLocaleString("zh-CN", {
                          year: "numeric",
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                      })
                    : "N/A";

                const taskId = task.id || `schedule_${index}`;
                const taskSource = task.source || "broadcast";

                // 根据来源显示不同的任务名称
                let taskName = "";
                if (taskSource === "quick") {
                    // 快捷消息定时任务
                    const contactName = task.contactName || "未知联系人";
                    const msgPreview = task.message
                        ? task.message.substring(0, 20) +
                          (task.message.length > 20 ? "..." : "")
                        : "";
                    taskName = `📱 ${contactName}: ${msgPreview}`;
                } else {
                    // 消息广播定时任务
                    const recipientCount = task.config?.recipients?.length || 0;
                    taskName = `📨 消息群发 (${recipientCount}人)`;
                }

                tableRows += `
                <tr data-task-id="${taskId}">
                    <td style="padding: 12px;">${taskName}</td>
                    <td style="padding: 12px;">${scheduledTime}</td>
                    <td style="padding: 12px; text-align: center;">
                        <button class="btn-delete-scheduled-task" data-task-id="${taskId}" data-task-source="${taskSource}"
                            style="background: none; border: none; cursor: pointer; color: #dc3545; font-size: 18px;">
                            <i class="mdi mdi-delete"></i>
                        </button>
                    </td>
                </tr>
            `;
            });

            return `
            <div id="scheduled-messages-dialog" style="min-width: 450px;">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="border-bottom: 2px solid #ddd;">
                            <th style="padding: 12px; text-align: left;">Name</th>
                            <th style="padding: 12px; text-align: left;">Date and time</th>
                            <th style="padding: 12px; text-align: center;">Delete</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tableRows}
                    </tbody>
                </table>
            </div>
        `;
        },

        // 绑定定时消息对话框事件
        bindScheduledMessagesEvents: function (dialog) {
            const self = this;
            const deleteButtons = document.querySelectorAll(
                ".btn-delete-scheduled-task"
            );
            deleteButtons.forEach((btn) => {
                btn.addEventListener("click", (e) => {
                    e.preventDefault();
                    const taskId = btn.getAttribute("data-task-id");
                    const taskSource =
                        btn.getAttribute("data-task-source") || "broadcast";
                    if (!taskId) return;

                    if (confirm("确定要删除这个定时任务吗？")) {
                        try {
                            // 根据来源从对应的 localStorage 删除
                            const storageKey =
                                taskSource === "quick"
                                    ? "quickMessage_schedules"
                                    : "msgBroadcast_schedules";
                            const schedules = JSON.parse(
                                localStorage.getItem(storageKey) || "[]"
                            );
                            const newSchedules = schedules.filter(
                                (s) => s.id !== taskId
                            );
                            localStorage.setItem(
                                storageKey,
                                JSON.stringify(newSchedules)
                            );

                            // 从表格中移除行
                            const row = btn.closest("tr");
                            if (row) row.remove();

                            // 检查是否还有任务
                            const remainingRows = document.querySelectorAll(
                                "#scheduled-messages-dialog tbody tr"
                            );
                            if (remainingRows.length === 0) {
                                // 重新检查菜单显示状态
                                self.checkAndShowScheduledMessagesMenu();
                                // 关闭对话框
                                if (typeof alertify !== "undefined") {
                                    alertify.closeAll();
                                }
                            }

                            if (typeof toastr !== "undefined") {
                                toastr.success("定时任务已删除");
                            }
                        } catch (error) {
                            console.error("[Menu] 删除定时任务失败:", error);
                            if (typeof toastr !== "undefined") {
                                toastr.error("删除失败: " + error.message);
                            }
                        }
                    }
                });
            });
        },

        // 备用菜单（当主菜单失败时使用）
        setupFallbackMenu: function () {
            const dropdownMenu = document.getElementById(
                "whatsup-dropdown-menu"
            );
            if (!dropdownMenu) return;

            dropdownMenu.innerHTML = "";

            // 创建基本菜单项
            const basicItems = [
                { id: "nao-contato", text: "发送给非联系人" },
                { id: "cria-opcoes", text: "选项" },
                { id: "privacidade", text: "隐私" },
                { id: "cria-opcoesgrupos", text: "群组工具" },
            ];

            basicItems.forEach((item) => {
                const menuItem = document.createElement("a");
                menuItem.className = "dropdown-item text-dark";
                menuItem.id = item.id;
                menuItem.href = "#";
                menuItem.textContent = item.text;
                dropdownMenu.appendChild(menuItem);
            });

            // 重新设置事件监听器
            this.setupDropdownEventListeners();
        },

        // Menu item handlers (matching original functionality)
        handleSendToNonContact: function () {
            // 直接调用（已在manifest中预加载）
            if (typeof window.openNonContactDialog === "function") {
                window.openNonContactDialog();
            } else {
                console.error("[Menu] openNonContactDialog 未找到");
                toastr.error("功能未就绪，请刷新页面");
            }
        },

        handleOptions: function () {
            console.log("[handleOptions] 开始调用选项设置");
            console.log(
                "[handleOptions] window.whatsUpExtension:",
                window.whatsUpExtension
            );
            console.log(
                "[handleOptions] window.ExtensionOptions:",
                window.ExtensionOptions
            );

            // 调用新版 WhatsAppNew 风格的选项UI模块
            if (
                window.whatsUpExtension &&
                typeof window.whatsUpExtension.showConfigModal === "function"
            ) {
                console.log(
                    "[handleOptions] 使用 whatsUpExtension.showConfigModal()"
                );
                window.whatsUpExtension.showConfigModal();
            } else if (
                window.ExtensionOptions &&
                typeof window.ExtensionOptions.showConfigModal === "function"
            ) {
                console.log(
                    "[handleOptions] 使用 ExtensionOptions.showConfigModal()"
                );
                window.ExtensionOptions.showConfigModal();
            } else if (
                window.ExtensionOptionsUI &&
                typeof window.ExtensionOptionsUI.show === "function"
            ) {
                // 兼容旧版
                console.log(
                    "[handleOptions] 使用旧版 ExtensionOptionsUI.show()"
                );
                window.ExtensionOptionsUI.show();
            } else {
                console.warn(
                    "[handleOptions] Extension Options UI module not available"
                );
                console.log("[handleOptions] 尝试手动初始化...");

                // 尝试手动初始化
                this.initializeExtensionOptions()
                    .then(() => {
                        if (
                            window.ExtensionOptions &&
                            typeof window.ExtensionOptions.showConfigModal ===
                                "function"
                        ) {
                            window.ExtensionOptions.showConfigModal();
                        } else {
                            this.showNotification(
                                "选项设置",
                                "Extension Options UI模块未加载，请刷新页面重试"
                            );
                        }
                    })
                    .catch((err) => {
                        console.error("[handleOptions] 初始化失败:", err);
                        this.showNotification(
                            "选项设置",
                            "Extension Options UI模块未加载，请刷新页面重试"
                        );
                    });
            }
        },

        // 初始化扩展选项模块的方法
        initializeExtensionOptions: async function () {
            if (
                window.ExtensionOptions &&
                window.ExtensionOptions.isInitialized
            ) {
                return Promise.resolve();
            }

            try {
                // 如果全局ExtensionOptions不存在，尝试重新加载
                if (
                    !window.ExtensionOptions ||
                    !window.ExtensionOptions.isInitialized
                ) {
                    await initializeExtensionOptionsModule();
                }

                return Promise.resolve();
            } catch (error) {
                console.error("Failed to initialize extension options:", error);
                return Promise.reject(error);
            }
        },

        handlePrivacy: function () {
            // 方法1: 直接调用SimplePrivacyManager
            if (
                window.SimplePrivacyManager &&
                typeof window.SimplePrivacyManager.showPrivacyModal ===
                    "function"
            ) {
                window.SimplePrivacyManager.showPrivacyModal();
                return;
            }

            // 方法2: 直接调用SimplePrivacyModal
            if (
                window.SimplePrivacyModal &&
                typeof window.SimplePrivacyModal.showPrivacyModal === "function"
            ) {
                window.SimplePrivacyModal.showPrivacyModal();
                return;
            }

            // 方法3: 调用全局方法
            if (typeof window.showPrivacySettings === "function") {
                window.showPrivacySettings();
                return;
            }

            // 方法4: 回退到内嵌实现
            this.showEmbeddedPrivacyModal();
        },

        // 内嵌隐私设置模态框 - 直接集成避免加载问题
        showEmbeddedPrivacyModal: function () {
            // 最后的尝试：等待一下再调用新模块
            setTimeout(() => {
                if (
                    window.SimplePrivacyModal &&
                    typeof window.SimplePrivacyModal.showPrivacyModal ===
                        "function"
                ) {
                    window.SimplePrivacyModal.showPrivacyModal();
                    return;
                }

                // 如果仍然失败，显示简化版本
                this.showLegacyPrivacyModal();
            }, 500);
        },

        // 显示传统版隐私设置（仅作为最后的回退）
        showLegacyPrivacyModal: function () {
            // 获取当前设置
            const currentSettings = {
                blurContactPhotos:
                    localStorage.getItem("blurcontactphotos") === "true",
                blurContactNames:
                    localStorage.getItem("blurcontactnames") === "true",
                blurMessages: localStorage.getItem("blurmessages") === "true",
                hideOnlineStatus:
                    localStorage.getItem("esconderonline") === "true",
                hideReadReceipts:
                    localStorage.getItem("habilitatickazul") === "true",
            };

            // 构建简化的模态框HTML
            const modalHTML = `
            <div class="card bg-primary mini-stat position-relative">
                <div class="card-body">
                    <div class="mini-stat-desc">
                        <div class="text-white" style="font-size: 0.80rem;">
                            <p>设置您的隐私选项</p>
                            <h6 class="text-uppercase verti-label text-white-50" style="font-size: 0.50rem;"><strong>Traneasy</strong></h6>
                        </div>
                        <div class="mini-stat-icon">
                            <i class="mdi mdi-fingerprint-off display-2"></i>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="card mt-3">
                <div class="card-body">
                    <h4 class="header-title">隐私遮盖</h4>
                    
                    <div class="custom-control custom-switch mb-2">
                        <input type="checkbox" class="custom-control-input" id="blur-contact-photos" ${currentSettings.blurContactPhotos ? "checked" : ""}>
                        <label class="custom-control-label" for="blur-contact-photos">模糊联系人头像</label>
                    </div>
                    
                    <div class="custom-control custom-switch mb-2">
                        <input type="checkbox" class="custom-control-input" id="blur-contact-names" ${currentSettings.blurContactNames ? "checked" : ""}>
                        <label class="custom-control-label" for="blur-contact-names">模糊联系人姓名</label>
                    </div>
                    
                    <div class="custom-control custom-switch mb-3">
                        <input type="checkbox" class="custom-control-input" id="blur-messages" ${currentSettings.blurMessages ? "checked" : ""}>
                        <label class="custom-control-label" for="blur-messages">模糊消息内容</label>
                    </div>
                </div>
            </div>
            
            <div class="card mt-3">
                <div class="card-body">
                    <h4 class="header-title">隐身模式</h4>
                    
                    <div class="custom-control custom-switch mb-2">
                        <input type="checkbox" class="custom-control-input" id="hide-online" ${currentSettings.hideOnlineStatus ? "checked" : ""}>
                        <label class="custom-control-label" for="hide-online">隐藏在线状态</label>
                    </div>
                    
                    <div class="custom-control custom-switch mb-2">
                        <input type="checkbox" class="custom-control-input" id="hide-read-receipts" ${currentSettings.hideReadReceipts ? "checked" : ""}>
                        <label class="custom-control-label" for="hide-read-receipts">禁用已读回执</label>
                    </div>
                </div>
            </div>
        `;

            // 显示模态框
            if (typeof alertify !== "undefined") {
                this.showEmbeddedWithAlertify(modalHTML);
            } else {
                this.showEmbeddedWithNative(modalHTML);
            }
        },

        // 使用Alertify显示内嵌模态框
        showEmbeddedWithAlertify: function (modalHTML) {
            const self = this;

            alertify
                .confirm(
                    modalHTML,
                    function (e, v) {
                        self.saveEmbeddedPrivacySettings();
                    },
                    function () {
                        self.restoreEmbeddedPrivacySettings();
                    }
                )
                .set(
                    "title",
                    '<i class="mdi mdi-fingerprint-off mr-1"></i> 隐私设置'
                )
                .set("resizable", true)
                .set("transition", "fade")
                .resizeTo("500", "400")
                .set("maximizable", false)
                .set("modal", false)
                .pin()
                .set({
                    labels: {
                        ok: "保存",
                        cancel: "取消",
                    },
                });

            // 设置实时预览
            setTimeout(() => {
                self.setupEmbeddedPrivacyPreview();
            }, 200);
        },

        // 使用原生模态框显示
        showEmbeddedWithNative: function (modalHTML) {
            const modal = document.createElement("div");
            modal.id = "embedded-privacy-modal";
            modal.innerHTML = `
            <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.7); display: flex; align-items: center; justify-content: center; z-index: 999999;">
                <div style="background: white; border-radius: 12px; padding: 30px; max-width: 500px; width: 90%; max-height: 80vh; overflow-y: auto;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                        <h2 style="margin: 0; color: #333;">🔒 隐私设置</h2>
                        <button id="embedded-privacy-close" style="background: none; border: none; font-size: 24px; cursor: pointer;">&times;</button>
                    </div>
                    ${modalHTML}
                    <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 20px;">
                        <button id="embedded-privacy-cancel" style="padding: 10px 20px; border: 1px solid #ddd; background: white; border-radius: 6px; cursor: pointer;">取消</button>
                        <button id="embedded-privacy-save" style="padding: 10px 20px; border: none; background: #00a884; color: white; border-radius: 6px; cursor: pointer;">保存</button>
                    </div>
                </div>
            </div>
        `;

            // 安全地添加到body
            const target = document.body || document.documentElement;
            if (target) {
                target.appendChild(modal);
            } else {
                console.error(
                    "❌ Cannot append modal - no valid target element"
                );
                return;
            }

            const self = this;
            document.getElementById("embedded-privacy-close").onclick = () => {
                self.restoreEmbeddedPrivacySettings();
                modal.remove();
            };
            document.getElementById("embedded-privacy-cancel").onclick = () => {
                self.restoreEmbeddedPrivacySettings();
                modal.remove();
            };
            document.getElementById("embedded-privacy-save").onclick = () => {
                self.saveEmbeddedPrivacySettings();
                modal.remove();
            };

            this.setupEmbeddedPrivacyPreview();
        },

        // 设置内嵌隐私预览
        setupEmbeddedPrivacyPreview: function () {
            const self = this;

            // 联系人头像模糊
            const photoCheckbox = document.getElementById(
                "blur-contact-photos"
            );
            if (photoCheckbox) {
                photoCheckbox.addEventListener("change", function (e) {
                    self.toggleBlurEffect(
                        "blurcontactphotos",
                        "._2YnE3, ._2pr2H, ._ak8h { filter: blur(4px) !important; } ._ak8h:hover, ._2YnE3:hover { filter: blur(0) !important; }",
                        e.target.checked
                    );
                });
            }

            // 联系人姓名模糊
            const nameCheckbox = document.getElementById("blur-contact-names");
            if (nameCheckbox) {
                nameCheckbox.addEventListener("change", function (e) {
                    self.toggleBlurEffect(
                        "blurcontactnames",
                        "._ak8q, ._aou8, ._amig { filter: blur(4px) !important; } ._ak8q:hover, ._aou8:hover, ._amig:hover { filter: blur(0) !important; }",
                        e.target.checked
                    );
                });
            }

            // 消息模糊
            const messageCheckbox = document.getElementById("blur-messages");
            if (messageCheckbox) {
                messageCheckbox.addEventListener("change", function (e) {
                    self.toggleBlurEffect(
                        "blurmessages",
                        ".message-out, .message-in { filter: blur(4px) !important; } .message-out:hover, .message-in:hover { filter: blur(0) !important; }",
                        e.target.checked
                    );
                });
            }
        },

        // 切换模糊效果 - 安全版本
        toggleBlurEffect: function (styleId, css, enable) {
            try {
                const existingStyle = document.getElementById(styleId);

                if (enable) {
                    if (!existingStyle) {
                        const style = document.createElement("style");
                        style.id = styleId;
                        style.textContent = css;

                        // 安全地添加到head
                        const target =
                            document.head || document.documentElement;
                        if (target) {
                            target.appendChild(style);
                        } else {
                            console.error(
                                `❌ 无法添加样式 ${styleId} - DOM未准备好`
                            );
                        }
                    }
                } else {
                    if (existingStyle) {
                        existingStyle.remove();
                    }
                }

                // 强制重新渲染（安全版本）
                if (document.body) {
                    document.body.offsetHeight;
                }
            } catch (error) {
                console.error(`❌ 切换模糊效果失败 ${styleId}:`, error);
            }
        },

        // 保存内嵌隐私设置
        saveEmbeddedPrivacySettings: function () {
            try {
                const settings = {
                    blurContactPhotos:
                        document.getElementById("blur-contact-photos")
                            ?.checked || false,
                    blurContactNames:
                        document.getElementById("blur-contact-names")
                            ?.checked || false,
                    blurMessages:
                        document.getElementById("blur-messages")?.checked ||
                        false,
                    hideOnlineStatus:
                        document.getElementById("hide-online")?.checked ||
                        false,
                    hideReadReceipts:
                        document.getElementById("hide-read-receipts")
                            ?.checked || false,
                };

                // 保存到localStorage
                localStorage.setItem(
                    "blurcontactphotos",
                    settings.blurContactPhotos
                );
                localStorage.setItem(
                    "blurcontactnames",
                    settings.blurContactNames
                );
                localStorage.setItem("blurmessages", settings.blurMessages);
                localStorage.setItem(
                    "esconderonline",
                    settings.hideOnlineStatus
                );
                localStorage.setItem(
                    "habilitatickazul",
                    settings.hideReadReceipts
                );

                // 应用模糊效果
                this.toggleBlurEffect(
                    "blurcontactphotos",
                    "._2YnE3, ._2pr2H, ._ak8h { filter: blur(4px) !important; } ._ak8h:hover, ._2YnE3:hover { filter: blur(0) !important; }",
                    settings.blurContactPhotos
                );
                this.toggleBlurEffect(
                    "blurcontactnames",
                    "._ak8q, ._aou8, ._amig { filter: blur(4px) !important; } ._ak8q:hover, ._aou8:hover, ._amig:hover { filter: blur(0) !important; }",
                    settings.blurContactNames
                );
                this.toggleBlurEffect(
                    "blurmessages",
                    ".message-out, .message-in { filter: blur(4px) !important; } .message-out:hover, .message-in:hover { filter: blur(0) !important; }",
                    settings.blurMessages
                );

                // 显示成功消息
                if (typeof toastr !== "undefined") {
                    toastr.success("隐私设置保存成功！");
                } else {
                    alert("隐私设置保存成功！");
                }
            } catch (error) {
                console.error("❌ 保存失败:", error);
                if (typeof toastr !== "undefined") {
                    toastr.error("保存失败");
                } else {
                    alert("保存失败");
                }
            }
        },

        // 恢复内嵌隐私设置
        restoreEmbeddedPrivacySettings: function () {
            // 恢复到保存的状态
            const saved = {
                blurContactPhotos:
                    localStorage.getItem("blurcontactphotos") === "true",
                blurContactNames:
                    localStorage.getItem("blurcontactnames") === "true",
                blurMessages: localStorage.getItem("blurmessages") === "true",
            };

            this.toggleBlurEffect(
                "blurcontactphotos",
                "._2YnE3, ._2pr2H, ._ak8h { filter: blur(4px) !important; } ._ak8h:hover, ._2YnE3:hover { filter: blur(0) !important; }",
                saved.blurContactPhotos
            );
            this.toggleBlurEffect(
                "blurcontactnames",
                "._ak8q, ._aou8, ._amig { filter: blur(4px) !important; } ._ak8q:hover, ._aou8:hover, ._amig:hover { filter: blur(0) !important; }",
                saved.blurContactNames
            );
            this.toggleBlurEffect(
                "blurmessages",
                ".message-out, .message-in { filter: blur(4px) !important; } .message-out:hover, .message-in:hover { filter: blur(0) !important; }",
                saved.blurMessages
            );
        },

        // 初始化Privacy Manager
        initializePrivacyManager: async function () {
            try {
                // 如果已经存在，直接返回
                if (window.WhatsUpPrivacy) {
                    return;
                }

                // 加载Privacy Manager脚本
                const script = document.createElement("script");
                script.src = chrome.runtime.getURL("js/privacy-manager.js");
                script.type = "text/javascript";

                await new Promise((resolve, reject) => {
                    script.onload = resolve;
                    script.onerror = reject;
                    (document.head || document.documentElement).appendChild(
                        script
                    );
                });

                // 等待Privacy Manager初始化完成
                let retries = 0;
                while (!window.WhatsUpPrivacy && retries < 10) {
                    await new Promise((resolve) => setTimeout(resolve, 100));
                    retries++;
                }

                if (!window.WhatsUpPrivacy) {
                    throw new Error(
                        "Privacy Manager not available after loading"
                    );
                }
            } catch (error) {
                console.error(
                    "❌ Failed to initialize Privacy Manager:",
                    error
                );
                throw error;
            }
        },

        handlePostStatus: function () {
            // 直接调用（已在manifest中预加载并自动初始化）
            if (
                window.PostStatus &&
                typeof window.PostStatus.show === "function"
            ) {
                window.PostStatus.show();
            } else {
                console.error("[Menu] PostStatus 未就绪");
                toastr.error("发布状态功能未就绪，请刷新页面");
            }
        },

        handleDarkTheme: function (isDarkTheme) {
            // 调用 Dark theme 切换功能 - 复刻 WhatsAppNew 的 pf() 函数
            console.log("[Menu] 🎨 切换主题...");

            // 检查当前主题状态（通过 temaEscuro 样式元素判断，与 WhatsAppNew 一致）
            const isDarkThemeActive = document.getElementById("temaEscuro");
            const modoEscuroBtn = document.getElementById("modo-escuro");

            // 获取 footer 元素
            const footerEl =
                document.querySelector(
                    'footer[data-testid="conversation-compose-box-input"]'
                ) ||
                document.querySelector('footer[tabindex="-1"]') ||
                document.querySelector("#main footer") ||
                document.querySelector("footer.copyable-area");

            if (isDarkThemeActive || !isDarkTheme) {
                // 当前是深色主题，切换到浅色
                console.log("[Menu] 当前是深色主题，切换到浅色");

                // 1. 移除深色主题 CSS (Dd.reset())
                if (window.od && window.od.reset) {
                    window.od.reset();
                }

                // 2. 更新按钮文本
                if (modoEscuroBtn) {
                    const darkText = window.i18n
                        ? window.i18n.t("menu.darkTheme")
                        : "Dark theme";
                    modoEscuroBtn.innerHTML = `<i class="mdi mdi-weather-night mr-1 pr-2"></i>${darkText}`;
                }

                // 3. 保存状态
                localStorage.setItem("blacktheme", "false");

                // 4. 调用 WPP Bridge 设置主题（传递 false = light）
                if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                    window.WPPBridgeClient.setTheme(false)
                        .then((result) => {
                            console.log("[Menu] ✅ 主题切换结果:", result);
                        })
                        .catch((e) => {
                            console.log("[Menu] 主题切换失败:", e);
                        });
                }

                // 5. 更新界面样式
                $(".btn.btn-outline.border")
                    .removeClass("border-light")
                    .addClass("border-dark");
                $("i.mdi.mdi-wrench").css("color", "rgb(84 101 111)");
                $(".btn.btn-outline.border").css(
                    "border-color",
                    "rgb(145 145 145)"
                );

                // 6. 移除所有 dark 类（浅色主题）
                document.body.classList.remove("dark", "blacktheme");
                document
                    .querySelectorAll(".dark")
                    .forEach((el) => el.classList.remove("dark"));
                document
                    .querySelectorAll(".msg-broadcast-modal-overlay")
                    .forEach((el) => el.classList.remove("dark"));
                console.log("[Menu] 🎨 已移除 dark 类");

                // 7. 设置 footer 为浅色背景
                if (
                    footerEl &&
                    footerEl.querySelector(".msgsalvasrapidasdiv")
                ) {
                    footerEl.style.setProperty(
                        "background",
                        "#f0f2f5",
                        "important"
                    );
                    console.log("[Menu] 🎨 已设置 footer 浅色背景");
                }

                // 8. 设置快捷消息面板所有元素为浅色主题
                document
                    .querySelectorAll(".msgsalvasrapidasdiv")
                    .forEach((el) => {
                        el.style.setProperty(
                            "background",
                            "#f0f2f5",
                            "important"
                        );
                    });
                document
                    .querySelectorAll(
                        '.quick-msg-header, .card-header[id^="headingTwo_"]'
                    )
                    .forEach((el) => {
                        el.style.setProperty(
                            "background",
                            "#f0f2f5",
                            "important"
                        );
                        el.style.setProperty(
                            "border-bottom-color",
                            "#e9edef",
                            "important"
                        );
                    });
                document
                    .querySelectorAll(
                        '.quick-msg-toggle, a[id^="toggleCollapse_"]'
                    )
                    .forEach((el) => {
                        el.style.setProperty("color", "#54656f", "important");
                    });
                document
                    .querySelectorAll(".quick-msg-content, .msgsalvasrapidas")
                    .forEach((el) => {
                        el.style.setProperty("background", "#fff", "important");
                        el.style.setProperty(
                            "border-bottom-color",
                            "#e9edef",
                            "important"
                        );
                    });
                document
                    .querySelectorAll(
                        '.quick-msg-search, input[id^="filtro-msgs-salvas_"]'
                    )
                    .forEach((el) => {
                        el.style.setProperty("background", "#fff", "important");
                        el.style.setProperty(
                            "border-color",
                            "#d1d7db",
                            "important"
                        );
                        el.style.setProperty("color", "#3b4a54", "important");
                    });
                document
                    .querySelectorAll(".quick-msg-btn, .adicionamsgrapida")
                    .forEach((el) => {
                        el.style.setProperty(
                            "background",
                            "#e7f8ee",
                            "important"
                        );
                        el.style.setProperty("color", "#027eb5", "important");
                        el.style.setProperty(
                            "border-color",
                            "#d1f4e0",
                            "important"
                        );
                    });
                document
                    .querySelectorAll(".quick-msg-delete, .deletamsgrapida")
                    .forEach((el) => {
                        el.style.setProperty("color", "#8696a0", "important");
                    });
                console.log("[Menu] 🎨 已设置快捷消息面板浅色主题");

                // 9. 更新快捷消息面板主题（备用）
                if (typeof window.updateQuickMessagePanelTheme === "function") {
                    window.updateQuickMessagePanelTheme(false);
                }
            } else {
                // 当前是浅色主题，切换到深色
                console.log("[Menu] 当前是浅色主题，切换到深色");

                // 1. 应用深色主题 CSS (Dd.set())
                if (window.od && window.od.set) {
                    window.od.set();
                }

                // 2. 调用 WPP Bridge 设置主题（传递 true = dark）
                if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                    window.WPPBridgeClient.setTheme(true)
                        .then((result) => {
                            console.log("[Menu] ✅ 主题切换结果:", result);
                        })
                        .catch((e) => {
                            console.log("[Menu] 主题切换失败:", e);
                        });
                }

                // 3. 更新按钮文本
                if (modoEscuroBtn) {
                    const lightText = window.i18n
                        ? window.i18n.t("menu.lightTheme")
                        : "Light theme";
                    modoEscuroBtn.innerHTML = `<i class="mdi mdi-brightness-7 mr-1 pr-2"></i>${lightText}`;
                }

                // 4. 保存状态
                localStorage.setItem("blacktheme", "true");

                // 5. 更新界面样式
                $(".btn.btn-outline.border")
                    .removeClass("border-dark")
                    .addClass("border-light");
                $("i.mdi.mdi-wrench").css("color", "#bebebe");
                $(".btn.btn-outline.border").css("border-color", "#bebebe");

                // 6. 添加 dark 类（深色主题）
                document.body.classList.add("dark", "blacktheme");
                document
                    .querySelectorAll(".msg-broadcast-modal-overlay")
                    .forEach((el) => el.classList.add("dark"));
                console.log("[Menu] 🎨 已添加 dark 类");

                // 7. 设置 footer 为深色背景
                if (
                    footerEl &&
                    footerEl.querySelector(".msgsalvasrapidasdiv")
                ) {
                    footerEl.style.setProperty(
                        "background",
                        "#2a2f39",
                        "important"
                    );
                    console.log("[Menu] 🎨 已设置 footer 深色背景");
                }

                // 8. 设置快捷消息面板所有元素为深色主题
                document
                    .querySelectorAll(".msgsalvasrapidasdiv")
                    .forEach((el) => {
                        el.style.setProperty(
                            "background",
                            "#2a2f39",
                            "important"
                        );
                    });
                document
                    .querySelectorAll(
                        '.quick-msg-header, .card-header[id^="headingTwo_"]'
                    )
                    .forEach((el) => {
                        el.style.setProperty(
                            "background",
                            "#2a2f39",
                            "important"
                        );
                        el.style.setProperty(
                            "border-bottom-color",
                            "#3d4452",
                            "important"
                        );
                    });
                document
                    .querySelectorAll(
                        '.quick-msg-toggle, a[id^="toggleCollapse_"]'
                    )
                    .forEach((el) => {
                        el.style.setProperty("color", "#e9edef", "important");
                    });
                document
                    .querySelectorAll(".quick-msg-content, .msgsalvasrapidas")
                    .forEach((el) => {
                        el.style.setProperty(
                            "background",
                            "#1f232a",
                            "important"
                        );
                        el.style.setProperty(
                            "border-bottom-color",
                            "#3d4452",
                            "important"
                        );
                    });
                document
                    .querySelectorAll(
                        '.quick-msg-search, input[id^="filtro-msgs-salvas_"]'
                    )
                    .forEach((el) => {
                        el.style.setProperty(
                            "background",
                            "#2a2f39",
                            "important"
                        );
                        el.style.setProperty(
                            "border-color",
                            "#3d4452",
                            "important"
                        );
                        el.style.setProperty("color", "#e9edef", "important");
                    });
                document
                    .querySelectorAll(".quick-msg-btn, .adicionamsgrapida")
                    .forEach((el) => {
                        el.style.setProperty(
                            "background",
                            "#2f3756",
                            "important"
                        );
                        el.style.setProperty("color", "#7289da", "important");
                        el.style.setProperty(
                            "border-color",
                            "#475483",
                            "important"
                        );
                    });
                document
                    .querySelectorAll(".quick-msg-delete, .deletamsgrapida")
                    .forEach((el) => {
                        el.style.setProperty("color", "#6b6b6b", "important");
                    });
                console.log("[Menu] 🎨 已设置快捷消息面板深色主题");

                // 9. 更新快捷消息面板主题（备用）
                if (typeof window.updateQuickMessagePanelTheme === "function") {
                    window.updateQuickMessagePanelTheme(true);
                }
            }
        },

        async handleAutoMessage() {
            console.log("[Menu] 启动消息群发功能 - 使用新UI");

            // 卡密验证
            if (window.LicenseManager) {
                const access =
                    await window.LicenseManager.checkFeatureAccess(
                        "auto-message"
                    );
                if (!access.allowed) {
                    if (access.isExpired) {
                        const status =
                            await window.LicenseManager.checkLicenseExpiry();
                        const activated =
                            await window.LicenseManager.showExpiryDialog(
                                status
                            );
                        if (!activated) return;
                    } else if (access.needsActivation) {
                        const activated =
                            await window.LicenseManager.showActivationDialog();
                        if (!activated) return;
                    } else {
                        toastr.error(access.message);
                        return;
                    }
                }
            }

            // 🔧 修复：使用改进后的 MessageBroadcastUI 模块
            console.log("[Menu] 使用 MessageBroadcastUI 模块");

            // 检查 MessageBroadcastUI 是否可用
            if (
                typeof window.MessageBroadcastUI !== "undefined" &&
                typeof window.MessageBroadcastUI.show === "function"
            ) {
                console.log("[Menu] ✅ 使用 MessageBroadcastUI.show()");
                window.MessageBroadcastUI.show();
            } else {
                console.warn(
                    "[Menu] ⚠️ MessageBroadcastUI 不可用，使用备用弹窗"
                );
                this.createDirectPopup();
            }
        },

        // 直接创建现代化弹窗
        createDirectPopup: function () {
            console.log("🚀 [DirectPopup] 直接创建现代化弹窗");

            // 检查是否已存在弹窗
            if (document.getElementById("directPopupOverlay")) {
                console.log("⚠️ [DirectPopup] 弹窗已存在");
                return;
            }

            // 创建弹窗HTML
            const popupHTML = `
            <div id="directPopupOverlay" style="
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.6);
                backdrop-filter: blur(4px);
                z-index: 99999;
                display: flex;
                justify-content: center;
                align-items: center;
                animation: fadeIn 0.3s ease;
            ">
                <div id="directPopupContainer" style="
                    background: white;
                    border-radius: 16px;
                    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
                    width: 90%;
                    max-width: 700px;
                    max-height: 85vh;
                    overflow: hidden;
                    animation: slideUp 0.3s ease;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                ">
                    <!-- 头部 -->
                    <div style="
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 24px;
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                    ">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <i class="mdi mdi-send-circle" style="font-size: 24px;"></i>
                            <h2 style="margin: 0; font-size: 20px; font-weight: 600;">消息群发</h2>
                        </div>
                        <button onclick="WhatsUpMenu.closeDirectPopup()" style="
                            background: rgba(255, 255, 255, 0.2);
                            border: none;
                            color: white;
                            width: 36px;
                            height: 36px;
                            border-radius: 50%;
                            cursor: pointer;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            font-size: 18px;
                            transition: background 0.2s ease;
                        " onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.2)'">
                            ✕
                        </button>
                    </div>
                    
                    <!-- 内容区域 -->
                    <div style="padding: 0; max-height: 60vh; overflow-y: auto;">
                        
                        <!-- 定时发送 -->
                        <div style="padding: 24px; border-bottom: 1px solid #e9ecef;">
                            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px;">
                                <i class="mdi mdi-clock-outline" style="color: #667eea; font-size: 18px;"></i>
                                <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #2c3e50;">定时发送</h3>
                            </div>
                            <label style="display: flex; align-items: center; gap: 12px; cursor: pointer; margin-bottom: 16px;">
                                <input type="checkbox" id="directEnableSchedule" style="width: 18px; height: 18px; accent-color: #667eea;" onchange="WhatsUpMenu.toggleSchedule(this)">
                                <span style="font-size: 14px; color: #495057;">启用定时发送</span>
                            </label>
                            <div id="directScheduleSettings" style="display: none; grid-template-columns: 1fr 1fr; gap: 12px;">
                                <div>
                                    <label style="display: block; font-size: 13px; color: #6c757d; margin-bottom: 4px;">日期</label>
                                    <input type="date" id="directScheduleDate" style="
                                        width: 100%;
                                        padding: 10px;
                                        border: 1px solid #ced4da;
                                        border-radius: 6px;
                                        font-size: 14px;
                                    ">
                                </div>
                                <div>
                                    <label style="display: block; font-size: 13px; color: #6c757d; margin-bottom: 4px;">时间</label>
                                    <input type="time" id="directScheduleTime" style="
                                        width: 100%;
                                        padding: 10px;
                                        border: 1px solid #ced4da;
                                        border-radius: 6px;
                                        font-size: 14px;
                                    ">
                                </div>
                            </div>
                        </div>
                        
                        <!-- 消息内容 -->
                        <div style="padding: 24px; border-bottom: 1px solid #e9ecef;">
                            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px;">
                                <i class="mdi mdi-message-text-outline" style="color: #667eea; font-size: 18px;"></i>
                                <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #2c3e50;">消息内容</h3>
                            </div>
                            <div style="margin-bottom: 16px;">
                                <label style="display: block; font-size: 13px; color: #6c757d; margin-bottom: 6px;">消息文本</label>
                                <textarea id="directMessageText" placeholder="输入要发送的消息内容..." style="
                                    width: 100%;
                                    height: 100px;
                                    padding: 12px;
                                    border: 1px solid #ced4da;
                                    border-radius: 8px;
                                    font-size: 14px;
                                    font-family: inherit;
                                    resize: vertical;
                                    transition: border-color 0.2s ease;
                                " onfocus="this.style.borderColor='#667eea'" onblur="this.style.borderColor='#ced4da'"></textarea>
                                <div style="margin-top: 8px; display: flex; gap: 8px; flex-wrap: wrap;">
                                    <span onclick="WhatsUpMenu.insertVariable('%nc')" style="
                                        display: inline-flex;
                                        align-items: center;
                                        gap: 4px;
                                        padding: 6px 12px;
                                        background: #667eea;
                                        color: white;
                                        border-radius: 20px;
                                        font-size: 12px;
                                        cursor: pointer;
                                        transition: all 0.2s ease;
                                    " onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 12px rgba(102,126,234,0.3)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                                        <i class="mdi mdi-account"></i>联系人姓名
                                    </span>
                                    <span onclick="WhatsUpMenu.insertVariable('%nr')" style="
                                        display: inline-flex;
                                        align-items: center;
                                        gap: 4px;
                                        padding: 6px 12px;
                                        background: #667eea;
                                        color: white;
                                        border-radius: 20px;
                                        font-size: 12px;
                                        cursor: pointer;
                                        transition: all 0.2s ease;
                                    " onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 12px rgba(102,126,234,0.3)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                                        <i class="mdi mdi-account-details"></i>真实姓名
                                    </span>
                                    <span onclick="WhatsUpMenu.insertVariable('%sa')" style="
                                        display: inline-flex;
                                        align-items: center;
                                        gap: 4px;
                                        padding: 6px 12px;
                                        background: #667eea;
                                        color: white;
                                        border-radius: 20px;
                                        font-size: 12px;
                                        cursor: pointer;
                                        transition: all 0.2s ease;
                                    " onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 12px rgba(102,126,234,0.3)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                                        <i class="mdi mdi-hand-wave"></i>问候语
                                    </span>
                                </div>
                            </div>
                            <div>
                                <label style="display: block; font-size: 13px; color: #6c757d; margin-bottom: 6px;">添加媒体文件</label>
                                <div onclick="document.getElementById('directMediaFile').click()" style="
                                    border: 2px dashed #ced4da;
                                    border-radius: 8px;
                                    padding: 24px;
                                    text-align: center;
                                    cursor: pointer;
                                    background: #f8f9fa;
                                    transition: all 0.2s ease;
                                " onmouseover="this.style.borderColor='#667eea'; this.style.background='#f0f2ff'" onmouseout="this.style.borderColor='#ced4da'; this.style.background='#f8f9fa'">
                                    <i class="mdi mdi-cloud-upload" style="font-size: 32px; color: #667eea; margin-bottom: 8px; display: block;"></i>
                                    <p style="margin: 0; font-weight: 500; color: #495057;">拖放文件到这里或点击选择</p>
                                    <small style="color: #6c757d;">支持图片、视频、音频、文档</small>
                                </div>
                                <input type="file" id="directMediaFile" style="display: none;" accept="image/*,video/*,audio/*,.pdf,.doc,.docx">
                            </div>
                        </div>
                        
                        <!-- 接收者选择 -->
                        <div style="padding: 24px;">
                            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px;">
                                <i class="mdi mdi-account-multiple-outline" style="color: #667eea; font-size: 18px;"></i>
                                <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #2c3e50;">选择接收者</h3>
                            </div>
                            <div style="display: flex; gap: 20px; margin-bottom: 16px; flex-wrap: wrap;">
                                <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                                    <input type="radio" name="directRecipientType" value="contacts" checked style="accent-color: #667eea;">
                                    <span style="font-size: 14px; color: #495057;">联系人</span>
                                </label>
                                <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                                    <input type="radio" name="directRecipientType" value="groups" style="accent-color: #667eea;">
                                    <span style="font-size: 14px; color: #495057;">群组</span>
                                </label>
                                <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                                    <input type="radio" name="directRecipientType" value="excel" style="accent-color: #667eea;">
                                    <span style="font-size: 14px; color: #495057;">Excel文件</span>
                                </label>
                            </div>
                            <select id="directRecipientsList" multiple style="
                                width: 100%;
                                height: 120px;
                                padding: 10px;
                                border: 1px solid #ced4da;
                                border-radius: 6px;
                                font-size: 14px;
                            ">
                                <option>正在加载联系人...</option>
                            </select>
                        </div>
                    </div>
                    
                    <!-- 底部按钮 -->
                    <div style="
                        padding: 20px 24px;
                        background: #f8f9fa;
                        border-top: 1px solid #e9ecef;
                        display: flex;
                        justify-content: flex-end;
                        gap: 12px;
                    ">
                        <button onclick="WhatsUpMenu.closeDirectPopup()" style="
                            padding: 10px 20px;
                            border: 1px solid #6c757d;
                            background: white;
                            color: #6c757d;
                            border-radius: 6px;
                            cursor: pointer;
                            font-size: 14px;
                            font-weight: 500;
                            transition: all 0.2s ease;
                        " onmouseover="this.style.background='#6c757d'; this.style.color='white'" onmouseout="this.style.background='white'; this.style.color='#6c757d'">
                            取消
                        </button>
                        <button onclick="WhatsUpMenu.startDirectSending()" style="
                            padding: 10px 20px;
                            border: none;
                            background: #667eea;
                            color: white;
                            border-radius: 6px;
                            cursor: pointer;
                            font-size: 14px;
                            font-weight: 500;
                            transition: all 0.2s ease;
                        " onmouseover="this.style.background='#5a6fd8'; this.style.transform='translateY(-1px)'" onmouseout="this.style.background='#667eea'; this.style.transform='translateY(0)'">
                            <i class="mdi mdi-send"></i> 开始发送
                        </button>
                    </div>
                </div>
            </div>
            
            <style>
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                
                @keyframes slideUp {
                    from { 
                        opacity: 0;
                        transform: translateY(30px) scale(0.95);
                    }
                    to { 
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }
                
                @keyframes fadeOut {
                    from { opacity: 1; }
                    to { opacity: 0; }
                }
                
                #directScheduleSettings {
                    display: grid !important;
                }
                
                @media (max-width: 768px) {
                    #directPopupContainer {
                        width: 95% !important;
                        margin: 10px !important;
                    }
                    
                    #directScheduleSettings {
                        grid-template-columns: 1fr !important;
                    }
                }
            </style>
        `;

            // 添加到页面
            document.body.insertAdjacentHTML("beforeend", popupHTML);

            // 绑定ESC键关闭
            document.addEventListener("keydown", function (e) {
                if (
                    e.key === "Escape" &&
                    document.getElementById("directPopupOverlay")
                ) {
                    WhatsUpMenu.closeDirectPopup();
                }
            });

            // 点击遮罩关闭
            const overlay = document.getElementById("directPopupOverlay");
            if (overlay) {
                overlay.addEventListener("click", function (e) {
                    if (e.target === overlay) {
                        WhatsUpMenu.closeDirectPopup();
                    }
                });
            }

            console.log("✅ [DirectPopup] 弹窗创建成功");

            // 初始化联系人和群组数据
            setTimeout(() => {
                this.initializeDirectPopupData();
            }, 500); // 延迟初始化，确保所有模块加载完成
        },

        // 初始化弹窗数据
        initializeDirectPopupData: function () {
            console.log("📊 [DirectPopup] 初始化数据");

            // 绑定接收者类型切换事件
            const recipientRadios = document.querySelectorAll(
                'input[name="directRecipientType"]'
            );
            recipientRadios.forEach((radio) => {
                radio.addEventListener("change", () => {
                    this.loadDirectPopupRecipients(radio.value);
                });
            });

            // 默认加载联系人
            this.loadDirectPopupRecipients("contacts");
        },

        // 加载接收者数据
        loadDirectPopupRecipients: function (type) {
            console.log("📋 [DirectPopup] 加载接收者:", type);

            const recipientsList = document.getElementById(
                "directRecipientsList"
            );
            if (!recipientsList) return;

            // 显示加载状态
            recipientsList.innerHTML = "<option>正在加载...</option>";

            if (type === "contacts") {
                this.loadDirectPopupContacts();
            } else if (type === "groups") {
                this.loadDirectPopupGroups();
            } else if (type === "excel") {
                recipientsList.innerHTML = "<option>请上传Excel文件</option>";
            }
        },

        // 安全属性获取函数（复制自原UI）
        safeGetProperty: function (obj, prop, defaultValue = "") {
            try {
                if (!obj || typeof obj !== "object") return defaultValue;

                // 优先尝试直接访问
                if (prop in obj) {
                    try {
                        const value = obj[prop];
                        return value !== null && value !== undefined
                            ? value
                            : defaultValue;
                    } catch (getterError) {
                        // 如果getter出错，回退到hasOwnProperty检查
                        if (obj.hasOwnProperty && obj.hasOwnProperty(prop)) {
                            try {
                                return obj[prop] || defaultValue;
                            } catch (e) {
                                return defaultValue;
                            }
                        }
                        return defaultValue;
                    }
                }

                return defaultValue;
            } catch (error) {
                return defaultValue;
            }
        },

        // 获取唯一联系人（完全复制原UI逻辑）
        getUniqueContacts: function () {
            // 🛡️ 上下文隔离：检测是否已经在执行中
            if (window._messageBroadcastGetContactsInProgress) {
                console.warn(
                    "[DirectPopup] getUniqueContacts 已在执行中，跳过重复调用"
                );
                return this.contactsCache ? this.contactsCache.data : [];
            }

            // 如果有缓存且在5秒内，直接返回缓存
            if (
                this.contactsCache &&
                Date.now() - this.contactsCache.timestamp < 5000
            ) {
                return this.contactsCache.data;
            }

            // 设置执行标志
            window._messageBroadcastGetContactsInProgress = true;

            try {
                const nameMap = new Map(); // 按名称去重（主要）

                // 🔥 优先使用WA-JS方法
                console.log("[DirectPopup] 🔍 检测API可用性:");
                console.log("[DirectPopup]   - window.WPP 存在:", !!window.WPP);
                console.log(
                    "[DirectPopup]   - window.WPP.contact 存在:",
                    !!(window.WPP && window.WPP.contact)
                );
                console.log(
                    "[DirectPopup]   - window.Store 存在:",
                    !!window.Store
                );
                console.log(
                    "[DirectPopup]   - window.Store.Chat 存在:",
                    !!(window.Store && window.Store.Chat)
                );
                console.log(
                    "[DirectPopup]   - window.WUPE 存在:",
                    !!window.WUPE
                );

                if (window.WPP && window.WPP.contact) {
                    try {
                        console.log("[DirectPopup] 🔍 使用WA-JS获取联系人");
                        console.log(
                            "[DirectPopup]   - window.WPP.contact.list 类型:",
                            typeof window.WPP.contact.list
                        );
                        console.log(
                            "[DirectPopup]   - window.WPP.contact.getAll 类型:",
                            typeof window.WPP.contact.getAll
                        );

                        // 使用WA-JS的安全方法获取联系人
                        let contacts = [];
                        if (typeof window.WPP.contact.list === "function") {
                            contacts = window.WPP.contact.list();
                            console.log(
                                "[DirectPopup] 🔍 通过 WPP.contact.list() 获取到",
                                contacts.length,
                                "个联系人"
                            );
                        } else if (
                            typeof window.WPP.contact.getAll === "function"
                        ) {
                            contacts = window.WPP.contact.getAll();
                            console.log(
                                "[DirectPopup] 🔍 通过 WPP.contact.getAll() 获取到",
                                contacts.length,
                                "个联系人"
                            );
                        } else {
                            console.log(
                                "[DirectPopup] ⚠️ WA-JS contact 方法不可用"
                            );
                        }

                        let processedCount = 0;
                        let lidConvertedCount = 0;

                        contacts.forEach((c, idx) => {
                            try {
                                if (!c || !c.id) return;

                                // 安全获取ID
                                let chatId = this.safeGetProperty(c, "id", "");
                                if (typeof chatId === "object") {
                                    chatId =
                                        this.safeGetProperty(
                                            chatId,
                                            "_serialized",
                                            ""
                                        ) ||
                                        this.safeGetProperty(
                                            chatId,
                                            "user",
                                            ""
                                        ) ||
                                        String(chatId);
                                }
                                chatId = String(chatId);

                                // 跳过群组
                                if (chatId.includes("@g.us")) return;

                                // 🔥 跳过 LID 格式的联系人（不转换，直接忽略）
                                if (chatId.includes("@lid")) {
                                    if (lidConvertedCount < 3) {
                                        console.log(
                                            `[DirectPopup] ⏭️ 跳过 LID 格式联系人:`,
                                            {
                                                原始ID: chatId,
                                                名称:
                                                    this.safeGetProperty(
                                                        c,
                                                        "name",
                                                        ""
                                                    ) ||
                                                    this.safeGetProperty(
                                                        c,
                                                        "pushname",
                                                        ""
                                                    ),
                                            }
                                        );
                                    }
                                    lidConvertedCount++;
                                    return;
                                }

                                // 安全获取联系人名称 - 添加详细调试
                                const nameFromName = this.safeGetProperty(
                                    c,
                                    "name",
                                    ""
                                );
                                const nameFromPushname = this.safeGetProperty(
                                    c,
                                    "pushname",
                                    ""
                                );
                                const nameFromFormattedName =
                                    this.safeGetProperty(
                                        c,
                                        "formattedName",
                                        ""
                                    );
                                const nameFromDisplayName =
                                    this.safeGetProperty(c, "displayName", "");

                                const name =
                                    nameFromName ||
                                    nameFromPushname ||
                                    nameFromFormattedName ||
                                    nameFromDisplayName ||
                                    "Unknown";

                                // 调试前5个联系人
                                if (processedCount < 5) {
                                    console.log(
                                        `[DirectPopup] ✅ WA-JS联系人 ${processedCount + 1}:`,
                                        {
                                            ID: chatId,
                                            最终名称: name,
                                            "c.name": nameFromName,
                                            "c.pushname": nameFromPushname,
                                            "c.formattedName":
                                                nameFromFormattedName,
                                            "c.displayName":
                                                nameFromDisplayName,
                                            原始对象keys: Object.keys(c).slice(
                                                0,
                                                10
                                            ),
                                        }
                                    );
                                }

                                // 按名称去重
                                if (!nameMap.has(name)) {
                                    nameMap.set(name, {
                                        value: chatId,
                                        text: name,
                                    });
                                    processedCount++;
                                }
                            } catch (e) {
                                console.warn(
                                    "[DirectPopup] 处理WA-JS联系人时出错:",
                                    e.message
                                );
                            }
                        });

                        console.log("[DirectPopup] ✅ WA-JS 处理完成:", {
                            总联系人数: contacts.length,
                            处理的联系人数: processedCount,
                            跳过的LID数: lidConvertedCount,
                            去重后联系人数: nameMap.size,
                        });
                    } catch (error) {
                        console.error(
                            "[DirectPopup] WA-JS获取联系人失败:",
                            error
                        );
                    }
                }

                // 🔧 备用方法1: 从 Store.Chat 获取（如果WA-JS失败）
                if (nameMap.size === 0 && window.Store && window.Store.Chat) {
                    try {
                        console.log(
                            "[DirectPopup] 🔍 使用 Store.Chat 获取联系人"
                        );
                        console.log(
                            "[DirectPopup]   - window.Store.Chat.getModelsArray 类型:",
                            typeof window.Store.Chat.getModelsArray
                        );
                        console.log(
                            "[DirectPopup]   - window.Store.Chat._models 存在:",
                            !!window.Store.Chat._models
                        );

                        const chats =
                            window.Store.Chat.getModelsArray?.() ||
                            Object.values(window.Store.Chat._models || {});

                        console.log(
                            "[DirectPopup] 🔍 从 Store.Chat 获取到",
                            chats.length,
                            "个聊天"
                        );

                        let processedCount = 0;
                        let lidConvertedCount = 0;

                        chats.forEach((c, idx) => {
                            try {
                                if (!c || !c.id) return;

                                // 安全判断是否为群组
                                const chatId =
                                    this.safeGetProperty(
                                        c.id,
                                        "_serialized",
                                        ""
                                    ) || this.safeGetProperty(c, "id", "");
                                const isGroupChat =
                                    String(chatId).includes("@g.us");

                                if (isGroupChat) return;

                                let finalChatId = chatId;
                                if (typeof finalChatId === "object") {
                                    finalChatId =
                                        this.safeGetProperty(
                                            finalChatId,
                                            "_serialized",
                                            ""
                                        ) || String(finalChatId);
                                }
                                finalChatId = String(finalChatId);

                                // 跳过 LID 格式的联系人
                                if (finalChatId.includes("@lid")) {
                                    if (lidConvertedCount < 3) {
                                        console.log(
                                            `[DirectPopup] ⏭️ 跳过 LID 格式联系人:`,
                                            {
                                                原始ID: finalChatId,
                                                名称:
                                                    this.safeGetProperty(
                                                        c,
                                                        "name",
                                                        ""
                                                    ) ||
                                                    this.safeGetProperty(
                                                        c,
                                                        "formattedTitle",
                                                        ""
                                                    ),
                                            }
                                        );
                                    }
                                    lidConvertedCount++;
                                    return;
                                }

                                // 安全获取联系人名称
                                const nameFromName = this.safeGetProperty(
                                    c,
                                    "name",
                                    ""
                                );
                                const nameFromPushname = this.safeGetProperty(
                                    c,
                                    "pushname",
                                    ""
                                );
                                const nameFromFormattedName =
                                    this.safeGetProperty(
                                        c,
                                        "formattedName",
                                        ""
                                    );
                                const nameFromFormattedTitle =
                                    this.safeGetProperty(
                                        c,
                                        "formattedTitle",
                                        ""
                                    );
                                const nameFromDisplayName =
                                    this.safeGetProperty(c, "displayName", "");

                                const name =
                                    nameFromName ||
                                    nameFromPushname ||
                                    nameFromFormattedName ||
                                    nameFromFormattedTitle ||
                                    nameFromDisplayName ||
                                    "Unknown";

                                // 调试前5个联系人
                                if (processedCount < 5) {
                                    console.log(
                                        `[DirectPopup] ✅ Store.Chat联系人 ${processedCount + 1}:`,
                                        {
                                            ID: finalChatId,
                                            最终名称: name,
                                            "c.name": nameFromName,
                                            "c.pushname": nameFromPushname,
                                            "c.formattedName":
                                                nameFromFormattedName,
                                            "c.formattedTitle":
                                                nameFromFormattedTitle,
                                            "c.displayName":
                                                nameFromDisplayName,
                                        }
                                    );
                                }

                                // 按名称去重
                                if (!nameMap.has(name)) {
                                    nameMap.set(name, {
                                        value: finalChatId,
                                        text: name,
                                    });
                                    processedCount++;
                                }
                            } catch (e) {
                                console.warn(
                                    "[DirectPopup] 处理Store.Chat联系人时出错:",
                                    e.message
                                );
                            }
                        });

                        console.log("[DirectPopup] ✅ Store.Chat 处理完成:", {
                            总聊天数: chats.length,
                            处理的联系人数: processedCount,
                            跳过的LID数: lidConvertedCount,
                            去重后联系人数: nameMap.size,
                        });
                    } catch (error) {
                        console.error(
                            "[DirectPopup] Store.Chat获取联系人失败:",
                            error
                        );
                    }
                }

                // 🔧 备用方法2: 从 WUPE API 获取（如果前面都失败）
                if (
                    nameMap.size === 0 &&
                    window.WUPE &&
                    window.WUPE.wa &&
                    typeof window.WUPE.wa.allContacts === "function"
                ) {
                    try {
                        console.log(
                            "[DirectPopup] 🔍 使用 WUPE API 获取联系人"
                        );
                        const contacts = window.WUPE.wa.allContacts();

                        console.log(
                            "[DirectPopup] 🔍 从 WUPE 获取到",
                            contacts.length,
                            "个联系人"
                        );

                        let processedCount = 0;

                        contacts.forEach((c, idx) => {
                            try {
                                if (!c || !c.id) return;

                                const chatId = String(c.id);

                                // 跳过群组和广播
                                if (
                                    chatId.includes("@g.us") ||
                                    chatId.includes("@broadcast")
                                )
                                    return;

                                // 跳过 LID 格式的联系人
                                if (chatId.includes("@lid")) return;

                                // 安全获取联系人名称
                                const name =
                                    c.name ||
                                    c.pushname ||
                                    c.formattedName ||
                                    c.displayName ||
                                    "Unknown";

                                // 调试前5个联系人
                                if (processedCount < 5) {
                                    console.log(
                                        `[DirectPopup] ✅ WUPE联系人 ${processedCount + 1}:`,
                                        {
                                            ID: chatId,
                                            最终名称: name,
                                            原始对象: c,
                                        }
                                    );
                                }

                                // 按名称去重
                                if (!nameMap.has(name)) {
                                    nameMap.set(name, {
                                        value: chatId,
                                        text: name,
                                    });
                                    processedCount++;
                                }
                            } catch (e) {
                                console.warn(
                                    "[DirectPopup] 处理WUPE联系人时出错:",
                                    e.message
                                );
                            }
                        });

                        console.log("[DirectPopup] ✅ WUPE 处理完成:", {
                            总联系人数: contacts.length,
                            处理的联系人数: processedCount,
                            去重后联系人数: nameMap.size,
                        });
                    } catch (error) {
                        console.error(
                            "[DirectPopup] WUPE获取联系人失败:",
                            error
                        );
                    }
                }

                // 转换为数组并缓存
                const result = Array.from(nameMap.values());
                this.contactsCache = {
                    data: result,
                    timestamp: Date.now(),
                };

                console.log("[DirectPopup] 📊 联系人获取总结:", {
                    最终联系人数: result.length,
                    缓存时间: new Date(
                        this.contactsCache.timestamp
                    ).toLocaleTimeString(),
                });

                return result;
            } catch (error) {
                console.error("[DirectPopup] 获取联系人时发生严重错误:", error);
                return [];
            } finally {
                // 清理执行标志
                window._messageBroadcastGetContactsInProgress = false;
            }
        },

        // 加载联系人
        loadDirectPopupContacts: function () {
            console.log("👥 [DirectPopup] 加载联系人");

            const recipientsList = document.getElementById(
                "directRecipientsList"
            );
            if (!recipientsList) return;

            try {
                // 优先尝试使用原UI模块的方法
                if (
                    window.MessageBroadcastUI &&
                    typeof window.MessageBroadcastUI.getUniqueContacts ===
                        "function"
                ) {
                    console.log("[DirectPopup] 🔄 使用原UI模块获取联系人");
                    const contacts =
                        window.MessageBroadcastUI.getUniqueContacts();

                    if (contacts.length > 0) {
                        const options = contacts
                            .map((contact) => {
                                return `<option value="${contact.value}">${contact.text}</option>`;
                            })
                            .join("");

                        recipientsList.innerHTML = options;
                        console.log(
                            "✅ [DirectPopup] 通过原UI模块加载联系人完成:",
                            contacts.length
                        );
                        return;
                    }
                }

                // 备用方案：使用自己的方法
                const contacts = this.getUniqueContacts();

                if (contacts.length > 0) {
                    const options = contacts
                        .map((contact) => {
                            return `<option value="${contact.value}">${contact.text}</option>`;
                        })
                        .join("");

                    recipientsList.innerHTML = options;
                    console.log(
                        "✅ [DirectPopup] 联系人加载完成:",
                        contacts.length
                    );
                } else {
                    recipientsList.innerHTML = "<option>未找到联系人</option>";
                    console.log("⚠️ [DirectPopup] 未获取到联系人");
                }
            } catch (error) {
                console.error("❌ [DirectPopup] 加载联系人失败:", error);
                recipientsList.innerHTML = "<option>加载失败，请重试</option>";
            }
        },

        // 获取唯一群组（完全复制原UI逻辑）
        getUniqueGroups: async function () {
            console.log(
                "[DirectPopup] ========================================"
            );
            console.log("[DirectPopup] 🚀 开始获取群组列表");
            console.log(
                "[DirectPopup] ========================================"
            );

            // 🛡️ 上下文隔离：检测是否已经在执行中
            if (window._messageBroadcastGetGroupsInProgress) {
                console.warn(
                    "[DirectPopup] getUniqueGroups 已在执行中，跳过重复调用"
                );
                return this.groupsCache ? this.groupsCache.data : [];
            }

            // 如果有缓存且在5秒内，直接返回缓存
            if (
                this.groupsCache &&
                Date.now() - this.groupsCache.timestamp < 5000
            ) {
                console.log(
                    "[DirectPopup] ✅ 使用缓存的群组数据，共",
                    this.groupsCache.data.length,
                    "个群组"
                );
                return this.groupsCache.data;
            }

            console.log("[DirectPopup] 🔄 缓存过期或不存在，重新获取群组");

            // 设置执行标志
            window._messageBroadcastGetGroupsInProgress = true;

            try {
                const groupsMap = new Map();

                // 🔥 使用 WPPBridgeClient 解决上下文隔离问题
                console.log("[DirectPopup] 📊 检测桥接客户端可用性:");
                console.log(
                    "[DirectPopup]   - window.WPPBridgeClient 存在:",
                    !!window.WPPBridgeClient
                );
                console.log(
                    "[DirectPopup]   - window.WPPBridgeClient.isReady:",
                    window.WPPBridgeClient?.isReady
                );

                if (window.WPPBridgeClient) {
                    try {
                        // 等待桥接客户端就绪
                        if (!window.WPPBridgeClient.isReady) {
                            console.log(
                                "[DirectPopup] ⏳ 等待桥接客户端就绪..."
                            );
                            await new Promise((resolve, reject) => {
                                const timeout = setTimeout(() => {
                                    reject(new Error("桥接客户端就绪超时"));
                                }, 5000); // 5秒超时

                                const checkReady = () => {
                                    if (
                                        window.WPPBridgeClient &&
                                        window.WPPBridgeClient.isReady
                                    ) {
                                        clearTimeout(timeout);
                                        resolve();
                                    } else {
                                        setTimeout(checkReady, 100);
                                    }
                                };

                                // 监听就绪事件
                                document.addEventListener(
                                    "wppBridgeClientReady",
                                    () => {
                                        clearTimeout(timeout);
                                        resolve();
                                    },
                                    { once: true }
                                );

                                // 开始检查
                                checkReady();
                            });
                        }

                        console.log(
                            "[DirectPopup] 🚀 使用 WPPBridgeClient.getAllGroups() 获取群组..."
                        );

                        // 通过桥接客户端获取群组
                        const groups =
                            await window.WPPBridgeClient.getAllGroups();

                        if (!Array.isArray(groups)) {
                            throw new Error("获取到的群组数据格式不正确");
                        }

                        let processedCount = 0;

                        groups.forEach((g, idx) => {
                            try {
                                if (!g || !g.id) return;

                                // 安全获取ID
                                let chatId = this.safeGetProperty(g, "id", "");
                                if (typeof chatId === "object") {
                                    chatId =
                                        this.safeGetProperty(
                                            chatId,
                                            "_serialized",
                                            ""
                                        ) ||
                                        this.safeGetProperty(
                                            chatId,
                                            "user",
                                            ""
                                        ) ||
                                        String(chatId);
                                }
                                chatId = String(chatId);

                                // 确保是群组
                                if (!chatId.includes("@g.us")) return;

                                // 安全获取群组名称 - 参考导出群组的成功实现
                                const nameFromName = this.safeGetProperty(
                                    g,
                                    "name",
                                    ""
                                );
                                const nameFromSubject = this.safeGetProperty(
                                    g,
                                    "subject",
                                    ""
                                );
                                const nameFromFormattedTitle =
                                    this.safeGetProperty(
                                        g,
                                        "formattedTitle",
                                        ""
                                    );

                                // 与导出群组保持一致的优先级：name > subject > 'Unknown Group'
                                const name =
                                    nameFromName ||
                                    nameFromSubject ||
                                    "Unknown Group";

                                // 调试前5个群组
                                if (processedCount < 5) {
                                    console.log(
                                        `[DirectPopup] ✅ WA-JS群组 ${processedCount + 1}:`,
                                        {
                                            ID: chatId,
                                            最终名称: name,
                                            "g.name": nameFromName,
                                            "g.subject": nameFromSubject,
                                            "g.formattedTitle":
                                                nameFromFormattedTitle,
                                            原始对象keys: Object.keys(g).slice(
                                                0,
                                                10
                                            ),
                                            原始对象: g,
                                        }
                                    );
                                }

                                if (!groupsMap.has(chatId)) {
                                    groupsMap.set(chatId, {
                                        value: chatId,
                                        text: name,
                                    });
                                    processedCount++;
                                }
                            } catch (e) {
                                console.warn(
                                    "[DirectPopup] 处理WA-JS群组时出错:",
                                    e.message
                                );
                            }
                        });

                        console.log(
                            "[DirectPopup] ✅ WPPBridgeClient 群组处理完成:",
                            {
                                总群组数: groups.length,
                                处理的群组数: processedCount,
                                去重后群组数: groupsMap.size,
                            }
                        );
                    } catch (error) {
                        console.error(
                            "[DirectPopup] WPPBridgeClient 获取群组失败:",
                            error
                        );
                    }
                } else {
                    console.error("[DirectPopup] ❌ WPPBridgeClient 不可用！");
                }

                // 🔧 备用方法1: 从 Store.Chat 获取（如果WA-JS失败）
                if (groupsMap.size === 0 && window.Store && window.Store.Chat) {
                    try {
                        const chats =
                            window.Store.Chat.getModelsArray?.() ||
                            Object.values(window.Store.Chat._models || {});

                        console.log(
                            "[DirectPopup] 🔍 从 Store.Chat 获取到",
                            chats.length,
                            "个聊天"
                        );

                        let processedCount = 0;

                        chats.forEach((c) => {
                            try {
                                if (!c || !c.id) return;

                                // 安全的群组判断 - 避免访问危险属性
                                let chatId =
                                    this.safeGetProperty(
                                        c.id,
                                        "_serialized",
                                        ""
                                    ) || this.safeGetProperty(c, "id", "");
                                if (typeof chatId === "object") {
                                    chatId =
                                        this.safeGetProperty(
                                            chatId,
                                            "_serialized",
                                            ""
                                        ) || String(chatId);
                                }
                                chatId = String(chatId);

                                // 主要通过ID判断群组
                                let isGroupChat = chatId.includes("@g.us");

                                // 安全检查其他属性（使用安全访问）
                                if (!isGroupChat) {
                                    // 检查kind属性
                                    const kind = this.safeGetProperty(
                                        c,
                                        "kind",
                                        null
                                    );
                                    if (kind === "group") isGroupChat = true;

                                    // 检查id.server属性
                                    if (
                                        c.id &&
                                        this.safeGetProperty(
                                            c.id,
                                            "server",
                                            ""
                                        ) === "g.us"
                                    ) {
                                        isGroupChat = true;
                                    }
                                }

                                if (isGroupChat && !groupsMap.has(chatId)) {
                                    // 安全获取群组名称
                                    const name =
                                        this.safeGetProperty(c, "name", "") ||
                                        this.safeGetProperty(
                                            c,
                                            "formattedTitle",
                                            ""
                                        ) ||
                                        this.safeGetProperty(
                                            c,
                                            "subject",
                                            ""
                                        ) ||
                                        chatId;

                                    groupsMap.set(chatId, {
                                        value: chatId,
                                        text: name,
                                    });
                                    processedCount++;
                                }
                            } catch (e) {
                                console.warn(
                                    "[DirectPopup] 处理Store.Chat群组时出错:",
                                    e.message
                                );
                            }
                        });

                        console.log(
                            "[DirectPopup] ✅ Store.Chat 群组处理完成:",
                            {
                                总聊天数: chats.length,
                                处理的群组数: processedCount,
                                去重后群组数: groupsMap.size,
                            }
                        );
                    } catch (error) {
                        console.error(
                            "[DirectPopup] 从Store.Chat获取群组失败:",
                            error
                        );
                    }
                }

                // 🔧 备用方法2: 从 WUPE 获取（如果前面都失败）
                if (
                    groupsMap.size === 0 &&
                    window.WUPE &&
                    window.WUPE.wa &&
                    typeof window.WUPE.wa.allGroups === "function"
                ) {
                    try {
                        console.log("[DirectPopup] 🔍 使用 WUPE API 获取群组");
                        const groups = window.WUPE.wa.allGroups();

                        console.log(
                            "[DirectPopup] 🔍 从 WUPE 获取到",
                            groups.length,
                            "个群组"
                        );

                        let processedCount = 0;

                        groups.forEach((g, idx) => {
                            try {
                                if (!g || !g.id) return;

                                const chatId = String(g.id);

                                // 确保是群组
                                if (!chatId.includes("@g.us")) return;

                                // 安全获取群组名称
                                const name =
                                    g.name ||
                                    g.subject ||
                                    g.formattedTitle ||
                                    g.displayName ||
                                    "Unknown Group";

                                // 调试前5个群组
                                if (processedCount < 5) {
                                    console.log(
                                        `[DirectPopup] ✅ WUPE群组 ${processedCount + 1}:`,
                                        {
                                            ID: chatId,
                                            最终名称: name,
                                            原始对象: g,
                                        }
                                    );
                                }

                                if (!groupsMap.has(chatId)) {
                                    groupsMap.set(chatId, {
                                        value: chatId,
                                        text: name,
                                    });
                                    processedCount++;
                                }
                            } catch (e) {
                                console.warn(
                                    "[DirectPopup] 处理WUPE群组时出错:",
                                    e.message
                                );
                            }
                        });

                        console.log("[DirectPopup] ✅ WUPE 群组处理完成:", {
                            总群组数: groups.length,
                            处理的群组数: processedCount,
                            去重后群组数: groupsMap.size,
                        });
                    } catch (error) {
                        console.error("[DirectPopup] WUPE获取群组失败:", error);
                    }
                }

                // 转换为数组并缓存
                const result = Array.from(groupsMap.values());
                this.groupsCache = {
                    data: result,
                    timestamp: Date.now(),
                };

                console.log("[DirectPopup] 📊 群组获取总结:", {
                    最终群组数: result.length,
                    缓存时间: new Date(
                        this.groupsCache.timestamp
                    ).toLocaleTimeString(),
                });

                return result;
            } catch (error) {
                console.error("[DirectPopup] 获取群组时发生严重错误:", error);
                return [];
            } finally {
                // 清理执行标志
                window._messageBroadcastGetGroupsInProgress = false;
            }
        },

        // 加载群组
        loadDirectPopupGroups: async function () {
            console.log("👥 [DirectPopup] 加载群组");

            const recipientsList = document.getElementById(
                "directRecipientsList"
            );
            if (!recipientsList) return;

            try {
                const groups = await this.getUniqueGroups();

                if (groups.length > 0) {
                    const options = groups
                        .map((group) => {
                            return `<option value="${group.value}">${group.text}</option>`;
                        })
                        .join("");

                    recipientsList.innerHTML = options;
                    console.log(
                        "✅ [DirectPopup] 群组加载完成:",
                        groups.length
                    );
                } else {
                    recipientsList.innerHTML = "<option>未找到群组</option>";
                    console.log("⚠️ [DirectPopup] 未获取到群组");
                }
            } catch (error) {
                console.error("❌ [DirectPopup] 加载群组失败:", error);
                recipientsList.innerHTML = "<option>加载失败，请重试</option>";
            }
        },

        // 切换定时发送
        toggleSchedule: function (checkbox) {
            const scheduleSettings = document.getElementById(
                "directScheduleSettings"
            );
            if (scheduleSettings) {
                scheduleSettings.style.display = checkbox.checked
                    ? "grid"
                    : "none";
            }
        },

        // 插入变量
        insertVariable: function (variable) {
            const textarea = document.getElementById("directMessageText");
            if (textarea) {
                const cursorPos = textarea.selectionStart;
                const textBefore = textarea.value.substring(0, cursorPos);
                const textAfter = textarea.value.substring(cursorPos);
                textarea.value = textBefore + variable + textAfter;
                textarea.focus();
                textarea.setSelectionRange(
                    cursorPos + variable.length,
                    cursorPos + variable.length
                );
            }
        },

        // 开始发送
        startDirectSending: function () {
            console.log("📤 [DirectPopup] 开始发送");

            const messageText =
                document.getElementById("directMessageText").value;
            const recipientType = document.querySelector(
                'input[name="directRecipientType"]:checked'
            ).value;

            if (!messageText.trim()) {
                alert("请输入消息内容");
                return;
            }

            alert(
                "发送功能开发中...\n\n消息内容: " +
                    messageText +
                    "\n接收者类型: " +
                    recipientType
            );
        },

        // 关闭弹窗
        closeDirectPopup: function () {
            console.log("❌ [DirectPopup] 关闭弹窗");

            const overlay = document.getElementById("directPopupOverlay");
            if (overlay) {
                overlay.style.animation = "fadeOut 0.3s ease";
                setTimeout(() => {
                    overlay.remove();
                }, 300);
            }
        },

        handleScheduledMessages: function () {
            // 检查 Scheduled Messages 模块是否可用
            if (
                window.ScheduledMessages &&
                typeof window.ScheduledMessages.show === "function"
            ) {
                try {
                    window.ScheduledMessages.show();
                } catch (error) {
                    console.error("❌ 启动定时消息失败:", error);
                    this.showNotification(
                        "定时消息",
                        "启动失败，请刷新页面重试",
                        "error"
                    );
                }
            } else {
                // 模块应该已经通过 manifest.json 预加载，如果不存在说明有问题
                console.error(
                    "❌ Scheduled Messages module not found - should be preloaded via manifest"
                );
                this.showNotification(
                    "定时消息",
                    "Scheduled Messages模块未加载，请刷新页面重试",
                    "error"
                );
            }
        },

        handleChatbotFlow: async function () {
            // 卡密验证
            if (window.LicenseManager) {
                const access =
                    await window.LicenseManager.checkFeatureAccess(
                        "chatbot-flow"
                    );
                if (!access.allowed) {
                    if (access.isExpired) {
                        const status =
                            await window.LicenseManager.checkLicenseExpiry();
                        const activated =
                            await window.LicenseManager.showExpiryDialog(
                                status
                            );
                        if (!activated) return;
                    } else if (access.needsActivation) {
                        const activated =
                            await window.LicenseManager.showActivationDialog();
                        if (!activated) return;
                    } else {
                        toastr.error(access.message);
                        return;
                    }
                }
            }

            // 直接调用（已在manifest中预加载）
            if (
                window.ChatbotFlow &&
                typeof window.ChatbotFlow.show === "function"
            ) {
                window.ChatbotFlow.show();
            } else {
                console.error("[Menu] ChatbotFlow 未就绪");
                toastr.error("聊天机器人功能未就绪，请刷新页面");
            }
        },

        handleAIAssistant: async function () {
            // 卡密验证
            if (window.LicenseManager) {
                const access =
                    await window.LicenseManager.checkFeatureAccess(
                        "ai-assistant"
                    );
                if (!access.allowed) {
                    if (access.isExpired) {
                        const status =
                            await window.LicenseManager.checkLicenseExpiry();
                        const activated =
                            await window.LicenseManager.showExpiryDialog(
                                status
                            );
                        if (!activated) return;
                    } else if (access.needsActivation) {
                        const activated =
                            await window.LicenseManager.showActivationDialog();
                        if (!activated) return;
                    } else {
                        toastr.error(access.message);
                        return;
                    }
                }
            }

            // 直接调用（已在manifest中预加载）
            if (
                window.AIAssistant &&
                typeof window.AIAssistant.open === "function"
            ) {
                window.AIAssistant.open();
            } else {
                console.error("[Menu] AIAssistant 未就绪");
                toastr.error("AI助手功能未就绪，请刷新页面");
            }
        },

        handleGroupTools: async function () {
            // 卡密验证
            if (window.LicenseManager) {
                const access =
                    await window.LicenseManager.checkFeatureAccess(
                        "group-tools"
                    );
                if (!access.allowed) {
                    if (access.isExpired) {
                        const status =
                            await window.LicenseManager.checkLicenseExpiry();
                        const activated =
                            await window.LicenseManager.showExpiryDialog(
                                status
                            );
                        if (!activated) return;
                    } else if (access.needsActivation) {
                        const activated =
                            await window.LicenseManager.showActivationDialog();
                        if (!activated) return;
                    } else {
                        toastr.error(access.message);
                        return;
                    }
                }
            }

            // 直接调用（已在manifest中预加载）
            if (
                window.ToolsForGroups &&
                typeof window.ToolsForGroups.show === "function"
            ) {
                window.ToolsForGroups.show();
            } else {
                console.error("[Menu] ToolsForGroups 未就绪");
                toastr.error("群组工具功能未就绪，请刷新页面");
            }
        },

        handleGroupLink: async function () {
            // 卡密验证
            if (window.LicenseManager) {
                const access =
                    await window.LicenseManager.checkFeatureAccess(
                        "group-link"
                    );
                if (!access.allowed) {
                    if (access.isExpired) {
                        const status =
                            await window.LicenseManager.checkLicenseExpiry();
                        const activated =
                            await window.LicenseManager.showExpiryDialog(
                                status
                            );
                        if (!activated) return;
                    } else if (access.needsActivation) {
                        const activated =
                            await window.LicenseManager.showActivationDialog();
                        if (!activated) return;
                    } else {
                        toastr.error(access.message);
                        return;
                    }
                }
            }

            // 直接调用（群组单链接功能与群组工具在同一模块）
            if (
                window.SingleLinkForGroups &&
                typeof window.SingleLinkForGroups.show === "function"
            ) {
                window.SingleLinkForGroups.show();
            } else {
                console.error("[Menu] SingleLinkForGroups 未就绪");
                toastr.error("群组单链接功能未就绪，请刷新页面");
            }
        },

        // 导出群组成员功能
        handleExportGroupMembers: async function () {
            console.log("[Menu] 打开导出群组成员功能");

            // 卡密验证（可选）
            if (window.LicenseManager) {
                const access = await window.LicenseManager.checkFeatureAccess(
                    "export-group-members"
                );
                if (!access.allowed) {
                    if (access.isExpired) {
                        const status =
                            await window.LicenseManager.checkLicenseExpiry();
                        const activated =
                            await window.LicenseManager.showExpiryDialog(
                                status
                            );
                        if (!activated) return;
                    } else if (access.needsActivation) {
                        const activated =
                            await window.LicenseManager.showActivationDialog();
                        if (!activated) return;
                    } else {
                        toastr.error(access.message);
                        return;
                    }
                }
            }

            // 调用导出群组成员功能
            if (
                window.ExportGroupMembers &&
                typeof window.ExportGroupMembers.show === "function"
            ) {
                window.ExportGroupMembers.show();
            } else if (
                window.groupMemberExporter &&
                typeof window.groupMemberExporter.showExportDialog ===
                    "function"
            ) {
                window.groupMemberExporter.showExportDialog();
            } else {
                console.error("[Menu] ExportGroupMembers 未就绪");
                toastr.error("导出群组成员功能未就绪，请刷新页面");
            }
        },

        // 动态加载Tools for Groups模块
        loadToolsForGroupsModule: async function () {
            try {
                // 检查Chrome扩展环境
                if (typeof chrome === "undefined" || !chrome.runtime) {
                    throw new Error(
                        "Chrome extension environment not available"
                    );
                }

                // 动态导入模块
                const moduleUrl = chrome.runtime.getURL(
                    "modules/05-group-management/index.js"
                );
                const { default: ToolsForGroupsModule } = await import(
                    moduleUrl
                );

                // 初始化模块
                await ToolsForGroupsModule.init();

                // 暴露到全局作用域
                window.ToolsForGroupsModule = ToolsForGroupsModule;

                // 触发初始化完成事件
                document.dispatchEvent(new CustomEvent("toolsForGroupsReady"));

                return ToolsForGroupsModule;
            } catch (error) {
                console.error(
                    "❌ Failed to load Tools for Groups module:",
                    error
                );
                throw error;
            }
        },

        // 动态加载Single Link for Groups模块
        loadSingleLinkForGroupsModule: async function () {
            try {
                // 检查Chrome扩展环境
                if (typeof chrome === "undefined" || !chrome.runtime) {
                    throw new Error(
                        "Chrome extension environment not available"
                    );
                }

                // 动态导入模块
                const moduleUrl = chrome.runtime.getURL(
                    "modules/05-group-management/index.js"
                );
                const { default: SingleLinkForGroups } = await import(
                    moduleUrl
                );

                // 初始化模块
                await SingleLinkForGroups.init();

                // 暴露到全局作用域
                window.SingleLinkForGroups = SingleLinkForGroups;

                // 触发初始化完成事件
                document.dispatchEvent(
                    new CustomEvent("singleLinkForGroupsReady")
                );

                return SingleLinkForGroups;
            } catch (error) {
                console.error(
                    "❌ Failed to load Single Link for Groups module:",
                    error
                );
                throw error;
            }
        },

        handleExportContacts: async function () {
            // 卡密验证
            if (window.LicenseManager) {
                const access =
                    await window.LicenseManager.checkFeatureAccess(
                        "export-contacts"
                    );
                if (!access.allowed) {
                    if (access.isExpired) {
                        const status =
                            await window.LicenseManager.checkLicenseExpiry();
                        const activated =
                            await window.LicenseManager.showExpiryDialog(
                                status
                            );
                        if (!activated) return;
                    } else if (access.needsActivation) {
                        const activated =
                            await window.LicenseManager.showActivationDialog();
                        if (!activated) return;
                    } else {
                        toastr.error(access.message);
                        return;
                    }
                }
            }

            // 直接调用（已在manifest中预加载）
            if (typeof window.exportContactsToExcel === "function") {
                window.exportContactsToExcel();
            } else {
                console.error("[Menu] exportContactsToExcel 未找到");
                toastr.error("导出联系人功能未就绪，请刷新页面");
            }
        },

        handleNumberChecker: async function () {
            // 卡密验证
            if (window.LicenseManager) {
                const access =
                    await window.LicenseManager.checkFeatureAccess(
                        "number-checker"
                    );
                if (!access.allowed) {
                    if (access.isExpired) {
                        const status =
                            await window.LicenseManager.checkLicenseExpiry();
                        const activated =
                            await window.LicenseManager.showExpiryDialog(
                                status
                            );
                        if (!activated) return;
                    } else if (access.needsActivation) {
                        const activated =
                            await window.LicenseManager.showActivationDialog();
                        if (!activated) return;
                    } else {
                        toastr.error(access.message);
                        return;
                    }
                }
            }

            // 调用号码检测模块
            if (
                typeof window.NumberChecker !== "undefined" &&
                window.NumberChecker.show
            ) {
                window.NumberChecker.show();
            } else if (
                typeof window.NumberCheckerUI !== "undefined" &&
                window.NumberCheckerUI.show
            ) {
                window.NumberCheckerUI.show();
            } else {
                console.error("[Menu] NumberChecker 模块未加载");
                toastr.error("号码检测功能未就绪，请刷新页面");
            }
        },

        handleExportImportBackup: async function () {
            // 卡密验证
            if (window.LicenseManager) {
                const access =
                    await window.LicenseManager.checkFeatureAccess(
                        "export-backup"
                    );
                if (!access.allowed) {
                    if (access.isExpired) {
                        const status =
                            await window.LicenseManager.checkLicenseExpiry();
                        const activated =
                            await window.LicenseManager.showExpiryDialog(
                                status
                            );
                        if (!activated) return;
                    } else if (access.needsActivation) {
                        const activated =
                            await window.LicenseManager.showActivationDialog();
                        if (!activated) return;
                    } else {
                        toastr.error(access.message);
                        return;
                    }
                }
            }

            // 直接调用（已在manifest中预加载）
            if (
                window.BackupManager &&
                typeof window.BackupManager.show === "function"
            ) {
                window.BackupManager.show();
            } else {
                console.error("[Menu] BackupManager 未就绪");
                toastr.error("备份管理器功能未就绪，请刷新页面");
            }
        },

        handleReports: async function () {
            // 卡密验证
            if (window.LicenseManager) {
                const access =
                    await window.LicenseManager.checkFeatureAccess("reports");
                if (!access.allowed) {
                    if (access.isExpired) {
                        const status =
                            await window.LicenseManager.checkLicenseExpiry();
                        const activated =
                            await window.LicenseManager.showExpiryDialog(
                                status
                            );
                        if (!activated) return;
                    } else if (access.needsActivation) {
                        const activated =
                            await window.LicenseManager.showActivationDialog();
                        if (!activated) return;
                    } else {
                        toastr.error(access.message);
                        return;
                    }
                }
            }

            // 直接调用（已在manifest中预加载）
            if (
                window.Analytics &&
                typeof window.Analytics.show === "function"
            ) {
                window.Analytics.show();
            } else {
                console.error("[Menu] Analytics 未就绪");
                toastr.error("数据报告功能未就绪，请刷新页面");
            }
        },

        // 处理检查更新
        handleCheckUpdate: async function () {
            console.log("[Menu] 检查更新...");

            // 使用 AutoUpdateUI 模块处理更新检查
            if (
                window.AutoUpdateUI &&
                typeof window.AutoUpdateUI.handleMenuClick === "function"
            ) {
                await window.AutoUpdateUI.handleMenuClick();
            } else if (window.WUP_MODULES && window.WUP_MODULES.autoUpdate) {
                // 备用：通过模块系统调用
                await window.WUP_MODULES.autoUpdate.checkForUpdate();
            } else {
                console.error("[Menu] AutoUpdate 模块未就绪");
                if (typeof toastr !== "undefined") {
                    toastr.error("更新检查功能未就绪，请刷新页面");
                }
            }
        },

        // Show notification - 使用新的通知管理器
        showNotification: function (title, message, type = "info") {
            // 如果通知管理器可用，使用新的实现
            if (window.WhatsUpNotification) {
                return window.WhatsUpNotification.show(title, message, type);
            }

            // 使用toastr作为后备
            if (typeof toastr !== "undefined") {
                toastr[type]
                    ? toastr[type](message, title)
                    : toastr.info(message, title);
            } else if (window.Swal) {
                // 使用 SweetAlert2 作为后备
                Swal.fire({
                    icon:
                        type === "error"
                            ? "error"
                            : type === "warning"
                              ? "warning"
                              : type === "success"
                                ? "success"
                                : "info",
                    title: title,
                    text: message,
                    toast: true,
                    position: "top-end",
                    showConfirmButton: false,
                    timer: 3000,
                    timerProgressBar: true,
                });
            } else {
                // 最后的后备方案 - 使用WupeDebug
                if (window.WupeDebug) {
                    WupeDebug.log(
                        `[${type.toUpperCase()}] ${title}: ${message}`
                    );
                }
            }
        },

        // Update badge
        updateBadge: function (show = false, count = "") {
            const badge = document.getElementById("whatsup-badge");
            if (badge) {
                if (show) {
                    badge.textContent = count || "•";
                    badge.style.display = "block";
                } else {
                    badge.style.display = "none";
                }
            }
        },
    };

    // Event listeners for extension UI
    window.addEventListener(
        "abremenuaew",
        function (event) {
            ExtensionUI.openMenu();
        },
        false
    );

    // =============================================================================
    // Task 1.16-1.18: 补充缺失的事件监听器
    // =============================================================================

    // Smart Webhook 2 事件 (Task 1.16)
    window.addEventListener(
        "criawebhookpersonal2",
        function (event) {
            const customEvent = new CustomEvent(
                "criawebhookpersonal2-response",
                {
                    detail: {
                        msg: JSON.stringify({
                            success: true,
                            message: "Webhook 2 created",
                        }),
                    },
                }
            );
            window.dispatchEvent(customEvent);
        },
        false
    );

    window.addEventListener(
        "salvaparametroswebhookpersonal2",
        function (event) {
            const customEvent = new CustomEvent(
                "salvaparametroswebhookpersonal2-response",
                {
                    detail: {
                        msg: JSON.stringify({
                            success: true,
                            message: "Webhook 2 parameters saved",
                        }),
                    },
                }
            );
            window.dispatchEvent(customEvent);
        },
        false
    );

    window.addEventListener(
        "deletawebhookpersonal2",
        function (event) {
            const customEvent = new CustomEvent(
                "deletawebhookpersonal2-response",
                {
                    detail: {
                        msg: JSON.stringify({
                            success: true,
                            message: "Webhook 2 deleted",
                        }),
                    },
                }
            );
            window.dispatchEvent(customEvent);
        },
        false
    );

    window.addEventListener(
        "verificawebhookpersonal2",
        function (event) {
            const customEvent = new CustomEvent(
                "verificawebhookpersonal2-response",
                {
                    detail: {
                        msg: JSON.stringify({ success: true, active: true }),
                    },
                }
            );
            window.dispatchEvent(customEvent);
        },
        false
    );

    // 群组聚合器事件 (Task 1.17)
    window.addEventListener(
        "gli",
        function (event) {
            const customEvent = new CustomEvent("gli-response", {
                detail: { msg: JSON.stringify({ success: true, groups: [] }) },
            });
            window.dispatchEvent(customEvent);
        },
        false
    );

    window.addEventListener(
        "gli2",
        function (event) {
            const customEvent = new CustomEvent("gli2-response", {
                detail: { msg: JSON.stringify({ success: true, groups: [] }) },
            });
            window.dispatchEvent(customEvent);
        },
        false
    );

    // 其他关键事件 (Task 1.18)
    window.addEventListener(
        "qrcode_numeroconectado",
        function (event) {
            const customEvent = new CustomEvent(
                "qrcode_numeroconectado-response",
                {
                    detail: { msg: JSON.stringify({ connected: false }) },
                }
            );
            window.dispatchEvent(customEvent);
        },
        false
    );

    window.addEventListener(
        "qrcode-botoes",
        function (event) {
            const customEvent = new CustomEvent("qrcode-botoes-response", {
                detail: { msg: JSON.stringify({ success: true }) },
            });
            window.dispatchEvent(customEvent);
        },
        false
    );

    window.addEventListener(
        "qrcode-webhook",
        function (event) {
            const customEvent = new CustomEvent("qrcode-webhook-response", {
                detail: { msg: JSON.stringify({ success: true }) },
            });
            window.dispatchEvent(customEvent);
        },
        false
    );

    window.addEventListener(
        "myipdata",
        function (event) {
            chrome.runtime.sendMessage(
                { tipo: "myipdata" },
                function (response) {
                    const customEvent = new CustomEvent("myipdata-response", {
                        detail: { msg: response ? response.resposta : "{}" },
                    });
                    window.dispatchEvent(customEvent);
                }
            );
        },
        false
    );

    window.addEventListener(
        "enviabotao",
        function (event) {
            const customEvent = new CustomEvent("enviabotao-response", {
                detail: { msg: JSON.stringify({ success: true, sent: true }) },
            });
            window.dispatchEvent(customEvent);
        },
        false
    );

    window.addEventListener(
        "limpageral",
        function (event) {
            chrome.runtime.sendMessage(
                { tipo: "limpageral" },
                function (response) {
                    const customEvent = new CustomEvent("limpageral-response", {
                        detail: { msg: JSON.stringify({ success: true }) },
                    });
                    window.dispatchEvent(customEvent);
                }
            );
        },
        false
    );

    window.addEventListener(
        "addtomytr",
        function (event) {
            chrome.runtime.sendMessage(
                { tipo: "addtomytr", data: event.detail },
                function (response) {
                    const customEvent = new CustomEvent("addtomytr-response", {
                        detail: { msg: JSON.stringify({ success: true }) },
                    });
                    window.dispatchEvent(customEvent);
                }
            );
        },
        false
    );

    console.log("[EventBridge] ✅ 所有19个事件监听器已注册");

    // Start interval to check if WhatsApp is ready (减少频率以提高性能)
    main.api.intervalObject = window.setInterval(main.api.isReady, 2000);

    // Initialize extension at the right time
    if (document.readyState === "loading") {
        // DOM还在加载中，等待DOMContentLoaded
        document.addEventListener("DOMContentLoaded", initializeExtension);
    } else {
        // DOM已经加载完成，立即初始化
        initializeExtension();
    }

    // 应用启动时的隐私设置
    function applyStartupPrivacySettings() {
        try {
            // 获取保存的设置
            const settings = {
                blurContactPhotos:
                    localStorage.getItem("blurcontactphotos") === "true",
                blurContactNames:
                    localStorage.getItem("blurcontactnames") === "true",
                blurMessages: localStorage.getItem("blurmessages") === "true",
            };

            // 安全地应用模糊效果
            const target = document.head || document.documentElement;
            if (!target) {
                console.warn(
                    "⚠️ DOM not ready for applying privacy settings, will retry..."
                );
                setTimeout(() => applyStartupPrivacySettings(), 1000);
                return;
            }

            if (settings.blurContactPhotos) {
                const style = document.createElement("style");
                style.id = "blurcontactphotos";
                style.textContent =
                    "._2YnE3, ._2pr2H, ._ak8h { filter: blur(4px) !important; transition: filter 0.3s ease !important; } ._ak8h:hover, ._2YnE3:hover { filter: blur(0) !important; }";
                target.appendChild(style);
            }

            if (settings.blurContactNames) {
                const style = document.createElement("style");
                style.id = "blurcontactnames";
                style.textContent =
                    "._ak8q, ._aou8, ._amig, ._3q9s6, ._2au8k, ._3WYXy, .hooVq, .zoWT4, ._2YPr_, .czcZD { filter: blur(4px) !important; transition: filter 0.3s ease !important; } ._ak8q:hover, ._aou8:hover, ._amig:hover { filter: blur(0) !important; }";
                target.appendChild(style);
            }

            if (settings.blurMessages) {
                const style = document.createElement("style");
                style.id = "blurmessages";
                style.textContent =
                    ".message-out, .message-in { filter: blur(4px) !important; transition: filter 0.3s ease !important; } .message-out:hover, .message-in:hover { filter: blur(0) !important; }";
                target.appendChild(style);
            }
        } catch (error) {
            console.error("❌ 应用启动时隐私设置失败:", error);
        }
    }

    // 暴露全局隐私设置功能
    window.showPrivacySettings = function () {
        // 优先使用SimplePrivacyManager
        if (
            window.SimplePrivacyManager &&
            typeof window.SimplePrivacyManager.showPrivacyModal === "function"
        ) {
            window.SimplePrivacyManager.showPrivacyModal();
            return;
        }

        // 尝试直接使用SimplePrivacyModal
        if (
            window.SimplePrivacyModal &&
            typeof window.SimplePrivacyModal.showPrivacyModal === "function"
        ) {
            window.SimplePrivacyModal.showPrivacyModal();
            return;
        }

        // 回退到WUPE内嵌方法
        if (
            window.WUPE &&
            typeof window.WUPE.showEmbeddedPrivacyModal === "function"
        ) {
            window.WUPE.showEmbeddedPrivacyModal();
            return;
        }

        // 尝试等待一下模块加载
        setTimeout(() => {
            if (
                window.SimplePrivacyManager &&
                typeof window.SimplePrivacyManager.showPrivacyModal ===
                    "function"
            ) {
                window.SimplePrivacyManager.showPrivacyModal();
            } else if (
                window.SimplePrivacyModal &&
                typeof window.SimplePrivacyModal.showPrivacyModal === "function"
            ) {
                window.SimplePrivacyModal.showPrivacyModal();
            } else {
                console.error("❌ 等待后仍然没有可用的隐私设置界面");
                alert("隐私设置功能暂时不可用，请刷新页面重试。");
            }
        }, 1000);
    };

    // 别名方法
    window.showPrivacyModal = window.showPrivacySettings;

    // Create extension icon when page loads
    // setTimeout(() => {
    //     ExtensionUI.createExtensionIcon();
    // }, 3000);

    // ========================================
    // 原生聊天输入框（Composer）封装 — 稳定选择器 + 全局暴露
    // 目的：所有发送路径统一走 WhatsApp 的真实输入框与发送按钮
    // ========================================
    (function setupNativeComposerBridge() {
        /**
         * 获取底部原生 Composer 的 contenteditable 输入框
         * 使用稳健的语义属性匹配，避免依赖易变 class
         */
        function getComposer() {
            const footer = document.querySelector("footer");
            if (!footer) return null;
            // 优先 data-testid 容器（若存在），再回退到 role=textbox 的 contenteditable
            const scope =
                footer.querySelector(
                    '[data-testid="conversation-compose-box"]'
                ) || footer;
            return scope.querySelector(
                'div[contenteditable="true"][role="textbox"]'
            );
        }

        /**
         * 向原生 Composer 写入纯文本并派发 input 事件
         */
        function setComposerText(text) {
            const el = getComposer();
            if (!el) return false;
            el.focus();
            el.textContent = text || "";
            el.dispatchEvent(
                new InputEvent("input", {
                    bubbles: true,
                    cancelable: true,
                    data: text || "",
                })
            );
            return true;
        }

        /**
         * 点击原生发送按钮（多语言与多形态兼容）
         */
        function clickSend() {
            const footer = document.querySelector("footer");
            if (!footer) return false;
            let btn =
                footer.querySelector('[data-testid="send"]') ||
                footer.querySelector('[aria-label*="Send" i]') ||
                footer.querySelector('[aria-label*="发送"]') ||
                footer.querySelector('[aria-label*="Enviar"]') ||
                footer.querySelector('[data-icon="send"]');
            if (!btn) return false;
            btn.click();
            return true;
        }

        /**
         * 一步发送：写入文本 -> 轻微延迟 -> 点击发送
         */
        async function sendViaNativeComposer(message) {
            if (!setComposerText(message))
                return { ok: false, reason: "composer_not_found" };
            await new Promise((r) => setTimeout(r, 50)); // 让 WA 内部完成解析与上屏
            const ok = clickSend();
            return { ok, reason: ok ? "" : "send_button_not_found" };
        }

        // 暴露到全局，供其他模块直接使用
        window.WAComposer = {
            getComposer,
            setComposerText,
            clickSend,
            sendViaNativeComposer,
        };

        // 便捷别名
        window.sendTextViaComposer = async function (message) {
            return sendViaNativeComposer(message);
        };
    })();

    // ========================================
    // 步骤 1: 优先注入 WA-JS 初始化器到页面上下文
    // 必须在消息监听器之前加载，确保 WPP 对象可用
    // ========================================
    (function injectWAJSInitializer() {
        console.log("");
        console.log(
            "═══════════════════════════════════════════════════════════"
        );
        console.log(
            "%c📦 [Content Script] 注入 WA-JS 初始化器",
            "color: #06d755; font-weight: bold;"
        );
        console.log(
            "═══════════════════════════════════════════════════════════"
        );
        console.log("   优先级: 最高（必须首先执行）");
        console.log("   目标: 初始化 window.WPP");
        console.log(
            "═══════════════════════════════════════════════════════════"
        );
        console.log("");

        const script = document.createElement("script");
        script.id = "wa-js-page-init";
        script.src = chrome.runtime.getURL("js/wa-js-page-init.js");

        script.onload = function () {
            console.log(
                "%c✅ [Content Script] WA-JS 初始化器已注入",
                "color: #00a884; font-weight: bold;"
            );
            console.log("   文件: js/wa-js-page-init.js");
            console.log("   说明: 请等待 WPP 初始化完成");
            console.log("");

            // 监听 WPP 就绪事件
            window.addEventListener("wppReady", function (event) {
                console.log("");
                console.log(
                    "%c📡 [Content Script] WPP 已就绪！",
                    "color: #00a884; font-weight: bold;"
                );

                // 安全访问 event.detail
                if (event.detail) {
                    console.table({
                        版本: event.detail.wpp?.version || "N/A",
                        时间: event.detail.timestamp
                            ? new Date(event.detail.timestamp).toLocaleString()
                            : "N/A",
                    });
                } else {
                    console.log("⚠️ 事件详情为空");
                }

                console.log("");
            });

            // 监听初始化错误
            window.addEventListener("wppError", function (event) {
                console.error("");
                console.error(
                    "❌ [Content Script] WPP 初始化失败:",
                    event.detail?.error || "未知错误"
                );
                console.error("");
            });
        };

        script.onerror = function (error) {
            console.error("");
            console.error("❌ [Content Script] WA-JS 初始化器加载失败:", error);
            console.error("   文件: js/wa-js-page-init.js");
            console.error("");
        };

        // 立即注入（最高优先级）
        const target = document.head || document.documentElement;
        if (target) {
            target.appendChild(script);
            console.log("✅ [Content Script] WA-JS 初始化器脚本已插入");
        } else {
            console.error("❌ [Content Script] 无法插入 WA-JS 初始化器");
        }
    })();

    // ========================================
    // 步骤 2: 注入消息监听器（依赖 WPP）
    // 使用独立文件注入（避免 CSP 和上下文隔离问题）
    // ========================================
    (function injectMessageListenerToPageContext() {
        console.log("");
        console.log(
            "═══════════════════════════════════════════════════════════"
        );
        console.log(
            "%c🚀 [Content Script] 准备注入消息监听器",
            "color: #00a884; font-weight: bold;"
        );
        console.log(
            "═══════════════════════════════════════════════════════════"
        );
        console.log("   时间:", new Date().toLocaleTimeString());
        console.log("   方法: 独立文件注入（message-listener-page.js）");
        console.log("   目标: 页面上下文（可访问 window.WPP）");
        console.log(
            "═══════════════════════════════════════════════════════════"
        );
        console.log("");

        // 使用独立脚本文件注入（推荐，避免 CSP 限制）
        const script = document.createElement("script");
        script.id = "whatsup-message-listener";
        script.src = chrome.runtime.getURL("js/message-listener-page.js");

        script.onload = function () {
            console.log(
                "%c✅ [Content Script] 消息监听器脚本已加载",
                "color: #00a884; font-weight: bold;"
            );
            console.log("   文件: js/message-listener-page.js");
            console.log("   状态: 已注入到页面上下文");
            console.log("   说明: 请等待 5-10 秒让监听器初始化");
            console.log("");

            // 监听页面上下文的状态通知
            window.addEventListener("message", function checkStatus(event) {
                if (event.data && event.data.type === "messageListenerStatus") {
                    console.log("");
                    console.log(
                        "%c📡 [Content Script] 收到页面上下文状态:",
                        "color: #2196f3; font-weight: bold;"
                    );
                    console.table({
                        状态: event.data.status,
                        时间戳: new Date(event.data.timestamp).toLocaleString(),
                        错误: event.data.error || "无",
                    });
                    console.log("");
                }
            });
        };

        script.onerror = function (error) {
            console.error("");
            console.error("❌ [Content Script] 脚本加载失败:", error);
            console.error("   文件: js/message-listener-page.js");
            console.error("   建议: 检查文件是否存在，检查 manifest.json 配置");
            console.error("");
        };

        // 延迟注入，确保 DOM 和其他脚本已准备好
        const injectWhenReady = () => {
            const target = document.head || document.documentElement;

            if (!target) {
                console.warn(
                    "⚠️ [Content Script] DOM 未就绪，延迟100ms后重试..."
                );
                setTimeout(injectWhenReady, 100);
                return;
            }

            try {
                target.appendChild(script);
                console.log("✅ [Content Script] 脚本标签已插入到 DOM");
                console.log("   插入位置:", target.tagName);
                console.log("");
            } catch (e) {
                console.error("❌ [Content Script] 插入脚本失败:", e);
            }
        };

        // 延迟3秒注入，确保 WA-JS 等前置脚本已加载
        console.log("⏰ [Content Script] 将在3秒后注入脚本...");
        setTimeout(injectWhenReady, 3000);
    })();

    // ========================================
    // 步骤 2.5: WUPE 初始化和 in.js 注入
    // ========================================
    (function initWUPE() {
        // 初始化 window.WUPE 对象
        window.WUPE = window.WUPE || {};
        console.log("[WUPE Init] ✅ window.WUPE 对象已初始化");

        // 注入 in.js 脚本
        function injectScript(src, id) {
            try {
                if (!document.getElementById(id)) {
                    const script = document.createElement("script");
                    script.setAttribute("type", "text/javascript");
                    script.setAttribute("src", chrome.runtime.getURL(src));
                    script.setAttribute("id", id);
                    (document.head || document.documentElement).appendChild(
                        script
                    );
                    console.log(`[WUPE Init] ✅ 已注入脚本: ${src}`);
                    return true;
                } else {
                    console.log(`[WUPE Init] ⚠️ 脚本已存在: ${id}`);
                    return false;
                }
            } catch (error) {
                console.error(`[WUPE Init] ❌ 注入脚本失败: ${src}`, error);
                return false;
            }
        }

        // 等待 DOM 加载完成后注入 in.js
        function waitForDOMAndInject() {
            if (document.body) {
                console.log("[WUPE Init] ✅ DOM 已准备好，注入脚本...");

                // 注入递归调试工具（用于诊断问题）
                const debuggerInjected = injectScript(
                    "js/recursion-debugger.js",
                    "wupe-recursion-debugger"
                );
                if (debuggerInjected) {
                    console.log("[WUPE Init] ✅ 递归调试工具注入成功");
                }

                // 注入安全发送器（绕过递归问题）
                const safeSenderInjected = injectScript(
                    "js/safe-sender.js",
                    "wupe-safe-sender"
                );
                if (safeSenderInjected) {
                    console.log("[WUPE Init] ✅ 安全发送器注入成功");
                }

                // 注入 WPP 原始函数恢复工具
                const wppRestoreInjected = injectScript(
                    "js/wpp-original-restore.js",
                    "wupe-wpp-restore"
                );
                if (wppRestoreInjected) {
                    console.log("[WUPE Init] ✅ WPP 恢复工具注入成功");
                }

                // 注入简化发送测试工具
                const simpleTestInjected = injectScript(
                    "js/simple-send-test.js",
                    "wupe-simple-test"
                );
                if (simpleTestInjected) {
                    console.log("[WUPE Init] ✅ 简化测试工具注入成功");
                }

                // 注入快捷消息测试工具
                const quickTestInjected = injectScript(
                    "js/quick-message-test.js",
                    "wupe-quick-test"
                );
                if (quickTestInjected) {
                    console.log("[WUPE Init] ✅ 快捷消息测试工具注入成功");
                }

                // 注入群组工具调试工具
                const toolsDebugInjected = injectScript(
                    "js/tools-for-groups-debug.js",
                    "wupe-tools-debug"
                );
                if (toolsDebugInjected) {
                    console.log("[WUPE Init] ✅ 群组工具调试工具注入成功");
                }

                // 注入联系人导出修复工具
                const contactFixInjected = injectScript(
                    "js/contact-export-fix.js",
                    "wupe-contact-fix"
                );
                if (contactFixInjected) {
                    console.log("[WUPE Init] ✅ 联系人导出修复工具注入成功");
                }

                // 注入主脚本
                const injected = injectScript("js/public/in.js", "wupe-in-js");
                if (injected) {
                    console.log("[WUPE Init] ✅ in.js 注入成功");
                }
            } else {
                console.log("[WUPE Init] ⏳ 等待 DOM 加载...");
                setTimeout(waitForDOMAndInject, 100);
            }
        }

        // 开始等待并注入
        if (document.readyState === "loading") {
            console.log(
                "[WUPE Init] ⏳ 文档正在加载，等待 DOMContentLoaded..."
            );
            document.addEventListener("DOMContentLoaded", waitForDOMAndInject);
        } else {
            console.log("[WUPE Init] ✅ 文档已加载，立即注入");
            waitForDOMAndInject();
        }

        console.log("[WUPE Init] ✅ WUPE 初始化完成");
        console.log("");
    })();

    // ========================================
    // 步骤 3: 快捷消息模板面板（参考原版实现）
    // 在输入框上方显示已保存的消息模板
    // ========================================
    (function initQuickMessagePanel() {
        console.log("");
        console.log(
            "═══════════════════════════════════════════════════════════"
        );
        console.log(
            "%c📋 [Quick Messages] 初始化快捷消息面板",
            "color: #00a884; font-weight: bold;"
        );
        console.log(
            "═══════════════════════════════════════════════════════════"
        );
        console.log("");

        // 全局变量（参考原版）
        let Ba = null; // 存储 msgautosalvas 的字符串
        let TodasAsMsgsQueForamSalvas = []; // 所有保存的消息
        let currentChatId = null; // 当前聊天ID
        let panelCreated = false; // 面板是否已创建
        let isCreatingPanel = false; // 🔒 防止重复创建的锁
        let creatingPanelTimeout = null; // 🔒 超时定时器ID

        // 🔒 超时时间配置（毫秒）
        const PANEL_CREATE_TIMEOUT = 5000; // 5秒超时

        // 🔒 安全的锁释放函数（统一管理锁的释放）
        function releasePanelLock(source = "unknown") {
            if (isCreatingPanel) {
                isCreatingPanel = false;
                // 清除超时定时器
                if (creatingPanelTimeout) {
                    clearTimeout(creatingPanelTimeout);
                    creatingPanelTimeout = null;
                }
                console.log(`[Quick Messages] 🔓 锁已释放 (来源: ${source})`);
            }
        }

        // 🔒 设置锁并启动超时监控
        function acquirePanelLock() {
            // 如果锁已被占用，先尝试清理（可能是之前的操作没有正确释放）
            if (isCreatingPanel) {
                console.warn("[Quick Messages] ⚠️ 锁仍被占用，强制清理并重试");
                releasePanelLock("cleanup");
            }
            isCreatingPanel = true;
            // 启动超时定时器，防止锁永久卡住
            creatingPanelTimeout = setTimeout(() => {
                if (isCreatingPanel) {
                    console.error(`[Quick Messages] ❌ 创建面板超时 (${PANEL_CREATE_TIMEOUT}ms)，强制释放锁`);
                    releasePanelLock("timeout");
                }
            }, PANEL_CREATE_TIMEOUT);
            console.log("[Quick Messages] 🔒 锁已获取");
        }

        // 获取活动聊天的函数（使用 WPP Bridge 跨上下文）
        async function getActiveChat() {
            try {
                console.log(
                    "[Quick Messages] 🔍 开始获取活动聊天（通过 Bridge）..."
                );

                // 🔧 使用正确的全局变量名：WPPBridgeClient（大写）
                if (!window.WPPBridgeClient) {
                    console.error(
                        "[Quick Messages] ❌ WPP Bridge Client 未初始化"
                    );
                    return null;
                }

                // 通过 Bridge 获取活动聊天
                const activeChat = await window.WPPBridgeClient.getActiveChat();

                if (activeChat) {
                    console.log("[Quick Messages] ✅ 成功获取活动聊天");
                    console.log(
                        "[Quick Messages] 📋 聊天ID:",
                        activeChat.chatId
                    );
                    console.log(
                        "[Quick Messages] 📋 聊天名称:",
                        activeChat.name
                    );
                    console.log("[Quick Messages] 📋 完整对象:", activeChat);
                    return activeChat;
                } else {
                    console.warn(
                        "[Quick Messages] ⚠️ 未找到活动聊天（可能没有打开聊天窗口）"
                    );
                    return null;
                }
            } catch (error) {
                console.error("[Quick Messages] 获取活动聊天失败:", error);
                return null;
            }
        }

        // 创建面板的函数（参考原版实现）
        // 🔧 改为异步函数，因为 getActiveChat() 现在是异步的
        async function createPanel() {
            // 🔒 如果正在创建中，直接返回
            if (isCreatingPanel) {
                console.log("[Quick Messages] ⏳ 面板正在创建中，跳过本次调用");
                return;
            }

            // 🔒 使用安全的锁获取函数
            acquirePanelLock();

            try {
                // 查找 footer 元素
                const footerEl =
                    document.querySelector(
                        'footer[data-testid="conversation-compose-box-input"]'
                    ) ||
                    document.querySelector('footer[tabindex="-1"]') ||
                    document.querySelector("#main footer") ||
                    document.querySelector("footer.copyable-area");

                if (!footerEl) {
                    console.log("[Quick Messages] ⚠️ 未找到 footer 元素");
                    releasePanelLock("no-footer");
                    return;
                }

                // 🔧 排除AI助手的聊天测试窗口（早期返回，不输出日志）
                if (
                    footerEl.closest(".chatbot-teste") ||
                    footerEl.closest("#minha_ia")
                ) {
                    releasePanelLock("ai-chat-excluded");
                    return;
                }

                console.log("[Quick Messages] 🚀 尝试创建面板...");
                console.log("[Quick Messages] ✅ 找到 footer 元素:", footerEl);

                // 检查footer内部是否已经有面板
                if (footerEl.querySelector(".msgsalvasrapidasdiv")) {
                    console.log("[Quick Messages] ⚠️ 面板已存在，跳过创建");
                    panelCreated = true;
                    releasePanelLock("panel-existed");
                    return;
                }

                console.log(
                    "[Quick Messages] 📍 footer 的子元素数量:",
                    footerEl.children.length
                );
                console.log(
                    "[Quick Messages] 📍 footer 的第一个子元素:",
                    footerEl.firstElementChild
                );

                // 获取已保存消息（参考消息群发模块的实现）
                console.log("[Quick Messages] 📖 开始加载已保存消息...");

                /**
                 * 获取当前用户ID（与消息群发模块保持一致）
                 */
                function getCurrentUserId() {
                    // 从全局变量获取 WhatsApp 号码
                    if (
                        typeof mEandMe !== "undefined" &&
                        mEandMe !== null &&
                        mEandMe.user &&
                        mEandMe.user !== "0000000000"
                    ) {
                        return mEandMe.user;
                    }
                    // 备用：使用设备ID
                    let deviceId = localStorage.getItem("device_id");
                    if (!deviceId) {
                        deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                        localStorage.setItem("device_id", deviceId);
                    }
                    return deviceId;
                }

                /**
                 * 获取本地存储的消息列表
                 */
                function getLocalSavedMessages() {
                    try {
                        const data = localStorage.getItem(
                            "msgBroadcastSavedMessages"
                        );
                        return data ? JSON.parse(data) : [];
                    } catch (error) {
                        console.error(
                            "[Quick Messages] 获取本地消息失败:",
                            error
                        );
                        return [];
                    }
                }

                /**
                 * 获取已保存消息列表（优先从 API，失败则从本地）
                 */
                async function getSavedMessages() {
                    try {
                        const userId = getCurrentUserId();
                        if (!userId) {
                            console.warn(
                                "[Quick Messages] 无法获取用户ID，使用本地存储"
                            );
                            return getLocalSavedMessages();
                        }

                        console.log(
                            "[Quick Messages] 📡 从 API 获取消息，userId:",
                            userId
                        );

                        const apiUrl =
                            window.API_CONFIG?.endpoints?.savedMessages?.list(
                                userId
                            ) ||
                            `${window.API_CONFIG?.baseURL || "https://test-whatsapp.traneasy.com.cn"}/saved-messages?user_id=${userId}`;

                        const response = await fetch(apiUrl, {
                            method: "GET",
                            headers: {
                                "Content-Type": "application/json",
                            },
                        });

                        const result = await response.json();

                        if (result.success && result.data) {
                            console.log(
                                "[Quick Messages] ✅ 从 API 获取到",
                                result.data.length,
                                "条消息"
                            );
                            // 合并 API 数据和本地数据
                            const apiMessages = result.data.map((msg) => ({
                                ...msg,
                                source: "api",
                            }));
                            const localMessages = getLocalSavedMessages().map(
                                (msg) => ({
                                    ...msg,
                                    source: "local",
                                })
                            );
                            return [...apiMessages, ...localMessages];
                        }
                    } catch (error) {
                        console.warn(
                            "[Quick Messages] API 获取失败，使用本地存储:",
                            error.message
                        );
                    }

                    // API 失败时返回本地数据
                    return getLocalSavedMessages();
                }

                // 获取消息并转换格式
                const messages = await getSavedMessages();
                console.log(
                    "[Quick Messages] 📊 总共获取到",
                    messages.length,
                    "条消息"
                );

                // 转换为快捷消息面板需要的格式
                const allTemplates = messages.map((msg) => ({
                    id: msg.id,
                    name: msg.name,
                    content: msg.content,
                    // 兼容旧格式
                    conteudo: { mensagen: msg.content },
                    timestamp: msg.timestamp || msg.createdAt,
                    source: msg.source,
                }));

                Ba = JSON.stringify(allTemplates);
                TodasAsMsgsQueForamSalvas = allTemplates;

                // 输出合并结果
                if (TodasAsMsgsQueForamSalvas.length === 0) {
                    console.log(
                        "[Quick Messages] ⚠️ 模板数组为空，但仍创建面板以显示定时任务图标"
                    );
                } else {
                    console.log(
                        "[Quick Messages] ✅ 合并后模板总数:",
                        TodasAsMsgsQueForamSalvas.length
                    );
                    console.log(
                        "[Quick Messages] 📋 第一个模板的结构:",
                        TodasAsMsgsQueForamSalvas[0]
                    );
                }

                // 获取活动聊天（异步）
                // 🔧 添加 await，因为 getActiveChat() 现在是异步的
                const ActiveChatAberto = await getActiveChat();
                console.log(
                    "[Quick Messages] 🔍 ActiveChatAberto 对象:",
                    ActiveChatAberto
                );

                // 从 Bridge 返回的对象中提取 chatId
                let chatId = null;

                if (ActiveChatAberto) {
                    // Bridge 返回的对象已经包含 chatId 字段
                    chatId = ActiveChatAberto.chatId;
                    console.log(
                        "[Quick Messages] ✅ 从 Bridge 获取 chatId:",
                        chatId
                    );
                }

                // 如果无法获取 chatId，使用时间戳作为唯一标识
                if (!chatId || chatId === "unknown" || chatId.length < 5) {
                    chatId = "chat_" + Date.now();
                    console.log(
                        "[Quick Messages] ⚠️ 无法获取有效的聊天ID，使用临时ID:",
                        chatId
                    );
                }

                // 记录当前聊天ID（原始格式，用于发送消息）
                currentChatId = chatId;
                console.log("[Quick Messages] 📍 当前聊天ID:", chatId);

                // 🔧 创建安全的 DOM ID（移除特殊字符）
                // 将 @ 和 . 替换为 _，确保 HTML ID 和 jQuery 选择器正常工作
                const safeChatId = chatId
                    .replace(/@/g, "_at_")
                    .replace(/\./g, "_dot_");
                console.log("[Quick Messages] 📍 安全的 DOM ID:", safeChatId);

                // 创建面板 HTML（简洁样式，默认折叠）
                // 🔧 使用 safeChatId 作为 DOM ID，避免特殊字符问题
                // 🎨 支持暗色主题：检测当前主题并应用对应样式
                const isDarkTheme =
                    document.getElementById("temaEscuro") !== null ||
                    localStorage.getItem("blacktheme") === "true";
                const themeStyles = {
                    headerBg: isDarkTheme ? "#2a2f39" : "#f0f2f5",
                    headerBorder: isDarkTheme ? "#3d4452" : "#e9edef",
                    textColor: isDarkTheme ? "#e9edef" : "#54656f",
                    contentBg: isDarkTheme ? "#1f232a" : "#fff",
                    inputBorder: isDarkTheme ? "#3d4452" : "#d1d7db",
                    inputBg: isDarkTheme ? "#2a2f39" : "#fff",
                    inputText: isDarkTheme ? "#e9edef" : "#3b4a54",
                };

                const panelHTML = `<div class="msgsalvasrapidasdiv" style="background: transparent; padding: 0; margin: 0;">
                <div id="div_${safeChatId}" style="display: none;">
                    <div class="progress msgrapidas" style="height: 15px;">
                        <div class="progress-bar progress-bar-striped bg-success progress-bar-animated"
                             id="progress_${safeChatId}"
                             role="progressbar" aria-valuenow="75" aria-valuemin="0" aria-valuemax="100"
                             style="width: 0%;height: 15px;"></div>
                    </div>
                    <center><a href="#" id="cancelar_envio_fluxo_${safeChatId}"
                               class="badge badge-danger mt-3 mb-1">Cancelar envio de fluxo</a></center>
                </div>

                <div id="accordion_${safeChatId}" class="removeaoenviar_${safeChatId}">
                    <div class="card mb-0" style="background: transparent; border: none; border-radius: 0; box-shadow: none;">
                        <div class="card-header quick-msg-header" id="headingTwo_${safeChatId}" style="background: ${themeStyles.headerBg}; border: none; padding: 6px 12px; cursor: pointer; border-bottom: 1px solid ${themeStyles.headerBorder};">
                            <div style="display: flex; align-items: center; justify-content: space-between;">
                                <div style="display: flex; align-items: center; gap: 8px;">
                                    <a id="scheduleMessageBtn_${safeChatId}" href="#" title="定时发送消息"
                                       style="text-decoration: none; color: #00a884; font-size: 16px; display: flex; align-items: center; padding: 2px 6px; border-radius: 4px; transition: background 0.2s;">
                                        <span style="font-size: 14px;">⏰</span>
                                    </a>
                                    ${
                                        TodasAsMsgsQueForamSalvas.length > 0
                                            ? `<a id="toggleCollapse_${safeChatId}" href="#"
                                       aria-expanded="false" aria-controls="collapseTwo_${safeChatId}"
                                       class="quick-msg-toggle"
                                       style="text-decoration: none; color: ${themeStyles.textColor}; font-size: 13px; font-weight: 500; flex: 1; display: flex; align-items: center; gap: 6px;">
                                        <span id="collapseIcon_${safeChatId}" style="transition: transform 0.2s;">▶</span>
                                        <span>💬 快捷消息 (${TodasAsMsgsQueForamSalvas.length})</span>
                                    </a>`
                                            : ""
                                    }
                                </div>
                                ${
                                    TodasAsMsgsQueForamSalvas.length > 0
                                        ? `<div id="procurar_msg_rapida_${safeChatId}" style="display: none;">
                                    <input type="text" class="form-control form-control-sm quick-msg-search" id="filtro-msgs-salvas_${safeChatId}"
                                           placeholder="搜索模板..."
                                           style="height: 28px; font-size: 13px; border: 1px solid ${themeStyles.inputBorder}; border-radius: 8px; padding: 4px 8px; width: 150px; background: ${themeStyles.inputBg}; color: ${themeStyles.inputText};">
                                </div>`
                                        : ""
                                }
                            </div>
                        </div>

                        ${
                            TodasAsMsgsQueForamSalvas.length > 0
                                ? `<div id="collapseTwo_${safeChatId}" class="collapse" aria-labelledby="headingTwo_${safeChatId}"
                             style="display: none; overflow: hidden; transition: all 0.3s ease;">
                            <div class="msgsalvasrapidas quick-msg-content" id="msgsalvasrapidas_${safeChatId}" style="background: ${themeStyles.contentBg}; padding: 8px 12px; border-bottom: 1px solid ${themeStyles.headerBorder};">
                                <div class="row ml-0" style="padding-bottom: 8px;"></div>
                            </div>
                        </div>`
                                : ""
                        }
                    </div>
                </div>
            </div>`;

                // 创建面板DOM元素
                const panelDiv = document.createElement("div");
                panelDiv.innerHTML = panelHTML;
                const panelElement = panelDiv.firstElementChild;

                // 插入面板到footer内部的第一个位置
                // 🔒 FINAL CHECK: 最后检查一次面板是否已经存在（防止并发导致的重复）
                if (footerEl.querySelector(".msgsalvasrapidasdiv")) {
                    console.log("[Quick Messages] ⚠️ 面板已存在(最终检查)，跳过插入");
                    releasePanelLock("final-check-existed");
                    return;
                }

                console.log(
                    "[Quick Messages] 📍 准备插入面板到 footer 内部的第一个位置"
                );
                console.log("[Quick Messages] 📍 footerEl:", footerEl);
                console.log(
                    "[Quick Messages] 📍 footer 的第一个子元素:",
                    footerEl.firstElementChild
                );

                footerEl.insertBefore(panelElement, footerEl.firstElementChild);

                console.log(
                    "[Quick Messages] ✅ 面板已插入到footer内部的第一个位置！"
                );
                console.log(
                    "[Quick Messages] 📍 检查面板是否存在:",
                    document.querySelector(".msgsalvasrapidasdiv")
                );

                // 🔧 检查是否启用了"始终保持快捷消息展开"设置
                const keepQuickMessagesOpen =
                    localStorage.getItem("keepQuickMessagesOpen") === "true";
                if (
                    keepQuickMessagesOpen &&
                    TodasAsMsgsQueForamSalvas.length > 0
                ) {
                    console.log(
                        '[Quick Messages] 🔓 检测到"始终保持展开"设置已启用，自动展开面板'
                    );

                    // 获取折叠面板元素
                    const collapseEl = document.getElementById(
                        "collapseTwo_" + safeChatId
                    );
                    const toggleLink = document.getElementById(
                        "toggleCollapse_" + safeChatId
                    );
                    const collapseIcon = document.getElementById(
                        "collapseIcon_" + safeChatId
                    );
                    const searchBox = document.getElementById(
                        "procurar_msg_rapida_" + safeChatId
                    );

                    if (collapseEl) {
                        // 展开面板
                        collapseEl.classList.add("show");
                        collapseEl.classList.remove("collapse");
                        collapseEl.style.setProperty(
                            "display",
                            "block",
                            "important"
                        );
                        collapseEl.style.setProperty(
                            "height",
                            "auto",
                            "important"
                        );
                        collapseEl.style.setProperty(
                            "visibility",
                            "visible",
                            "important"
                        );
                        collapseEl.style.setProperty(
                            "overflow",
                            "visible",
                            "important"
                        );

                        // 更新切换按钮状态
                        if (toggleLink) {
                            toggleLink.setAttribute("aria-expanded", "true");
                        }

                        // 旋转图标
                        if (collapseIcon) {
                            collapseIcon.style.transform = "rotate(90deg)";
                        }

                        // 显示搜索框
                        if (searchBox) {
                            searchBox.style.display = "block";
                        }

                        console.log("[Quick Messages] ✅ 面板已自动展开");
                    }
                }

                // 🎨 设置 footer 的背景样式（根据主题）
                if (isDarkTheme) {
                    footerEl.style.setProperty(
                        "background",
                        "#2a2f39",
                        "important"
                    );
                    console.log(
                        "[Quick Messages] 🎨 已设置深色主题 footer 背景"
                    );
                } else {
                    footerEl.style.setProperty(
                        "background",
                        "#f0f2f5",
                        "important"
                    );
                    console.log(
                        "[Quick Messages] 🎨 已设置浅色主题 footer 背景"
                    );
                }

                // 生成模板按钮（简洁样式）
                // 🎨 模板按钮的主题样式
                const btnStyles = {
                    bg: isDarkTheme ? "#2f3756" : "#e7f8ee",
                    color: isDarkTheme ? "#7289da" : "#027eb5",
                    border: isDarkTheme ? "#475483" : "#d1f4e0",
                    deleteColor: isDarkTheme ? "#6b6b6b" : "#8696a0",
                };

                for (let f = 0; f < TodasAsMsgsQueForamSalvas.length; f++) {
                    const template = TodasAsMsgsQueForamSalvas[f];

                    // 🔧 创建安全的模板ID（使用索引，避免特殊字符问题）
                    const safeTemplateId = "tmpl_" + f + "_" + safeChatId;

                    // 🔧 使用 safeChatId 作为 DOM ID
                    $("#msgsalvasrapidas_" + safeChatId + " .row").append(
                        '<div class="msgrapidabut" data-template-name="' +
                            encodeURIComponent(template.name) +
                            '" style="display: inline-flex; align-items: center; margin: 3px 4px;">' +
                            '<a href="#" id="send_' +
                            safeTemplateId +
                            '" ' +
                            'class="badge adicionamsgrapida quick-msg-btn" ' +
                            'data-template-index="' +
                            f +
                            '" ' +
                            'style="background: ' +
                            btnStyles.bg +
                            "; color: " +
                            btnStyles.color +
                            "; padding: 5px 10px 5px 10px; font-size: 12px; " +
                            "border-radius: 12px; border: 1px solid " +
                            btnStyles.border +
                            "; margin-right: 18px; " +
                            'text-decoration: none; display: inline-flex; align-items: center; gap: 4px;">' +
                            template.name +
                            "</a>" +
                            '<a href="#" id="del_' +
                            safeTemplateId +
                            '" ' +
                            'class="mdi mdi-close-circle deletamsgrapida quick-msg-delete" ' +
                            'data-template-index="' +
                            f +
                            '" ' +
                            'data-template-name="' +
                            encodeURIComponent(template.name) +
                            '" ' +
                            'style="color: ' +
                            btnStyles.deleteColor +
                            '; font-size: 14px; margin-left: -16px; opacity: 0.6;" ' +
                            'title="删除"></a>' +
                            "</div>"
                    );

                    // 绑定点击事件发送消息（使用现代 API）
                    // 🔧 使用安全的模板ID作为选择器
                    $("#send_" + safeTemplateId).click(
                        { param1: template },
                        async function (event) {
                            event.preventDefault();
                            const item = event.data.param1;

                            console.log(
                                "[Quick Messages] 📤 发送模板:",
                                item.name
                            );
                            console.log(
                                "[Quick Messages] 📄 完整模板对象:",
                                item
                            );

                            try {
                                // 🔧 重新获取当前活动聊天的 ID（避免使用闭包中可能过时的 chatId）
                                // 🔧 添加 await，因为 getActiveChat() 现在是异步的
                                const currentActiveChat = await getActiveChat();
                                console.log(
                                    "[Quick Messages] 🔍 当前活动聊天对象:",
                                    currentActiveChat
                                );

                                let currentChatId = null;

                                if (currentActiveChat) {
                                    // Bridge 返回的对象已经包含 chatId 字段
                                    currentChatId = currentActiveChat.chatId;
                                    console.log(
                                        "[Quick Messages] ✅ 从 Bridge 获取 chatId:",
                                        currentChatId
                                    );
                                }

                                if (
                                    !currentChatId ||
                                    currentChatId.length < 5
                                ) {
                                    throw new Error(
                                        "无法获取当前聊天ID，请确保已打开聊天窗口"
                                    );
                                }

                                console.log(
                                    "[Quick Messages] 📍 当前聊天ID:",
                                    currentChatId
                                );

                                // 兼容两种数据结构：
                                // 1. 旧格式: { name: "xxx", conteudo: { mensagen: "xxx", arquivo64: "...", ... } }
                                // 2. 新格式: { name: "xxx", content: "xxx", id: "...", timestamp: ... }
                                let message = "";

                                if (item.conteudo && item.conteudo.mensagen) {
                                    // 旧格式
                                    message = item.conteudo.mensagen;
                                    console.log(
                                        "[Quick Messages] 📝 使用旧格式数据 (conteudo.mensagen)"
                                    );
                                } else if (item.content) {
                                    // 新格式
                                    message = item.content;
                                    console.log(
                                        "[Quick Messages] 📝 使用新格式数据 (content)"
                                    );
                                } else {
                                    throw new Error(
                                        "模板数据格式错误：找不到消息内容"
                                    );
                                }

                                console.log(
                                    "[Quick Messages] 📄 原始消息内容:",
                                    message
                                );

                                if (!message) {
                                    throw new Error("消息内容为空");
                                }

                                // 格式化 chatId（确保格式正确）
                                let formattedChatId = currentChatId;
                                if (!currentChatId.includes("@")) {
                                    formattedChatId = currentChatId + "@c.us";
                                }
                                console.log(
                                    "[Quick Messages] 📍 格式化后的 chatId:",
                                    formattedChatId
                                );

                                // 获取联系人信息并替换变量
                                try {
                                    console.log(
                                        "[Quick Messages] 🔍 开始获取联系人信息..."
                                    );

                                    let contactName = "";
                                    let contactPushname = "";

                                    // 尝试使用 WPPBridgeClient 获取联系人信息
                                    if (window.WPPBridgeClient) {
                                        try {
                                            const contactInfo =
                                                await window.WPPBridgeClient.getContactInfo(
                                                    formattedChatId
                                                );
                                            contactName =
                                                contactInfo.name || "";
                                            contactPushname =
                                                contactInfo.pushname ||
                                                contactInfo.name ||
                                                "";
                                            console.log(
                                                "[Quick Messages] ✅ 通过 WPPBridgeClient 获取联系人信息:",
                                                {
                                                    name: contactName,
                                                    pushname: contactPushname,
                                                }
                                            );
                                        } catch (bridgeError) {
                                            console.warn(
                                                "[Quick Messages] ⚠️ WPPBridgeClient 获取联系人信息失败:",
                                                bridgeError
                                            );
                                        }
                                    }

                                    // 降级：尝试使用 WUPE.chat.getName
                                    if (
                                        !contactName &&
                                        window.WUPE &&
                                        window.WUPE.chat &&
                                        window.WUPE.chat.getName
                                    ) {
                                        try {
                                            contactName =
                                                window.WUPE.chat.getName(
                                                    formattedChatId
                                                );
                                            contactPushname = window.WUPE.chat
                                                .getRealName
                                                ? window.WUPE.chat.getRealName(
                                                      formattedChatId
                                                  )
                                                : contactName;
                                            console.log(
                                                "[Quick Messages] ✅ 通过 WUPE.chat 获取联系人信息:",
                                                {
                                                    name: contactName,
                                                    pushname: contactPushname,
                                                }
                                            );
                                        } catch (wupeError) {
                                            console.warn(
                                                "[Quick Messages] ⚠️ WUPE.chat 获取联系人信息失败:",
                                                wupeError
                                            );
                                        }
                                    }

                                    // 最后降级：从 chatId 提取号码
                                    if (!contactName) {
                                        contactName = formattedChatId
                                            .replace("@c.us", "")
                                            .replace("@g.us", "");
                                        contactPushname = contactName;
                                        console.log(
                                            "[Quick Messages] ⚠️ 无法获取联系人名称，使用号码:",
                                            contactName
                                        );
                                    }

                                    // 替换变量
                                    console.log(
                                        "[Quick Messages] 🔄 开始替换变量..."
                                    );

                                    // %nc = 联系人名称
                                    if (message.includes("%nc")) {
                                        message = message.replace(
                                            /%nc/g,
                                            contactName
                                        );
                                        console.log(
                                            "[Quick Messages] ✅ 替换 %nc → " +
                                                contactName
                                        );
                                    }

                                    // %nr = 联系人真实名称（pushname）
                                    if (message.includes("%nr")) {
                                        message = message.replace(
                                            /%nr/g,
                                            contactPushname
                                        );
                                        console.log(
                                            "[Quick Messages] ✅ 替换 %nr → " +
                                                contactPushname
                                        );
                                    }

                                    // %sa = 智能问候语
                                    if (message.includes("%sa")) {
                                        const hour = new Date().getHours();
                                        let greeting = "你好";
                                        if (hour < 12) greeting = "早上好";
                                        else if (hour < 18) greeting = "下午好";
                                        else greeting = "晚上好";

                                        message = message.replace(
                                            /%sa/g,
                                            greeting
                                        );
                                        console.log(
                                            "[Quick Messages] ✅ 替换 %sa → " +
                                                greeting
                                        );
                                    }

                                    console.log(
                                        "[Quick Messages] 📄 替换变量后的消息:",
                                        message
                                    );
                                } catch (varError) {
                                    console.warn(
                                        "[Quick Messages] ⚠️ 变量替换失败，使用原始消息:",
                                        varError
                                    );
                                }

                                // 优先使用 WPPBridgeClient（解决上下文隔离问题）
                                if (window.WPPBridgeClient) {
                                    console.log(
                                        "[Quick Messages] 🚀 使用 WPPBridgeClient.sendTextMessage 直接发送"
                                    );

                                    try {
                                        const result =
                                            await window.WPPBridgeClient.sendTextMessage(
                                                formattedChatId,
                                                message
                                            );
                                        // 🔧 修复：使用正确的 toastr 引用
                                        if (typeof toastr !== "undefined") {
                                            toastr.success("✅ 消息已发送");
                                        } else {
                                            console.log("✅ 消息已发送");
                                        }
                                        console.log(
                                            "[Quick Messages] ✅ 发送成功:",
                                            result
                                        );
                                    } catch (bridgeError) {
                                        console.warn(
                                            "[Quick Messages] ⚠️ WPPBridgeClient 发送失败，尝试降级:",
                                            bridgeError
                                        );
                                        throw bridgeError; // 抛出错误以触发降级
                                    }
                                }
                                // 降级到 ReplySender（自动回复模块使用的发送器）
                                else if (window.ReplySender) {
                                    console.log(
                                        "[Quick Messages] 🚀 使用 ReplySender 直接发送"
                                    );

                                    const sender = new window.ReplySender();
                                    await sender.send({
                                        chatId: formattedChatId,
                                        text: message,
                                        quoteMessageId: null,
                                        mentions: [],
                                        simulateTyping: false, // 不模拟输入（快速发送）
                                    });

                                    // 🔧 修复：使用正确的 toastr 引用
                                    if (typeof toastr !== "undefined") {
                                        toastr.success("✅ 消息已发送");
                                    } else {
                                        console.log("✅ 消息已发送");
                                    }
                                    console.log("[Quick Messages] ✅ 发送成功");
                                }
                                // 最后降级到 WAComposer（填充输入框 + 点击发送）
                                else if (
                                    window.WAComposer &&
                                    window.WAComposer.sendViaNativeComposer
                                ) {
                                    console.log(
                                        "[Quick Messages] ⚠️ 降级使用 WAComposer（填充输入框）"
                                    );

                                    const result =
                                        await window.WAComposer.sendViaNativeComposer(
                                            message
                                        );
                                    if (result.ok) {
                                        // 🔧 修复：使用正确的 toastr 引用
                                        if (typeof toastr !== "undefined") {
                                            toastr.success("✅ 消息已发送");
                                        } else {
                                            console.log("✅ 消息已发送");
                                        }
                                        console.log(
                                            "[Quick Messages] ✅ 发送成功"
                                        );
                                    } else {
                                        throw new Error(
                                            result.reason || "发送失败"
                                        );
                                    }
                                } else {
                                    throw new Error(
                                        "没有可用的发送 API，请确保 WhatsApp Web 已完全加载"
                                    );
                                }
                            } catch (error) {
                                console.error(
                                    "[Quick Messages] ❌ 发送失败:",
                                    error
                                );
                                // 🔧 修复：使用正确的 toastr 引用
                                if (typeof toastr !== "undefined") {
                                    toastr.error(
                                        "❌ 发送失败: " + error.message
                                    );
                                } else {
                                    console.error(
                                        "❌ 发送失败: " + error.message
                                    );
                                }
                            }
                        }
                    );

                    // 绑定删除事件（参考原版 23043-23045 行）
                    // 🔧 使用安全的模板ID作为选择器
                    // 保存模板索引用于删除
                    $("#del_" + safeTemplateId).click(
                        {
                            param1: template.name,
                            param2: safeTemplateId,
                            param3: f,
                        },
                        function (event) {
                            event.preventDefault();
                            event.stopPropagation();
                            const templateName = event.data.param1;
                            const templateId = event.data.param2;
                            const templateIndex = event.data.param3;

                            console.log(
                                "[Quick Messages] 🗑️ 准备删除模板:",
                                templateName,
                                "索引:",
                                templateIndex
                            );

                            window.Swal.fire({
                                title: '确定删除模板 "' + templateName + '"?',
                                text: "删除后无法恢复",
                                icon: "warning",
                                showCancelButton: true,
                                confirmButtonText: "删除",
                                cancelButtonText: "取消",
                                confirmButtonColor: "#d33",
                                cancelButtonColor: "#3085d6",
                            }).then(function (result) {
                                console.log(
                                    "[Quick Messages] 🗑️ Swal 结果:",
                                    result
                                );
                                if (result.isConfirmed) {
                                    console.log(
                                        "[Quick Messages] 🗑️ 确认删除模板:",
                                        templateName
                                    );

                                    // 重新从 localStorage 读取最新数据
                                    // 🔧 修复：使用正确的 localStorage key (msgBroadcast_templates)
                                    let currentBa = localStorage.getItem(
                                        "msgBroadcast_templates"
                                    );
                                    let currentTemplates = currentBa
                                        ? JSON.parse(currentBa)
                                        : [];

                                    console.log(
                                        "[Quick Messages] 📋 当前模板列表:",
                                        currentTemplates.map((t) => t.name)
                                    );

                                    // 查找并删除模板 - 使用多种匹配方式
                                    let deleted = false;
                                    let deleteIndex = -1;

                                    // 方法1: 精确匹配名称
                                    for (
                                        let i = 0;
                                        i < currentTemplates.length;
                                        i++
                                    ) {
                                        if (
                                            currentTemplates[i].name ===
                                            templateName
                                        ) {
                                            deleteIndex = i;
                                            break;
                                        }
                                    }

                                    // 方法2: 如果精确匹配失败，尝试解码后匹配
                                    if (deleteIndex === -1) {
                                        const decodedName =
                                            decodeURIComponent(templateName);
                                        for (
                                            let i = 0;
                                            i < currentTemplates.length;
                                            i++
                                        ) {
                                            if (
                                                currentTemplates[i].name ===
                                                decodedName
                                            ) {
                                                deleteIndex = i;
                                                break;
                                            }
                                        }
                                    }

                                    // 方法3: 如果还是失败，使用原始索引（如果有效）
                                    if (
                                        deleteIndex === -1 &&
                                        templateIndex >= 0 &&
                                        templateIndex < currentTemplates.length
                                    ) {
                                        // 验证索引位置的模板名称是否相似
                                        const tmplAtIndex =
                                            currentTemplates[templateIndex];
                                        if (
                                            tmplAtIndex &&
                                            (tmplAtIndex.name ===
                                                templateName ||
                                                tmplAtIndex.name ===
                                                    decodeURIComponent(
                                                        templateName
                                                    ))
                                        ) {
                                            deleteIndex = templateIndex;
                                        }
                                    }

                                    if (deleteIndex !== -1) {
                                        const deletedTemplate =
                                            currentTemplates[deleteIndex];
                                        currentTemplates.splice(deleteIndex, 1);
                                        deleted = true;
                                        console.log(
                                            "[Quick Messages] ✅ 模板已从数组中删除, 索引:",
                                            deleteIndex,
                                            "名称:",
                                            deletedTemplate.name
                                        );
                                    }

                                    if (deleted) {
                                        // 保存到 localStorage
                                        // 🔧 修复：使用正确的 localStorage key (msgBroadcast_templates)
                                        const newBa =
                                            JSON.stringify(currentTemplates);
                                        localStorage.setItem(
                                            "msgBroadcast_templates",
                                            newBa
                                        );

                                        // 更新全局变量
                                        Ba = newBa;
                                        TodasAsMsgsQueForamSalvas =
                                            currentTemplates;

                                        // 只移除被删除的模板按钮，而不是整个面板
                                        const buttonToRemove = $(
                                            "#send_" + templateId
                                        ).closest(".msgrapidabut");
                                        if (buttonToRemove.length) {
                                            buttonToRemove.remove();
                                            console.log(
                                                "[Quick Messages] ✅ 模板按钮已从DOM中移除"
                                            );
                                        }

                                        // 更新模板计数
                                        const countSpan = $(
                                            ".msgsalvasrapidasdiv span:contains('快捷消息')"
                                        );
                                        if (countSpan.length) {
                                            countSpan.text(
                                                "💬 快捷消息 (" +
                                                    currentTemplates.length +
                                                    ")"
                                            );
                                        }

                                        window.toastr.success(
                                            '模板 "' + templateName + '" 已删除'
                                        );
                                    } else {
                                        console.warn(
                                            "[Quick Messages] ⚠️ 未找到要删除的模板:",
                                            templateName
                                        );
                                        console.warn(
                                            "[Quick Messages] 📋 可用模板:",
                                            currentTemplates.map((t) => t.name)
                                        );
                                        window.toastr.warning(
                                            "未找到要删除的模板"
                                        );
                                    }
                                }
                            });
                        }
                    );
                }

                // 搜索功能
                // 🔧 使用 safeChatId
                const searchInput = document.getElementById(
                    "filtro-msgs-salvas_" + safeChatId
                );
                if (searchInput) {
                    searchInput.addEventListener("input", function () {
                        const searchTerm = searchInput.value.toLowerCase();
                        const templateButtons = document.querySelectorAll(
                            "#msgsalvasrapidas_" + safeChatId + " .msgrapidabut"
                        );
                        templateButtons.forEach(function (button) {
                            const buttonText = button.textContent.toLowerCase();
                            if (buttonText.includes(searchTerm)) {
                                button.style.display = "inline-flex";
                            } else {
                                button.style.display = "none";
                            }
                        });
                    });
                }

                // 原生 JavaScript 实现的 collapse 功能（不依赖 Bootstrap JS）
                // 🔧 使用 safeChatId
                const toggleBtn = document.getElementById(
                    "toggleCollapse_" + safeChatId
                );
                const collapseDiv = document.getElementById(
                    "collapseTwo_" + safeChatId
                );
                const collapseIcon = document.getElementById(
                    "collapseIcon_" + safeChatId
                );
                const searchBox = document.getElementById(
                    "procurar_msg_rapida_" + safeChatId
                );

                if (toggleBtn && collapseDiv && collapseIcon) {
                    // 🔧 检查是否启用了"始终保持展开"设置来决定初始状态
                    let isExpanded =
                        localStorage.getItem("keepQuickMessagesOpen") ===
                        "true";

                    toggleBtn.addEventListener("click", function (e) {
                        e.preventDefault();
                        e.stopPropagation();

                        // 🔧 如果启用了"始终保持展开"，阻止折叠操作
                        const keepOpen =
                            localStorage.getItem("keepQuickMessagesOpen") ===
                            "true";
                        if (keepOpen && isExpanded) {
                            console.log(
                                '[Quick Messages] 🔒 "始终保持展开"已启用，阻止折叠'
                            );
                            return;
                        }

                        isExpanded = !isExpanded;

                        if (isExpanded) {
                            // 展开
                            collapseDiv.style.display = "block";
                            collapseIcon.style.transform = "rotate(90deg)";
                            toggleBtn.setAttribute("aria-expanded", "true");

                            // 显示搜索框（淡入效果）
                            if (searchBox) {
                                searchBox.style.display = "block";
                                searchBox.style.opacity = "0";
                                setTimeout(() => {
                                    searchBox.style.transition = "opacity 0.2s";
                                    searchBox.style.opacity = "1";
                                }, 10);
                            }

                            console.log("[Quick Messages] 📂 面板已展开");
                        } else {
                            // 折叠
                            collapseDiv.style.display = "none";
                            collapseIcon.style.transform = "rotate(0deg)";
                            toggleBtn.setAttribute("aria-expanded", "false");

                            // 隐藏搜索框（淡出效果）
                            if (searchBox) {
                                searchBox.style.transition = "opacity 0.2s";
                                searchBox.style.opacity = "0";
                                setTimeout(() => {
                                    searchBox.style.display = "none";
                                }, 200);
                            }

                            // 清空搜索框
                            if (searchInput) {
                                searchInput.value = "";
                                // 重置所有按钮显示
                                // 🔧 使用 safeChatId
                                const templateButtons =
                                    document.querySelectorAll(
                                        "#msgsalvasrapidas_" +
                                            safeChatId +
                                            " .msgrapidabut"
                                    );
                                templateButtons.forEach(function (button) {
                                    button.style.display = "inline-flex";
                                });
                            }

                            console.log("[Quick Messages] 📁 面板已折叠");
                        }
                    });

                    console.log(
                        "[Quick Messages] ✅ Collapse 功能已初始化（原生实现）"
                    );
                } else {
                    console.error(
                        "[Quick Messages] ❌ 无法初始化 collapse 功能，元素未找到:",
                        {
                            toggleBtn: !!toggleBtn,
                            collapseDiv: !!collapseDiv,
                            collapseIcon: !!collapseIcon,
                        }
                    );
                }

                // 默认折叠状态，隐藏搜索框
                if (searchBox) searchBox.style.display = "none";
                // 🔧 使用 safeChatId
                const msgsalvasrapidas = document.getElementById(
                    "msgsalvasrapidas_" + safeChatId
                );
                if (msgsalvasrapidas) msgsalvasrapidas.style.display = "block";

                // 🔧 绑定定时发送按钮事件
                const scheduleBtn = document.getElementById(
                    "scheduleMessageBtn_" + safeChatId
                );
                if (scheduleBtn) {
                    scheduleBtn.addEventListener("click", function (e) {
                        e.preventDefault();
                        e.stopPropagation();
                        console.log(
                            "[Quick Messages] ⏰ 打开定时发送弹窗, chatId:",
                            chatId
                        );
                        showScheduleMessageModal(chatId);
                    });
                    console.log("[Quick Messages] ✅ 定时发送按钮事件已绑定");
                }

                panelCreated = true;
                console.log("[Quick Messages] ✅ 快捷消息面板创建完成");
            } catch (error) {
                console.error("[Quick Messages] 创建面板错误:", error);
            } finally {
                // 🔒 使用安全的锁释放函数
                releasePanelLock("finally");
            }
        }

        // 移除面板的函数
        function removePanel() {
            try {
                // 🎨 移除面板前，先恢复 footer 的背景样式
                const footerEl =
                    document.querySelector(
                        'footer[data-testid="conversation-compose-box-input"]'
                    ) ||
                    document.querySelector('footer[tabindex="-1"]') ||
                    document.querySelector("#main footer") ||
                    document.querySelector("footer.copyable-area");
                if (footerEl) {
                    footerEl.style.removeProperty("background");
                    console.log("[Quick Messages] 🎨 已恢复 footer 背景样式");
                }

                $(".msgsalvasrapidasdiv").remove();
                panelCreated = false;
                currentChatId = null;
                console.log("[Quick Messages] 面板已移除");
            } catch (error) {
                console.error("[Quick Messages] 移除面板错误:", error);
            }
        }

        // 🔧 定时发送弹窗函数
        async function showScheduleMessageModal(chatId) {
            console.log(
                "[Schedule Message] ⏰ 显示定时发送弹窗, chatId:",
                chatId
            );

            try {
                // 获取联系人信息
                let contactName = chatId;
                let contactPhone = chatId
                    .replace("@c.us", "")
                    .replace("@g.us", "");
                let contactAvatar = "";

                if (window.WPPBridgeClient) {
                    try {
                        const contactInfo =
                            await window.WPPBridgeClient.getContactInfo(chatId);
                        contactName =
                            contactInfo.name ||
                            contactInfo.pushname ||
                            contactPhone;
                        contactAvatar = contactInfo.profilePicThumb || "";
                        contactPhone = contactInfo.phoneNumber || contactPhone;
                        console.log(
                            "[Schedule Message] 联系人信息:",
                            contactInfo
                        );
                    } catch (e) {
                        console.warn(
                            "[Schedule Message] 获取联系人信息失败:",
                            e
                        );
                    }
                }

                // 获取当前时间，设置默认值为5分钟后（使用本地时间）
                const now = new Date();
                now.setMinutes(now.getMinutes() + 5);
                // 使用本地时间格式，避免 toISOString() 返回 UTC 时间
                const year = now.getFullYear();
                const month = String(now.getMonth() + 1).padStart(2, "0");
                const day = String(now.getDate()).padStart(2, "0");
                const hours = String(now.getHours()).padStart(2, "0");
                const minutes = String(now.getMinutes()).padStart(2, "0");
                const defaultDateTime = `${year}-${month}-${day}T${hours}:${minutes}`;

                // 使用 Swal 显示弹窗 - 参考发布状态页面的UI设计风格
                const { value: formValues } = await window.Swal.fire({
                    title: "",
                    html: `
                    <style>
                        .schedule-msg-modal { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
                        .schedule-msg-header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; }
                        .schedule-msg-header h3 { margin: 0; font-size: 16px; font-weight: 600; display: flex; align-items: center; gap: 10px; }
                        .schedule-msg-header .close-btn { background: none; border: none; color: white; font-size: 24px; cursor: pointer; opacity: 0.8; transition: opacity 0.2s; padding: 0; line-height: 1; }
                        .schedule-msg-header .close-btn:hover { opacity: 1; }
                        .schedule-msg-body { padding: 20px; background: #f8f9fa; }
                        .schedule-msg-card { background: white; border-radius: 8px; padding: 16px; margin-bottom: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
                        .schedule-msg-label { font-size: 13px; color: #666; margin-bottom: 8px; display: block; }
                        .schedule-msg-input { width: 100%; padding: 12px; border: 1px solid #e0e0e0; border-radius: 6px; font-size: 14px; box-sizing: border-box; outline: none; transition: border-color 0.2s; }
                        .schedule-msg-input:focus { border-color: #667eea; }
                        .schedule-msg-textarea { width: 100%; padding: 12px; border: 1px solid #e0e0e0; border-radius: 6px; font-size: 14px; min-height: 100px; resize: vertical; box-sizing: border-box; font-family: inherit; outline: none; transition: border-color 0.2s; }
                        .schedule-msg-textarea:focus { border-color: #667eea; }
                        .schedule-msg-emoji-row { display: flex; align-items: center; gap: 8px; margin-top: 8px; padding-top: 8px; border-top: 1px dashed #eee; }
                        .schedule-msg-emoji-btn { font-size: 20px; cursor: pointer; padding: 4px 8px; border-radius: 4px; transition: background 0.2s; }
                        .schedule-msg-emoji-btn:hover { background: #f0f0f0; }
                        .schedule-msg-vars { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
                        .schedule-msg-var { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 6px 14px; font-size: 12px; border-radius: 20px; cursor: pointer; transition: transform 0.2s, box-shadow 0.2s; }
                        .schedule-msg-var:hover { transform: translateY(-1px); box-shadow: 0 2px 8px rgba(102, 126, 234, 0.4); }
                        .schedule-msg-contact { display: flex; align-items: center; gap: 12px; padding: 12px; background: #f8f9fa; border-radius: 6px; margin-top: 16px; }
                        .schedule-msg-avatar { width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); display: flex; align-items: center; justify-content: center; color: white; font-size: 18px; overflow: hidden; }
                        .schedule-msg-avatar img { width: 100%; height: 100%; object-fit: cover; }
                        .schedule-msg-contact-info { flex: 1; }
                        .schedule-msg-contact-name { font-size: 14px; font-weight: 500; color: #333; }
                        .schedule-msg-contact-phone { font-size: 12px; color: #888; }
                        .schedule-msg-footer { padding: 16px 20px; background: white; border-top: 1px solid #eee; display: flex; justify-content: flex-end; gap: 12px; }
                        .schedule-msg-btn { padding: 10px 24px; border-radius: 6px; font-size: 14px; font-weight: 500; cursor: pointer; transition: all 0.2s; display: flex; align-items: center; gap: 6px; }
                        .schedule-msg-btn-cancel { background: #f0f0f0; border: none; color: #666; }
                        .schedule-msg-btn-cancel:hover { background: #e0e0e0; }
                        .schedule-msg-btn-submit { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border: none; color: white; }
                        .schedule-msg-btn-submit:hover { box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4); transform: translateY(-1px); }
                    </style>
                    <div class="schedule-msg-modal">
                        <!-- 头部 -->
                        <div class="schedule-msg-header">
                            <h3><i class="mdi mdi-clock-outline" style="font-size: 22px;"></i> 定时发送消息</h3>
                            <button type="button" class="close-btn" id="scheduleCloseBtn">×</button>
                        </div>
                        
                        <!-- 主体 -->
                        <div class="schedule-msg-body">
                            <!-- 时间选择卡片 -->
                            <div class="schedule-msg-card">
                                <label class="schedule-msg-label">📅 预约日期和时间</label>
                                <input type="datetime-local" id="scheduleDateTime" class="schedule-msg-input" value="${defaultDateTime}">
                            </div>
                            
                            <!-- 消息输入卡片 -->
                            <div class="schedule-msg-card">
                                <label class="schedule-msg-label">💬 消息内容</label>
                                <textarea id="scheduleMessage" class="schedule-msg-textarea" placeholder="输入要发送的消息..."></textarea>
                                <div class="schedule-msg-emoji-row">
                                    <span class="schedule-msg-emoji-btn" id="scheduleEmojiBtn" title="插入表情">😊</span>
                                    <span style="color: #999; font-size: 12px;">点击插入表情</span>
                                </div>
                                <div class="schedule-msg-vars">
                                    <span class="schedule-msg-var schedule-var-tag" data-var="%nc">👤 联系人名称</span>
                                    <span class="schedule-msg-var schedule-var-tag" data-var="%nr">📝 真实姓名</span>
                                    <span class="schedule-msg-var schedule-var-tag" data-var="%sa">👋 问候语</span>
                                </div>
                            </div>
                            
                            <!-- 联系人信息 -->
                            <div class="schedule-msg-contact">
                                <div class="schedule-msg-avatar">
                                    ${contactAvatar ? `<img src="${contactAvatar}">` : "👤"}
                                </div>
                                <div class="schedule-msg-contact-info">
                                    <div class="schedule-msg-contact-name">${contactName}</div>
                                    <div class="schedule-msg-contact-phone">📞 +${contactPhone}</div>
                                </div>
                            </div>
                        </div>
                        
                        <!-- 底部按钮 -->
                        <div class="schedule-msg-footer">
                            <button type="button" class="schedule-msg-btn schedule-msg-btn-cancel" id="scheduleCancelBtn">
                                <span>×</span> 关闭
                            </button>
                            <button type="button" class="schedule-msg-btn schedule-msg-btn-submit" id="scheduleSubmitBtn">
                                <span>▶</span> 发送
                            </button>
                        </div>
                    </div>
                `,
                    showCancelButton: false,
                    showConfirmButton: false,
                    showCloseButton: false,
                    width: "500px",
                    padding: "0",
                    background: "#ffffff",
                    customClass: {
                        popup: "schedule-modal-popup",
                        confirmButton: "schedule-modal-confirm-btn",
                        cancelButton: "schedule-modal-cancel-btn",
                        actions: "schedule-modal-actions",
                    },
                    didOpen: (popup) => {
                        // 添加额外样式
                        const existingStyle = document.getElementById(
                            "schedule-modal-styles"
                        );
                        if (!existingStyle) {
                            const style = document.createElement("style");
                            style.id = "schedule-modal-styles";
                            style.textContent = `
                            .schedule-modal-popup {
                                border-radius: 12px !important;
                                box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2) !important;
                                overflow: hidden !important;
                                padding: 0 !important;
                            }
                            .schedule-modal-popup .swal2-title {
                                display: none !important;
                            }
                            .schedule-modal-popup .swal2-html-container {
                                margin: 0 !important;
                                padding: 0 !important;
                            }
                            .schedule-modal-popup .swal2-actions {
                                display: none !important;
                            }
                            .schedule-modal-popup .swal2-close {
                                display: none !important;
                            }
                            #scheduleSubmitBtn:hover {
                                color: #008f6c !important;
                            }
                            #scheduleCancelBtn:hover {
                                color: #333 !important;
                            }
                            .schedule-var-tag:hover {
                                background: #bbdefb !important;
                            }
                        `;
                            document.head.appendChild(style);
                        }

                        // 绑定变量按钮点击事件
                        document
                            .querySelectorAll(".schedule-var-tag")
                            .forEach((btn) => {
                                btn.addEventListener("click", function () {
                                    const varText =
                                        this.getAttribute("data-var");
                                    const textarea =
                                        document.getElementById(
                                            "scheduleMessage"
                                        );
                                    if (textarea) {
                                        const start = textarea.selectionStart;
                                        const end = textarea.selectionEnd;
                                        const text = textarea.value;
                                        textarea.value =
                                            text.substring(0, start) +
                                            varText +
                                            text.substring(end);
                                        textarea.focus();
                                        textarea.selectionStart =
                                            textarea.selectionEnd =
                                                start + varText.length;
                                    }
                                });
                            });

                        // 绑定表情按钮点击事件
                        const emojiBtn =
                            document.getElementById("scheduleEmojiBtn");
                        if (emojiBtn) {
                            emojiBtn.addEventListener("click", function (e) {
                                e.stopPropagation();

                                // 检查是否已存在表情面板
                                let emojiPanel =
                                    document.getElementById(
                                        "scheduleEmojiPanel"
                                    );
                                if (emojiPanel) {
                                    emojiPanel.remove();
                                    return;
                                }

                                // 创建表情选择器面板
                                const emojiCategories = {
                                    "😊 常用": [
                                        "😊",
                                        "😄",
                                        "😃",
                                        "😀",
                                        "😁",
                                        "😆",
                                        "😅",
                                        "🤣",
                                        "😂",
                                        "🙂",
                                        "😉",
                                        "😍",
                                        "🥰",
                                        "😘",
                                        "😗",
                                        "😙",
                                        "😚",
                                        "🤗",
                                        "🤩",
                                        "🥳",
                                    ],
                                    "👍 手势": [
                                        "👍",
                                        "👎",
                                        "👌",
                                        "✌️",
                                        "🤞",
                                        "🤟",
                                        "🤘",
                                        "🤙",
                                        "👋",
                                        "🤚",
                                        "🖐️",
                                        "✋",
                                        "🖖",
                                        "👏",
                                        "🙌",
                                        "🤝",
                                        "🙏",
                                        "💪",
                                        "🤳",
                                        "👊",
                                    ],
                                    "❤️ 爱心": [
                                        "❤️",
                                        "🧡",
                                        "💛",
                                        "💚",
                                        "💙",
                                        "💜",
                                        "🖤",
                                        "🤍",
                                        "🤎",
                                        "💔",
                                        "❣️",
                                        "💕",
                                        "💞",
                                        "💓",
                                        "💗",
                                        "💖",
                                        "💘",
                                        "💝",
                                        "💟",
                                        "♥️",
                                    ],
                                    "🎉 庆祝": [
                                        "🎉",
                                        "🎊",
                                        "🎈",
                                        "🎁",
                                        "🎀",
                                        "🎄",
                                        "🎃",
                                        "🎂",
                                        "🍰",
                                        "🧁",
                                        "🥂",
                                        "🍾",
                                        "🏆",
                                        "🥇",
                                        "🎯",
                                        "🎮",
                                        "🎲",
                                        "🎭",
                                        "🎪",
                                        "🎬",
                                    ],
                                    "🌟 自然": [
                                        "🌟",
                                        "⭐",
                                        "✨",
                                        "💫",
                                        "🌙",
                                        "☀️",
                                        "🌈",
                                        "☁️",
                                        "⛅",
                                        "🌤️",
                                        "🌸",
                                        "🌺",
                                        "🌻",
                                        "🌹",
                                        "🌷",
                                        "💐",
                                        "🍀",
                                        "🌿",
                                        "🌴",
                                        "🌵",
                                    ],
                                    "🔥 符号": [
                                        "🔥",
                                        "💯",
                                        "✅",
                                        "❌",
                                        "⭕",
                                        "❗",
                                        "❓",
                                        "💡",
                                        "🔔",
                                        "📌",
                                        "📍",
                                        "🎵",
                                        "🎶",
                                        "💬",
                                        "💭",
                                        "🗯️",
                                        "⚡",
                                        "💥",
                                        "💢",
                                        "💤",
                                    ],
                                };

                                emojiPanel = document.createElement("div");
                                emojiPanel.id = "scheduleEmojiPanel";
                                emojiPanel.style.cssText = `
                                position: absolute;
                                bottom: 100%;
                                left: 0;
                                background: white;
                                border: 1px solid #e0e0e0;
                                border-radius: 12px;
                                box-shadow: 0 4px 20px rgba(0,0,0,0.15);
                                padding: 12px;
                                z-index: 10000;
                                width: 320px;
                                max-height: 300px;
                                overflow-y: auto;
                                margin-bottom: 8px;
                            `;

                                let panelHTML = "";
                                for (const [category, emojis] of Object.entries(
                                    emojiCategories
                                )) {
                                    panelHTML += `
                                    <div style="margin-bottom: 10px;">
                                        <div style="font-size: 12px; color: #666; margin-bottom: 6px; font-weight: 500;">${category}</div>
                                        <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                                            ${emojis
                                                .map(
                                                    (emoji) => `
                                                <span class="schedule-emoji-item" style="
                                                    font-size: 20px;
                                                    cursor: pointer;
                                                    padding: 4px;
                                                    border-radius: 6px;
                                                    transition: background 0.2s;
                                                    display: inline-flex;
                                                    align-items: center;
                                                    justify-content: center;
                                                    width: 32px;
                                                    height: 32px;
                                                " data-emoji="${emoji}">${emoji}</span>
                                            `
                                                )
                                                .join("")}
                                        </div>
                                    </div>
                                `;
                                }

                                emojiPanel.innerHTML = panelHTML;

                                // 添加hover效果样式
                                const style = document.createElement("style");
                                style.textContent = `
                                .schedule-emoji-item:hover {
                                    background: #f0f0f0 !important;
                                    transform: scale(1.2);
                                }
                            `;
                                emojiPanel.appendChild(style);

                                // 将面板添加到表情按钮的父元素
                                const emojiRow = emojiBtn.closest(
                                    ".schedule-msg-emoji-row"
                                );
                                if (emojiRow) {
                                    emojiRow.style.position = "relative";
                                    emojiRow.appendChild(emojiPanel);
                                }

                                // 绑定表情点击事件
                                emojiPanel
                                    .querySelectorAll(".schedule-emoji-item")
                                    .forEach((item) => {
                                        item.addEventListener(
                                            "click",
                                            function (ev) {
                                                ev.stopPropagation();
                                                const emoji =
                                                    this.getAttribute(
                                                        "data-emoji"
                                                    );
                                                const textarea =
                                                    document.getElementById(
                                                        "scheduleMessage"
                                                    );
                                                if (textarea && emoji) {
                                                    const start =
                                                        textarea.selectionStart;
                                                    const text = textarea.value;
                                                    textarea.value =
                                                        text.substring(
                                                            0,
                                                            start
                                                        ) +
                                                        emoji +
                                                        text.substring(start);
                                                    textarea.focus();
                                                    textarea.selectionStart =
                                                        textarea.selectionEnd =
                                                            start +
                                                            emoji.length;
                                                }
                                                // 点击表情后关闭面板
                                                emojiPanel.remove();
                                            }
                                        );
                                    });

                                // 点击其他地方关闭面板
                                setTimeout(() => {
                                    document.addEventListener(
                                        "click",
                                        function closePanel(ev) {
                                            if (
                                                !emojiPanel.contains(
                                                    ev.target
                                                ) &&
                                                ev.target !== emojiBtn
                                            ) {
                                                emojiPanel.remove();
                                                document.removeEventListener(
                                                    "click",
                                                    closePanel
                                                );
                                            }
                                        }
                                    );
                                }, 100);
                            });
                        }

                        // 绑定定时发送按钮
                        const submitBtn =
                            document.getElementById("scheduleSubmitBtn");
                        if (submitBtn) {
                            submitBtn.addEventListener(
                                "click",
                                async function () {
                                    const dateTime =
                                        document.getElementById(
                                            "scheduleDateTime"
                                        ).value;
                                    const message = document
                                        .getElementById("scheduleMessage")
                                        .value.trim();

                                    if (!message) {
                                        window.toastr.warning("请输入消息内容");
                                        return;
                                    }

                                    const scheduledTime = dateTime
                                        ? new Date(dateTime)
                                        : null;
                                    const now = new Date();

                                    // 判断是立即发送还是定时发送
                                    if (
                                        !scheduledTime ||
                                        scheduledTime <= now
                                    ) {
                                        // ========== 立即发送 ==========
                                        console.log(
                                            "[Schedule Message] 📤 立即发送消息..."
                                        );

                                        // 禁用按钮，显示发送中状态
                                        submitBtn.disabled = true;
                                        submitBtn.innerHTML =
                                            '<span class="mdi mdi-loading mdi-spin"></span> 发送中...';

                                        try {
                                            // 替换变量
                                            let finalMessage = message;

                                            // 获取联系人信息用于变量替换
                                            if (window.WPPBridgeClient) {
                                                try {
                                                    const info =
                                                        await window.WPPBridgeClient.getContactInfo(
                                                            chatId
                                                        );
                                                    finalMessage = finalMessage
                                                        .replace(
                                                            /%nc/g,
                                                            info.name ||
                                                                info.pushname ||
                                                                ""
                                                        )
                                                        .replace(
                                                            /%nr/g,
                                                            info.pushname ||
                                                                info.name ||
                                                                ""
                                                        )
                                                        .replace(
                                                            /%sa/g,
                                                            getGreeting()
                                                        );
                                                } catch (e) {
                                                    console.warn(
                                                        "[Schedule Message] 变量替换失败:",
                                                        e
                                                    );
                                                }
                                            }

                                            // 发送消息 - 使用多层降级策略（参考消息群发模块）
                                            let sendSuccess = false;

                                            // 策略1: 优先使用 WPPBridgeClient
                                            if (window.WPPBridgeClient) {
                                                try {
                                                    const result =
                                                        await window.WPPBridgeClient.sendTextMessage(
                                                            chatId,
                                                            finalMessage
                                                        );
                                                    console.log(
                                                        "[Schedule Message] ✅ WPPBridgeClient 发送成功:",
                                                        result
                                                    );
                                                    sendSuccess = true;
                                                } catch (error) {
                                                    console.warn(
                                                        "[Schedule Message] WPPBridgeClient 失败，尝试降级:",
                                                        error
                                                    );
                                                }
                                            }

                                            // 策略2: 使用 SimpleSendEngine
                                            if (
                                                !sendSuccess &&
                                                window.globalSendEngine
                                            ) {
                                                try {
                                                    if (
                                                        !window.globalSendEngine
                                                            .isReady
                                                    ) {
                                                        await window.globalSendEngine.init();
                                                    }
                                                    const result =
                                                        await window.globalSendEngine.sendTextMessage(
                                                            chatId,
                                                            finalMessage,
                                                            {
                                                                waitForAck: true,
                                                            }
                                                        );
                                                    if (result.success) {
                                                        console.log(
                                                            "[Schedule Message] ✅ SimpleSendEngine 发送成功"
                                                        );
                                                        sendSuccess = true;
                                                    }
                                                } catch (error) {
                                                    console.warn(
                                                        "[Schedule Message] SimpleSendEngine 失败:",
                                                        error
                                                    );
                                                }
                                            }

                                            // 策略3: 使用 ReplySender
                                            if (
                                                !sendSuccess &&
                                                window.ReplySender
                                            ) {
                                                try {
                                                    const sender =
                                                        new window.ReplySender();
                                                    await sender.send({
                                                        chatId: chatId,
                                                        text: finalMessage,
                                                        quoteMessageId: null,
                                                        mentions: [],
                                                        simulateTyping: false,
                                                    });
                                                    console.log(
                                                        "[Schedule Message] ✅ ReplySender 发送成功"
                                                    );
                                                    sendSuccess = true;
                                                } catch (error) {
                                                    console.warn(
                                                        "[Schedule Message] ReplySender 失败:",
                                                        error
                                                    );
                                                }
                                            }

                                            // 策略4: 使用 WPP
                                            if (
                                                !sendSuccess &&
                                                window.WPP &&
                                                window.WPP.chat
                                            ) {
                                                try {
                                                    await window.WPP.chat.sendTextMessage(
                                                        chatId,
                                                        finalMessage
                                                    );
                                                    console.log(
                                                        "[Schedule Message] ✅ WPP 发送成功"
                                                    );
                                                    sendSuccess = true;
                                                } catch (error) {
                                                    console.warn(
                                                        "[Schedule Message] WPP 失败:",
                                                        error
                                                    );
                                                }
                                            }

                                            if (sendSuccess) {
                                                window.toastr.success(
                                                    "消息发送成功"
                                                );
                                                window.Swal.close();
                                            } else {
                                                throw new Error(
                                                    "所有发送方式都失败了"
                                                );
                                            }
                                        } catch (error) {
                                            console.error(
                                                "[Schedule Message] ❌ 发送失败:",
                                                error
                                            );
                                            window.toastr.error(
                                                "发送失败: " + error.message
                                            );

                                            // 恢复按钮状态
                                            submitBtn.disabled = false;
                                            submitBtn.innerHTML =
                                                "<span>▶</span> 发送";
                                        }
                                    } else {
                                        // ========== 定时发送 ==========
                                        console.log(
                                            "[Schedule Message] ⏰ 设置定时发送..."
                                        );

                                        // 直接在这里处理定时发送逻辑
                                        const schedule = {
                                            id: "schedule_" + Date.now(),
                                            chatId: chatId,
                                            contactName: contactName,
                                            message: message,
                                            scheduledTime:
                                                scheduledTime.getTime(),
                                            status: "pending",
                                            createdAt: Date.now(),
                                        };

                                        // 保存到 localStorage
                                        const schedules = JSON.parse(
                                            localStorage.getItem(
                                                "quickMessage_schedules"
                                            ) || "[]"
                                        );
                                        schedules.push(schedule);
                                        localStorage.setItem(
                                            "quickMessage_schedules",
                                            JSON.stringify(schedules)
                                        );

                                        // 设置定时器
                                        const delay =
                                            scheduledTime.getTime() -
                                            Date.now();
                                        console.log(
                                            "[Schedule Message] 延迟时间:",
                                            (delay / 1000 / 60).toFixed(1),
                                            "分钟"
                                        );

                                        setTimeout(async () => {
                                            console.log(
                                                "[Schedule Message] ⏰ 执行定时发送..."
                                            );
                                            try {
                                                // 替换变量
                                                let finalMessage =
                                                    schedule.message;

                                                // 获取联系人信息用于变量替换
                                                if (window.WPPBridgeClient) {
                                                    try {
                                                        const info =
                                                            await window.WPPBridgeClient.getContactInfo(
                                                                schedule.chatId
                                                            );
                                                        finalMessage =
                                                            finalMessage
                                                                .replace(
                                                                    /%nc/g,
                                                                    info.name ||
                                                                        info.pushname ||
                                                                        ""
                                                                )
                                                                .replace(
                                                                    /%nr/g,
                                                                    info.pushname ||
                                                                        info.name ||
                                                                        ""
                                                                )
                                                                .replace(
                                                                    /%sa/g,
                                                                    getGreeting()
                                                                );
                                                    } catch (e) {
                                                        console.warn(
                                                            "[Schedule Message] 变量替换失败:",
                                                            e
                                                        );
                                                    }
                                                }

                                                // 发送消息
                                                let sendSuccess = false;

                                                if (window.WPPBridgeClient) {
                                                    try {
                                                        await window.WPPBridgeClient.sendTextMessage(
                                                            schedule.chatId,
                                                            finalMessage
                                                        );
                                                        sendSuccess = true;
                                                    } catch (e) {
                                                        console.warn(
                                                            "[Schedule Message] WPPBridgeClient 失败:",
                                                            e
                                                        );
                                                    }
                                                }

                                                if (
                                                    !sendSuccess &&
                                                    window.WPP &&
                                                    window.WPP.chat
                                                ) {
                                                    try {
                                                        await window.WPP.chat.sendTextMessage(
                                                            schedule.chatId,
                                                            finalMessage
                                                        );
                                                        sendSuccess = true;
                                                    } catch (e) {
                                                        console.warn(
                                                            "[Schedule Message] WPP 失败:",
                                                            e
                                                        );
                                                    }
                                                }

                                                if (sendSuccess) {
                                                    // 更新状态
                                                    updateScheduleStatus(
                                                        schedule.id,
                                                        "sent"
                                                    );
                                                    window.toastr.success(
                                                        "定时消息已发送给 " +
                                                            schedule.contactName
                                                    );
                                                    console.log(
                                                        "[Schedule Message] ✅ 定时消息发送成功"
                                                    );
                                                } else {
                                                    throw new Error("发送失败");
                                                }
                                            } catch (error) {
                                                console.error(
                                                    "[Schedule Message] ❌ 定时发送失败:",
                                                    error
                                                );
                                                updateScheduleStatus(
                                                    schedule.id,
                                                    "failed"
                                                );
                                                window.toastr.error(
                                                    "定时发送失败: " +
                                                        error.message
                                                );
                                            }
                                        }, delay);

                                        // 显示成功提示
                                        const timeStr =
                                            scheduledTime.toLocaleString(
                                                "zh-CN",
                                                {
                                                    year: "numeric",
                                                    month: "2-digit",
                                                    day: "2-digit",
                                                    hour: "2-digit",
                                                    minute: "2-digit",
                                                }
                                            );

                                        window.toastr.success(
                                            `定时发送已设置: ${timeStr}`
                                        );
                                        console.log(
                                            "[Schedule Message] ✅ 定时任务已创建, ID:",
                                            schedule.id
                                        );

                                        // 关闭弹窗
                                        window.Swal.close();
                                    }
                                }
                            );
                        }

                        // 绑定关闭按钮
                        const cancelBtn =
                            document.getElementById("scheduleCancelBtn");
                        if (cancelBtn) {
                            cancelBtn.addEventListener("click", function () {
                                window.Swal.close();
                            });
                        }

                        // 绑定头部关闭按钮
                        const closeBtn =
                            document.getElementById("scheduleCloseBtn");
                        if (closeBtn) {
                            closeBtn.addEventListener("click", function () {
                                window.Swal.close();
                            });
                        }
                    },
                    willClose: () => {
                        // 返回表单数据
                    },
                });

                // formValues 现在通过 Swal.close() 返回
                if (formValues && formValues.dateTime && formValues.message) {
                    console.log("[Schedule Message] 创建定时任务:", formValues);

                    // 保存定时任务
                    const schedule = {
                        id: "schedule_" + Date.now(),
                        chatId: chatId,
                        contactName: contactName,
                        message: formValues.message,
                        scheduledTime: formValues.scheduledTime.getTime(),
                        status: "pending",
                        createdAt: Date.now(),
                    };

                    // 保存到 localStorage
                    const schedules = JSON.parse(
                        localStorage.getItem("quickMessage_schedules") || "[]"
                    );
                    schedules.push(schedule);
                    localStorage.setItem(
                        "quickMessage_schedules",
                        JSON.stringify(schedules)
                    );

                    // 设置定时器
                    const delay =
                        formValues.scheduledTime.getTime() - Date.now();
                    setTimeout(async () => {
                        console.log("[Schedule Message] ⏰ 执行定时发送...");
                        try {
                            // 替换变量
                            let finalMessage = schedule.message;

                            // 获取联系人信息用于变量替换
                            if (window.WPPBridgeClient) {
                                try {
                                    const info =
                                        await window.WPPBridgeClient.getContactInfo(
                                            chatId
                                        );
                                    finalMessage = finalMessage
                                        .replace(
                                            /%nc/g,
                                            info.name || info.pushname || ""
                                        )
                                        .replace(
                                            /%nr/g,
                                            info.pushname || info.name || ""
                                        )
                                        .replace(/%sa/g, getGreeting());
                                } catch (e) {
                                    console.warn(
                                        "[Schedule Message] 变量替换失败:",
                                        e
                                    );
                                }
                            }

                            // 发送消息
                            if (window.WPPBridgeClient) {
                                await window.WPPBridgeClient.sendTextMessage(
                                    chatId,
                                    finalMessage
                                );
                            } else if (window.WPP) {
                                await window.WPP.chat.sendTextMessage(
                                    chatId,
                                    finalMessage
                                );
                            }

                            // 更新状态
                            updateScheduleStatus(schedule.id, "sent");
                            window.toastr.success(
                                "定时消息已发送给 " + contactName
                            );
                            console.log(
                                "[Schedule Message] ✅ 定时消息发送成功"
                            );
                        } catch (error) {
                            console.error(
                                "[Schedule Message] ❌ 定时发送失败:",
                                error
                            );
                            updateScheduleStatus(schedule.id, "failed");
                            window.toastr.error(
                                "定时发送失败: " + error.message
                            );
                        }
                    }, delay);

                    // 显示成功提示
                    const timeStr = formValues.scheduledTime.toLocaleString(
                        "zh-CN",
                        {
                            year: "numeric",
                            month: "2-digit",
                            day: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                        }
                    );

                    window.toastr.success(`定时发送已设置: ${timeStr}`);
                    console.log(
                        "[Schedule Message] ✅ 定时任务已创建, ID:",
                        schedule.id
                    );
                }
            } catch (error) {
                console.error("[Schedule Message] 显示弹窗错误:", error);
                window.toastr.error("打开定时发送弹窗失败");
            }
        }

        // 更新定时任务状态
        function updateScheduleStatus(scheduleId, status) {
            try {
                const schedules = JSON.parse(
                    localStorage.getItem("quickMessage_schedules") || "[]"
                );
                const index = schedules.findIndex((s) => s.id === scheduleId);
                if (index !== -1) {
                    schedules[index].status = status;
                    schedules[index].updatedAt = Date.now();
                    localStorage.setItem(
                        "quickMessage_schedules",
                        JSON.stringify(schedules)
                    );
                }
            } catch (error) {
                console.error("[Schedule Message] 更新状态失败:", error);
            }
        }

        // 获取问候语
        function getGreeting() {
            const hour = new Date().getHours();
            if (hour < 6) return "凌晨好";
            if (hour < 9) return "早上好";
            if (hour < 12) return "上午好";
            if (hour < 14) return "中午好";
            if (hour < 17) return "下午好";
            if (hour < 19) return "傍晚好";
            return "晚上好";
        }

        // 使用 MutationObserver 监听footer出现（高性能方式）
        function initChatObserver() {
            let lastFooter = null;

            const footerObserver = new MutationObserver(function () {
                try {
                    // 查找 footer 元素
                    const footerEl =
                        document.querySelector(
                            'footer[data-testid="conversation-compose-box-input"]'
                        ) ||
                        document.querySelector(
                            "#main footer:not(.chatbot-teste footer)"
                        ) ||
                        document.querySelector(
                            "footer.copyable-area:not(.chatbot-teste footer)"
                        );

                    // 如果找不到footer，或者footer在AI助手窗口中，跳过
                    if (
                        !footerEl ||
                        footerEl.closest(".chatbot-teste") ||
                        footerEl.closest("#minha_ia")
                    ) {
                        return;
                    }

                    // 移除旧的平台图标（供Quick Messages调用）
                    function removePlatformIndicator() {
                        const existingIcon = document.getElementById(
                            "whatsup-plataform-conversation"
                        );
                        if (existingIcon) {
                            existingIcon.remove();
                        }
                    }
                    // 1. 如果是新的footer
                    if (footerEl !== lastFooter) {
                        console.log("[Quick Messages] 检测到新的聊天窗口");
                        lastFooter = footerEl;

                        // 移除旧面板（如果有）
                        removePanel();
                        removePlatformIndicator(); // 移除旧平台指示器

                        // 延迟创建新面板 (防抖)
                        clearTimeout(window.creationTimeout);
                        window.creationTimeout = setTimeout(createPanel, 300);

                        // 检查并显示平台指示器
                        setTimeout(() => {
                            if (typeof window.checkAndShowPlatformIndicator === "function") {
                                window.checkAndShowPlatformIndicator();
                            }
                        }, 800);
                        return;
                    }

                    // 2. 如果是同一个footer，但面板不见了（被React重新渲染移除了）
                    if (footerEl === lastFooter && !footerEl.querySelector(".msgsalvasrapidasdiv")) {
                         // 防止在创建过程中重复触发
                         if (!isCreatingPanel) {
                            console.log("[Quick Messages] ⚠️ 检测到面板丢失，重新创建...");
                            clearTimeout(window.creationTimeout);
                            window.creationTimeout = setTimeout(createPanel, 300);
                         }
                    }
                } catch (error) {
                    console.error("[Quick Messages] Observer错误:", error);
                }
            });

            // 监听main区域的变化（只监听子元素变化，不监听属性变化）
            const mainEl = document.querySelector("div#main") || document.querySelector("div#app") || document.body;
            footerObserver.observe(mainEl, {
                childList: true,
                subtree: true,
            });

            console.log("[Quick Messages] MutationObserver 已启动（优化版）");
        }

        // 监听 localStorage 变化（模板更新）
        // 🔧 同时监听多个存储键，确保与消息群发模块数据同步
        window.addEventListener("storage", function (e) {
            if (
                e.key === "msgautosalvas" ||
                e.key === "msgBroadcast_templates" ||
                e.key === "msgBroadcastSavedMessages"
            ) {
                console.log("[Quick Messages] 检测到模板数据更新，key:", e.key);
                removePanel();
                setTimeout(createPanel, 300);
            }
        });

        // 🔧 监听自定义事件，当消息群发模块保存消息时刷新面板
        window.addEventListener(
            "messageBroadcast:savedMessagesUpdated",
            function () {
                console.log("[Quick Messages] 收到消息群发模块的更新通知");
                removePanel();
                setTimeout(createPanel, 300);
            }
        );

        // 初始化（一次性检查 + Observer监听）
        function init() {
            console.log("[Quick Messages] 开始初始化...");

            // 检查 jQuery 是否加载
            if (typeof jQuery === "undefined") {
                console.warn("[Quick Messages] jQuery未加载，1秒后重试");
                setTimeout(init, 1000);
                return;
            }

            // 初始化时创建一次面板（如果有footer）
            setTimeout(function () {
                try {
                    const footerEl =
                        document.querySelector(
                            'footer[data-testid="conversation-compose-box-input"]'
                        ) ||
                        document.querySelector(
                            "#main footer:not(.chatbot-teste footer)"
                        );

                    if (
                        footerEl &&
                        !footerEl.closest(".chatbot-teste") &&
                        !footerEl.closest("#minha_ia")
                    ) {
                        console.log("[Quick Messages] 初始创建面板");
                        createPanel();
                    }
                } catch (error) {
                    console.error("[Quick Messages] 初始化错误:", error);
                }
            }, 500);

            // 启动Observer监听后续变化
            initChatObserver();
        }

        // 延迟初始化（等待页面加载）
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", function () {
                setTimeout(init, 2000);
            });
        } else {
            setTimeout(init, 2000);
        }
    })();

    // =============================================================================
    // 图片上传优化模块加载
    // =============================================================================

    (function () {
        "use strict";

        // 动态加载上传优化模块
        function loadUploadOptimizer() {
            const script = document.createElement("script");
            script.src = chrome.runtime.getURL("js/upload-optimizer.js");
            script.onload = function () {
                console.log("✅ 图片上传优化模块已加载");

                // 替换原有的zc函数
                if (typeof window.zcOptimized === "function") {
                    // 保存原函数作为备用
                    window.zcOriginal = window.zc;
                    // 使用优化版本
                    window.zc = window.zcOptimized;
                    console.log("🚀 图片上传已优化，预期速度提升 60-80%");

                    // 加载性能监控模块
                    setTimeout(() => {
                        const monitorScript = document.createElement("script");
                        monitorScript.src = chrome.runtime.getURL(
                            "js/upload-performance-monitor.js"
                        );
                        monitorScript.onload = function () {
                            console.log("📊 性能监控模块已加载");
                        };
                        document.head.appendChild(monitorScript);
                    }, 1000);

                    // 加载诊断工具
                    setTimeout(() => {
                        const diagnosticScript =
                            document.createElement("script");
                        diagnosticScript.src = chrome.runtime.getURL(
                            "js/upload-diagnostic.js"
                        );
                        diagnosticScript.onload = function () {
                            console.log("🔍 诊断工具已加载");
                            // 如果上传仍然很慢，自动运行诊断
                            setTimeout(() => {
                                console.log(
                                    "💡 如果图片上传仍然很慢，请在控制台运行: window.uploadDiagnostic.runDiagnostic()"
                                );
                            }, 2000);
                        };
                        document.head.appendChild(diagnosticScript);
                    }, 1500);

                    // 加载联系人导出按钮修复
                    setTimeout(() => {
                        const buttonFixScript =
                            document.createElement("script");
                        buttonFixScript.src = chrome.runtime.getURL(
                            "js/contact-export-button-fix.js"
                        );
                        buttonFixScript.onload = function () {
                            console.log("🔧 联系人导出按钮修复已加载");
                        };
                        document.head.appendChild(buttonFixScript);
                    }, 2000);

                    // 加载状态发布样式修复
                    setTimeout(() => {
                        const styleFixScript = document.createElement("script");
                        styleFixScript.src = chrome.runtime.getURL(
                            "js/post-status-style-fix.js"
                        );
                        styleFixScript.onload = function () {
                            console.log("🎨 状态发布样式修复已加载");
                        };
                        document.head.appendChild(styleFixScript);
                    }, 2500);

                    // 加载静默保存修复（替代保存增强）
                    setTimeout(() => {
                        const silentSaveScript =
                            document.createElement("script");
                        silentSaveScript.src = chrome.runtime.getURL(
                            "js/silent-save-fix.js"
                        );
                        silentSaveScript.onload = function () {
                            console.log("🔇 静默保存修复已加载");
                        };
                        document.head.appendChild(silentSaveScript);
                    }, 3000);

                    // 加载复选框修复
                    setTimeout(() => {
                        const checkboxFixScript =
                            document.createElement("script");
                        checkboxFixScript.src =
                            chrome.runtime.getURL("js/checkbox-fix.js");
                        checkboxFixScript.onload = function () {
                            console.log("☑️ 复选框修复已加载");
                        };
                        document.head.appendChild(checkboxFixScript);
                    }, 3500);

                    // 加载简单弹窗UI
                    setTimeout(() => {
                        const simpleUIScript = document.createElement("script");
                        simpleUIScript.src =
                            chrome.runtime.getURL("js/simple-popup.js");
                        simpleUIScript.onload = function () {
                            console.log("🚀 简单弹窗UI已预加载");
                        };
                        document.head.appendChild(simpleUIScript);
                    }, 2000);

                    // 加载聊天机器人全屏修复
                    setTimeout(() => {
                        const chatbotFixScript =
                            document.createElement("script");
                        chatbotFixScript.src = chrome.runtime.getURL(
                            "js/chatbot-fullscreen-fix.js"
                        );
                        chatbotFixScript.onload = function () {
                            console.log("🤖 聊天机器人全屏修复已加载");
                        };
                        document.head.appendChild(chatbotFixScript);
                    }, 4000);

                    // 加载简洁消息群发UI修复
                    setTimeout(() => {
                        const simpleUIScript = document.createElement("script");
                        simpleUIScript.src = chrome.runtime.getURL(
                            "js/simple-broadcast-ui-fix.js"
                        );
                        simpleUIScript.onload = function () {
                            console.log("🔧 简洁消息群发UI修复已加载");
                        };
                        document.head.appendChild(simpleUIScript);
                    }, 4500);

                    // 加载发送自动消息功能修复
                    setTimeout(() => {
                        const autoMessageFixScript =
                            document.createElement("script");
                        autoMessageFixScript.src = chrome.runtime.getURL(
                            "js/auto-message-fix.js"
                        );
                        autoMessageFixScript.onload = function () {
                            console.log("🔧 发送自动消息功能修复已加载");
                        };
                        document.head.appendChild(autoMessageFixScript);
                    }, 5000);

                    // 加载直接UI修复（强制替换）
                    setTimeout(() => {
                        const directUIScript = document.createElement("script");
                        directUIScript.src = chrome.runtime.getURL(
                            "js/direct-ui-fix.js"
                        );
                        directUIScript.onload = function () {
                            console.log("🔧 直接UI修复已加载");
                        };
                        document.head.appendChild(directUIScript);
                    }, 5500);
                }
            };
            script.onerror = function () {
                console.error("❌ 图片上传优化模块加载失败，使用原有上传方式");
            };
            document.head.appendChild(script);
        }

        // 延迟加载（在WUPE核心加载后）
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", function () {
                setTimeout(loadUploadOptimizer, 1500);
            });
        } else {
            setTimeout(loadUploadOptimizer, 1500);
        }
    })();

    // =============================================================================
    // 群组命令消息监听器加载
    // =============================================================================

    (function () {
        "use strict";

        // 动态加载群组命令消息监听器
        function loadGroupCommandsListener() {
            const script = document.createElement("script");
            script.src = chrome.runtime.getURL(
                "modules/25-group-commands/message-listener.js"
            );
            script.onload = function () {
                console.log("✅ 群组命令消息监听器已加载");
            };
            script.onerror = function () {
                console.error("❌ 群组命令消息监听器加载失败");
            };
            document.head.appendChild(script);
        }

        // 延迟加载
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", function () {
                setTimeout(loadGroupCommandsListener, 3000);
            });
        } else {
            setTimeout(loadGroupCommandsListener, 3000);
        }
    })();

    // =============================================================================
    // Platform Indicator - 显示联系人使用的平台类型
    // =============================================================================

    (function () {
        "use strict";

        let currentHeader = null;
        let platformCache = new Map();
        let isChecking = false;
        let isInitialized = false;
        let initRetryCount = 0;
        const maxRetries = 10; // 最大重试10次

        // 检测平台类型
        function detectPlatform(messageId) {
            if (!messageId) return "unknown";

            // 复刻原版的正则表达式逻辑
            if (/^3A.{18}$/.test(messageId) || /^5E.{18}$/.test(messageId)) {
                return "iphone";
            }

            if (/^3E.{20}$/.test(messageId)) {
                return "web";
            }

            if (/^(.{21}|.{32})$/.test(messageId)) {
                return "android";
            }

            if (/^.{18}$/.test(messageId)) {
                return "desktop";
            }

            return "unknown";
        }

        // 获取平台配置
        function getPlatformConfig(platform) {
            const extensionId = "lpbkofhnclhhlaibcklkgaonbbmhjeco"; // 默认扩展ID
            const modulePath = `chrome-extension://${extensionId}/modules/platform-indicator`;

            const configs = {
                android: {
                    title: "Android",
                    iconUrl: `${modulePath}/icons/android.png`,
                    style: "height: 25px; width: 25px; margin-bottom: -2px;",
                },
                iphone: {
                    title: "iPhone",
                    iconUrl: `${modulePath}/icons/iphone.png`,
                    style: "height: 25px; width: 25px; margin-bottom: -2px;",
                },
                web: {
                    title: "WhatsApp Web",
                    iconUrl: `${modulePath}/icons/web.png`,
                    style: "height: 21px; width: 21px;",
                },
                desktop: {
                    title: "WhatsApp Desktop",
                    iconUrl: `${modulePath}/icons/web.png`,
                    style: "height: 21px; width: 21px;",
                },
            };

            return configs[platform];
        }

        // 显示平台图标
        function showPlatformIndicator(platform) {
            try {
                console.log(`[Platform Indicator] 🔍 显示${platform}平台图标`);

                // 移除旧图标
                const existingIcon = document.getElementById(
                    "whatsup-plataform-conversation"
                );
                if (existingIcon) {
                    existingIcon.remove();
                }

                // 查找标题容器
                const selectors = [
                    '#main header [data-testid="conversation-header"] span[dir="auto"]:first-child',
                    '#main header span[dir="auto"]:first-child',
                    "#main header span:first-child",
                ];

                let titleContainer = null;
                for (const selector of selectors) {
                    try {
                        const element = document.querySelector(selector);
                        if (element && element.offsetParent !== null) {
                            titleContainer = element;
                            break;
                        }
                    } catch (error) {
                        continue;
                    }
                }

                if (!titleContainer) {
                    console.log("[Platform Indicator] ⚠️ 未找到标题容器");
                    return false;
                }

                const platformConfig = getPlatformConfig(platform);
                if (!platformConfig) {
                    console.log(
                        "[Platform Indicator] ⚠️ 未找到平台配置:",
                        platform
                    );
                    return false;
                }

                // 创建平台图标元素
                const iconElement = document.createElement("img");
                iconElement.className = "rounded-circle tooltipinfo3 ml-2";
                iconElement.id = "whatsup-plataform-conversation";
                iconElement.draggable = false;
                iconElement.title = `连接via ${platformConfig.title}`;
                iconElement.style.cssText = platformConfig.style;
                iconElement.src = platformConfig.iconUrl;

                // 图标加载事件处理
                iconElement.onerror = () => {
                    console.log(
                        "[Platform Indicator] ⚠️ 图标加载失败:",
                        platformConfig.iconUrl
                    );
                };

                iconElement.onload = () => {
                    console.log(
                        `[Platform Indicator] ✅ ${platform}图标加载成功`
                    );
                };

                // 插入DOM
                titleContainer.appendChild(iconElement);

                // 添加鼠标悬停效果
                iconElement.addEventListener("mouseenter", () => {
                    iconElement.style.opacity = "0.8";
                });

                iconElement.addEventListener("mouseleave", () => {
                    iconElement.style.opacity = "1";
                });

                console.log(
                    `[Platform Indicator] ✅ 成功显示${platform}平台图标`
                );
                return true;
            } catch (error) {
                console.log("[Platform Indicator] ❌ 显示图标错误:", error);
                return false;
            }
        }

        // 检查并显示平台图标（全局函数，供Quick Messages调用）
        window.checkAndShowPlatformIndicator =
            async function checkAndShowPlatform() {
                if (isChecking) {
                    return;
                }

                try {
                    isChecking = true;
                    console.log("[Platform Indicator] 🔍 开始检测聊天平台...");

                    // 获取当前聊天（使用与Quick Messages相同的方法）
                    const activeChat =
                        await window.WPPBridgeClient.getActiveChat();
                    if (
                        !activeChat ||
                        !activeChat.chatId ||
                        activeChat.isGroup
                    ) {
                        console.log(
                            "[Platform Indicator] ⚠️ 无效聊天或群组，跳过"
                        );
                        return;
                    }

                    const chatId = activeChat.chatId;
                    console.log("[Platform Indicator] 📋 当前聊天ID:", chatId);

                    // 检查缓存
                    if (platformCache.has(chatId)) {
                        const platform = platformCache.get(chatId);
                        console.log(
                            `[Platform Indicator] ✅ 使用缓存平台: ${platform}`
                        );
                        showPlatformIndicator(platform);
                        return;
                    }

                    // 通过WPP-Bridge获取聊天消息（解决上下文隔离问题）
                    const messages =
                        await window.WPPBridgeClient.getChatMessages(
                            chatId,
                            20
                        );
                    if (!messages || messages.length === 0) {
                        console.log("[Platform Indicator] ⚠️ 无法获取聊天消息");
                        return;
                    }

                    console.log(
                        `[Platform Indicator] 📋 获取到 ${messages.length} 条消息`
                    );

                    // 查找最后一条非本人消息
                    let lastMessage = null;

                    for (let i = messages.length - 1; i >= 0; i--) {
                        const msg = messages[i];
                        if (msg.id && msg.id.fromMe === false) {
                            lastMessage = msg;
                            console.log(
                                `[Platform Indicator] 📋 找到非本人消息: ${msg.id.id}`
                            );
                            break;
                        }
                    }

                    if (!lastMessage) {
                        console.log("[Platform Indicator] ⚠️ 未找到有效消息");
                        return;
                    }

                    // 检测平台
                    const platform = detectPlatform(lastMessage.id.id);
                    if (platform && platform !== "unknown") {
                        console.log(
                            `[Platform Indicator] ✅ 检测到平台: ${platform}`
                        );
                        platformCache.set(chatId, platform);
                        showPlatformIndicator(platform);
                    } else {
                        console.log("[Platform Indicator] ⚠️ 无法识别平台类型");
                    }
                } catch (error) {
                    console.log("[Platform Indicator] ❌ 检测错误:", error);
                } finally {
                    isChecking = false;
                }
            };
        // 简化的初始化（仅用于日志记录）
        console.log("[Platform Indicator] ✅ 已加载，等待 Quick Messages 触发");
    })();
};
