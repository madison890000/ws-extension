/**
 * 数据处理工具函数
 * 替换项目中重复的 JSON 和数据处理逻辑
 */

(function(window) {
    'use strict';

    const DataUtils = {
        /**
         * 安全的 JSON 解析
         * 替代重复的 try-catch JSON.parse
         */
        safeJsonParse(jsonString, defaultValue = null) {
            try {
                return JSON.parse(jsonString);
            } catch (error) {
                if (window.WupeDebug) {
                    WupeDebug.log('[DataUtils] JSON解析失败:', error);
                }
                return defaultValue;
            }
        },

        /**
         * 安全的 JSON 序列化
         */
        safeJsonStringify(data, defaultValue = '{}') {
            try {
                return JSON.stringify(data);
            } catch (error) {
                if (window.WupeDebug) {
                    WupeDebug.log('[DataUtils] JSON序列化失败:', error);
                }
                return defaultValue;
            }
        }
    };

    window.DataUtils = DataUtils;

    if (window.WupeDebug) {
        WupeDebug.log('[DataUtils] ✅ Initialized');
    }

})(window);


