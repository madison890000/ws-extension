/**
 * 04-contact-management - 用户界面
 * 联系人管理界面组件
 */

(function(window) {
    'use strict';

    const MODULE_NAME = '04-contact-management';

    window.ContactManagementUI = {
        initialized: false,

        /**
         * 初始化UI
         */
        init() {
            if (this.initialized) {
                console.warn(`[${MODULE_NAME}] UI already initialized`);
                return;
            }

            if (window.WupeDebug) {
                WupeDebug.log(`[${MODULE_NAME}] UI initializing...`);
            }

            this.initialized = true;

            if (window.WupeDebug) {
                WupeDebug.log(`[${MODULE_NAME}] UI initialized successfully`);
            }
        },

        /**
         * 显示联系人管理界面
         */
        show() {
            if (!this.initialized) {
                this.init();
            }

            // 使用现有的 ContactExportManager UI
            if (window.ContactExportManager && window.ContactExportManager.showExportModal) {
                window.ContactExportManager.showExportModal();
            }
        }
    };

})(window);

