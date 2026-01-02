/**
 * 联系人上线通知功能 - 完整实现
 * Contact Online Notification Feature - Complete Implementation
 * 
 * 基于分析文档 CONTACT-ONLINE-NOTIFY-ANALYSIS.md 的推荐方案 2
 * 直接使用 Store.Chat.presence 监听联系人状态变化
 * 
 * @version 1.0.0
 * @date 2025-01-XX
 */

(function() {
    'use strict';
    
    console.log('[ContactOnlineNotify] 🔔 初始化联系人上线通知模块...');
    
    /**
     * 联系人上线通知管理器
     */
    class ContactOnlineNotifyManager {
        constructor() {
            this.isEnabled = false;
            this.isInitialized = false;
            this.lastPresenceState = new Map(); // 存储上次的在线状态
            this.presenceListeners = new Map(); // 存储 presence 监听器
            this.subscribedChats = new Set(); // 已订阅的聊天
            this.checkInterval = null;
            this.notificationQueue = []; // 通知队列，防止短时间内重复通知
            this.notificationCooldown = 60000; // 60秒冷却时间
            this.presenceLog = []; // 状态变更日志
            this.maxLogSize = 100; // 最大日志条数
        }
        
        /**
         * 记录状态变更到日志
         */
        logPresenceChange(contactId, contactName, eventType, oldState, newState, details = {}) {
            const logEntry = {
                timestamp: Date.now(),
                time: new Date().toLocaleString('zh-CN', { 
                    hour12: false,
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                }),
                contactId: contactId,
                contactName: contactName,
                eventType: eventType,
                oldState: oldState,
                newState: newState,
                details: details
            };
            
            // 添加到日志数组
            this.presenceLog.unshift(logEntry);
            
            // 限制日志大小
            if (this.presenceLog.length > this.maxLogSize) {
                this.presenceLog = this.presenceLog.slice(0, this.maxLogSize);
            }
            
            // 输出到控制台
            const stateChange = oldState === newState ? '保持' : (newState ? '上线 🟢' : '下线 🔴');
            console.log(
                `[ContactOnlineNotify] 📝 [${logEntry.time}] ${contactName} (${contactId})\n` +
                `  事件类型: ${eventType}\n` +
                `  状态变化: ${oldState ? '在线' : '离线'} → ${newState ? '在线' : '离线'} (${stateChange})\n` +
                `  详细信息:`, details
            );
            
            // 保存到 localStorage（可选）
            try {
                const recentLogs = this.presenceLog.slice(0, 50); // 只保存最近50条
                localStorage.setItem('contactOnlineNotifyLogs', JSON.stringify(recentLogs));
            } catch (e) {
                // 忽略存储错误
            }
            
            // 触发自定义事件，供外部监听
            window.dispatchEvent(new CustomEvent('WUPE_PRESENCE_LOG', {
                detail: logEntry
            }));
        }
        
        /**
         * 获取日志
         */
        getLogs(limit = 50) {
            return this.presenceLog.slice(0, limit);
        }
        
        /**
         * 清除日志
         */
        clearLogs() {
            this.presenceLog = [];
            localStorage.removeItem('contactOnlineNotifyLogs');
            console.log('[ContactOnlineNotify] 🗑️ 日志已清除');
        }
        
        /**
         * 导出日志为 JSON
         */
        exportLogs() {
            const data = {
                exportTime: new Date().toISOString(),
                totalLogs: this.presenceLog.length,
                logs: this.presenceLog
            };
            
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `presence-logs-${Date.now()}.json`;
            a.click();
            URL.revokeObjectURL(url);
            
            console.log('[ContactOnlineNotify] 📤 日志已导出');
        }
        
        /**
         * 显示日志统计
         */
        showLogStats() {
            const stats = {
                totalLogs: this.presenceLog.length,
                onlineEvents: this.presenceLog.filter(log => log.newState === true).length,
                offlineEvents: this.presenceLog.filter(log => log.newState === false).length,
                uniqueContacts: new Set(this.presenceLog.map(log => log.contactId)).size,
                eventTypes: {}
            };
            
            // 统计事件类型
            this.presenceLog.forEach(log => {
                stats.eventTypes[log.eventType] = (stats.eventTypes[log.eventType] || 0) + 1;
            });
            
            console.log('[ContactOnlineNotify] 📊 日志统计:');
            console.table(stats);
            
            return stats;
        }
        
        /**
         * 初始化
         */
        async init() {
            if (this.isInitialized) {
                console.log('[ContactOnlineNotify] ⚠️ 已经初始化，跳过');
                return;
            }
            
            try {
                // 等待 Store 加载
                await this.waitForStore();
                
                // 加载配置
                this.loadSettings();
                
                console.log('[ContactOnlineNotify] 📋 初始化状态:', {
                    isEnabled: this.isEnabled
                });
                
                // 🔴 关键：只有在明确启用时才开始监听
                if (this.isEnabled === true) {
                    await this.start();
                    console.log('[ContactOnlineNotify] ✅ 监听已启动');
                } else {
                    console.log('[ContactOnlineNotify] ⛔ 功能未启用，不启动监听');
                }
                
                this.isInitialized = true;
                console.log('[ContactOnlineNotify] ✅ 初始化完成');
            } catch (error) {
                console.error('[ContactOnlineNotify] ❌ 初始化失败:', error);
            }
        }
        
        /**
         * 等待 Store 加载
         */
        waitForStore() {
            return new Promise((resolve) => {
                const checkStore = () => {
                    if (window.Store && window.Store.Chat && window.Store.Contact) {
                        resolve();
                    } else {
                        setTimeout(checkStore, 500);
                    }
                };
                checkStore();
            });
        }
        
        /**
         * 加载设置
         */
        loadSettings() {
            // 优先检查新的配置系统
            try {
                const configStr = localStorage.getItem('wupe_config');
                if (configStr) {
                    const config = JSON.parse(configStr);
                    // 只要 notifications 对象存在，就使用新配置系统的值（即使是 undefined 也视为 false）
                    if (config.notifications) {
                        // 明确检查是否为 true，其他情况都视为 false
                        this.isEnabled = config.notifications.contactOnlineOffline === true;
                        console.log('[ContactOnlineNotify] 📋 从新配置系统加载设置:', {
                            enabled: this.isEnabled,
                            configValue: config.notifications.contactOnlineOffline
                        });
                        
                        // 清除所有旧键，避免冲突（无论新配置是什么值）
                        const oldKeys = ['contactonlinenotify', 'contactOnlineNotify', 'notificaronline'];
                        oldKeys.forEach(key => {
                            if (localStorage.getItem(key) !== null) {
                                console.log(`[ContactOnlineNotify] 🧹 清除旧键: ${key}`);
                                localStorage.removeItem(key);
                            }
                        });
                        
                        return;
                    }
                }
            } catch (e) {
                console.warn('[ContactOnlineNotify] 解析配置失败，使用降级方案:', e);
            }
            
            // 降级方案：检查旧的 localStorage 键（仅在新配置系统不存在时使用）
            const keys = ['contactonlinenotify', 'contactOnlineNotify', 'notificaronline'];
            this.isEnabled = keys.some(key => localStorage.getItem(key) === 'true');
            
            console.log('[ContactOnlineNotify] 📋 从旧键加载设置:', {
                enabled: this.isEnabled,
                checkedKeys: keys,
                values: keys.map(k => localStorage.getItem(k))
            });
        }
        
        /**
         * 启动监听
         */
        async start() {
            if (!window.Store || !window.Store.Chat) {
                console.warn('[ContactOnlineNotify] ⚠️ Store.Chat 不可用');
                return;
            }
            
            console.log('[ContactOnlineNotify] 🚀 启动联系人在线监听...');
            
            try {
                // 方法1: 订阅所有联系人的 presence
                await this.subscribeAllContacts();
                
                // 方法2: 设置定期检查（作为备用）
                this.startPeriodicCheck();
                
                console.log('[ContactOnlineNotify] ✅ 监听已启动');
            } catch (error) {
                console.error('[ContactOnlineNotify] ❌ 启动失败:', error);
            }
        }
        
        /**
         * 停止监听
         */
        stop() {
            console.log('[ContactOnlineNotify] 🛑 停止联系人在线监听...');
            
            // 移除所有 presence 监听器
            this.presenceListeners.forEach((listeners, chatId) => {
                try {
                    const chat = window.Store.Chat.get(chatId);
                    if (chat && chat.presence && chat.presence.off) {
                        // 如果 listeners 是对象（包含多个事件监听器）
                        if (typeof listeners === 'object' && !Array.isArray(listeners)) {
                            Object.entries(listeners).forEach(([eventName, listener]) => {
                                chat.presence.off(eventName, listener);
                            });
                        } else {
                            // 兼容旧版本（单个监听器）
                            chat.presence.off('change:isOnline', listeners);
                        }
                    }
                } catch (e) {
                    console.warn('[ContactOnlineNotify] 移除监听器失败:', e);
                }
            });
            this.presenceListeners.clear();
            this.subscribedChats.clear();
            
            // 停止定期检查
            if (this.checkInterval) {
                clearInterval(this.checkInterval);
                this.checkInterval = null;
            }
            
            console.log('[ContactOnlineNotify] ✅ 监听已停止');
        }
        
        /**
         * 订阅所有联系人的 presence
         */
        async subscribeAllContacts() {
            if (!window.Store || !window.Store.Chat) return;
            
            console.log('[ContactOnlineNotify] 📡 订阅所有联系人的 presence...');
            
            try {
                // 获取所有聊天
                const chats = window.Store.Chat.getModelsArray ? 
                    window.Store.Chat.getModelsArray() : 
                    (window.Store.Chat.models || []);
                
                let subscribed = 0;
                let failed = 0;
                
                for (const chat of chats) {
                    try {
                        // 只处理用户聊天（不包括群组和自己）
                        if (!chat.isUser || chat.isMe) continue;
                        
                        const chatId = chat.id._serialized || chat.id.toString();
                        
                        // 如果已经订阅过，跳过
                        if (this.subscribedChats.has(chatId)) continue;
                        
                        // 订阅 presence
                        if (chat.presence && typeof chat.presence.subscribe === 'function') {
                            await chat.presence.subscribe();
                            this.subscribedChats.add(chatId);
                            
                            // 监听多个 presence 事件
                            const createListener = (eventName) => {
                                return (model, value) => {
                                    // 根据不同的事件类型处理
                                    let isOnline = false;
                                    let chatstate = null;
                                    
                                    if (eventName === 'change:isOnline') {
                                        // change:isOnline 事件，value 就是 isOnline 状态
                                        isOnline = value === true;
                                    } else if (eventName === 'change:chatstate') {
                                        // change:chatstate 事件，检查 chatstate
                                        chatstate = model?.chatstate || value;
                                        isOnline = chatstate === 'composing' || chatstate === 'available';
                                    } else if (eventName === 'change') {
                                        // 通用 change 事件，检查 isOnline 属性
                                        isOnline = model?.isOnline === true || chat.presence?.isOnline === true;
                                    }
                                    
                                    console.log(`[ContactOnlineNotify] 🔔 [${eventName}] ${chatId}:`, {
                                        model: model,
                                        value: value,
                                        isOnline: isOnline,
                                        chatstate: chatstate || model?.chatstate
                                    });
                                    
                                    // 传递事件类型和详细信息到处理函数
                                    this.handlePresenceChange(chat, isOnline, eventName, {
                                        model: model,
                                        value: value,
                                        chatstate: chatstate || model?.chatstate
                                    });
                                };
                            };
                            
                            if (chat.presence.on) {
                                // 监听多个事件，确保能捕获到状态变化
                                const events = ['change:isOnline', 'change:chatstate', 'change'];
                                const listeners = {};
                                
                                events.forEach(eventName => {
                                    const listener = createListener(eventName);
                                    chat.presence.on(eventName, listener);
                                    listeners[eventName] = listener;
                                });
                                
                                this.presenceListeners.set(chatId, listeners);
                            }
                            
                            subscribed++;
                        }
                    } catch (e) {
                        failed++;
                        console.warn('[ContactOnlineNotify] 订阅失败:', chat.id, e.message);
                    }
                }
                
                console.log(`[ContactOnlineNotify] ✅ 订阅完成: 成功 ${subscribed}, 失败 ${failed}`);
                
                // 尝试使用 WPP API 作为补充
                this.setupWPPListener();
            } catch (error) {
                console.error('[ContactOnlineNotify] ❌ 订阅失败:', error);
            }
        }
        
        /**
         * 设置 WPP API 监听器（补充方案）
         */
        setupWPPListener() {
            try {
                if (window.WPP && window.WPP.whatsapp && window.WPP.whatsapp.PresenceStore) {
                    console.log('[ContactOnlineNotify] 📡 设置 WPP.PresenceStore 监听器...');
                    
                    window.WPP.whatsapp.PresenceStore.on('change:chatstate', (model) => {
                        const chatId = model.id?._serialized || model.id;
                        const chatstate = model.chatstate;
                        const isOnline = chatstate === 'composing' || chatstate === 'available';
                        
                        console.log(`[ContactOnlineNotify] 🔔 [WPP.PresenceStore] ${chatId}:`, {
                            chatstate: chatstate,
                            isOnline: isOnline
                        });
                        
                        // 获取对应的 chat 对象
                        const chat = window.Store.Chat.get(chatId);
                        if (chat && chat.isUser && !chat.isMe) {
                            this.handlePresenceChange(chat, isOnline, 'WPP.PresenceStore', {
                                chatstate: chatstate,
                                source: 'WPP API'
                            });
                        }
                    });
                    
                    console.log('[ContactOnlineNotify] ✅ WPP.PresenceStore 监听器已设置');
                }
            } catch (e) {
                console.warn('[ContactOnlineNotify] ⚠️ WPP 监听器设置失败:', e);
            }
        }
        
        /**
         * 处理 presence 变化
         */
        handlePresenceChange(chat, isOnline, eventType = 'unknown', details = {}) {
            if (!chat || chat.isMe) return;
            
            // 🔴 关键检查：如果功能未启用，直接返回（不记录日志，不发送通知）
            if (!this.isEnabled) {
                return;
            }
            
            const chatId = chat.id._serialized || chat.id.toString();
            const chatName = this.getContactName(chat);
            const wasOnline = this.lastPresenceState.get(chatId);
            
            // 记录状态变更到日志
            this.logPresenceChange(chatId, chatName, eventType, wasOnline, isOnline, {
                ...details,
                chatstate: chat.presence?.chatstate,
                presenceIsOnline: chat.presence?.isOnline,
                timestamp: Date.now()
            });
            
            // 状态变化时发送通知
            if (isOnline && !wasOnline) {
                // 从离线变为在线
                console.log(`[ContactOnlineNotify] 🟢 检测到上线: ${chatName} (${chatId})`);
                this.notifyContactOnline(chat);
            } else if (!isOnline && wasOnline) {
                // 从在线变为离线
                console.log(`[ContactOnlineNotify] 🔴 检测到下线: ${chatName} (${chatId})`);
                this.notifyContactOffline(chat);
            } else if (isOnline === wasOnline) {
                console.log(`[ContactOnlineNotify] ⚪ 状态保持: ${chatName} (${chatId}) - ${isOnline ? '在线' : '离线'}`);
            }
            
            // 更新状态
            this.lastPresenceState.set(chatId, isOnline);
        }
        
        /**
         * 开始定期检查（备用方案）
         */
        startPeriodicCheck() {
            if (this.checkInterval) return;
            
            console.log('[ContactOnlineNotify] ⏰ 启动定期检查（备用方案）...');
            
            this.checkInterval = setInterval(() => {
                this.checkPresenceChanges();
            }, 10000); // 每10秒检查一次
        }
        
        /**
         * 检查在线状态变化（备用方案）
         */
        checkPresenceChanges() {
            // 🔴 关键检查：如果功能未启用，直接返回
            if (!this.isEnabled) {
                return;
            }
            
            if (!window.Store || !window.Store.Contact) return;
            
            try {
                const contacts = window.Store.Contact.getModelsArray ? 
                    window.Store.Contact.getModelsArray() : 
                    (window.Store.Contact.models || []);
                
                contacts.forEach(contact => {
                    if (!contact.isUser || contact.isMe) return;
                    
                    const id = contact.id._serialized || contact.id.toString();
                    const isOnline = contact.isOnline || contact.presence === 'available';
                    const wasOnline = this.lastPresenceState.get(id);
                    
                    // 只在状态变化时记录和通知
                    if (isOnline !== wasOnline) {
                        // 获取对应的 chat 对象
                        const chat = window.Store.Chat.get(id);
                        if (chat) {
                            this.handlePresenceChange(chat, isOnline, 'polling', {
                                source: '定期检查',
                                contactIsOnline: contact.isOnline,
                                contactPresence: contact.presence
                            });
                        }
                    }
                });
            } catch (e) {
                console.warn('[ContactOnlineNotify] 定期检查失败:', e);
            }
        }
        
        /**
         * 获取联系人昵称
         */
        getContactName(contact) {
            // 优先使用 pushname（账号昵称）
            if (contact.pushname) {
                return contact.pushname;
            }
            
            // 尝试从 contact 对象获取
            if (contact.contact && contact.contact.pushname) {
                return contact.contact.pushname;
            }
            
            // 尝试从 Store.Contact 获取
            try {
                const contactId = contact.id._serialized || contact.id.toString();
                const storeContact = window.Store.Contact.get(contactId);
                if (storeContact && storeContact.pushname) {
                    return storeContact.pushname;
                }
            } catch (e) {
                // 忽略错误
            }
            
            // 降级方案：使用其他名称
            return contact.name || contact.formattedName || contact.verifiedName || '联系人';
        }
        
        /**
         * 发送联系人上线通知
         */
        notifyContactOnline(contact) {
            // 🔴 关键检查：如果功能未启用，直接返回
            if (!this.isEnabled) {
                console.log(`[ContactOnlineNotify] ⛔ 功能未启用，跳过上线通知`);
                return;
            }
            
            const contactId = contact.id._serialized || contact.id.toString();
            
            // 检查是否在冷却时间内
            if (this.isInCooldown(contactId, 'online')) {
                console.log(`[ContactOnlineNotify] ⏳ ${contactId} 上线通知在冷却时间内，跳过`);
                return;
            }
            
            // 检查特定联系人过滤
            if (!this.shouldNotify(contactId)) {
                console.log(`[ContactOnlineNotify] 🚫 ${contactId} 不在通知列表中，跳过`);
                return;
            }
            
            // 获取联系人昵称
            const name = this.getContactName(contact);
            
            console.log(`[ContactOnlineNotify] 🔔 发送上线通知: ${name}`);
            
            // 添加到冷却队列
            this.addToCooldown(contactId, 'online');
            
            // 方法1: 使用 toastr 通知（如果可用）
            if (typeof toastr !== 'undefined') {
                this.showToastrNotification(contact, name, true);
            } 
            // 方法2: 使用浏览器通知
            else if (Notification.permission === 'granted') {
                this.showBrowserNotification(contact, name, true);
            }
            // 方法3: 使用自定义 toast
            else {
                this.showCustomToast(contact, name, true);
            }
            
            // 播放通知声音（如果启用）
            this.playNotificationSound();
            
            // 发送自定义事件
            window.dispatchEvent(new CustomEvent('WUPE_CONTACT_ONLINE', {
                detail: {
                    id: contactId,
                    name: name,
                    timestamp: Date.now()
                }
            }));
        }
        
        /**
         * 发送联系人下线通知
         */
        notifyContactOffline(contact) {
            // 🔴 关键检查：如果功能未启用，直接返回
            if (!this.isEnabled) {
                console.log(`[ContactOnlineNotify] ⛔ 功能未启用，跳过下线通知`);
                return;
            }
            
            const contactId = contact.id._serialized || contact.id.toString();
            
            // 检查是否在冷却时间内
            if (this.isInCooldown(contactId, 'offline')) {
                console.log(`[ContactOnlineNotify] ⏳ ${contactId} 下线通知在冷却时间内，跳过`);
                return;
            }
            
            // 检查特定联系人过滤
            if (!this.shouldNotify(contactId)) {
                console.log(`[ContactOnlineNotify] 🚫 ${contactId} 不在通知列表中，跳过`);
                return;
            }
            
            // 获取联系人昵称
            const name = this.getContactName(contact);
            
            console.log(`[ContactOnlineNotify] 🔔 发送下线通知: ${name}`);
            
            // 添加到冷却队列
            this.addToCooldown(contactId, 'offline');
            
            // 方法1: 使用 toastr 通知（如果可用）
            if (typeof toastr !== 'undefined') {
                this.showToastrNotification(contact, name, false);
            } 
            // 方法2: 使用浏览器通知
            else if (Notification.permission === 'granted') {
                this.showBrowserNotification(contact, name, false);
            }
            // 方法3: 使用自定义 toast
            else {
                this.showCustomToast(contact, name, false);
            }
            
            // 发送自定义事件
            window.dispatchEvent(new CustomEvent('WUPE_CONTACT_OFFLINE', {
                detail: {
                    id: contactId,
                    name: name,
                    timestamp: Date.now()
                }
            }));
        }
        
        /**
         * 检查是否应该通知该联系人
         */
        shouldNotify(contactId) {
            // 检查是否启用了特定联系人通知
            const specificEnabled = localStorage.getItem('specificcontactnotify') === 'true' ||
                                   localStorage.getItem('notificarespecifico') === 'true';
            
            if (!specificEnabled) {
                // 未启用特定联系人过滤，通知所有人
                return true;
            }
            
            // 获取特定联系人列表
            const specificContactsStr = localStorage.getItem('specificContactsForNotify') || '[]';
            try {
                const specificContacts = JSON.parse(specificContactsStr);
                return specificContacts.includes(contactId);
            } catch (e) {
                console.warn('[ContactOnlineNotify] 解析特定联系人列表失败:', e);
                return true;
            }
        }
        
        /**
         * 检查是否在冷却时间内
         * @param {string} contactId - 联系人ID
         * @param {string} eventType - 事件类型 ('online' 或 'offline')
         */
        isInCooldown(contactId, eventType) {
            const now = Date.now();
            const lastNotification = this.notificationQueue.find(item => 
                item.contactId === contactId && item.eventType === eventType
            );
            
            if (lastNotification) {
                return (now - lastNotification.timestamp) < this.notificationCooldown;
            }
            
            return false;
        }
        
        /**
         * 添加到冷却队列
         * @param {string} contactId - 联系人ID
         * @param {string} eventType - 事件类型 ('online' 或 'offline')
         */
        addToCooldown(contactId, eventType) {
            const now = Date.now();
            
            // 移除旧的记录
            this.notificationQueue = this.notificationQueue.filter(item => 
                (now - item.timestamp) < this.notificationCooldown
            );
            
            // 添加新记录
            this.notificationQueue.push({
                contactId: contactId,
                eventType: eventType,
                timestamp: now
            });
        }
        
        /**
         * 显示 toastr 通知
         * @param {object} contact - 联系人对象
         * @param {string} name - 联系人名称
         * @param {boolean} isOnline - 是否上线（true=上线，false=下线）
         */
        showToastrNotification(contact, name, isOnline) {
            try {
                const contactId = contact.id._serialized || contact.id.toString();
                const title = isOnline ? '已上线' : '已下线';
                const toastrMethod = isOnline ? toastr.success : toastr.info;
                
                toastrMethod(
                    `<div style="display: flex; align-items: center; justify-content: center;">
                        <span style="font-size: 16px; font-weight: 500;">${name}</span>
                    </div>`,
                    title,
                    {
                        timeOut: 5000,
                        closeButton: true,
                        progressBar: true,
                        positionClass: 'toast-top-right',
                        onclick: () => {
                            // 点击通知打开与该联系人的对话
                            this.openChat(contactId);
                        }
                    }
                );
            } catch (e) {
                console.error('[ContactOnlineNotify] toastr 通知失败:', e);
            }
        }
        
        /**
         * 显示浏览器通知
         * @param {object} contact - 联系人对象
         * @param {string} name - 联系人名称
         * @param {boolean} isOnline - 是否上线（true=上线，false=下线）
         */
        showBrowserNotification(contact, name, isOnline) {
            try {
                const contactId = contact.id._serialized || contact.id.toString();
                const title = isOnline ? '联系人上线' : '联系人下线';
                const body = isOnline ? `${name} 已上线` : `${name} 已下线`;
                const tag = isOnline ? 'contact-online-' + contactId : 'contact-offline-' + contactId;
                
                const notification = new Notification(title, {
                    body: body,
                    icon: '/img/icon128.png',
                    tag: tag,
                    requireInteraction: false
                });
                
                notification.onclick = () => {
                    window.focus();
                    this.openChat(contactId);
                    notification.close();
                };
                
                // 5秒后自动关闭
                setTimeout(() => notification.close(), 5000);
            } catch (e) {
                console.error('[ContactOnlineNotify] 浏览器通知失败:', e);
            }
        }
        
        /**
         * 显示自定义 toast
         * @param {object} contact - 联系人对象
         * @param {string} name - 联系人名称
         * @param {boolean} isOnline - 是否上线（true=上线，false=下线）
         */
        showCustomToast(contact, name, isOnline) {
            try {
                const contactId = contact.id._serialized || contact.id.toString();
                
                // 移除旧的 toast（只移除相同类型的）
                const toastClass = isOnline ? 'wupe-online-toast' : 'wupe-offline-toast';
                document.querySelectorAll(`.${toastClass}`).forEach(t => t.remove());
                
                const toast = document.createElement('div');
                toast.className = toastClass;
                
                // 根据上线/下线状态设置不同的样式
                const statusText = isOnline ? '已上线' : '已下线';
                const bgGradient = isOnline 
                    ? 'linear-gradient(135deg, #00a884 0%, #008069 100%)' 
                    : 'linear-gradient(135deg, #6c757d 0%, #5a6268 100%)';
                
                toast.innerHTML = `
                    <div style="text-align: center;">
                        <div style="font-weight: bold; font-size: 16px; margin-bottom: 4px;">${name}</div>
                        <div style="font-size: 13px; opacity: 0.9;">${statusText}</div>
                    </div>
                `;
                toast.style.cssText = `
                    position: fixed;
                    top: 80px;
                    right: 20px;
                    background: ${bgGradient};
                    color: white;
                    padding: 16px 24px;
                    border-radius: 12px;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                    z-index: 99999;
                    cursor: pointer;
                    animation: slideInRight 0.3s ease-out;
                    min-width: 200px;
                `;
                
                // 添加动画样式
                if (!document.getElementById('wupe-toast-animations')) {
                    const style = document.createElement('style');
                    style.id = 'wupe-toast-animations';
                    style.textContent = `
                        @keyframes slideInRight {
                            from {
                                transform: translateX(400px);
                                opacity: 0;
                            }
                            to {
                                transform: translateX(0);
                                opacity: 1;
                            }
                        }
                        @keyframes slideOutRight {
                            from {
                                transform: translateX(0);
                                opacity: 1;
                            }
                            to {
                                transform: translateX(400px);
                                opacity: 0;
                            }
                        }
                        .wupe-online-toast:hover {
                            transform: scale(1.05);
                            box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
                        }
                    `;
                    document.head.appendChild(style);
                }
                
                // 点击打开对话
                toast.onclick = () => {
                    this.openChat(contactId);
                    toast.style.animation = 'slideOutRight 0.3s ease-in';
                    setTimeout(() => toast.remove(), 300);
                };
                
                document.body.appendChild(toast);
                
                // 5秒后自动消失
                setTimeout(() => {
                    if (toast.parentNode) {
                        toast.style.animation = 'slideOutRight 0.3s ease-in';
                        setTimeout(() => toast.remove(), 300);
                    }
                }, 5000);
            } catch (e) {
                console.error('[ContactOnlineNotify] 自定义 toast 失败:', e);
            }
        }
        
        /**
         * 播放通知声音
         */
        playNotificationSound() {
            const soundEnabled = localStorage.getItem('notificationSound') !== 'false';
            if (!soundEnabled) return;
            
            try {
                // 使用 WhatsApp 的通知声音
                const audio = new Audio('/notification.mp3');
                audio.volume = 0.5;
                audio.play().catch(e => {
                    console.warn('[ContactOnlineNotify] 播放声音失败:', e);
                });
            } catch (e) {
                console.warn('[ContactOnlineNotify] 播放声音失败:', e);
            }
        }
        
        /**
         * 打开与联系人的对话
         */
        openChat(contactId) {
            try {
                // 方法1: 使用 WPP API
                if (typeof WPP !== 'undefined' && WPP.chat && WPP.chat.openChatBottom) {
                    WPP.chat.openChatBottom(contactId);
                    return;
                }
                
                // 方法2: 使用 WUPE API
                if (typeof WUPE !== 'undefined' && WUPE.chat && WUPE.chat.openChat) {
                    WUPE.chat.openChat(contactId);
                    return;
                }
                
                // 方法3: 使用 Store.Chat
                if (window.Store && window.Store.Chat) {
                    const chat = window.Store.Chat.get(contactId);
                    if (chat && window.Store.Cmd && window.Store.Cmd.openChatBottom) {
                        window.Store.Cmd.openChatBottom(chat);
                        return;
                    }
                }
                
                // 方法4: 修改 URL
                window.location.hash = `#/chat/${contactId}`;
            } catch (e) {
                console.error('[ContactOnlineNotify] 打开对话失败:', e);
            }
        }
        
        /**
         * 启用功能
         */
        async enable() {
            if (this.isEnabled) return;
            
            this.isEnabled = true;
            localStorage.setItem('contactonlinenotify', 'true');
            localStorage.setItem('contactOnlineNotify', 'true');
            
            if (this.isInitialized) {
                await this.start();
            }
            
            console.log('[ContactOnlineNotify] ✅ 功能已启用');
        }
        
        /**
         * 禁用功能
         */
        disable() {
            // 无论当前状态如何，都设置为 false 并停止监听
            this.isEnabled = false;
            localStorage.setItem('contactonlinenotify', 'false');
            localStorage.setItem('contactOnlineNotify', 'false');
            
            // 始终调用 stop() 确保移除所有监听器
            this.stop();
            
            console.log('[ContactOnlineNotify] ✅ 功能已禁用，isEnabled:', this.isEnabled);
        }
        
        /**
         * 清理资源
         */
        cleanup() {
            this.stop();
            this.lastPresenceState.clear();
            this.notificationQueue = [];
            // 不清理日志，保留用于调试
            // this.presenceLog = [];
            this.isInitialized = false;
            console.log('[ContactOnlineNotify] ✅ 资源已清理（日志已保留）');
        }
    }
    
    // 创建全局实例
    const manager = new ContactOnlineNotifyManager();
    
    // 暴露到全局
    window.WUPE_ContactOnlineNotify = manager;
    
    // 监听设置变更
    window.addEventListener('WUPE_SETTING_CHANGE', (event) => {
        const { key, value } = event.detail;
        
        if (key === 'contactOnlineNotify' || key === 'contactonlinenotify' || key === 'notifications.contactOnlineOffline') {
            if (value) {
                manager.enable();
            } else {
                manager.disable();
            }
        }
    });
    
    // 页面卸载时清理
    window.addEventListener('beforeunload', () => {
        manager.cleanup();
    });
    
    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => manager.init());
    } else {
        manager.init();
    }
    
    console.log('[ContactOnlineNotify] ✅ 模块加载完成');
    
})();
