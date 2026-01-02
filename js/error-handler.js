/**
 * WhatsUp+ Error Handler
 * 统一的错误处理和日志记录系统
 * 
 * @version 1.0.0
 * @author WhatsUp+ Team
 */

(function(window) {
    'use strict';

    /**
     * 错误处理器类
     */
    class WupeErrorHandler {
        constructor() {
            this.errors = [];
            this.listeners = [];
            this.maxErrors = 100; // 最多保存100个错误
        }

        /**
         * 处理错误
         * @param {Error|string} error - 错误对象或消息
         * @param {Object} context - 错误上下文信息
         * @returns {string} 错误ID
         */
        handle(error, context = {}) {
            const errorObj = this._normalizeError(error, context);
            
            // 记录错误
            this._logError(errorObj);
            
            // 保存错误
            this._storeError(errorObj);
            
            // 通知监听器
            this._notifyListeners(errorObj);
            
            // 显示用户提示（如果需要）
            if (context.showToUser !== false) {
                this._showUserMessage(errorObj);
            }
            
            // 尝试恢复
            if (context.recovery && typeof context.recovery === 'function') {
                try {
                    context.recovery();
                } catch (recoveryError) {
                    console.error('[ErrorHandler] Recovery failed:', recoveryError);
                }
            }
            
            return errorObj.id;
        }

        /**
         * 标准化错误对象
         * @private
         */
        _normalizeError(error, context) {
            const timestamp = new Date().toISOString();
            const id = this._generateErrorId();
            
            let errorObj = {
                id: id,
                timestamp: timestamp,
                type: 'UNKNOWN',
                message: '',
                stack: null,
                context: context,
                userAgent: navigator.userAgent,
                url: window.location.href
            };

            if (error instanceof Error) {
                errorObj.type = this._classifyError(error);
                errorObj.message = error.message;
                errorObj.stack = error.stack;
                errorObj.name = error.name;
            } else if (typeof error === 'string') {
                errorObj.type = 'STRING_ERROR';
                errorObj.message = error;
            } else if (typeof error === 'object') {
                errorObj.type = 'OBJECT_ERROR';
                errorObj.message = error.message || JSON.stringify(error);
                errorObj.data = error;
            }

            return errorObj;
        }

        /**
         * 错误分类
         * @private
         */
        _classifyError(error) {
            if (error instanceof TypeError) return 'TYPE_ERROR';
            if (error instanceof ReferenceError) return 'REFERENCE_ERROR';
            if (error instanceof SyntaxError) return 'SYNTAX_ERROR';
            if (error instanceof RangeError) return 'RANGE_ERROR';
            
            if (error.name === 'NetworkError') return 'NETWORK_ERROR';
            if (error.name === 'AbortError') return 'ABORT_ERROR';
            
            if (error.message) {
                if (error.message.includes('timeout')) return 'TIMEOUT';
                if (error.message.includes('permission')) return 'PERMISSION';
                if (error.message.includes('404')) return 'NOT_FOUND';
                if (error.message.includes('401') || error.message.includes('403')) return 'UNAUTHORIZED';
                if (error.message.includes('500') || error.message.includes('502') || error.message.includes('503')) return 'SERVER_ERROR';
            }
            
            return 'UNKNOWN';
        }

        /**
         * 记录错误到控制台
         * @private
         */
        _logError(errorObj) {
            const prefix = `[ErrorHandler] ${errorObj.type}`;
            const contextStr = errorObj.context.module ? `[${errorObj.context.module}]` : '';
            
            console.group(`%c${prefix} ${contextStr}`, 'color: #e74c3c; font-weight: bold');
            console.error('Message:', errorObj.message);
            if (errorObj.stack) {
                console.error('Stack:', errorObj.stack);
            }
            if (Object.keys(errorObj.context).length > 0) {
                console.log('Context:', errorObj.context);
            }
            console.log('Time:', errorObj.timestamp);
            console.log('ID:', errorObj.id);
            console.groupEnd();
        }

        /**
         * 保存错误到内存
         * @private
         */
        _storeError(errorObj) {
            this.errors.push(errorObj);
            
            // 限制错误数量
            if (this.errors.length > this.maxErrors) {
                this.errors.shift();
            }

            // 同时保存到 Chrome Storage（异步）
            this._saveToStorage(errorObj);
        }

        /**
         * 保存到 Chrome Storage
         * @private
         */
        async _saveToStorage(errorObj) {
            try {
                // 检查 Chrome 运行时是否仍然有效
                if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.id) {
                    return;
                }

                try {
                    const result = await chrome.storage.local.get(['error_logs']);
                    const logs = result.error_logs || [];
                    
                    // 只保存简化的错误信息
                    const simplifiedError = {
                        id: errorObj.id,
                        timestamp: errorObj.timestamp,
                        type: errorObj.type,
                        message: errorObj.message,
                        module: errorObj.context.module,
                        url: errorObj.url
                    };
                    
                    logs.push(simplifiedError);
                    
                    // 只保留最近100条
                    if (logs.length > 100) {
                        logs.shift();
                    }
                    
                    await chrome.storage.local.set({ error_logs: logs });
                } catch (e) {
                    // 忽略上下文失效错误
                    if (e.message && e.message.includes('Extension context invalidated')) {
                        console.warn('[ErrorHandler] Extension context invalidated, skipping storage save.');
                        return;
                    }
                    throw e;
                }
            } catch (error) {
                console.warn('[ErrorHandler] Failed to save to storage:', error);
            }
        }

        /**
         * 通知监听器
         * @private
         */
        _notifyListeners(errorObj) {
            this.listeners.forEach(listener => {
                try {
                    listener(errorObj);
                } catch (error) {
                    console.error('[ErrorHandler] Listener error:', error);
                }
            });
        }

        /**
         * 显示用户消息
         * @private
         */
        _showUserMessage(errorObj) {
            const message = this._getUserMessage(errorObj.type, errorObj);
            
            // 使用 toastr 显示（如果可用）
            if (typeof toastr !== 'undefined') {
                toastr.error(message, '错误', {
                    timeOut: 5000,
                    closeButton: true,
                    progressBar: true
                });
            } else if (typeof Swal !== 'undefined') {
                // 使用 SweetAlert2（如果可用）
                Swal.fire({
                    icon: 'error',
                    title: '错误',
                    text: message,
                    confirmButtonText: '确定'
                });
            } else {
                // 降级到 alert
                console.warn('[ErrorHandler] No notification library available');
            }
        }

        /**
         * 获取用户友好的错误消息
         * @private
         */
        _getUserMessage(errorType, errorObj) {
            const messages = {
                'NETWORK_ERROR': '网络连接失败，请检查您的网络连接',
                'TIMEOUT': '操作超时，请重试',
                'PERMISSION': '权限不足，请检查扩展权限设置',
                'TYPE_ERROR': '数据格式错误，请联系技术支持',
                'REFERENCE_ERROR': '功能模块加载失败，请刷新页面重试',
                'NOT_FOUND': '请求的资源未找到',
                'UNAUTHORIZED': '未授权或会话已过期，请重新登录',
                'SERVER_ERROR': '服务器错误，请稍后重试',
                'UNKNOWN': '操作失败，请重试'
            };
            
            let message = messages[errorType] || messages['UNKNOWN'];
            
            // 如果有自定义用户消息
            if (errorObj.context.userMessage) {
                message = errorObj.context.userMessage;
            }
            
            return message;
        }

        /**
         * 生成错误ID
         * @private
         */
        _generateErrorId() {
            return 'ERR_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        }

        /**
         * 添加错误监听器
         * @param {Function} listener - 监听器函数
         */
        addListener(listener) {
            if (typeof listener === 'function') {
                this.listeners.push(listener);
            }
        }

        /**
         * 移除错误监听器
         * @param {Function} listener - 监听器函数
         */
        removeListener(listener) {
            const index = this.listeners.indexOf(listener);
            if (index > -1) {
                this.listeners.splice(index, 1);
            }
        }

        /**
         * 获取所有错误
         * @returns {Array} 错误列表
         */
        getErrors() {
            return [...this.errors];
        }

        /**
         * 获取特定类型的错误
         * @param {string} type - 错误类型
         * @returns {Array} 错误列表
         */
        getErrorsByType(type) {
            return this.errors.filter(e => e.type === type);
        }

        /**
         * 获取特定模块的错误
         * @param {string} module - 模块名称
         * @returns {Array} 错误列表
         */
        getErrorsByModule(module) {
            return this.errors.filter(e => e.context.module === module);
        }

        /**
         * 清除所有错误
         */
        clearErrors() {
            this.errors = [];
            console.log('[ErrorHandler] All errors cleared');
        }

        /**
         * 导出错误日志
         * @returns {string} JSON格式的错误日志
         */
        exportErrors() {
            return JSON.stringify(this.errors, null, 2);
        }

        /**
         * 获取错误统计
         * @returns {Object} 统计信息
         */
        getStats() {
            const stats = {
                total: this.errors.length,
                byType: {},
                byModule: {},
                recent: this.errors.slice(-10)
            };

            this.errors.forEach(error => {
                // 按类型统计
                stats.byType[error.type] = (stats.byType[error.type] || 0) + 1;
                
                // 按模块统计
                const module = error.context.module || 'Unknown';
                stats.byModule[module] = (stats.byModule[module] || 0) + 1;
            });

            return stats;
        }
    }

    // 创建全局单例
    window.WupeErrorHandler = new WupeErrorHandler();

    console.log('[ErrorHandler] ✅ Initialized');

})(window);

