/**
 * 消息群发 - 页面上下文处理器
 * 此脚本运行在页面上下文中，可以访问 window.Store
 * 监听来自 Content Script 的发送请求，并在页面上下文中执行
 * 
 * 版本: 2.0
 * 更新: 2025-01-01
 * 改进: 集成简化版发送引擎，移除所有hack和拦截器
 */

(function() {
    'use strict';
    
    console.log('[MessageBroadcast-PageHandler] 🚀 初始化页面上下文处理器...');
    
    // ========================================
    // 等待函数
    // ========================================
    
    function waitForStore() {
        return new Promise((resolve) => {
            if (window.Store && window.Store.Chat) {
                resolve();
                return;
            }
            
            let attempts = 0;
            const maxAttempts = 100;
            const check = setInterval(() => {
                attempts++;
                if (window.Store && window.Store.Chat) {
                    clearInterval(check);
                    resolve();
                } else if (attempts >= maxAttempts) {
                    clearInterval(check);
                    resolve();
                }
            }, 100);
        });
    }
    
    async function waitForRequire() {
        if (typeof window.require === 'function') {
            return true;
        }
        
        return new Promise((resolve) => {
            let attempts = 0;
            const maxAttempts = 100;
            const check = setInterval(() => {
                attempts++;
                if (typeof window.require === 'function') {
                    clearInterval(check);
                    resolve(true);
                } else if (attempts >= maxAttempts) {
                    clearInterval(check);
                    resolve(false);
                }
            }, 100);
        });
    }
    
    async function waitForWUPE() {
        if (window.WUPE) {
            return true;
        }
        
        return new Promise((resolve) => {
            let attempts = 0;
            const maxAttempts = 100;
            const check = setInterval(() => {
                attempts++;
                if (window.WUPE) {
                    clearInterval(check);
                    resolve(true);
                } else if (attempts >= maxAttempts) {
                    clearInterval(check);
                    resolve(false);
                }
            }, 100);
        });
    }
    
    // ========================================
    // 简化版发送引擎
    // ========================================
    
    class SimpleSendEngine {
        constructor() {
            this.isReady = false;
        }

        async init() {
            try {
                console.log('[SendEngine] 🔄 初始化发送引擎...');

                // 验证基础环境
                if (!window.Store || !window.Store.Chat) {
                    throw new Error('window.Store 不可用');
                }

                // 获取发送函数
                const SendMsgChatAction = window.require('WAWebSendMsgChatAction');
                if (SendMsgChatAction && SendMsgChatAction.addAndSendMsgToChat) {
                    this.addAndSendMsgToChat = SendMsgChatAction.addAndSendMsgToChat;
                    console.log('[SendEngine] ✅ addAndSendMsgToChat 已加载');
                } else {
                    throw new Error('addAndSendMsgToChat 不可用');
                }

                // 获取当前用户
                try {
                    const UserPrefs = window.require('WAWebUserPrefsMeUser');
                    this.getUserWid = () => UserPrefs.getMaybeMePnUser();
                } catch (e) {
                    this.getUserWid = () => window.Store.Conn?.wid || window.Store.Msg?.me;
                }

                // 🆕 获取 Ephemeral 字段函数（修复数据库错误）
                // 不需要加载，直接在 createMessageData 中处理
                console.log('[SendEngine] ℹ️ Ephemeral 字段将从 chat 对象直接读取');

                this.isReady = true;
                console.log('[SendEngine] ✅ 发送引擎初始化成功');
            } catch (error) {
                console.error('[SendEngine] ❌ 初始化失败:', error);
                throw error;
            }
        }

        normalizeId(id) {
            if (!id) throw new Error('ID不能为空');
            
            // 如果已经是 Wid 对象，直接返回
            if (typeof id === 'object' && id._serialized) {
                return id;
            }
            
            // 如果是字符串，转换为 Wid 对象
            if (typeof id === 'string') {
                let idStr = id;
                // 如果没有 @，默认添加 @c.us
                if (!idStr.includes('@')) {
                    idStr = `${idStr}@c.us`;
                }
                
                // 尝试使用 WidFactory 创建 Wid 对象
                try {
                    if (window.Store && window.Store.WidFactory) {
                        const createWid = window.Store.WidFactory.createWid || 
                                         window.Store.WidFactory.createWidFromStoreObject;
                        if (typeof createWid === 'function') {
                            return createWid(idStr);
                        }
                    }
                } catch (e) {
                    console.warn('[SendEngine] 创建 Wid 对象失败，使用字符串:', e.message);
                }
                
                // 降级：返回字符串
                return idStr;
            }
            
            return String(id);
        }

        async findChat(chatId) {
            const normalizedId = this.normalizeId(chatId);
            
            // 方法1: 使用原生 findChat 函数（推荐，支持 @lid）
            try {
                const FindChatModule = window.require('WAWebFindChat');
                if (FindChatModule && typeof FindChatModule.findChat === 'function') {
                    const chat = await FindChatModule.findChat(normalizedId, 'createChat');
                    if (chat) {
                        console.log('[SendEngine] ✅ 通过 findChat 找到聊天:', chat.id._serialized);
                        return chat;
                    }
                }
            } catch (e) {
                console.warn('[SendEngine] findChat 方法失败:', e.message);
            }
            
            // 方法2: 使用 getExisting 函数
            try {
                const GetExistingModule = window.require('WAWebGetExisting');
                if (GetExistingModule && typeof GetExistingModule.getExisting === 'function') {
                    const chat = await GetExistingModule.getExisting(normalizedId);
                    if (chat) {
                        console.log('[SendEngine] ✅ 通过 getExisting 找到聊天:', chat.id._serialized);
                        return chat;
                    }
                }
            } catch (e) {
                console.warn('[SendEngine] getExisting 方法失败:', e.message);
            }
            
            // 方法3: 直接从 Store.Chat 获取（降级方案）
            let chat = window.Store.Chat.get(normalizedId);
            if (chat) {
                console.log('[SendEngine] ✅ 从 Store.Chat 找到聊天:', chat.id._serialized);
                return chat;
            }

            console.error('[SendEngine] ❌ 聊天不存在:', normalizedId);
            console.error('[SendEngine] ℹ️ Store.Chat 中的聊天数量:', window.Store.Chat.getModelsArray().length);
            throw new Error(`聊天不存在: ${chatId}`);
        }

        async generateMessageId() {
            // 方法1: 尝试使用 Store.Msg.newId（最可靠）
            try {
                if (window.Store && window.Store.Msg && typeof window.Store.Msg.newId === 'function') {
                    const id = await Promise.resolve(window.Store.Msg.newId());
                    return id;
                }
            } catch (e) {
                // 继续尝试其他方法
            }
            
            // 方法2: 尝试使用 WUPE API（如果已加载）
            try {
                if (window.WUPE && window.WUPE.MsgKey && typeof window.WUPE.MsgKey.newId === 'function') {
                    const id = await window.WUPE.MsgKey.newId();
                    return id;
                }
            } catch (e) {
                // 继续使用降级方案
            }
            
            // 方法3: 降级方案 - 使用标准格式生成（20位大写字母+数字）
            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
            let id = '3EB0';
            for (let i = 0; i < 16; i++) {
                id += chars.charAt(Math.floor(Math.random() * chars.length));
            }
            return id;
        }

        async createMessageIdObject(chat) {
            const currentUser = this.getUserWid();
            if (!currentUser) throw new Error('无法获取当前用户');

            const messageId = await this.generateMessageId();
            const chatId = chat.id || chat;
            
            const msgIdObj = {
                fromMe: true,
                remote: chatId,
                id: messageId,
                _serialized: `true_${this.normalizeId(chatId)}_${messageId}`,
                toString: function() { return this._serialized; }
            };

            if (chatId._serialized && chatId._serialized.endsWith('@g.us')) {
                msgIdObj.participant = currentUser;
            }

            return msgIdObj;
        }

        async createMessageData(chat, message) {
            const currentUser = this.getUserWid();
            if (!currentUser) throw new Error('无法获取当前用户');

            const msgId = await this.createMessageIdObject(chat);
            const timestamp = Math.floor(Date.now() / 1000);

            // 🆕 获取 Ephemeral 字段（修复数据库错误的关键）
            // 直接从 chat 对象读取，避免调用可能不存在的模块
            let ephemeralFields = {};
            
            if (chat.ephemeralDuration !== undefined && chat.ephemeralDuration !== null) {
                ephemeralFields.ephemeralDuration = chat.ephemeralDuration;
            }
            
            if (chat.ephemeralSettingTimestamp !== undefined && chat.ephemeralSettingTimestamp !== null) {
                ephemeralFields.ephemeralSettingTimestamp = chat.ephemeralSettingTimestamp;
            }
            
            if (chat.disappearingModeInitiator !== undefined && chat.disappearingModeInitiator !== null) {
                ephemeralFields.disappearingModeInitiator = chat.disappearingModeInitiator;
            }
            
            if (Object.keys(ephemeralFields).length > 0) {
                console.log('[SendEngine] ✅ 从 chat 对象读取 Ephemeral 字段:', Object.keys(ephemeralFields));
            }

            return {
                id: msgId,
                from: currentUser,
                to: chat.id,
                body: message,
                type: 'chat',
                t: timestamp,
                self: 'out',
                isNewMsg: true,
                local: true,
                ack: 0,
                ...ephemeralFields, // 🆕 添加临时消息相关字段
            };
        }

        async sendTextMessage(chatId, message, options = {}) {
            try {
                // 🆕 优先尝试使用最新的 WA-JS API（更稳定）
                if (window.WPP?.chat?.sendTextMessage) {
                    console.log('[SendEngine] 🚀 使用最新 WA-JS API 发送消息...');
                    
                    try {
                        const sendOptions = {
                            createChat: true,     // 自动创建聊天
                            waitForAck: options.waitForAck !== false  // 等待确认
                        };
                        
                        const result = await window.WPP.chat.sendTextMessage(chatId, message, sendOptions);
                        console.log('[SendEngine] ✅ WA-JS API 发送成功!');
                        
                        return {
                            success: true,
                            messageId: result.id || result._serialized,
                            ack: result.ack || 1,
                            timestamp: result.t || Date.now(),
                            method: 'wa-js-api'
                        };
                    } catch (waJsError) {
                        console.warn('[SendEngine] ⚠️ WA-JS API 发送失败，降级到原生方法:', waJsError.message);
                        // 继续使用原生方法
                    }
                }
                
                // 降级：使用原生发送方法
                console.log('[SendEngine] 🔄 使用原生发送方法...');
                const chat = await this.findChat(chatId);
                const msgData = await this.createMessageData(chat, message);
                
                console.log('[SendEngine] 📋 消息数据:', {
                    id: msgData.id?._serialized || msgData.id,
                    type: msgData.type,
                    hasEphemeralFields: !!(msgData.ephemeralDuration || msgData.ephemeralSettingTimestamp)
                });
                const result = await this.addAndSendMsgToChat(chat, msgData);
                
                const [messagePromise, sendResultPromise] = result;
                
                if (options.waitForAck !== false) {
                    const sentMessage = await messagePromise;
                    const sendResult = await sendResultPromise;
                    
                    console.log('[SendEngine] ✅ 发送成功! ACK:', sentMessage.ack);
                    
                    return {
                        success: true,
                        messageId: sentMessage.id?.toString() || msgData.id._serialized,
                        ack: sentMessage.ack,
                        sendResult: sendResult,
                        timestamp: sentMessage.t,
                    };
                } else {
                    return {
                        success: true,
                        messageId: msgData.id._serialized,
                        ack: 0,
                        timestamp: msgData.t,
                    };
                }
            } catch (error) {
                console.error('[SendEngine] ❌ 发送失败:', error);
                return {
                    success: false,
                    error: error.message || '发送失败',
                    errorStack: error.stack,
                };
            }
        }
    }

    // ========================================
    // 全局发送引擎实例
    // ========================================
    
    let globalSendEngine = null;

    async function ensureSendEngine() {
        if (!globalSendEngine) {
            globalSendEngine = new SimpleSendEngine();
            await globalSendEngine.init();
        }
        return globalSendEngine;
    }

    // ========================================
    // 发送消息核心函数
    // ========================================
    
    async function sendMessageInPageContext(recipientId, message, config) {
        console.log('[PageHandler] 📤 发送消息');
        console.log('[PageHandler]   收件人:', recipientId);
        console.log('[PageHandler]   消息:', message.substring(0, 50) + '...');
        
        try {
            // 使用简化版引擎发送
            const engine = await ensureSendEngine();
            const result = await engine.sendTextMessage(recipientId, message, {
                waitForAck: true
            });
            
            if (result.success) {
                console.log('[PageHandler] ✅ 发送成功!');
                console.log('[PageHandler]   消息ID:', result.messageId);
                console.log('[PageHandler]   ACK:', result.ack);
                return {
                    success: true,
                    messageId: result.messageId,
                    ack: result.ack
                };
            } else {
                console.error('[PageHandler] ❌ 发送失败:', result.error);
                throw new Error(result.error);
            }
        } catch (error) {
            console.error('[PageHandler] ❌ 异常:', error);
            throw error;
        }
    }
    
    // ========================================
    // 监听器设置
    // ========================================
    
    async function setupListener() {
        // 等待环境就绪
        console.log('[MessageBroadcast-PageHandler] 🔄 等待环境就绪...');
        await waitForStore();
        await waitForRequire();
        await waitForWUPE();
        
        console.log('[MessageBroadcast-PageHandler] ✅ 环境就绪，开始监听发送请求');
        console.log('[MessageBroadcast-PageHandler]   window.Store:', !!window.Store);
        console.log('[MessageBroadcast-PageHandler]   window.require:', typeof window.require);
        console.log('[MessageBroadcast-PageHandler]   window.WUPE:', !!window.WUPE);
        
        // 监听发送请求
        window.addEventListener('MessageBroadcastRequest', async function(event) {
            console.log('[PageHandler] 📨 收到发送请求:', event.detail);
            
            const { requestId, recipientId, message, config } = event.detail;
            
            try {
                // 在页面上下文中执行发送
                const result = await sendMessageInPageContext(recipientId, message, config);
                
                // 发送成功响应
                window.dispatchEvent(new CustomEvent('MessageBroadcastResponse', {
                    detail: {
                        requestId: requestId,
                        success: result.success,
                        error: result.error,
                        messageId: result.messageId,
                        timestamp: Date.now()
                    }
                }));
                
                console.log('[PageHandler] 📤 已发送响应');
                
            } catch (error) {
                console.error('[PageHandler] ❌ 处理请求失败:', error);
                
                // 发送错误响应
                window.dispatchEvent(new CustomEvent('MessageBroadcastResponse', {
                    detail: {
                        requestId: requestId,
                        success: false,
                        error: error.message,
                        timestamp: Date.now()
                    }
                }));
            }
        });
        
        console.log('[MessageBroadcast-PageHandler] ✅ 监听器已启动');
    }
    
    // ========================================
    // 暴露 SimpleSendEngine 到全局
    // ========================================
    
    // 创建全局实例
    window.SimpleSendEngine = SimpleSendEngine;
    window.globalSendEngine = new SimpleSendEngine();
    
    console.log('[MessageBroadcast-PageHandler] ✅ SimpleSendEngine 已暴露到全局');
    console.log('[MessageBroadcast-PageHandler] 💡 使用 window.globalSendEngine 访问实例');
    
    // ========================================
    // 启动
    // ========================================
    
    setupListener().catch(error => {
        console.error('[MessageBroadcast-PageHandler] ❌ 初始化失败:', error);
    });
    
})();
