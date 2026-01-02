/**
 * Post Status Database Manager
 * 使用 IndexedDB 管理定时状态任务
 * 
 * 复刻自 WhatsAppNew 的 WUPE.db 模块
 * 支持：
 * - 定时状态任务管理
 * - 浏览记录持久化 (STATUS_VIEWED)
 * - 互动记录持久化 (STATUS_ENGAGEMENT)
 */

class PostStatusDatabase {
    constructor() {
        this.dbName = 'WhatsUpStatusDB';
        this.dbVersion = 3; // 升级到版本3，添加 status_views 表
        this.db = null;
        this.isReady = false;
        
        // 事件类型常量（复刻自 WhatsAppNew）
        this.eventTypes = {
            STATUS_SENT: 'status_sent',
            STATUS_VIEWED: 'status_viewed',
            STATUS_ENGAGEMENT: 'status_engagement'
        };
    }

    /**
     * 初始化数据库
     */
    async init() {
        if (this.isReady) return;

        return new Promise((resolve, reject) => {
            console.log('[PostStatusDB] 初始化数据库...');
            
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = () => {
                console.error('[PostStatusDB] 数据库打开失败:', request.error);
                reject(request.error);
            };

            request.onsuccess = () => {
                this.db = request.result;
                this.isReady = true;
                console.log('[PostStatusDB] 数据库初始化成功');
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                console.log('[PostStatusDB] 升级数据库结构...');
                const db = event.target.result;

                // 创建定时状态表
                if (!db.objectStoreNames.contains('scheduled_statuses')) {
                    const objectStore = db.createObjectStore('scheduled_statuses', { keyPath: 'id' });

                    // 创建索引
                    objectStore.createIndex('userId', 'userId', { unique: false });
                    objectStore.createIndex('scheduledTime', 'scheduledTime', { unique: false });
                    objectStore.createIndex('status', 'status', { unique: false });
                    objectStore.createIndex('type', 'type', { unique: false });
                    objectStore.createIndex('userIdAndStatus', ['userId', 'status'], { unique: false });

                    console.log('[PostStatusDB] 创建 scheduled_statuses 表成功');
                }

                // 创建互动追踪表（新增）
                if (!db.objectStoreNames.contains('status_engagements')) {
                    const engagementStore = db.createObjectStore('status_engagements', { keyPath: 'id' });

                    // 创建索引
                    engagementStore.createIndex('statusId', 'statusId', { unique: false });
                    engagementStore.createIndex('userId', 'userId', { unique: false });
                    engagementStore.createIndex('type', 'type', { unique: false });
                    engagementStore.createIndex('timestamp', 'timestamp', { unique: false });
                    engagementStore.createIndex('statusIdAndUserId', ['statusId', 'userId'], { unique: false });

                    console.log('[PostStatusDB] 创建 status_engagements 表成功');
                }

                // 创建浏览记录表（新增 - 复刻自 WhatsAppNew）
                if (!db.objectStoreNames.contains('status_views')) {
                    const viewsStore = db.createObjectStore('status_views', { keyPath: 'id' });

                    // 创建索引
                    viewsStore.createIndex('contactId', 'contactId', { unique: false });
                    viewsStore.createIndex('statusId', 'statusId', { unique: false });
                    viewsStore.createIndex('timestamp', 'timestamp', { unique: false });
                    viewsStore.createIndex('contactIdAndStatusId', ['contactId', 'statusId'], { unique: true });

                    console.log('[PostStatusDB] 创建 status_views 表成功');
                }
            };
        });
    }

    /**
     * 添加定时任务
     */
    async addScheduledStatus(data) {
        await this.ensureReady();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['scheduled_statuses'], 'readwrite');
            const objectStore = transaction.objectStore('scheduled_statuses');

            // 生成唯一ID
            const id = `status_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            
            const statusData = {
                id: id,
                userId: data.userId || this.getCurrentUserId(),
                scheduledTime: data.scheduledTime,
                createdTime: Date.now(),
                type: data.text ? 'text' : 'media',
                status: 'pending',
                text: data.text || null,
                color: data.color || '#3051d3',
                font: data.font || 0,
                mentions: data.mentions || [],
                repeatConfig: data.repeatConfig || null,
                lastExecutionTime: null,
                executionCount: 0,
                errorMessage: null
            };

            const request = objectStore.add(statusData);

            request.onsuccess = () => {
                console.log('[PostStatusDB] 添加定时任务成功:', id);
                resolve({ success: true, id: id, data: statusData });
            };

            request.onerror = () => {
                console.error('[PostStatusDB] 添加定时任务失败:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * 获取待执行的定时任务
     */
    async getPendingStatuses(userId = null) {
        await this.ensureReady();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['scheduled_statuses'], 'readonly');
            const objectStore = transaction.objectStore('scheduled_statuses');
            const currentUserId = userId || this.getCurrentUserId();
            
            const index = objectStore.index('userIdAndStatus');
            const range = IDBKeyRange.only([currentUserId, 'pending']);
            const request = index.getAll(range);

            request.onsuccess = () => {
                const statuses = request.result;
                console.log(`[PostStatusDB] 查询到 ${statuses.length} 个待执行任务`);
                resolve(statuses);
            };

            request.onerror = () => {
                console.error('[PostStatusDB] 查询失败:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * 获取到期的定时任务
     */
    async getDueStatuses(userId = null) {
        await this.ensureReady();

        const currentTime = Date.now();
        const currentUserId = userId || this.getCurrentUserId();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['scheduled_statuses'], 'readonly');
            const objectStore = transaction.objectStore('scheduled_statuses');
            const request = objectStore.getAll();

            request.onsuccess = () => {
                const allStatuses = request.result;
                
                // 筛选出到期的任务
                const dueStatuses = allStatuses.filter(status => 
                    status.userId === currentUserId &&
                    status.status === 'pending' &&
                    status.scheduledTime <= currentTime
                );

                console.log(`[PostStatusDB] 查询到 ${dueStatuses.length} 个到期任务`);
                resolve(dueStatuses);
            };

            request.onerror = () => {
                console.error('[PostStatusDB] 查询失败:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * 更新任务状态
     */
    async updateStatus(id, updateData) {
        await this.ensureReady();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['scheduled_statuses'], 'readwrite');
            const objectStore = transaction.objectStore('scheduled_statuses');
            
            // 先获取现有数据
            const getRequest = objectStore.get(id);

            getRequest.onsuccess = () => {
                const data = getRequest.result;
                if (!data) {
                    reject(new Error('Task not found'));
                    return;
                }

                // 更新数据
                Object.assign(data, updateData);
                
                const updateRequest = objectStore.put(data);

                updateRequest.onsuccess = () => {
                    console.log('[PostStatusDB] 更新任务成功:', id);
                    resolve({ success: true, data: data });
                };

                updateRequest.onerror = () => {
                    console.error('[PostStatusDB] 更新任务失败:', updateRequest.error);
                    reject(updateRequest.error);
                };
            };

            getRequest.onerror = () => {
                console.error('[PostStatusDB] 获取任务失败:', getRequest.error);
                reject(getRequest.error);
            };
        });
    }

    /**
     * 标记任务为已完成
     */
    async markAsCompleted(id) {
        return await this.updateStatus(id, {
            status: 'completed',
            lastExecutionTime: Date.now()
        });
    }

    /**
     * 标记任务为失败
     */
    async markAsFailed(id, errorMessage) {
        return await this.updateStatus(id, {
            status: 'failed',
            lastExecutionTime: Date.now(),
            errorMessage: errorMessage
        });
    }

    /**
     * 删除任务
     */
    async deleteStatus(id) {
        await this.ensureReady();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['scheduled_statuses'], 'readwrite');
            const objectStore = transaction.objectStore('scheduled_statuses');
            const request = objectStore.delete(id);

            request.onsuccess = () => {
                console.log('[PostStatusDB] 删除任务成功:', id);
                resolve({ success: true });
            };

            request.onerror = () => {
                console.error('[PostStatusDB] 删除任务失败:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * 获取所有任务（支持分页）
     */
    async getAllStatuses(userId = null, limit = 100, offset = 0) {
        await this.ensureReady();

        const currentUserId = userId || this.getCurrentUserId();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['scheduled_statuses'], 'readonly');
            const objectStore = transaction.objectStore('scheduled_statuses');
            const index = objectStore.index('userId');
            const request = index.getAll(IDBKeyRange.only(currentUserId));

            request.onsuccess = () => {
                const allStatuses = request.result;
                
                // 按计划时间排序
                allStatuses.sort((a, b) => a.scheduledTime - b.scheduledTime);
                
                // 分页
                const paginatedStatuses = allStatuses.slice(offset, offset + limit);
                
                console.log(`[PostStatusDB] 查询到 ${allStatuses.length} 个任务，返回 ${paginatedStatuses.length} 个`);
                resolve({
                    total: allStatuses.length,
                    data: paginatedStatuses
                });
            };

            request.onerror = () => {
                console.error('[PostStatusDB] 查询失败:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * 清理已完成和失败的任务（保留最近N天）
     */
    async cleanupOldStatuses(daysToKeep = 7) {
        await this.ensureReady();

        const cutoffTime = Date.now() - (daysToKeep * 24 * 60 * 60 * 1000);
        const currentUserId = this.getCurrentUserId();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['scheduled_statuses'], 'readwrite');
            const objectStore = transaction.objectStore('scheduled_statuses');
            const request = objectStore.openCursor();
            
            let deletedCount = 0;

            request.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    const status = cursor.value;
                    
                    // 删除已完成或失败的旧任务
                    if (status.userId === currentUserId &&
                        (status.status === 'completed' || status.status === 'failed') &&
                        status.lastExecutionTime &&
                        status.lastExecutionTime < cutoffTime) {
                        cursor.delete();
                        deletedCount++;
                    }
                    
                    cursor.continue();
                } else {
                    console.log(`[PostStatusDB] 清理完成，删除了 ${deletedCount} 个旧任务`);
                    resolve({ success: true, deletedCount: deletedCount });
                }
            };

            request.onerror = () => {
                console.error('[PostStatusDB] 清理失败:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * 从 localStorage 迁移数据
     */
    async migrateFromLocalStorage() {
        await this.ensureReady();

        console.log('[PostStatusDB] 开始从 localStorage 迁移数据...');
        
        const userId = this.getCurrentUserId();
        let migratedCount = 0;

        try {
            // 遍历 localStorage
            for (let key in localStorage) {
                if (key.includes(userId + 'status_agendado_')) {
                    try {
                        const oldData = JSON.parse(localStorage.getItem(key));
                        
                        // 转换为新格式
                        await this.addScheduledStatus({
                            userId: userId,
                            scheduledTime: oldData.scheduledTime,
                            text: oldData.text,
                            color: oldData.color,
                            font: oldData.font,
                            mentions: oldData.mentions || []
                        });
                        
                        // 删除旧数据
                        localStorage.removeItem(key);
                        migratedCount++;
                        
                    } catch (error) {
                        console.warn('[PostStatusDB] 迁移任务失败:', key, error);
                    }
                }
            }
            
            console.log(`[PostStatusDB] 迁移完成，成功迁移 ${migratedCount} 个任务`);
            return { success: true, migratedCount: migratedCount };
            
        } catch (error) {
            console.error('[PostStatusDB] 迁移过程出错:', error);
            throw error;
        }
    }

    /**
     * 确保数据库已就绪
     */
    async ensureReady() {
        if (!this.isReady) {
            await this.init();
        }
    }

    /**
     * 获取当前用户ID
     */
    getCurrentUserId() {
        if (typeof mEandMe !== 'undefined' && mEandMe !== null && mEandMe.user && mEandMe.user !== '0000000000') {
            return mEandMe.user;
        }
        return 'user_default';
    }

    /**
     * 追踪互动（浏览或回复）
     * 复刻自 WhatsAppNew 的 trackStatusEngagement 方法
     */
    async trackEngagement(data) {
        await this.ensureReady();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['status_engagements'], 'readwrite');
            const objectStore = transaction.objectStore('status_engagements');

            // 生成唯一ID
            const id = `engagement_${data.statusId}_${data.userId}_${data.type}_${Date.now()}`;

            const engagementData = {
                id: id,
                statusId: data.statusId,
                userId: data.userId,
                type: data.type || 'reply', // 'view' or 'reply'
                content: data.content || null,
                timestamp: data.timestamp || Date.now(),
                replyMessageId: data.replyMessageId || null,
                extra: data.extra || {}
            };

            // 检查是否已存在（去重）
            const index = objectStore.index('statusIdAndUserId');
            const range = IDBKeyRange.only([data.statusId, data.userId]);
            const checkRequest = index.openCursor(range);

            let isDuplicate = false;

            checkRequest.onsuccess = (event) => {
                const cursor = event.target.result;

                if (cursor) {
                    // 检查是否是相同类型的互动
                    if (cursor.value.type === engagementData.type) {
                        isDuplicate = true;
                        console.log('[PostStatusDB] 互动已存在，跳过:', id);
                        resolve({ success: false, reason: 'duplicate' });
                        return;
                    }
                    cursor.continue();
                } else {
                    // 没有重复，添加新记录
                    if (!isDuplicate) {
                        const addRequest = objectStore.add(engagementData);

                        addRequest.onsuccess = () => {
                            console.log('[PostStatusDB] 追踪互动成功:', id);
                            resolve({ success: true, id: id, data: engagementData });
                        };

                        addRequest.onerror = () => {
                            console.error('[PostStatusDB] 追踪互动失败:', addRequest.error);
                            reject(addRequest.error);
                        };
                    }
                }
            };

            checkRequest.onerror = () => {
                console.error('[PostStatusDB] 检查重复失败:', checkRequest.error);
                reject(checkRequest.error);
            };
        });
    }

    /**
     * 获取互动统计
     * 复刻自 WhatsAppNew 的统计计算逻辑
     */
    async getEngagementStats(statusId = null) {
        await this.ensureReady();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['status_engagements'], 'readonly');
            const objectStore = transaction.objectStore('status_engagements');

            let request;
            if (statusId) {
                const index = objectStore.index('statusId');
                request = index.getAll(IDBKeyRange.only(statusId));
            } else {
                request = objectStore.getAll();
            }

            request.onsuccess = () => {
                const engagements = request.result;

                // 按类型分类
                const views = engagements.filter(e => e.type === 'view');
                const replies = engagements.filter(e => e.type === 'reply');

                // 计算统计数据
                const totalViews = views.length;
                const totalReplies = replies.length;
                const totalEngagement = totalReplies; // 互动数 = 回复数

                // 计算互动率
                const engagementRate = totalViews > 0
                    ? ((totalReplies / totalViews) * 100).toFixed(1)
                    : 0;

                // 获取最近的回复
                const recentReplies = replies
                    .sort((a, b) => b.timestamp - a.timestamp)
                    .slice(0, 10);

                // 获取最近的浏览
                const recentViews = views
                    .sort((a, b) => b.timestamp - a.timestamp)
                    .slice(0, 10);

                // 计算今日数据
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const todayTimestamp = today.getTime();

                const todayViews = views.filter(e => e.timestamp >= todayTimestamp).length;
                const todayReplies = replies.filter(e => e.timestamp >= todayTimestamp).length;

                // 计算昨日数据（用于趋势）
                const yesterday = new Date(today);
                yesterday.setDate(yesterday.getDate() - 1);
                const yesterdayTimestamp = yesterday.getTime();

                const yesterdayViews = views.filter(e =>
                    e.timestamp >= yesterdayTimestamp && e.timestamp < todayTimestamp
                ).length;
                const yesterdayReplies = replies.filter(e =>
                    e.timestamp >= yesterdayTimestamp && e.timestamp < todayTimestamp
                ).length;

                // 计算趋势
                const viewTrend = yesterdayViews > 0
                    ? (((todayViews - yesterdayViews) / yesterdayViews) * 100).toFixed(1)
                    : 0;
                const replyTrend = yesterdayReplies > 0
                    ? (((todayReplies - yesterdayReplies) / yesterdayReplies) * 100).toFixed(1)
                    : 0;

                const stats = {
                    totalViews: totalViews,
                    totalReplies: totalReplies,
                    totalEngagement: totalEngagement,
                    engagementRate: parseFloat(engagementRate),
                    todayViews: todayViews,
                    todayReplies: todayReplies,
                    viewTrend: parseFloat(viewTrend),
                    replyTrend: parseFloat(replyTrend),
                    recentReplies: recentReplies,
                    recentViews: recentViews
                };

                console.log('[PostStatusDB] 互动统计:', stats);
                resolve(stats);
            };

            request.onerror = () => {
                console.error('[PostStatusDB] 获取互动统计失败:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * 获取所有互动记录
     */
    async getAllEngagements(userId = null, limit = 100, offset = 0) {
        await this.ensureReady();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['status_engagements'], 'readonly');
            const objectStore = transaction.objectStore('status_engagements');

            let request;
            if (userId) {
                const index = objectStore.index('userId');
                request = index.getAll(IDBKeyRange.only(userId));
            } else {
                request = objectStore.getAll();
            }

            request.onsuccess = () => {
                const allEngagements = request.result;

                // 按时间戳排序
                allEngagements.sort((a, b) => b.timestamp - a.timestamp);

                // 分页
                const paginatedEngagements = allEngagements.slice(offset, offset + limit);

                console.log(`[PostStatusDB] 查询到 ${allEngagements.length} 个互动，返回 ${paginatedEngagements.length} 个`);
                resolve({
                    total: allEngagements.length,
                    data: paginatedEngagements
                });
            };

            request.onerror = () => {
                console.error('[PostStatusDB] 查询互动失败:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * 删除互动记录
     */
    async deleteEngagement(id) {
        await this.ensureReady();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['status_engagements'], 'readwrite');
            const objectStore = transaction.objectStore('status_engagements');
            const request = objectStore.delete(id);

            request.onsuccess = () => {
                console.log('[PostStatusDB] 删除互动成功:', id);
                resolve({ success: true });
            };

            request.onerror = () => {
                console.error('[PostStatusDB] 删除互动失败:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * 清理旧的互动记录（保留最近N天）
     */
    async cleanupOldEngagements(daysToKeep = 30) {
        await this.ensureReady();

        const cutoffTime = Date.now() - (daysToKeep * 24 * 60 * 60 * 1000);

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['status_engagements'], 'readwrite');
            const objectStore = transaction.objectStore('status_engagements');
            const request = objectStore.openCursor();

            let deletedCount = 0;

            request.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    const engagement = cursor.value;

                    // 删除旧记录
                    if (engagement.timestamp < cutoffTime) {
                        cursor.delete();
                        deletedCount++;
                    }

                    cursor.continue();
                } else {
                    console.log(`[PostStatusDB] 清理完成，删除了 ${deletedCount} 个旧互动记录`);
                    resolve({ success: true, deletedCount: deletedCount });
                }
            };

            request.onerror = () => {
                console.error('[PostStatusDB] 清理失败:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * 关闭数据库
     */
    close() {
        if (this.db) {
            this.db.close();
            this.db = null;
            this.isReady = false;
            console.log('[PostStatusDB] 数据库已关闭');
        }
    }

    // ==================== 浏览记录方法（复刻自 WhatsAppNew）====================

    /**
     * 获取追踪键（复刻自 WUPE.db._getTrackingKey）
     * @param {string} eventType - 事件类型
     * @returns {string} 追踪键
     */
    _getTrackingKey(eventType) {
        const userId = this.getCurrentUserId();
        return `${userId}_${eventType}`;
    }

    /**
     * 追踪状态浏览（复刻自 WhatsAppNew 的浏览记录系统）
     * @param {Object} data - 浏览数据
     * @returns {Promise<Object>} 结果
     */
    async trackStatusView(data) {
        await this.ensureReady();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['status_views'], 'readwrite');
            const objectStore = transaction.objectStore('status_views');

            // 生成唯一ID
            const id = `view_${data.statusId}_${data.contactId}_${Date.now()}`;

            const viewData = {
                id: id,
                contactId: data.contactId,
                statusId: data.statusId || 'unknown',
                timestamp: data.timestamp || Date.now(),
                extra: {
                    timestamp: data.timestamp || Date.now(),
                    ...data.extra
                }
            };

            // 检查是否已存在（同一状态同一用户只记录一次）
            const index = objectStore.index('contactIdAndStatusId');
            const range = IDBKeyRange.only([data.contactId, data.statusId || 'unknown']);
            const checkRequest = index.get(range);

            checkRequest.onsuccess = () => {
                if (checkRequest.result) {
                    // 已存在，跳过
                    console.log('[PostStatusDB] 浏览记录已存在，跳过:', data.contactId);
                    resolve({ success: false, reason: 'duplicate', existing: checkRequest.result });
                    return;
                }

                // 不存在，添加新记录
                const addRequest = objectStore.add(viewData);

                addRequest.onsuccess = () => {
                    console.log('[PostStatusDB] ✅ 追踪浏览成功:', data.contactId);
                    resolve({ success: true, id: id, data: viewData });
                };

                addRequest.onerror = () => {
                    // 可能是唯一索引冲突
                    if (addRequest.error?.name === 'ConstraintError') {
                        resolve({ success: false, reason: 'duplicate' });
                    } else {
                        console.error('[PostStatusDB] 追踪浏览失败:', addRequest.error);
                        reject(addRequest.error);
                    }
                };
            };

            checkRequest.onerror = () => {
                console.error('[PostStatusDB] 检查重复失败:', checkRequest.error);
                reject(checkRequest.error);
            };
        });
    }

    /**
     * 批量追踪状态浏览
     * @param {Array} viewers - 浏览者数组
     * @param {string} statusId - 状态ID
     * @returns {Promise<Object>} 结果
     */
    async trackStatusViewsBatch(viewers, statusId) {
        const results = {
            success: 0,
            skipped: 0,
            failed: 0
        };

        for (const viewer of viewers) {
            try {
                const result = await this.trackStatusView({
                    contactId: viewer.id || viewer.contactId,
                    statusId: statusId,
                    timestamp: viewer.t || viewer.timestamp || Date.now(),
                    extra: viewer.extra || {}
                });

                if (result.success) {
                    results.success++;
                } else {
                    results.skipped++;
                }
            } catch (error) {
                results.failed++;
                console.error('[PostStatusDB] 批量追踪失败:', error);
            }
        }

        console.log('[PostStatusDB] 批量追踪完成:', results);
        return results;
    }

    /**
     * 获取所有浏览记录（复刻自 WUPE.db.getJSON）
     * @param {string} period - 时间范围 ('week', 'month', 'all')
     * @returns {Promise<Array>} 浏览记录数组
     */
    async getAllStatusViews(period = 'all') {
        await this.ensureReady();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['status_views'], 'readonly');
            const objectStore = transaction.objectStore('status_views');
            const request = objectStore.getAll();

            request.onsuccess = () => {
                let views = request.result || [];

                // 按时间范围筛选
                if (period !== 'all') {
                    const now = Date.now();
                    let cutoffTime;

                    if (period === 'week' || period === '7') {
                        cutoffTime = now - 7 * 24 * 60 * 60 * 1000;
                    } else if (period === 'month' || period === '30') {
                        cutoffTime = now - 30 * 24 * 60 * 60 * 1000;
                    }

                    if (cutoffTime) {
                        views = views.filter(v => (v.extra?.timestamp || v.timestamp || 0) >= cutoffTime);
                    }
                }

                console.log(`[PostStatusDB] 获取浏览记录: ${views.length} 条`);
                resolve(views);
            };

            request.onerror = () => {
                console.error('[PostStatusDB] 获取浏览记录失败:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * 获取浏览者排行榜（复刻自 WhatsAppNew 的排行榜逻辑）
     * @param {string} period - 时间范围
     * @returns {Promise<Array>} 排行榜数据
     */
    async getViewerRankings(period = 'all') {
        const views = await this.getAllStatusViews(period);

        // 按联系人ID聚合统计
        const viewCountMap = new Map();
        const lastViewTimeMap = new Map();

        for (const view of views) {
            const contactId = view.contactId;
            const timestamp = view.extra?.timestamp || view.timestamp || 0;

            viewCountMap.set(contactId, (viewCountMap.get(contactId) || 0) + 1);

            if (!lastViewTimeMap.has(contactId) || lastViewTimeMap.get(contactId) < timestamp) {
                lastViewTimeMap.set(contactId, timestamp);
            }
        }

        // 转换为数组并排序
        const rankings = Array.from(viewCountMap.entries()).map(([contactId, count]) => ({
            id: contactId,
            contactId: contactId,
            viewCount: count,
            lastViewTime: lastViewTimeMap.get(contactId)
        }));

        // 按浏览次数降序排列
        rankings.sort((a, b) => {
            if (b.viewCount !== a.viewCount) {
                return b.viewCount - a.viewCount;
            }
            return b.lastViewTime - a.lastViewTime;
        });

        console.log('[PostStatusDB] ✅ 排行榜生成成功:', rankings.length, '人');
        return rankings;
    }

    /**
     * 获取互动者排行榜（回复排行）
     * @param {string} period - 时间范围
     * @returns {Promise<Array>} 排行榜数据
     */
    async getInteractionRankings(period = 'all') {
        await this.ensureReady();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['status_engagements'], 'readonly');
            const objectStore = transaction.objectStore('status_engagements');
            const request = objectStore.getAll();

            request.onsuccess = () => {
                let engagements = request.result || [];

                // 只统计回复类型
                engagements = engagements.filter(e => e.type === 'reply');

                // 按时间范围筛选
                if (period !== 'all') {
                    const now = Date.now();
                    let cutoffTime;

                    if (period === 'week' || period === '7') {
                        cutoffTime = now - 7 * 24 * 60 * 60 * 1000;
                    } else if (period === 'month' || period === '30') {
                        cutoffTime = now - 30 * 24 * 60 * 60 * 1000;
                    }

                    if (cutoffTime) {
                        engagements = engagements.filter(e => (e.timestamp || 0) >= cutoffTime);
                    }
                }

                // 按用户ID聚合统计
                const replyCountMap = new Map();
                const lastReplyTimeMap = new Map();

                for (const engagement of engagements) {
                    const userId = engagement.userId;
                    const timestamp = engagement.timestamp || 0;

                    replyCountMap.set(userId, (replyCountMap.get(userId) || 0) + 1);

                    if (!lastReplyTimeMap.has(userId) || lastReplyTimeMap.get(userId) < timestamp) {
                        lastReplyTimeMap.set(userId, timestamp);
                    }
                }

                // 转换为数组并排序
                const rankings = Array.from(replyCountMap.entries()).map(([userId, count]) => ({
                    id: userId,
                    userId: userId,
                    replyCount: count,
                    lastReplyTime: lastReplyTimeMap.get(userId)
                }));

                // 按回复次数降序排列
                rankings.sort((a, b) => {
                    if (b.replyCount !== a.replyCount) {
                        return b.replyCount - a.replyCount;
                    }
                    return b.lastReplyTime - a.lastReplyTime;
                });

                console.log('[PostStatusDB] ✅ 互动排行榜生成成功:', rankings.length, '人');
                resolve(rankings);
            };

            request.onerror = () => {
                console.error('[PostStatusDB] 获取互动排行榜失败:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * 获取完整统计数据（复刻自 WhatsAppNew 的 getStatusStatistics）
     * @returns {Promise<Object>} 统计数据
     */
    async getStatusStatistics() {
        await this.ensureReady();

        try {
            const now = Date.now();
            const todayStart = new Date();
            todayStart.setHours(0, 0, 0, 0);
            const todayTimestamp = todayStart.getTime();

            const yesterdayStart = new Date(todayStart);
            yesterdayStart.setDate(yesterdayStart.getDate() - 1);
            const yesterdayTimestamp = yesterdayStart.getTime();

            const weekAgo = now - 7 * 24 * 60 * 60 * 1000;

            // 获取所有浏览记录
            const allViews = await this.getAllStatusViews('all');
            const totalViews = allViews.length;
            const viewsToday = allViews.filter(v => (v.extra?.timestamp || v.timestamp || 0) >= todayTimestamp).length;
            const viewsYesterday = allViews.filter(v => {
                const t = v.extra?.timestamp || v.timestamp || 0;
                return t >= yesterdayTimestamp && t < todayTimestamp;
            }).length;
            const viewsThisWeek = allViews.filter(v => (v.extra?.timestamp || v.timestamp || 0) >= weekAgo).length;

            // 获取所有互动记录
            const engagementStats = await this.getEngagementStats();
            const totalReplies = engagementStats.totalReplies;
            const repliesToday = engagementStats.todayReplies;
            const repliesYesterday = engagementStats.recentReplies.filter(r => {
                const t = r.timestamp || 0;
                return t >= yesterdayTimestamp && t < todayTimestamp;
            }).length;

            // 计算互动率
            const engagementRate = totalViews > 0 ? ((totalReplies / totalViews) * 100).toFixed(1) : 0;

            // 计算趋势
            const viewTrend = viewsYesterday > 0
                ? (((viewsToday - viewsYesterday) / viewsYesterday) * 100).toFixed(1)
                : 0;
            const replyTrend = repliesYesterday > 0
                ? (((repliesToday - repliesYesterday) / repliesYesterday) * 100).toFixed(1)
                : 0;

            const stats = {
                totalEnviados: 0, // 需要从其他地方获取
                trendSemana: 0,
                totalAgendados: 0,
                agendadosPendentes: 0,
                views: totalViews,
                viewsHoje: viewsToday,
                viewsThisWeek: viewsThisWeek,
                engagement: parseFloat(engagementRate),
                engagementTotal: totalReplies,
                engagementTrend: parseFloat(replyTrend),
                viewTrend: parseFloat(viewTrend)
            };

            console.log('[PostStatusDB] ✅ 统计数据:', stats);
            return stats;

        } catch (error) {
            console.error('[PostStatusDB] ❌ 获取统计数据失败:', error);
            return {
                totalEnviados: 0,
                trendSemana: 0,
                totalAgendados: 0,
                agendadosPendentes: 0,
                views: 0,
                viewsHoje: 0,
                viewsThisWeek: 0,
                engagement: 0,
                engagementTotal: 0,
                engagementTrend: 0,
                viewTrend: 0
            };
        }
    }

    /**
     * 清理旧的浏览记录（保留最近N天）
     * @param {number} daysToKeep - 保留天数
     * @returns {Promise<Object>} 结果
     */
    async cleanupOldViews(daysToKeep = 90) {
        await this.ensureReady();

        const cutoffTime = Date.now() - (daysToKeep * 24 * 60 * 60 * 1000);

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['status_views'], 'readwrite');
            const objectStore = transaction.objectStore('status_views');
            const request = objectStore.openCursor();

            let deletedCount = 0;

            request.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    const view = cursor.value;
                    const timestamp = view.extra?.timestamp || view.timestamp || 0;

                    if (timestamp < cutoffTime) {
                        cursor.delete();
                        deletedCount++;
                    }

                    cursor.continue();
                } else {
                    console.log(`[PostStatusDB] 清理完成，删除了 ${deletedCount} 条旧浏览记录`);
                    resolve({ success: true, deletedCount: deletedCount });
                }
            };

            request.onerror = () => {
                console.error('[PostStatusDB] 清理失败:', request.error);
                reject(request.error);
            };
        });
    }
}

// 创建全局实例
if (typeof window !== 'undefined') {
    window.postStatusDB = new PostStatusDatabase();
}
