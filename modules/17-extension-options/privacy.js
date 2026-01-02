/**
 * 隐私管理器
 * Privacy Manager
 * 
 * 管理隐私相关的设置和功能
 */

export class PrivacyManager {
    constructor(config) {
        this.config = config;
        this.appliedSettings = new Set();
    }

    /**
     * 应用隐私设置
     */
    async applySettings() {
        try {
            await this.applyOnlineStatusHiding();
            await this.applyTypingStatusHiding();
            await this.applyReadReceiptDisabling();
            await this.applyContactNotifications();
            await this.applyStatusDownload();
            await this.applyCallRejection();
            await this.applyNotificationSound();
            
            // 应用新增功能设置
            await this.applyDisplaySettings();
            await this.applyMessageSettings();
            await this.applyConversationSettings();
            await this.applyChatSettings();
        } catch (error) {
            console.error('Failed to apply privacy settings:', error);
        }
    }
    
    /**
     * 应用显示设置
     */
    async applyDisplaySettings() {
        const fullScreenMode = this.config.get('display.fullScreenMode');
        if (fullScreenMode) {
            this.enableFullScreenMode();
        } else {
            this.disableFullScreenMode();
        }
    }
    
    /**
     * 启用全屏模式 - 增强版
     */
    enableFullScreenMode() {
        const styleId = 'whatsup-fullscreen-mode';
        let style = document.getElementById(styleId);
        
        if (!style) {
            style = document.createElement('style');
            style.id = styleId;
        }
        
        style.textContent = `
            /* 主应用容器全屏 */
            #app,
            #app > div,
            .app-wrapper-web,
            ._aigs,
            [data-testid="web-app"] {
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                right: 0 !important;
                bottom: 0 !important;
                width: 100vw !important;
                height: 100vh !important;
                max-width: 100vw !important;
                max-height: 100vh !important;
                z-index: 9999 !important;
                margin: 0 !important;
                padding: 0 !important;
            }
            
            /* 隐藏 WhatsApp Web 的下载提示横幅 */
            [data-testid="intro-md-beta-banner"],
            [data-testid="download-app-banner"],
            .landing-header,
            ._ahlv,
            ._ahlw {
                display: none !important;
            }
            
            /* 移除页面边距 */
            body {
                margin: 0 !important;
                padding: 0 !important;
                overflow: hidden !important;
            }
            
            /* 聊天面板全宽 */
            #main,
            [data-testid="conversation-panel-wrapper"] {
                max-width: 100% !important;
                width: 100% !important;
            }
            
            /* 侧边栏和主面板容器 */
            .two,
            ._aigs {
                width: 100% !important;
                max-width: 100% !important;
            }
            
            /* 移除圆角 */
            #app,
            .app-wrapper-web,
            ._aigs,
            #main {
                border-radius: 0 !important;
            }
        `;
        
        if (!document.getElementById(styleId)) {
            document.head.appendChild(style);
        }
        
        // 尝试请求浏览器全屏
        this.requestBrowserFullscreen();
    }
    
    /**
     * 禁用全屏模式
     */
    disableFullScreenMode() {
        const style = document.getElementById('whatsup-fullscreen-mode');
        if (style) {
            style.remove();
        }
        
        // 退出浏览器全屏
        this.exitBrowserFullscreen();
    }
    
    /**
     * 请求浏览器全屏
     */
    requestBrowserFullscreen() {
        try {
            const elem = document.documentElement;
            if (elem.requestFullscreen) {
                elem.requestFullscreen().catch(e => {
                    console.log('全屏请求被拒绝（需要用户交互）:', e.message);
                });
            } else if (elem.webkitRequestFullscreen) {
                elem.webkitRequestFullscreen();
            } else if (elem.msRequestFullscreen) {
                elem.msRequestFullscreen();
            }
        } catch (e) {
            console.log('浏览器全屏 API 不可用');
        }
    }
    
    /**
     * 退出浏览器全屏
     */
    exitBrowserFullscreen() {
        try {
            if (document.fullscreenElement) {
                if (document.exitFullscreen) {
                    document.exitFullscreen();
                } else if (document.webkitExitFullscreen) {
                    document.webkitExitFullscreen();
                } else if (document.msExitFullscreen) {
                    document.msExitFullscreen();
                }
            }
        } catch (e) {
            console.log('退出全屏失败');
        }
    }
    
    /**
     * 应用消息设置 - 完善版
     */
    async applyMessageSettings() {
        // 恢复删除的消息
        const restoreDeleted = this.config.get('messages.restoreDeletedMessages');
        this.toggleRestoreDeletedMessages(restoreDeleted);
        
        // 无限删除
        const unlimitedDelete = this.config.get('deleteMessages.unlimitedDelete');
        this.toggleUnlimitedDelete(unlimitedDelete);
        
        // 消息添加姓名
        const addName = this.config.get('nameInMessages.addNameAtBeginning');
        this.toggleAddNameToMessage(addName);
        
        // 增加视频限制
        const increaseVideo = this.config.get('fileSize.increaseVideoLimit');
        this.toggleIncreaseVideoLimit(increaseVideo);
        
        // 增加分享限制
        const increaseSharing = this.config.get('messageSharing.increaseSharingLimit');
        this.toggleIncreaseSharingLimit(increaseSharing);
    }
    
    /**
     * 切换恢复删除的消息
     */
    toggleRestoreDeletedMessages(enabled) {
        if (enabled) {
            localStorage.setItem('restoreDeletedMessages', 'true');
        } else {
            localStorage.removeItem('restoreDeletedMessages');
        }
        window.dispatchEvent(new CustomEvent('WUPE_SETTING_CHANGE', {
            detail: { key: 'restoreDeletedMessages', value: enabled }
        }));
    }
    
    // 兼容旧方法
    enableRestoreDeletedMessages() {
        this.toggleRestoreDeletedMessages(true);
    }
    
    /**
     * 切换无限删除
     */
    toggleUnlimitedDelete(enabled) {
        if (enabled) {
            localStorage.setItem('unlimitedDelete', 'true');
        } else {
            localStorage.removeItem('unlimitedDelete');
        }
        window.dispatchEvent(new CustomEvent('WUPE_SETTING_CHANGE', {
            detail: { key: 'unlimitedDelete', value: enabled }
        }));
    }
    
    // 兼容旧方法
    enableUnlimitedDelete() {
        this.toggleUnlimitedDelete(true);
    }
    
    /**
     * 切换消息添加姓名
     */
    toggleAddNameToMessage(enabled) {
        if (enabled) {
            localStorage.setItem('showNameInMessage', 'true');
        } else {
            localStorage.removeItem('showNameInMessage');
        }
        window.dispatchEvent(new CustomEvent('WUPE_SETTING_CHANGE', {
            detail: { key: 'showNameInMessage', value: enabled }
        }));
    }
    
    // 兼容旧方法
    enableAddNameToMessage() {
        this.toggleAddNameToMessage(true);
    }
    
    /**
     * 切换增加视频限制
     */
    toggleIncreaseVideoLimit(enabled) {
        if (enabled) {
            localStorage.setItem('increaseFileLimit', 'true');
        } else {
            localStorage.removeItem('increaseFileLimit');
        }
        window.dispatchEvent(new CustomEvent('WUPE_SETTING_CHANGE', {
            detail: { key: 'increaseFileLimit', value: enabled }
        }));
    }
    
    // 兼容旧方法
    enableIncreaseVideoLimit() {
        this.toggleIncreaseVideoLimit(true);
    }
    
    /**
     * 切换增加分享限制
     */
    toggleIncreaseSharingLimit(enabled) {
        if (enabled) {
            localStorage.setItem('increaseSharingLimit', 'true');
        } else {
            localStorage.removeItem('increaseSharingLimit');
        }
        window.dispatchEvent(new CustomEvent('WUPE_SETTING_CHANGE', {
            detail: { key: 'increaseSharingLimit', value: enabled }
        }));
    }
    
    // 兼容旧方法
    enableIncreaseSharingLimit() {
        this.toggleIncreaseSharingLimit(true);
    }
    
    /**
     * 启用大图链接预览（旧方法，保留兼容性）
     * 通过设置 localStorage 键来启用 WhatsAppNew 的大图预览功能
     */
    enableLargePreview() {
        localStorage.setItem('linkpreviwhqenabled', 'true');
        localStorage.setItem('enableLargePreview', 'true');
        console.log('🖼️ 大图链接预览已启用 (linkpreviwhqenabled=true)');
    }
    
    /**
     * 应用对话设置 - 完善版
     */
    async applyConversationSettings() {
        // 未读置顶
        const keepUnread = this.config.get('conversations.keepUnreadOnTop');
        this.toggleKeepUnreadOnTop(keepUnread);
        
        // 无限固定
        const unlimitedPins = this.config.get('pinnedConversations.unlimitedPins');
        this.toggleUnlimitedPins(unlimitedPins);
    }
    
    /**
     * 切换未读置顶
     */
    toggleKeepUnreadOnTop(enabled) {
        if (enabled) {
            localStorage.setItem('keepUnreadOnTop', 'true');
            
            // 添加高亮样式
            const style = document.getElementById('whatsup-unread-highlight') || document.createElement('style');
            style.id = 'whatsup-unread-highlight';
            style.textContent = `
                [data-testid="cell-frame-container"]:has([data-testid="icon-unread-count"]) {
                    background-color: rgba(0, 168, 132, 0.05) !important;
                    border-left: 3px solid #00a884 !important;
                }
            `;
            if (!document.getElementById('whatsup-unread-highlight')) {
                document.head.appendChild(style);
            }
        } else {
            localStorage.removeItem('keepUnreadOnTop');
            const style = document.getElementById('whatsup-unread-highlight');
            if (style) style.remove();
        }
        
        window.dispatchEvent(new CustomEvent('WUPE_SETTING_CHANGE', {
            detail: { key: 'keepUnreadOnTop', value: enabled }
        }));
    }
    
    // 兼容旧方法
    enableKeepUnreadOnTop() {
        this.toggleKeepUnreadOnTop(true);
    }
    
    /**
     * 切换无限固定
     */
    toggleUnlimitedPins(enabled) {
        if (enabled) {
            localStorage.setItem('pinUnlimitedConversations', 'true');
        } else {
            localStorage.removeItem('pinUnlimitedConversations');
        }
        window.dispatchEvent(new CustomEvent('WUPE_SETTING_CHANGE', {
            detail: { key: 'pinUnlimitedConversations', value: enabled }
        }));
    }
    
    // 兼容旧方法
    enableUnlimitedPins() {
        this.toggleUnlimitedPins(true);
    }
    
    /**
     * 应用聊天设置 - 完善版
     */
    async applyChatSettings() {
        // 禁用聊天过滤器
        const disableFilters = this.config.get('chats.disableChatFilters');
        this.toggleChatFilters(!disableFilters);
        
        // 快捷消息保持打开
        const keepQuickOpen = this.config.get('quickMessages.keepAlwaysOpen');
        this.toggleKeepQuickMessagesOpen(keepQuickOpen);
        
        // 禁用自动推送
        const disablePush = this.config.get('shippingNotifications.disableAutoPush');
        this.toggleAutoPush(!disablePush);
        
        // 大图链接预览
        const largePreview = this.config.get('linkPreview.enableLargePreview');
        this.toggleLargePreview(largePreview);
        
        // 联系人上线通知
        const contactNotify = this.config.get('notifications.contactOnlineOffline');
        this.toggleContactOnlineNotify(contactNotify);
    }
    
    /**
     * 切换聊天过滤器
     */
    toggleChatFilters(enabled) {
        if (!enabled) {
            // 禁用过滤器（只隐藏过滤器标签栏，不影响主容器）
            // 注意：._aigs 和 ._aigr 是主容器类名，不能隐藏！
            const style = document.getElementById('whatsup-disable-filters') || document.createElement('style');
            style.id = 'whatsup-disable-filters';
            style.textContent = `
                [data-testid="chat-filter-bar"],
                [data-testid="chat-filters"],
                [data-testid="filters-container"],
                [role="tablist"][aria-label*="filter"],
                [role="tablist"][aria-label*="过滤"],
                [role="tablist"][aria-label*="filtro"],
                #filtrachatdiv {
                    display: none !important;
                }
            `;
            if (!document.getElementById('whatsup-disable-filters')) {
                document.head.appendChild(style);
            }
            localStorage.setItem('disableChatFilters', 'true');
        } else {
            // 启用过滤器
            const style = document.getElementById('whatsup-disable-filters');
            if (style) style.remove();
            localStorage.removeItem('disableChatFilters');
        }
    }
    
    // 兼容旧方法
    disableChatFilters() { this.toggleChatFilters(false); }
    enableChatFilters() { this.toggleChatFilters(true); }
    
    /**
     * 切换快捷消息保持打开
     * 注意：快捷消息面板 (#divmsgsalvas) 是在 alertify 对话框中动态创建的
     */
    toggleKeepQuickMessagesOpen(enabled) {
        if (enabled) {
            const style = document.getElementById('whatsup-quick-messages') || document.createElement('style');
            style.id = 'whatsup-quick-messages';
            style.textContent = `
                /* 强制显示快捷消息面板 */
                #divmsgsalvas {
                    display: block !important;
                    visibility: visible !important;
                    opacity: 1 !important;
                }
                /* 强制展开 Bootstrap collapse - 覆盖所有状态 */
                #collapseOne,
                #collapseOne.collapse,
                #collapseOne.collapse:not(.show),
                #collapseOne.collapsing,
                #divmsgsalvas #collapseOne,
                #divmsgsalvas .collapse,
                #accordion #collapseOne,
                .alertify #collapseOne {
                    display: block !important;
                    height: auto !important;
                    max-height: none !important;
                    visibility: visible !important;
                    opacity: 1 !important;
                    overflow: visible !important;
                    transition: none !important;
                }
                [data-testid="quick-replies-drawer"],
                [data-testid="canned-responses"],
                ._ajv3, .quick-replies-panel {
                    display: block !important;
                    visibility: visible !important;
                    opacity: 1 !important;
                }
            `;
            if (!document.getElementById('whatsup-quick-messages')) {
                document.head.appendChild(style);
            }
            localStorage.setItem('keepQuickMessagesOpen', 'true');
            
            // 显示并展开快捷消息面板
            this._showAndExpandQuickMessages();
            
            // 设置 MutationObserver 监听面板创建
            if (!this._quickMessageObserver) {
                const self = this;
                this._quickMessageObserver = new MutationObserver((mutations) => {
                    for (const mutation of mutations) {
                        if (mutation.addedNodes.length > 0) {
                            for (const node of mutation.addedNodes) {
                                if (node.nodeType === Node.ELEMENT_NODE) {
                                    if (node.id === 'collapseOne' || 
                                        node.id === 'divmsgsalvas' ||
                                        (node.querySelector && node.querySelector('#collapseOne'))) {
                                        setTimeout(() => self._showAndExpandQuickMessages(), 100);
                                    }
                                }
                            }
                        }
                        if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                            const target = mutation.target;
                            if (target.id === 'collapseOne' && !target.classList.contains('show')) {
                                self._showAndExpandQuickMessages();
                            }
                        }
                    }
                });
                
                this._quickMessageObserver.observe(document.body, {
                    childList: true,
                    subtree: true,
                    attributes: true,
                    attributeFilter: ['class']
                });
            }
            
            // 定期检查（备份）
            if (!this._quickMessageInterval) {
                const self = this;
                this._quickMessageInterval = setInterval(() => {
                    const collapseOne = document.getElementById('collapseOne');
                    if (collapseOne && !collapseOne.classList.contains('show')) {
                        self._showAndExpandQuickMessages();
                    }
                }, 300);
            }
            
            // 拦截点击事件
            if (!this._collapseClickHandler) {
                this._collapseClickHandler = (e) => {
                    const target = e.target.closest('[href="#collapseOne"], [data-target="#collapseOne"]');
                    if (target && localStorage.getItem('keepQuickMessagesOpen') === 'true') {
                        e.preventDefault();
                        e.stopPropagation();
                        e.stopImmediatePropagation();
                        return false;
                    }
                };
                document.addEventListener('click', this._collapseClickHandler, true);
            }
        } else {
            const style = document.getElementById('whatsup-quick-messages');
            if (style) style.remove();
            localStorage.removeItem('keepQuickMessagesOpen');
            
            // 清理
            if (this._quickMessageObserver) {
                this._quickMessageObserver.disconnect();
                this._quickMessageObserver = null;
            }
            if (this._quickMessageInterval) {
                clearInterval(this._quickMessageInterval);
                this._quickMessageInterval = null;
            }
            if (this._collapseClickHandler) {
                document.removeEventListener('click', this._collapseClickHandler, true);
                this._collapseClickHandler = null;
            }
        }
    }
    
    // 显示并展开快捷消息面板
    _showAndExpandQuickMessages() {
        const panel = document.getElementById('divmsgsalvas');
        if (panel) {
            panel.style.setProperty('display', 'block', 'important');
            panel.style.setProperty('visibility', 'visible', 'important');
        }
        
        const collapseOne = document.getElementById('collapseOne');
        if (collapseOne) {
            collapseOne.classList.add('show');
            collapseOne.classList.remove('collapsing');
            collapseOne.style.setProperty('display', 'block', 'important');
            collapseOne.style.setProperty('height', 'auto', 'important');
            collapseOne.style.setProperty('visibility', 'visible', 'important');
            collapseOne.style.setProperty('overflow', 'visible', 'important');
            
            const toggleLink = document.querySelector('[href="#collapseOne"], [data-target="#collapseOne"]');
            if (toggleLink) {
                toggleLink.setAttribute('aria-expanded', 'true');
                toggleLink.classList.remove('collapsed');
            }
        }
        
        if (typeof jQuery !== 'undefined' || typeof $ !== 'undefined') {
            try {
                const jq = jQuery || $;
                jq('#divmsgsalvas').show();
                jq('#collapseOne').addClass('show').css({
                    'display': 'block',
                    'height': 'auto',
                    'visibility': 'visible',
                    'overflow': 'visible'
                });
            } catch (e) {}
        }
    }
    
    // 兼容旧方法
    enableKeepQuickMessagesOpen() { this.toggleKeepQuickMessagesOpen(true); }
    
    /**
     * 切换自动推送
     */
    toggleAutoPush(enabled) {
        if (!enabled) {
            // 禁用推送
            const style = document.getElementById('whatsup-disable-push') || document.createElement('style');
            style.id = 'whatsup-disable-push';
            style.textContent = `
                [data-testid="notification-popup"],
                [data-testid="push-notification"],
                .notification-banner, .push-notification-prompt {
                    display: none !important;
                }
            `;
            if (!document.getElementById('whatsup-disable-push')) {
                document.head.appendChild(style);
            }
            localStorage.setItem('disableAutoPush', 'true');
        } else {
            const style = document.getElementById('whatsup-disable-push');
            if (style) style.remove();
            localStorage.removeItem('disableAutoPush');
        }
    }
    
    // 兼容旧方法
    disableAutoPush() { this.toggleAutoPush(false); }
    
    /**
     * 切换大图链接预览
     * 通过设置 localStorage 键来启用 WhatsAppNew 的大图预览功能
     * WhatsAppNew 的 dropzone.js 会检查 'linkpreviwhqenabled' 键
     */
    toggleLargePreview(enabled) {
        if (enabled) {
            // 设置 WhatsAppNew 使用的 localStorage 键来启用大图预览
            // 这会让 genMinimalLinkPreview 函数使用高质量预览
            localStorage.setItem('linkpreviwhqenabled', 'true');
            localStorage.setItem('enableLargePreview', 'true');
            console.log('🖼️ 大图链接预览已启用 (linkpreviwhqenabled=true)');
        } else {
            localStorage.removeItem('linkpreviwhqenabled');
            localStorage.removeItem('enableLargePreview');
            console.log('🖼️ 大图链接预览已禁用');
        }
    }
    
    // 兼容旧方法
    enableLargePreview() { this.toggleLargePreview(true); }
    
    /**
     * 切换联系人上线通知
     */
    toggleContactOnlineNotify(enabled) {
        if (enabled) {
            localStorage.setItem('contactOnlineNotify', 'true');
        } else {
            localStorage.removeItem('contactOnlineNotify');
        }
        window.dispatchEvent(new CustomEvent('WUPE_SETTING_CHANGE', {
            detail: { key: 'contactOnlineNotify', value: enabled }
        }));
    }

    /**
     * 应用隐藏在线状态设置
     */
    async applyOnlineStatusHiding() {
        const hideOnline = this.config.get('privacy.hideOnlineStatus');
        const settingKey = 'hideOnlineStatus';

        if (hideOnline && !this.appliedSettings.has(settingKey)) {
            // 隐藏在线状态的实现
            this.hideOnlineStatus();
            this.appliedSettings.add(settingKey);
        } else if (!hideOnline && this.appliedSettings.has(settingKey)) {
            // 恢复在线状态显示
            this.showOnlineStatus();
            this.appliedSettings.delete(settingKey);
        }
    }

    /**
     * 隐藏在线状态
     */
    hideOnlineStatus() {
        // 注入CSS隐藏在线状态指示器
        const style = document.createElement('style');
        style.id = 'whatsup-hide-online-status';
        style.textContent = `
            /* 隐藏在线状态指示器 */
            [data-testid="status-online"],
            [title*="online"],
            [title*="在线"],
            [title*="en línea"],
            [title*="en ligne"] {
                display: none !important;
            }
            
            /* 隐藏最后在线时间 */
            [data-testid="last-seen"],
            [title*="last seen"],
            [title*="上次在线"],
            [title*="última vez"],
            [title*="dernière fois"] {
                display: none !important;
            }
        `;
        document.head.appendChild(style);

        // 拦截在线状态相关的网络请求
        this.interceptOnlineStatusRequests();
    }

    /**
     * 显示在线状态
     */
    showOnlineStatus() {
        const style = document.getElementById('whatsup-hide-online-status');
        if (style) {
            style.remove();
        }
    }

    /**
     * 应用隐藏正在输入状态设置
     */
    async applyTypingStatusHiding() {
        const hideTyping = this.config.get('privacy.hideTypingStatus');
        const settingKey = 'hideTypingStatus';

        if (hideTyping && !this.appliedSettings.has(settingKey)) {
            this.hideTypingStatus();
            this.appliedSettings.add(settingKey);
        } else if (!hideTyping && this.appliedSettings.has(settingKey)) {
            this.showTypingStatus();
            this.appliedSettings.delete(settingKey);
        }
    }

    /**
     * 隐藏正在输入状态
     */
    hideTypingStatus() {
        // 拦截正在输入的指示器
        const style = document.createElement('style');
        style.id = 'whatsup-hide-typing-status';
        style.textContent = `
            /* 隐藏正在输入指示器 */
            [data-testid="typing-indicator"],
            [title*="typing"],
            [title*="正在输入"],
            [title*="escribiendo"],
            [title*="tape"] {
                display: none !important;
            }
        `;
        document.head.appendChild(style);

        // 阻止发送正在输入的状态
        this.blockTypingStatusSending();
    }

    /**
     * 显示正在输入状态
     */
    showTypingStatus() {
        const style = document.getElementById('whatsup-hide-typing-status');
        if (style) {
            style.remove();
        }
    }

    /**
     * 应用禁用已读回执设置
     */
    async applyReadReceiptDisabling() {
        const disableReadReceipts = this.config.get('privacy.disableReadReceipts');
        const settingKey = 'disableReadReceipts';

        if (disableReadReceipts && !this.appliedSettings.has(settingKey)) {
            this.disableReadReceipts();
            this.appliedSettings.add(settingKey);
        } else if (!disableReadReceipts && this.appliedSettings.has(settingKey)) {
            this.enableReadReceipts();
            this.appliedSettings.delete(settingKey);
        }
    }

    /**
     * 禁用已读回执
     */
    disableReadReceipts() {
        // 拦截已读回执的发送
        this.interceptReadReceiptRequests();
        
        // 隐藏已读回执指示器
        const style = document.createElement('style');
        style.id = 'whatsup-disable-read-receipts';
        style.textContent = `
            /* 隐藏蓝色勾选标记 */
            [data-testid="msg-dblcheck"][style*="color: rgb(83, 188, 254)"],
            [data-testid="msg-dblcheck"][style*="color: rgb(79, 188, 255)"] {
                color: #667781 !important;
            }
        `;
        document.head.appendChild(style);
    }

    /**
     * 启用已读回执
     */
    enableReadReceipts() {
        const style = document.getElementById('whatsup-disable-read-receipts');
        if (style) {
            style.remove();
        }
    }

    /**
     * 应用联系人通知设置
     */
    async applyContactNotifications() {
        const contactNotify = this.config.get('privacy.contactOnlineNotify');
        const specificNotify = this.config.get('privacy.specificContactNotify');

        if (contactNotify || specificNotify) {
            this.setupContactNotifications();
        } else {
            this.disableContactNotifications();
        }
    }

    /**
     * 设置联系人通知
     */
    setupContactNotifications() {
        // 监听联系人状态变化
        this.monitorContactStatus();
    }

    /**
     * 禁用联系人通知
     */
    disableContactNotifications() {
        // 停止监听联系人状态
        this.stopMonitoringContactStatus();
    }

    /**
     * 应用状态下载设置
     */
    async applyStatusDownload() {
        const statusDownload = this.config.get('privacy.statusDownload');
        const settingKey = 'statusDownload';

        if (statusDownload && !this.appliedSettings.has(settingKey)) {
            this.enableStatusDownload();
            this.appliedSettings.add(settingKey);
        } else if (!statusDownload && this.appliedSettings.has(settingKey)) {
            this.disableStatusDownload();
            this.appliedSettings.delete(settingKey);
        }
    }

    /**
     * 启用状态下载
     */
    enableStatusDownload() {
        // 为状态图片/视频添加点击下载功能
        this.addStatusDownloadHandlers();
    }

    /**
     * 禁用状态下载
     */
    disableStatusDownload() {
        // 移除状态下载处理器
        this.removeStatusDownloadHandlers();
    }

    /**
     * 应用自动拒绝来电设置
     */
    async applyCallRejection() {
        const autoReject = this.config.get('privacy.autoRejectCalls');
        const settingKey = 'autoRejectCalls';

        if (autoReject && !this.appliedSettings.has(settingKey)) {
            this.enableAutoCallRejection();
            this.appliedSettings.add(settingKey);
        } else if (!autoReject && this.appliedSettings.has(settingKey)) {
            this.disableAutoCallRejection();
            this.appliedSettings.delete(settingKey);
        }
    }

    /**
     * 启用自动拒绝来电
     */
    enableAutoCallRejection() {
        // 监听来电并自动拒绝
        this.monitorIncomingCalls();
    }

    /**
     * 禁用自动拒绝来电
     */
    disableAutoCallRejection() {
        // 停止监听来电
        this.stopMonitoringCalls();
    }

    /**
     * 应用通知声音设置
     */
    async applyNotificationSound() {
        const notificationSound = this.config.get('privacy.notificationSound');
        
        if (notificationSound) {
            this.enableNotificationSound();
        } else {
            this.disableNotificationSound();
        }
    }

    /**
     * 启用通知声音
     */
    enableNotificationSound() {
        // 恢复默认通知声音
        document.body.classList.remove('whatsup-mute-notifications');
    }

    /**
     * 禁用通知声音
     */
    disableNotificationSound() {
        // 静音所有通知
        document.body.classList.add('whatsup-mute-notifications');
        
        const style = document.createElement('style');
        style.id = 'whatsup-mute-notifications-style';
        style.textContent = `
            .whatsup-mute-notifications audio,
            .whatsup-mute-notifications video {
                volume: 0 !important;
            }
        `;
        document.head.appendChild(style);
    }

    /**
     * 拦截在线状态请求
     */
    interceptOnlineStatusRequests() {
        // 这里需要根据WhatsApp Web的具体实现来拦截请求
        // 可能需要修改WebSocket消息或HTTP请求
    }

    /**
     * 阻止发送正在输入状态
     */
    blockTypingStatusSending() {
        // 拦截键盘事件，阻止发送正在输入的状态
        const originalAddEventListener = EventTarget.prototype.addEventListener;
        EventTarget.prototype.addEventListener = function(type, listener, options) {
            if (type === 'keydown' || type === 'keyup' || type === 'input') {
                // 包装监听器，阻止正在输入状态的发送
                const wrappedListener = function(event) {
                    // 调用原始监听器，但阻止某些操作
                    const result = listener.call(this, event);
                    // 这里可以添加阻止发送typing状态的逻辑
                    return result;
                };
                return originalAddEventListener.call(this, type, wrappedListener, options);
            }
            return originalAddEventListener.call(this, type, listener, options);
        };
    }

    /**
     * 拦截已读回执请求
     */
    interceptReadReceiptRequests() {
        // 拦截网络请求，阻止发送已读回执
        const originalFetch = window.fetch;
        window.fetch = function(...args) {
            const url = args[0];
            
            // 检查是否是已读回执相关的请求
            if (typeof url === 'string' && url.includes('read')) {
                // 阻止或修改请求
                // Blocked read receipt request
                return Promise.resolve(new Response('{}', { status: 200 }));
            }
            
            return originalFetch.apply(this, args);
        };
    }

    /**
     * 监听联系人状态
     */
    monitorContactStatus() {
        // 实现联系人状态监听逻辑
        // 这需要根据WhatsApp Web的具体DOM结构来实现
    }

    /**
     * 停止监听联系人状态
     */
    stopMonitoringContactStatus() {
        // 停止联系人状态监听
    }

    /**
     * 添加状态下载处理器
     */
    addStatusDownloadHandlers() {
        // 为状态查看器添加下载按钮
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        this.addDownloadButtonToStatus(node);
                    }
                });
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        this.statusObserver = observer;
    }

    /**
     * 为状态添加下载按钮
     */
    addDownloadButtonToStatus(element) {
        // 查找状态图片或视频元素
        const mediaElements = element.querySelectorAll('img[src*="blob:"], video[src*="blob:"]');
        
        mediaElements.forEach((mediaElement) => {
            if (!mediaElement.dataset.downloadAdded) {
                const downloadButton = document.createElement('button');
                downloadButton.innerHTML = '⬇️';
                downloadButton.style.cssText = `
                    position: absolute;
                    top: 10px;
                    right: 10px;
                    background: rgba(0,0,0,0.7);
                    color: white;
                    border: none;
                    border-radius: 50%;
                    width: 40px;
                    height: 40px;
                    cursor: pointer;
                    z-index: 1000;
                `;
                
                downloadButton.onclick = () => {
                    this.downloadMedia(mediaElement.src, 'status');
                };
                
                mediaElement.parentElement.style.position = 'relative';
                mediaElement.parentElement.appendChild(downloadButton);
                mediaElement.dataset.downloadAdded = 'true';
            }
        });
    }

    /**
     * 下载媒体文件
     */
    downloadMedia(url, filename) {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename + '_' + Date.now();
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    /**
     * 移除状态下载处理器
     */
    removeStatusDownloadHandlers() {
        if (this.statusObserver) {
            this.statusObserver.disconnect();
            this.statusObserver = null;
        }

        // 移除已添加的下载按钮
        const downloadButtons = document.querySelectorAll('[data-download-added]');
        downloadButtons.forEach(button => {
            const downloadBtn = button.parentElement.querySelector('button');
            if (downloadBtn) {
                downloadBtn.remove();
            }
            delete button.dataset.downloadAdded;
        });
    }

    /**
     * 监听来电 - 使用 Store API 方式（复刻 WhatsAppNew 的实现）
     * 参考: WhatsAppNew/js/public/dropzone.js 中的 WUPE.opcoes.rejeitaCall
     */
    monitorIncomingCalls() {
        console.log('📞 [AutoRejectCalls] 启用自动拒绝来电...');
        
        // 保存设置到 localStorage
        localStorage.setItem('rejeitarchamadas', 'true');
        localStorage.setItem('autoRejectCalls', 'true');
        
        // 方法1: 通过 WUPE.opcoes.rejeitaCall 调用（如果可用）
        if (window.WUPE && window.WUPE.opcoes && typeof window.WUPE.opcoes.rejeitaCall === 'function') {
            window.WUPE.opcoes.rejeitaCall(true);
            console.log('📞 [AutoRejectCalls] ✅ 通过 WUPE.opcoes.rejeitaCall 启用');
            return;
        }
        
        // 方法2: 直接拦截 Store.Call（复刻 WhatsAppNew 的实现）
        if (window.Store && window.Store.Call) {
            // 保存原始方法
            if (!window.Store.Call._originalHandleCall) {
                window.Store.Call._originalHandleCall = window.Store.Call.handleCall;
            }
            
            // 替换为自动拒接
            window.Store.Call.handleCall = function(call) {
                console.log('📞 [AutoRejectCalls] 自动拒接来电');
                if (call && typeof call.reject === 'function') {
                    call.reject();
                    // 记录统计
                    if (window.WUPE && window.WUPE.db && window.WUPE.db.track) {
                        window.WUPE.db.track('call_rejected');
                    }
                }
                return Promise.resolve();
            };
            console.log('📞 [AutoRejectCalls] ✅ 通过 Store.Call.handleCall 启用');
            return;
        }
        
        // 方法3: 通过 WAWebCallCollection 拦截（备用方案）
        this.setupCallCollectionInterceptor();
        
        // 方法4: DOM 监听作为最后的备用方案
        this.setupDOMCallObserver();
        
        // 发送设置变更事件到注入脚本
        window.dispatchEvent(new CustomEvent('WUPE_SETTING_CHANGE', {
            detail: { key: 'autoRejectCalls', value: true }
        }));
    }
    
    /**
     * 设置 CallCollection 拦截器
     */
    setupCallCollectionInterceptor() {
        const setupInterceptor = () => {
            try {
                // 尝试通过 require 获取 CallCollection
                if (typeof require === 'function') {
                    const CallCollection = require('WAWebCallCollection');
                    if (CallCollection && CallCollection.CallCollection) {
                        const collection = CallCollection.CallCollection;
                        
                        // 监听新来电
                        if (collection.on) {
                            collection.on('add', (call) => {
                                if (call && !call.outgoing && localStorage.getItem('rejeitarchamadas') === 'true') {
                                    console.log('📞 [AutoRejectCalls] 检测到来电，自动拒绝');
                                    setTimeout(() => {
                                        if (call.reject) call.reject();
                                        else if (call.end) call.end();
                                    }, 100);
                                }
                            });
                            console.log('📞 [AutoRejectCalls] ✅ 通过 CallCollection.on 启用');
                            return true;
                        }
                    }
                }
            } catch (e) {
                console.log('📞 [AutoRejectCalls] CallCollection 拦截失败:', e.message);
            }
            return false;
        };
        
        // 立即尝试，如果失败则延迟重试
        if (!setupInterceptor()) {
            setTimeout(setupInterceptor, 2000);
        }
    }
    
    /**
     * 设置 DOM 来电监听器（备用方案）
     */
    setupDOMCallObserver() {
        // 如果已经设置过，不重复设置
        if (this.callObserver) return;
        
        const observer = new MutationObserver((mutations) => {
            if (localStorage.getItem('rejeitarchamadas') !== 'true') return;
            
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        this.checkForIncomingCall(node);
                    }
                });
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        this.callObserver = observer;
        console.log('📞 [AutoRejectCalls] ✅ DOM 监听器已设置（备用方案）');
    }

    /**
     * 检查来电并自动拒绝（DOM 方式备用）
     */
    checkForIncomingCall(element) {
        // 查找来电界面的拒绝按钮
        const rejectButton = element.querySelector(
            '[data-testid="reject-call"], ' +
            '[data-testid="decline-call"], ' +
            '[aria-label*="reject"], ' +
            '[aria-label*="Reject"], ' +
            '[aria-label*="decline"], ' +
            '[aria-label*="Decline"], ' +
            '[aria-label*="拒绝"], ' +
            '[aria-label*="Recusar"], ' +
            '[aria-label*="Rechazar"]'
        );
        
        if (rejectButton) {
            console.log('📞 [AutoRejectCalls] 检测到来电界面，点击拒绝按钮');
            setTimeout(() => {
                rejectButton.click();
                // 记录统计
                if (window.WUPE && window.WUPE.db && window.WUPE.db.track) {
                    window.WUPE.db.track('call_rejected');
                }
            }, 300);
        }
    }

    /**
     * 停止监听来电
     */
    stopMonitoringCalls() {
        console.log('📞 [AutoRejectCalls] 禁用自动拒绝来电...');
        
        // 清除设置
        localStorage.setItem('rejeitarchamadas', 'false');
        localStorage.setItem('autoRejectCalls', 'false');
        
        // 方法1: 通过 WUPE.opcoes.rejeitaCall 调用
        if (window.WUPE && window.WUPE.opcoes && typeof window.WUPE.opcoes.rejeitaCall === 'function') {
            window.WUPE.opcoes.rejeitaCall(false);
            console.log('📞 [AutoRejectCalls] ✅ 通过 WUPE.opcoes.rejeitaCall 禁用');
        }
        
        // 方法2: 恢复 Store.Call.handleCall
        if (window.Store && window.Store.Call && window.Store.Call._originalHandleCall) {
            window.Store.Call.handleCall = window.Store.Call._originalHandleCall;
            console.log('📞 [AutoRejectCalls] ✅ Store.Call.handleCall 已恢复');
        }
        
        // 方法3: 断开 DOM 监听器
        if (this.callObserver) {
            this.callObserver.disconnect();
            this.callObserver = null;
            console.log('📞 [AutoRejectCalls] ✅ DOM 监听器已断开');
        }
        
        // 发送设置变更事件
        window.dispatchEvent(new CustomEvent('WUPE_SETTING_CHANGE', {
            detail: { key: 'autoRejectCalls', value: false }
        }));
    }

    /**
     * 获取隐私设置摘要
     */
    getPrivacySummary() {
        return {
            hideOnlineStatus: this.config.get('privacy.hideOnlineStatus'),
            hideTypingStatus: this.config.get('privacy.hideTypingStatus'),
            disableReadReceipts: this.config.get('privacy.disableReadReceipts'),
            contactOnlineNotify: this.config.get('privacy.contactOnlineNotify'),
            autoRejectCalls: this.config.get('privacy.autoRejectCalls'),
            appliedSettings: Array.from(this.appliedSettings)
        };
    }

    /**
     * 重置所有隐私设置
     */
    async resetPrivacySettings() {
        // 移除所有应用的设置
        this.showOnlineStatus();
        this.showTypingStatus();
        this.enableReadReceipts();
        this.disableContactNotifications();
        this.disableStatusDownload();
        this.disableAutoCallRejection();
        this.enableNotificationSound();
        
        this.appliedSettings.clear();
    }
}
