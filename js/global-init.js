/**
 * WhatsUp+ Global Initialization Script
 * 
 * 这个脚本负责全局初始化和通用功能
 * 必须在所有其他模块之前加载
 * 
 * @version 1.0.0
 * @author WhatsUp+ Team
 */

(function(window, document) {
    'use strict';


    // ========================================
    // 1. 控制台日志管理
    // ========================================
    
    /**
     * 强制启用console，防止反调试
     * 参考自 in.js 前几行的控制台管理代码
     */
    function forceEnableConsole() {
        try {
            // 保存原始console对象
            const originalConsole = window.console || {};
            
            // 确保hidden属性返回false
            Object.defineProperty(document, 'hidden', {
                get: function() { return false; },
                configurable: true
            });

            // 确保所有console方法可用
            if (typeof window.console === 'undefined') {
                window.console = {
                    log: function() {},
                    info: function() {},
                    warn: function() {},
                    error: function() {},
                    debug: function() {},
                    trace: function() {}
                };
            }

            // 强制log方法可用
            window.console.log = originalConsole.log || function(...args) {
                try {
                    return Function.prototype.apply.call(originalConsole.log, originalConsole, args);
                } catch(e) {
                    // 静默失败
                }
            };

        } catch(error) {
            // 静默处理错误
        }
    }

    // ========================================
    // 2. 全局错误处理（简化版，避免循环）
    // ========================================
    
    /**
     * 全局异常捕获
     * 注意：使用console.log而不是console.error避免触发error事件循环
     */
    let errorHandlerInstalled = false;
    if (!errorHandlerInstalled) {
        errorHandlerInstalled = true;
        
        window.addEventListener('error', function(event) {
            // 使用try-catch包裹，避免错误处理器本身出错
            try {
                // 只记录严重错误，忽略脚本加载错误
                if (event.message && !event.message.includes('Script error')) {
                }
            } catch(e) {
                // 静默处理
            }
            
            // 不阻止默认行为，让Chrome正常处理
            return true;
        }, true);

        /**
         * 未处理的Promise rejection
         */
        window.addEventListener('unhandledrejection', function(event) {
            try {
            } catch(e) {
                // 静默处理
            }
        });
    }

    // ========================================
    // 3. 全局工具函数
    // ========================================
    
    window.WupeUtils = window.WupeUtils || {};

    /**
     * 格式化时间问候语
     * @returns {string} 根据时间返回问候语
     */
    WupeUtils.getGreeting = function() {
        const hour = (new Date()).getHours();
        if (hour <= 5) return 'Bom dia';
        if (hour < 12) return 'Bom dia';
        if (hour < 18) return 'Boa tarde';
        return 'Boa noite';
    };

    /**
     * 生成随机ID
     * @param {number} length - ID长度
     * @returns {string} 随机ID
     */
    WupeUtils.generateId = function(length = 11) {
        return Math.random().toString(36).substr(2, length).toUpperCase();
    };

    /**
     * 计算对象大小（MB）
     * @param {Object} obj - 要计算的对象
     * @returns {number} 大小（MB）
     */
    WupeUtils.getObjectSizeMB = function(obj) {
        let size = 0;
        for (let [, value] of Object.entries(obj)) {
            size += value.toString().length;
        }
        return size / 1048576; // 转换为MB
    };

    /**
     * 下载文件（Blob下载）
     * @param {string} content - 文件内容
     * @param {string} filename - 文件名
     * @param {string} mimeType - MIME类型
     */
    WupeUtils.downloadFile = function(content, filename, mimeType = 'application/json;charset=utf-8;') {
        const blob = new Blob([content], { type: mimeType });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        link.href = url;
        link.style = 'visibility:hidden';
        link.download = filename;
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // 清理URL对象
        URL.revokeObjectURL(url);
    };

    /**
     * 延迟执行（Promise版本）
     * @param {number} ms - 延迟毫秒数
     * @returns {Promise}
     */
    WupeUtils.delay = function(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    };

    /**
     * 随机延迟（在min和max之间）
     * @param {number} min - 最小延迟
     * @param {number} max - 最大延迟
     * @returns {Promise}
     */
    WupeUtils.randomDelay = function(min, max) {
        const delay = Math.floor(Math.random() * (max - min + 1) + min);
        return WupeUtils.delay(delay);
    };

    /**
     * 安全的JSON解析
     * @param {string} jsonString - JSON字符串
     * @param {*} defaultValue - 解析失败时的默认值
     * @returns {*} 解析结果或默认值
     */
    WupeUtils.safeJSONParse = function(jsonString, defaultValue = null) {
        try {
            return JSON.parse(jsonString);
        } catch(e) {
            console.warn('[WhatsUp+] JSON parse error:', e);
            return defaultValue;
        }
    };

    /**
     * Base64图片转File对象
     * @param {string} base64 - Base64字符串
     * @param {string} filename - 文件名
     * @returns {File} File对象
     */
    WupeUtils.base64ToFile = function(base64, filename) {
        const arr = base64.split(',');
        const mime = arr[0].match(/:(.*?);/)[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        
        while(n--) {
            u8arr[n] = bstr.charCodeAt(n);
        }
        
        return new File([u8arr], filename, { type: mime });
    };

    /**
     * 转义正则表达式特殊字符
     * @param {string} str - 要转义的字符串
     * @returns {string} 转义后的字符串
     */
    WupeUtils.escapeRegExp = function(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    };

    // ========================================
    // 4. 全局存储辅助函数
    // ========================================
    
    /**
     * 触发保存到本地存储的事件
     * @param {string} key - 键名
     * @param {*} value - 值
     */
    WupeUtils.saveToStorage = function(key, value) {
        try {
            const event = new CustomEvent('SalvaNoBd', {
                detail: {
                    msg: key,
                    dir: typeof value === 'string' ? value : JSON.stringify(value)
                }
            });
            window.dispatchEvent(event);
        } catch(error) {
            console.error('[WhatsUp+] Save to storage error:', error);
        }
    };

    /**
     * 触发从本地存储删除的事件
     * @param {string} key - 键名
     */
    WupeUtils.deleteFromStorage = function(key) {
        try {
            const event = new CustomEvent('DeletaDoBd', {
                detail: { msg: key }
            });
            window.dispatchEvent(event);
        } catch(error) {
            console.error('[WhatsUp+] Delete from storage error:', error);
        }
    };

    // ========================================
    // 5. 模块加载状态跟踪
    // ========================================
    
    window.WupeModules = window.WupeModules || {
        loaded: [],
        failed: [],
        pending: []
    };

    /**
     * 注册模块已加载
     * @param {string} moduleName - 模块名称
     */
    WupeModules.register = function(moduleName) {
        if (!this.loaded.includes(moduleName)) {
            this.loaded.push(moduleName);
            if (window.WupeDebug) {
                WupeDebug.log(`[WhatsUp+] ✅ Module loaded: ${moduleName}`);
            }
        }
    };

    /**
     * 注册模块加载失败
     * @param {string} moduleName - 模块名称
     * @param {Error} error - 错误对象
     */
    WupeModules.registerError = function(moduleName, error) {
        if (!this.failed.includes(moduleName)) {
            this.failed.push(moduleName);
            console.error(`[WhatsUp+] ❌ Module failed: ${moduleName}`, error);
        }
    };

    /**
     * 检查所有模块是否已加载
     * @returns {boolean}
     */
    WupeModules.allLoaded = function() {
        return this.pending.length === 0 && this.failed.length === 0;
    };

    /**
     * 获取加载状态报告
     * @returns {Object}
     */
    WupeModules.getStatus = function() {
        return {
            loaded: this.loaded.length,
            failed: this.failed.length,
            pending: this.pending.length,
            modules: {
                loaded: this.loaded,
                failed: this.failed,
                pending: this.pending
            }
        };
    };

    // ========================================
    // 6. 性能监控
    // ========================================
    
    window.WupePerf = window.WupePerf || {};

    /**
     * 记录性能标记
     * @param {string} name - 标记名称
     */
    WupePerf.mark = function(name) {
        if (window.performance && window.performance.mark) {
            try {
                window.performance.mark(name);
            } catch(e) {
                console.warn('[WhatsUp+] Performance mark error:', e);
            }
        }
    };

    /**
     * 测量性能
     * @param {string} name - 测量名称
     * @param {string} startMark - 开始标记
     * @param {string} endMark - 结束标记
     * @returns {number|null} 耗时（毫秒）
     */
    WupePerf.measure = function(name, startMark, endMark) {
        if (window.performance && window.performance.measure) {
            try {
                window.performance.measure(name, startMark, endMark);
                const measures = window.performance.getEntriesByName(name);
                if (measures.length > 0) {
                    return measures[0].duration;
                }
            } catch(e) {
                console.warn('[WhatsUp+] Performance measure error:', e);
            }
        }
        return null;
    };

    // ========================================
    // 7. 全局错误处理
    // ========================================
    
    /**
     * 设置全局错误捕获
     */
    function setupGlobalErrorHandling() {
        // 等待错误处理器加载
        const waitForErrorHandler = setInterval(() => {
            if (window.WupeErrorHandler) {
                clearInterval(waitForErrorHandler);
                
                // 捕获未处理的错误
                window.addEventListener('error', function(event) {
                    window.WupeErrorHandler.handle(event.error || event.message, {
                        module: 'Global',
                        type: 'uncaught',
                        file: event.filename,
                        line: event.lineno,
                        col: event.colno,
                        showToUser: false // 不显示给用户，只记录
                    });
                });

                // 捕获未处理的Promise rejection
                window.addEventListener('unhandledrejection', function(event) {
                    window.WupeErrorHandler.handle(event.reason, {
                        module: 'Promise',
                        type: 'unhandledrejection',
                        showToUser: false // 不显示给用户，只记录
                    });
                });

                if (window.WupeDebug) {
                    WupeDebug.log('[WhatsUp+] ✅ Global error handling enabled');
                }
            }
        }, 100);
        
        // 超时后停止等待
        setTimeout(() => clearInterval(waitForErrorHandler), 5000);
    }

    // ========================================
    // 8. 执行初始化
    // ========================================
    
    // 强制启用console
    forceEnableConsole();
    
    // 设置全局错误处理
    setupGlobalErrorHandling();

    // 标记初始化开始
    WupePerf.mark('wupe-init-start');

    // 等待DOM加载完成
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            WupePerf.mark('wupe-dom-ready');
        });
    } else {
        WupePerf.mark('wupe-dom-ready');
    }

    // 标记全局初始化完成
    WupePerf.mark('wupe-init-end');
    WupePerf.measure('wupe-initialization', 'wupe-init-start', 'wupe-init-end');

    window.WupeVersion = {
        extension: '1.0.0',
        init: '1.0.0',
        timestamp: new Date().toISOString()
    };

})(window, document);

