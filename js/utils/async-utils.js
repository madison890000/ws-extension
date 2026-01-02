/**
 * 异步工具函数
 * 替换项目中重复的延迟、等待、重试逻辑
 */

(function(window) {
    'use strict';

    const AsyncUtils = {
        /**
         * 延迟执行
         * 替代: await new Promise(resolve => setTimeout(resolve, ms))
         */
        delay(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        },

        /**
         * 等待条件满足
         * 替代重复的 setInterval + setTimeout 检查逻辑
         */
        waitForCondition(condition, options = {}) {
            const {
                timeout = 10000,
                interval = 100,
                timeoutError = '等待超时'
            } = options;

            return new Promise((resolve, reject) => {
                const startTime = Date.now();
                
                const check = () => {
                    try {
                        if (condition()) {
                            resolve();
                            return;
                        }
                        
                        if (Date.now() - startTime >= timeout) {
                            reject(new Error(timeoutError));
                            return;
                        }
                        
                        setTimeout(check, interval);
                    } catch (error) {
                        reject(error);
                    }
                };
                
                check();
            });
        },

        /**
         * 等待元素出现
         * 专门用于等待 DOM 元素
         */
        waitForElement(selector, options = {}) {
            return this.waitForCondition(
                () => document.querySelector(selector),
                { timeoutError: `元素未找到: ${selector}`, ...options }
            ).then(() => document.querySelector(selector));
        },

        /**
         * 自动重试函数
         */
        async retry(fn, options = {}) {
            const { retries = 3, delay = 1000 } = options;
            let lastError;

            for (let i = 0; i <= retries; i++) {
                try {
                    return await fn();
                } catch (error) {
                    lastError = error;
                    if (i < retries) {
                        await this.delay(delay * (i + 1));
                    }
                }
            }
            throw lastError;
        }
    };

    window.AsyncUtils = AsyncUtils;

    if (window.WupeDebug) {
        WupeDebug.log('[AsyncUtils] ✅ Initialized');
    }

})(window);


