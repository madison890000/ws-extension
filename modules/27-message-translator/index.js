/**
 * Message Translator Module - Main Entry Point
 * 消息翻译模块 - 主入口
 */

(function() {
    'use strict';

    const MessageTranslatorModule = {
        translator: null,
        ui: null,
        settings: null,
        isInitialized: false,

        /**
         * 初始化模块
         */
        async init() {
            if (this.isInitialized) {
                return;
            }

            console.log('[MessageTranslatorModule] 🚀 Initializing...');

            try {
                // 检查依赖
                if (!this.checkDependencies()) {
                    console.error('❌ Missing required dependencies');
                    return false;
                }

                // 获取模块实例
                this.translator = window.MessageTranslator;
                this.ui = window.MessageTranslatorNative || window.MessageTranslatorUIV2 || window.MessageTranslatorUI;
                this.settings = window.TranslatorSettings;

                // 初始化翻译器
                await this.translator.init();

                // 初始化UI
                await this.ui.init();

                this.isInitialized = true;

                // 触发ready事件
                document.dispatchEvent(new CustomEvent('messageTranslatorReady'));

                console.log('[MessageTranslatorModule] ✅ Module initialized successfully');

                return true;

            } catch (error) {
                console.error('[MessageTranslatorModule] ❌ Initialization failed:', error);
                return false;
            }
        },

        /**
         * 检查依赖
         */
        checkDependencies() {
            const required = [
                'alertify',
                'toastr',
                '$',
                'MessageTranslator',
                'TranslatorSettings'
            ];

            const missing = required.filter(dep => typeof window[dep] === 'undefined');

            if (missing.length > 0) {
                console.error('❌ Missing dependencies:', missing);
                return false;
            }

            // 检查UI（Native、v2或v1）
            if (!window.MessageTranslatorNative && !window.MessageTranslatorUIV2 && !window.MessageTranslatorUI) {
                console.error('❌ Missing MessageTranslatorUI');
                return false;
            }

            return true;
        },

        /**
         * 显示设置
         */
        showSettings() {
            if (!this.isInitialized) {
                console.warn('Module not initialized');
                return;
            }

            this.settings.show();
        },

        /**
         * 翻译文本
         * @param {string} text - 文本
         * @returns {Promise<string>} 翻译结果
         */
        async translate(text) {
            if (!this.isInitialized) {
                await this.init();
            }

            return await this.translator.translateText(text);
        },

        /**
         * 设置目标语言
         * @param {string} lang - 语言代码
         */
        setTargetLanguage(lang) {
            if (this.translator) {
                this.translator.setTargetLanguage(lang);
            }
        },

        /**
         * 获取支持的API列表
         * @returns {Object} API列表
         */
        getSupportedApis() {
            return this.translator ? this.translator.supportedApis : {};
        },

        /**
         * 清除翻译缓存
         */
        clearCache() {
            if (this.translator) {
                this.translator.clearCache();
                if (typeof toastr !== 'undefined') {
                    toastr.success('翻译缓存已清除');
                }
            }
        }
    };

    // 导出到全局
    window.MessageTranslatorModule = MessageTranslatorModule;

    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => MessageTranslatorModule.init(), 3000);
        });
    } else {
        setTimeout(() => MessageTranslatorModule.init(), 3000);
    }

    console.log('[MessageTranslatorModule] 📦 Main module loaded');
})();
