/**
 * 状态消息获取模块
 * 用于获取当前用户发布的所有状态消息
 *
 * @author WhatsUp-Tool
 * @date 2025-12-20
 */

(function() {
    'use strict';

    class StatusMessagesManager {
        constructor() {
            this.statusModule = null;
            this.statusCollection = null;
            this.initialized = false;
            this.initAttempts = 0;
            this.maxInitAttempts = 30;
        }

        /**
         * 初始化模块
         * @returns {Promise<boolean>} 是否初始化成功
         */
        async initialize() {
            console.log('[StatusMessages] 开始初始化...');

            try {
                // 方法 1: 尝试使用 window.require
                if (typeof window.require === 'function') {
                    try {
                        this.statusModule = window.require('WAWebStatusV3');
                        this.statusCollection = window.require('WAWebStatusCollection');

                        if (this.statusModule && this.statusCollection) {
                            this.initialized = true;
                            console.log('[StatusMessages] ✅ 初始化成功 (使用 require)');
                            return true;
                        }
                    } catch (e) {
                        console.log('[StatusMessages] ⚠️ require 方法失败:', e.message);
                    }
                }

                // 方法 2: 尝试使用 Store 对象
                if (window.Store) {
                    this.statusModule = window.Store.StatusV3 || window.Store.Status;
                    this.statusCollection = window.Store.StatusCollection;

                    if (this.statusModule && this.statusCollection) {
                        this.initialized = true;
                        console.log('[StatusMessages] ✅ 初始化成功 (使用 Store)');
                        return true;
                    }
                }

                // 方法 3: 尝试使用 WUPE 对象
                if (window.WUPE && window.WUPE.status) {
                    this.initialized = true;
                    console.log('[StatusMessages] ✅ 初始化成功 (使用 WUPE)');
                    return true;
                }

                console.error('[StatusMessages] ❌ 所有初始化方法都失败');
                return false;

            } catch (error) {
                console.error('[StatusMessages] ❌ 初始化异常:', error);
                return false;
            }
        }

        /**
         * 等待模块加载
         * @returns {Promise<boolean>}
         */
        async waitForModules() {
            console.log('[StatusMessages] 等待模块加载...');

            for (let i = 0; i < this.maxInitAttempts; i++) {
                const success = await this.initialize();
                if (success) {
                    return true;
                }

                console.log(`[StatusMessages] 重试 ${i + 1}/${this.maxInitAttempts}...`);
                await new Promise(resolve => setTimeout(resolve, 1000));
            }

            console.error('[StatusMessages] ❌ 模块加载超时');
            return false;
        }

        /**
         * 获取我的状态对象
         * @returns {Object|null} 状态对象
         */
        getMyStatus() {
            if (!this.initialized) {
                console.error('[StatusMessages] ❌ 模块未初始化');
                return null;
            }

            try {
                // 方法 1: 使用 StatusCollection.StatusCollection.getMyStatus()
                if (this.statusCollection && this.statusCollection.StatusCollection) {
                    const myStatus = this.statusCollection.StatusCollection.getMyStatus();
                    if (myStatus) {
                        console.log('[StatusMessages] ✅ 获取状态成功 (StatusCollection)');
                        return myStatus;
                    }
                }

                // 方法 2: 使用 WUPE.status.myStatus()
                if (window.WUPE && window.WUPE.status && window.WUPE.status.myStatus) {
                    const myStatus = window.WUPE.status.myStatus();
                    if (myStatus) {
                        console.log('[StatusMessages] ✅ 获取状态成功 (WUPE)');
                        return myStatus;
                    }
                }

                // 方法 3: 使用 Store.StatusCollection.getMyStatus()
                if (window.Store && window.Store.StatusCollection && window.Store.StatusCollection.getMyStatus) {
                    const myStatus = window.Store.StatusCollection.getMyStatus();
                    if (myStatus) {
                        console.log('[StatusMessages] ✅ 获取状态成功 (Store)');
                        return myStatus;
                    }
                }

                console.error('[StatusMessages] ❌ 无法获取状态对象');
                return null;

            } catch (error) {
                console.error('[StatusMessages] ❌ 获取状态异常:', error);
                return null;
            }
        }

        /**
         * 获取状态消息列表
         * @returns {Array} 状态消息数组
         */
        getStatusMessages() {
            const myStatus = this.getMyStatus();

            if (!myStatus) {
                console.error('[StatusMessages] ❌ 无法获取状态对象');
                return [];
            }

            try {
                // 尝试不同的访问路径
                let messages = null;

                // 路径 1: msgs._models
                if (myStatus.msgs && myStatus.msgs._models) {
                    messages = myStatus.msgs._models;
                }
                // 路径 2: msgs.models
                else if (myStatus.msgs && myStatus.msgs.models) {
                    messages = myStatus.msgs.models;
                }
                // 路径 3: msgs.getModelsArray()
                else if (myStatus.msgs && typeof myStatus.msgs.getModelsArray === 'function') {
                    messages = myStatus.msgs.getModelsArray();
                }
                // 路径 4: 直接是数组
                else if (Array.isArray(myStatus.msgs)) {
                    messages = myStatus.msgs;
                }

                if (!messages) {
                    console.error('[StatusMessages] ❌ 无法找到消息列表');
                    console.log('[StatusMessages] myStatus 结构:', myStatus);
                    return [];
                }

                // 过滤掉无效的消息
                const validMessages = Array.isArray(messages)
                    ? messages.filter(msg => msg && msg.id)
                    : [];

                console.log(`[StatusMessages] ✅ 找到 ${validMessages.length} 条状态消息`);
                return validMessages;

            } catch (error) {
                console.error('[StatusMessages] ❌ 获取消息列表异常:', error);
                return [];
            }
        }

        /**
         * 获取特定状态消息
         * @param {string} statusId 状态ID
         * @returns {Object|null} 状态消息对象
         */
        getStatusById(statusId) {
            const messages = this.getStatusMessages();
            return messages.find(msg =>
                msg.id?._serialized === statusId ||
                msg.id?.id === statusId
            ) || null;
        }

        /**
         * 获取状态消息的详细信息
         * @param {Object} statusMessage 状态消息对象
         * @returns {Object|null} 格式化的状态信息
         */
        getStatusDetails(statusMessage) {
            if (!statusMessage) return null;

            try {
                return {
                    id: statusMessage.id?._serialized || statusMessage.id?.id || '',
                    type: statusMessage.type || 'unknown',
                    timestamp: statusMessage.t ? statusMessage.t * 1000 : Date.now(),
                    body: statusMessage.body || '',
                    caption: statusMessage.caption || '',
                    mediaKey: statusMessage.mediaKey || null,
                    isViewOnce: statusMessage.isViewOnce || false,
                    mimetype: statusMessage.mimetype || '',
                    isForwarded: statusMessage.isForwarded || false,
                    hasMedia: !!(statusMessage.mediaKey || statusMessage.directPath),
                    // 原始对象（用于调试）
                    _raw: statusMessage
                };
            } catch (error) {
                console.error('[StatusMessages] ❌ 获取状态详情异常:', error);
                return null;
            }
        }

        /**
         * 获取所有状态消息的详细信息
         * @returns {Array} 格式化的状态信息数组
         */
        getAllStatusDetails() {
            const messages = this.getStatusMessages();
            return messages
                .map(msg => this.getStatusDetails(msg))
                .filter(details => details !== null);
        }

        /**
         * 按类型分组状态消息
         * @returns {Object} 按类型分组的消息
         */
        getStatusMessagesByType() {
            const messages = this.getStatusMessages();
            const grouped = {
                text: [],
                image: [],
                video: [],
                audio: [],
                other: []
            };

            messages.forEach(msg => {
                const type = msg.type || 'other';
                if (grouped[type]) {
                    grouped[type].push(msg);
                } else {
                    grouped.other.push(msg);
                }
            });

            return grouped;
        }

        /**
         * 获取最近的状态消息
         * @param {number} count 数量
         * @returns {Array} 最近的状态消息
         */
        getRecentStatusMessages(count = 10) {
            const messages = this.getStatusMessages();
            return messages
                .sort((a, b) => (b.t || 0) - (a.t || 0))
                .slice(0, count);
        }

        /**
         * 检查是否有状态消息
         * @returns {boolean}
         */
        hasStatusMessages() {
            return this.getStatusMessages().length > 0;
        }

        /**
         * 获取状态消息统计
         * @returns {Object} 统计信息
         */
        getStatusStatistics() {
            const messages = this.getStatusMessages();
            const byType = this.getStatusMessagesByType();

            return {
                total: messages.length,
                text: byType.text.length,
                image: byType.image.length,
                video: byType.video.length,
                audio: byType.audio.length,
                other: byType.other.length,
                hasMessages: messages.length > 0
            };
        }

        /**
         * 获取状态的浏览和回复统计
         * @param {Object} statusMessage - 状态消息对象
         * @returns {Promise<Object>} 统计信息 { viewersCount, repliesCount }
         */
        async getStatusViewersAndReplies(statusMessage) {
            if (!statusMessage || !statusMessage.id) {
                console.error('[StatusMessages] ❌ 无效的状态消息对象');
                return { viewersCount: 0, repliesCount: 0 };
            }

            try {
                // 确保 StatusViewersAPI 已初始化
                if (!window.StatusViewersAPI) {
                    console.error('[StatusMessages] ❌ StatusViewersAPI 未加载');
                    return { viewersCount: 0, repliesCount: 0 };
                }

                if (!window.StatusViewersAPI.initialized) {
                    await window.StatusViewersAPI.initialize();
                }

                // 获取状态ID
                const statusId = statusMessage.id._serialized || statusMessage.id.id;
                const statusIdShort = statusMessage.id.id || statusId;

                // 获取统计信息
                const stats = await window.StatusViewersAPI.getStatusStats(statusId, statusIdShort);

                return {
                    viewersCount: stats.viewersCount || 0,
                    repliesCount: stats.repliesCount || 0,
                    hasViewers: stats.hasViewers || false,
                    hasReplies: stats.hasReplies || false
                };

            } catch (error) {
                console.error('[StatusMessages] ❌ 获取浏览和回复统计失败:', error);
                return { viewersCount: 0, repliesCount: 0 };
            }
        }

        /**
         * 获取状态的浏览者详细信息
         * @param {Object} statusMessage - 状态消息对象
         * @returns {Promise<Array>} 浏览者详细信息数组
         */
        async getStatusViewersDetails(statusMessage) {
            if (!statusMessage || !statusMessage.id) {
                console.error('[StatusMessages] ❌ 无效的状态消息对象');
                return [];
            }

            try {
                // 确保 StatusViewersAPI 已初始化
                if (!window.StatusViewersAPI) {
                    console.error('[StatusMessages] ❌ StatusViewersAPI 未加载');
                    return [];
                }

                if (!window.StatusViewersAPI.initialized) {
                    await window.StatusViewersAPI.initialize();
                }

                // 获取状态ID
                const statusId = statusMessage.id._serialized || statusMessage.id.id;

                // 获取浏览者详细信息
                const viewers = await window.StatusViewersAPI.getViewersDetails(statusId);

                console.log(`[StatusMessages] ✅ 获取到 ${viewers.length} 个浏览者`);

                return viewers;

            } catch (error) {
                console.error('[StatusMessages] ❌ 获取浏览者详细信息失败:', error);
                return [];
            }
        }

        /**
         * 获取所有状态的浏览和回复统计（批量）
         * @returns {Promise<Array>} 统计信息数组
         */
        async getAllStatusStats() {
            try {
                const messages = this.getStatusMessages();

                if (messages.length === 0) {
                    console.log('[StatusMessages] 没有状态消息');
                    return [];
                }

                console.log(`[StatusMessages] 开始获取 ${messages.length} 个状态的统计信息...`);

                // 确保 StatusViewersAPI 已初始化
                if (!window.StatusViewersAPI) {
                    console.error('[StatusMessages] ❌ StatusViewersAPI 未加载');
                    return [];
                }

                if (!window.StatusViewersAPI.initialized) {
                    await window.StatusViewersAPI.initialize();
                }

                // 准备状态列表
                const statusList = messages.map(msg => ({
                    id: msg.id._serialized || msg.id.id,
                    idShort: msg.id.id || (msg.id._serialized || msg.id.id),
                    message: msg
                }));

                // 批量获取统计信息
                const stats = await window.StatusViewersAPI.getBatchStatusStats(statusList);

                // 合并状态消息和统计信息
                const result = stats.map((stat, index) => ({
                    ...this.getStatusDetails(statusList[index].message),
                    viewersCount: stat.viewersCount,
                    repliesCount: stat.repliesCount,
                    hasViewers: stat.hasViewers,
                    hasReplies: stat.hasReplies
                }));

                console.log('[StatusMessages] ✅ 批量获取完成');

                return result;

            } catch (error) {
                console.error('[StatusMessages] ❌ 批量获取统计信息失败:', error);
                return [];
            }
        }

        /**
         * 获取增强的状态详情（包含浏览和回复统计）
         * @param {Object} statusMessage - 状态消息对象
         * @returns {Promise<Object|null>} 增强的状态详情
         */
        async getEnhancedStatusDetails(statusMessage) {
            if (!statusMessage) return null;

            try {
                // 获取基本详情
                const basicDetails = this.getStatusDetails(statusMessage);

                // 获取浏览和回复统计
                const stats = await this.getStatusViewersAndReplies(statusMessage);

                return {
                    ...basicDetails,
                    ...stats
                };

            } catch (error) {
                console.error('[StatusMessages] ❌ 获取增强状态详情失败:', error);
                return this.getStatusDetails(statusMessage);
            }
        }
    }

    // 导出到全局
    if (!window.StatusMessagesManager) {
        window.StatusMessagesManager = new StatusMessagesManager();
        console.log('[StatusMessages] 模块已加载');
    }

})();
