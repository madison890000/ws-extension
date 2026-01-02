/**
 * 群组销毁器 - 使用完整的 WPP.group API
 * 基于控制台显示的可用方法实现可靠的群组销毁功能
 */

(function() {
    'use strict';

    class GroupDestroyer {
        constructor() {
            this.isDestroying = false;
            this.destroyQueue = [];
            this.stats = {
                total: 0,
                success: 0,
                failed: 0,
                errors: []
            };
        }

        /**
         * 销毁群组 - 主要方法
         * @param {Array} groupIds - 群组ID数组
         * @returns {Object} 销毁结果统计
         */
        async destroyGroups(groupIds) {
            if (this.isDestroying) {
                throw new Error('正在进行销毁操作，请等待完成');
            }

            this.isDestroying = true;
            this.destroyQueue = [...groupIds];
            this.resetStats(groupIds.length);

            console.log(`[GroupDestroyer] 🚀 开始销毁 ${groupIds.length} 个群组`);

            try {
                for (let i = 0; i < groupIds.length; i++) {
                    const groupId = groupIds[i];
                    const progress = `${i + 1}/${groupIds.length}`;
                    
                    console.log(`[GroupDestroyer] 📋 处理群组 ${progress}: ${groupId}`);
                    
                    try {
                        const result = await this.destroySingleGroup(groupId);
                        
                        if (result.success) {
                            this.stats.success++;
                            console.log(`[GroupDestroyer] ✅ 群组销毁成功 ${progress}:`, result);
                            this.showNotification(`群组销毁成功 ${progress}`, 'success');
                        } else {
                            throw new Error(result.error || '未知错误');
                        }
                        
                    } catch (error) {
                        this.stats.failed++;
                        this.stats.errors.push({
                            groupId,
                            error: error.message
                        });
                        
                        console.error(`[GroupDestroyer] ❌ 群组销毁失败 ${progress}:`, error);
                        this.showNotification(`群组销毁失败 ${progress}: ${error.message}`, 'error');
                    }
                    
                    // 进度间隔，避免操作过快
                    if (i < groupIds.length - 1) {
                        console.log(`[GroupDestroyer] ⏳ 等待 3 秒...`);
                        await this.sleep(3000);
                    }
                }
                
                return this.getDestroyResults();
                
            } finally {
                this.isDestroying = false;
                this.destroyQueue = [];
            }
        }

        /**
         * 销毁单个群组 - 使用多种方法确保成功
         * @param {string} groupId - 群组ID
         * @returns {Object} 操作结果
         */
        async destroySingleGroup(groupId) {
            console.log(`[GroupDestroyer] 🎯 开始销毁群组: ${groupId}`);
            
            // 方法1: 使用 WPP.group.leave (推荐)
            try {
                if (window.WPP?.group?.leave) {
                    console.log(`[GroupDestroyer] 🚪 尝试方法1: WPP.group.leave`);
                    
                    const leaveResult = await this.withTimeout(
                        window.WPP.group.leave(groupId),
                        10000, // 10秒超时
                        '离开群组超时'
                    );
                    
                    console.log(`[GroupDestroyer] ✅ 方法1成功:`, leaveResult);
                    return { success: true, method: 'WPP.group.leave', result: leaveResult };
                }
            } catch (error) {
                console.warn(`[GroupDestroyer] ⚠️ 方法1失败:`, error.message);
            }

            // 方法2: 使用 WPP.chat.delete (备用)
            try {
                if (window.WPP?.chat?.delete) {
                    console.log(`[GroupDestroyer] 🗑️ 尝试方法2: WPP.chat.delete`);
                    
                    const deleteResult = await this.withTimeout(
                        window.WPP.chat.delete(groupId),
                        8000, // 8秒超时
                        '删除对话超时'
                    );
                    
                    console.log(`[GroupDestroyer] ✅ 方法2成功:`, deleteResult);
                    return { success: true, method: 'WPP.chat.delete', result: deleteResult };
                }
            } catch (error) {
                console.warn(`[GroupDestroyer] ⚠️ 方法2失败:`, error.message);
            }

            // 方法3: 使用 WUPE API (兼容性备用)
            try {
                if (window.WUPE?.group?.leave) {
                    console.log(`[GroupDestroyer] 🔄 尝试方法3: WUPE.group.leave`);
                    
                    const wupeResult = await this.withTimeout(
                        window.WUPE.group.leave(groupId),
                        8000,
                        'WUPE离开群组超时'
                    );
                    
                    if (wupeResult && wupeResult.success !== false) {
                        console.log(`[GroupDestroyer] ✅ 方法3成功:`, wupeResult);
                        return { success: true, method: 'WUPE.group.leave', result: wupeResult };
                    } else {
                        throw new Error('WUPE返回失败结果: ' + JSON.stringify(wupeResult));
                    }
                }
            } catch (error) {
                console.warn(`[GroupDestroyer] ⚠️ 方法3失败:`, error.message);
            }

            // 方法4: 尝试获取群组信息并使用其他API
            try {
                if (window.WPP?.group?.getGroupMetadata) {
                    console.log(`[GroupDestroyer] 📊 尝试方法4: 获取群组信息后处理`);
                    
                    const metadata = await window.WPP.group.getGroupMetadata(groupId);
                    console.log(`[GroupDestroyer] 📋 群组信息:`, metadata);
                    
                    // 如果能获取到群组信息，再次尝试离开
                    if (metadata && window.WPP?.group?.leave) {
                        const retryResult = await window.WPP.group.leave(groupId);
                        console.log(`[GroupDestroyer] ✅ 方法4成功:`, retryResult);
                        return { success: true, method: 'WPP.group.leave (retry)', result: retryResult };
                    }
                }
            } catch (error) {
                console.warn(`[GroupDestroyer] ⚠️ 方法4失败:`, error.message);
            }

            // 所有方法都失败
            const errorMsg = `所有销毁方法都失败了。群组ID: ${groupId}`;
            console.error(`[GroupDestroyer] ❌ ${errorMsg}`);
            return { success: false, error: errorMsg };
        }

        /**
         * 为 Promise 添加超时处理
         * @param {Promise} promise - 要执行的 Promise
         * @param {number} timeout - 超时时间（毫秒）
         * @param {string} errorMsg - 超时错误信息
         * @returns {Promise} 带超时的 Promise
         */
        async withTimeout(promise, timeout, errorMsg) {
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error(errorMsg)), timeout);
            });
            
            return Promise.race([promise, timeoutPromise]);
        }

        /**
         * 重置统计信息
         * @param {number} total - 总数
         */
        resetStats(total) {
            this.stats = {
                total: total,
                success: 0,
                failed: 0,
                errors: []
            };
        }

        /**
         * 获取销毁结果
         * @returns {Object} 结果统计
         */
        getDestroyResults() {
            const results = {
                ...this.stats,
                successRate: this.stats.total > 0 ? (this.stats.success / this.stats.total * 100).toFixed(1) : 0
            };
            
            console.log(`[GroupDestroyer] 📊 销毁结果:`, results);
            return results;
        }

        /**
         * 显示通知
         * @param {string} message - 通知消息
         * @param {string} type - 通知类型
         */
        showNotification(message, type = 'info') {
            try {
                if (typeof toastr !== 'undefined') {
                    toastr[type](message);
                } else if (typeof alertify !== 'undefined') {
                    alertify.notify(message, type, 3);
                } else {
                    console.log(`[GroupDestroyer] [${type.toUpperCase()}] ${message}`);
                }
            } catch (error) {
                console.log(`[GroupDestroyer] [${type.toUpperCase()}] ${message}`);
            }
        }

        /**
         * 睡眠函数
         * @param {number} ms - 毫秒数
         * @returns {Promise} Promise
         */
        sleep(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }

        /**
         * 检查 API 可用性
         * @returns {Object} API 可用性报告
         */
        checkAPIAvailability() {
            const apis = {
                'WPP.group.leave': !!(window.WPP?.group?.leave),
                'WPP.chat.delete': !!(window.WPP?.chat?.delete),
                'WPP.group.getGroupMetadata': !!(window.WPP?.group?.getGroupMetadata),
                'WUPE.group.leave': !!(window.WUPE?.group?.leave),
            };
            
            console.log('[GroupDestroyer] 🔍 API 可用性检查:', apis);
            return apis;
        }

        /**
         * 获取状态
         * @returns {Object} 当前状态
         */
        getStatus() {
            return {
                isDestroying: this.isDestroying,
                queueLength: this.destroyQueue.length,
                stats: this.stats
            };
        }
    }

    // 创建全局实例
    window.GroupDestroyer = new GroupDestroyer();
    
    console.log('[GroupDestroyer] ✅ 群组销毁器已加载');

})();
