/**
 * 29-number-checker - 号码检测核心逻辑
 */

(function(window) {
    'use strict';

    window.NumberCheckerCore = {
        // 状态
        isChecking: false,
        isPaused: false,
        currentIndex: 0,
        results: [],
        numbers: [],
        checkInterval: 1000, // 默认检测间隔(ms)
        
        /**
         * 开始检测
         */
        async startChecking(numbers, interval = 1000) {
            if (this.isChecking) {
                console.warn('[NumberChecker] 已有检测任务在进行中');
                return false;
            }

            this.numbers = numbers;
            this.checkInterval = interval;
            this.currentIndex = 0;
            this.results = [];
            this.isChecking = true;
            this.isPaused = false;

            console.log(`[NumberChecker] 开始检测 ${numbers.length} 个号码，间隔 ${interval}ms`);
            this.triggerEvent('checkingStarted', { total: numbers.length });

            await this.processNext();
            return true;
        },

        /**
         * 处理下一个号码
         */
        async processNext() {
            if (!this.isChecking || this.isPaused) return;

            if (this.currentIndex >= this.numbers.length) {
                this.completeChecking();
                return;
            }

            const number = this.numbers[this.currentIndex];
            this.triggerEvent('checkingNumber', { 
                number, 
                index: this.currentIndex,
                total: this.numbers.length 
            });

            try {
                const result = await this.checkNumber(number);
                this.results.push(result);
                
                this.triggerEvent('numberChecked', {
                    ...result,
                    index: this.currentIndex,
                    total: this.numbers.length,
                    progress: Math.round(((this.currentIndex + 1) / this.numbers.length) * 100)
                });

            } catch (error) {
                console.error(`[NumberChecker] 检测号码 ${number} 失败:`, error);
                this.results.push({
                    number,
                    registered: false,
                    error: error.message
                });
            }

            this.currentIndex++;

            // 继续下一个
            if (this.currentIndex < this.numbers.length && this.isChecking && !this.isPaused) {
                setTimeout(() => this.processNext(), this.checkInterval);
            } else if (this.currentIndex >= this.numbers.length) {
                this.completeChecking();
            }
        },

        /**
         * 检测单个号码
         * 使用 WPP Bridge 跨上下文调用页面 API
         */
        async checkNumber(number) {
            // 格式化号码
            const formattedNumber = this.formatNumber(number);
            
            try {
                // 🔧 方法1: 使用 WPPBridgeClient 桥接（推荐，解决上下文隔离问题）
                if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                    console.log(`[NumberChecker] 使用 WPPBridgeClient 检测: ${formattedNumber}`);
                    try {
                        const result = await window.WPPBridgeClient._sendRequest('QUERY_NUMBER_EXISTS', { 
                            number: formattedNumber 
                        });
                        console.log(`[NumberChecker] WPPBridgeClient 结果:`, result);
                        
                        if (result && result.exists) {
                            return {
                                number: number,
                                formattedNumber: formattedNumber,
                                registered: true,
                                wid: result.wid || null,
                                isBusiness: result.isBusiness || false,
                                businessInfo: result.bizInfo || null
                            };
                        } else {
                            return {
                                number: number,
                                formattedNumber: formattedNumber,
                                registered: false
                            };
                        }
                    } catch (bridgeError) {
                        console.warn(`[NumberChecker] WPPBridgeClient 失败:`, bridgeError.message);
                        // 继续尝试其他方法
                    }
                }
                
                // 🔧 方法2: 使用 postMessage 直接与页面上下文通信
                console.log(`[NumberChecker] 使用 postMessage 检测: ${formattedNumber}`);
                const result = await this.queryNumberViaPostMessage(formattedNumber);
                
                if (result && result.exists) {
                    return {
                        number: number,
                        formattedNumber: formattedNumber,
                        registered: true,
                        wid: result.wid || null,
                        isBusiness: result.isBusiness || false,
                        businessInfo: result.bizInfo || null
                    };
                } else if (result && result.exists === false) {
                    return {
                        number: number,
                        formattedNumber: formattedNumber,
                        registered: false
                    };
                }
                
                throw new Error('没有可用的号码检测方法');
            } catch (error) {
                console.error(`[NumberChecker] 检测号码 ${number} 出错:`, error);
                return {
                    number: number,
                    formattedNumber: formattedNumber,
                    registered: false,
                    error: error.message
                };
            }
        },
        
        /**
         * 通过 postMessage 查询号码（跨上下文通信）
         */
        queryNumberViaPostMessage(formattedNumber) {
            return new Promise((resolve, reject) => {
                const requestId = 'nc_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                
                // 监听响应
                const handler = (event) => {
                    if (event.source !== window) return;
                    if (!event.data || event.data.type !== 'NUMBER_CHECK_RESPONSE') return;
                    if (event.data.requestId !== requestId) return;
                    
                    window.removeEventListener('message', handler);
                    clearTimeout(timeout);
                    
                    if (event.data.error) {
                        reject(new Error(event.data.error));
                    } else {
                        resolve(event.data.result);
                    }
                };
                
                window.addEventListener('message', handler);
                
                // 超时处理
                const timeout = setTimeout(() => {
                    window.removeEventListener('message', handler);
                    reject(new Error('号码检测超时'));
                }, 10000);
                
                // 发送请求到页面上下文
                window.postMessage({
                    type: 'NUMBER_CHECK_REQUEST',
                    requestId: requestId,
                    number: formattedNumber
                }, '*');
            });
        },

        /**
         * 格式化号码
         */
        formatNumber(number) {
            // 移除所有非数字字符
            let cleaned = String(number).replace(/\D/g, '');
            
            // 如果已经是 @c.us 格式，直接返回
            if (String(number).includes('@c.us')) {
                return number;
            }
            
            // 添加 @c.us 后缀
            return `${cleaned}@c.us`;
        },

        /**
         * 暂停检测
         */
        pauseChecking() {
            if (this.isChecking && !this.isPaused) {
                this.isPaused = true;
                this.triggerEvent('checkingPaused');
                console.log('[NumberChecker] 检测已暂停');
            }
        },

        /**
         * 继续检测
         */
        resumeChecking() {
            if (this.isChecking && this.isPaused) {
                this.isPaused = false;
                this.triggerEvent('checkingResumed');
                console.log('[NumberChecker] 检测已继续');
                this.processNext();
            }
        },

        /**
         * 停止检测
         */
        stopChecking() {
            this.isChecking = false;
            this.isPaused = false;
            this.triggerEvent('checkingStopped', { results: this.results });
            console.log('[NumberChecker] 检测已停止');
        },

        /**
         * 完成检测
         */
        completeChecking() {
            this.isChecking = false;
            this.isPaused = false;
            
            const stats = this.getStats();
            this.triggerEvent('checkingCompleted', { 
                results: this.results,
                stats 
            });
            
            console.log('[NumberChecker] 检测完成:', stats);
        },

        /**
         * 获取统计信息
         */
        getStats() {
            const registered = this.results.filter(r => r.registered).length;
            const notRegistered = this.results.filter(r => !r.registered && !r.error).length;
            const errors = this.results.filter(r => r.error).length;
            const business = this.results.filter(r => r.isBusiness).length;
            
            return {
                total: this.results.length,
                registered,
                notRegistered,
                errors,
                business
            };
        },

        /**
         * 触发事件
         */
        triggerEvent(eventName, data = {}) {
            const event = new CustomEvent(`numberChecker:${eventName}`, { detail: data });
            window.dispatchEvent(event);
        },

        /**
         * 导出结果到Excel
         * 只导出已注册的号码，过滤掉未注册的
         */
        exportToExcel(results = null) {
            const data = results || this.results;
            if (!data || data.length === 0) {
                toastr.warning('没有可导出的数据');
                return;
            }

            // 只过滤已注册的号码
            const registeredData = data.filter(r => r.registered === true);
            
            if (registeredData.length === 0) {
                toastr.warning('没有已注册的号码可导出');
                return;
            }

            try {
                const exportData = registeredData.map(r => ({
                    '号码': r.number,
                    '格式化号码': r.formattedNumber || '',
                    '是否商业账号': r.isBusiness ? '是' : '否',
                    'WhatsApp ID': r.wid || ''
                }));

                const ws = XLSX.utils.json_to_sheet(exportData);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, '已注册号码');
                
                const fileName = `已注册号码_${new Date().toISOString().slice(0,10)}.xlsx`;
                XLSX.writeFile(wb, fileName);
                
                toastr.success(`导出成功，共 ${registeredData.length} 个已注册号码`);
            } catch (error) {
                console.error('[NumberChecker] 导出失败:', error);
                toastr.error('导出失败: ' + error.message);
            }
        }
    };

})(window);
