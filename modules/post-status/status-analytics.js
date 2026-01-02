/**
 * StatusAnalytics - 状态分析模块
 * 
 * 功能:
 * - 获取状态浏览记录（实时 + 持久化）
 * - 合并多条状态的浏览记录并去重
 * - 获取浏览者排行榜（从持久化存储）
 * - 获取互动者排行榜（从持久化存储）
 * - 按时间范围筛选数据
 * - 导出数据
 * - 自动刷新
 * 
 * 复刻自 WhatsAppNew 的数据获取和统计逻辑
 * 
 * **Feature: status-feature-optimization**
 */

(function(window) {
    'use strict';

    class StatusAnalytics {
        constructor(wppBridgeClient) {
            this.wppBridgeClient = wppBridgeClient || window.WPPBridgeClient;
            this.cache = new Map();
            this.cacheExpiry = 30000; // 30秒缓存过期
            this.refreshInterval = null;
            this.listeners = new Set();
            this.replyDetector = null; // 回复检测器
            this.lastSyncTime = 0; // 上次同步时间
        }

        /**
         * 确保桥接客户端可用
         * 注意：在 MAIN world 中，WPPBridgeClient 不可用
         * 这个方法主要用于向后兼容，实际数据获取应使用 WhatsApp 内部 API
         * @returns {Object|null} 桥接客户端或 null
         */
        _ensureBridgeClient() {
            if (!this.wppBridgeClient) {
                this.wppBridgeClient = window.WPPBridgeClient;
            }
            // 在 MAIN world 中，WPPBridgeClient 可能不可用
            // 返回 null 而不是抛出错误，让调用者使用备用方案
            return this.wppBridgeClient || null;
        }

        /**
         * 获取状态浏览记录
         * 复刻自 WhatsAppNew：实时获取 + 持久化存储
         * @param {boolean} forceRefresh - 是否强制刷新
         * @returns {Promise<Object>} 浏览记录数据
         */
        async getStatusViewers(forceRefresh = false) {
            const cacheKey = 'statusViewers';

            // 检查缓存
            if (!forceRefresh && this.cache.has(cacheKey)) {
                const cached = this.cache.get(cacheKey);
                if (Date.now() - cached.timestamp < this.cacheExpiry) {
                    console.log('[StatusAnalytics] 使用缓存数据');
                    return cached.data;
                }
            }

            try {
                console.log('[StatusAnalytics] 获取状态浏览记录...');

                // 🔑 直接使用 WhatsApp 内部 API（复刻 WhatsAppNew 的方法）
                const loadModule = (moduleName) => {
                    try {
                        if (typeof window.require === 'function') {
                            return window.require(moduleName);
                        }
                    } catch (e) {
                        console.warn(`[StatusAnalytics] 加载模块 ${moduleName} 失败:`, e);
                    }
                    return null;
                };

                const ApiMsgInfoStore = loadModule('WAWebApiMessageInfoStore');
                const StatusCollectionModule = loadModule('WAWebStatusCollection');

                if (!ApiMsgInfoStore?.queryMsgInfo) {
                    throw new Error('WAWebApiMessageInfoStore.queryMsgInfo 不可用');
                }

                if (!StatusCollectionModule?.StatusCollection) {
                    throw new Error('WAWebStatusCollection 模块不可用');
                }

                const StatusCollection = StatusCollectionModule.StatusCollection;
                const myStatus = StatusCollection.getMyStatus?.();

                if (!myStatus) {
                    console.log('[StatusAnalytics] ⚠️ 没有找到我的状态');
                    return { readCount: 0, totalCount: 0, readKeys: [] };
                }

                console.log('[StatusAnalytics] ✅ 获取到 myStatus');

                const viewerMap = new Map();
                const msgs = myStatus.msgs?.getModelsArray?.() ||
                            myStatus.msgs?.models ||
                            (myStatus.msgs instanceof Map ? Array.from(myStatus.msgs.values()) : []);

                console.log(`[StatusAnalytics] 找到 ${msgs.length} 条状态消息`);

                // 🔧 辅助函数：安全地转换时间戳为毫秒
                const normalizeTimestamp = (t) => {
                    if (!t || t <= 0) return Date.now();
                    // 如果时间戳小于 10^12，说明是秒级时间戳，需要乘以 1000
                    // 如果大于等于 10^12，说明已经是毫秒级时间戳
                    return t < 1e12 ? t * 1000 : t;
                };

                // 对每条状态调用 queryMsgInfo
                for (const msg of msgs) {
                    try {
                        const msgId = msg.id;
                        const statusId = msgId?._serialized || msgId?.id || String(msgId);
                        const info = await ApiMsgInfoStore.queryMsgInfo(msgId);

                        if (info?.read && info.read.length > 0) {
                            for (const p of info.read) {
                                const id = p.id?._serialized || p.id?.user + '@' + p.id?.server || String(p.id);
                                const t = normalizeTimestamp(p.t);

                                if (id && id !== 'undefined' && !viewerMap.has(id)) {
                                    viewerMap.set(id, { id, t, statusId });
                                }
                            }
                        }

                        if (info?.played && info.played.length > 0) {
                            for (const p of info.played) {
                                const id = p.id?._serialized || p.id?.user + '@' + p.id?.server || String(p.id);
                                const t = normalizeTimestamp(p.t);

                                if (id && id !== 'undefined' && !viewerMap.has(id)) {
                                    viewerMap.set(id, { id, t, statusId });
                                }
                            }
                        }

                        // 🔑 关键：将浏览记录持久化到数据库
                        if (window.postStatusDB && (info?.read?.length > 0 || info?.played?.length > 0)) {
                            const viewers = [...(info.read || []), ...(info.played || [])];
                            const viewersData = viewers.map(p => ({
                                id: p.id?._serialized || p.id?.user + '@' + p.id?.server || String(p.id),
                                t: normalizeTimestamp(p.t)
                            })).filter(v => v.id && v.id !== 'undefined');

                            // 异步保存，不阻塞主流程
                            window.postStatusDB.trackStatusViewsBatch(viewersData, statusId)
                                .catch(e => console.warn('[StatusAnalytics] 保存浏览记录失败:', e));
                        }

                    } catch (e) {
                        console.warn('[StatusAnalytics] 获取消息已读回执失败:', e.message);
                    }
                }

                const result = {
                    readCount: viewerMap.size,
                    totalCount: msgs.length,
                    readKeys: Array.from(viewerMap.values())
                };

                // 缓存结果
                this.cache.set(cacheKey, {
                    data: result,
                    timestamp: Date.now()
                });

                this.lastSyncTime = Date.now();
                console.log('[StatusAnalytics] ✅ 获取成功:', result.readCount, '人浏览');
                return result;

            } catch (error) {
                console.error('[StatusAnalytics] ❌ 获取浏览记录失败:', error);
                return { readCount: 0, totalCount: 0, readKeys: [] };
            }
        }
        
        /**
         * 获取状态已读回执（直接调用 WhatsApp 内部 API）
         * 复刻 WhatsAppNew 的 WUPE.status.getAck 方法
         * @param {string} statusId - 可选，指定状态ID
         * @returns {Promise<Object>} { read: [...], played: [...], readCount: number }
         */
        async getStatusAck(statusId = null) {
            try {
                console.log('[StatusAnalytics] 获取状态已读回执...');
                
                const loadModule = (moduleName) => {
                    try {
                        if (typeof window.require === 'function') {
                            return window.require(moduleName);
                        }
                    } catch (e) {
                        return null;
                    }
                    return null;
                };

                const ApiMsgInfoStore = loadModule('WAWebApiMessageInfoStore');
                const StatusCollectionModule = loadModule('WAWebStatusCollection');

                if (!ApiMsgInfoStore?.queryMsgInfo || !StatusCollectionModule?.StatusCollection) {
                    console.warn('[StatusAnalytics] WhatsApp 内部 API 不可用');
                    return { read: [], played: [], readCount: 0 };
                }

                const StatusCollection = StatusCollectionModule.StatusCollection;
                const myStatus = StatusCollection.getMyStatus?.();

                if (!myStatus) {
                    return { read: [], played: [], readCount: 0 };
                }

                const readList = [];
                const playedList = [];
                const seenIds = new Set();

                const msgs = myStatus.msgs?.getModelsArray?.() ||
                            myStatus.msgs?.models ||
                            (myStatus.msgs instanceof Map ? Array.from(myStatus.msgs.values()) : []);

                for (const msg of msgs) {
                    try {
                        // 如果指定了 statusId，只获取该状态的回执
                        if (statusId) {
                            const msgIdStr = msg.id?._serialized || msg.id?.id || '';
                            if (!msgIdStr.includes(statusId)) continue;
                        }

                        const info = await ApiMsgInfoStore.queryMsgInfo(msg.id);

                        if (info?.read) {
                            for (const p of info.read) {
                                const id = p.id?._serialized || (p.id?.user ? p.id.user + '@c.us' : null);
                                if (id && !seenIds.has(id)) {
                                    seenIds.add(id);
                                    readList.push({ id, t: p.t || Date.now() / 1000 });
                                }
                            }
                        }

                        if (info?.played) {
                            for (const p of info.played) {
                                const id = p.id?._serialized || (p.id?.user ? p.id.user + '@c.us' : null);
                                if (id && !seenIds.has(id)) {
                                    seenIds.add(id);
                                    playedList.push({ id, t: p.t || Date.now() / 1000 });
                                }
                            }
                        }
                    } catch (e) {
                        // 静默失败
                    }
                }

                const result = {
                    read: readList,
                    played: playedList,
                    readCount: readList.length + playedList.length
                };
                
                console.log('[StatusAnalytics] ✅ 获取已读回执成功:', result.readCount, '人');
                return result;
                
            } catch (error) {
                console.error('[StatusAnalytics] ❌ 获取已读回执失败:', error);
                return { read: [], played: [], readCount: 0 };
            }
        }

        /**
         * 获取浏览者详细信息
         * 在 MAIN world 中直接使用 WhatsApp 内部 API
         * @param {string} statusId - 可选，指定状态ID
         * @returns {Promise<Object>} 浏览者详细信息
         */
        async getViewersDetails(statusId = null) {
            try {
                console.log('[StatusAnalytics] 获取浏览者详细信息...');
                
                // 在 MAIN world 中，直接使用 WhatsApp 内部 API
                const loadModule = (moduleName) => {
                    try {
                        if (typeof window.require === 'function') {
                            return window.require(moduleName);
                        }
                    } catch (e) {
                        return null;
                    }
                    return null;
                };

                const ApiMsgInfoStore = loadModule('WAWebApiMessageInfoStore');
                const StatusCollectionModule = loadModule('WAWebStatusCollection');
                const ContactStore = loadModule('WAWebContactCollection');

                if (!ApiMsgInfoStore?.queryMsgInfo || !StatusCollectionModule?.StatusCollection) {
                    console.warn('[StatusAnalytics] WhatsApp 内部 API 不可用');
                    return { viewers: [], totalCount: 0 };
                }

                const StatusCollection = StatusCollectionModule.StatusCollection;
                const myStatus = StatusCollection.getMyStatus?.();

                if (!myStatus) {
                    return { viewers: [], totalCount: 0 };
                }

                const viewerMap = new Map();
                const msgs = myStatus.msgs?.getModelsArray?.() ||
                            myStatus.msgs?.models ||
                            (myStatus.msgs instanceof Map ? Array.from(myStatus.msgs.values()) : []);

                for (const msg of msgs) {
                    try {
                        const msgId = msg.id;
                        const info = await ApiMsgInfoStore.queryMsgInfo(msgId);

                        const processParticipants = (participants) => {
                            if (!participants || !Array.isArray(participants)) return;
                            
                            for (const p of participants) {
                                const id = p.id?._serialized || (p.id?.user ? p.id.user + '@c.us' : null);
                                if (!id || id === 'undefined' || viewerMap.has(id)) continue;

                                const t = (p.t || Date.now() / 1000) * 1000;
                                
                                let name = null;
                                let pushname = null;
                                let isContact = false;

                                if (ContactStore?.ContactCollection) {
                                    const contact = ContactStore.ContactCollection.get(id);
                                    if (contact) {
                                        name = contact.name || contact.notifyName;
                                        pushname = contact.pushname;
                                        isContact = contact.isMyContact || !!contact.name;
                                    }
                                }

                                viewerMap.set(id, {
                                    id: id,
                                    name: name,
                                    pushname: pushname,
                                    viewTime: t,
                                    t: t,
                                    isContact: isContact
                                });
                            }
                        };

                        processParticipants(info?.read);
                        processParticipants(info?.played);

                    } catch (e) {
                        // 静默失败
                    }
                }

                const viewers = Array.from(viewerMap.values());
                viewers.sort((a, b) => b.t - a.t);

                console.log('[StatusAnalytics] ✅ 获取详细信息成功:', viewers.length, '人');
                return { viewers: viewers, totalCount: viewers.length };
                
            } catch (error) {
                console.error('[StatusAnalytics] ❌ 获取浏览者详细信息失败:', error);
                return { viewers: [], totalCount: 0 };
            }
        }

        /**
         * 获取浏览者排行榜
         * 复刻自 WhatsAppNew：从持久化存储获取历史数据
         * @param {string} period - 时间范围 ('week', 'month', 'all', '7', '30')
         * @returns {Promise<Array>} 排行榜数据
         */
        async getViewerRankings(period = 'all') {
            try {
                // 🔑 关键改动：优先从持久化数据库获取
                if (window.postStatusDB) {
                    // 先同步最新数据
                    if (Date.now() - this.lastSyncTime > 60000) { // 1分钟同步一次
                        await this.getStatusViewers(true);
                    }

                    // 从数据库获取排行榜
                    const rankings = await window.postStatusDB.getViewerRankings(period);
                    
                    // 补充联系人信息
                    const enrichedRankings = await this._enrichRankingsWithContactInfo(rankings);
                    
                    console.log('[StatusAnalytics] ✅ 从数据库获取排行榜:', enrichedRankings.length, '人');
                    return enrichedRankings;
                }

                // 备用方案：从实时数据获取
                console.log('[StatusAnalytics] ⚠️ 数据库不可用，使用实时数据');
                const viewersData = await this.getStatusViewers();
                let records = viewersData.readKeys || [];
                
                // 按时间范围筛选
                records = this.filterByPeriod(records, period);
                
                // 统计每个浏览者的浏览次数
                const viewCountMap = new Map();
                const lastViewTimeMap = new Map();
                
                for (const record of records) {
                    const viewerId = record.id;
                    const viewTime = record.t;
                    
                    viewCountMap.set(viewerId, (viewCountMap.get(viewerId) || 0) + 1);
                    
                    if (!lastViewTimeMap.has(viewerId) || lastViewTimeMap.get(viewerId) < viewTime) {
                        lastViewTimeMap.set(viewerId, viewTime);
                    }
                }
                
                // 转换为数组并排序
                const rankings = Array.from(viewCountMap.entries()).map(([id, count]) => ({
                    id,
                    viewCount: count,
                    lastViewTime: lastViewTimeMap.get(id)
                }));
                
                // 按浏览次数降序排列
                rankings.sort((a, b) => {
                    if (b.viewCount !== a.viewCount) {
                        return b.viewCount - a.viewCount;
                    }
                    return b.lastViewTime - a.lastViewTime;
                });
                
                console.log('[StatusAnalytics] ✅ 排行榜生成成功:', rankings.length, '人');
                return rankings;
                
            } catch (error) {
                console.error('[StatusAnalytics] ❌ 获取排行榜失败:', error);
                return [];
            }
        }

        /**
         * 获取互动者排行榜（回复排行）
         * 复刻自 WhatsAppNew：从持久化存储获取
         * @param {string} period - 时间范围
         * @returns {Promise<Array>} 排行榜数据
         */
        async getInteractionRankings(period = 'all') {
            try {
                if (window.postStatusDB) {
                    const rankings = await window.postStatusDB.getInteractionRankings(period);
                    
                    // 补充联系人信息
                    const enrichedRankings = await this._enrichRankingsWithContactInfo(rankings, 'userId');
                    
                    console.log('[StatusAnalytics] ✅ 从数据库获取互动排行榜:', enrichedRankings.length, '人');
                    return enrichedRankings;
                }

                console.log('[StatusAnalytics] ⚠️ 数据库不可用');
                return [];

            } catch (error) {
                console.error('[StatusAnalytics] ❌ 获取互动排行榜失败:', error);
                return [];
            }
        }

        /**
         * 补充排行榜的联系人信息（优化版）
         * @param {Array} rankings - 排行榜数据
         * @param {string} idField - ID字段名
         * @returns {Promise<Array>} 补充后的排行榜
         */
        async _enrichRankingsWithContactInfo(rankings, idField = 'id') {
            const enriched = [];

            for (const item of rankings) {
                const contactId = item[idField] || item.id || item.contactId;
                
                try {
                    // 尝试获取联系人信息
                    let name = null;
                    let pushname = null;
                    let profilePic = null;

                    // 方法1: 通过 WPP API
                    try {
                        if (window.WPP?.contact?.getContact) {
                            const contact = await window.WPP.contact.getContact(contactId);
                            if (contact) {
                                name = contact.name || contact.pushname || contact.shortName;
                                pushname = contact.pushname;
                                if (contact.profilePicThumb) {
                                    profilePic = contact.profilePicThumb;
                                }
                            }
                        }
                    } catch (e) {}

                    // 方法2: 通过 Store
                    if (!name) {
                        try {
                            if (window.Store?.Contact?.get) {
                                const contact = window.Store.Contact.get(contactId);
                                if (contact) {
                                    name = contact.name || contact.pushname || contact.notifyName;
                                    pushname = contact.pushname;
                                }
                            }
                        } catch (e) {}
                    }

                    // 方法3: 通过 require 加载模块
                    if (!name) {
                        const loadModule = (moduleName) => {
                            try {
                                if (typeof window.require === 'function') {
                                    return window.require(moduleName);
                                }
                            } catch (e) {
                                return null;
                            }
                            return null;
                        };

                        const ContactStore = loadModule('WAWebContactCollection');
                        if (ContactStore?.ContactCollection) {
                            const contact = ContactStore.ContactCollection.get(contactId);
                            if (contact) {
                                name = contact.name || contact.notifyName;
                                pushname = contact.pushname;
                            }
                        }
                    }

                    enriched.push({
                        ...item,
                        id: contactId,
                        name: name,
                        pushname: pushname,
                        profilePic: profilePic
                    });

                } catch (e) {
                    enriched.push({
                        ...item,
                        id: contactId
                    });
                }
            }

            return enriched;
        }

        /**
         * 获取状态回复
         * 在 MAIN world 中从 localStorage 获取（复刻 WhatsAppNew 的方式）
         * @param {string} statusId - 可选，指定状态ID
         * @returns {Promise<Object>} 回复数据
         */
        async getStatusReplies(statusId = null) {
            try {
                console.log('[StatusAnalytics] 获取状态回复...');
                
                let replies = [];
                
                // 方法1: 从 StatusReplyDetectorMain 获取
                if (window.statusReplyDetectorMain) {
                    replies = window.statusReplyDetectorMain.getAllReplies() || [];
                }
                
                // 方法2: 从 localStorage 获取（兼容 WhatsAppNew 格式）
                if (replies.length === 0) {
                    let userId = 'default';
                    if (typeof mEandMe !== 'undefined' && mEandMe?.user) {
                        userId = mEandMe.user;
                    }
                    
                    const storageKey = `${userId}_status_engagement`;
                    const stored = localStorage.getItem(storageKey);
                    
                    if (stored) {
                        try {
                            const engagements = JSON.parse(stored);
                            replies = engagements.filter(e => e.subtype === 'reply');
                        } catch (e) {
                            console.warn('[StatusAnalytics] 解析 localStorage 失败:', e);
                        }
                    }
                }
                
                // 如果指定了 statusId，筛选
                if (statusId && replies.length > 0) {
                    const normalizeId = (id) => {
                        if (!id) return '';
                        if (/^[A-F0-9]{22}$/i.test(id)) return id.toUpperCase();
                        const match = id.match(/([A-F0-9]{22})/i);
                        return match ? match[1].toUpperCase() : id.toUpperCase();
                    };
                    
                    const normalizedTarget = normalizeId(statusId);
                    replies = replies.filter(r => {
                        const msgId = normalizeId(r.messageId || '');
                        const extraId = normalizeId(r.extra?.statusId || '');
                        return msgId === normalizedTarget || extraId === normalizedTarget;
                    });
                }
                
                // 转换为统一格式
                const formattedReplies = replies.map(r => ({
                    statusId: r.messageId || r.extra?.statusId || '',
                    replyId: r.extra?.replyMessageId || r.id || '',
                    senderId: r.contactId || '',
                    senderName: '',
                    content: r.extra?.content || '',
                    type: 'text',
                    timestamp: r.extra?.timestamp || r.timestamp || Date.now()
                }));
                
                // 按时间排序
                formattedReplies.sort((a, b) => b.timestamp - a.timestamp);
                
                console.log('[StatusAnalytics] ✅ 获取回复成功:', formattedReplies.length, '条');
                return { replies: formattedReplies, totalCount: formattedReplies.length };
                
            } catch (error) {
                console.error('[StatusAnalytics] ❌ 获取状态回复失败:', error);
                return { replies: [], totalCount: 0 };
            }
        }

        /**
         * 按时间范围筛选浏览记录
         * @param {Array} records - 浏览记录数组
         * @param {string} period - 时间范围 ('week', 'month', 'all')
         * @returns {Array} 筛选后的记录
         */
        filterByPeriod(records, period) {
            if (period === 'all' || !Array.isArray(records)) {
                return records || [];
            }
            
            const now = Date.now();
            let cutoffTime;
            
            if (period === 'week') {
                cutoffTime = now - 7 * 24 * 60 * 60 * 1000;
            } else if (period === 'month') {
                cutoffTime = now - 30 * 24 * 60 * 60 * 1000;
            } else {
                return records;
            }
            
            return records.filter(record => record.t >= cutoffTime);
        }

        /**
         * 导出数据
         * @param {string} format - 导出格式 ('json' 或 'csv')
         * @returns {Promise<string>} 导出的数据字符串
         */
        async exportData(format = 'json') {
            try {
                const viewersData = await this.getViewersDetails();
                const viewers = viewersData.viewers || [];
                
                if (format === 'csv') {
                    return this.exportToCSV(viewers);
                } else {
                    return this.exportToJSON(viewers);
                }
                
            } catch (error) {
                console.error('[StatusAnalytics] ❌ 导出数据失败:', error);
                throw error;
            }
        }

        /**
         * 导出为 JSON 格式
         * @param {Array} viewers - 浏览者数组
         * @returns {string} JSON 字符串
         */
        exportToJSON(viewers) {
            return JSON.stringify(viewers, null, 2);
        }

        /**
         * 导出为 CSV 格式
         * @param {Array} viewers - 浏览者数组
         * @returns {string} CSV 字符串
         */
        exportToCSV(viewers) {
            const headers = ['ID', '名称', 'Pushname', '浏览时间', '是否联系人'];
            const rows = viewers.map(v => [
                v.id || '',
                v.name || '',
                v.pushname || '',
                v.viewTime ? new Date(v.viewTime).toLocaleString() : '',
                v.isContact ? '是' : '否'
            ]);
            
            // 转义 CSV 特殊字符
            const escapeCSV = (str) => {
                if (typeof str !== 'string') str = String(str);
                if (str.includes(',') || str.includes('"') || str.includes('\n')) {
                    return `"${str.replace(/"/g, '""')}"`;
                }
                return str;
            };
            
            return [
                headers.map(escapeCSV).join(','),
                ...rows.map(r => r.map(escapeCSV).join(','))
            ].join('\n');
        }

        /**
         * 下载导出文件
         * @param {string} format - 导出格式
         */
        async downloadExport(format = 'json') {
            try {
                const data = await this.exportData(format);
                const filename = `status-viewers-${new Date().toISOString().slice(0, 10)}.${format}`;
                const mimeType = format === 'csv' ? 'text/csv' : 'application/json';
                
                const blob = new Blob([data], { type: mimeType });
                const url = URL.createObjectURL(blob);
                
                const a = document.createElement('a');
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                
                console.log('[StatusAnalytics] ✅ 导出成功:', filename);
                return true;
                
            } catch (error) {
                console.error('[StatusAnalytics] ❌ 下载导出失败:', error);
                return false;
            }
        }

        /**
         * 启动自动刷新
         * @param {number} intervalMs - 刷新间隔（毫秒）
         */
        startAutoRefresh(intervalMs = 30000) {
            this.stopAutoRefresh();
            
            console.log('[StatusAnalytics] 🔄 启动自动刷新，间隔:', intervalMs, 'ms');
            
            this.refreshInterval = setInterval(async () => {
                try {
                    const data = await this.getStatusViewers(true);
                    this.notifyListeners('refresh', data);
                } catch (error) {
                    console.error('[StatusAnalytics] 自动刷新失败:', error);
                }
            }, intervalMs);
        }

        /**
         * 停止自动刷新
         */
        stopAutoRefresh() {
            if (this.refreshInterval) {
                clearInterval(this.refreshInterval);
                this.refreshInterval = null;
                console.log('[StatusAnalytics] ⏹️ 停止自动刷新');
            }
        }

        /**
         * 添加监听器
         * @param {Function} callback - 回调函数
         */
        addListener(callback) {
            this.listeners.add(callback);
        }

        /**
         * 移除监听器
         * @param {Function} callback - 回调函数
         */
        removeListener(callback) {
            this.listeners.delete(callback);
        }

        /**
         * 通知所有监听器
         * @param {string} event - 事件类型
         * @param {any} data - 数据
         */
        notifyListeners(event, data) {
            for (const listener of this.listeners) {
                try {
                    listener(event, data);
                } catch (error) {
                    console.error('[StatusAnalytics] 监听器执行失败:', error);
                }
            }
        }

        /**
         * 初始化回复检测器
         * 复刻自 WhatsAppNew 的实时监听机制
         */
        initReplyDetector() {
            if (this.replyDetector) {
                console.log('[StatusAnalytics] 回复检测器已存在');
                return;
            }

            // 使用全局的 StatusReplyDetector
            if (window.StatusReplyDetector) {
                if (window.statusReplyDetector) {
                    this.replyDetector = window.statusReplyDetector;
                } else {
                    this.replyDetector = new window.StatusReplyDetector();
                    this.replyDetector.init().catch(error => {
                        console.error('[StatusAnalytics] 初始化回复检测器失败:', error);
                    });
                }

                // 监听回复事件
                this.replyDetector.addListener((event, data) => {
                    if (event === 'reply') {
                        this.handleNewReply(data);
                    }
                });

                console.log('[StatusAnalytics] ✅ 回复检测器已初始化');
            } else {
                console.warn('[StatusAnalytics] ⚠️ StatusReplyDetector 不可用');
            }
        }

        /**
         * 处理新回复
         * @param {Object} replyData - 回复数据
         */
        async handleNewReply(replyData) {
            console.log('[StatusAnalytics] 检测到新回复:', replyData);

            try {
                // 清除缓存，强制刷新
                this.clearCache();

                // 通知监听器
                this.notifyListeners('new-reply', replyData);

                console.log('[StatusAnalytics] ✅ 新回复处理完成');
            } catch (error) {
                console.error('[StatusAnalytics] 处理新回复失败:', error);
            }
        }

        /**
         * 获取完整统计（包含互动数据）
         * 复刻自 WhatsAppNew 的统计系统
         */
        async getCompleteStats() {
            try {
                console.log('[StatusAnalytics] 获取完整统计...');

                // 先同步最新数据
                await this.getStatusViewers(true);

                // 🔑 关键改动：从持久化数据库获取统计
                if (window.postStatusDB) {
                    const dbStats = await window.postStatusDB.getStatusStatistics();
                    const engagementStats = await window.postStatusDB.getEngagementStats();

                    const stats = {
                        // 浏览数据（从数据库）
                        totalViews: dbStats.views || 0,
                        todayViews: dbStats.viewsHoje || 0,
                        viewTrend: dbStats.viewTrend || 0,
                        viewsThisWeek: dbStats.viewsThisWeek || 0,

                        // 互动数据（从数据库）
                        totalReplies: engagementStats.totalReplies || 0,
                        todayReplies: engagementStats.todayReplies || 0,
                        replyTrend: engagementStats.replyTrend || 0,
                        recentReplies: engagementStats.recentReplies || [],

                        // 互动率
                        engagementRate: engagementStats.engagementRate || 0,
                        totalEngagement: engagementStats.totalEngagement || 0,

                        // 最近浏览者
                        recentViewers: engagementStats.recentViews || []
                    };

                    console.log('[StatusAnalytics] ✅ 完整统计（从数据库）:', stats);
                    return stats;
                }

                // 备用方案：从实时数据获取
                const viewersData = await this.getStatusViewers();

                let engagementStats = {
                    totalReplies: 0,
                    engagementRate: 0,
                    recentReplies: [],
                    totalViews: 0,
                    todayViews: 0,
                    todayReplies: 0,
                    viewTrend: 0,
                    replyTrend: 0
                };

                const stats = {
                    totalViews: viewersData.readCount || 0,
                    todayViews: engagementStats.todayViews || 0,
                    viewTrend: engagementStats.viewTrend || 0,
                    recentViewers: viewersData.readKeys || [],
                    totalReplies: engagementStats.totalReplies || 0,
                    todayReplies: engagementStats.todayReplies || 0,
                    replyTrend: engagementStats.replyTrend || 0,
                    recentReplies: engagementStats.recentReplies || [],
                    engagementRate: engagementStats.engagementRate || 0,
                    totalEngagement: engagementStats.totalEngagement || 0
                };

                console.log('[StatusAnalytics] ✅ 完整统计:', stats);
                return stats;
            } catch (error) {
                console.error('[StatusAnalytics] 获取完整统计失败:', error);
                return {
                    totalViews: 0,
                    todayViews: 0,
                    viewTrend: 0,
                    recentViewers: [],
                    totalReplies: 0,
                    todayReplies: 0,
                    replyTrend: 0,
                    recentReplies: [],
                    engagementRate: 0,
                    totalEngagement: 0
                };
            }
        }

        /**
         * 获取互动详情（用于UI显示）
         */
        async getEngagementDetails() {
            try {
                if (!window.postStatusDB) {
                    return { replies: [], views: [] };
                }

                const engagements = await window.postStatusDB.getAllEngagements(null, 50);

                const replies = engagements.data
                    .filter(e => e.type === 'reply')
                    .map(e => ({
                        userId: e.userId,
                        content: e.content,
                        timestamp: e.timestamp,
                        timeAgo: this.formatRelativeTime(e.timestamp)
                    }));

                const views = engagements.data
                    .filter(e => e.type === 'view')
                    .map(e => ({
                        userId: e.userId,
                        timestamp: e.timestamp,
                        timeAgo: this.formatRelativeTime(e.timestamp)
                    }));

                return { replies, views };
            } catch (error) {
                console.error('[StatusAnalytics] 获取互动详情失败:', error);
                return { replies: [], views: [] };
            }
        }

        /**
         * 清除缓存
         */
        clearCache() {
            this.cache.clear();
            console.log('[StatusAnalytics] 🗑️ 缓存已清除');
        }

        /**
         * 格式化相对时间
         * @param {number} timestamp - 时间戳
         * @returns {string} 相对时间字符串
         */
        formatRelativeTime(timestamp) {
            if (!timestamp) return '';
            
            // 检测时间戳是秒级还是毫秒级
            // 如果时间戳小于 10000000000（约 2001 年），则认为是秒级时间戳
            let ts = timestamp;
            if (ts < 10000000000) {
                ts = ts * 1000; // 转换为毫秒
            }
            
            const now = Date.now();
            const diff = now - ts;

            // 如果差值为负数（未来时间），返回空
            if (diff < 0) return '';

            const seconds = Math.floor(diff / 1000);
            const minutes = Math.floor(seconds / 60);
            const hours = Math.floor(minutes / 60);
            const days = Math.floor(hours / 24);

            if (days > 0) {
                return `${days}天前`;
            } else if (hours > 0) {
                return `${hours}小时前`;
            } else if (minutes > 0) {
                return `${minutes}分钟前`;
            } else {
                return '刚刚';
            }
        }
    }

    // 导出到全局
    window.StatusAnalytics = StatusAnalytics;
    
    /**
     * 初始化 StatusAnalytics 实例
     */
    function initStatusAnalytics() {
        if (window.statusAnalytics) {
            console.log('[StatusAnalytics] 实例已存在，跳过初始化');
            return;
        }

        if (window.WPPBridgeClient) {
            window.statusAnalytics = new StatusAnalytics(window.WPPBridgeClient);
            console.log('[StatusAnalytics] ✅ 模块初始化完成');
        } else {
            // 创建一个没有 wppBridgeClient 的实例，稍后会动态获取
            window.statusAnalytics = new StatusAnalytics(null);
            console.log('[StatusAnalytics] ⚠️ 模块初始化完成（无桥接客户端，将延迟获取）');
        }

        // 初始化回复检测器
        setTimeout(() => {
            if (window.statusAnalytics) {
                window.statusAnalytics.initReplyDetector();
            }
        }, 1000);
    }

    // 立即尝试初始化
    initStatusAnalytics();

    // 同时监听就绪事件，以便更新 wppBridgeClient
    document.addEventListener('wppBridgeClientReady', () => {
        if (window.statusAnalytics && !window.statusAnalytics.wppBridgeClient) {
            window.statusAnalytics.wppBridgeClient = window.WPPBridgeClient;
            console.log('[StatusAnalytics] ✅ 桥接客户端已更新');

            // 初始化回复检测器
            window.statusAnalytics.initReplyDetector();
        } else if (!window.statusAnalytics) {
            initStatusAnalytics();
        }
    });

})(window);
