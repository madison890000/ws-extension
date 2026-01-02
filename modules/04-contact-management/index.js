/**
 * 04-contact-management - 模块入口
 */

(function(window) {
    'use strict';

    const MODULE_NAME = '04-contact-management';

    // 等待依赖加载
    AsyncUtils.waitForCondition(() => {
        return window.ContactManagementLocales &&
               window.ContactManagementStorage &&
               window.ContactManagementCore &&
               window.ContactManagementUI &&
               window.ContactManagementIntegration;
    }).then(() => {
        // 初始化模块
        window.ContactManagementCore.init();
        window.ContactManagementUI.init();
        window.ContactManagementIntegration.init();

        // 暴露全局接口
        window.ContactManagement = {
            show: () => window.ContactManagementUI.show(),
            exportContacts: (type, options) => window.ContactManagementCore.exportContacts(type, options),
            getAllContacts: () => window.ContactManagementCore.getAllContacts()
        };

        if (window.WupeDebug) {
            WupeDebug.log(`[${MODULE_NAME}] ✅ Module ready`);
        }
    }).catch(error => {
        console.error(`[${MODULE_NAME}] Module initialization failed:`, error);
    });

})(window);

