/**
 * ViewerList - 浏览者列表组件
 * 
 * 功能:
 * - 显示状态浏览者列表
 * - 显示头像、名称、浏览时间
 * - 点击浏览者打开聊天
 * 
 * **Feature: status-feature-optimization**
 */

(function(window) {
    'use strict';

    class ViewerList {
        constructor(options = {}) {
            this.container = options.container || null;
            this.statusAnalytics = options.statusAnalytics || window.statusAnalytics;
            this.defaultAvatar = options.defaultAvatar || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDQwIDQwIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIyMCIgZmlsbD0iI2RkZCIvPjxjaXJjbGUgY3g9IjIwIiBjeT0iMTUiIHI9IjgiIGZpbGw9IiM5OTkiLz48cGF0aCBkPSJNNiAzNWMwLTggNi0xNCAxNC0xNHMxNCA2IDE0IDE0IiBmaWxsPSIjOTk5Ii8+PC9zdmc+';
            this.onViewerClick = options.onViewerClick || null;
        }

        /**
         * 生成浏览者列表 HTML
         * @param {Array} viewers - 浏览者数组
         * @returns {string} HTML 字符串
         */
        generateViewersList(viewers) {
            if (!Array.isArray(viewers) || viewers.length === 0) {
                return this.generateEmptyState();
            }

            const items = viewers.map(viewer => this.generateViewerItem(viewer)).join('');
            const viewersText = typeof getPostStatusText === 'function' ? getPostStatusText('viewersCountSuffix') : 'viewers';
            
            return `
                <div class="viewer-list">
                    <div class="viewer-list-header">
                        <span class="viewer-count">${viewers.length} ${viewersText}</span>
                    </div>
                    <div class="viewer-list-items">
                        ${items}
                    </div>
                </div>
            `;
        }

        /**
         * 生成单个浏览者项 HTML
         * @param {Object} viewer - 浏览者对象
         * @returns {string} HTML 字符串
         */
        generateViewerItem(viewer) {
            const displayName = viewer.name || viewer.pushname || this.formatPhoneNumber(viewer.id);
            const profilePic = viewer.profilePic || this.defaultAvatar;
            const viewTime = this.formatRelativeTime(viewer.viewTime || viewer.t);
            const isContact = viewer.isContact ? 'is-contact' : '';

            const contactText = typeof getPostStatusText === 'function' ? getPostStatusText('contact') : 'Contact';
            
            return `
                <div class="viewer-item ${isContact}" data-viewer-id="${this.escapeHtml(viewer.id)}">
                    <img class="viewer-avatar" 
                         src="${this.escapeHtml(profilePic)}" 
                         onerror="this.src='${this.defaultAvatar}'"
                         alt="${this.escapeHtml(displayName)}">
                    <div class="viewer-info">
                        <span class="viewer-name">${this.escapeHtml(displayName)}</span>
                        <span class="viewer-time">${this.escapeHtml(viewTime)}</span>
                    </div>
                    ${viewer.isContact ? `<span class="contact-badge">${contactText}</span>` : ''}
                </div>
            `;
        }

        /**
         * 生成空状态 HTML
         * @returns {string} HTML 字符串
         */
        generateEmptyState() {
            const noViewersText = typeof getPostStatusText === 'function' ? getPostStatusText('noViewers') : 'No viewers yet';
            const noViewersHintText = typeof getPostStatusText === 'function' ? getPostStatusText('noViewersHint') : 'Post a status to see who views it';
            
            return `
                <div class="viewer-list-empty">
                    <div class="empty-icon">👀</div>
                    <div class="empty-text">${noViewersText}</div>
                    <div class="empty-hint">${noViewersHintText}</div>
                </div>
            `;
        }

        /**
         * 渲染浏览者列表
         * @param {HTMLElement} container - 容器元素
         * @param {Array} viewers - 浏览者数组
         */
        render(container, viewers) {
            const targetContainer = container || this.container;
            if (!targetContainer) {
                console.error('[ViewerList] 未指定容器元素');
                return;
            }

            targetContainer.innerHTML = this.generateViewersList(viewers);
            this.bindEvents(targetContainer);
        }

        /**
         * 异步加载并渲染浏览者列表
         * @param {HTMLElement} container - 容器元素
         * @param {Object} statusMessage - 状态消息对象（可选）
         */
        async loadAndRender(container, statusMessage = null) {
            const targetContainer = container || this.container;
            if (!targetContainer) {
                console.error('[ViewerList] 未指定容器元素');
                return;
            }

            // 显示加载状态
            const loadingText = typeof getPostStatusText === 'function' ? getPostStatusText('loadingViewers') : 'Loading...';
            targetContainer.innerHTML = `
                <div class="viewer-list-loading">
                    <div class="loading-spinner"></div>
                    <div class="loading-text">${loadingText}</div>
                </div>
            `;

            try {
                let viewers = [];

                // 方法 1: 如果提供了状态消息对象，直接使用 StatusMessagesManager
                if (statusMessage) {
                    console.log('[ViewerList] 使用 StatusMessagesManager 获取浏览者...');

                    if (!window.StatusMessagesManager) {
                        throw new Error('StatusMessagesManager 未加载');
                    }

                    viewers = await window.StatusMessagesManager.getStatusViewersDetails(statusMessage);
                }
                // 方法 2: 直接使用 WhatsApp 内部 API（MAIN world 中运行）
                else {
                    console.log('[ViewerList] 使用 WhatsApp 内部 API 获取浏览者...');
                    viewers = await this._getViewersFromWhatsAppAPI();
                }

                console.log(`[ViewerList] ✅ 获取到 ${viewers.length} 个浏览者`);
                this.render(targetContainer, viewers);

            } catch (error) {
                console.error('[ViewerList] 加载失败:', error);
                const loadFailedText = typeof getPostStatusText === 'function' ? getPostStatusText('loadFailed') : 'Load failed';
                const retryText = typeof getPostStatusText === 'function' ? getPostStatusText('retry') : 'Retry';
                targetContainer.innerHTML = `
                    <div class="viewer-list-error">
                        <div class="error-icon">❌</div>
                        <div class="error-text">${loadFailedText}: ${error.message}</div>
                        <button class="retry-btn" onclick="window.viewerList?.loadAndRender(this.closest('.viewer-list-container'))">${retryText}</button>
                    </div>
                `;
            }
        }

        /**
         * 直接从 WhatsApp 内部 API 获取浏览者
         * 在 MAIN world 中运行，可以直接访问 WhatsApp 内部模块
         */
        async _getViewersFromWhatsAppAPI() {
            const loadModule = (moduleName) => {
                try {
                    if (typeof window.require === 'function') {
                        return window.require(moduleName);
                    }
                } catch (e) {
                    console.warn(`[ViewerList] 加载模块 ${moduleName} 失败:`, e);
                }
                return null;
            };

            const ApiMsgInfoStore = loadModule('WAWebApiMessageInfoStore');
            const StatusCollectionModule = loadModule('WAWebStatusCollection');
            const ContactStore = loadModule('WAWebContactCollection');

            if (!ApiMsgInfoStore?.queryMsgInfo) {
                throw new Error('WAWebApiMessageInfoStore 不可用');
            }

            if (!StatusCollectionModule?.StatusCollection) {
                throw new Error('WAWebStatusCollection 不可用');
            }

            const StatusCollection = StatusCollectionModule.StatusCollection;
            const myStatus = StatusCollection.getMyStatus?.();

            if (!myStatus) {
                console.log('[ViewerList] ⚠️ 没有找到我的状态');
                return [];
            }

            const viewerMap = new Map();
            const msgs = myStatus.msgs?.getModelsArray?.() ||
                        myStatus.msgs?.models ||
                        (myStatus.msgs instanceof Map ? Array.from(myStatus.msgs.values()) : []);

            console.log(`[ViewerList] 找到 ${msgs.length} 条状态消息`);

            // 对每条状态调用 queryMsgInfo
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
                            
                            // 获取联系人信息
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
                    console.warn('[ViewerList] 获取消息已读回执失败:', e.message);
                }
            }

            // 转换为数组并按时间排序
            const viewers = Array.from(viewerMap.values());
            viewers.sort((a, b) => b.t - a.t);

            return viewers;
        }

        /**
         * 通过状态ID加载并渲染浏览者列表
         * @param {HTMLElement} container - 容器元素
         * @param {string} statusId - 状态ID
         */
        async loadAndRenderByStatusId(container, statusId) {
            const targetContainer = container || this.container;
            if (!targetContainer) {
                console.error('[ViewerList] 未指定容器元素');
                return;
            }

            try {
                console.log('[ViewerList] 通过状态ID获取浏览者:', statusId);

                // 确保 StatusViewersAPI 已初始化
                if (!window.StatusViewersAPI) {
                    throw new Error('StatusViewersAPI 未加载');
                }

                if (!window.StatusViewersAPI.initialized) {
                    await window.StatusViewersAPI.initialize();
                }

                // 显示加载状态
                const loadingText = typeof getPostStatusText === 'function' ? getPostStatusText('loadingViewers') : 'Loading...';
                targetContainer.innerHTML = `
                    <div class="viewer-list-loading">
                        <div class="loading-spinner"></div>
                        <div class="loading-text">${loadingText}</div>
                    </div>
                `;

                // 直接使用 StatusViewersAPI 获取浏览者
                const viewers = await window.StatusViewersAPI.getViewersDetails(statusId);

                console.log(`[ViewerList] ✅ 获取到 ${viewers.length} 个浏览者`);
                this.render(targetContainer, viewers);

            } catch (error) {
                console.error('[ViewerList] 加载失败:', error);
                const loadFailedText = typeof getPostStatusText === 'function' ? getPostStatusText('loadFailed') : 'Load failed';
                const retryText = typeof getPostStatusText === 'function' ? getPostStatusText('retry') : 'Retry';
                targetContainer.innerHTML = `
                    <div class="viewer-list-error">
                        <div class="error-icon">❌</div>
                        <div class="error-text">${loadFailedText}: ${error.message}</div>
                        <button class="retry-btn" onclick="window.viewerList?.loadAndRenderByStatusId(this.closest('.viewer-list-container'), '${statusId}')">${retryText}</button>
                    </div>
                `;
            }
        }

        /**
         * 绑定事件
         * @param {HTMLElement} container - 容器元素
         */
        bindEvents(container) {
            const items = container.querySelectorAll('.viewer-item');
            
            items.forEach(item => {
                item.addEventListener('click', () => {
                    const viewerId = item.dataset.viewerId;
                    this.handleViewerClick(viewerId);
                });
            });
        }

        /**
         * 处理浏览者点击
         * @param {string} viewerId - 浏览者ID
         */
        handleViewerClick(viewerId) {
            console.log('[ViewerList] 点击浏览者:', viewerId);
            
            if (this.onViewerClick) {
                this.onViewerClick(viewerId);
                return;
            }

            // 默认行为：打开聊天
            this.openChat(viewerId);
        }

        /**
         * 打开与浏览者的聊天
         * @param {string} viewerId - 浏览者ID
         */
        openChat(viewerId) {
            try {
                // 尝试使用 WPP API 打开聊天
                if (window.WPP?.chat?.openChatAt) {
                    window.WPP.chat.openChatAt(viewerId);
                } else if (window.WPPBridgeClient) {
                    // 通过桥接打开聊天
                    window.WPPBridgeClient._sendRequest('OPEN_CHAT', { chatId: viewerId });
                } else {
                    console.warn('[ViewerList] 无法打开聊天，WPP API 不可用');
                }
            } catch (error) {
                console.error('[ViewerList] 打开聊天失败:', error);
            }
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
            
            const justNowText = typeof getPostStatusText === 'function' ? getPostStatusText('justNow') : 'Just now';
            const minutesAgoText = typeof getPostStatusText === 'function' ? getPostStatusText('minutesAgo') : 'minutes ago';
            const hoursAgoText = typeof getPostStatusText === 'function' ? getPostStatusText('hoursAgo') : 'hours ago';
            const daysAgoText = typeof getPostStatusText === 'function' ? getPostStatusText('daysAgo') : 'days ago';
            
            if (days > 0) {
                return `${days} ${daysAgoText}`;
            } else if (hours > 0) {
                return `${hours} ${hoursAgoText}`;
            } else if (minutes > 0) {
                return `${minutes} ${minutesAgoText}`;
            } else {
                return justNowText;
            }
        }

        /**
         * 格式化电话号码
         * @param {string} id - 用户ID
         * @returns {string} 格式化后的电话号码
         */
        formatPhoneNumber(id) {
            const unknownText = typeof getPostStatusText === 'function' ? getPostStatusText('unknown') : 'Unknown';
            if (!id) return unknownText;
            
            // 从 ID 中提取电话号码
            const phone = id.replace(/@c\.us$/, '').replace(/@s\.whatsapp\.net$/, '');
            
            // 简单格式化
            if (phone.length > 10) {
                return '+' + phone;
            }
            return phone;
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
    window.ViewerList = ViewerList;
    
    // 创建默认实例
    window.viewerList = new ViewerList();
    
    console.log('[ViewerList] ✅ 组件初始化完成');

})(window);
