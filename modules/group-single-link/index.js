/**
 * 群组单链接模块 - 主入口文件
 * Group Single Link Module - Main Entry
 */

(function() {
    'use strict';

    // 模块类
    class GroupSingleLinkModule {
        constructor() {
            this.isInitialized = false;
            this.core = null;
            this.ui = null;
        }

        /**
         * 初始化模块
         */
        async init() {
            try {
                console.log('🚀 Initializing Group Single Link Module...');

                // 检查环境
                if (!this.checkEnvironment()) {
                    throw new Error('Environment check failed');
                }

                // 检查依赖
                if (!this.checkDependencies()) {
                    throw new Error('Dependencies check failed');
                }

                // 创建核心实例
                this.core = new GroupSingleLinkCore();
                await this.core.init();

                // 创建UI实例
                this.ui = new GroupSingleLinkUI(this.core);

                // 暴露到全局
                window.GroupSingleLink = this;

                // 标记为已初始化
                this.isInitialized = true;

                console.log('✅ Group Single Link Module initialized successfully');

                // 触发初始化完成事件
                document.dispatchEvent(new CustomEvent('groupSingleLinkReady', {
                    detail: { instance: this }
                }));

                return true;
            } catch (error) {
                console.error('❌ Failed to initialize Group Single Link Module:', error);
                this.showError('模块初始化失败: ' + error.message);
                return false;
            }
        }

        /**
         * 检查环境
         */
        checkEnvironment() {
            // 检查 Chrome 扩展环境
            if (typeof chrome === 'undefined' || !chrome.runtime) {
                console.error('❌ Chrome extension environment not available');
                return false;
            }

            // 检查是否在 WhatsApp Web 页面
            if (!window.location.href.includes('web.whatsapp.com')) {
                console.warn('⚠️ Not on WhatsApp Web, some features may not work');
            }

            return true;
        }

        /**
         * 检查依赖
         */
        checkDependencies() {
            const required = [
                'GroupSingleLinkAPI',
                'GroupSingleLinkCore',
                'GroupSingleLinkUI',
                'GroupSingleLinkStorage',
                'GroupSingleLinkLocales'
            ];

            for (const dep of required) {
                if (typeof window[dep] === 'undefined') {
                    console.error(`❌ Missing dependency: ${dep}`);
                    return false;
                }
            }

            // 检查UI库
            const uiLibs = ['Swal', 'toastr'];
            for (const lib of uiLibs) {
                if (typeof window[lib] === 'undefined') {
                    console.warn(`⚠️ Missing UI library: ${lib}`);
                }
            }

            return true;
        }

        /**
         * 显示主界面
         */
        async show() {
            if (!this.isInitialized) {
                await this.init();
            }

            if (this.ui) {
                await this.ui.show();
            } else {
                this.showError('UI未初始化');
            }
        }

        /**
         * 创建新链接（快捷方法）
         */
        async createLink(linkData) {
            if (!this.core) {
                throw new Error('Core not initialized');
            }
            return await this.core.createLink(linkData);
        }

        /**
         * 获取用户的所有链接
         */
        async getUserLinks(options) {
            if (!this.core) {
                throw new Error('Core not initialized');
            }
            return await this.core.getUserLinks(options);
        }

        /**
         * 获取链接详情
         */
        async getLinkDetails(linkId) {
            if (!this.core) {
                throw new Error('Core not initialized');
            }
            return await this.core.getLinkDetails(linkId);
        }

        /**
         * 获取统计信息
         */
        async getStatistics(linkId) {
            if (!this.core) {
                throw new Error('Core not initialized');
            }
            return await this.core.getStatistics(linkId);
        }

        /**
         * 显示错误消息
         */
        showError(message) {
            if (typeof toastr !== 'undefined') {
                toastr.error(message);
            } else {
                alert(message);
            }
        }

        /**
         * 显示成功消息
         */
        showSuccess(message) {
            if (typeof toastr !== 'undefined') {
                toastr.success(message);
            } else {
                console.log('✅', message);
            }
        }

        /**
         * 卸载模块
         */
        destroy() {
            console.log('🗑️ Destroying Group Single Link Module...');
            
            this.core = null;
            this.ui = null;
            this.isInitialized = false;

            delete window.GroupSingleLink;

            console.log('✅ Group Single Link Module destroyed');
        }
    }

    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initModule);
    } else {
        initModule();
    }

    function initModule() {
        // 等待一小段时间，确保其他依赖已加载
        setTimeout(async () => {
            const module = new GroupSingleLinkModule();
            await module.init();
        }, 1000);
    }

    // 暴露模块类到全局（用于手动初始化）
    window.GroupSingleLinkModule = GroupSingleLinkModule;

})();

