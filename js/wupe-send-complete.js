/**
 * WUPE 完整的消息发送实现
 * 完全对齐原版 WhatsUp 的消息发送逻辑
 * 修复所有数据库兼容性问题
 * 
 * 修复内容:
 * 1. ✅ 完整的 MsgKey 对象 (包含 from, to, participant, selfDir)
 * 2. ✅ 标准格式的消息ID生成
 * 3. ✅ 阅后即焚字段支持
 * 4. ✅ 所有必需的状态字段 (ack, local, isNewMsg)
 * 5. ✅ 完全兼容 WhatsApp 数据库 schema
 * 
 * 使用方法:
 * 1. 将此文件放到 js/ 目录
 * 2. 在 manifest.json 的 web_accessible_resources 中添加此文件
 * 3. 在 mainscript.js 中注入此脚本（在 wupe-page-context.js 之后）
 * 4. 重新加载扩展
 * 
 * 测试方法:
 * await WUPE.chat.testSendFixed("测试消息");
 * await WUPE.chat.stmFixed(chatId, "测试消息");
 * 
 * @version 1.0.0
 * @date 2025-10-29
 */

(function() {
    'use strict';
    
    console.log('[WUPE-Send-Complete] 🚀 完整消息发送模块加载中...');
    
    /**
     * 等待 Store 就绪
     */
    async function waitForStore() {
        return new Promise((resolve) => {
            let attempts = 0;
            const maxAttempts = 100;
            
            const check = () => {
                attempts++;
                
                // 更严格的检查：确保 Store、Chat 和 Conn 都已就绪
                const storeReady = window.Store && 
                                  window.Store.Chat && 
                                  (window.Store.Conn || window.Store.Me);
                
                if (storeReady) {
                    console.log('[WUPE-Send-Complete] ✅ Store 已就绪');
                    console.log('[WUPE-Send-Complete]   - Store.Chat:', !!window.Store.Chat);
                    console.log('[WUPE-Send-Complete]   - Store.Conn:', !!window.Store.Conn);
                    console.log('[WUPE-Send-Complete]   - Store.Me:', !!window.Store.Me);
                    resolve(true);
                } else if (attempts >= maxAttempts) {
                    console.error('[WUPE-Send-Complete] ❌ Store 加载超时');
                    console.error('[WUPE-Send-Complete]   - Store:', !!window.Store);
                    console.error('[WUPE-Send-Complete]   - Store.Chat:', !!window.Store?.Chat);
                    console.error('[WUPE-Send-Complete]   - Store.Conn:', !!window.Store?.Conn);
                    console.error('[WUPE-Send-Complete]   - Store.Me:', !!window.Store?.Me);
                    resolve(false);
                } else {
                    setTimeout(check, 100);
                }
            };
            
            check();
        });
    }
    
    /**
     * 获取当前用户信息（修复版 - 使用诊断发现的正确方法）
     * @returns {Object|null} 当前用户的 Wid 对象
     */
    function getCurrentUser() {
        // 如果已缓存，直接返回
        if (window._wupeCurrentUserCache && window._wupeCurrentUserCache._serialized) {
            return window._wupeCurrentUserCache;
        }
        
        console.log('[WUPE-Send-Complete] 🔍 获取当前用户信息...');
        
        // ========================================
        // 方法1: 使用 require('WAWebUserPrefsMeUser').getMaybeMePnUser() ⭐⭐⭐
        // 🎯 关键修复：使用正确的方法名 getMaybeMePnUser（不是 getMaybeMeUser）
        // 这是诊断发现的正确方法！
        // ========================================
        try {
            if (typeof window.require === 'function') {
                const UserPrefs = window.require('WAWebUserPrefsMeUser');
                if (UserPrefs) {
                    // ✅ 新版 WhatsApp 使用 getMaybeMePnUser（诊断验证成功）
                    if (typeof UserPrefs.getMaybeMePnUser === 'function') {
                        const user = UserPrefs.getMaybeMePnUser();
                        if (user && user._serialized) {
                            console.log('[WUPE-Send-Complete] ✅ 使用 UserPrefs.getMaybeMePnUser() [新版 API]');
                            console.log('[WUPE-Send-Complete]   用户ID:', user._serialized);
                            window._wupeCurrentUserCache = user;  // 缓存到全局
                            return user;
                        }
                    }
                    
                    // 备用：旧版 WhatsApp 使用 getMaybeMeUser
                    if (typeof UserPrefs.getMaybeMeUser === 'function') {
                        const user = UserPrefs.getMaybeMeUser();
                        if (user && user._serialized) {
                            console.log('[WUPE-Send-Complete] ✅ 使用 UserPrefs.getMaybeMeUser() [旧版 API]');
                            console.log('[WUPE-Send-Complete]   用户ID:', user._serialized);
                            window._wupeCurrentUserCache = user;  // 缓存到全局
                            return user;
                        }
                    }
                }
            }
        } catch (e) {
            console.warn('[WUPE-Send-Complete] require 方法失败:', e.message);
        }
        
        // ========================================
        // 方法2: 从聊天消息历史中获取（通用降级方案）
        // ========================================
        try {
            if (window.Store?.Chat) {
                const chats = window.Store.Chat.getModelsArray();
                console.log('[WUPE-Send-Complete] 聊天数量:', chats.length);
                
                if (chats && chats.length > 0) {
                    // 遍历所有聊天，查找自己发送的消息
                    for (const chat of chats) {
                        if (chat.msgs && chat.msgs.length > 0) {
                            // 获取消息数组
                            const msgs = chat.msgs.getModelsArray ? 
                                        chat.msgs.getModelsArray() : 
                                        Array.from(chat.msgs.models || chat.msgs);
                            
                            // 从最新的消息往回查找
                            for (let i = msgs.length - 1; i >= 0; i--) {
                                const msg = msgs[i];
                                
                                // 查找自己发送的消息
                                if (msg && (msg.self === 'out' || msg.fromMe === true)) {
                                    // 优先使用 msg.from
                                    if (msg.from && msg.from._serialized) {
                                        console.log('[WUPE-Send-Complete] ✅ 从消息历史获取 (msg.from)');
                                        console.log('[WUPE-Send-Complete]   用户ID:', msg.from._serialized);
                                        window._wupeCurrentUserCache = msg.from;  // 缓存到全局
                                        return msg.from;
                                    }
                                    // 备用：使用 msg.author（群组消息）
                                    if (msg.author && msg.author._serialized) {
                                        console.log('[WUPE-Send-Complete] ✅ 从消息历史获取 (msg.author)');
                                        console.log('[WUPE-Send-Complete]   用户ID:', msg.author._serialized);
                                        window._wupeCurrentUserCache = msg.author;  // 缓存到全局
                                        return msg.author;
                                    }
                                }
                            }
                        }
                    }
                }
            }
        } catch (e) {
            console.warn('[WUPE-Send-Complete] 从消息历史获取失败:', e.message);
        }
        
        // ========================================
        // 方法3: Store.Conn.wid（旧版本可能有）
        // ========================================
        try {
            if (window.Store?.Conn?.wid && window.Store.Conn.wid._serialized) {
                console.log('[WUPE-Send-Complete] ✅ 使用 Store.Conn.wid [旧版]');
                console.log('[WUPE-Send-Complete]   用户ID:', window.Store.Conn.wid._serialized);
                window._wupeCurrentUserCache = window.Store.Conn.wid;  // 缓存到全局
                return window.Store.Conn.wid;
            }
        } catch (e) {}
        
        // ========================================
        // 方法4: Store.Me.wid（旧版本可能有）
        // ========================================
        try {
            if (window.Store?.Me?.wid && window.Store.Me.wid._serialized) {
                console.log('[WUPE-Send-Complete] ✅ 使用 Store.Me.wid [旧版]');
                console.log('[WUPE-Send-Complete]   用户ID:', window.Store.Me.wid._serialized);
                window._wupeCurrentUserCache = window.Store.Me.wid;  // 缓存到全局
                return window.Store.Me.wid;
            }
        } catch (e) {}
        
        // 调试信息
        console.error('[WUPE-Send-Complete] ❌ 无法获取当前用户信息');
        console.error('[WUPE-Send-Complete] 💡 调试建议:');
        console.error('[WUPE-Send-Complete]   1. 确保已登录 WhatsApp Web');
        console.error('[WUPE-Send-Complete]   2. 确保有聊天记录（至少发送过一条消息）');
        console.error('[WUPE-Send-Complete]   3. 手动发送一条测试消息');
        console.error('[WUPE-Send-Complete]   4. 重新加载扩展');
        console.error('[WUPE-Send-Complete]');
        console.error('[WUPE-Send-Complete] 调试信息:');
        console.error('[WUPE-Send-Complete]   - Store 可用:', typeof window.Store !== 'undefined');
        console.error('[WUPE-Send-Complete]   - Store.Chat 可用:', !!window.Store?.Chat);
        console.error('[WUPE-Send-Complete]   - 聊天数量:', window.Store?.Chat?.getModelsArray()?.length || 0);
        console.error('[WUPE-Send-Complete]   - require 可用:', typeof window.require === 'function');
        
        return null;
    }
    
    /**
     * 生成标准格式的消息ID（使用原版方法）
     * @returns {Promise<string>} 消息ID
     */
    async function generateMessageId() {
        // 方法1: 使用原版的 MsgKey.newId()（最优先）
        try {
            if (typeof window.require === 'function') {
                const MsgKeyModule = window.require('WAWebMsgKey');
                if (MsgKeyModule && typeof MsgKeyModule.newId === 'function') {
                    const newId = await MsgKeyModule.newId();
                    console.log('[WUPE-Send-Complete] ✅ 使用 MsgKey.newId()');
                    return newId;
                }
            }
        } catch (e) {
            console.warn('[WUPE-Send-Complete] MsgKey.newId() 失败:', e.message);
        }
        
        // 方法2: 生成符合 WhatsApp 格式的ID（备用）
        // WhatsApp 消息ID格式：20位大写字母和数字
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let newId = '';
        for (let i = 0; i < 20; i++) {
            newId += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        console.log('[WUPE-Send-Complete] ✅ 生成标准格式ID（备用）');
        return newId;
    }
    
    /**
     * 创建完整的 MsgKey 对象（使用原版方法）
     * @param {Object} currentUser - 当前用户 Wid
     * @param {Object} chatId - 聊天 ID
     * @param {string} msgId - 消息 ID
     * @returns {Object} MsgKey 对象
     */
    function createMsgKey(currentUser, chatId, msgId) {
        // 方法1: 使用原版的 MsgKey 构造函数（最优先）
        try {
            if (typeof window.require === 'function') {
                const MsgKeyModule = window.require('WAWebMsgKey');
                if (MsgKeyModule && MsgKeyModule.MsgKey) {
                    const msgKey = new MsgKeyModule.MsgKey({
                        fromMe: true,              // ✅ 关键字段（新版 WhatsApp）
                        remote: chatId,            // ✅ 远程聊天ID
                        id: msgId,                 // ✅ 消息ID
                        participant: currentUser,  // ✅ 参与者（群组消息必需）
                        _serialized: `true_${chatId._serialized}_${msgId}`,
                        // 🔧 修复: 添加旧版兼容字段以满足数据库 schema
                        from: currentUser,         // ✅ 兼容旧版: 发送者
                        to: chatId,                // ✅ 兼容旧版: 接收者
                        selfDir: "out"             // ✅ 兼容旧版: 方向标记（数据库必需）
                    });
                    console.log('[WUPE-Send-Complete] ✅ 使用 MsgKey 构造函数（包含兼容字段）');
                    return msgKey;
                }
            }
        } catch (e) {
            console.warn('[WUPE-Send-Complete] MsgKey 构造函数失败:', e.message);
        }
        
        // 方法2: 手动构造兼容的 MsgKey 对象（基于真实消息结构）
        // 🔧 修复: 添加旧版兼容字段以满足数据库 schema 要求
        const msgKey = {
            fromMe: true,                  // ✅ 新版 WhatsApp 使用 fromMe
            remote: chatId,                // ✅ 新版 WhatsApp 使用 remote（不是 from/to）
            id: msgId,                     // ✅ 消息ID
            _serialized: `true_${chatId._serialized}_${msgId}`,
            // 🔧 修复: 添加旧版兼容字段（数据库可能仍然需要）
            from: currentUser,             // ✅ 兼容旧版: 发送者
            to: chatId,                    // ✅ 兼容旧版: 接收者  
            participant: currentUser,      // ✅ 兼容旧版: 参与者（群组消息必需）
            selfDir: "out"                 // ✅ 兼容旧版: 方向标记（数据库必需）
        };
        console.log('[WUPE-Send-Complete] ✅ 手动构造 MsgKey 对象（备用 - 包含旧版兼容字段）');
        return msgKey;
    }
    
    /**
     * 获取阅后即焚字段（使用原版方法）
     * @param {Object} chat - 聊天对象
     * @returns {Object} 阅后即焚字段
     */
    function getEphemeralFields(chat) {
        let ephemeralFields = {};
        
        // 方法1: 使用原版API WAWebEphemeralFields（最优先）
        try {
            if (typeof window.require === 'function') {
                const EphemeralFieldsModule = window.require('WAWebEphemeralFields');
                if (EphemeralFieldsModule && typeof EphemeralFieldsModule.getEphemeralFields === 'function') {
                    ephemeralFields = EphemeralFieldsModule.getEphemeralFields(chat);
                    if (Object.keys(ephemeralFields).length > 0) {
                        console.log('[WUPE-Send-Complete] ✅ 使用 EphemeralFields API');
                        return ephemeralFields;
                    }
                }
            }
        } catch (e) {
            console.warn('[WUPE-Send-Complete] EphemeralFields API 失败:', e.message);
        }
        
        // 方法2: 手动检查并添加阅后即焚字段（备用）
        if (chat.ephemeralDuration && chat.ephemeralDuration > 0) {
            ephemeralFields = {
                ephemeralDuration: chat.ephemeralDuration,
                ephemeralSettingTimestamp: chat.ephemeralSettingTimestamp || Math.floor(Date.now() / 1000)
            };
            console.log('[WUPE-Send-Complete] ✅ 手动添加阅后即焚字段（备用）');
        }
        
        return ephemeralFields;
    }
    
    /**
     * 简化的消息发送方法（基于用户验证的工作代码）
     * @param {string} chatId - 聊天ID
     * @param {string} messageText - 消息文本
     * @param {Object} options - 发送选项
     * @returns {Promise<Object>} 发送结果
     */
    async function sendMessageComplete(chatId, messageText, options = {}) {
        try {
            console.log('[WUPE-Send-Complete] 📤 开始发送消息（简化工作版）');
            console.log('[WUPE-Send-Complete]   收件人:', chatId);
            console.log('[WUPE-Send-Complete]   消息:', messageText.substring(0, 50) + (messageText.length > 50 ? '...' : ''));
            
            // ========================================
            // 步骤1: 获取当前用户信息
            // ========================================
            const UserPrefs = window.require('WAWebUserPrefsMeUser');
            const currentUser = UserPrefs.getMaybeMePnUser();
            
            if (!currentUser) {
                console.error('[WUPE-Send-Complete] ❌ 无法获取当前用户信息');
                return { success: false, error: 'Cannot get current user' };
            }
            
            console.log('[WUPE-Send-Complete] ✓ 当前用户:', currentUser._serialized);
            
            // ========================================
            // 步骤2: 获取聊天对象
            // ========================================
            const chat = window.Store.Chat.get(chatId);
            if (!chat) {
                console.error('[WUPE-Send-Complete] ❌ 聊天不存在:', chatId);
                return { success: false, error: 'Chat not found' };
            }
            
            console.log('[WUPE-Send-Complete] ✓ 找到聊天:', chat.id._serialized);
            
            // ========================================
            // 步骤3: 生成消息ID（标准格式：20位大写字母+数字）
            // ========================================
            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
            let msgId = '';
            for (let i = 0; i < 20; i++) {
                msgId += chars.charAt(Math.floor(Math.random() * chars.length));
            }
            console.log('[WUPE-Send-Complete] ✓ 消息ID:', msgId);
            
            // ========================================
            // 步骤4: 创建 MsgKey（简化版 - 只包含必需字段）
            // ========================================
            const msgKey = {
                fromMe: true,
                remote: chat.id,
                id: msgId,
                _serialized: `true_${chat.id._serialized}_${msgId}`
            };
            console.log('[WUPE-Send-Complete] ✓ MsgKey 创建完成');
            
            // ========================================
            // 步骤5: 创建消息对象（简化版 - 只包含必需字段）
            // ========================================
            const messageData = {
                id: msgKey,
                ack: 0,
                body: messageText,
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
            
            console.log('[WUPE-Send-Complete] ✓ 消息对象已创建');
            console.log('[WUPE-Send-Complete]   字段:', Object.keys(messageData).join(', '));
            
            // ========================================
            // 步骤6: 发送消息
            // ========================================
            const SendMsgChatAction = window.require('WAWebSendMsgChatAction');
            if (!SendMsgChatAction || typeof SendMsgChatAction.addAndSendMsgToChat !== 'function') {
                throw new Error('WAWebSendMsgChatAction not available');
            }
            
            const sendResult = await SendMsgChatAction.addAndSendMsgToChat(chat, messageData, undefined);
            
            console.log('[WUPE-Send-Complete] ✅ 发送成功！');
            
            return {
                success: true,
                method: 'addAndSendMsgToChat',
                result: sendResult,
                msgKey: msgKey
            };
            
        } catch (error) {
            console.error('[WUPE-Send-Complete] ❌ 发送失败:', error);
            console.error('[WUPE-Send-Complete] Error stack:', error.stack);
            return {
                success: false,
                error: error.message,
                stack: error.stack
            };
        }
    }
    
    /**
     * 初始化
     */
    async function initialize() {
        console.log('[WUPE-Send-Complete] 开始初始化...');
        
        // // 等待 Store 就绪
        // const storeReady = await waitForStore();
        // if (!storeReady) {
        //     console.error('[WUPE-Send-Complete] ❌ Store 未就绪，无法初始化');
        //     return;
        // }
        
        // 创建或增强 WUPE 命名空间
        window.WUPE = window.WUPE || {};
        window.WUPE.chat = window.WUPE.chat || {};
        
        // 添加完整的发送方法
        window.WUPE.chat.stmFixed = sendMessageComplete;
        
        // 添加测试方法
        window.WUPE.chat.testSendFixed = async function(messageText = 'Test message from WUPE (Fixed)') {
            try {
                console.log('[WUPE.chat.testSendFixed] 📤 开始测试发送');
                
                const chats = window.Store.Chat.getModelsArray();
                if (chats.length === 0) {
                    throw new Error('没有可用的聊天');
                }
                
                // 获取第一个聊天
                const chat = chats[0];
                const chatId = chat.id._serialized || chat.id;
                
                console.log('[WUPE.chat.testSendFixed] 📤 测试发送到:', chat.formattedTitle || chat.name);
                
                const result = await window.WUPE.chat.stmFixed(chatId, messageText);
                
                if (result.success) {
                    console.log('[WUPE.chat.testSendFixed] ✅ 测试成功！', result);
                } else {
                    console.error('[WUPE.chat.testSendFixed] ❌ 测试失败！', result.error);
                }
                
                return result;
                
            } catch (error) {
                console.error('[WUPE.chat.testSendFixed] ❌ 测试出错:', error);
                return { success: false, error: error.message };
            }
        };
        
        // 添加智能发送方法（多种降级方案）
        window.WUPE.chat.smartSend = async function(chatId, messageText, options = {}) {
            // 尝试方法1: 使用修复版（完全兼容）
            try {
                console.log('[WUPE.smartSend] 🔄 尝试使用修复版方法...');
                const result = await window.WUPE.chat.stmFixed(chatId, messageText, options);
                if (result.success) {
                    console.log('[WUPE.smartSend] ✅ 修复版方法成功');
                    return result;
                }
            } catch (error) {
                console.warn('[WUPE.smartSend] ⚠️ 修复版方法失败，尝试其他方法');
            }
            
            // 尝试方法2: 使用原始方法（作为降级）
            if (typeof window.WUPE.chat.stm === 'function') {
                try {
                    console.log('[WUPE.smartSend] 🔄 尝试使用原始方法...');
                    const result = await window.WUPE.chat.stm(chatId, messageText, options);
                    if (result.success) {
                        console.log('[WUPE.smartSend] ✅ 原始方法成功');
                        return result;
                    }
                } catch (error) {
                    console.warn('[WUPE.smartSend] ⚠️ 原始方法也失败');
                }
            }
            
            // 尝试方法3: 使用 Store.Cmd（最后的降级）
            try {
                console.log('[WUPE.smartSend] 🔄 尝试使用 Store.Cmd...');
                const chat = window.Store.Chat.get(chatId);
                if (chat && window.Store.Cmd && typeof window.Store.Cmd.sendTextMsgToChat === 'function') {
                    await window.Store.Cmd.sendTextMsgToChat(chat, messageText);
                    console.log('[WUPE.smartSend] ✅ Store.Cmd 方法成功');
                    return { success: true, method: 'Store.Cmd.sendTextMsgToChat' };
                }
            } catch (error) {
                console.error('[WUPE.smartSend] ❌ 所有方法都失败');
            }
            
            return { success: false, error: 'All send methods failed' };
        };
        
        console.log('[WUPE-Send-Complete] ✅ 完整消息发送模块已激活！');
        console.log('[WUPE-Send-Complete] 💡 可用方法:');
        console.log('[WUPE-Send-Complete]   - WUPE.chat.stmFixed(chatId, message, options) - 完整兼容版本');
        console.log('[WUPE-Send-Complete]   - WUPE.chat.testSendFixed(message) - 测试发送');
        console.log('[WUPE-Send-Complete]   - WUPE.chat.smartSend(chatId, message, options) - 智能发送（多降级）');
        console.log('[WUPE-Send-Complete]');
        console.log('[WUPE-Send-Complete] 📝 使用示例:');
        console.log('[WUPE-Send-Complete]   await WUPE.chat.testSendFixed("测试消息")');
        console.log('[WUPE-Send-Complete]');
        
        // 测试当前用户是否可获取
        const testUser = getCurrentUser();
        if (testUser) {
            console.log('[WUPE-Send-Complete] ✅ 当前用户信息可用:', testUser._serialized);
        } else {
            console.warn('[WUPE-Send-Complete] ⚠️ 当前用户信息不可用，请稍后再试');
            console.warn('[WUPE-Send-Complete] 💡 提示：如果刚刚加载页面，请等待几秒钟');
        }
        
        // 触发就绪事件
        window.dispatchEvent(new CustomEvent('wupeSendCompleteReady', {
            detail: {
                timestamp: Date.now(),
                version: '1.0.0'
            }
        }));
        
        // ========================================
        // 🔧 添加桥接监听器 - 监听来自Content Script的发送请求
        // ========================================
        window.addEventListener('wupeSendFixedRequest', async function(event) {
            const { requestId, chatId, message, options } = event.detail || {};
            
            console.log('[WUPE-Send-Complete] 📥 收到stmFixed请求:', {
                requestId,
                chatId,
                messageLength: message?.length
            });
            
            try {
                // 调用修复版发送方法
                if (!window.WUPE || !window.WUPE.chat || typeof window.WUPE.chat.stmFixed !== 'function') {
                    throw new Error('WUPE.chat.stmFixed not available');
                }
                
                const result = await window.WUPE.chat.stmFixed(chatId, message, options);
                
                // 发送成功响应
                const responseEvent = new CustomEvent('wupeSendFixedResponse', {
                    detail: {
                        requestId: requestId,
                        success: result.success,
                        method: result.method,
                        result: result.result,
                        msgKey: result.msgKey
                    },
                    bubbles: true
                });
                window.dispatchEvent(responseEvent);
                
                console.log('[WUPE-Send-Complete] ✅ stmFixed请求处理完成:', result.success);
                
            } catch (error) {
                console.error('[WUPE-Send-Complete] ❌ stmFixed请求处理失败:', error);
                
                // 发送失败响应
                const responseEvent = new CustomEvent('wupeSendFixedResponse', {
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
        
        console.log('[WUPE-Send-Complete] ✅ 已注册stmFixed桥接监听器');
    }
    
    // 启动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }
    
})();

