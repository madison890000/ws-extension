/**
 * 消息监听器
 * 基于 WA-JS 监听 WhatsApp 消息
 * 
 * @module MessageListener
 * @version 1.0.0
 */

(function(window) {
    'use strict';

    /**
     * 消息监听器类
     */
    class MessageListener {
        constructor() {
            this.isListening = false;
            this.eventHandlers = [];
            this.processedMessages = new Set(); // 避免重复处理
            this.onMessageCallback = null;
            this.processingLock = false; // 重入保护锁
        }

        /**
         * 开始监听消息
         * @returns {Promise<boolean>} 是否成功启动
         */
        async start() {
            if (this.isListening) {
                console.log('⚠️ [MessageListener] 监听器已在运行');
                return false;
            }

            try {
                // 检查 WA-JS 是否可用
                if (!window.WPP || !window.WPP.whatsapp || !window.WPP.whatsapp.MsgStore) {
                    throw new Error('WA-JS not available - WPP.whatsapp.MsgStore not found');
                }

                console.log('🚀 [MessageListener] 启动消息监听器...');

                // 监听新消息
                const handler = window.WPP.whatsapp.MsgStore.on('add', (msg) => {
                    this.onMessage(msg);
                });

                this.eventHandlers.push(handler);
                this.isListening = true;

                console.log('✅ [MessageListener] 消息监听器已启动');
                return true;

            } catch (error) {
                console.error('❌ [MessageListener] 启动失败:', error);
                throw error;
            }
        }

        /**
         * 停止监听
         */
        stop() {
            if (!this.isListening) {
                console.log('⚠️ [MessageListener] 监听器未运行');
                return;
            }

            // 移除所有事件监听器
            this.eventHandlers.forEach(handler => {
                if (handler && handler.remove) {
                    handler.remove();
                }
            });

            this.eventHandlers = [];
            this.isListening = false;

            console.log('⏹️ [MessageListener] 消息监听器已停止');
        }

        /**
         * 消息处理回调
         * @param {Object} msg - 原始消息对象
         */
        onMessage(msg) {
            // 重入保护：如果正在处理消息，直接返回
            if (this.processingLock) {
                console.warn('[MessageListener] ⚠️ Skipping message due to processing lock (preventing reentrancy)');
                return;
            }

            try {
                // 设置处理锁
                this.processingLock = true;

                // 基本过滤
                if (!this.shouldProcessMessage(msg)) {
                    return;
                }

                // 避免重复处理
                const messageId = msg.id?.id || msg.id;
                if (this.processedMessages.has(messageId)) {
                    return;
                }

                // 记录已处理的消息
                this.processedMessages.add(messageId);

                // 限制 Set 大小（防止内存泄漏）
                if (this.processedMessages.size > 1000) {
                    const firstItem = this.processedMessages.values().next().value;
                    this.processedMessages.delete(firstItem);
                }

                // 提取消息数据
                const messageData = this.extractMessageData(msg);

                // 触发回调
                if (this.onMessageCallback && typeof this.onMessageCallback === 'function') {
                    this.onMessageCallback(messageData);
                }

            } catch (error) {
                console.error('❌ [MessageListener] 处理消息失败:', error);
            } finally {
                // 确保在任何情况下都释放锁
                this.processingLock = false;
            }
        }

        /**
         * 检查是否应该处理该消息
         * @param {Object} msg - 消息对象
         * @returns {boolean} 是否应该处理
         */
        shouldProcessMessage(msg) {
            // 🔧 修复：安全检查消息属性，避免触发getter递归
            
            // 忽略自己发送的消息（安全访问）
            try {
                const isFromMe = msg.hasOwnProperty('isFromMe') ? msg.isFromMe : false;
                if (isFromMe) {
                    return false;
                }
            } catch (e) {
                // 如果访问失败，默认不是自己发送的
            }

            // 忽略系统通知（安全访问）
            try {
                const isNotification = msg.hasOwnProperty('isNotification') ? msg.isNotification : false;
                if (isNotification) {
                    return false;
                }
            } catch (e) {
                // 如果访问失败，默认不是通知
            }

            // 忽略状态消息
            if (msg.type === 'e2e_notification' || msg.type === 'gp2') {
                return false;
            }

            return true;
        }

        /**
         * 提取消息数据
         * @param {Object} msg - 原始消息对象
         * @returns {Object} 格式化的消息数据
         */
        extractMessageData(msg) {
            try {
                // 安全获取 ID
                const idObj = msg.id || {};
                let remote = idObj.remote || msg.from || '';
                
                // 确保 remote 是字符串（可能是对象）
                if (typeof remote === 'object' && remote !== null) {
                    remote = remote._serialized || remote.user || '';
                }
                if (typeof remote !== 'string') {
                    remote = String(remote || '');
                }
                
                // 🔧 修复：安全判断是否为群组，避免触发getter递归
                let isGroup = remote.includes('@g.us');
                
                // 辅助检查 isGroupMsg 属性（安全访问）
                if (!isGroup) {
                    try {
                        const isGroupMsg = msg.hasOwnProperty('isGroupMsg') ? msg.isGroupMsg : false;
                        if (isGroupMsg === true) {
                            isGroup = true;
                        }
                    } catch (e) {
                        // 如果访问失败，保持原判断
                    }
                }

                // 安全获取 fromMe 属性
                let isFromMe = false;
                try {
                    isFromMe = msg.hasOwnProperty('isFromMe') ? msg.isFromMe : 
                               (idObj.fromMe === true);
                } catch (e) {
                    isFromMe = false;
                }

                // 基本信息
                const messageData = {
                    // 消息ID
                    id: idObj.id || msg.id || null,
                    
                    // 发送者信息
                    from: this.extractUserId(msg.from),
                    fromName: msg.notifyName || msg.pushname || 'Unknown',
                    
                    // 是否自己发送的消息
                    fromMe: isFromMe,
                    
                    // 聊天ID
                    chatId: remote ? remote.split('@')[0] : 'Unknown',
                    
                    // 消息类型
                    type: msg.type || 'chat',
                    
                    // 是否群组消息
                    isGroup: isGroup,
                    
                    // 消息内容
                    body: msg.body || '',
                    
                    // 时间戳
                    timestamp: msg.t ? msg.t * 1000 : Date.now(),
                    
                    // 引用消息 (只提取基本信息，避免循环引用)
                    quotedMsg: msg.quotedMsg ? {
                        id: msg.quotedMsg.id,
                        body: msg.quotedMsg.body,
                        type: msg.quotedMsg.type
                    } : null,
                    
                    // @提到的用户
                    mentionedJidList: msg.mentionedJidList || [],
                    
                    // 是否转发消息（安全访问）
                    isForwarded: (() => {
                        try {
                            return msg.hasOwnProperty('isForwarded') ? msg.isForwarded : false;
                        } catch (e) {
                            return false;
                        }
                    })(),
                    
                    // 媒体信息（安全访问）
                    hasMedia: (() => {
                        try {
                            return msg.hasOwnProperty('hasMedia') ? msg.hasMedia : false;
                        } catch (e) {
                            return false;
                        }
                    })(),
                    mediaType: msg.type,
                    
                    // 移除 _raw，因为它包含循环引用和危险的 getter
                    _raw: null 
                };

                // 群组信息 (尝试安全获取)
                if (messageData.isGroup) {
                    try {
                        // 不要直接访问 msg.chat，因为它可能会触发 getChat() 从而导致死循环
                        // 只有当 msg.chat 已经存在且是一个简单的对象时才使用
                        if (msg.chat && typeof msg.chat === 'object') {
                            messageData.groupName = msg.chat.name || msg.chat.subject || 'Unknown Group';
                        } else {
                            messageData.groupName = 'Unknown Group';
                        }
                        messageData.groupId = messageData.chatId;
                    } catch (e) {
                        messageData.groupName = 'Unknown Group';
                    }
                }

                return messageData;

            } catch (error) {
                console.error('❌ [MessageListener] 提取消息数据失败:', error);
                return {
                    id: null,
                    from: 'Unknown',
                    fromName: 'Unknown',
                    chatId: 'Unknown',
                    type: 'unknown',
                    isGroup: false,
                    body: '',
                    timestamp: Date.now(),
                    _raw: null
                };
            }
        }

        /**
         * 提取用户ID
         * @param {Object|string} from - 发送者信息
         * @returns {string} 用户ID
         */
        extractUserId(from) {
            if (!from) return 'Unknown';
            
            if (typeof from === 'string') {
                return from;
            }
            
            if (from.user) {
                return from.user;
            }
            
            if (from._serialized) {
                return from._serialized.split('@')[0];
            }
            
            return 'Unknown';
        }

        /**
         * 提取聊天ID
         * @param {Object} msg - 消息对象
         * @returns {string} 聊天ID
         */
        extractChatId(msg) {
            try {
                // 尝试多种方式获取 chatId
                if (msg.chatId) {
                    if (typeof msg.chatId === 'string') {
                        return msg.chatId;
                    }
                    if (msg.chatId.user) {
                        return msg.chatId.user;
                    }
                    if (msg.chatId._serialized) {
                        return msg.chatId._serialized.split('@')[0];
                    }
                }
                
                if (msg.from) {
                    if (typeof msg.from === 'string') {
                        return msg.from.split('@')[0];
                    }
                    if (msg.from.user) {
                        return msg.from.user;
                    }
                }
                
                return 'Unknown';
            } catch (error) {
                console.error('❌ [MessageListener] 提取chatId失败:', error);
                return 'Unknown';
            }
        }

        /**
         * 设置消息回调
         * @param {Function} callback - 回调函数
         */
        setOnMessageCallback(callback) {
            if (typeof callback !== 'function') {
                throw new Error('Callback must be a function');
            }
            
            this.onMessageCallback = callback;
            console.log('✅ [MessageListener] 消息回调已设置');
        }

        /**
         * 获取监听状态
         * @returns {Object} 状态信息
         */
        getStatus() {
            return {
                isListening: this.isListening,
                processedCount: this.processedMessages.size,
                hasCallback: !!this.onMessageCallback
            };
        }

        /**
         * 清理资源
         */
        cleanup() {
            this.stop();
            this.processedMessages.clear();
            this.onMessageCallback = null;
            
            console.log('✅ [MessageListener] 资源已清理');
        }
    }

    // 暴露到全局
    window.MessageListener = MessageListener;
    
    console.log('✅ [MessageListener] 消息监听器模块已加载');

})(window);

