/**
 * ActivityLog - 活动记录组件
 * 
 * 功能:
 * - 记录状态发送活动
 * - 记录浏览通知
 * - 记录回复通知
 * - 显示活动时间线
 * 
 * **Feature: status-feature-optimization**
 */

(function(window) {
    'use strict';

    class ActivityLog {
        constructor(options = {}) {
            this.storageKey = options.storageKey || 'whatsup_status_activities';
            this.maxActivities = options.maxActivities || 100;
            this.activities = [];
            this.loadActivities();
        }

        /**
         * 从 localStorage 加载活动记录
         */
        loadActivities() {
            try {
                const stored = localStorage.getItem(this.storageKey);
                if (stored) {
                    this.activities = JSON.parse(stored);
                }
            } catch (error) {
                console.error('[ActivityLog] 加载活动记录失败:', error);
                this.activities = [];
            }
        }

        /**
         * 保存活动记录到 localStorage
         */
        saveActivities() {
            try {
                // 限制最大记录数
                if (this.activities.length > this.maxActivities) {
                    this.activities = this.activities.slice(-this.maxActivities);
                }
                localStorage.setItem(this.storageKey, JSON.stringify(this.activities));
            } catch (error) {
                console.error('[ActivityLog] 保存活动记录失败:', error);
            }
        }

        /**
         * 添加活动记录
         * @param {string} type - 活动类型 ('send', 'view', 'reply', 'schedule')
         * @param {Object} data - 活动数据
         */
        addActivity(type, data = {}) {
            const activity = {
                id: Date.now() + '_' + Math.random().toString(36).substr(2, 9),
                type: type,
                timestamp: Date.now(),
                ...data
            };
            
            this.activities.push(activity);
            this.saveActivities();
            
            console.log('[ActivityLog] 添加活动:', activity);
            return activity;
        }

        /**
         * 记录状态发送活动
         * @param {Object} statusData - 状态数据
         */
        logSend(statusData = {}) {
            return this.addActivity('send', {
                statusType: statusData.type || 'media', // 'media' or 'text'
                mediaCount: statusData.mediaCount || 0,
                caption: statusData.caption || '',
                scheduled: statusData.scheduled || false
            });
        }

        /**
         * 记录浏览活动
         * @param {Object} viewData - 浏览数据
         */
        logView(viewData = {}) {
            return this.addActivity('view', {
                viewerId: viewData.viewerId || '',
                viewerName: viewData.viewerName || '',
                statusId: viewData.statusId || ''
            });
        }

        /**
         * 记录回复活动
         * @param {Object} replyData - 回复数据
         */
        logReply(replyData = {}) {
            return this.addActivity('reply', {
                senderId: replyData.senderId || '',
                senderName: replyData.senderName || '',
                content: replyData.content || '',
                statusId: replyData.statusId || ''
            });
        }

        /**
         * 记录定时任务活动
         * @param {Object} scheduleData - 定时数据
         */
        logSchedule(scheduleData = {}) {
            return this.addActivity('schedule', {
                scheduledTime: scheduleData.scheduledTime || 0,
                repeat: scheduleData.repeat || false,
                repeatInterval: scheduleData.repeatInterval || ''
            });
        }

        /**
         * 获取所有活动
         * @param {number} limit - 限制数量
         * @returns {Array} 活动列表（按时间倒序）
         */
        getActivities(limit = 50) {
            return this.activities
                .slice()
                .reverse()
                .slice(0, limit);
        }

        /**
         * 获取指定类型的活动
         * @param {string} type - 活动类型
         * @param {number} limit - 限制数量
         * @returns {Array} 活动列表
         */
        getActivitiesByType(type, limit = 50) {
            return this.activities
                .filter(a => a.type === type)
                .slice()
                .reverse()
                .slice(0, limit);
        }

        /**
         * 清除所有活动
         */
        clearActivities() {
            this.activities = [];
            this.saveActivities();
            console.log('[ActivityLog] 活动记录已清除');
        }

        /**
         * 生成活动时间线 HTML
         * @param {number} limit - 限制数量
         * @returns {string} HTML 字符串
         */
        generateTimelineHTML(limit = 20) {
            const activities = this.getActivities(limit);
            
            if (activities.length === 0) {
                return this.generateEmptyState();
            }

            const items = activities.map(activity => 
                this.generateActivityItem(activity)
            ).join('');

            return `
                <div class="activity-timeline">
                    ${items}
                </div>
            `;
        }

        /**
         * 生成单个活动项 HTML
         * @param {Object} activity - 活动对象
         * @returns {string} HTML 字符串
         */
        generateActivityItem(activity) {
            const { icon, color, title, description } = this.getActivityDisplay(activity);
            const timeStr = this.formatRelativeTime(activity.timestamp);

            return `
                <div class="activity-item" data-activity-id="${activity.id}">
                    <div class="activity-icon" style="background-color: ${color};">
                        <i class="mdi ${icon}"></i>
                    </div>
                    <div class="activity-content">
                        <div class="activity-title">${this.escapeHtml(title)}</div>
                        <div class="activity-description">${this.escapeHtml(description)}</div>
                        <div class="activity-time">${timeStr}</div>
                    </div>
                </div>
            `;
        }

        /**
         * 获取活动显示信息
         * @param {Object} activity - 活动对象
         * @returns {Object} 显示信息
         */
        getActivityDisplay(activity) {
            const sendText = typeof getPostStatusText === 'function' ? getPostStatusText('postarstatusucesso') : 'Status sent';
            const viewText = typeof getPostStatusText === 'function' ? getPostStatusText('statusViewers') : 'Status viewed';
            const replyText = typeof getPostStatusText === 'function' ? getPostStatusText('statusReplies') : 'Status reply';
            const scheduleText = typeof getPostStatusText === 'function' ? getPostStatusText('successScheduled') : 'Status scheduled';
            
            switch (activity.type) {
                case 'send':
                    return {
                        icon: 'mdi-check-circle',
                        color: '#25D366',
                        title: sendText,
                        description: activity.statusType === 'text' 
                            ? (activity.caption || 'Text status')
                            : `${activity.mediaCount || 1} media file(s)`
                    };
                case 'view':
                    return {
                        icon: 'mdi-eye',
                        color: '#128C7E',
                        title: viewText,
                        description: activity.viewerName || activity.viewerId || 'Someone'
                    };
                case 'reply':
                    return {
                        icon: 'mdi-message-reply',
                        color: '#075E54',
                        title: replyText,
                        description: `${activity.senderName || 'Someone'}: ${activity.content || ''}`
                    };
                case 'schedule':
                    return {
                        icon: 'mdi-clock-outline',
                        color: '#34B7F1',
                        title: scheduleText,
                        description: activity.repeat 
                            ? `Repeat: ${activity.repeatInterval}`
                            : new Date(activity.scheduledTime).toLocaleString()
                    };
                default:
                    return {
                        icon: 'mdi-information',
                        color: '#999',
                        title: 'Activity',
                        description: ''
                    };
            }
        }

        /**
         * 生成空状态 HTML
         * @returns {string} HTML 字符串
         */
        generateEmptyState() {
            const noActivityText = typeof getPostStatusText === 'function' 
                ? getPostStatusText('nenhumaatividaderegistrada') 
                : 'No activities recorded';
            const hintText = typeof getPostStatusText === 'function' 
                ? getPostStatusText('atividadesseraoexibidas') 
                : 'Status activities will be displayed here';

            return `
                <div class="activity-empty">
                    <div class="empty-icon">
                        <i class="mdi mdi-history" style="font-size: 3rem; opacity: 0.3;"></i>
                    </div>
                    <div class="empty-text">${noActivityText}</div>
                    <div class="empty-hint">${hintText}</div>
                </div>
            `;
        }

        /**
         * 渲染活动时间线
         * @param {HTMLElement} container - 容器元素
         * @param {number} limit - 限制数量
         */
        render(container, limit = 20) {
            if (!container) {
                console.error('[ActivityLog] 未指定容器元素');
                return;
            }

            container.innerHTML = this.generateTimelineHTML(limit);
        }

        /**
         * 格式化相对时间
         * @param {number} timestamp - 时间戳
         * @returns {string} 相对时间字符串
         */
        formatRelativeTime(timestamp) {
            const now = Date.now();
            const diff = now - timestamp;
            
            const seconds = Math.floor(diff / 1000);
            const minutes = Math.floor(seconds / 60);
            const hours = Math.floor(minutes / 60);
            const days = Math.floor(hours / 24);
            
            if (days > 0) return `${days}d ago`;
            if (hours > 0) return `${hours}h ago`;
            if (minutes > 0) return `${minutes}m ago`;
            return 'Just now';
        }

        /**
         * HTML 转义
         * @param {string} str - 原始字符串
         * @returns {string} 转义后的字符串
         */
        escapeHtml(str) {
            if (typeof str !== 'string') return '';
            const div = document.createElement('div');
            div.textContent = str;
            return div.innerHTML;
        }
    }

    // 导出到全局
    window.ActivityLog = ActivityLog;
    window.activityLog = new ActivityLog();
    
    console.log('[ActivityLog] ✅ 组件初始化完成');

})(window);
