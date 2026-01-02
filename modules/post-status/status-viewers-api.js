/**
 * 状态浏览和互动数据获取 API
 * 基于 WhatsAppNew 的实现方式
 *
 * 核心 API:
 * - WUPE.status.getAck(statusId) - 获取浏览记录
 * - WUPE.db.getStatusRepliesStats(statusId) - 获取回复统计
 * - WUPE.wa.getContact(userId) - 获取联系人信息
 * - WUPE.chat.getNameStatus(userId) - 获取联系人状态名
 *
 * @author WhatsUp-Tool
 * @date 2025-12-20
 */

(function() {
    'use strict';

    class StatusViewersAPI {
        constructor() {
            this.initialized = false;
            this.wupeAvailable = false;
        }

        /**
         * 初始化 API
         * @returns {Promise<boolean>}
         */
        async initialize() {
            console.log('[StatusViewersAPI] 开始初始化...');

            try {
                // 检查 WUPE 对象是否可用
                if (window.WUPE) {
                    this.wupeAvailable = true;
                    this.initialized = true;
                    console.log('[StatusViewersAPI] ✅ WUPE 对象可用');
                    return true;
                }

                // 如果 WUPE 不可用，尝试等待
                console.log('[StatusViewersAPI] ⚠️ WUPE 对象不可用，等待加载...');

                for (let i = 0; i < 10; i++) {
                    await new Promise(resolve => setTimeout(resolve, 500));

                    if (window.WUPE) {
                        this.wupeAvailable = true;
                        this.initialized = true;
                        console.log('[StatusViewersAPI] ✅ WUPE 对象已加载');
                        return true;
                    }
                }

                console.error('[StatusViewersAPI] ❌ WUPE 对象加载超时');
                return false;

            } catch (error) {
                console.error('[StatusViewersAPI] ❌ 初始化异常:', error);
                return false;
            }
        }

        /**
         * 获取状态的浏览记录（Acknowledgment）
         * @param {string} statusId - 状态ID（完整的 _serialized 格式）
         * @returns {Promise<Object|null>} 浏览记录对象 { read: [{id, t}, ...] }
         */
        async getStatusAck(statusId) {
            if (!this.initialized || !this.wupeAvailable) {
                console.error('[StatusViewersAPI] ❌ API 未初始化');
                return null;
            }

            try {
                console.log('[StatusViewersAPI] 获取浏览记录:', statusId);

                // 使用 WUPE.status.getAck() API
                if (window.WUPE.status && typeof window.WUPE.status.getAck === 'function') {
                    const ackData = await window.WUPE.status.getAck(statusId);

                    if (ackData) {
                        console.log('[StatusViewersAPI] ✅ 获取浏览记录成功:', {
                            statusId,
                            viewersCount: ackData.read ? ackData.read.length : 0
                        });
                        return ackData;
                    }
                }

                console.warn('[StatusViewersAPI] ⚠️ 未找到浏览记录');
                return null;

            } catch (error) {
                console.error('[StatusViewersAPI] ❌ 获取浏览记录失败:', error);
                return null;
            }
        }

        /**
         * 获取状态的回复统计
         * @param {string} statusId - 状态ID（不带前缀的 ID）
         * @returns {Promise<Object|null>} 回复统计对象 { total: number }
         */
        async getStatusRepliesStats(statusId) {
            if (!this.initialized || !this.wupeAvailable) {
                console.error('[StatusViewersAPI] ❌ API 未初始化');
                return null;
            }

            try {
                console.log('[StatusViewersAPI] 获取回复统计:', statusId);

                // 使用 WUPE.db.getStatusRepliesStats() API
                if (window.WUPE.db && typeof window.WUPE.db.getStatusRepliesStats === 'function') {
                    const repliesStats = await window.WUPE.db.getStatusRepliesStats(statusId);

                    if (repliesStats) {
                        console.log('[StatusViewersAPI] ✅ 获取回复统计成功:', {
                            statusId,
                            repliesCount: repliesStats.total || 0
                        });
                        return repliesStats;
                    }
                }

                console.warn('[StatusViewersAPI] ⚠️ 未找到回复统计');
                return { total: 0 };

            } catch (error) {
                console.error('[StatusViewersAPI] ❌ 获取回复统计失败:', error);
                return { total: 0 };
            }
        }

        /**
         * 获取浏览者详细信息列表
         * @param {string} statusId - 状态ID
         * @returns {Promise<Array>} 浏览者详细信息数组
         */
        async getViewersDetails(statusId) {
            try {
                const ackData = await this.getStatusAck(statusId);

                if (!ackData || !ackData.read || !Array.isArray(ackData.read)) {
                    console.log('[StatusViewersAPI] 没有浏览记录');
                    return [];
                }

                console.log(`[StatusViewersAPI] 开始获取 ${ackData.read.length} 个浏览者的详细信息...`);

                // 并行获取所有浏览者的详细信息
                const viewersPromises = ackData.read.map(viewer =>
                    this.getViewerInfo(viewer)
                );

                const viewers = await Promise.all(viewersPromises);

                // 过滤掉获取失败的浏览者
                const validViewers = viewers.filter(v => v !== null);

                console.log(`[StatusViewersAPI] ✅ 成功获取 ${validViewers.length} 个浏览者的详细信息`);

                return validViewers;

            } catch (error) {
                console.error('[StatusViewersAPI] ❌ 获取浏览者详细信息失败:', error);
                return [];
            }
        }

        /**
         * 获取单个浏览者的详细信息
         * @param {Object} viewer - 浏览者对象 { id, t }
         * @returns {Promise<Object|null>} 浏览者详细信息
         */
        async getViewerInfo(viewer) {
            try {
                const userId = viewer.id._serialized || viewer.id;

                // 获取联系人信息
                const contact = await this.getContact(userId);

                // 获取联系人名称
                const name = await this.getContactName(userId);

                // 获取头像
                const profilePic = await this.getProfilePic(userId);

                // 格式化电话号码
                const phone = this.formatPhone(userId);

                return {
                    id: userId,
                    name: name || contact?.name || phone,
                    pushname: contact?.pushname || '',
                    phone: phone,
                    profilePic: profilePic,
                    viewTime: viewer.t ? viewer.t * 1000 : Date.now(), // 转换为毫秒
                    timestamp: viewer.t,
                    isContact: contact?.isMyContact || false,
                    _raw: viewer
                };

            } catch (error) {
                console.error('[StatusViewersAPI] ❌ 获取浏览者信息失败:', error);
                return null;
            }
        }

        /**
         * 获取联系人信息
         * @param {string} userId - 用户ID
         * @returns {Promise<Object|null>}
         */
        async getContact(userId) {
            try {
                if (window.WUPE.wa && typeof window.WUPE.wa.getContact === 'function') {
                    const contact = window.WUPE.wa.getContact(userId);
                    return contact || null;
                }
                return null;
            } catch (error) {
                console.error('[StatusViewersAPI] 获取联系人信息失败:', error);
                return null;
            }
        }

        /**
         * 获取联系人名称
         * @param {string} userId - 用户ID
         * @returns {Promise<string>}
         */
        async getContactName(userId) {
            try {
                // 方法 1: 使用 WUPE.chat.getNameStatus
                if (window.WUPE.chat && typeof window.WUPE.chat.getNameStatus === 'function') {
                    const name = window.WUPE.chat.getNameStatus(userId);
                    if (name) return name;
                }

                // 方法 2: 使用 WUPE.wa.getContact
                const contact = await this.getContact(userId);
                if (contact?.name) return contact.name;
                if (contact?.pushname) return contact.pushname;

                return '';
            } catch (error) {
                console.error('[StatusViewersAPI] 获取联系人名称失败:', error);
                return '';
            }
        }

        /**
         * 获取头像
         * @param {string} userId - 用户ID
         * @returns {Promise<string|null>}
         */
        async getProfilePic(userId) {
            try {
                // 使用 WUPE.chat.getProfilePic
                if (window.WUPE.chat && typeof window.WUPE.chat.getProfilePic === 'function') {
                    const contact = await this.getContact(userId);
                    if (contact && contact.id) {
                        const picData = await window.WUPE.chat.getProfilePic(contact.id, { preview: false });
                        if (picData && picData.eurl) {
                            return picData.eurl;
                        }
                    }
                }
                return null;
            } catch (error) {
                console.error('[StatusViewersAPI] 获取头像失败:', error);
                return null;
            }
        }

        /**
         * 格式化电话号码
         * @param {string} userId - 用户ID
         * @returns {string}
         */
        formatPhone(userId) {
            try {
                // 使用 WUPE.wa.formatPhone
                if (window.WUPE.wa && typeof window.WUPE.wa.formatPhone === 'function') {
                    const phone = userId.replace('@c.us', '').replace('@s.whatsapp.net', '');
                    return window.WUPE.wa.formatPhone(phone);
                }

                // 简单格式化
                const phone = userId.replace('@c.us', '').replace('@s.whatsapp.net', '');
                return phone.length > 10 ? '+' + phone : phone;
            } catch (error) {
                console.error('[StatusViewersAPI] 格式化电话号码失败:', error);
                return userId;
            }
        }

        /**
         * 获取状态的完整统计信息
         * @param {string} statusId - 状态ID（完整格式）
         * @param {string} statusIdShort - 状态ID（短格式，用于获取回复）
         * @returns {Promise<Object>} 统计信息
         */
        async getStatusStats(statusId, statusIdShort) {
            try {
                console.log('[StatusViewersAPI] 获取状态统计:', { statusId, statusIdShort });

                // 并行获取浏览和回复数据
                const [ackData, repliesStats] = await Promise.all([
                    this.getStatusAck(statusId),
                    this.getStatusRepliesStats(statusIdShort || statusId)
                ]);

                const viewersCount = ackData && ackData.read ? ackData.read.length : 0;
                const repliesCount = repliesStats ? repliesStats.total || 0 : 0;

                const stats = {
                    statusId,
                    viewersCount,
                    repliesCount,
                    hasViewers: viewersCount > 0,
                    hasReplies: repliesCount > 0,
                    _ackData: ackData,
                    _repliesStats: repliesStats
                };

                console.log('[StatusViewersAPI] ✅ 状态统计:', stats);

                return stats;

            } catch (error) {
                console.error('[StatusViewersAPI] ❌ 获取状态统计失败:', error);
                return {
                    statusId,
                    viewersCount: 0,
                    repliesCount: 0,
                    hasViewers: false,
                    hasReplies: false
                };
            }
        }

        /**
         * 批量获取多个状态的统计信息
         * @param {Array} statusList - 状态列表 [{id, idShort}, ...]
         * @returns {Promise<Array>} 统计信息数组
         */
        async getBatchStatusStats(statusList) {
            try {
                console.log(`[StatusViewersAPI] 批量获取 ${statusList.length} 个状态的统计信息...`);

                const statsPromises = statusList.map(status =>
                    this.getStatusStats(status.id, status.idShort)
                );

                const stats = await Promise.all(statsPromises);

                console.log('[StatusViewersAPI] ✅ 批量获取完成');

                return stats;

            } catch (error) {
                console.error('[StatusViewersAPI] ❌ 批量获取失败:', error);
                return [];
            }
        }
    }

    // 导出到全局
    if (!window.StatusViewersAPI) {
        window.StatusViewersAPI = new StatusViewersAPI();
        console.log('[StatusViewersAPI] 模块已加载');
    }

})();
