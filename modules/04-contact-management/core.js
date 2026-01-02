/**
 * 04-contact-management - 核心业务逻辑
 * 联系人管理核心功能
 */

(function(window) {
    'use strict';

    const MODULE_NAME = '04-contact-management';

    window.ContactManagementCore = {
        initialized: false,

        /**
         * 初始化核心功能
         */
        init() {
            if (this.initialized) {
                console.warn(`[${MODULE_NAME}] Core already initialized`);
                return;
            }

            if (window.WupeDebug) {
                WupeDebug.log(`[${MODULE_NAME}] Core initializing...`);
            }

            this.initialized = true;

            if (window.WupeDebug) {
                WupeDebug.log(`[${MODULE_NAME}] Core initialized successfully`);
            }
        },

        /**
         * 获取所有联系人
         */
        async getAllContacts() {
            try {
                // 使用现有的 ContactExportManager
                if (window.ContactExportManager) {
                    return await window.ContactExportManager.getAllContacts();
                }
                return [];
            } catch (error) {
                if (window.WupeErrorHandler) {
                    WupeErrorHandler.handle(error, {
                        module: MODULE_NAME,
                        action: 'getAllContacts'
                    });
                }
                throw error;
            }
        },

        /**
         * 导出联系人
         */
        async exportContacts(type, options = {}) {
            try {
                if (window.ContactExportManager) {
                    return await window.ContactExportManager.exportByType(type, options);
                }
                throw new Error('ContactExportManager not available');
            } catch (error) {
                if (window.WupeErrorHandler) {
                    WupeErrorHandler.handle(error, {
                        module: MODULE_NAME,
                        action: 'exportContacts'
                    });
                }
                throw error;
            }
        }
    };

})(window);

