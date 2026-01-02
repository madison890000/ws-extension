/**
 * 群组事件处理器 - WA-JS 实现版本
 * 使用 WA-JS (wppconnect-wa.js) API 实现群组自动化功能
 * 
 * 功能:
 * 1. 自动删除被踢出的成员消息 (apagaexcluido) - 重新设计：监听被踢出消息，3秒后删除
 * 2. 自动删除退群成员消息 (apagaeusai)
 * 3. 启用群组链接自动加入 (entralinksgrupos)
 * 
 * @version 1.2.0 - 增强消息检测，支持更多语言和消息格式
 * @author WhatsUp+ Team
 */

(function() {
    'use strict';
    
    
    class GroupEventsHandlerWAJS {
        constructor() {
            this.isInitialized = false;
            this.isWPPReady = false;
            this.eventListeners = [];
            
            // 当前用户信息 (使用LID API)
            this.currentUserId = null;
            this.currentUserNumber = null;
            this.currentLidUser = null;
            
            // 已处理的群组邀请码 (防止重复加入)
            this.processedInvites = new Set();
            
            // 消息缓存 (防止重复处理)
            this.messageCache = new Map();
            this.maxCacheSize = 100;
            
            // 自动加入历史记录
            this.autoJoinHistory = this.loadAutoJoinHistory();
            
            // 延迟处理队列
            this.pendingDeletions = new Map();
            
            // 已处理的被踢出消息ID (防止重复处理)
            this.processedKickMessages = new Set();
        }
        
        /**
         * 初始化事件处理器
         */
        async init() {
            if (this.isInitialized) {
                console.warn('[GroupEventsHandler-WAJS] ⚠️ 已经初始化，跳过');
                return true;
            }
            
            
            try {
                // 等待 WPP 就绪
                await this.waitForWPP();
                
                // 获取当前用户信息
                await this.getCurrentUserInfo();
                
                // 设置事件监听器
                await this.setupEventListeners();
                
                this.isInitialized = true;
                
                return true;
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 初始化失败:', error);
                throw error;
            }
        }
        
        /**
         * 等待 WPP 库就绪
         * 简化版本：脚本运行在页面上下文，只需简单等待 WPP 对象可用
         */
        async waitForWPP() {
            
            return new Promise((resolve) => {
                const checkInterval = setInterval(() => {
                    // 简单检查：只要 WPP 对象存在且基本 API 可用即可
                    if (window.WPP && window.WPP.whatsapp) {
                        clearInterval(checkInterval);
                        this.isWPPReady = true;
                        
                        // 打印可用的 API
                        this.logAvailableAPIs();
                        
                        resolve(true);
                    }
                }, 300); // 300ms 检查一次即可
            });
        }
        
        /**
         * 打印可用的 API (用于调试)
         */
        logAvailableAPIs() {
        
        }
        
        /**
         * 获取当前用户信息 (使用LID API)
         */
        async getCurrentUserInfo() {
            try {
                // 方法1: 使用 getMaybeMeLidUser (正确的方法)
                if (window.WPP?.whatsapp?.UserPrefs?.getMaybeMeLidUser) {
                    this.currentLidUser = await window.WPP.whatsapp.UserPrefs.getMaybeMeLidUser();
                    
                    if (this.currentLidUser) {
                        this.currentUserId = this.currentLidUser._serialized;
                        this.currentUserNumber = this.currentLidUser.user;
                        
                        return;
                    }
                }
                
                // 方法2: 备用方案 - 使用 getMyUserId
                if (window.WPP?.conn?.getMyUserId) {
                    this.currentUserId = await window.WPP.conn.getMyUserId();
                    this.currentUserNumber = this.extractUserNumber(this.currentUserId);
                    
                }
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 获取用户信息失败:', error);
            }
        }
        
        /**
         * 提取用户ID中的纯数字部分
         */
        extractUserNumber(userId) {
            if (!userId) return null;
            
            try {
                let userIdString = '';
                
                if (typeof userId === 'string') {
                    userIdString = userId;
                } else if (typeof userId === 'object' && userId !== null) {
                    userIdString = userId._serialized || 
                                  userId.user || 
                                  userId.id || 
                                  String(userId);
                } else {
                    userIdString = String(userId);
                }
                
                // 支持多种格式: @c.us, @id, @lid
                const match = userIdString.match(/^(\d+)@/);
                return match ? match[1] : null;
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 提取用户号码时出错:', error);
                return null;
            }
        }
        
        /**
         * 比较两个用户ID是否指向同一用户
         */
        isSameUser(id1, id2) {
            if (!id1 || !id2) return false;
            
            try {
                // 标准化ID为字符串
                const str1 = this.normalizeUserId(id1);
                const str2 = this.normalizeUserId(id2);
                
                // 完全相同
                if (str1 === str2) {
                    return true;
                }
                
                // 提取数字部分比较
                const number1 = this.extractUserNumber(id1);
                const number2 = this.extractUserNumber(id2);
                
                if (number1 && number2 && number1 === number2) {
                    return true;
                }
                
                // 特殊处理: 如果当前用户有LID信息，也要比较
                if (this.currentLidUser) {
                    const currentNumber = this.currentLidUser.user;
                    const checkNumber = this.extractUserNumber(id2);
                    
                    if (currentNumber && checkNumber && currentNumber === checkNumber) {
                        return true;
                    }
                }
                
                return false;
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 比较用户ID时出错:', error);
                return false;
            }
        }
        
        /**
         * 标准化用户ID为字符串
         */
        normalizeUserId(userId) {
            if (typeof userId === 'string') {
                return userId;
            } else if (typeof userId === 'object' && userId !== null) {
                return userId._serialized || 
                       userId.user || 
                       userId.id || 
                       String(userId);
            } else {
                return String(userId);
            }
        }
        
        /**
         * 检查当前用户是否在参与者列表中
         */
        isCurrentUserInParticipants(participants) {
            if (!participants || !Array.isArray(participants)) {
                console.warn('[GroupEventsHandler-WAJS] ⚠️ 参与者列表无效:', participants);
                return false;
            }
            
            if (!this.currentUserId && !this.currentLidUser) {
                console.warn('[GroupEventsHandler-WAJS] ⚠️ 当前用户信息未知');
                return false;
            }
            
            
            try {
                // 遍历参与者列表进行匹配
                for (const participantId of participants) {
                    
                    // 方法1: 使用标准ID比较
                    if (this.currentUserId && this.isSameUser(this.currentUserId, participantId)) {
                        return true;
                    }
                    
                    // 方法2: 使用LID用户信息比较
                    if (this.currentLidUser) {
                        // 比较完整的LID格式
                        if (this.isSameUser(this.currentLidUser._serialized, participantId)) {
                            return true;
                        }
                        
                        // 比较纯数字
                        const participantNumber = this.extractUserNumber(participantId);
                        if (participantNumber && participantNumber === this.currentLidUser.user) {
                            return true;
                        }
                    }
                }
                
                return false;
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 检查参与者列表时出错:', error);
                return false;
            }
        }
        
        /**
         * 设置事件监听器
         */
        async setupEventListeners() {
            
            try {
                // ========================================
                // 1. 监听群组参与者变动事件 (主要方法)
                // ========================================
                
                if (window.WPP && window.WPP.ev) {
                    // 监听群组参与者变动事件
                    const participantListener = (data) => {
                        this.handleGroupParticipantChange(data);
                    };
                    
                    window.WPP.ev.on('group.participant_changed', participantListener);
                    this.eventListeners.push({
                        target: window.WPP.ev,
                        event: 'group.participant_changed',
                        handler: participantListener
                    });
                    
                    
                    // ========================================
                    // 监听消息事件（用于群组链接检测）- 多种事件
                    // ========================================
                    
                    const messageListener = (data) => {
                        this.handleMessages(data);
                    };
                    
                    // 尝试多种消息事件
                    const messageEvents = [
                        'chat.new_message',
                        'chat.msg_received', 
                        'msg.new',
                        'message.new',
                        'messages.upsert'
                    ];
                    
                    for (const eventName of messageEvents) {
                        try {
                            window.WPP.ev.on(eventName, messageListener);
                            this.eventListeners.push({
                                target: window.WPP.ev,
                                event: eventName,
                                handler: messageListener
                            });
                        } catch (e) {
                            console.warn(`[GroupEventsHandler-WAJS] ⚠️ 无法设置事件 ${eventName}:`, e.message);
                        }
                    }
                }
                
                // ========================================
                // 2. 核心：使用 MsgStore 监听被踢出消息 (重新设计)
                // ========================================
                
                if (window.WPP && window.WPP.whatsapp && window.WPP.whatsapp.MsgStore) {
                    const msgStoreListener = (msg) => {
                        // 检查是否是群组通知消息 (被踢出/退出)
                        this.handleGroupNotificationMessage(msg);
                        
                        // 检查群组链接
                        this.handleMsgStoreMessage(msg);
                    };
                    
                    window.WPP.whatsapp.MsgStore.on('add', msgStoreListener);
                    this.eventListeners.push({
                        target: window.WPP.whatsapp.MsgStore,
                        event: 'add',
                        handler: msgStoreListener
                    });
                    
                }
                
                // ========================================
                // 3. 备用方案：使用 Store.Msg 监听
                // ========================================
                
                if (window.Store && window.Store.Msg) {
                    const storeMsgListener = (msg) => {
                        this.handleGroupNotificationMessage(msg);
                    };
                    
                    try {
                        window.Store.Msg.on('add', storeMsgListener);
                        this.eventListeners.push({
                            target: window.Store.Msg,
                            event: 'add',
                            handler: storeMsgListener
                        });
                    } catch (e) {
                        console.warn('[GroupEventsHandler-WAJS] ⚠️ Store.Msg 设置失败:', e.message);
                    }
                }
                
                // ========================================
                // 4. 第三备用方案：使用 WPP.on 直接监听
                // ========================================
                
                if (window.WPP && typeof window.WPP.on === 'function') {
                    const wppMessageListener = (msg) => {
                        this.handleGroupNotificationMessage(msg);
                        this.handleMsgStoreMessage(msg);
                    };
                    
                    try {
                        window.WPP.on('chat.new_message', wppMessageListener);
                        this.eventListeners.push({
                            target: window.WPP,
                            event: 'chat.new_message',
                            handler: wppMessageListener
                        });
                    } catch (e) {
                        console.warn('[GroupEventsHandler-WAJS] ⚠️ WPP.on 设置失败:', e.message);
                    }
                }
                
                // ========================================
                // 5. 第四备用方案：使用 WUPE 监听
                // ========================================
                
                if (window.WUPE && window.WUPE.ev) {
                    const wupeMessageListener = (msg) => {
                        console.log('[GroupEventsHandler-WAJS] 📨 [WUPE.ev] 收到消息');
                        this.handleGroupNotificationMessage(msg);
                        this.handleMsgStoreMessage(msg);
                    };
                    
                    try {
                        window.WUPE.ev.on('message', wupeMessageListener);
                        this.eventListeners.push({
                            target: window.WUPE.ev,
                            event: 'message',
                            handler: wupeMessageListener
                        });
                    } catch (e) {
                        console.warn('[GroupEventsHandler-WAJS] ⚠️ WUPE.ev 设置失败:', e.message);
                    }
                }
                
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 设置事件监听器失败:', error);
                throw error;
            }
        }
        
        /**
         * 处理群组通知消息 (核心：被踢出/退出消息检测)
         * 重新设计：监听被踢出消息，3秒后删除聊天
         * @param {Object} msg - 消息对象
         */
        handleGroupNotificationMessage(msg) {
            try {
                // 获取消息ID用于去重
                const msgId = msg?.id?._serialized || msg?.id?.id || msg?.id;
                if (!msgId) return;
                
                // 防止重复处理
                if (this.processedKickMessages.has(msgId)) {
                    return;
                }
                
                // 检查消息类型
                const msgType = msg?.type || msg?.__x_type;
                const msgSubtype = msg?.subtype || msg?.__x_subtype;
                
                // 🔧 扩展群组通知消息类型检测
                // gp2: 群组通知 (旧版)
                // notification_template: 通知模板
                // notification: 通知消息
                // e2e_notification: 端到端通知
                // protocol: 协议消息 (可能包含群组变动)
                // call_log: 通话记录 (有时也包含群组变动)
                const isGroupNotification = msgType === 'gp2' || 
                                           msgType === 'notification_template' ||
                                           msgType === 'notification' ||
                                           msgType === 'e2e_notification' ||
                                           msgType === 'protocol' ||
                                           msgType === 'call_log';
                
                // 🔧 额外检查：通过消息内容判断 (支持更多语言和格式)
                const body = msg?.body || msg?.caption || msg?.content || '';
                
                // 被踢出关键词 (中文、英文、葡萄牙语等)
                const kickKeywords = ['移除', 'removed', 'kicked', '踢出', '移除了你', 'removeu', 'expulsou'];
                const isRemoveMessage = kickKeywords.some(kw => body.toLowerCase().includes(kw.toLowerCase()));
                
                // 退出关键词
                const leaveKeywords = ['退出', 'left', '离开', 'quit', 'saiu', '退群'];
                const isLeaveMessage = leaveKeywords.some(kw => body.toLowerCase().includes(kw.toLowerCase()));
                
                // 🔧 检查聊天ID是否是群组
                const chatId = msg?.chatId?._serialized || msg?.from?._serialized || 
                              msg?.chat?.id?._serialized || msg?.to?._serialized || '';
                const isGroupChat = chatId.includes('@g.us');
                
                // 🔧 检查是否是当前用户被踢出的消息 (通过 isMe 或 isSentByMe 判断)
                const isAboutMe = msg?.isMe === false || msg?.isSentByMe === false;
                
                // 如果不是群组通知类型，也不是包含关键词的群组消息，则跳过
                if (!isGroupNotification && !(isGroupChat && (isRemoveMessage || isLeaveMessage))) {
                    return;
                }
                
                // 获取聊天ID
                if (!chatId) {
                    console.warn('[GroupEventsHandler-WAJS] ⚠️ 无法获取聊天ID');
                    return;
                }
                
                // 🔧 改进检测逻辑：优先使用消息内容判断
                // 检查是否是被踢出消息
                if (msgSubtype === 'remove' || isRemoveMessage || this.isKickMessage(msg)) {
                    this.handleKickNotification(msg, chatId, msgId);
                }
                // 检查是否是退出消息
                else if (msgSubtype === 'leave' || isLeaveMessage || this.isLeaveMessage(msg)) {
                    this.handleLeaveNotification(msg, chatId, msgId);
                } else {
                    console.log('[GroupEventsHandler-WAJS] ⏭️ 不是被踢出或退出消息，跳过');
                }
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 处理群组通知消息失败:', error);
            }
        }
        
        /**
         * 检查是否是被踢出消息
         * @param {Object} msg - 消息对象
         * @returns {boolean}
         */
        isKickMessage(msg) {
            try {
                // 🔧 方法1: 检查消息内容关键词 (支持更多语言)
                const body = msg?.body || msg?.caption || msg?.content || '';
                const kickKeywords = ['移除', 'removed', 'kicked', '踢出', '移除了你', 'removeu', 'expulsou', 'eliminado'];
                if (kickKeywords.some(kw => body.toLowerCase().includes(kw.toLowerCase()))) {
                    return true;
                }
                
                // 🔧 方法2: 检查 recipients 列表
                const recipients = msg?.recipients || msg?.recipientIds || [];
                if (recipients.length > 0) {
                    const isCurrentUserKicked = recipients.some(r => {
                        const recipientNumber = this.extractUserNumber(r);
                        return recipientNumber && recipientNumber === this.currentUserNumber;
                    });
                    
                    if (isCurrentUserKicked) {
                        console.log('[GroupEventsHandler-WAJS] 🎯 通过 recipients 检测到当前用户被踢出!');
                        return true;
                    }
                }
                
                // 🔧 方法3: 检查消息模板类型
                const templateParams = msg?.templateParams || msg?.__x_templateParams;
                if (templateParams) {
                    const isRemoveTemplate = templateParams.some && templateParams.some(p => 
                        p?.type === 'remove' || p?.action === 'remove'
                    );
                    if (isRemoveTemplate) {
                        console.log('[GroupEventsHandler-WAJS] 🎯 通过 templateParams 检测到被踢出!');
                        return true;
                    }
                }
                
                // 🔧 方法4: 检查 subtype 属性
                const subtype = msg?.subtype || msg?.__x_subtype;
                if (subtype === 'remove' || subtype === 'kick') {
                    console.log('[GroupEventsHandler-WAJS] 🎯 通过 subtype 检测到被踢出!');
                    return true;
                }
                
                // 🔧 方法5: 检查 protocolMessageKey 或其他特殊属性
                if (msg?.protocolMessageKey?.includes('remove') || msg?.protocolMessageKey?.includes('kick')) {
                    console.log('[GroupEventsHandler-WAJS] 🎯 通过 protocolMessageKey 检测到被踢出!');
                    return true;
                }
                
                return false;
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 检查被踢出消息失败:', error);
                return false;
            }
        }
        
        /**
         * 检查是否是退出消息
         * @param {Object} msg - 消息对象
         * @returns {boolean}
         */
        isLeaveMessage(msg) {
            try {
                // 🔧 方法1: 检查消息内容关键词 (支持更多语言)
                const body = msg?.body || msg?.caption || msg?.content || '';
                const leaveKeywords = ['退出', 'left', '离开', 'quit', 'saiu', '退群', 'salió', 'left the group'];
                if (leaveKeywords.some(kw => body.toLowerCase().includes(kw.toLowerCase()))) {
                    console.log('[GroupEventsHandler-WAJS] 🎯 通过消息内容检测到退出!');
                    return true;
                }
                
                // 🔧 方法2: 检查消息模板类型
                const templateParams = msg?.templateParams || msg?.__x_templateParams;
                if (templateParams) {
                    const isLeaveTemplate = templateParams.some && templateParams.some(p => 
                        p?.type === 'leave' || p?.action === 'leave'
                    );
                    if (isLeaveTemplate) {
                        console.log('[GroupEventsHandler-WAJS] 🎯 通过 templateParams 检测到退出!');
                        return true;
                    }
                }
                
                // 🔧 方法3: 检查 subtype 属性
                const subtype = msg?.subtype || msg?.__x_subtype;
                if (subtype === 'leave' || subtype === 'quit') {
                    console.log('[GroupEventsHandler-WAJS] 🎯 通过 subtype 检测到退出!');
                    return true;
                }
                
                // 🔧 方法4: 检查 protocolMessageKey 或其他特殊属性
                if (msg?.protocolMessageKey?.includes('leave') || msg?.protocolMessageKey?.includes('quit')) {
                    console.log('[GroupEventsHandler-WAJS] 🎯 通过 protocolMessageKey 检测到退出!');
                    return true;
                }
                
                return false;
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 检查退出消息失败:', error);
                return false;
            }
        }
        
        /**
         * 处理被踢出通知
         * @param {Object} msg - 消息对象
         * @param {string} chatId - 聊天ID
         * @param {string} msgId - 消息ID
         */
        async handleKickNotification(msg, chatId, msgId) {
            
            // 标记为已处理
            this.processedKickMessages.add(msgId);
            
            // 检查功能是否启用
            const enabled = localStorage.getItem('apagaexcluido') === 'true';
            
            if (!enabled) {
                return;
            }
            
            try {
                const groupName = await this.getGroupName(chatId);
                
                this.showNotification(`被移除出群组: ${groupName}，3秒后删除聊天`, 'warning');
                
                // 3秒后删除聊天
                this.scheduleDeleteChatWithDelay(chatId, groupName, '被移除出群组', 3000);
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 处理被踢出通知失败:', error);
            }
        }
        
        /**
         * 处理退出通知
         * @param {Object} msg - 消息对象
         * @param {string} chatId - 聊天ID
         * @param {string} msgId - 消息ID
         */
        async handleLeaveNotification(msg, chatId, msgId) {
            
            // 标记为已处理
            this.processedKickMessages.add(msgId);
            
            const enabled = localStorage.getItem('apagaeusai') === 'true';
            if (!enabled) {
                return;
            }
            
            try {
                const groupName = await this.getGroupName(chatId);
                this.showNotification(`退出群组: ${groupName}，3秒后删除聊天`, 'info');
                
                // 3秒后删除聊天
                this.scheduleDeleteChatWithDelay(chatId, groupName, '退出群组', 3000);
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 处理退出通知失败:', error);
            }
        }
        
        /**
         * 安排延迟删除聊天
         * @param {string} chatId - 聊天ID
         * @param {string} groupName - 群组名称
         * @param {string} reason - 删除原因
         * @param {number} delay - 延迟时间（毫秒）
         */
        scheduleDeleteChatWithDelay(chatId, groupName, reason, delay = 3000) {
            
            // 取消之前的删除任务（如果有）
            if (this.pendingDeletions.has(chatId)) {
                clearTimeout(this.pendingDeletions.get(chatId));
            }
            
            const timeoutId = setTimeout(async () => {
                try {
                    await this.deleteChat(chatId);
                    this.showNotification(`${reason}: ${groupName} - 聊天已删除`, 'success');
                } catch (error) {
                    console.error('[GroupEventsHandler-WAJS] ❌ 删除聊天失败:', error);
                    this.showNotification(`删除聊天失败: ${error.message}`, 'error');
                } finally {
                    this.pendingDeletions.delete(chatId);
                }
            }, delay);
            
            this.pendingDeletions.set(chatId, timeoutId);
        }
        
        /**
         * 处理群组参与者变动事件 (主要方法)
         * @param {Object} data - 事件数据
         */
        handleGroupParticipantChange(data) {
            
            if (!this.currentUserId && !this.currentLidUser) {
                console.warn('[GroupEventsHandler-WAJS] ⚠️ 当前用户信息未知，跳过处理');
                console.warn('[GroupEventsHandler-WAJS] ⚠️ currentUserId:', this.currentUserId);
                console.warn('[GroupEventsHandler-WAJS] ⚠️ currentLidUser:', this.currentLidUser);
                return;
            }
            
            try {
                // 检查当前用户是否受影响
                const isCurrentUserAffected = this.isCurrentUserInParticipants(data.participants);
                
                
                if (!isCurrentUserAffected) {
                    console.log('[GroupEventsHandler-WAJS] ⏭️ 当前用户未受影响，跳过');
                    return;
                }
                
                
                // 根据操作类型处理
                if (data.action === 'remove' || data.operation === 'remove') {
                    this.handleCurrentUserRemoved(data);
                } else if (data.action === 'leave' || data.operation === 'leave') {
                    this.handleCurrentUserLeft(data);
                }
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 处理群组参与者变动时出错:', error);
            }
        }
        
        /**
         * 处理当前用户被移除事件 (来自 participant_changed 事件)
         * @param {Object} data - 事件数据
         */
        async handleCurrentUserRemoved(data) {
            
            // 检查功能是否启用
            const enabled = localStorage.getItem('apagaexcluido') === 'true';
            
            if (!enabled) {
                console.log('[GroupEventsHandler-WAJS] ⏭️ 自动删除被踢出消息功能未启用，跳过删除');
                return;
            }
            
            try {
                const groupName = await this.getGroupName(data.groupId);
                const authorName = data.authorPushName || '管理员';
                
                
                this.showNotification(`被移除出群组: ${groupName}，3秒后删除聊天`, 'warning');
                
                // 使用新的3秒延迟删除方法
                this.scheduleDeleteChatWithDelay(data.groupId, groupName, '被移除出群组', 3000);
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 处理被移除事件失败:', error);
            }
        }
        
        /**
         * 处理当前用户退出事件 (来自 participant_changed 事件)
         * @param {Object} data - 事件数据
         */
        async handleCurrentUserLeft(data) {
            
            const enabled = localStorage.getItem('apagaeusai') === 'true';
            if (!enabled) {
                console.log('[GroupEventsHandler-WAJS] ⏭️ 自动删除退群消息功能未启用');
                return;
            }
            
            try {
                const groupName = await this.getGroupName(data.groupId);
                console.log(`[GroupEventsHandler-WAJS] 🚪 退出群组: ${groupName}`);
                this.showNotification(`退出群组: ${groupName}，3秒后删除聊天`, 'info');
                
                // 使用新的3秒延迟删除方法
                this.scheduleDeleteChatWithDelay(data.groupId, groupName, '退出群组', 3000);
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 处理退出事件失败:', error);
            }
        }
        
        /**
         * 处理消息事件 (用于群组链接检测)
         * @param {Object} data - 消息数据
         */
        handleMessages(data) {
            // 检查群组链接自动加入功能
            const enabled = localStorage.getItem('entralinksgrupos') === 'true';
            
            console.log('[GroupEventsHandler-WAJS] 📨 handleMessages 被调用, 功能状态:', enabled ? '已启用' : '未启用');
            console.log('[GroupEventsHandler-WAJS] 📨 消息数据类型:', typeof data);
            console.log('[GroupEventsHandler-WAJS] 📨 消息数据:', JSON.stringify(data, null, 2).substring(0, 500));
            
            if (!enabled) return;
            
            if (data.messages && Array.isArray(data.messages)) {
                console.log('[GroupEventsHandler-WAJS] 📨 处理消息数组, 数量:', data.messages.length);
                data.messages.forEach(msg => {
                    this.checkForGroupLinks(msg);
                });
            } else if (data.message) {
                // 单条消息格式
                console.log('[GroupEventsHandler-WAJS] 📨 处理单条消息');
                this.checkForGroupLinks(data.message);
            } else if (data.body || data.content || data.text) {
                // 直接是消息对象
                console.log('[GroupEventsHandler-WAJS] 📨 处理直接消息对象');
                this.checkForGroupLinks(data);
            } else {
                // 尝试直接处理
                console.log('[GroupEventsHandler-WAJS] 📨 尝试直接处理数据');
                this.checkForGroupLinks(data);
            }
        }
        
        /**
         * 处理 MsgStore 消息 (备用方案)
         * @param {Object} msg - 消息对象
         */
        handleMsgStoreMessage(msg) {
            // 检查群组链接自动加入功能
            const enabled = localStorage.getItem('entralinksgrupos') === 'true';
            
            console.log('[GroupEventsHandler-WAJS] 📨 handleMsgStoreMessage 被调用, 功能状态:', enabled ? '已启用' : '未启用');
            
            if (!enabled) return;
            
            // 备用消息处理
            if (msg && msg.type === 'gp2' && msg.subtype) {
                console.log('[GroupEventsHandler-WAJS] 📢 群组通知消息:', {
                    type: msg.type,
                    subtype: msg.subtype,
                    chatId: msg.chatId?._serialized
                });
            }
            
            // 检查群组链接
            this.checkForGroupLinks(msg);
        }
        
        /**
         * 检查群组链接
         * @param {Object} msg - 消息对象
         */
        checkForGroupLinks(msg) {
            const enabled = localStorage.getItem('entralinksgrupos') === 'true';
            if (!enabled) return;
            
            try {
                // 获取消息内容 - 支持多种格式
                let body = '';
                if (typeof msg === 'string') {
                    body = msg;
                } else if (msg) {
                    // 尝试多种属性
                    body = msg.body || msg.content || msg.text || msg.caption || msg.quotedMsg?.body || '';
                    
                    // 如果是对象，尝试获取嵌套的内容
                    if (!body && msg.message) {
                        body = msg.message.body || msg.message.content || msg.message.text || '';
                    }
                    
                    // 尝试 _data 属性
                    if (!body && msg._data) {
                        body = msg._data.body || msg._data.content || '';
                    }
                }
                
                console.log('[GroupEventsHandler-WAJS] 🔍 检查消息内容:', body ? body.substring(0, 100) : '(空)');
                
                if (!body || typeof body !== 'string') {
                    console.log('[GroupEventsHandler-WAJS] ⏭️ 消息内容为空或非字符串');
                    return;
                }
                
                // 检查是否包含群组链接
                if (body.includes('chat.whatsapp.com/')) {
                    console.log('[GroupEventsHandler-WAJS] 🔗 ✅ 检测到群组链接:', body.substring(0, 100) + '...');
                    
                    // 提取所有邀请码
                    const inviteCodes = this.extractAllInviteCodes(body);
                    
                    if (inviteCodes.length > 0) {
                        console.log('[GroupEventsHandler-WAJS] 🔗 找到邀请码:', inviteCodes);
                        
                        // 逐个加入
                        inviteCodes.forEach((code, index) => {
                            // 延迟加入，避免频率限制
                            setTimeout(() => {
                                this.autoJoinGroupSafe(code);
                            }, index * 3000); // 每个链接间隔3秒
                        });
                    }
                }
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 检查群组链接失败:', error);
            }
        }
        
        /**
         * 提取群组邀请码
         * @param {string} text - 包含链接的文本
         * @returns {string|null} 邀请码
         */
        extractInviteCode(text) {
            const urlRegex = /(?:https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9]{22})/;
            const match = text.match(urlRegex);
            return match ? match[1] : null;
        }
        
        /**
         * 提取所有群组邀请码
         * @param {string} text - 包含链接的文本
         * @returns {string[]} 邀请码数组
         */
        extractAllInviteCodes(text) {
            const urlRegex = /(?:https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9]{22})/g;
            const codes = [];
            let match;
            
            while ((match = urlRegex.exec(text)) !== null) {
                if (match[1] && match[1].length === 22) {
                    codes.push(match[1]);
                }
            }
            
            // 去重
            return [...new Set(codes)];
        }
        
        /**
         * 安全地自动加入群组（带防重复检查）
         * @param {string} inviteCode - 邀请码
         */
        async autoJoinGroupSafe(inviteCode) {
            // 检查是否已处理过
            if (this.processedInvites.has(inviteCode)) {
                console.log('[GroupEventsHandler-WAJS] ⏭️ 邀请码已处理过，跳过:', inviteCode);
                return;
            }
            
            // 标记为已处理
            this.processedInvites.add(inviteCode);
            
            console.log('[GroupEventsHandler-WAJS] 🔗 准备自动加入群组:', inviteCode);
            
            try {
                let groupName = '未知群组';
                
                // 先获取群组信息
                try {
                    if (window.WPP && window.WPP.group && window.WPP.group.getGroupInfoFromInviteCode) {
                        const groupInfo = await window.WPP.group.getGroupInfoFromInviteCode(inviteCode);
                        groupName = groupInfo?.subject || groupInfo?.name || '未知群组';
                        console.log('[GroupEventsHandler-WAJS] 📋 群组信息:', groupName);
                    }
                } catch (infoError) {
                    console.warn('[GroupEventsHandler-WAJS] ⚠️ 获取群组信息失败:', infoError.message);
                }
                
                // 只使用 WPP.group.join 方法（已验证成功）
                if (!window.WPP || !window.WPP.group || !window.WPP.group.join) {
                    throw new Error('WPP.group.join API 不可用');
                }
                
                console.log('[GroupEventsHandler-WAJS] 🎯 使用 WPP.group.join');
                const result = await window.WPP.group.join(inviteCode);
                
                console.log('[GroupEventsHandler-WAJS] ✅ 成功加入群组:', result);
                this.showNotification(`已自动加入群组: ${groupName}`, 'success');
                
                // 记录历史
                this.recordAutoJoin(inviteCode, groupName);
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 自动加入群组失败:', error);
                this.showNotification(`自动加入群组失败: ${error.message}`, 'error');
                
                // 从已处理列表移除，允许重试
                this.processedInvites.delete(inviteCode);
            }
        }
        
        /**
         * 自动加入群组（简单版本，保留兼容性）
         * @param {string} inviteCode - 邀请码
         */
        async autoJoinGroup(inviteCode) {
            return this.autoJoinGroupSafe(inviteCode);
        }
        
        /**
         * 获取群组名称
         * @param {string} groupId - 群组ID
         * @returns {string} 群组名称
         */
        async getGroupName(groupId) {
            try {
                if (window.WPP && window.WPP.chat) {
                    const chat = await window.WPP.chat.get(groupId);
                    return chat?.name || chat?.formattedTitle || '未知群组';
                }
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] 获取群组名称失败:', error);
            }
            return '未知群组';
        }
        
        /**
         * 安排删除对话 (兼容旧方法，使用3秒延迟)
         * @param {string} chatId - 对话 ID
         * @param {string} groupName - 群组名称
         * @param {string} reason - 删除原因
         */
        scheduleDeleteChat(chatId, groupName, reason) {
            // 调用新的延迟删除方法，使用3秒延迟
            this.scheduleDeleteChatWithDelay(chatId, groupName, reason, 3000);
        }
        
        /**
         * 删除对话 - 使用多种备用方法（增强版，支持重试）
         * @param {string} chatId - 对话 ID
         * @param {number} retryCount - 重试次数（默认3次）
         */
        async deleteChat(chatId, retryCount = 3) {
            console.log('[GroupEventsHandler-WAJS] 🗑️ ========================================');
            console.log('[GroupEventsHandler-WAJS] 🗑️ 开始删除对话:', chatId);
            console.log('[GroupEventsHandler-WAJS] 🗑️ 重试次数:', retryCount);
            console.log('[GroupEventsHandler-WAJS] 🗑️ ========================================');
            
            const errors = [];
            
            // 方法0: WPPBridgeClient.deleteChat (跨上下文，最优先)
            try {
                if (window.WPPBridgeClient && typeof window.WPPBridgeClient.deleteChat === 'function') {
                    console.log('[GroupEventsHandler-WAJS] 🔧 尝试方法0: WPPBridgeClient.deleteChat (跨上下文)');
                    const result = await window.WPPBridgeClient.deleteChat(chatId);
                    console.log('[GroupEventsHandler-WAJS] ✅ 方法0成功: WPPBridgeClient.deleteChat', result);
                    return true;
                }
            } catch (error) {
                console.warn('[GroupEventsHandler-WAJS] ⚠️ 方法0失败:', error.message);
                errors.push({ method: 'WPPBridgeClient.deleteChat', error: error.message });
            }
            
            // 方法1: WPP.chat.delete (首选)
            try {
                if (window.WPP?.chat?.delete) {
                    console.log('[GroupEventsHandler-WAJS] 🔧 尝试方法1: WPP.chat.delete');
                    await window.WPP.chat.delete(chatId);
                    console.log('[GroupEventsHandler-WAJS] ✅ 方法1成功: WPP.chat.delete');
                    return true;
                }
            } catch (error) {
                console.warn('[GroupEventsHandler-WAJS] ⚠️ 方法1失败:', error.message);
                errors.push({ method: 'WPP.chat.delete', error: error.message });
            }
            
            // 方法2: WPP.chat.deleteChat
            try {
                if (window.WPP?.chat?.deleteChat) {
                    console.log('[GroupEventsHandler-WAJS] 🔧 尝试方法2: WPP.chat.deleteChat');
                    await window.WPP.chat.deleteChat(chatId);
                    console.log('[GroupEventsHandler-WAJS] ✅ 方法2成功: WPP.chat.deleteChat');
                    return true;
                }
            } catch (error) {
                console.warn('[GroupEventsHandler-WAJS] ⚠️ 方法2失败:', error.message);
                errors.push({ method: 'WPP.chat.deleteChat', error: error.message });
            }
            
            // 方法3: WUPE.chat.deleteChat
            try {
                if (window.WUPE?.chat?.deleteChat) {
                    console.log('[GroupEventsHandler-WAJS] 🔧 尝试方法3: WUPE.chat.deleteChat');
                    await window.WUPE.chat.deleteChat(chatId);
                    console.log('[GroupEventsHandler-WAJS] ✅ 方法3成功: WUPE.chat.deleteChat');
                    return true;
                }
            } catch (error) {
                console.warn('[GroupEventsHandler-WAJS] ⚠️ 方法3失败:', error.message);
                errors.push({ method: 'WUPE.chat.deleteChat', error: error.message });
            }
            
            // 方法4: WUPE.deleteChat
            try {
                if (window.WUPE?.deleteChat) {
                    console.log('[GroupEventsHandler-WAJS] 🔧 尝试方法4: WUPE.deleteChat');
                    const result = await window.WUPE.deleteChat(chatId);
                    if (result && result.success) {
                        console.log('[GroupEventsHandler-WAJS] ✅ 方法4成功: WUPE.deleteChat');
                        return true;
                    }
                    throw new Error('WUPE.deleteChat 返回失败');
                }
            } catch (error) {
                console.warn('[GroupEventsHandler-WAJS] ⚠️ 方法4失败:', error.message);
                errors.push({ method: 'WUPE.deleteChat', error: error.message });
            }
            
            // 方法5: Store.Cmd.deleteChat (最底层API)
            try {
                if (window.Store?.Cmd?.deleteChat && window.Store?.Chat) {
                    console.log('[GroupEventsHandler-WAJS] 🔧 尝试方法5: Store.Cmd.deleteChat');
                    const chat = await window.Store.Chat.find(chatId);
                    if (chat) {
                        await window.Store.Cmd.deleteChat(chat);
                        console.log('[GroupEventsHandler-WAJS] ✅ 方法5成功: Store.Cmd.deleteChat');
                        return true;
                    } else {
                        throw new Error('聊天未找到');
                    }
                }
            } catch (error) {
                console.warn('[GroupEventsHandler-WAJS] ⚠️ 方法5失败:', error.message);
                errors.push({ method: 'Store.Cmd.deleteChat', error: error.message });
            }
            
            // 方法6: 使用 WPP.chat.sendClear + WPP.chat.archive (备用方案)
            try {
                if (window.WPP?.chat?.sendClear && window.WPP?.chat?.archive) {
                    console.log('[GroupEventsHandler-WAJS] 🔧 尝试方法6: 清空+归档');
                    await window.WPP.chat.sendClear(chatId);
                    await window.WPP.chat.archive(chatId);
                    console.log('[GroupEventsHandler-WAJS] ✅ 方法6成功: 聊天已清空并归档');
                    return true;
                }
            } catch (error) {
                console.warn('[GroupEventsHandler-WAJS] ⚠️ 方法6失败:', error.message);
                errors.push({ method: 'sendClear+archive', error: error.message });
            }
            
            // 所有方法都失败，尝试重试
            if (retryCount > 0) {
                console.warn(`[GroupEventsHandler-WAJS] ⚠️ 所有方法失败，${retryCount} 次重试后再试...`);
                await new Promise(resolve => setTimeout(resolve, 2000)); // 等待2秒
                return this.deleteChat(chatId, retryCount - 1);
            }
            
            // 所有方法和重试都失败
            console.error('[GroupEventsHandler-WAJS] ❌ ========================================');
            console.error('[GroupEventsHandler-WAJS] ❌ 所有删除方法都失败了!');
            console.error('[GroupEventsHandler-WAJS] ❌ 聊天ID:', chatId);
            console.error('[GroupEventsHandler-WAJS] ❌ 失败详情:');
            errors.forEach((e, i) => {
                console.error(`[GroupEventsHandler-WAJS] ❌   ${i + 1}. ${e.method}: ${e.error}`);
            });
            console.error('[GroupEventsHandler-WAJS] ❌ ========================================');
            
            // 检查 API 可用性
            console.error('[GroupEventsHandler-WAJS] 📋 API 可用性检查:');
            console.error('[GroupEventsHandler-WAJS] 📋   - WPPBridgeClient.deleteChat:', !!window.WPPBridgeClient?.deleteChat);
            console.error('[GroupEventsHandler-WAJS] 📋   - WPP.chat.delete:', !!window.WPP?.chat?.delete);
            console.error('[GroupEventsHandler-WAJS] 📋   - WPP.chat.deleteChat:', !!window.WPP?.chat?.deleteChat);
            console.error('[GroupEventsHandler-WAJS] 📋   - WUPE.chat.deleteChat:', !!window.WUPE?.chat?.deleteChat);
            console.error('[GroupEventsHandler-WAJS] 📋   - WUPE.deleteChat:', !!window.WUPE?.deleteChat);
            console.error('[GroupEventsHandler-WAJS] 📋   - Store.Cmd.deleteChat:', !!window.Store?.Cmd?.deleteChat);
            console.error('[GroupEventsHandler-WAJS] 📋   - WPP.chat.sendClear:', !!window.WPP?.chat?.sendClear);
            console.error('[GroupEventsHandler-WAJS] 📋   - WPP.chat.archive:', !!window.WPP?.chat?.archive);
            
            throw new Error(`所有删除方法都失败。尝试了 ${errors.length} 种方法。`);
        }
        
        /**
         * 显示通知
         * @param {string} message - 通知消息
         * @param {string} type - 通知类型
         */
        showNotification(message, type = 'info') {
            try {
                if (typeof toastr !== 'undefined') {
                    toastr[type](message);
                } else if (typeof alertify !== 'undefined') {
                    alertify.notify(message, type, 3);
                } else {
                    console.log(`[GroupEventsHandler-WAJS] [${type.toUpperCase()}] ${message}`);
                }
            } catch (error) {
                console.log(`[GroupEventsHandler-WAJS] [${type.toUpperCase()}] ${message}`);
            }
        }
        
        /**
         * 获取当前用户信息
         * @returns {Promise<Object|null>} 用户对象或null
         */
        async getCurrentUser() {
            try {
                // 方法1: WPP.contact.getMyContact
                if (window.WPP && window.WPP.contact && typeof window.WPP.contact.getMyContact === 'function') {
                    const user = await window.WPP.contact.getMyContact();
                    if (user) return user;
                }
                
                // 方法2: WPP.whatsapp.ContactStore
                if (window.WPP && window.WPP.whatsapp && window.WPP.whatsapp.ContactStore) {
                    const me = window.WPP.whatsapp.ContactStore.getModelsArray().find(c => c.isMe);
                    if (me) return me;
                }
                
                // 方法3: 备用 - WUPE API
                if (window.WUPE && window.WUPE.wa && typeof window.WUPE.wa.getMaybeMeUser === 'function') {
                    const user = window.WUPE.wa.getMaybeMeUser();
                    if (user) return user;
                }
                
                return null;
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 获取当前用户失败:', error);
                return null;
            }
        }
        
        /**
         * 获取群组名称
         * @param {string} chatId - 聊天ID
         * @returns {Promise<string>} 群组名称
         */
        async getGroupName(chatId) {
            try {
                // 方法1: WPP.chat.get
                if (window.WPP && window.WPP.chat && typeof window.WPP.chat.get === 'function') {
                    const chat = await window.WPP.chat.get(chatId);
                    if (chat) {
                        return chat.name || chat.formattedTitle || chat.contact?.name || '未知群组';
                    }
                }
                
                // 方法2: WPP.whatsapp.ChatStore
                if (window.WPP && window.WPP.whatsapp && window.WPP.whatsapp.ChatStore) {
                    const chat = window.WPP.whatsapp.ChatStore.get(chatId);
                    if (chat) {
                        return chat.name || chat.formattedTitle || chat.contact?.name || '未知群组';
                    }
                }
                
                // 方法3: 备用 - WUPE API
                if (window.WUPE && window.WUPE.wa && typeof window.WUPE.wa.getContact === 'function') {
                    const contact = window.WUPE.wa.getContact(chatId);
                    if (contact) {
                        return contact.name || contact.pushname || '未知群组';
                    }
                }
                
                return '未知群组';
                
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 获取群组名称失败:', error);
                return '未知群组';
            }
        }
        
        /**
         * 显示通知消息
         * @param {string} message - 消息内容
         * @param {string} type - 消息类型 ('success', 'error', 'warning', 'info')
         */
        showNotification(message, type = 'info') {
            try {
                // 优先使用 toastr
                if (typeof toastr !== 'undefined') {
                    toastr[type](message);
                }
                // 备用: alertify
                else if (typeof alertify !== 'undefined') {
                    alertify.notify(message, type, 3);
                }
                // 最后备用: console
                else {
                    console.log(`[${type.toUpperCase()}] ${message}`);
                }
            } catch (error) {
                console.log(`[${type.toUpperCase()}] ${message}`);
            }
        }
        
        /**
         * 添加消息到缓存
         * @param {string} messageId - 消息ID
         */
        addToMessageCache(messageId) {
            this.messageCache.set(messageId, Date.now());
            
            // 清理过期缓存
            if (this.messageCache.size > this.maxCacheSize) {
                const entries = Array.from(this.messageCache.entries());
                // 删除前50%的旧条目
                const deleteCount = Math.floor(this.maxCacheSize / 2);
                entries.slice(0, deleteCount).forEach(([key]) => {
                    this.messageCache.delete(key);
                });
                
                console.log(`[GroupEventsHandler-WAJS] 🧹 清理消息缓存: 删除 ${deleteCount} 条旧记录`);
            }
        }
        
        /**
         * 记录自动加入历史
         * @param {string} inviteCode - 邀请码
         * @param {string} groupName - 群组名称
         */
        recordAutoJoin(inviteCode, groupName) {
            try {
                const record = {
                    inviteCode,
                    groupName,
                    timestamp: Date.now(),
                    date: new Date().toISOString()
                };
                
                this.autoJoinHistory.push(record);
                
                // 只保留最近50条
                if (this.autoJoinHistory.length > 50) {
                    this.autoJoinHistory = this.autoJoinHistory.slice(-50);
                }
                
                // 保存到 localStorage
                this.saveAutoJoinHistory();
                
                console.log('[GroupEventsHandler-WAJS] 📊 已记录自动加入:', record);
                
            } catch (error) {
                console.warn('[GroupEventsHandler-WAJS] ⚠️ 记录自动加入失败:', error);
            }
        }
        
        /**
         * 加载自动加入历史
         * @returns {Array} 历史记录数组
         */
        loadAutoJoinHistory() {
            try {
                const data = localStorage.getItem('autoJoinHistory');
                return data ? JSON.parse(data) : [];
            } catch (error) {
                console.warn('[GroupEventsHandler-WAJS] ⚠️ 加载自动加入历史失败:', error);
                return [];
            }
        }
        
        /**
         * 保存自动加入历史
         */
        saveAutoJoinHistory() {
            try {
                localStorage.setItem('autoJoinHistory', JSON.stringify(this.autoJoinHistory));
            } catch (error) {
                console.warn('[GroupEventsHandler-WAJS] ⚠️ 保存自动加入历史失败:', error);
            }
        }
        
        /**
         * 获取统计信息
         * @returns {Object} 统计数据
         */
        getStats() {
            return {
                isInitialized: this.isInitialized,
                isWPPReady: this.isWPPReady,
                eventListenersCount: this.eventListeners.length,
                processedInvitesCount: this.processedInvites.size,
                messageCacheSize: this.messageCache.size,
                pendingDeletionsCount: this.pendingDeletions.size,
                processedKickMessagesCount: this.processedKickMessages.size,
                autoJoinHistoryCount: this.autoJoinHistory.length,
                settings: {
                    apagaexcluido: localStorage.getItem('apagaexcluido') === 'true',
                    apagaeusai: localStorage.getItem('apagaeusai') === 'true',
                    entralinksgrupos: localStorage.getItem('entralinksgrupos') === 'true'
                },
                version: '1.2.0'
            };
        }
        
        /**
         * 清空缓存和历史
         */
        clearCache() {
            console.log('[GroupEventsHandler-WAJS] 🧹 清空缓存和历史...');
            
            this.messageCache.clear();
            this.processedInvites.clear();
            this.processedKickMessages.clear();
            this.autoJoinHistory = [];
            this.saveAutoJoinHistory();
            
            // 取消所有待处理的删除任务
            this.pendingDeletions.forEach((timeoutId) => {
                clearTimeout(timeoutId);
            });
            this.pendingDeletions.clear();
            
            console.log('[GroupEventsHandler-WAJS] ✅ 缓存已清空');
        }
        
        /**
         * 销毁事件处理器
         */
        destroy() {
            console.log('[GroupEventsHandler-WAJS] 🛑 销毁事件处理器...');
            
            // 移除所有事件监听器
            this.eventListeners.forEach(({ target, event, handler }) => {
                try {
                    if (target && typeof target.off === 'function') {
                        target.off(event, handler);
                    }
                } catch (error) {
                    console.warn('[GroupEventsHandler-WAJS] ⚠️ 移除监听器失败:', error);
                }
            });
            this.eventListeners = [];
            
            // 取消所有待处理的删除任务
            this.pendingDeletions.forEach((timeoutId) => {
                clearTimeout(timeoutId);
            });
            this.pendingDeletions.clear();
            
            // 清空缓存
            this.messageCache.clear();
            this.processedInvites.clear();
            this.processedKickMessages.clear();
            
            this.isInitialized = false;
            this.isWPPReady = false;
            
            console.log('[GroupEventsHandler-WAJS] ✅ 事件处理器已销毁');
        }
        
        /**
         * 手动测试加入群组 - 用于调试
         * @param {string} linkOrCode - 群组链接或邀请码
         */
        async testJoinGroup(linkOrCode) {
            console.log('[GroupEventsHandler-WAJS] 🧪 手动测试加入群组:', linkOrCode);
            
            let inviteCode = linkOrCode;
            
            // 如果是完整链接，提取邀请码
            if (linkOrCode.includes('chat.whatsapp.com/')) {
                const match = linkOrCode.match(/chat\.whatsapp\.com\/([A-Za-z0-9]{22})/);
                if (match) {
                    inviteCode = match[1];
                }
            }
            
            if (!inviteCode || inviteCode.length !== 22) {
                console.error('[GroupEventsHandler-WAJS] ❌ 无效的邀请码:', inviteCode);
                return { success: false, error: '无效的邀请码' };
            }
            
            console.log('[GroupEventsHandler-WAJS] 🔗 邀请码:', inviteCode);
            
            // 清除已处理标记，允许重新加入
            this.processedInvites.delete(inviteCode);
            
            try {
                await this.autoJoinGroupSafe(inviteCode);
                return { success: true, inviteCode };
            } catch (error) {
                console.error('[GroupEventsHandler-WAJS] ❌ 测试加入失败:', error);
                return { success: false, error: error.message };
            }
        }
        
        /**
         * 检查消息监听器状态
         */
        checkListenerStatus() {
            console.log('[GroupEventsHandler-WAJS] 📊 监听器状态检查:');
            console.log('  - 已初始化:', this.isInitialized);
            console.log('  - WPP就绪:', this.isWPPReady);
            console.log('  - 监听器数量:', this.eventListeners.length);
            console.log('  - 自动加入功能:', localStorage.getItem('entralinksgrupos') === 'true' ? '✅ 已启用' : '❌ 未启用');
            
            this.eventListeners.forEach((listener, index) => {
                console.log(`  - 监听器 ${index + 1}: ${listener.event}`);
            });
            
            // 检查 WPP API 状态
            console.log('[GroupEventsHandler-WAJS] 📊 WPP API 状态:');
            console.log('  - WPP:', !!window.WPP);
            console.log('  - WPP.ev:', !!window.WPP?.ev);
            console.log('  - WPP.group:', !!window.WPP?.group);
            console.log('  - WPP.group.join:', !!window.WPP?.group?.join);
            console.log('  - WPP.whatsapp.MsgStore:', !!window.WPP?.whatsapp?.MsgStore);
            
            return this.getStats();
        }
    }
    
    // ========================================
    // 创建单例并全局暴露
    // ========================================
    
    const groupEventsHandlerWAJS = new GroupEventsHandlerWAJS();
    
    // 全局暴露（用于调试和手动控制）
    window.GroupEventsHandlerWAJS = groupEventsHandlerWAJS;
    
    // 便捷测试函数
    window.testAutoJoinGroup = async function(link) {
        if (!link) {
            console.log('用法: testAutoJoinGroup("https://chat.whatsapp.com/XXXXXX")');
            return;
        }
        return await groupEventsHandlerWAJS.testJoinGroup(link);
    };
    
    window.checkGroupAutoJoinStatus = function() {
        return groupEventsHandlerWAJS.checkListenerStatus();
    };
    
    // 导出单例（用于模块导入）
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = groupEventsHandlerWAJS;
    }
    
    console.log('[GroupEventsHandler-WAJS] ✅ 群组事件处理器已加载 (v1.2.0)，使用 window.GroupEventsHandlerWAJS 访问');
    console.log('[GroupEventsHandler-WAJS] 💡 调用 window.GroupEventsHandlerWAJS.init() 来启动');
    console.log('[GroupEventsHandler-WAJS] 💡 测试命令:');
    console.log('  - testAutoJoinGroup("链接") - 手动测试加入群组');
    console.log('  - checkGroupAutoJoinStatus() - 检查监听器状态');
    console.log('[GroupEventsHandler-WAJS] 📋 新功能: 增强消息检测，支持更多语言和消息格式');
    
})();

