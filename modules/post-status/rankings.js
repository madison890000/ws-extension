/**
 * Rankings - 排行榜组件（优化版）
 * 
 * 功能:
 * - 显示浏览者排行榜（从持久化存储）
 * - 显示互动者排行榜（回复排行）
 * - 支持时间范围切换（7天、30天、全部）
 * - 显示排名、头像、名称、浏览/回复次数
 * - 双栏并排布局
 * 
 * 复刻自 WhatsAppNew 的排行榜系统
 * 
 * **Feature: status-feature-optimization**
 */

(function(window) {
    'use strict';

    class Rankings {
        constructor(options = {}) {
            this.container = options.container || null;
            this.statusAnalytics = options.statusAnalytics || window.statusAnalytics;
            this.defaultAvatar = options.defaultAvatar || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDQwIDQwIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIyMCIgZmlsbD0iI2RkZCIvPjxjaXJjbGUgY3g9IjIwIiBjeT0iMTUiIHI9IjgiIGZpbGw9IiM5OTkiLz48cGF0aCBkPSJNNiAzNWMwLTggNi0xNCAxNC0xNHMxNCA2IDE0IDE0IiBmaWxsPSIjOTk5Ii8+PC9zdmc+';
            this.currentPeriod = 'week'; // 默认7天
            this.currentType = 'views';
            this.contactCache = new Map(); // 联系人信息缓存
        }

        /**
         * 获取联系人显示名称（优化版）
         * @param {Object} viewer - 浏览者对象
         * @returns {string} 显示名称
         */
        getDisplayName(viewer) {
            // 1. 优先使用已有的名称
            if (viewer.name && viewer.name !== 'Unknown') return viewer.name;
            if (viewer.pushname) return viewer.pushname;
            if (viewer.displayName) return viewer.displayName;
            
            // 2. 从缓存获取
            const contactId = viewer.id || viewer.contactId || viewer.userId;
            if (this.contactCache.has(contactId)) {
                return this.contactCache.get(contactId);
            }
            
            // 3. 尝试从 WPP 获取
            try {
                if (window.WPP?.contact?.getContact) {
                    const contact = window.WPP.contact.getContact(contactId);
                    if (contact) {
                        const name = contact.name || contact.pushname || contact.shortName;
                        if (name) {
                            this.contactCache.set(contactId, name);
                            return name;
                        }
                    }
                }
            } catch (e) {}
            
            // 4. 尝试从 Store 获取
            try {
                if (window.Store?.Contact?.get) {
                    const contact = window.Store.Contact.get(contactId);
                    if (contact) {
                        const name = contact.name || contact.pushname || contact.notifyName;
                        if (name) {
                            this.contactCache.set(contactId, name);
                            return name;
                        }
                    }
                }
            } catch (e) {}
            
            // 5. 格式化电话号码作为后备
            return this.formatPhoneNumber(contactId);
        }

        /**
         * 生成双栏排行榜 HTML（优化版布局）
         * @param {Array} viewsRankings - 浏览排行榜数据
         * @param {Array} interactionsRankings - 互动排行榜数据
         * @returns {string} HTML 字符串
         */
        generateDualRankingsHTML(viewsRankings, interactionsRankings) {
            const last7Days = typeof getPostStatusText === 'function' ? getPostStatusText('last7Days') : '7天';
            const last30Days = typeof getPostStatusText === 'function' ? getPostStatusText('last30Days') : '30天';
            const allTime = typeof getPostStatusText === 'function' ? getPostStatusText('allTime') : '全部';
            const topContacts = typeof getPostStatusText === 'function' ? getPostStatusText('topContacts') : '前10个联系人';
            
            return `
                <div class="rankings-dual-container">
                    <div class="rankings-panel rankings-views-panel">
                        <div class="rankings-panel-header">
                            <span class="rankings-panel-title">👁️ 查看谁最多浏览了你的状态</span>
                            <span class="rankings-panel-subtitle">${topContacts}</span>
                        </div>
                        <div class="rankings-period-tabs" data-type="views">
                            <button class="rankings-period-tab ${this.currentPeriod === 'week' ? 'active' : ''}" data-period="week">${last7Days}</button>
                            <button class="rankings-period-tab ${this.currentPeriod === 'month' ? 'active' : ''}" data-period="month">${last30Days}</button>
                            <button class="rankings-period-tab ${this.currentPeriod === 'all' ? 'active' : ''}" data-period="all">${allTime}</button>
                        </div>
                        <div class="rankings-list-wrapper" data-type="views">
                            ${this.generateRankingItems(viewsRankings, 'views')}
                        </div>
                    </div>
                    <div class="rankings-panel rankings-interactions-panel">
                        <div class="rankings-panel-header">
                            <span class="rankings-panel-title">💬 查看谁最多回复了你的状态</span>
                            <span class="rankings-panel-subtitle">${topContacts}</span>
                        </div>
                        <div class="rankings-period-tabs" data-type="interactions">
                            <button class="rankings-period-tab ${this.currentPeriod === 'week' ? 'active' : ''}" data-period="week">${last7Days}</button>
                            <button class="rankings-period-tab ${this.currentPeriod === 'month' ? 'active' : ''}" data-period="month">${last30Days}</button>
                            <button class="rankings-period-tab ${this.currentPeriod === 'all' ? 'active' : ''}" data-period="all">${allTime}</button>
                        </div>
                        <div class="rankings-list-wrapper" data-type="interactions">
                            ${this.generateRankingItems(interactionsRankings, 'interactions')}
                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * 生成排行榜项目列表
         * @param {Array} rankings - 排行榜数据
         * @param {string} type - 类型
         * @returns {string} HTML 字符串
         */
        generateRankingItems(rankings, type = 'views') {
            if (!Array.isArray(rankings) || rankings.length === 0) {
                return this.generateEmptyStateCompact(type);
            }

            // 只显示前10名
            const topRankings = rankings.slice(0, 10);
            
            return `
                <div class="rankings-items-list">
                    ${topRankings.map((viewer, index) => 
                        this.generateRankingItemCompact(viewer, index + 1, type)
                    ).join('')}
                </div>
            `;
        }

        /**
         * 生成紧凑型排行项 HTML
         * @param {Object} viewer - 浏览者/互动者对象
         * @param {number} position - 排名位置
         * @param {string} type - 排行榜类型
         * @returns {string} HTML 字符串
         */
        generateRankingItemCompact(viewer, position, type = 'views') {
            const displayName = this.getDisplayName(viewer);
            const profilePic = viewer.profilePic || this.defaultAvatar;
            const medal = this.getMedal(position);
            
            const count = type === 'views' ? viewer.viewCount : (viewer.replyCount || viewer.viewCount || 0);
            const countText = type === 'views' ? '次查看' : '次回复';

            return `
                <div class="ranking-item-compact ${position <= 3 ? 'top-' + position : ''}" data-viewer-id="${this.escapeHtml(viewer.id || '')}">
                    <span class="ranking-pos">${medal || position + '.'}</span>
                    <img class="ranking-avatar-sm" 
                         src="${this.escapeHtml(profilePic)}" 
                         onerror="this.src='${this.defaultAvatar}'"
                         alt="">
                    <div class="ranking-details">
                        <span class="ranking-name-text">${this.escapeHtml(displayName)}</span>
                        <span class="ranking-count-text">${count} ${countText}</span>
                    </div>
                    <span class="ranking-count-badge">${count}</span>
                </div>
            `;
        }

        /**
         * 生成紧凑型空状态
         * @param {string} type - 类型
         * @returns {string} HTML 字符串
         */
        generateEmptyStateCompact(type = 'views') {
            const emptyText = type === 'views' ? '暂无浏览记录' : '暂无回复记录';
            const hintText = type === 'views' 
                ? '此功能需要更多数据支持' 
                : '此功能需要更多数据支持';
            
            return `
                <div class="rankings-empty-compact">
                    <div class="empty-icon-sm">ℹ️</div>
                    <div class="empty-text-sm">${emptyText}</div>
                    <div class="empty-hint-sm">${hintText}</div>
                    <div class="empty-links">
                        <a href="javascript:void(0)" class="empty-link">—</a>
                        <a href="javascript:void(0)" class="empty-link">—</a>
                    </div>
                </div>
            `;
        }

        /**
         * 生成排行榜 HTML
         * @param {Array} rankings - 排行榜数据
         * @param {string} type - 排行榜类型 ('views' 或 'interactions')
         * @returns {string} HTML 字符串
         */
        generateRankingsList(rankings, type = 'views') {
            if (!Array.isArray(rankings) || rankings.length === 0) {
                return this.generateEmptyState(type);
            }

            const items = rankings.slice(0, 10).map((viewer, index) => 
                this.generateRankingItem(viewer, index + 1, type)
            ).join('');
            
            const rankingsTitle = type === 'views' 
                ? (typeof getPostStatusText === 'function' ? getPostStatusText('viewerRankings') : '浏览排行榜')
                : (typeof getPostStatusText === 'function' ? getPostStatusText('interactionRankings') : '互动排行榜');
            const last7Days = typeof getPostStatusText === 'function' ? getPostStatusText('last7Days') : '7天';
            const last30Days = typeof getPostStatusText === 'function' ? getPostStatusText('last30Days') : '30天';
            const allTime = typeof getPostStatusText === 'function' ? getPostStatusText('allTime') : '全部';
            
            const icon = type === 'views' ? '👁️' : '💬';
            
            return `
                <div class="rankings-container" data-type="${type}">
                    <div class="rankings-header">
                        <span class="rankings-title">${icon} ${rankingsTitle}</span>
                        <div class="period-selector">
                            <button class="period-btn ${this.currentPeriod === 'week' ? 'active' : ''}" data-period="week" data-type="${type}">${last7Days}</button>
                            <button class="period-btn ${this.currentPeriod === 'month' ? 'active' : ''}" data-period="month" data-type="${type}">${last30Days}</button>
                            <button class="period-btn ${this.currentPeriod === 'all' ? 'active' : ''}" data-period="all" data-type="${type}">${allTime}</button>
                        </div>
                    </div>
                    <div class="rankings-list">
                        ${items}
                    </div>
                </div>
            `;
        }

        /**
         * 生成单个排行项 HTML
         * @param {Object} viewer - 浏览者/互动者对象
         * @param {number} position - 排名位置
         * @param {string} type - 排行榜类型
         * @returns {string} HTML 字符串
         */
        generateRankingItem(viewer, position, type = 'views') {
            const displayName = this.getDisplayName(viewer);
            const profilePic = viewer.profilePic || this.defaultAvatar;
            const positionClass = position <= 3 ? `top-${position}` : '';
            const medal = this.getMedal(position);
            
            const count = type === 'views' ? viewer.viewCount : (viewer.replyCount || viewer.viewCount);
            const countText = type === 'views'
                ? (typeof getPostStatusText === 'function' ? getPostStatusText('viewsCount') : '次查看')
                : (typeof getPostStatusText === 'function' ? getPostStatusText('repliesCount') : '次回复');

            return `
                <div class="ranking-item ${positionClass}" data-viewer-id="${this.escapeHtml(viewer.id || '')}">
                    <span class="ranking-position">${medal || position}</span>
                    <img class="ranking-avatar" 
                         src="${this.escapeHtml(profilePic)}" 
                         onerror="this.src='${this.defaultAvatar}'"
                         alt="${this.escapeHtml(displayName)}">
                    <div class="ranking-info">
                        <span class="ranking-name">${this.escapeHtml(displayName)}</span>
                        <span class="ranking-count">${count} ${countText}</span>
                    </div>
                </div>
            `;
        }

        /**
         * 获取奖牌图标
         * @param {number} position - 排名位置
         * @returns {string} 奖牌图标
         */
        getMedal(position) {
            switch (position) {
                case 1: return '🥇';
                case 2: return '🥈';
                case 3: return '🥉';
                default: return '';
            }
        }

        /**
         * 生成空状态 HTML
         * @param {string} type - 排行榜类型
         * @returns {string} HTML 字符串
         */
        generateEmptyState(type = 'views') {
            const rankingsTitle = type === 'views'
                ? (typeof getPostStatusText === 'function' ? getPostStatusText('viewerRankings') : '浏览排行榜')
                : (typeof getPostStatusText === 'function' ? getPostStatusText('interactionRankings') : '互动排行榜');
            const last7Days = typeof getPostStatusText === 'function' ? getPostStatusText('last7Days') : '7天';
            const last30Days = typeof getPostStatusText === 'function' ? getPostStatusText('last30Days') : '30天';
            const allTime = typeof getPostStatusText === 'function' ? getPostStatusText('allTime') : '全部';
            const noRankingsData = type === 'views'
                ? (typeof getPostStatusText === 'function' ? getPostStatusText('noRankingsData') : '暂无排行数据')
                : (typeof getPostStatusText === 'function' ? getPostStatusText('noInteractionData') : '暂无互动数据');
            const noRankingsHint = type === 'views'
                ? (typeof getPostStatusText === 'function' ? getPostStatusText('noRankingsHint') : '发布更多状态来查看排行榜')
                : (typeof getPostStatusText === 'function' ? getPostStatusText('noInteractionHint') : '获得更多回复来查看排行榜');
            
            const icon = type === 'views' ? '👁️' : '💬';
            
            return `
                <div class="rankings-container" data-type="${type}">
                    <div class="rankings-header">
                        <span class="rankings-title">${icon} ${rankingsTitle}</span>
                        <div class="period-selector">
                            <button class="period-btn ${this.currentPeriod === 'week' ? 'active' : ''}" data-period="week" data-type="${type}">${last7Days}</button>
                            <button class="period-btn ${this.currentPeriod === 'month' ? 'active' : ''}" data-period="month" data-type="${type}">${last30Days}</button>
                            <button class="period-btn ${this.currentPeriod === 'all' ? 'active' : ''}" data-period="all" data-type="${type}">${allTime}</button>
                        </div>
                    </div>
                    <div class="rankings-empty">
                        <div class="empty-icon">📊</div>
                        <div class="empty-text">${noRankingsData}</div>
                        <div class="empty-hint">${noRankingsHint}</div>
                    </div>
                </div>
            `;
        }

        /**
         * 渲染排行榜
         * @param {HTMLElement} container - 容器元素
         * @param {Array} rankings - 排行榜数据
         * @param {string} type - 排行榜类型
         */
        render(container, rankings, type = 'views') {
            const targetContainer = container || this.container;
            if (!targetContainer) {
                console.error('[Rankings] 未指定容器元素');
                return;
            }

            targetContainer.innerHTML = this.generateRankingsList(rankings, type);
            this.bindEvents(targetContainer);
        }

        /**
         * 渲染双栏排行榜
         * @param {HTMLElement} container - 容器元素
         * @param {Array} viewsRankings - 浏览排行榜
         * @param {Array} interactionsRankings - 互动排行榜
         */
        renderDual(container, viewsRankings, interactionsRankings) {
            const targetContainer = container || this.container;
            if (!targetContainer) {
                console.error('[Rankings] 未指定容器元素');
                return;
            }

            targetContainer.innerHTML = this.generateDualRankingsHTML(viewsRankings, interactionsRankings);
            this.bindDualEvents(targetContainer);
        }

        /**
         * 异步加载并渲染双栏排行榜
         * @param {HTMLElement} container - 容器元素
         * @param {string} period - 时间范围
         */
        async loadAndRenderDual(container, period = 'week') {
            const targetContainer = container || this.container;
            if (!targetContainer) {
                console.error('[Rankings] 未指定容器元素');
                return;
            }

            this.currentPeriod = period;

            // 显示加载状态
            targetContainer.innerHTML = `
                <div class="rankings-dual-container">
                    <div class="rankings-panel">
                        <div class="rankings-loading-compact">
                            <div class="loading-spinner-sm"></div>
                            <span>加载中...</span>
                        </div>
                    </div>
                    <div class="rankings-panel">
                        <div class="rankings-loading-compact">
                            <div class="loading-spinner-sm"></div>
                            <span>加载中...</span>
                        </div>
                    </div>
                </div>
            `;

            try {
                const analytics = this.statusAnalytics || window.statusAnalytics;
                
                if (!analytics) {
                    throw new Error('StatusAnalytics 未初始化');
                }

                // 并行获取两个排行榜
                const [viewsRankings, interactionsRankings] = await Promise.all([
                    analytics.getViewerRankings(period),
                    analytics.getInteractionRankings(period)
                ]);

                this.renderDual(targetContainer, viewsRankings, interactionsRankings);
                
            } catch (error) {
                console.error('[Rankings] 加载失败:', error);
                targetContainer.innerHTML = `
                    <div class="rankings-dual-container">
                        <div class="rankings-panel">
                            <div class="rankings-error-compact">
                                <span>❌ 加载失败</span>
                                <button class="retry-btn-sm" onclick="window.rankings?.loadAndRenderDual(this.closest('.rankings-wrapper'), '${period}')">重试</button>
                            </div>
                        </div>
                        <div class="rankings-panel">
                            <div class="rankings-error-compact">
                                <span>❌ 加载失败</span>
                                <button class="retry-btn-sm" onclick="window.rankings?.loadAndRenderDual(this.closest('.rankings-wrapper'), '${period}')">重试</button>
                            </div>
                        </div>
                    </div>
                `;
            }
        }

        /**
         * 异步加载并渲染排行榜
         * @param {HTMLElement} container - 容器元素
         * @param {string} period - 时间范围
         * @param {string} type - 排行榜类型 ('views' 或 'interactions')
         */
        async loadAndRender(container, period = 'week', type = 'views') {
            const targetContainer = container || this.container;
            if (!targetContainer) {
                console.error('[Rankings] 未指定容器元素');
                return;
            }

            this.currentPeriod = period;
            this.currentType = type;

            // 显示加载状态
            const loadingText = typeof getPostStatusText === 'function' ? getPostStatusText('loadingRankings') : '加载排行榜...';
            targetContainer.innerHTML = `
                <div class="rankings-loading">
                    <div class="loading-spinner"></div>
                    <div class="loading-text">${loadingText}</div>
                </div>
            `;

            try {
                // 动态获取 statusAnalytics（解决初始化顺序问题）
                const analytics = this.statusAnalytics || window.statusAnalytics;
                
                if (!analytics) {
                    throw new Error('StatusAnalytics 未初始化');
                }
                
                // 确保 wppBridgeClient 已就绪
                if (!analytics.wppBridgeClient) {
                    analytics.wppBridgeClient = window.WPPBridgeClient;
                }
                
                let rankings;
                if (type === 'interactions') {
                    rankings = await analytics.getInteractionRankings(period);
                } else {
                    rankings = await analytics.getViewerRankings(period);
                }
                
                this.render(targetContainer, rankings, type);
            } catch (error) {
                console.error('[Rankings] 加载失败:', error);
                const loadFailedText = typeof getPostStatusText === 'function' ? getPostStatusText('loadFailed') : '加载失败';
                const retryText = typeof getPostStatusText === 'function' ? getPostStatusText('retry') : '重试';
                targetContainer.innerHTML = `
                    <div class="rankings-error">
                        <div class="error-icon">❌</div>
                        <div class="error-text">${loadFailedText}</div>
                        <button class="retry-btn" onclick="window.rankings?.loadAndRender(this.closest('.rankings-wrapper'), '${period}', '${type}')">${retryText}</button>
                    </div>
                `;
            }
        }

        /**
         * 绑定双栏排行榜事件
         * @param {HTMLElement} container - 容器元素
         */
        bindDualEvents(container) {
            // 绑定时间范围切换按钮
            const periodTabs = container.querySelectorAll('.rankings-period-tab');
            periodTabs.forEach(tab => {
                tab.addEventListener('click', async () => {
                    const period = tab.dataset.period;
                    const type = tab.closest('.rankings-period-tabs').dataset.type;
                    const listWrapper = container.querySelector(`.rankings-list-wrapper[data-type="${type}"]`);
                    
                    // 更新按钮状态
                    tab.closest('.rankings-period-tabs').querySelectorAll('.rankings-period-tab').forEach(t => {
                        t.classList.remove('active');
                    });
                    tab.classList.add('active');
                    
                    // 显示加载状态
                    listWrapper.innerHTML = `
                        <div class="rankings-loading-compact">
                            <div class="loading-spinner-sm"></div>
                            <span>加载中...</span>
                        </div>
                    `;
                    
                    try {
                        const analytics = this.statusAnalytics || window.statusAnalytics;
                        let rankings;
                        
                        if (type === 'interactions') {
                            rankings = await analytics.getInteractionRankings(period);
                        } else {
                            rankings = await analytics.getViewerRankings(period);
                        }
                        
                        listWrapper.innerHTML = this.generateRankingItems(rankings, type);
                        this.bindItemClickEvents(listWrapper);
                        
                    } catch (error) {
                        console.error('[Rankings] 切换时间范围失败:', error);
                        listWrapper.innerHTML = this.generateEmptyStateCompact(type);
                    }
                });
            });

            // 绑定排行项点击
            this.bindItemClickEvents(container);
        }

        /**
         * 绑定排行项点击事件
         * @param {HTMLElement} container - 容器元素
         */
        bindItemClickEvents(container) {
            const items = container.querySelectorAll('.ranking-item-compact, .ranking-item');
            items.forEach(item => {
                item.addEventListener('click', () => {
                    const viewerId = item.dataset.viewerId;
                    if (viewerId) {
                        this.handleViewerClick(viewerId);
                    }
                });
            });
        }

        /**
         * 绑定事件
         * @param {HTMLElement} container - 容器元素
         */
        bindEvents(container) {
            // 绑定时间范围切换按钮
            const periodBtns = container.querySelectorAll('.period-btn');
            periodBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const period = btn.dataset.period;
                    const type = btn.dataset.type || this.currentType || 'views';
                    this.loadAndRender(container.closest('.rankings-wrapper') || container, period, type);
                });
            });

            // 绑定排行项点击
            this.bindItemClickEvents(container);
        }

        /**
         * 处理浏览者点击
         * @param {string} viewerId - 浏览者ID
         */
        handleViewerClick(viewerId) {
            if (!viewerId) return;
            
            console.log('[Rankings] 点击浏览者:', viewerId);
            
            // 打开聊天
            try {
                if (window.WPP?.chat?.openChatAt) {
                    window.WPP.chat.openChatAt(viewerId);
                } else if (window.WPPBridgeClient) {
                    window.WPPBridgeClient._sendRequest('OPEN_CHAT', { chatId: viewerId });
                }
            } catch (error) {
                console.error('[Rankings] 打开聊天失败:', error);
            }
        }

        /**
         * 格式化电话号码
         * @param {string} id - 用户ID
         * @returns {string} 格式化后的电话号码
         */
        formatPhoneNumber(id) {
            if (!id) return '未知用户';
            const phone = id.replace(/@c\.us$/, '').replace(/@s\.whatsapp\.net$/, '');
            if (phone.length > 10) {
                return '+' + phone;
            }
            return phone || '未知用户';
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
    window.Rankings = Rankings;
    window.rankings = new Rankings();
    
    console.log('[Rankings] ✅ 组件初始化完成');

})(window);
