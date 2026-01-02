/**
 * WUPE Page Context Script
 * 运行在页面上下文中，可以直接访问 WhatsApp 内部 API
 * 
 * 这是关键：必须在页面上下文运行才能访问 window.Store 和 window.require
 */

(function() {
    'use strict';
    
    console.log('[WUPE-Page] 🚀 页面上下文脚本初始化...');
    
    /**
     * 等待 WhatsApp Store 准备就绪
     */
    function waitForStore() {
        return new Promise((resolve) => {
            let attempts = 0;
            const maxAttempts = 50; // 最多等待5秒
            
            const check = () => {
                attempts++;
                
                if (window.Store && window.Store.Chat) {
                    console.log('[WUPE-Page] ✅ Store 已就绪');
                    resolve();
                } else if (attempts >= maxAttempts) {
                    console.error('[WUPE-Page] ❌ Store 加载超时');
                    resolve(); // 即使超时也继续，使用降级方案
                } else {
                    setTimeout(check, 100);
                }
            };
            
            check();
        });
    }
    
    /**
     * 从真实消息克隆结构
     */
    function getReferenceMessage(chat) {
        try {
            // 从当前聊天获取参考消息
            if (chat.msgs && chat.msgs.length > 0) {
                const lastMsg = chat.msgs.last();
                if (lastMsg) {
                    return lastMsg;
                }
            }
            
            // 从其他聊天获取
            const chats = window.Store.Chat.getModelsArray();
            for (const c of chats) {
                if (c.msgs && c.msgs.length > 0) {
                    const msg = c.msgs.last();
                    if (msg && msg.self === 'out') {
                        return msg;
                    }
                }
            }
        } catch (e) {
            console.warn('[WUPE-Page] 获取参考消息失败:', e.message);
        }
        
        return null;
    }
    
    /**
     * 获取当前用户ID（修复版 - 使用正确的方法名）
     */
    function getCurrentUserId() {
        // 使用全局缓存
        if (window._wupeCurrentUserCache && window._wupeCurrentUserCache._serialized) {
            return window._wupeCurrentUserCache;
        }
        
        // 方法1: 从 require 获取（最优先 - 诊断验证成功）
        try {
            if (typeof window.require === 'function') {
                const UserPrefs = window.require('WAWebUserPrefsMeUser');
                if (UserPrefs) {
                    // ✅ 新版 API: getMaybeMePnUser
                    if (typeof UserPrefs.getMaybeMePnUser === 'function') {
                        const me = UserPrefs.getMaybeMePnUser();
                        if (me && me._serialized) {
                            window._wupeCurrentUserCache = me;  // 缓存
                            return me;
                        }
                    }
                    // 旧版 API: getMaybeMeUser（备用）
                    if (typeof UserPrefs.getMaybeMeUser === 'function') {
                        const me = UserPrefs.getMaybeMeUser();
                        if (me && me._serialized) {
                            window._wupeCurrentUserCache = me;  // 缓存
                            return me;
                        }
                    }
                }
            }
        } catch (e) {}
        
        // 方法2: 从消息历史
        try {
            const chats = window.Store.Chat.getModelsArray();
            for (const chat of chats) {
                if (chat.msgs && chat.msgs.length > 0) {
                    const msgs = chat.msgs.getModelsArray ? 
                                chat.msgs.getModelsArray() : 
                                Array.from(chat.msgs.models || chat.msgs);
                    for (let i = msgs.length - 1; i >= 0; i--) {
                        const msg = msgs[i];
                        if (msg && (msg.self === 'out' || msg.fromMe) && msg.from && msg.from._serialized) {
                            window._wupeCurrentUserCache = msg.from;  // 缓存
                            return msg.from;
                        }
                    }
                }
            }
        } catch (e) {}
        
        // 方法3: Store.Conn（旧版可能有）
        if (window.Store?.Conn?.wid) {
            window._wupeCurrentUserCache = window.Store.Conn.wid;
            return window.Store.Conn.wid;
        }
        
        // 方法4: Store.Me（旧版可能有）
        if (window.Store?.Me?.wid) {
            window._wupeCurrentUserCache = window.Store.Me.wid;
            return window.Store.Me.wid;
        }
        
        return null;
    }
    
    // 等待 Store 就绪后初始化
    waitForStore().then(() => {
        console.log('[WUPE-Page] 初始化 WUPE API...');
        
        // 创建 WUPE 命名空间
        window.WUPE = window.WUPE || {};
        window.WUPE.chat = window.WUPE.chat || {};
        
        /**
         * 发送文本消息 - 核心方法
         * @param {string} chatId - 聊天ID (例如: "85264391531@c.us")
         * @param {string} messageText - 消息文本
         * @param {object} options - 可选参数
         * @returns {Promise<object>} 发送结果
         */
        window.WUPE.chat.stm = async function(chatId, messageText, options = {}) {
            try {
                console.log('[WUPE.chat.stm] 📤 发送消息');
                console.log('[WUPE.chat.stm]   收件人:', chatId);
                console.log('[WUPE.chat.stm]   消息:', messageText.substring(0, 50) + (messageText.length > 50 ? '...' : ''));
                
                // 1. 获取聊天对象
                const chat = window.Store.Chat.get(chatId);
                if (!chat) {
                    console.error('[WUPE.chat.stm] ❌ 聊天不存在:', chatId);
                    return { success: false, error: 'Chat not found' };
                }
                
                console.log('[WUPE.chat.stm] ✓ 找到聊天:', chat.formattedTitle || chat.name);
                
                // 2. 获取发送模块
                const SendMsgChatAction = window.require('WAWebSendMsgChatAction');
                if (!SendMsgChatAction) {
                    console.error('[WUPE.chat.stm] ❌ SendMsgChatAction 模块不可用');
                    return { success: false, error: 'Send module not available' };
                }
                
                // 3. 获取参考消息
                const refMsg = getReferenceMessage(chat);
                
                // 4. 创建消息对象
                let messageData;
                
                if (refMsg) {
                    // 基于参考消息创建（最安全的方式）
                    console.log('[WUPE.chat.stm] ✓ 基于参考消息创建');
                    
                    messageData = {
                        body: messageText,
                        type: 'chat',
                        t: Math.ceil(Date.now() / 1000),
                        ...options
                    };
                    
                    // 如果参考消息有完整的 id 结构，复制它
                    if (refMsg.id && typeof refMsg.id === 'object' && refMsg.id.remote) {
                        messageData.id = {
                            fromMe: true,
                            remote: chat.id,
                            id: 'WUPE' + Date.now().toString(36).toUpperCase(),
                            _serialized: `true_${chat.id._serialized}_WUPE${Date.now().toString(36).toUpperCase()}`
                        };
                        
                        const myWid = getCurrentUserId();
                        if (myWid) {
                            messageData.from = myWid;
                            messageData.to = chat.id;
                            messageData.self = 'out';
                        }
                    }
                } else {
                    // 简化版本
                    console.log('[WUPE.chat.stm] ⚠️ 使用简化版本');
                    messageData = {
                        body: messageText,
                        type: 'chat'
                    };
                }
                
                // 5. 发送消息
                console.log('[WUPE.chat.stm] 🎯 发送中...');
                
                const result = await SendMsgChatAction.addAndSendMsgToChat(
                    chat,
                    messageData,
                    undefined
                );
                
                console.log('[WUPE.chat.stm] ✅ 发送成功！');
                
                return {
                    success: true,
                    method: 'addAndSendMsgToChat',
                    result: result
                };
                
            } catch (error) {
                console.error('[WUPE.chat.stm] ❌ 发送失败:', error);
                return {
                    success: false,
                    error: error.message,
                    stack: error.stack
                };
            }
        };
        
        /**
         * 发送文件消息
         * @param {string} chatId - 聊天ID
         * @param {File} file - 文件对象
         * @param {object} options - 选项 {caption, type}
         * @returns {Promise<object>}
         */
        window.WUPE.chat.sfm = async function(chatId, file, options = {}) {
            try {
                console.log('[WUPE.chat.sfm] 📎 发送文件');
                console.log('[WUPE.chat.sfm]   收件人:', chatId);
                console.log('[WUPE.chat.sfm]   文件:', file.name);
                
                const chat = window.Store.Chat.get(chatId);
                if (!chat) {
                    return { success: false, error: 'Chat not found' };
                }
                
                // 使用 WhatsApp 的文件发送方法
                // 这部分可能需要根据实际情况调整
                console.log('[WUPE.chat.sfm] 文件发送功能待实现');
                
                return {
                    success: false,
                    error: 'File sending not implemented yet'
                };
                
            } catch (error) {
                console.error('[WUPE.chat.sfm] ❌ 失败:', error);
                return {
                    success: false,
                    error: error.message
                };
            }
        };
        
        // 扩展其他 WUPE API
        window.WUPE.wa = window.WUPE.wa || {};
        
        /**
         * 获取所有聊天
         */
        window.WUPE.wa.allChats = function() {
            try {
                if (!window.Store || !window.Store.Chat) return [];
                
                const chats = window.Store.Chat.getModelsArray();
                return chats.map(chat => ({
                    id: chat.id._serialized || chat.id,
                    name: chat.formattedTitle || chat.name || 'Unknown',
                    isGroup: chat.isGroup || false
                }));
            } catch (error) {
                console.error('[WUPE.wa.allChats] 错误:', error);
                return [];
            }
        };
        
        /**
         * 获取所有联系人
         */
        window.WUPE.wa.allContacts = function() {
            try {
                if (!window.Store || !window.Store.Contact) return [];

                const contacts = window.Store.Contact.getModelsArray();
                return contacts
                    .filter(c => c.isUser && !c.isGroup)
                    .map(c => {
                        // 🔥 保持原始 ID 格式，不进行转换
                        let contactId;

                        // 优先使用 _serialized（保持原始格式）
                        if (c.id && c.id._serialized) {
                            contactId = c.id._serialized;
                        } else if (c.id && c.id.user) {
                            // 如果没有 _serialized，使用 user + server
                            const server = c.id.server || 'c.us';
                            contactId = `${c.id.user}@${server}`;
                        } else {
                            contactId = String(c.id);
                        }

                        return {
                            id: contactId,  // 保持原始格式（可能是 @c.us 或 @lid）
                            name: c.name || c.pushname || 'Unknown',
                            number: c.id.user
                        };
                    });
            } catch (error) {
                console.error('[WUPE.wa.allContacts] 错误:', error);
                return [];
            }
        };
        
        /**
         * 获取所有群组
         */
        window.WUPE.wa.allGroups = function() {
            try {
                if (!window.Store || !window.Store.Chat) return [];
                
                const chats = window.Store.Chat.getModelsArray();
                return chats
                    .filter(chat => chat.isGroup)
                    .map(chat => ({
                        id: chat.id._serialized || chat.id,
                        name: chat.formattedTitle || 'Unknown Group',
                        participants: chat.groupMetadata?.participants || []
                    }));
            } catch (error) {
                console.error('[WUPE.wa.allGroups] 错误:', error);
                return [];
            }
        };
        
        console.log('[WUPE-Page] ✅ WUPE API 已初始化');
        
        // 触发就绪事件
        window.dispatchEvent(new CustomEvent('wupePageReady', {
            detail: {
                timestamp: Date.now(),
                apis: ['WUPE.chat.stm', 'WUPE.chat.sfm', 'WUPE.wa.*']
            }
        }));
        
    }).catch(error => {
        console.error('[WUPE-Page] ❌ 初始化失败:', error);
    });
    
    // 🔧 监听来自 Content Script 的消息发送请求
    window.addEventListener('wupeStmRequest', async function(event) {
        const { requestId, chatId, message, options } = event.detail || {};
        
        console.log('[WUPE-Page] 📥 收到stm请求:', {
            requestId,
            chatId,
            messageLength: message?.length
        });
        
        try {
            // 调用真实的消息发送方法
            if (!window.WUPE || !window.WUPE.chat || !window.WUPE.chat.stm) {
                throw new Error('WUPE.chat.stm not available');
            }
            
            const result = await window.WUPE.chat.stm(chatId, message, options);
            
            // 发送成功响应
            const responseEvent = new CustomEvent('wupeStmResponse', {
                detail: {
                    requestId: requestId,
                    success: result.success,
                    method: result.method,
                    result: result.result
                },
                bubbles: true
            });
            window.dispatchEvent(responseEvent);
            
            console.log('[WUPE-Page] ✅ stm请求处理完成:', result.success);
            
        } catch (error) {
            console.error('[WUPE-Page] ❌ stm请求处理失败:', error);
            
            // 发送失败响应
            const responseEvent = new CustomEvent('wupeStmResponse', {
                detail: {
                    requestId: requestId,
                    success: false,
                    error: error.message
                },
                bubbles: true
            });
            window.dispatchEvent(responseEvent);
        }
    });
    
    console.log('[WUPE-Page] ✅ 页面上下文脚本已加载');
    console.log('[WUPE-Page] 📡 已注册stm请求监听器');
    
})();

