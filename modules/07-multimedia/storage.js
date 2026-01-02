/**
 * 07-multimedia - 数据存储
 */

(function(window) {
    'use strict';

    window.MultimediaStorage = {
        async save(data) {
            return await chrome.storage.local.set({ multimedia_data: data });
        },

        async get() {
            const result = await chrome.storage.local.get('multimedia_data');
            return result.multimedia_data || null;
        }
    };

})(window);

