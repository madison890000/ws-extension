/**
 * private-message - 用户界面
 */

(function(window) {
    'use strict';

    window.PrivateMessageUI = {
        initialized: false,

        init() {
            if (this.initialized) return;
            this.initialized = true;
        },

        show() {
            if (!this.initialized) this.init();
        }
    };

})(window);

