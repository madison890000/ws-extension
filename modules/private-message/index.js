/**
 * private-message - 模块入口
 */

(function(window) {
    'use strict';

    const MODULE_NAME = 'private-message';

    AsyncUtils.waitForCondition(() => {
        return window.PrivateMessageCore && window.PrivateMessageUI;
    }).then(() => {
        window.PrivateMessageCore.init();
        window.PrivateMessageUI.init();

        window.PrivateMessage = {
            send: (contact, message) => window.PrivateMessageCore.send(contact, message),
            show: () => window.PrivateMessageUI.show()
        };

        if (window.WupeDebug) {
            WupeDebug.log(`[${MODULE_NAME}] ✅ Module ready`);
        }
    }).catch(error => {
        console.error(`[${MODULE_NAME}] Initialization failed:`, error);
    });

})(window);

