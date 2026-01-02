/**
 * 07-multimedia - 用户界面
 */

(function(window) {
    'use strict';

    window.MultimediaUI = {
        initialized: false,

        init() {
            if (this.initialized) return;
            this.initialized = true;
            if (window.WupeDebug) {
                WupeDebug.log('[07-multimedia] UI initialized');
            }
        },

        show() {
            if (!this.initialized) this.init();
        }
    };

})(window);

