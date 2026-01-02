/**
 * Analytics Bridge - 分析组件桥接
 * 
 * 在 MAIN world 中运行，监听来自 ISOLATED world 的消息
 * 用于桥接 rankings 和 viewerList 组件
 * 
 * **Feature: status-feature-optimization**
 */

(function(window) {
    'use strict';

    class AnalyticsBridge {
        constructor() {
            this.initialized = false;
        }

        /**
         * 初始化桥接
         */
        init() {
            if (this.initialized) return;
            
            console.log('[AnalyticsBridge] 初始化桥接...');
            
            // 监听来自 ISOLATED world 的消息
            window.addEventListener('message', (event) => {
                if (event.source !== window) return;
                if (!event.data || event.data.source !== 'whatsup-isolated') return;
                
                this.handleMessage(event.data);
            });
            
            this.initialized = true;
            console.log('[AnalyticsBridge] ✅ 桥接初始化完成');
        }

        /**
         * 处理消息
         */
        async handleMessage(data) {
            const { action, payload, requestId } = data;
            
            try {
                let result;
                
                switch (action) {
                    case 'LOAD_RANKINGS':
                        result = await this.loadRankings(payload);
                        break;
                    case 'LOAD_VIEWERS':
                        result = await this.loadViewers(payload);
                        break;
                    case 'REFRESH_ANALYTICS':
                        result = await this.refreshAnalytics();
                        break;
                    case 'GET_ANALYTICS_DATA':
                        result = await this.getAnalyticsData(payload);
                        break;
                    default:
                        return; // 忽略未知消息
                }
                
                // 发送响应
                this.sendResponse(requestId, { success: true, data: result });
                
            } catch (error) {
                console.error('[AnalyticsBridge] 处理消息失败:', error);
                this.sendResponse(requestId, { success: false, error: error.message });
            }
        }

        /**
         * 加载排行榜
         */
        async loadRankings(payload) {
            const { containerId, period, type } = payload || {};
            const container = document.getElementById(containerId);
            
            if (!container) {
                throw new Error('容器不存在: ' + containerId);
            }
            
            if (window.rankings && typeof window.rankings.loadAndRender === 'function') {
                await window.rankings.loadAndRender(container, period || 'all', type || 'views');
                return { rendered: true };
            } else {
                throw new Error('Rankings 组件不可用');
            }
        }

        /**
         * 加载浏览者列表
         * 注意：在 MAIN world 中运行，viewerList 会直接使用 WhatsApp 内部 API
         */
        async loadViewers(payload) {
            const { containerId, statusMessage } = payload || {};
            const container = document.getElementById(containerId);
            
            if (!container) {
                throw new Error('容器不存在: ' + containerId);
            }
            
            if (window.viewerList && typeof window.viewerList.loadAndRender === 'function') {
                // viewerList.loadAndRender 现在会直接使用 WhatsApp 内部 API
                await window.viewerList.loadAndRender(container, statusMessage);
                return { rendered: true };
            } else {
                throw new Error('ViewerList 组件不可用');
            }
        }

        /**
         * 刷新分析数据
         */
        async refreshAnalytics() {
            if (window.statusAnalytics) {
                window.statusAnalytics.clearCache();
            }
            return { refreshed: true };
        }

        /**
         * 获取 Analytics 数据（从 MAIN world 的 postStatusDB）
         * 🔧 修复：先同步最新数据，确保实时浏览记录和回复被持久化
         */
        async getAnalyticsData(payload) {
            const { period } = payload || { period: 7 };
            
            console.log('[AnalyticsBridge] 获取 Analytics 数据，周期:', period, '天');
            
            // 🔧 关键修复1：先同步最新的浏览记录到数据库
            if (window.statusAnalytics) {
                try {
                    console.log('[AnalyticsBridge] 同步最新浏览记录...');
                    await window.statusAnalytics.getStatusViewers(true); // 强制刷新
                } catch (e) {
                    console.warn('[AnalyticsBridge] 同步浏览记录失败:', e);
                }
            }
            
            // 🔧 关键修复2：同步 localStorage 中的回复数据到 IndexedDB
            await this._syncRepliesFromLocalStorage();
            
            const now = Date.now();
            const periodMs = period * 24 * 60 * 60 * 1000;
            const startTime = now - periodMs;
            
            // 今日开始时间（使用本地时间）
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const todayTimestamp = today.getTime();
            
            // 使用 postStatusDB
            if (window.postStatusDB) {
                try {
                    await window.postStatusDB.ensureReady();
                    
                    // 获取所有浏览记录
                    const allViews = await window.postStatusDB.getAllStatusViews('all');
                    console.log('[AnalyticsBridge] 获取到浏览记录:', allViews.length, '条');
                    
                    // 过滤时间范围内的数据
                    const filteredViews = allViews.filter(v => {
                        const ts = v.extra?.timestamp || v.timestamp || 0;
                        return ts >= startTime;
                    });
                    
                    // 获取互动统计
                    const allEngagements = await window.postStatusDB.getAllEngagements(null, 10000, 0);
                    const filteredEngagement = (allEngagements.data || []).filter(e => {
                        const ts = e.timestamp || 0;
                        return ts >= startTime && e.type === 'reply';
                    });
                    
                    // 计算今日数据
                    const todayViews = allViews.filter(v => {
                        const ts = v.extra?.timestamp || v.timestamp || 0;
                        return ts >= todayTimestamp;
                    }).length;
                    
                    const todayReplies = (allEngagements.data || []).filter(e => {
                        const ts = e.timestamp || 0;
                        return ts >= todayTimestamp && e.type === 'reply';
                    }).length;
                    
                    // 计算每日数据
                    const dailyData = this._calculateDailyData(filteredViews, period);
                    
                    // 计算小时数据
                    const hourlyData = this._calculateHourlyData(filteredViews);
                    
                    // 计算类型数据
                    const scheduledStatuses = await window.postStatusDB.getAllStatuses(null, 1000, 0);
                    const completedStatuses = (scheduledStatuses.data || []).filter(s => 
                        s.status === 'completed' && s.lastExecutionTime >= startTime
                    );
                    const typeData = this._calculateTypeData(completedStatuses);
                    
                    // 计算互动率
                    const totalViews = filteredViews.length;
                    const totalReplies = filteredEngagement.length;
                    const engagementRate = totalViews > 0 ? (totalReplies / totalViews * 100) : 0;
                    
                    console.log('[AnalyticsBridge] ✅ 数据获取成功:', {
                        views: totalViews,
                        replies: totalReplies,
                        sent: completedStatuses.length
                    });
                    
                    return {
                        views: totalViews,
                        viewsToday: todayViews,
                        viewsThisWeek: filteredViews.length,
                        replies: totalReplies,
                        repliesToday: todayReplies,
                        engagementRate: engagementRate,
                        dailyData: dailyData,
                        typeData: typeData,
                        hourlyData: hourlyData,
                        rawViews: filteredViews,
                        rawEngagement: filteredEngagement,
                        rawSent: completedStatuses
                    };
                } catch (error) {
                    console.error('[AnalyticsBridge] postStatusDB 获取失败:', error);
                }
            }
            
            // 返回空数据
            console.log('[AnalyticsBridge] ⚠️ 没有可用的数据源');
            return {
                views: 0,
                viewsToday: 0,
                viewsThisWeek: 0,
                replies: 0,
                repliesToday: 0,
                engagementRate: 0,
                dailyData: [],
                typeData: [],
                hourlyData: [],
                rawViews: [],
                rawEngagement: [],
                rawSent: []
            };
        }

        /**
         * 计算每日数据
         * 🔧 修复：使用本地日期而不是 UTC 日期，避免时区问题
         */
        _calculateDailyData(views, period) {
            const dailyMap = {};
            
            // 辅助函数：获取本地日期字符串 (YYYY-MM-DD)
            const getLocalDateKey = (date) => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            };
            
            // 初始化每天的数据（使用本地时间）
            for (let i = period - 1; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                const dateKey = getLocalDateKey(date);
                dailyMap[dateKey] = { date: dateKey, count: 0 };
            }
            
            // 统计每天的浏览数（使用本地时间）
            views.forEach(v => {
                const ts = v.extra?.timestamp || v.timestamp || 0;
                if (ts <= 0) return; // 跳过无效时间戳
                
                const date = new Date(ts);
                const dateKey = getLocalDateKey(date);
                if (dailyMap[dateKey]) {
                    dailyMap[dateKey].count++;
                }
            });
            
            return Object.values(dailyMap);
        }

        /**
         * 计算小时数据
         */
        _calculateHourlyData(views) {
            const hourlyMap = Array(24).fill(0);
            
            views.forEach(v => {
                const ts = v.extra?.timestamp || v.timestamp || 0;
                const hour = new Date(ts).getHours();
                hourlyMap[hour]++;
            });
            
            return hourlyMap.map((count, hour) => ({ hour, count }));
        }

        /**
         * 计算类型数据
         */
        _calculateTypeData(statuses) {
            const typeMap = {
                image: 0,
                video: 0,
                text: 0,
                audio: 0
            };
            
            statuses.forEach(s => {
                const type = s.type || 'text';
                if (type === 'media') {
                    typeMap.image++;
                } else if (type === 'text') {
                    typeMap.text++;
                } else if (type.includes('image')) {
                    typeMap.image++;
                } else if (type.includes('video')) {
                    typeMap.video++;
                } else if (type.includes('audio') || type.includes('ptt')) {
                    typeMap.audio++;
                } else {
                    typeMap.text++;
                }
            });
            
            return Object.entries(typeMap).map(([type, count]) => ({ type, count }));
        }

        /**
         * 发送响应
         */
        sendResponse(requestId, response) {
            window.postMessage({
                source: 'whatsup-main',
                requestId: requestId,
                response: response
            }, '*');
        }

        /**
         * 🔧 同步 localStorage 中的回复数据到 IndexedDB
         * 解决活动页面和分析页面数据不一致的问题
         */
        async _syncRepliesFromLocalStorage() {
            try {
                if (!window.postStatusDB) {
                    console.warn('[AnalyticsBridge] postStatusDB 不可用，跳过同步');
                    return;
                }

                // 获取当前用户ID
                let userId = 'default';
                if (typeof mEandMe !== 'undefined' && mEandMe?.user) {
                    userId = mEandMe.user;
                } else if (window.WPP?.whatsapp?.Conn?.me?.user) {
                    userId = window.WPP.whatsapp.Conn.me.user;
                }

                const storageKey = `${userId}_status_engagement`;
                const stored = localStorage.getItem(storageKey);

                if (!stored) {
                    console.log('[AnalyticsBridge] localStorage 中没有回复数据');
                    return;
                }

                const engagements = JSON.parse(stored);
                const replies = engagements.filter(e => e.subtype === 'reply');

                if (replies.length === 0) {
                    console.log('[AnalyticsBridge] 没有回复数据需要同步');
                    return;
                }

                console.log(`[AnalyticsBridge] 同步 ${replies.length} 条回复到 IndexedDB...`);

                let synced = 0;
                let skipped = 0;

                for (const reply of replies) {
                    try {
                        const result = await window.postStatusDB.trackEngagement({
                            statusId: reply.messageId || reply.extra?.statusId || 'unknown',
                            userId: reply.contactId || 'unknown',
                            type: 'reply',
                            content: reply.extra?.content || '',
                            timestamp: reply.extra?.timestamp || reply.timestamp || Date.now(),
                            replyMessageId: reply.extra?.replyMessageId || reply.id || '',
                            extra: {
                                statusAuthor: reply.extra?.statusAuthor || '',
                                content: reply.extra?.content || '',
                                syncedFromLocalStorage: true
                            }
                        });

                        if (result.success) {
                            synced++;
                        } else {
                            skipped++;
                        }
                    } catch (e) {
                        skipped++;
                    }
                }

                console.log(`[AnalyticsBridge] ✅ 同步完成: ${synced} 条新增, ${skipped} 条跳过`);

            } catch (error) {
                console.error('[AnalyticsBridge] 同步回复数据失败:', error);
            }
        }
    }

    // 创建全局实例
    window.analyticsBridge = new AnalyticsBridge();
    
    // 延迟初始化，确保其他组件已加载
    setTimeout(() => {
        window.analyticsBridge.init();
    }, 1000);

    console.log('[AnalyticsBridge] ✅ 模块已加载');

})(window);
