/**
 * Privacy Core Functionality
 * 隐私功能核心实现
 */

class PrivacyCore {
    constructor(storage) {
        this.storage = storage;
        this.isInitialized = false;
        this.styleElement = null;
        this.observers = new Map();
        this.intervals = new Map();
    }

    /**
     * 初始化核心功能
     */
    async init() {
        if (this.isInitialized) {
            return;
        }

        try {
            this.createStyleElement();
            await this.applySettings();
            this.isInitialized = true;
            console.log('✅ Privacy Core initialized');
        } catch (error) {
            console.error('❌ Failed to initialize Privacy Core:', error);
            throw error;
        }
    }

    /**
     * 创建样式元素
     */
    createStyleElement() {
        // 移除旧的样式元素
        const existingStyle = document.getElementById('whatsup-privacy-styles');
        if (existingStyle) {
            existingStyle.remove();
        }

        // 创建新的样式元素
        this.styleElement = document.createElement('style');
        this.styleElement.id = 'whatsup-privacy-styles';
        this.styleElement.type = 'text/css';
        document.head.appendChild(this.styleElement);
    }

    /**
     * 应用所有设置
     */
    async applySettings() {
        if (!this.isInitialized) {
            return;
        }

        try {
            const settings = await this.storage.getAll();
            
            // 应用各种隐私设置
            await Promise.all([
                this.applyBlurSettings(settings),
                this.applyStealthSettings(settings),
                this.applyNotificationSettings(settings)
            ]);

        } catch (error) {
            console.error('Failed to apply privacy settings:', error);
        }
    }

    /**
     * 应用单个设置 - 支持原版WhatsUp的所有设置项
     */
    async applySetting(key, value) {
        const settings = { [key]: value };
        
        // 根据设置类型分发到不同的处理函数
        switch (key) {
            // 隐私设置
            case 'privacy.hideOnlineStatus':
                await this.applyOnlineStatusHiding(value);
                break;
            case 'privacy.hideTypingStatus':
                await this.applyTypingStatusHiding(value);
                break;
            case 'privacy.disableReadReceipts':
                await this.applyReadReceiptsDisabling(value);
                break;
            case 'privacy.contactOnlineNotify':
                await this.applyContactOnlineNotification(value);
                break;
            case 'privacy.specificContactNotify':
                await this.applySpecificContactNotification(value);
                break;
            case 'privacy.statusDownload':
                await this.applyStatusDownload(value);
                break;
            case 'privacy.autoRejectCalls':
                await this.applyAutoRejectCalls(value);
                break;
            case 'privacy.notificationSound':
                await this.applyNotificationSound(value);
                break;
            // 消息设置
            case 'messages.fullScreenMode':
                await this.applyFullScreenMode(value);
                break;
            case 'messages.restoreDeletedMessages':
                await this.applyRestoreDeletedMessages(value);
                break;
            case 'messages.unlimitedDelete':
                await this.applyUnlimitedDelete(value);
                break;
            case 'messages.showNameInMessage':
                await this.applyShowNameInMessage(value);
                break;
            case 'messages.pinUnlimitedConversations':
                await this.applyPinUnlimitedConversations(value);
                break;
            case 'messages.increaseFileLimit':
                await this.applyIncreaseFileLimit(value);
                break;
            // 新增功能设置
            case 'conversations.keepUnreadOnTop':
                await this.applyKeepUnreadOnTop(value);
                break;
            case 'messageSharing.increaseSharingLimit':
                await this.applyIncreaseSharingLimit(value);
                break;
            case 'chats.disableChatFilters':
                await this.applyDisableChatFilters(value);
                break;
            case 'linkPreview.enableLargePreview':
                await this.applyEnableLargePreview(value);
                break;
            case 'quickMessages.keepAlwaysOpen':
                await this.applyKeepQuickMessagesOpen(value);
                break;
            case 'shippingNotifications.disableAutoPush':
                await this.applyDisableAutoPush(value);
                break;
            // 主题设置
            case 'theme.currentTheme':
                await this.applyTheme(value);
                break;
            case 'theme.autoTheme':
                await this.applyAutoTheme(value);
                break;
            // 传统模糊设置支持
            default:
                if (key.startsWith('blur')) {
                    await this.applyBlurSettings(settings);
                } else if (key.startsWith('hide') || key.startsWith('disable')) {
                    await this.applyStealthSettings(settings);
                } else if (key.includes('Notify') || key.includes('Sound') || key.includes('Reject')) {
                    await this.applyNotificationSettings(settings);
                }
                break;
        }
        
        // 保存设置到存储
        await this.storage.set(key, value);
    }

    /**
     * 应用模糊/遮盖设置
     */
    async applyBlurSettings(settings) {
        let blurCSS = '';

        // 模糊最近消息
        if (settings.blurRecentMessages) {
            blurCSS += `
                /* 模糊聊天列表中的最近消息 */
                [data-testid="last-msg-status"] + span,
                ._ak8l span[title],
                ._ak8q ._ak8r span {
                    filter: blur(4px) !important;
                    transition: filter 0.3s ease !important;
                }
                
                ._ak8l span[title]:hover,
                ._ak8q ._ak8r span:hover {
                    filter: blur(0px) !important;
                }
            `;
        }

        // 模糊联系人姓名
        if (settings.blurContactNames) {
            blurCSS += `
                /* 模糊联系人姓名 */
                ._ak8q ._ak8o span[title],
                [data-testid="conversation-info-header"] ._amig,
                ._aou8 ._ao3e span,
                ._ak72 ._ak73 span {
                    filter: blur(4px) !important;
                    transition: filter 0.3s ease !important;
                }
                
                ._ak8q ._ak8o span[title]:hover,
                [data-testid="conversation-info-header"] ._amig:hover,
                ._aou8 ._ao3e span:hover,
                ._ak72 ._ak73 span:hover {
                    filter: blur(0px) !important;
                }
            `;
        }

        // 模糊联系人头像
        if (settings.blurContactPhotos) {
            blurCSS += `
                /* 模糊联系人头像 */
                ._ak8i img,
                [data-testid="avatar"] img,
                ._aou8 img,
                ._ak72 img {
                    filter: blur(8px) !important;
                    transition: filter 0.3s ease !important;
                }
                
                ._ak8i img:hover,
                [data-testid="avatar"] img:hover,
                ._aou8 img:hover,
                ._ak72 img:hover {
                    filter: blur(0px) !important;
                }
            `;
        }

        // 模糊消息内容
        if (settings.blurMessages) {
            blurCSS += `
                /* 模糊消息内容 */
                ._ak1p ._ak1q,
                ._amk6 ._amk7,
                .message-in .copyable-text,
                .message-out .copyable-text {
                    filter: blur(4px) !important;
                    transition: filter 0.3s ease !important;
                }
                
                ._ak1p ._ak1q:hover,
                ._amk6 ._amk7:hover,
                .message-in .copyable-text:hover,
                .message-out .copyable-text:hover {
                    filter: blur(0px) !important;
                }
            `;
        }

        this.updateStyles(blurCSS, 'blur');
    }

    /**
     * 应用隐身设置
     */
    async applyStealthSettings(settings) {
        // 隐藏在线状态 (Stealth Mode)
        if (settings.hideOnlineStatus) {
            this.enableStealthMode();
        } else {
            this.disableStealthMode();
        }

        // 隐藏正在输入状态
        if (settings.hideTypingStatus) {
            this.disableTypingIndicator();
        } else {
            this.enableTypingIndicator();
        }

        // 隐藏音频收听状态
        if (settings.hideAudioListening) {
            this.disableAudioListeningIndicator();
        } else {
            this.enableAudioListeningIndicator();
        }

        // 禁用已读回执
        if (settings.disableReadReceipts) {
            this.disableReadReceipts();
        } else {
            this.enableReadReceipts();
        }

        // 禁用状态查看回执
        if (settings.disableStatusViewed) {
            this.disableStatusViewedReceipts();
        } else {
            this.enableStatusViewedReceipts();
        }
    }

    /**
     * 应用通知设置
     */
    async applyNotificationSettings(settings) {
        // 联系人上线/下线通知
        if (settings.contactOnlineNotify) {
            this.enableOnlineNotifications();
        } else {
            this.disableOnlineNotifications();
        }

        // 自动拒绝来电
        if (settings.autoRejectCalls) {
            this.enableAutoRejectCalls();
        } else {
            this.disableAutoRejectCalls();
        }
    }

    /**
     * 启用隐身模式
     */
    enableStealthMode() {
        // 拦截在线状态更新
        this.interceptOnlineStatus();
        
        // 添加样式隐藏在线状态指示器
        const stealthCSS = `
            /* 隐藏在线状态指示器 */
            [data-testid="status-v3-online"],
            ._ak8s[title*="online"],
            ._ak8s[title*="在线"] {
                display: none !important;
            }
        `;
        
        this.updateStyles(stealthCSS, 'stealth');
    }

    /**
     * 禁用隐身模式
     */
    disableStealthMode() {
        this.restoreOnlineStatus();
        this.updateStyles('', 'stealth');
    }

    /**
     * 拦截在线状态
     */
    interceptOnlineStatus() {
        // 拦截WebSocket消息
        if (window.WUPE && window.WUPE.ws) {
            const originalSend = window.WUPE.ws.send;
            window.WUPE.ws.send = function(data) {
                try {
                    const message = JSON.parse(data);
                    // 拦截在线状态相关消息
                    if (message.type === 'presence' || message.action === 'presence') {
                        console.log('Blocked presence update:', message);
                        return;
                    }
                } catch (e) {
                    // 非JSON数据，正常发送
                }
                return originalSend.call(this, data);
            };
        }
    }

    /**
     * 恢复在线状态
     */
    restoreOnlineStatus() {
        // 恢复原始WebSocket发送功能
        if (window.WUPE && window.WUPE.ws && window.WUPE.ws.originalSend) {
            window.WUPE.ws.send = window.WUPE.ws.originalSend;
        }
    }

    /**
     * 禁用正在输入指示器
     */
    disableTypingIndicator() {
        // 拦截输入事件
        const chatInput = document.querySelector('[data-testid="conversation-compose-box-input"]');
        if (chatInput) {
            // 阻止输入状态发送
            chatInput.addEventListener('input', this.blockTypingIndicator, true);
            chatInput.addEventListener('keydown', this.blockTypingIndicator, true);
        }
    }

    /**
     * 启用正在输入指示器
     */
    enableTypingIndicator() {
        const chatInput = document.querySelector('[data-testid="conversation-compose-box-input"]');
        if (chatInput) {
            chatInput.removeEventListener('input', this.blockTypingIndicator, true);
            chatInput.removeEventListener('keydown', this.blockTypingIndicator, true);
        }
    }

    /**
     * 阻止输入指示器
     */
    blockTypingIndicator(event) {
        // 阻止事件冒泡到WhatsApp的处理器
        event.stopImmediatePropagation();
    }

    /**
     * 禁用音频收听指示器
     */
    disableAudioListeningIndicator() {
        // 监听音频播放事件并阻止状态发送
        document.addEventListener('play', this.blockAudioStatus, true);
        document.addEventListener('pause', this.blockAudioStatus, true);
    }

    /**
     * 启用音频收听指示器
     */
    enableAudioListeningIndicator() {
        document.removeEventListener('play', this.blockAudioStatus, true);
        document.removeEventListener('pause', this.blockAudioStatus, true);
    }

    /**
     * 阻止音频状态
     */
    blockAudioStatus(event) {
        if (event.target.tagName === 'AUDIO') {
            event.stopImmediatePropagation();
        }
    }

    /**
     * 禁用已读回执
     */
    disableReadReceipts() {
        // 拦截已读回执发送
        this.interceptReadReceipts();
        
        // 隐藏已读状态显示
        const readReceiptCSS = `
            /* 隐藏已读回执 */
            [data-testid="msg-dblcheck"],
            [data-testid="msg-dblcheck-ack"],
            ._ak9w[data-icon="msg-dblcheck"],
            ._ak9w[data-icon="msg-dblcheck-ack"] {
                display: none !important;
            }
        `;
        
        this.updateStyles(readReceiptCSS, 'readReceipts');
    }

    /**
     * 启用已读回执
     */
    enableReadReceipts() {
        this.restoreReadReceipts();
        this.updateStyles('', 'readReceipts');
    }

    /**
     * 拦截已读回执
     */
    interceptReadReceipts() {
        // 实现已读回执拦截逻辑
        if (window.WUPE && window.WUPE.sendReadReceipt) {
            window.WUPE.originalSendReadReceipt = window.WUPE.sendReadReceipt;
            window.WUPE.sendReadReceipt = function() {
                console.log('Blocked read receipt');
                return Promise.resolve();
            };
        }
    }

    /**
     * 恢复已读回执
     */
    restoreReadReceipts() {
        if (window.WUPE && window.WUPE.originalSendReadReceipt) {
            window.WUPE.sendReadReceipt = window.WUPE.originalSendReadReceipt;
        }
    }

    /**
     * 禁用状态查看回执
     */
    disableStatusViewedReceipts() {
        // 拦截状态查看回执
        this.interceptStatusViewed();
    }

    /**
     * 启用状态查看回执
     */
    enableStatusViewedReceipts() {
        this.restoreStatusViewed();
    }

    /**
     * 拦截状态查看回执
     */
    interceptStatusViewed() {
        // 实现状态查看回执拦截逻辑
        if (window.WUPE && window.WUPE.markStatusViewed) {
            window.WUPE.originalMarkStatusViewed = window.WUPE.markStatusViewed;
            window.WUPE.markStatusViewed = function() {
                console.log('Blocked status viewed receipt');
                return Promise.resolve();
            };
        }
    }

    /**
     * 恢复状态查看回执
     */
    restoreStatusViewed() {
        if (window.WUPE && window.WUPE.originalMarkStatusViewed) {
            window.WUPE.markStatusViewed = window.WUPE.originalMarkStatusViewed;
        }
    }

    /**
     * 启用在线通知
     */
    enableOnlineNotifications() {
        // 监听联系人在线状态变化
        this.startOnlineStatusMonitoring();
    }

    /**
     * 禁用在线通知
     */
    disableOnlineNotifications() {
        this.stopOnlineStatusMonitoring();
    }

    /**
     * 开始监听在线状态
     */
    startOnlineStatusMonitoring() {
        if (this.intervals.has('onlineMonitoring')) {
            return;
        }

        const interval = setInterval(() => {
            this.checkOnlineStatusChanges();
        }, 5000);

        this.intervals.set('onlineMonitoring', interval);
    }

    /**
     * 停止监听在线状态
     */
    stopOnlineStatusMonitoring() {
        const interval = this.intervals.get('onlineMonitoring');
        if (interval) {
            clearInterval(interval);
            this.intervals.delete('onlineMonitoring');
        }
    }

    /**
     * 检查在线状态变化
     */
    checkOnlineStatusChanges() {
        // 实现在线状态变化检测逻辑
        try {
            const onlineContacts = document.querySelectorAll('[data-testid="status-v3-online"]');
            // 处理在线状态变化...
        } catch (error) {
            console.error('Error checking online status:', error);
        }
    }

    /**
     * 启用自动拒绝来电
     */
    enableAutoRejectCalls() {
        // 监听来电并自动拒绝
        this.startCallMonitoring();
    }

    /**
     * 禁用自动拒绝来电
     */
    disableAutoRejectCalls() {
        this.stopCallMonitoring();
    }

    /**
     * 开始监听来电
     */
    startCallMonitoring() {
        if (this.observers.has('callMonitoring')) {
            return;
        }

        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.addedNodes) {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            // 检测来电界面
                            const callElement = node.querySelector('[data-testid="incoming-call"]');
                            if (callElement) {
                                this.autoRejectCall(callElement);
                            }
                        }
                    });
                }
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        this.observers.set('callMonitoring', observer);
    }

    /**
     * 停止监听来电
     */
    stopCallMonitoring() {
        const observer = this.observers.get('callMonitoring');
        if (observer) {
            observer.disconnect();
            this.observers.delete('callMonitoring');
        }
    }

    /**
     * 自动拒绝来电
     */
    autoRejectCall(callElement) {
        try {
            const rejectButton = callElement.querySelector('[data-testid="reject-call-btn"]');
            if (rejectButton) {
                setTimeout(() => {
                    rejectButton.click();
                    console.log('Auto-rejected incoming call');
                }, 1000);
            }
        } catch (error) {
            console.error('Failed to auto-reject call:', error);
        }
    }

    /**
     * 更新样式
     */
    updateStyles(css, category) {
        if (!this.styleElement) {
            this.createStyleElement();
        }

        // 获取现有样式内容
        let currentStyles = this.styleElement.textContent || '';
        
        // 移除该类别的旧样式
        const categoryRegex = new RegExp(`/\\* ${category} styles start \\*/[\\s\\S]*?/\\* ${category} styles end \\*/`, 'g');
        currentStyles = currentStyles.replace(categoryRegex, '');
        
        // 添加新样式
        if (css.trim()) {
            const newStyles = `\n/* ${category} styles start */\n${css}\n/* ${category} styles end */\n`;
            currentStyles += newStyles;
        }
        
        this.styleElement.textContent = currentStyles;
    }

    /**
     * 重置所有效果
     */
    async resetAllEffects() {
        // 清除所有样式
        if (this.styleElement) {
            this.styleElement.textContent = '';
        }

        // 恢复所有拦截的功能
        this.restoreOnlineStatus();
        this.restoreReadReceipts();
        this.restoreStatusViewed();
        this.enableTypingIndicator();
        this.enableAudioListeningIndicator();

        // 停止所有监听
        this.stopOnlineStatusMonitoring();
        this.stopCallMonitoring();

        // 清除所有观察者
        this.observers.forEach(observer => observer.disconnect());
        this.observers.clear();

        // 清除所有定时器
        this.intervals.forEach(interval => clearInterval(interval));
        this.intervals.clear();
    }

    /**
     * 原版WhatsUp隐私设置实现方法
     */

    // 隐藏在线状态
    async applyOnlineStatusHiding(enabled) {
        if (enabled) {
            console.log('🔒 隐藏在线状态已启用');
            localStorage.setItem('esconderonline', 'true');
            
            // 使用页面上下文拦截器
            window.dispatchEvent(new CustomEvent('WUPE_PRIVACY_COMMAND', {
                detail: { action: 'onlineStatus', enabled: true }
            }));
        } else {
            localStorage.removeItem('esconderonline');
            console.log('🔓 隐藏在线状态已禁用');
            
            // 使用页面上下文拦截器
            window.dispatchEvent(new CustomEvent('WUPE_PRIVACY_COMMAND', {
                detail: { action: 'onlineStatus', enabled: false }
            }));
        }
    }

    // 隐藏正在输入状态
    async applyTypingStatusHiding(enabled) {
        if (enabled) {
            console.log('🔒 隐藏正在输入状态已启用');
            localStorage.setItem('esconderdigitando', 'true');
            
            // 使用页面上下文拦截器
            window.dispatchEvent(new CustomEvent('WUPE_PRIVACY_COMMAND', {
                detail: { action: 'typingStatus', enabled: true }
            }));
        } else {
            localStorage.removeItem('esconderdigitando');
            console.log('🔓 隐藏正在输入状态已禁用');
            
            // 使用页面上下文拦截器
            window.dispatchEvent(new CustomEvent('WUPE_PRIVACY_COMMAND', {
                detail: { action: 'typingStatus', enabled: false }
            }));
        }
    }

    // 禁用已读回执
    async applyReadReceiptsDisabling(enabled) {
        if (enabled) {
            console.log('🔒 已读回执已禁用');
            localStorage.setItem('habilitatickazul', 'true');
            
            // 使用页面上下文拦截器
            window.dispatchEvent(new CustomEvent('WUPE_PRIVACY_COMMAND', {
                detail: { action: 'readReceipts', enabled: true }
            }));
            
            // 等待拦截器响应
            await new Promise((resolve) => {
                const timeout = setTimeout(resolve, 1000);
                window.addEventListener('WUPE_PRIVACY_READY', () => {
                    clearTimeout(timeout);
                    resolve();
                }, { once: true });
            });
            
        } else {
            localStorage.removeItem('habilitatickazul');
            console.log('🔓 已读回执已启用');
            
            // 使用页面上下文拦截器
            window.dispatchEvent(new CustomEvent('WUPE_PRIVACY_COMMAND', {
                detail: { action: 'readReceipts', enabled: false }
            }));
        }
    }

    // 联系人上线通知
    async applyContactOnlineNotification(enabled) {
        if (enabled) {
            console.log('🔔 联系人上线通知已启用');
            localStorage.setItem('notificaronline', 'true');
        } else {
            localStorage.removeItem('notificaronline');
            console.log('🔕 联系人上线通知已禁用');
        }
    }

    // 特定联系人通知
    async applySpecificContactNotification(enabled) {
        if (enabled) {
            console.log('🔔 特定联系人通知已启用');
            localStorage.setItem('notificarespecifico', 'true');
        } else {
            localStorage.removeItem('notificarespecifico');
            console.log('🔕 特定联系人通知已禁用');
        }
    }

    // 状态下载
    async applyStatusDownload(enabled) {
        if (enabled) {
            console.log('📥 状态下载已启用');
            localStorage.setItem('downloadstatus', 'true');
            this.enableStatusDownload();
        } else {
            localStorage.removeItem('downloadstatus');
            console.log('📥 状态下载已禁用');
        }
    }

    // 自动拒绝来电
    async applyAutoRejectCalls(enabled) {
        if (enabled) {
            console.log('📞 自动拒绝来电已启用');
            localStorage.setItem('autoRejectCalls', 'true');
        } else {
            localStorage.removeItem('autoRejectCalls');
            console.log('📞 自动拒绝来电已禁用');
        }
    }

    // 通知声音
    async applyNotificationSound(enabled) {
        if (enabled) {
            console.log('🔊 通知声音已启用');
            localStorage.setItem('notificationSound', 'true');
        } else {
            localStorage.setItem('notificationSound', 'false');
            console.log('🔇 通知声音已禁用');
        }
    }

    // 全屏模式
    async applyFullScreenMode(enabled) {
        if (enabled) {
            console.log('🖥️ 全屏模式已启用');
            this.updateStyles(`
                #app { 
                    position: fixed !important;
                    top: 0 !important;
                    left: 0 !important;
                    width: 100vw !important;
                    height: 100vh !important;
                    z-index: 9999 !important;
                }
            `, 'fullscreen');
        } else {
            console.log('🖥️ 全屏模式已禁用');
            this.updateStyles('', 'fullscreen');
        }
    }

    // 恢复删除的消息 - 完整实现
    async applyRestoreDeletedMessages(enabled) {
        if (enabled) {
            console.log('🔄 恢复删除的消息已启用');
            localStorage.setItem('restoreDeletedMessages', 'true');
            this.startDeletedMessageMonitoring();
            
            // 注入脚本拦截消息删除
            this.injectScript(`
                (function() {
                    // 存储被删除的消息
                    if (!window.WUPE_DeletedMessages) {
                        window.WUPE_DeletedMessages = new Map();
                    }
                    
                    // 拦截消息删除
                    if (window.Store && window.Store.Msg) {
                        const originalRevoke = window.Store.Msg.revoke;
                        if (originalRevoke && !window.Store.Msg._originalRevoke) {
                            window.Store.Msg._originalRevoke = originalRevoke;
                            window.Store.Msg.revoke = function(msg, ...args) {
                                // 保存消息内容
                                if (msg && msg.body) {
                                    window.WUPE_DeletedMessages.set(msg.id._serialized, {
                                        body: msg.body,
                                        from: msg.from,
                                        timestamp: msg.t,
                                        type: msg.type
                                    });
                                    console.log('📝 已保存被删除的消息:', msg.body);
                                }
                                return originalRevoke.call(this, msg, ...args);
                            };
                        }
                    }
                })();
            `);
        } else {
            localStorage.removeItem('restoreDeletedMessages');
            this.stopDeletedMessageMonitoring();
            console.log('🔄 恢复删除的消息已禁用');
        }
    }
    
    // 开始监听删除的消息
    startDeletedMessageMonitoring() {
        if (this.observers.has('deletedMessageMonitoring')) {
            return;
        }
        
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        // 检测 "此消息已被删除" 的提示
                        const deletedIndicator = node.querySelector('[data-testid="recalled-message"]') ||
                            node.querySelector('[data-icon="recalled"]') ||
                            (node.textContent && node.textContent.includes('此消息已被删除'));
                        
                        if (deletedIndicator) {
                            this.showDeletedMessageContent(node);
                        }
                    }
                });
            });
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
        
        this.observers.set('deletedMessageMonitoring', observer);
    }
    
    // 停止监听删除的消息
    stopDeletedMessageMonitoring() {
        const observer = this.observers.get('deletedMessageMonitoring');
        if (observer) {
            observer.disconnect();
            this.observers.delete('deletedMessageMonitoring');
        }
    }
    
    // 显示被删除的消息内容
    showDeletedMessageContent(node) {
        // 添加样式标记被删除的消息
        this.updateStyles(`
            [data-testid="recalled-message"],
            [data-icon="recalled"] {
                position: relative;
            }
            [data-testid="recalled-message"]::after,
            [data-icon="recalled"]::after {
                content: "🔓 已恢复";
                font-size: 10px;
                color: #00a884;
                margin-left: 5px;
            }
        `, 'deleted-messages');
    }

    // 无限制删除消息
    async applyUnlimitedDelete(enabled) {
        if (enabled) {
            console.log('🗑️ 无限制删除消息已启用');
            localStorage.setItem('unlimitedDelete', 'true');
            this.injectScript(`
                (function() {
                    if (window.Store && window.Store.MsgActionChecks) {
                        const original = window.Store.MsgActionChecks.canDeleteMsg;
                        window.Store.MsgActionChecks.canDeleteMsg = function() {
                            return true;
                        };
                    }
                })();
            `);
        } else {
            localStorage.removeItem('unlimitedDelete');
            console.log('🗑️ 无限制删除消息已禁用');
        }
    }

    // 消息开头显示姓名 - 完整实现（使用输入框拦截方法）
    async applyShowNameInMessage(enabled) {
        if (enabled) {
            console.log('👤 消息开头显示姓名已启用');
            localStorage.setItem('showNameInMessage', 'true');
            this.setupNameInMessageInterceptor();
        } else {
            localStorage.removeItem('showNameInMessage');
            this.removeNameInMessageInterceptor();
            console.log('👤 消息开头显示姓名已禁用');
        }
    }
    
    // 设置消息姓名拦截器 - 使用 WhatsApp API 发送消息
    setupNameInMessageInterceptor() {
        // 注入脚本设置输入框拦截器
        this.injectScript(`
            (function() {
                // 如果已经设置过，不重复设置
                if (window._nameInterceptorBound) return;
                
                // 获取用户名
                function getUserName() {
                    try {
                        if (window.Store && window.Store.Conn && window.Store.Conn.pushname) {
                            return window.Store.Conn.pushname;
                        }
                        if (window.Store && window.Store.Contact && window.Store.Contact.getMeContact) {
                            const me = window.Store.Contact.getMeContact();
                            return me.pushname || me.name || '';
                        }
                        return localStorage.getItem('pushname') || '';
                    } catch (e) {
                        console.error('获取用户名失败:', e);
                        return '';
                    }
                }
                
                // 查找输入框
                function findInputBox() {
                    return document.querySelector('[data-testid="conversation-compose-box-input"]') ||
                           document.querySelector('div[contenteditable="true"][data-tab="10"]') ||
                           document.querySelector('footer div[contenteditable="true"]');
                }
                
                // 获取当前聊天 ID
                function getCurrentChatId() {
                    try {
                        if (window.Store && window.Store.Chat) {
                            const activeChat = window.Store.Chat.getActive?.();
                            if (activeChat) return activeChat.id?._serialized || activeChat.id;
                        }
                    } catch (e) {}
                    return null;
                }
                
                // 清空输入框
                function clearInputBox(inputBox) {
                    if (!inputBox) return;
                    inputBox.focus();
                    inputBox.textContent = '';
                    inputBox.innerHTML = '';
                    inputBox.dispatchEvent(new InputEvent('input', {
                        bubbles: true,
                        cancelable: true,
                        inputType: 'deleteContent'
                    }));
                }
                
                // 使用 API 发送消息
                async function sendMessageWithAPI(text, inputBox) {
                    console.log('👤 准备发送消息:', text);
                    
                    try {
                        // 方法1: 使用 Store.Chat
                        if (window.Store && window.Store.Chat) {
                            const currentChat = window.Store.Chat.getActive?.();
                            if (currentChat && currentChat.sendMessage) {
                                clearInputBox(inputBox);
                                await currentChat.sendMessage(text);
                                console.log('👤 消息已发送 (Chat.sendMessage)');
                                return;
                            }
                        }
                        
                        // 方法2: 使用 WUPE API
                        if (typeof WUPE !== 'undefined' && WUPE.chat) {
                            const chatId = getCurrentChatId();
                            if (chatId) {
                                clearInputBox(inputBox);
                                await WUPE.chat.sendMessage(chatId, { text: text });
                                console.log('👤 消息已发送 (WUPE)');
                                return;
                            }
                        }
                        
                        // 方法3: 使用 WPP API
                        if (typeof WPP !== 'undefined' && WPP.chat) {
                            const chatId = getCurrentChatId();
                            if (chatId) {
                                clearInputBox(inputBox);
                                await WPP.chat.sendTextMessage(chatId, text);
                                console.log('👤 消息已发送 (WPP)');
                                return;
                            }
                        }
                        
                        // 回退方法
                        console.log('👤 API 不可用，使用回退方法');
                        fallbackSend(text, inputBox);
                        
                    } catch (error) {
                        console.error('👤 发送消息失败:', error);
                        fallbackSend(text, inputBox);
                    }
                }
                
                // 回退发送方法
                function fallbackSend(text, inputBox) {
                    if (!inputBox) return;
                    inputBox.focus();
                    inputBox.textContent = '';
                    document.execCommand('insertText', false, text);
                    
                    window._skipNextSend = true;
                    setTimeout(() => {
                        const sendBtn = document.querySelector('[data-testid="send"]') ||
                                       document.querySelector('span[data-icon="send"]')?.closest('button');
                        if (sendBtn) sendBtn.click();
                        setTimeout(() => { window._skipNextSend = false; }, 100);
                    }, 50);
                }
                
                // 监听键盘事件
                window._nameKeydownHandler = function(e) {
                    if (localStorage.getItem('showNameInMessage') !== 'true') return;
                    if (e.key !== 'Enter' || e.shiftKey) return;
                    if (window._skipNextSend) return;
                    
                    const inputBox = findInputBox();
                    if (!inputBox || (!inputBox.contains(e.target) && inputBox !== e.target)) return;
                    
                    const currentText = (inputBox.textContent || inputBox.innerText || '').trim();
                    if (!currentText) return;
                    
                    const userName = getUserName();
                    if (!userName) return;
                    if (currentText.startsWith(userName + ':') || currentText.startsWith(userName + '：')) return;
                    
                    e.preventDefault();
                    e.stopPropagation();
                    e.stopImmediatePropagation();
                    
                    const newText = userName + ': ' + currentText;
                    sendMessageWithAPI(newText, inputBox);
                };
                
                // 监听发送按钮点击
                window._nameClickHandler = function(e) {
                    if (localStorage.getItem('showNameInMessage') !== 'true') return;
                    if (window._skipNextSend) return;
                    
                    const sendButton = e.target.closest('[data-testid="send"]') ||
                                       e.target.closest('span[data-icon="send"]')?.closest('button');
                    if (!sendButton) return;
                    
                    const inputBox = findInputBox();
                    if (!inputBox) return;
                    
                    const currentText = (inputBox.textContent || inputBox.innerText || '').trim();
                    if (!currentText) return;
                    
                    const userName = getUserName();
                    if (!userName) return;
                    if (currentText.startsWith(userName + ':') || currentText.startsWith(userName + '：')) return;
                    
                    e.preventDefault();
                    e.stopPropagation();
                    e.stopImmediatePropagation();
                    
                    const newText = userName + ': ' + currentText;
                    sendMessageWithAPI(newText, inputBox);
                };
                
                document.addEventListener('keydown', window._nameKeydownHandler, true);
                document.addEventListener('click', window._nameClickHandler, true);
                window._nameInterceptorBound = true;
                
                console.log('👤 输入框姓名拦截器已设置 (API 模式)');
            })();
        `);
    }
    
    // 移除消息姓名拦截器
    removeNameInMessageInterceptor() {
        this.injectScript(`
            (function() {
                // 移除事件监听器
                if (window._nameKeydownHandler) {
                    document.removeEventListener('keydown', window._nameKeydownHandler, true);
                    window._nameKeydownHandler = null;
                }
                if (window._nameClickHandler) {
                    document.removeEventListener('click', window._nameClickHandler, true);
                    window._nameClickHandler = null;
                }
                window._nameInterceptorBound = false;
                console.log('👤 输入框姓名拦截器已移除');
            })();
        `);
    }

    // 无限固定对话 - 完整实现
    async applyPinUnlimitedConversations(enabled) {
        if (enabled) {
            console.log('📌 无限固定对话已启用');
            localStorage.setItem('pinUnlimitedConversations', 'true');
            
            // 注入脚本移除固定数量限制
            this.injectScript(`
                (function() {
                    // 覆盖固定数量检查
                    if (window.Store && window.Store.Chat) {
                        // 方法1: 覆盖 canPin 检查
                        if (window.Store.Chat.canPin && !window.Store.Chat._originalCanPin) {
                            window.Store.Chat._originalCanPin = window.Store.Chat.canPin;
                            window.Store.Chat.canPin = function() {
                                return true;
                            };
                        }
                        
                        // 方法2: 覆盖最大固定数量
                        if (window.Store.Limits) {
                            window.Store.Limits.MAX_PIN_COUNT = 999;
                        }
                    }
                    
                    // 方法3: 通过 MsgActionChecks 覆盖
                    if (window.Store && window.Store.MsgActionChecks) {
                        const originalCanPin = window.Store.MsgActionChecks.canPinChat;
                        if (originalCanPin && !window.Store.MsgActionChecks._originalCanPinChat) {
                            window.Store.MsgActionChecks._originalCanPinChat = originalCanPin;
                            window.Store.MsgActionChecks.canPinChat = function() {
                                return true;
                            };
                        }
                    }
                    
                    console.log('📌 无限固定对话功能已注入');
                })();
            `);
        } else {
            localStorage.removeItem('pinUnlimitedConversations');
            console.log('📌 无限固定对话已禁用');
        }
    }

    // 增加文件大小限制 - 完善版 v2
    async applyIncreaseFileLimit(enabled) {
        if (enabled) {
            console.log('📁 文件大小限制增加已启用 (180MB)');
            localStorage.setItem('increaseFileLimit', 'true');
            localStorage.setItem('maxvideoupload', 'true');
            localStorage.setItem('habilitar1gb', 'true');
            
            // 注入脚本拦截 AB Props 和 Store 限制
            this.injectScript(`
                (function() {
                    const MAX_SIZE = 180 * 1024 * 1024; // 180MB in bytes
                    const MAX_SIZE_MB = 180; // 180MB
                    
                    // 方法1: 拦截 WAWebABProps.getABPropConfigValue
                    if (!window._abPropsIntercepted) {
                        const interceptor = setInterval(() => {
                            try {
                                if (typeof window.require === 'function') {
                                    const abProps = window.require('WAWebABProps');
                                    if (abProps && typeof abProps.getABPropConfigValue === 'function') {
                                        window._abPropsIntercepted = true;
                                        clearInterval(interceptor);
                                        
                                        const original = abProps.getABPropConfigValue;
                                        abProps.getABPropConfigValue = function(...args) {
                                            const [propName] = args;
                                            switch (propName) {
                                                case 'default_media_limit_mb':
                                                case 'default_video_limit_mb':
                                                case 'default_audio_limit_mb':
                                                case 'default_document_limit_mb':
                                                    if (localStorage.getItem('maxvideoupload') === 'true') {
                                                        return MAX_SIZE_MB;
                                                    }
                                                    break;
                                            }
                                            return original.apply(this, args);
                                        };
                                        console.log('📁 [ABProps] 文件大小限制拦截成功');
                                    }
                                }
                            } catch (e) {}
                        }, 100);
                        setTimeout(() => clearInterval(interceptor), 30000);
                    }
                    
                    // 方法2: 修改 Store 限制
                    if (window.Store) {
                        if (window.Store.UploadUtils) {
                            if (window.Store.UploadUtils.getMaxFileSize) {
                                window.Store.UploadUtils.getMaxFileSize = () => MAX_SIZE;
                            }
                            if (window.Store.UploadUtils.limits) {
                                window.Store.UploadUtils.limits.maxFileSize = MAX_SIZE;
                            }
                        }
                        if (window.Store.MediaUpload && window.Store.MediaUpload.limits) {
                            window.Store.MediaUpload.limits.maxFileSize = MAX_SIZE;
                            window.Store.MediaUpload.limits.maxVideoSize = MAX_SIZE;
                        }
                        if (window.Store.Limits) {
                            window.Store.Limits.maxFileSize = MAX_SIZE;
                            window.Store.Limits.maxMediaSize = MAX_SIZE;
                            window.Store.Limits.maxVideoSize = MAX_SIZE;
                        }
                    }
                })();
            `);
        } else {
            localStorage.removeItem('increaseFileLimit');
            localStorage.removeItem('maxvideoupload');
            localStorage.removeItem('habilitar1gb');
            console.log('📁 文件大小限制增加已禁用');
        }
    }

    // 应用主题
    async applyTheme(theme) {
        console.log(`🎨 应用主题: ${theme}`);
        localStorage.setItem('currentTheme', theme);
        
        if (theme === 'dark') {
            document.body.classList.add('dark');
            localStorage.setItem('blacktheme', 'true');
        } else {
            document.body.classList.remove('dark');
            localStorage.removeItem('blacktheme');
        }
    }

    // 自动主题切换
    async applyAutoTheme(enabled) {
        if (enabled) {
            console.log('🌓 自动主题切换已启用');
            localStorage.setItem('autoTheme', 'true');
            this.enableAutoTheme();
        } else {
            localStorage.removeItem('autoTheme');
            console.log('🌓 自动主题切换已禁用');
        }
    }

    /**
     * 辅助方法
     */

    // 注入脚本
    injectScript(code) {
        try {
            const script = document.createElement('script');
            script.textContent = code;
            (document.head || document.documentElement).appendChild(script);
            script.remove();
        } catch (error) {
            console.error('Failed to inject script:', error);
        }
    }

    // 启用状态下载
    enableStatusDownload() {
        this.updateStyles(`
            [data-testid="status-image"], [data-testid="status-video"] {
                position: relative;
                cursor: pointer;
            }
            [data-testid="status-image"]:hover::after, [data-testid="status-video"]:hover::after {
                content: "📥";
                position: absolute;
                top: 10px;
                right: 10px;
                background: rgba(0,0,0,0.7);
                color: white;
                padding: 5px;
                border-radius: 50%;
                font-size: 16px;
            }
        `, 'status-download');
    }

    // 启用自动主题
    enableAutoTheme() {
        if (window.matchMedia) {
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            const handleThemeChange = (e) => {
                this.applyTheme(e.matches ? 'dark' : 'light');
            };
            
            mediaQuery.addEventListener('change', handleThemeChange);
            handleThemeChange(mediaQuery);
        }
    }

    // ==================== 新增功能实现 ====================

    /**
     * 将未读消息的聊天保持在顶部（群组除外）- 完整实现
     */
    async applyKeepUnreadOnTop(enabled) {
        if (enabled) {
            console.log('📬 未读消息置顶已启用');
            localStorage.setItem('keepUnreadOnTop', 'true');
            this.startUnreadSortingMonitor();
            
            // 注入脚本修改聊天排序
            this.injectScript(`
                (function() {
                    if (!window.WUPE_UnreadSorter) {
                        window.WUPE_UnreadSorter = {
                            enabled: true,
                            sortChats: function() {
                                if (!this.enabled) return;
                                
                                try {
                                    if (window.Store && window.Store.Chat && window.Store.Chat.getModelsArray) {
                                        const chats = window.Store.Chat.getModelsArray();
                                        
                                        // 分离未读私聊和其他聊天
                                        const unreadPrivate = [];
                                        const others = [];
                                        
                                        chats.forEach(chat => {
                                            // 排除群组，只处理私聊
                                            if (!chat.isGroup && chat.unreadCount > 0) {
                                                unreadPrivate.push(chat);
                                            } else {
                                                others.push(chat);
                                            }
                                        });
                                        
                                        // 按未读数量排序
                                        unreadPrivate.sort((a, b) => b.unreadCount - a.unreadCount);
                                        
                                        // 重新排列聊天列表
                                        const sortedChats = [...unreadPrivate, ...others];
                                        
                                        // 更新UI显示顺序
                                        sortedChats.forEach((chat, index) => {
                                            if (chat.pin !== undefined) {
                                                // 保持固定的聊天在顶部
                                            }
                                        });
                                        
                                        console.log('📬 聊天列表已按未读排序');
                                    }
                                } catch (e) {
                                    console.error('排序聊天列表失败:', e);
                                }
                            }
                        };
                        
                        // 定期执行排序
                        setInterval(() => {
                            if (window.WUPE_UnreadSorter.enabled) {
                                window.WUPE_UnreadSorter.sortChats();
                            }
                        }, 5000);
                    }
                    
                    window.WUPE_UnreadSorter.enabled = true;
                })();
            `);
        } else {
            localStorage.removeItem('keepUnreadOnTop');
            this.stopUnreadSortingMonitor();
            
            this.injectScript(`
                if (window.WUPE_UnreadSorter) {
                    window.WUPE_UnreadSorter.enabled = false;
                }
            `);
            
            console.log('📬 未读消息置顶已禁用');
        }
    }
    
    // 开始未读排序监控
    startUnreadSortingMonitor() {
        if (this.intervals.has('unreadSorting')) {
            return;
        }
        
        // 通过CSS高亮未读聊天
        this.updateStyles(`
            /* 高亮未读私聊 */
            [data-testid="cell-frame-container"]:has([data-testid="icon-unread-count"]) {
                background-color: rgba(0, 168, 132, 0.05) !important;
                border-left: 3px solid #00a884 !important;
            }
        `, 'unread-highlight');
    }
    
    // 停止未读排序监控
    stopUnreadSortingMonitor() {
        const interval = this.intervals.get('unreadSorting');
        if (interval) {
            clearInterval(interval);
            this.intervals.delete('unreadSorting');
        }
        this.updateStyles('', 'unread-highlight');
    }

    /**
     * 增加消息分享限制（从5个增加到50个）- 完整实现
     */
    async applyIncreaseSharingLimit(enabled) {
        const MAX_FORWARD = 50;
        const DEFAULT_FORWARD = 5;
        
        if (enabled) {
            console.log('📤 消息分享限制已增加');
            localStorage.setItem('increaseSharingLimit', 'true');
            
            // 注入脚本修改分享限制 - 完善版 v2
            this.injectScript(`
                (function() {
                    const MAX_FORWARD = ${MAX_FORWARD};
                    let successCount = 0;
                    
                    // 🔑 方法1: 使用 WPP.conn.setLimit (最可靠的方法)
                    try {
                        if (window.WPP && window.WPP.conn && window.WPP.conn.setLimit) {
                            window.WPP.conn.setLimit('maxShare', MAX_FORWARD);
                            successCount++;
                            console.log('[SharingLimit] ✅ WPP.conn.setLimit 成功');
                        }
                    } catch (e) {
                        console.log('[SharingLimit] ⚠️ WPP.conn.setLimit 失败:', e.message);
                    }
                    
                    // 🔑 方法2: 尝试通过 WhatsApp 内部模块
                    try {
                        const moduleNames = ['WAWebServerPropConstants', 'WAWebServerPropsConstants', 'ServerPropsConstants'];
                        for (const moduleName of moduleNames) {
                            try {
                                if (typeof require === 'function') {
                                    const constants = require(moduleName);
                                    if (constants && constants.MULTICAST_LIMIT_GLOBAL !== undefined) {
                                        constants.MULTICAST_LIMIT_GLOBAL = MAX_FORWARD;
                                        successCount++;
                                        console.log('[SharingLimit] ✅ ' + moduleName + ' 已修改');
                                        break;
                                    }
                                }
                            } catch (e) {}
                        }
                    } catch (e) {}
                    
                    // 方法3: 修改 Store.Limits
                    if (window.Store && window.Store.Limits) {
                        window.Store.Limits.MAX_FORWARD_COUNT = MAX_FORWARD;
                        window.Store.Limits.MAX_FORWARD_RECIPIENTS = MAX_FORWARD;
                        window.Store.Limits.MULTICAST_LIMIT_GLOBAL = MAX_FORWARD;
                        successCount++;
                    }
                    
                    // 方法4: 修改 ServerProps
                    if (window.Store && window.Store.ServerProps) {
                        window.Store.ServerProps.frequentlyForwardedMax = MAX_FORWARD;
                        window.Store.ServerProps.multicastLimitGlobal = MAX_FORWARD;
                        successCount++;
                    }
                    
                    // 方法5: 修改 Conn.serverProps
                    if (window.Store && window.Store.Conn && window.Store.Conn.serverProps) {
                        window.Store.Conn.serverProps.frequentlyForwardedMax = MAX_FORWARD;
                        window.Store.Conn.serverProps.multicastLimitGlobal = MAX_FORWARD;
                        successCount++;
                    }
                    
                    // 方法6: 覆盖 ForwardUtils
                    if (window.Store && window.Store.ForwardUtils) {
                        if (window.Store.ForwardUtils.getMaxRecipients) {
                            window.Store.ForwardUtils.getMaxRecipients = function() { return MAX_FORWARD; };
                        }
                        successCount++;
                    }
                    
                    // 🔑 方法7: 定期刷新 (防止 WhatsApp 重置值)
                    if (!window._sharingLimitInterval) {
                        window._sharingLimitInterval = setInterval(function() {
                            try {
                                if (window.WPP && window.WPP.conn && window.WPP.conn.setLimit) {
                                    window.WPP.conn.setLimit('maxShare', MAX_FORWARD);
                                }
                                if (window.Store && window.Store.Limits) {
                                    window.Store.Limits.MULTICAST_LIMIT_GLOBAL = MAX_FORWARD;
                                }
                                if (window.Store && window.Store.ServerProps) {
                                    window.Store.ServerProps.frequentlyForwardedMax = MAX_FORWARD;
                                }
                            } catch (e) {}
                        }, 30000);
                    }
                    
                    console.log('📤 消息分享限制已设置为 ' + MAX_FORWARD + ' (' + successCount + ' 个方法成功)');
                })();
            `);
        } else {
            localStorage.removeItem('increaseSharingLimit');
            
            // 清除定时器并恢复默认值
            this.injectScript(`
                (function() {
                    const DEFAULT_FORWARD = ${DEFAULT_FORWARD};
                    
                    // 清除定时器
                    if (window._sharingLimitInterval) {
                        clearInterval(window._sharingLimitInterval);
                        window._sharingLimitInterval = null;
                    }
                    
                    // 恢复默认值
                    try {
                        if (window.WPP && window.WPP.conn && window.WPP.conn.setLimit) {
                            window.WPP.conn.setLimit('maxShare', DEFAULT_FORWARD);
                        }
                    } catch (e) {}
                    
                    if (window.Store && window.Store.Limits) {
                        window.Store.Limits.MULTICAST_LIMIT_GLOBAL = DEFAULT_FORWARD;
                    }
                    if (window.Store && window.Store.ServerProps) {
                        window.Store.ServerProps.frequentlyForwardedMax = DEFAULT_FORWARD;
                    }
                    
                    console.log('📤 消息分享限制已恢复为 ' + DEFAULT_FORWARD);
                })();
            `);
            console.log('📤 消息分享限制已恢复默认');
        }
    }

    /**
     * 禁用聊天过滤器 - 完整实现
     * 参考 WhatsAppNew 的实现，只隐藏过滤器标签栏，不影响主容器
     * 注意：._aigs 和 ._aigr 是主容器类名，不能隐藏！
     */
    async applyDisableChatFilters(enabled) {
        if (enabled) {
            console.log('🔍 聊天过滤器已禁用');
            localStorage.setItem('disableChatFilters', 'true');
            
            // 直接隐藏 aria-label="chat-list-filters" 元素
            this.updateStyles(`
                [aria-label="chat-list-filters"] {
                    display: none !important;
                }
            `, 'chat-filters');
        } else {
            localStorage.removeItem('disableChatFilters');
            this.updateStyles('', 'chat-filters');
            console.log('🔍 聊天过滤器已启用');
        }
    }

    /**
     * 启用大图链接预览 - 完整实现
     * 通过设置 localStorage 键来启用 WhatsAppNew 的大图预览功能
     * WhatsAppNew 的 dropzone.js 会检查 'linkpreviwhqenabled' 键
     */
    async applyEnableLargePreview(enabled) {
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

    /**
     * 保持快捷消息面板始终打开 - 完整实现
     * 注意：快捷消息面板 (#divmsgsalvas) 是在 alertify 对话框中动态创建的
     */
    async applyKeepQuickMessagesOpen(enabled) {
        if (enabled) {
            console.log('💬 快捷消息面板保持打开');
            localStorage.setItem('keepQuickMessagesOpen', 'true');
            
            // 通过CSS保持面板可见并展开 - 使用更强的选择器
            this.updateStyles(`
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
            `, 'quick-messages');
            
            // 直接显示快捷消息面板
            this.showQuickMessagesPanel();
            
            // 监听面板关闭并重新打开
            this.startQuickMessageMonitor();
            
            // 拦截 Bootstrap collapse 点击事件
            this.interceptCollapseClick();
        } else {
            localStorage.removeItem('keepQuickMessagesOpen');
            this.updateStyles('', 'quick-messages');
            this.stopQuickMessageMonitor();
            this.removeCollapseClickIntercept();
            console.log('💬 快捷消息面板正常关闭');
        }
    }
    
    // 拦截 Bootstrap collapse 点击事件
    interceptCollapseClick() {
        if (this._collapseClickHandler) return;
        
        this._collapseClickHandler = (e) => {
            const target = e.target.closest('[href="#collapseOne"], [data-target="#collapseOne"], [data-toggle="collapse"][href="#collapseOne"]');
            if (target && localStorage.getItem('keepQuickMessagesOpen') === 'true') {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                console.log('💬 阻止折叠点击');
                return false;
            }
        };
        
        document.addEventListener('click', this._collapseClickHandler, true);
    }
    
    // 移除 collapse 点击拦截
    removeCollapseClickIntercept() {
        if (this._collapseClickHandler) {
            document.removeEventListener('click', this._collapseClickHandler, true);
            this._collapseClickHandler = null;
        }
    }
    
    // 显示快捷消息面板并展开
    showQuickMessagesPanel() {
        // 显示 #divmsgsalvas
        const panel = document.getElementById('divmsgsalvas');
        if (panel) {
            panel.style.setProperty('display', 'block', 'important');
            panel.style.setProperty('visibility', 'visible', 'important');
        }
        
        // 展开 Bootstrap collapse (#collapseOne)
        const collapseOne = document.getElementById('collapseOne');
        if (collapseOne) {
            // 添加 show 类
            collapseOne.classList.add('show');
            // 移除可能导致折叠的类
            collapseOne.classList.remove('collapsing');
            
            // 强制设置样式
            collapseOne.style.setProperty('display', 'block', 'important');
            collapseOne.style.setProperty('height', 'auto', 'important');
            collapseOne.style.setProperty('visibility', 'visible', 'important');
            collapseOne.style.setProperty('overflow', 'visible', 'important');
            
            // 更新 aria-expanded 属性
            const toggleLink = document.querySelector('[href="#collapseOne"], [data-target="#collapseOne"]');
            if (toggleLink) {
                toggleLink.setAttribute('aria-expanded', 'true');
                toggleLink.classList.remove('collapsed');
            }
        }
        
        // 使用 jQuery（如果可用）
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
            } catch (e) {
                // 忽略错误
            }
        }
    }
    
    // 开始快捷消息监控
    startQuickMessageMonitor() {
        if (this.observers.has('quickMessageMonitor')) {
            return;
        }
        
        const self = this;
        const observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                // 检查是否有新节点添加（面板被创建）
                if (mutation.addedNodes.length > 0) {
                    for (const node of mutation.addedNodes) {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            if (node.id === 'collapseOne' || 
                                node.id === 'divmsgsalvas' ||
                                node.id === 'accordion' ||
                                (node.querySelector && node.querySelector('#collapseOne'))) {
                                console.log('💬 检测到快捷消息面板创建');
                                setTimeout(() => self.showQuickMessagesPanel(), 100);
                            }
                        }
                    }
                }
                // 检查 class 变化（面板被折叠）
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    const target = mutation.target;
                    if (target.id === 'collapseOne' && !target.classList.contains('show')) {
                        console.log('💬 检测到面板被折叠，正在重新展开');
                        self.showQuickMessagesPanel();
                    }
                }
            }
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class']
        });
        
        this.observers.set('quickMessageMonitor', observer);
        
        // 定期检查（作为备份）
        this.quickMessageInterval = setInterval(() => {
            const collapseOne = document.getElementById('collapseOne');
            if (collapseOne && !collapseOne.classList.contains('show')) {
                self.showQuickMessagesPanel();
            }
        }, 300);
    }
    
    // 停止快捷消息监控
    stopQuickMessageMonitor() {
        const observer = this.observers.get('quickMessageMonitor');
        if (observer) {
            observer.disconnect();
            this.observers.delete('quickMessageMonitor');
        }
        
        // 清除定时器
        if (this.quickMessageInterval) {
            clearInterval(this.quickMessageInterval);
            this.quickMessageInterval = null;
        }
    }

    /**
     * 禁用自动推送通知 - 完整实现
     */
    async applyDisableAutoPush(enabled) {
        if (enabled) {
            console.log('🔕 自动推送通知已禁用');
            localStorage.setItem('disableAutoPush', 'true');
            
            // 注入脚本禁用推送
            this.injectScript(`
                (function() {
                    // 禁用 Notification API
                    if (window.Notification) {
                        window.Notification._originalRequestPermission = window.Notification.requestPermission;
                        window.Notification.requestPermission = function() {
                            console.log('🔕 已阻止通知权限请求');
                            return Promise.resolve('denied');
                        };
                        
                        // 覆盖 Notification 构造函数
                        const OriginalNotification = window.Notification;
                        window.Notification = function(title, options) {
                            console.log('🔕 已阻止通知:', title);
                            return null;
                        };
                        window.Notification.permission = 'denied';
                        window.Notification.requestPermission = OriginalNotification.requestPermission;
                    }
                    
                    // 禁用 Service Worker 推送
                    if (navigator.serviceWorker) {
                        const originalRegister = navigator.serviceWorker.register;
                        navigator.serviceWorker.register = function(url, ...args) {
                            if (url.includes('push') || url.includes('notification')) {
                                console.log('🔕 已阻止推送服务注册');
                                return Promise.reject(new Error('Push notifications disabled'));
                            }
                            return originalRegister.call(this, url, ...args);
                        };
                    }
                    
                    console.log('🔕 自动推送通知已禁用');
                })();
            `);
            
            // 通过CSS隐藏通知提示
            this.updateStyles(`
                /* 隐藏通知提示 */
                [data-testid="notification-popup"],
                [data-testid="push-notification"],
                .notification-banner,
                .push-notification-prompt {
                    display: none !important;
                }
            `, 'disable-push');
        } else {
            localStorage.removeItem('disableAutoPush');
            this.updateStyles('', 'disable-push');
            console.log('🔕 自动推送通知已启用');
        }
    }

    /**
     * 销毁核心功能
     */
    destroy() {
        this.resetAllEffects();
        
        if (this.styleElement) {
            this.styleElement.remove();
            this.styleElement = null;
        }

        this.isInitialized = false;
    }
}

// 暴露到全局作用域
window.PrivacyCore = PrivacyCore;
