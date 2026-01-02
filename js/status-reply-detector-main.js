/**
 * StatusReplyDetector - 状态回复检测器 (MAIN World 版本)
 * 
 * 复刻自 WhatsAppNew 的实时回复监听机制
 * 必须在 MAIN world 中运行才能访问 WhatsApp 内部 API
 * 
 * 功能:
 * - 监听 status@broadcast 的回复消息
 * - 自动记录互动到数据库
 * - 通过 postMessage 通知 content script
 * 
 * **Feature: status-feature-optimization**
 */

(function(window) {
    'use strict';

    console.log('[StatusReplyDetector-MAIN] 🚀 初始化中...');

    class StatusReplyDetectorMain {
        constructor() {
            this.isInitialized = false;
            this.processedMessages = new Set();
            this.currentUserId = null;
            this.pollingInterval = null;
            this.lastCheckedTime = Date.now();
            
            // 存储键（复刻 WhatsAppNew 的格式）
            this.STORAGE_KEY = 'whatsup_status_engagements';
        }

        /**
         * 初始化检测器
         */
        async init() {
            if (this.isInitialized) {
                console.log('[StatusReplyDetector-MAIN] 已初始化，跳过');
                return;
            }

            try {
                console.log('[StatusReplyDetector-MAIN] 初始化中...');

                // 等待 WhatsApp 加载完成
                await this._waitForWhatsApp();

                // 获取当前用户ID
                this.currentUserId = this._getCurrentUserId();
                console.log('[StatusReplyDetector-MAIN] 当前用户ID:', this.currentUserId);

                if (!this.currentUserId) {
                    console.warn('[StatusReplyDetector-MAIN] ⚠️ 无法获取当前用户ID，延迟重试');
                    setTimeout(() => this.init(), 5000);
                    return;
                }

                // 设置消息监听
                await this._setupMessageListener();

                // 启动轮询作为备用
                this._startPolling();

                this.isInitialized = true;
                console.log('[StatusReplyDetector-MAIN] ✅ 初始化完成');

            } catch (error) {
                console.error('[StatusReplyDetector-MAIN] ❌ 初始化失败:', error);
                // 5秒后重试
                setTimeout(() => this.init(), 5000);
            }
        }

        /**
         * 等待 WhatsApp 加载完成
         */
        _waitForWhatsApp() {
            return new Promise((resolve) => {
                const check = () => {
                    // 检查 mEandMe 或 WPP 是否可用
                    if (typeof mEandMe !== 'undefined' && mEandMe?.user) {
                        resolve();
                        return;
                    }
                    if (window.WPP?.whatsapp?.Conn?.me) {
                        resolve();
                        return;
                    }
                    setTimeout(check, 1000);
                };
                check();
            });
        }

        /**
         * 获取当前用户ID
         */
        _getCurrentUserId() {
            try {
                // 方法1: 使用 mEandMe (WhatsAppNew 的方式)
                if (typeof mEandMe !== 'undefined' && mEandMe?._serialized) {
                    return mEandMe._serialized;
                }
                if (typeof mEandMe !== 'undefined' && mEandMe?.user) {
                    return mEandMe.user + '@c.us';
                }
                
                // 方法2: 使用 WPP
                if (window.WPP?.whatsapp?.Conn?.me?._serialized) {
                    return window.WPP.whatsapp.Conn.me._serialized;
                }
                
                // 方法3: 使用 require
                const loadModule = this._loadModule.bind(this);
                const UserPrefs = loadModule('WAWebUserPrefsGeneral');
                if (UserPrefs?.getMeUser) {
                    const me = UserPrefs.getMeUser();
                    if (me?._serialized) return me._serialized;
                }
                
            } catch (e) {
                console.warn('[StatusReplyDetector-MAIN] 获取用户ID失败:', e);
            }
            return null;
        }

        /**
         * 加载 WhatsApp 内部模块
         */
        _loadModule(moduleName) {
            try {
                if (typeof window.require === 'function') {
                    return window.require(moduleName);
                }
            } catch (e) {
                // 静默失败
            }
            return null;
        }

        /**
         * 设置消息监听器
         */
        async _setupMessageListener() {
            try {
                // 方法1: 使用 WPP 的消息监听 (推荐)
                if (window.WPP?.on) {
                    window.WPP.on('chat.new_message', (msg) => {
                        this._handleNewMessage(msg);
                    });
                    console.log('[StatusReplyDetector-MAIN] ✅ 使用 WPP.on 监听消息');
                    return true;
                }

                // 方法2: 监听 MsgCollection.add
                const MsgStore = this._loadModule('WAWebMsgCollection') || 
                                 this._loadModule('WAWebMessageCollection');
                
                if (MsgStore?.MsgCollection?.prototype?.add) {
                    const originalAdd = MsgStore.MsgCollection.prototype.add;
                    const self = this;
                    
                    MsgStore.MsgCollection.prototype.add = function(...args) {
                        const result = originalAdd.apply(this, args);
                        if (args[0]) {
                            self._handleNewMessage(args[0]);
                        }
                        return result;
                    };
                    console.log('[StatusReplyDetector-MAIN] ✅ 使用 MsgCollection.add 监听消息');
                    return true;
                }

                console.log('[StatusReplyDetector-MAIN] ⚠️ 无法设置实时监听，将使用轮询');
                return false;

            } catch (error) {
                console.error('[StatusReplyDetector-MAIN] 设置监听器失败:', error);
                return false;
            }
        }

        /**
         * 启动轮询检查
         */
        _startPolling() {
            if (this.pollingInterval) {
                clearInterval(this.pollingInterval);
            }

            this.pollingInterval = setInterval(async () => {
                await this._checkForNewReplies();
            }, 15000); // 每15秒检查一次

            console.log('[StatusReplyDetector-MAIN] 🔄 轮询检查已启动 (15秒间隔)');
        }

        /**
         * 检查新回复
         */
        async _checkForNewReplies() {
            try {
                const ChatStore = this._loadModule('WAWebChatCollection');
                if (!ChatStore?.ChatCollection) {
                    // 尝试使用 WPP
                    if (window.WPP?.chat?.list) {
                        const chats = await window.WPP.chat.list();
                        for (const chat of chats) {
                            await this._checkChatForReplies(chat);
                        }
                    }
                    return;
                }

                // 获取所有聊天
                const chats = ChatStore.ChatCollection.getModelsArray?.() || 
                              Array.from(ChatStore.ChatCollection.models?.values?.() || []);

                for (const chat of chats) {
                    await this._checkChatForReplies(chat);
                }

            } catch (error) {
                console.error('[StatusReplyDetector-MAIN] 检查新回复失败:', error);
            }
        }

        /**
         * 检查单个聊天中的回复
         */
        async _checkChatForReplies(chat) {
            try {
                const chatId = chat.id?._serialized || chat.id || '';
                
                // 只检查私聊
                if (!chatId.includes('@c.us')) return;
                
                // 跳过自己
                if (chatId === this.currentUserId) return;

                const msgs = chat.msgs?.getModelsArray?.() || 
                             chat.msgs?.models || 
                             Array.from(chat.msgs?.values?.() || []);

                for (const msg of msgs) {
                    // 只检查最近24小时的消息
                    const msgTime = (msg.t || 0) * 1000;
                    if (Date.now() - msgTime > 24 * 60 * 60 * 1000) continue;

                    await this._handleNewMessage(msg);
                }
            } catch (error) {
                // 静默失败
            }
        }

        /**
         * 处理新消息
         */
        async _handleNewMessage(msg) {
            try {
                // 检查是否是状态回复
                if (!this._isStatusReply(msg)) {
                    return;
                }

                // 获取消息ID
                const msgId = msg.id?._serialized || msg.id?.id || String(msg.id);
                
                // 防止重复处理
                if (this.processedMessages.has(msgId)) {
                    return;
                }
                this.processedMessages.add(msgId);

                // 限制缓存大小
                if (this.processedMessages.size > 1000) {
                    const arr = Array.from(this.processedMessages);
                    this.processedMessages = new Set(arr.slice(-500));
                }

                // 提取回复信息
                const replyData = this._extractReplyData(msg);
                if (!replyData) {
                    return;
                }

                console.log('[StatusReplyDetector-MAIN] 📩 检测到状态回复:', replyData);

                // 保存到 localStorage (复刻 WhatsAppNew 的方式)
                await this._saveReplyToStorage(replyData);

                // 通知 content script
                this._notifyContentScript('reply', replyData);

            } catch (error) {
                console.error('[StatusReplyDetector-MAIN] 处理消息失败:', error);
            }
        }

        /**
         * 检查消息是否是状态回复
         */
        _isStatusReply(msg) {
            try {
                // 检查是否引用了 status@broadcast (WhatsAppNew 的方式)
                const quotedRemoteJid = msg.quotedRemoteJid?._serialized || 
                                        msg.quotedMsg?.remoteJid?._serialized ||
                                        msg._data?.quotedRemoteJid;

                if (quotedRemoteJid === 'status@broadcast') {
                    return true;
                }

                // 检查 quotedStanzaID 和 quotedParticipant
                if (msg.quotedStanzaID && msg.quotedParticipant) {
                    const participant = msg.quotedParticipant?._serialized || msg.quotedParticipant;
                    // 检查是否是回复我的状态
                    if (participant === this.currentUserId) {
                        return true;
                    }
                }

                return false;

            } catch (error) {
                return false;
            }
        }

        /**
         * 提取回复数据
         */
        _extractReplyData(msg) {
            try {
                const statusId = msg.quotedStanzaID || msg._data?.quotedStanzaID;
                const fromId = msg.from?._serialized || (msg.from?.user ? msg.from.user + '@c.us' : '');
                const quotedParticipant = msg.quotedParticipant?._serialized || 
                                          msg._data?.quotedParticipant;
                const body = msg.body || msg._data?.body || '';
                const timestamp = (msg.t || msg._data?.t || Date.now() / 1000) * 1000;
                const msgId = msg.id?._serialized || msg.id?.id;

                // 验证是否是回复我的状态
                const isMyStatus = quotedParticipant === this.currentUserId;
                const isFromOther = fromId !== this.currentUserId;

                if (!isMyStatus || !isFromOther) {
                    return null;
                }

                return {
                    statusId: statusId,
                    userId: fromId,
                    replyMessageId: msgId,
                    content: body,
                    timestamp: timestamp,
                    statusAuthor: quotedParticipant,
                    type: 'reply'
                };

            } catch (error) {
                console.error('[StatusReplyDetector-MAIN] 提取回复数据失败:', error);
                return null;
            }
        }

        /**
         * 保存回复到 localStorage (复刻 WhatsAppNew 的方式)
         */
        async _saveReplyToStorage(replyData) {
            try {
                const userId = this.currentUserId?.replace('@c.us', '') || 'default';
                const storageKey = `${userId}_status_engagement`;
                
                // 获取现有数据
                let engagements = [];
                try {
                    const stored = localStorage.getItem(storageKey);
                    if (stored) {
                        engagements = JSON.parse(stored);
                    }
                } catch (e) {
                    engagements = [];
                }

                // 检查是否已存在
                const exists = engagements.some(e => 
                    e.messageId === replyData.statusId && 
                    e.contactId === replyData.userId &&
                    e.subtype === 'reply'
                );

                if (exists) {
                    console.log('[StatusReplyDetector-MAIN] ⏭️ 回复已存在，跳过');
                    return false;
                }

                // 添加新记录 (复刻 WhatsAppNew 的格式)
                const engagement = {
                    id: `engagement_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                    messageId: replyData.statusId,
                    contactId: replyData.userId,
                    subtype: 'reply',
                    timestamp: replyData.timestamp,
                    extra: {
                        content: replyData.content,
                        timestamp: replyData.timestamp,
                        statusAuthor: replyData.statusAuthor,
                        replyMessageId: replyData.replyMessageId,
                        statusId: replyData.statusId
                    }
                };

                engagements.push(engagement);

                // 限制最大记录数
                if (engagements.length > 500) {
                    engagements = engagements.slice(-500);
                }

                // 保存
                localStorage.setItem(storageKey, JSON.stringify(engagements));
                
                console.log('[StatusReplyDetector-MAIN] ✅ 回复已保存到 localStorage');
                return true;

            } catch (error) {
                console.error('[StatusReplyDetector-MAIN] 保存回复失败:', error);
                return false;
            }
        }

        /**
         * 通知 content script
         */
        _notifyContentScript(event, data) {
            window.postMessage({
                type: 'STATUS_REPLY_DETECTED',
                source: 'whatsup-main',
                event: event,
                data: data
            }, '*');
        }

        /**
         * 获取所有回复记录
         */
        getAllReplies() {
            try {
                const userId = this.currentUserId?.replace('@c.us', '') || 'default';
                const storageKey = `${userId}_status_engagement`;
                
                const stored = localStorage.getItem(storageKey);
                if (!stored) return [];
                
                const engagements = JSON.parse(stored);
                return engagements.filter(e => e.subtype === 'reply');
                
            } catch (error) {
                console.error('[StatusReplyDetector-MAIN] 获取回复失败:', error);
                return [];
            }
        }

        /**
         * 获取指定状态的回复统计
         */
        getStatusRepliesStats(statusId) {
            try {
                const replies = this.getAllReplies();
                
                // 标准化 statusId
                const normalizedId = this._normalizeStatusId(statusId);
                
                // 筛选匹配的回复
                const matchedReplies = replies.filter(r => {
                    const msgId = this._normalizeStatusId(r.messageId || '');
                    const extraId = this._normalizeStatusId(r.extra?.statusId || '');
                    return msgId === normalizedId || extraId === normalizedId;
                });

                // 计算统计
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const todayTimestamp = today.getTime();

                const todayReplies = matchedReplies.filter(r => 
                    (r.extra?.timestamp || r.timestamp || 0) >= todayTimestamp
                );

                const uniqueUsers = new Set(matchedReplies.map(r => r.contactId)).size;

                return {
                    total: matchedReplies.length,
                    today: todayReplies.length,
                    uniqueUsers: uniqueUsers,
                    recentReplies: matchedReplies.slice(0, 5).map(r => ({
                        userId: r.contactId,
                        content: r.extra?.content || '',
                        timestamp: r.extra?.timestamp || r.timestamp || 0
                    }))
                };

            } catch (error) {
                console.error('[StatusReplyDetector-MAIN] 获取回复统计失败:', error);
                return { total: 0, today: 0, uniqueUsers: 0, recentReplies: [] };
            }
        }

        /**
         * 标准化 statusId (复刻 WhatsAppNew)
         */
        _normalizeStatusId(id) {
            if (!id) return '';
            if (/^[A-F0-9]{22}$/i.test(id)) return id.toUpperCase();
            const match = id.match(/([A-F0-9]{22})/i);
            return match ? match[1].toUpperCase() : id.toUpperCase();
        }

        /**
         * 停止检测器
         */
        stop() {
            if (this.pollingInterval) {
                clearInterval(this.pollingInterval);
                this.pollingInterval = null;
            }
            this.isInitialized = false;
            console.log('[StatusReplyDetector-MAIN] ⏹️ 检测器已停止');
        }

        /**
         * 手动触发检查
         */
        async manualCheck() {
            console.log('[StatusReplyDetector-MAIN] 🔍 手动检查回复...');
            await this._checkForNewReplies();
        }
    }

    // 创建全局实例
    window.StatusReplyDetectorMain = StatusReplyDetectorMain;
    window.statusReplyDetectorMain = new StatusReplyDetectorMain();

    // 延迟初始化
    setTimeout(() => {
        if (window.statusReplyDetectorMain && !window.statusReplyDetectorMain.isInitialized) {
            window.statusReplyDetectorMain.init().catch(error => {
                console.error('[StatusReplyDetector-MAIN] 自动初始化失败:', error);
            });
        }
    }, 5000);

    console.log('[StatusReplyDetector-MAIN] ✅ 模块已加载');

})(window);
