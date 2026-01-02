/**
 * WUPE 消息发送修复脚本
 * 解决消息发送失败的问题，提供多种降级方案
 * 
 * 使用方法:
 * 1. 将此文件放到 js/ 目录
 * 2. 在 manifest.json 的 web_accessible_resources 中添加此文件
 * 3. 在 mainscript.js 中注入此脚本
 * 4. 重新加载扩展
 */

(function() {
    'use strict';
    
    console.log('[WUPE-Send-Fix] 🔧 消息发送修复脚本加载中...');
    
    /**
     * 等待 Store 就绪
     */
    async function waitForStore() {
        return new Promise((resolve) => {
            let attempts = 0;
            const maxAttempts = 100;
            
            const check = () => {
                attempts++;
                
                if (window.Store && window.Store.Chat) {
                    console.log('[WUPE-Send-Fix] ✅ Store 已就绪');
                    resolve(true);
                } else if (attempts >= maxAttempts) {
                    console.error('[WUPE-Send-Fix] ❌ Store 加载超时');
                    resolve(false);
                } else {
                    setTimeout(check, 100);
                }
            };
            
            check();
        });
    }
    
    /**
     * 获取当前用户 ID（修复版 - 使用正确的方法名）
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
                            window._wupeCurrentUserCache = me;
                            return me;
                        }
                    }
                    // 旧版 API: getMaybeMeUser（备用）
                    if (typeof UserPrefs.getMaybeMeUser === 'function') {
                        const me = UserPrefs.getMaybeMeUser();
                        if (me && me._serialized) {
                            window._wupeCurrentUserCache = me;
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
                            window._wupeCurrentUserCache = msg.from;
                            return msg.from;
                        }
                    }
                }
            }
        } catch (e) {}
        
        // 方法3: Store.Conn（旧版）
        if (window.Store?.Conn?.wid) {
            window._wupeCurrentUserCache = window.Store.Conn.wid;
            return window.Store.Conn.wid;
        }
        
        // 方法4: Store.Me（旧版）
        if (window.Store?.Me?.wid) {
            window._wupeCurrentUserCache = window.Store.Me.wid;
            return window.Store.Me.wid;
        }
        
        return null;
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
            console.warn('[WUPE-Send-Fix] 获取参考消息失败:', e.message);
        }
        
        return null;
    }
    
    /**
     * 多种发送方法
     */
    const sendMethods = {
        /**
         * 方法1: 使用 WAWebSendMsgChatAction (最新最可靠)
         */
        async method1(chat, messageText) {
            console.log('[WUPE-Send-Fix] 🔄 尝试方法1: WAWebSendMsgChatAction');
            
            try {
                if (typeof window.require !== 'function') {
                    throw new Error('window.require 不可用');
                }
                
                const SendMsgChatAction = window.require('WAWebSendMsgChatAction');
                if (!SendMsgChatAction) {
                    throw new Error('WAWebSendMsgChatAction 模块不存在');
                }
                
                // 获取参考消息以构造正确的消息对象
                const refMsg = getReferenceMessage(chat);
                
                let messageData = {
                    body: messageText,
                    type: 'chat',
                    t: Math.ceil(Date.now() / 1000)
                };
                
                // 如果有参考消息，使用其结构
                if (refMsg && refMsg.id && typeof refMsg.id === 'object') {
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
                
                const result = await SendMsgChatAction.addAndSendMsgToChat(
                    chat,
                    messageData,
                    undefined
                );
                
                console.log('[WUPE-Send-Fix] ✅ 方法1 成功！');
                return { success: true, method: 'addAndSendMsgToChat', result };
                
            } catch (error) {
                console.warn('[WUPE-Send-Fix] ⚠️ 方法1 失败:', error.message);
                throw error;
            }
        },
        
        /**
         * 方法2: 使用 Store.Cmd.sendTextMsg (传统方法)
         */
        async method2(chat, messageText) {
            console.log('[WUPE-Send-Fix] 🔄 尝试方法2: Store.Cmd.sendTextMsg');
            
            try {
                if (!window.Store || !window.Store.Cmd || !window.Store.Cmd.sendTextMsg) {
                    throw new Error('Store.Cmd.sendTextMsg 不可用');
                }
                
                const chatId = chat.id._serialized || chat.id;
                const result = await window.Store.Cmd.sendTextMsg(chatId, messageText);
                
                console.log('[WUPE-Send-Fix] ✅ 方法2 成功！');
                return { success: true, method: 'Store.Cmd.sendTextMsg', result };
                
            } catch (error) {
                console.warn('[WUPE-Send-Fix] ⚠️ 方法2 失败:', error.message);
                throw error;
            }
        },
        
        /**
         * 方法3: 使用 chat.sendMessage (直接方法)
         */
        async method3(chat, messageText) {
            console.log('[WUPE-Send-Fix] 🔄 尝试方法3: chat.sendMessage');
            
            try {
                if (!chat.sendMessage || typeof chat.sendMessage !== 'function') {
                    throw new Error('chat.sendMessage 方法不存在');
                }
                
                const result = await chat.sendMessage(messageText);
                
                console.log('[WUPE-Send-Fix] ✅ 方法3 成功！');
                return { success: true, method: 'chat.sendMessage', result };
                
            } catch (error) {
                console.warn('[WUPE-Send-Fix] ⚠️ 方法3 失败:', error.message);
                throw error;
            }
        },
        
        /**
         * 方法4: 模拟输入框发送 (最后的降级方案)
         */
        async method4(chat, messageText) {
            console.log('[WUPE-Send-Fix] 🔄 尝试方法4: 模拟输入框（降级方案）');
            
            try {
                // 打开聊天
                if (chat.openChat && typeof chat.openChat === 'function') {
                    await chat.openChat();
                } else {
                    // 手动打开聊天
                    const chatElements = document.querySelectorAll('[data-testid="cell-frame-container"]');
                    for (const el of chatElements) {
                        const titleElement = el.querySelector('[title]');
                        if (titleElement && titleElement.title === (chat.formattedTitle || chat.name)) {
                            el.click();
                            break;
                        }
                    }
                }
                
                // 等待输入框出现
                await new Promise(resolve => setTimeout(resolve, 500));
                
                // 查找输入框 - 尝试多种选择器
                const inputSelectors = [
                    'div[contenteditable="true"][data-tab="10"]',
                    'div[contenteditable="true"][data-tab="6"]',
                    'div[contenteditable="true"][role="textbox"]',
                    'div.copyable-text[contenteditable="true"]'
                ];
                
                let inputBox = null;
                for (const selector of inputSelectors) {
                    inputBox = document.querySelector(selector);
                    if (inputBox) break;
                }
                
                if (!inputBox) {
                    throw new Error('找不到输入框');
                }
                
                // 设置焦点
                inputBox.focus();
                
                // 清空现有内容
                inputBox.innerHTML = '';
                
                // 插入文本
                document.execCommand('insertText', false, messageText);
                
                // 等待一下确保文本已插入
                await new Promise(resolve => setTimeout(resolve, 300));
                
                // 查找发送按钮 - 尝试多种选择器
                const sendButtonSelectors = [
                    'button[data-testid="send"]',
                    'button[aria-label*="Send" i]',
                    'button[aria-label*="发送" i]',
                    'span[data-icon="send"]'
                ];
                
                let sendBtn = null;
                for (const selector of sendButtonSelectors) {
                    sendBtn = document.querySelector(selector);
                    if (sendBtn) {
                        // 如果是 span，找它的父按钮
                        if (sendBtn.tagName === 'SPAN') {
                            sendBtn = sendBtn.closest('button');
                        }
                        if (sendBtn) break;
                    }
                }
                
                if (!sendBtn) {
                    throw new Error('找不到发送按钮');
                }
                
                // 点击发送
                sendBtn.click();
                
                // 等待消息发送
                await new Promise(resolve => setTimeout(resolve, 500));
                
                console.log('[WUPE-Send-Fix] ✅ 方法4 成功（模拟发送）');
                return { success: true, method: 'simulate', result: null };
                
            } catch (error) {
                console.warn('[WUPE-Send-Fix] ⚠️ 方法4 失败:', error.message);
                throw error;
            }
        }
    };
    
    /**
     * 智能发送 - 自动尝试多种方法
     */
    async function smartSendMessage(chatId, messageText, options = {}) {
        console.log('[WUPE-Send-Fix] 📤 开始智能发送消息');
        console.log('[WUPE-Send-Fix]   收件人:', chatId);
        console.log('[WUPE-Send-Fix]   内容:', messageText.substring(0, 50) + (messageText.length > 50 ? '...' : ''));
        
        try {
            // 1. 获取聊天对象
            const chat = window.Store.Chat.get(chatId);
            if (!chat) {
                throw new Error(`找不到聊天: ${chatId}`);
            }
            
            console.log('[WUPE-Send-Fix] ✓ 找到聊天:', chat.formattedTitle || chat.name || 'Unknown');
            
            // 2. 按顺序尝试各种方法
            const methods = [
                sendMethods.method1,
                sendMethods.method2,
                sendMethods.method3,
                sendMethods.method4
            ];
            
            let lastError = null;
            
            for (let i = 0; i < methods.length; i++) {
                try {
                    console.log(`[WUPE-Send-Fix] 📍 尝试发送方法 ${i + 1}/${methods.length}`);
                    const result = await methods[i](chat, messageText);
                    
                    console.log(`[WUPE-Send-Fix] ✅ 发送成功！使用方法: ${result.method}`);
                    return result;
                    
                } catch (error) {
                    lastError = error;
                    console.log(`[WUPE-Send-Fix] ⚠️ 方法 ${i + 1} 失败，尝试下一个...`);
                    
                    // 方法间短暂延迟
                    if (i < methods.length - 1) {
                        await new Promise(resolve => setTimeout(resolve, 200));
                    }
                }
            }
            
            // 所有方法都失败
            throw new Error(`所有发送方法都失败。最后错误: ${lastError?.message}`);
            
        } catch (error) {
            console.error('[WUPE-Send-Fix] ❌ 发送最终失败:', error);
            return {
                success: false,
                error: error.message,
                stack: error.stack
            };
        }
    }
    
    /**
     * 初始化修复
     */
    async function initialize() {
        console.log('[WUPE-Send-Fix] 开始初始化...');
        
        // 等待 Store 就绪
        const storeReady = await waitForStore();
        if (!storeReady) {
            console.error('[WUPE-Send-Fix] ❌ Store 未就绪，无法初始化');
            return;
        }
        
        // 创建或增强 WUPE 命名空间
        window.WUPE = window.WUPE || {};
        window.WUPE.chat = window.WUPE.chat || {};
        
        // 保存原有的方法（如果存在）
        const originalStm = window.WUPE.chat.stm;
        
        // 创建增强版本
        window.WUPE.chat.stm = async function(chatId, messageText, options = {}) {
            try {
                // 先尝试原有方法
                if (originalStm && typeof originalStm === 'function') {
                    try {
                        console.log('[WUPE-Send-Fix] 先尝试原有 stm 方法...');
                        const result = await originalStm(chatId, messageText, options);
                        if (result && result.success) {
                            console.log('[WUPE-Send-Fix] ✅ 原有方法成功');
                            return result;
                        }
                    } catch (e) {
                        console.log('[WUPE-Send-Fix] ⚠️ 原有方法失败，使用增强方法');
                    }
                }
                
                // 使用增强的智能发送
                return await smartSendMessage(chatId, messageText, options);
                
            } catch (error) {
                return {
                    success: false,
                    error: error.message
                };
            }
        };
        
        // 添加便捷的测试方法
        window.WUPE.chat.testSend = async function(messageText = 'Test message from WUPE') {
            try {
                const chats = window.Store.Chat.getModelsArray();
                if (chats.length === 0) {
                    throw new Error('没有可用的聊天');
                }
                
                // 获取第一个聊天
                const chat = chats[0];
                const chatId = chat.id._serialized || chat.id;
                
                console.log('[WUPE-Send-Fix] 📤 测试发送到:', chat.formattedTitle || chat.name);
                
                const result = await window.WUPE.chat.stm(chatId, messageText);
                
                if (result.success) {
                    console.log('[WUPE-Send-Fix] ✅ 测试成功！', result);
                } else {
                    console.error('[WUPE-Send-Fix] ❌ 测试失败！', result.error);
                }
                
                return result;
                
            } catch (error) {
                console.error('[WUPE-Send-Fix] ❌ 测试出错:', error);
                return { success: false, error: error.message };
            }
        };
        
        console.log('[WUPE-Send-Fix] ✅ 消息发送修复已激活！');
        console.log('[WUPE-Send-Fix] 💡 提示: 使用 WUPE.chat.testSend() 测试发送功能');
        
        // ========================================
        // 🔧 添加桥接监听器 - 监听来自Content Script的标准发送请求
        // 使用简化的发送方法（基于用户提供的工作代码）
        // ========================================
        window.addEventListener('wupeSendRequest', async function(event) {
            const { requestId, chatId, message, options } = event.detail || {};
            
            console.log('[WUPE-Send-Fix] 📥 收到发送请求:', {
                requestId,
                chatId,
                messageLength: message?.length
            });
            
            try {
                // 使用简化的发送方法（参考用户提供的代码）
                console.log('[WUPE-Send-Fix] 📤 使用简化发送方法...');
                
                // 1. 获取用户信息
                const UserPrefs = window.require('WAWebUserPrefsMeUser');
                const currentUser = UserPrefs.getMaybeMePnUser();
                console.log('[WUPE-Send-Fix] ✓ 用户:', currentUser._serialized);
                
                // 2. 获取聊天
                const chat = window.Store.Chat.get(chatId);
                if (!chat) {
                    throw new Error(`Chat not found: ${chatId}`);
                }
                console.log('[WUPE-Send-Fix] ✓ 聊天:', chat.id._serialized);
                
                // 3. 生成消息ID（标准格式：20位大写字母+数字）
                const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
                let msgId = '';
                for (let i = 0; i < 20; i++) {
                    msgId += chars.charAt(Math.floor(Math.random() * chars.length));
                }
                console.log('[WUPE-Send-Fix] ✓ 消息ID:', msgId);
                
                // 4. 创建 MsgKey（新版结构 - 简化版）
                const msgKey = {
                    fromMe: true,
                    remote: chat.id,
                    id: msgId,
                    _serialized: `true_${chat.id._serialized}_${msgId}`
                };
                console.log('[WUPE-Send-Fix] ✓ MsgKey 创建完成');
                
                // 5. 创建消息对象（只包含必需字段）
                const messageData = {
                    id: msgKey,
                    ack: 0,
                    body: message,
                    from: currentUser,
                    to: chat.id,
                    local: true,
                    t: parseInt((new Date).getTime() / 1000),
                    isNewMsg: true,
                    type: "chat",
                    star: false,
                    kicNotified: false,
                    isForwarded: false,
                    mentionedJidList: [],
                    ...options  // 合并额外选项
                };
                
                console.log('[WUPE-Send-Fix] ✓ 消息对象已创建');
                console.log('[WUPE-Send-Fix]   字段:', Object.keys(messageData).join(', '));
                
                // 6. 发送消息
                const SendMsgChatAction = window.require('WAWebSendMsgChatAction');
                const result = await SendMsgChatAction.addAndSendMsgToChat(chat, messageData, undefined);
                
                console.log('[WUPE-Send-Fix] ✅ 发送成功！');
                
                // 🔧 修复: 使用 postMessage 发送响应（跨上下文）
                window.postMessage({
                    type: 'wupeSendResponse',
                    requestId: requestId,
                    success: true,
                    method: 'addAndSendMsgToChat',
                    result: result ? 'sent' : null  // 简化result避免序列化问题
                }, '*');
                
                console.log('[WUPE-Send-Fix] ✅ 响应已发送（postMessage）');
                
            } catch (error) {
                console.error('[WUPE-Send-Fix] ❌ 发送失败:', error);
                console.error('[WUPE-Send-Fix] Error stack:', error.stack);
                
                // 🔧 修复: 使用 postMessage 发送失败响应（跨上下文）
                window.postMessage({
                    type: 'wupeSendResponse',
                    requestId: requestId,
                    success: false,
                    error: error.message
                }, '*');
            }
        });
        
        console.log('[WUPE-Send-Fix] ✅ 已注册标准发送桥接监听器');
        
        // 触发就绪事件
        window.dispatchEvent(new CustomEvent('wupeSendFixReady', {
            detail: {
                timestamp: Date.now(),
                version: '1.0.0'
            }
        }));
    }
    
    // 启动初始化
    initialize();
    
})();

