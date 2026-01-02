/**
 * 01-message-broadcast - 消息群发模块
 * 模块入口
 */

(function(window) {
    'use strict';

    // 模块版本
    const MODULE_VERSION = '1.0.0';
    const MODULE_NAME = '01-message-broadcast';

    /**
     * 模块主类
     */
    window.MessageBroadcast = {
        version: MODULE_VERSION,
        name: MODULE_NAME,
        initialized: false,

        /**
         * 初始化模块
         */
        init: function() {
            if (this.initialized) {
                console.warn(`[${MODULE_NAME}] Already initialized`);
                return;
            }

            try {

                // 检查依赖
                if (!this.checkDependencies()) {
                    console.error(`[${MODULE_NAME}] Missing dependencies`);
                    return false;
                }

                if (typeof MessageBroadcastUI !== 'undefined') {
                    MessageBroadcastUI.init();
                }

                this.initialized = true;

                // 注册到全局模块列表
                if (window.WupeModules) {
                    window.WupeModules.register(MODULE_NAME);
                }

                return true;

            } catch (error) {
                console.error(`[${MODULE_NAME}] Initialization error:`, error);
                
                if (window.WupeModules) {
                    window.WupeModules.registerError(MODULE_NAME, error);
                }
                
                return false;
            }
        },

        /**
         * 检查依赖项
         * @returns {boolean} 是否满足所有依赖
         */
        checkDependencies: function() {
            const required = [
                { name: 'WUPE', obj: window.WUPE },
                { name: 'jQuery', obj: window.jQuery },
                { name: 'Swal', obj: window.Swal },
                { name: 'toastr', obj: window.toastr },
                { name: 'alertify', obj: window.alertify },
                { name: 'WupeUtils', obj: window.WupeUtils }
            ];

            const optional = [
                { name: 'Dropzone', obj: window.Dropzone },
                { name: 'XLSX', obj: window.XLSX }
            ];

            let allRequired = true;

            // 检查必需依赖
            required.forEach(dep => {
                if (!dep.obj) {
                    console.error(`[${MODULE_NAME}] Missing required dependency: ${dep.name}`);
                    allRequired = false;
                }
            });

            // 检查可选依赖（只警告）
            optional.forEach(dep => {
                if (!dep.obj) {
                    console.warn(`[${MODULE_NAME}] Missing optional dependency: ${dep.name}`);
                }
            });

            return allRequired;
        },

        /**
         * 显示发送对话框
         */
        show: function() {
            if (!this.initialized) {
                console.error(`[${MODULE_NAME}] Not initialized`);
                return;
            }

            if (typeof MessageBroadcastUI !== 'undefined') {
                MessageBroadcastUI.show();
            } else {
                console.error(`[${MODULE_NAME}] UI module not loaded`);
            }
        },

        /**
         * 开始发送
         * @param {Object} config - 发送配置
         */
        startSending: function(config) {
            if (!this.initialized) {
                console.error(`[${MODULE_NAME}] Not initialized`);
                return false;
            }

            if (typeof MessageBroadcastCore !== 'undefined') {
                return MessageBroadcastCore.startSending(config);
            } else {
                console.error(`[${MODULE_NAME}] Core module not loaded`);
                return false;
            }
        },

        /**
         * 停止发送
         */
        stopSending: function() {
            if (typeof MessageBroadcastCore !== 'undefined') {
                MessageBroadcastCore.stopSending();
            }
        },

        /**
         * 获取发送历史
         * @returns {Array} 历史记录
         */
        getHistory: function() {
            if (typeof MessageBroadcastStorage !== 'undefined') {
                return MessageBroadcastStorage.getHistory();
            }
            return [];
        },

        /**
         * 获取模板列表
         * @returns {Array} 模板列表
         */
        getTemplates: function() {
            if (typeof MessageBroadcastStorage !== 'undefined') {
                return MessageBroadcastStorage.getTemplates();
            }
            return [];
        },

        /**
         * 保存模板
         * @param {Object} template - 模板对象
         */
        saveTemplate: function(template) {
            if (typeof MessageBroadcastStorage !== 'undefined') {
                return MessageBroadcastStorage.saveTemplate(template);
            }
            return null;
        },

        /**
         * 获取模块状态
         * @returns {Object} 状态信息
         */
        getStatus: function() {
            return {
                version: this.version,
                initialized: this.initialized,
                isSending: MessageBroadcastCore ? MessageBroadcastCore.isSending : false,
                isPaused: MessageBroadcastCore ? MessageBroadcastCore.isPaused : false,
                currentProgress: MessageBroadcastCore ? MessageBroadcastCore.currentProgress : 0
            };
        }
    };

    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            MessageBroadcast.init();
        });
    } else {
        // DOM已加载，延迟初始化以确保所有依赖已加载
        setTimeout(() => {
            MessageBroadcast.init();
        }, 100);
    }

    // ========================================
    // 初始化UnifiedMessageAPI
    // ========================================
    
    (async function() {
        try {
            console.log('[MessageBroadcast] 🔄 初始化UnifiedMessageAPI...');
            
            // 等待DOM加载完成
            if (document.readyState === 'loading') {
                await new Promise(resolve => {
                    document.addEventListener('DOMContentLoaded', resolve);
                });
            }
            
            // 等待UnifiedMessageAPI可用
            let attempts = 0;
            while (!window.UnifiedMessageAPI && attempts < 50) {
                await new Promise(resolve => setTimeout(resolve, 100));
                attempts++;
            }
            
            if (!window.UnifiedMessageAPI) {
                console.error('[MessageBroadcast] ❌ UnifiedMessageAPI未找到');
                return;
            }
            
            // 初始化
            await window.UnifiedMessageAPI.init();
            
            console.log('[MessageBroadcast] ✅ UnifiedMessageAPI已初始化');
            console.log('[MessageBroadcast] 📊 支持的功能:', window.UnifiedMessageAPI.getSupportedFeatures());
            
        } catch (error) {
            console.error('[MessageBroadcast] ❌ UnifiedMessageAPI初始化失败:', error);
        }
    })();

})(window);

