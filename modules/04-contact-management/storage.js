/**
 * 04-contact-management - 数据存储
 */

(function(window) {
    'use strict';

    const MODULE_NAME = '04-contact-management';
    const STORAGE_KEY = 'contact_management_data';

    window.ContactManagementStorage = {
        /**
         * 保存联系人数据
         */
        async save(data) {
            try {
                await chrome.storage.local.set({ [STORAGE_KEY]: data });
                return true;
            } catch (error) {
                console.error(`[${MODULE_NAME}] Storage save failed:`, error);
                return false;
            }
        },

        /**
         * 获取联系人数据
         */
        async get() {
            try {
                const result = await chrome.storage.local.get(STORAGE_KEY);
                return result[STORAGE_KEY] || null;
            } catch (error) {
                console.error(`[${MODULE_NAME}] Storage get failed:`, error);
                return null;
            }
        },

        /**
         * 清除联系人数据
         */
        async clear() {
            try {
                await chrome.storage.local.remove(STORAGE_KEY);
                return true;
            } catch (error) {
                console.error(`[${MODULE_NAME}] Storage clear failed:`, error);
                return false;
            }
        }
    };

})(window);

