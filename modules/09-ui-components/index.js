/**
 * 09-ui-components - 模块入口
 * UI组件库
 */

(function(window) {
    'use strict';

    const MODULE_NAME = '09-ui-components';

    AsyncUtils.waitForCondition(() => {
        return window.UIComponentsCore && window.UIComponentsUI;
    }).then(() => {
        window.UIComponentsCore.init();
        window.UIComponentsUI.init();

        window.UIComponents = {
            createButton: (config) => window.UIComponentsCore.createButton(config),
            createModal: (config) => window.UIComponentsCore.createModal(config),
            createCard: (config) => window.UIComponentsCore.createCard(config)
        };

        if (window.WupeDebug) {
            WupeDebug.log(`[${MODULE_NAME}] ✅ Module ready`);
        }
    }).catch(error => {
        console.error(`[${MODULE_NAME}] Initialization failed:`, error);
    });

})(window);

