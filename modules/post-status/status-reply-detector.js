/**
 * StatusReplyDetector - 状态回复检测器
 * 
 * 复刻自 WhatsAppNew 的实时回复监听机制
 * 功能:
 * - 监听 status@broadcast 的回复消息
 * - 自动记录互动到数据库
 * - 触发 UI 更新
 * 
 * **Feature: status-feature-optimization**
 */

(function(window) {
    'use strict';

    class StatusReplyDetector {
        constructor() {
            this.isInitialized = false;
            this.listeners = new Set();
            this.processedMessages = new Set(); // 防止重复处理
            this.messageHandler = null;
            this.currentUserId = null;
        }

        /**
         * 初始化检测器
         */
        async init() {
            if (this.isInitialized) {
                console.log('[StatusReplyDetector] 已初始化，跳过');
                return;
            }

            try {
                console.log('[StatusReplyDetector] 初始化中...');

                // 获取当前用户ID
                this.currentUserId = this._getCurrentUserId();
                if (!this.currentUserId) {
                    console.warn('[StatusReplyDetector] ⚠️ 无法获取当前用户ID');
                }

                // 设置消息监听
                await this._setupMessageListener();

                this.isInitialized = true;
                console.log('[StatusReplyDetector] ✅ 初始化完成');

            } catch (error) {
                console.error('[StatusReplyDetector] ❌ 初始化失败:', error);
                throw error;
            }
        }

        /**
         * 获取当前用户ID
         */
        _getCurrentUserId() {
            try {
                if (typeof mEandMe !== 'undefined' && mEandMe?._serialized) {
                    return mEandMe._serialized;
                }
                if (typeof mEandMe !== 'undefined' && mEandMe?.user) {
                    return mEandMe.user + '@c.us';
                }
                // 尝试从 WPP 获取
                if (window.WPP?.whatsapp?.Conn?.me?._serialized) {
                    return window.WPP.whatsapp.Conn.me._serialized;
                }
            } catch (e) {
                console.warn('[StatusReplyDetector] 获取用户ID失败:', e);
            }
            return null;
        }

        /**
         * 设置消息监听器
         */
        async _setupMessageListener() {
            try {
                // 方法1: 使用 WPP 的消息监听
                if (window.WPP?.on) {
                    window.WPP.on('chat.new_message', (msg) => {
                        this._handleNewMessage(msg);
                    });
                    console.log('[StatusReplyDetector] ✅ 使用 WPP.on 监听消息');
                    return;
                }

                // 方法2: 使用 WhatsApp 内部模块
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

                const MsgStore = loadModule('WAWebMsgCollection') || 
                                 loadModule('WAWebMessageCollection');
                
                if (MsgStore?.MsgCollection) {
                    // 监听消息集合变化
                    const originalAdd = MsgStore.MsgCollection.prototype.add;
                    if (originalAdd) {
                        MsgStore.MsgCollection.prototype.add = function(...args) {
                            const result = originalAdd.apply(this, args);
                            if (args[0]) {
                                window.statusReplyDetector?._handleNewMessage(args[0]);
                            }
                            return result;
                        };
                        console.log('[StatusReplyDetector] ✅ 使用 MsgCollection.add 监听消息');
                        return;
                    }
                }

                // 方法3: 轮询检查新消息（备用方案）
                console.log('[StatusReplyDetector] ⚠️ 使用轮询方式检查回复');
                this._startPolling();

            } catch (error) {
                console.error('[StatusReplyDetector] 设置监听器失败:', error);
                // 使用轮询作为备用
                this._startPolling();
            }
        }

        /**
         * 启动轮询检查
         */
        _startPolling() {
            if (this.pollingInterval) {
                clearInterval(this.pollingInterval);
            }

            this.lastCheckedTime = Date.now();

            this.pollingInterval = setInterval(async () => {
                await this._checkForNewReplies();
            }, 10000); // 每10秒检查一次

            console.log('[StatusReplyDetector] 🔄 轮询检查已启动');
        }

        /**
         * 检查新回复
         */
        async _checkForNewReplies() {
            try {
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

                const ChatStore = loadModule('WAWebChatCollection');
                if (!ChatStore?.ChatCollection) return;

                // 获取所有聊天
                const chats = ChatStore.ChatCollection.getModelsArray?.() || 
                              Array.from(ChatStore.ChatCollection.models?.values?.() || []);

                for (const chat of chats) {
                    // 只检查私聊
                    if (!chat.id?._serialized?.includes('@c.us')) continue;

                    const msgs = chat.msgs?.getModelsArray?.() || 
                                 Array.from(chat.msgs?.models?.values?.() || []);

                    for (const msg of msgs) {
                        // 检查是否是状态回复
                        if (this._isStatusReply(msg)) {
                            await this._handleNewMessage(msg);
                        }
                    }
                }

            } catch (error) {
                console.error('[StatusReplyDetector] 检查新回复失败:', error);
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

                console.log('[StatusReplyDetector] 📩 检测到状态回复:', replyData);

                // 保存到数据库
                await this._saveReplyToDatabase(replyData);

                // 通知监听器
                this._notifyListeners('reply', replyData);

            } catch (error) {
                console.error('[StatusReplyDetector] 处理消息失败:', error);
            }
        }

        /**
         * 检查消息是否是状态回复
         */
        _isStatusReply(msg) {
            try {
                // 检查是否引用了 status@broadcast
                const quotedRemoteJid = msg.quotedRemoteJid?._serialized || 
                                        msg.quotedMsg?.remoteJid?._serialized ||
                                        msg._data?.quotedRemoteJid;

                if (quotedRemoteJid === 'status@broadcast') {
                    return true;
                }

                // 检查 quotedStanzaID 是否存在（状态回复特征）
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
                const fromId = msg.from?._serialized || msg.from?.user + '@c.us';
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
                console.error('[StatusReplyDetector] 提取回复数据失败:', error);
                return null;
            }
        }

        /**
         * 保存回复到数据库
         */
        async _saveReplyToDatabase(replyData) {
            try {
                if (!window.postStatusDB) {
                    console.warn('[StatusReplyDetector] postStatusDB 不可用');
                    return false;
                }

                const result = await window.postStatusDB.trackEngagement({
                    statusId: replyData.statusId,
                    userId: replyData.userId,
                    type: 'reply',
                    content: replyData.content,
                    timestamp: replyData.timestamp,
                    replyMessageId: replyData.replyMessageId,
                    extra: {
                        statusAuthor: replyData.statusAuthor,
                        content: replyData.content
                    }
                });

                if (result.success) {
                    console.log('[StatusReplyDetector] ✅ 回复已保存到数据库');
                    return true;
                } else {
                    console.log('[StatusReplyDetector] ⏭️ 回复已存在，跳过');
                    return false;
                }

            } catch (error) {
                console.error('[StatusReplyDetector] 保存回复失败:', error);
                return false;
            }
        }

        /**
         * 添加监听器
         */
        addListener(callback) {
            this.listeners.add(callback);
        }

        /**
         * 移除监听器
         */
        removeListener(callback) {
            this.listeners.delete(callback);
        }

        /**
         * 通知所有监听器
         */
        _notifyListeners(event, data) {
            for (const listener of this.listeners) {
                try {
                    listener(event, data);
                } catch (error) {
                    console.error('[StatusReplyDetector] 监听器执行失败:', error);
                }
            }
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
            console.log('[StatusReplyDetector] ⏹️ 检测器已停止');
        }

        /**
         * 手动触发检查
         */
        async manualCheck() {
            console.log('[StatusReplyDetector] 🔍 手动检查回复...');
            await this._checkForNewReplies();
        }
    }

    // 导出到全局
    window.StatusReplyDetector = StatusReplyDetector;

    // 创建全局实例
    window.statusReplyDetector = new StatusReplyDetector();

    // 延迟初始化
    setTimeout(() => {
        if (window.statusReplyDetector && !window.statusReplyDetector.isInitialized) {
            window.statusReplyDetector.init().catch(error => {
                console.error('[StatusReplyDetector] 自动初始化失败:', error);
            });
        }
    }, 3000);

    console.log('[StatusReplyDetector] ✅ 模块已加载');

})(window);
