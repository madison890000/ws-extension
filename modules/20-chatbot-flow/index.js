/**
 * Chatbot Flow Module - Main Entry Point
 * 主入口文件
 */

(function() {
    'use strict';

    // 模块配置
    const MODULE_CONFIG = {
        name: 'ChatbotFlow',
        version: '1.0.0',
        description: 'Visual chatbot flow editor with Drawflow',
        dependencies: ['Drawflow', 'toastr', 'WUPE'],
        debug: true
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
    class ChatbotFlowModule {
        constructor() {
            this.config = MODULE_CONFIG;
            this.state = moduleState;
            this.components = {};
        }

        /**
         * 初始化模块
         */
        async init() {
            try {
                this.log('Initializing Chatbot Flow Module...');

                // 文件已通过 manifest.json 加载，跳过动态加载
                // await this.loadModuleFiles();

                // 检查依赖
                await this.checkDependencies();

                // 初始化组件
                this.initializeComponents();

                // 标记为已初始化
                this.state.initialized = true;
                this.state.ready = true;

                this.log('Chatbot Flow Module initialized successfully');

                return true;

            } catch (error) {
                this.error('Failed to initialize Chatbot Flow Module:', error);
                this.state.error = error.message;
                return false;
            }
        }

        /**
         * 加载模块文件
         */
        async loadModuleFiles() {
            const moduleBasePath = chrome.runtime.getURL('modules/20-chatbot-flow/');
            
            const files = [
                'locales.js',
                'storage.js',
                'nodes.js',
                'core.js',
                'ui.js',
                'integration.js'
            ];

            for (const file of files) {
                await this.loadScript(moduleBasePath + file);
                this.log(`Loaded: ${file}`);
            }

            // 加载样式
            await this.loadStylesheet(moduleBasePath + 'styles.css');
            this.log('Loaded: styles.css');
        }

        /**
         * 加载脚本
         */
        loadScript(src) {
            return new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = src;
                script.onload = resolve;
                script.onerror = reject;
                document.head.appendChild(script);
            });
        }

        /**
         * 加载样式表
         */
        loadStylesheet(href) {
            return new Promise((resolve, reject) => {
                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = href;
                link.onload = resolve;
                link.onerror = reject;
                document.head.appendChild(link);
            });
        }

        /**
         * 检查依赖
         */
        async checkDependencies() {
            // Drawflow 会通过 integration.js 动态加载
            // 检查其他依赖
            const missing = [];

            if (typeof toastr === 'undefined') {
                missing.push('toastr');
            }

            // WUPE 可能稍后加载，所以只警告
            if (typeof WUPE === 'undefined') {
                this.log('WUPE API not ready yet, will wait...');
            }

            if (missing.length > 0) {
                throw new Error(`Missing dependencies: ${missing.join(', ')}`);
            }

            this.log('Dependencies check passed');
        }

        /**
         * 初始化组件
         */
        initializeComponents() {
            // 存储组件
            if (typeof window.chatbotFlowStorage !== 'undefined') {
                this.components.storage = window.chatbotFlowStorage;
            }

            // 核心组件
            if (typeof window.chatbotFlowCore !== 'undefined') {
                this.components.core = window.chatbotFlowCore;
            }

            // UI组件
            if (typeof window.chatbotFlowUI !== 'undefined') {
                this.components.ui = window.chatbotFlowUI;
            }

            // 集成组件
            if (typeof window.chatbotFlowIntegration !== 'undefined') {
                this.components.integration = window.chatbotFlowIntegration;
            }

            this.log('Components initialized:', Object.keys(this.components));
        }

        /**
         * 显示编辑器
         */
        show() {
            if (!this.state.ready) {
                this.error('Module not ready');
                return false;
            }

            if (this.components.integration) {
                this.components.integration.show();
                return true;
            }

            this.error('Integration component not available');
            return false;
        }

        /**
         * 获取模块状态
         */
        getStatus() {
            return {
                ...this.state,
                config: this.config,
                components: Object.keys(this.components),
                drawflowLoaded: typeof Drawflow !== 'undefined'
            };
        }

        /**
         * 日志记录
         */
        log(...args) {
            if (this.config.debug) {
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
            this.log('Destroying Chatbot Flow Module...');

            // 销毁组件
            if (this.components.integration) {
                this.components.integration.destroy();
            }

            // 重置状态
            this.state = {
                initialized: false,
                ready: false,
                error: null
            };

            this.components = {};

            this.log('Chatbot Flow Module destroyed');
        }
    }

    /**
     * 模块初始化函数
     */
    function initializeChatbotFlowModule() {
        // 检查是否已经初始化
        if (window.chatbotFlowModule) {
            return window.chatbotFlowModule;
        }

        // 创建模块实例
        const module = new ChatbotFlowModule();

        // 添加到全局
        window.chatbotFlowModule = module;

        // 智能初始化 - 等待页面准备就绪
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
        window.ChatbotFlowModule = ChatbotFlowModule;
        window.initializeChatbotFlowModule = initializeChatbotFlowModule;

        // 自动初始化
        initializeChatbotFlowModule();

    } else if (typeof module !== 'undefined' && module.exports) {
        // Node.js环境
        module.exports = {
            ChatbotFlowModule,
            initializeChatbotFlowModule
        };
    }

    /**
     * 全局API暴露
     */
    if (typeof window !== 'undefined') {
        window.ChatbotFlow = {
            show: () => {
                return window.chatbotFlowModule?.show() || false;
            },
            getStatus: () => {
                return window.chatbotFlowModule?.getStatus() || { ready: false };
            }
        };
    }

})();

