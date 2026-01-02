/**
 * WUPE Extended API - 扩展API实现
 * 补充原版WUPE中存在但克隆版缺失的方法
 * 
 * 基于原版WUPE API分析，实现缺失的核心功能
 */

(function() {
    'use strict';
    
    console.log('[WUPE-Extended] 🚀 加载扩展API...');
    
    /**
     * 等待WUPE基础对象就绪
     */
    function waitForWUPE() {
        return new Promise((resolve) => {
            if (window.WUPE) {
                resolve();
                return;
            }
            
            let attempts = 0;
            const maxAttempts = 30;
            
            const check = () => {
                attempts++;
                if (window.WUPE) {
                    console.log('[WUPE-Extended] ✅ WUPE基础对象已就绪');
                    resolve();
                } else if (attempts >= maxAttempts) {
                    console.warn('[WUPE-Extended] ⚠️ WUPE对象未找到，将创建基础结构');
                    window.WUPE = window.WUPE || {};
                    resolve();
                } else {
                    setTimeout(check, 1000);
                }
            };
            
            check();
        });
    }
    
    /**
     * 初始化扩展API
     */
    async function initExtendedAPI() {
        await waitForWUPE();
        
        console.log('[WUPE-Extended] 开始初始化扩展API...');
        
        // ============================================
        // 1. WUPE.priv 命名空间（隐私设置）⭐⭐⭐⭐⭐
        // ============================================
        
        if (!window.WUPE.priv) {
            window.WUPE.priv = {};
        }
        
        // 存储原始方法（用于恢复）
        const onlineOriginals = {
            subscribe: null,
            sendPresenceAvailable: null,
            sendPresence: null,
            setPresenceAvailable: null,
            markAvailable: null
        };
        
        /**
         * 隐藏在线状态（增强版 - 多点拦截）
         * @param {boolean} enabled - true=隐藏，false=显示
         */
        window.WUPE.priv.online = function(enabled) {
            console.log(`[WUPE.priv.online] 设置在线状态隐藏: ${enabled}`);
            
            let interceptCount = 0;
            
            try {
                // ========== 方法1：拦截 Store.Presence.subscribe ==========
                if (window.Store && window.Store.Presence && window.Store.Presence.subscribe) {
                    if (enabled) {
                        if (!onlineOriginals.subscribe) {
                            onlineOriginals.subscribe = window.Store.Presence.subscribe;
                        }
                        window.Store.Presence.subscribe = () => Promise.resolve();
                        interceptCount++;
                        console.log('[WUPE.priv.online] ✅ [1] 已拦截 Store.Presence.subscribe');
                    } else if (onlineOriginals.subscribe) {
                        window.Store.Presence.subscribe = onlineOriginals.subscribe;
                    }
                }
                
                // ========== 方法2：拦截 Store.PresenceUtils.sendPresenceAvailable ==========
                if (window.Store && window.Store.PresenceUtils) {
                    if (window.Store.PresenceUtils.sendPresenceAvailable) {
                        if (enabled) {
                            if (!onlineOriginals.sendPresenceAvailable) {
                                onlineOriginals.sendPresenceAvailable = window.Store.PresenceUtils.sendPresenceAvailable;
                            }
                            window.Store.PresenceUtils.sendPresenceAvailable = () => {
                                console.log('[WUPE.priv.online] 🔒 拦截 sendPresenceAvailable');
                                return Promise.resolve();
                            };
                            interceptCount++;
                            console.log('[WUPE.priv.online] ✅ [2] 已拦截 sendPresenceAvailable');
                        } else if (onlineOriginals.sendPresenceAvailable) {
                            window.Store.PresenceUtils.sendPresenceAvailable = onlineOriginals.sendPresenceAvailable;
                        }
                    }
                    
                    // sendPresence
                    if (window.Store.PresenceUtils.sendPresence) {
                        if (enabled) {
                            if (!onlineOriginals.sendPresence) {
                                onlineOriginals.sendPresence = window.Store.PresenceUtils.sendPresence;
                            }
                            window.Store.PresenceUtils.sendPresence = function(available, ...rest) {
                                if (available === true) {
                                    console.log('[WUPE.priv.online] 🔒 拦截 sendPresence(available=true)');
                                    return Promise.resolve();
                                }
                                return onlineOriginals.sendPresence.apply(this, [available, ...rest]);
                            };
                            interceptCount++;
                            console.log('[WUPE.priv.online] ✅ [3] 已拦截 sendPresence');
                        } else if (onlineOriginals.sendPresence) {
                            window.Store.PresenceUtils.sendPresence = onlineOriginals.sendPresence;
                        }
                    }
                }
                
                // ========== 方法3：拦截 WAWebContactPresenceBridge ==========
                try {
                    const ContactPresenceBridge = window.require && window.require('WAWebContactPresenceBridge');
                    if (ContactPresenceBridge && ContactPresenceBridge.setPresenceAvailable) {
                        if (enabled) {
                            if (!onlineOriginals.setPresenceAvailable) {
                                onlineOriginals.setPresenceAvailable = ContactPresenceBridge.setPresenceAvailable;
                            }
                            ContactPresenceBridge.setPresenceAvailable = () => {
                                console.log('[WUPE.priv.online] 🔒 拦截 setPresenceAvailable');
                                return Promise.resolve();
                            };
                            interceptCount++;
                            console.log('[WUPE.priv.online] ✅ [4] 已拦截 WAWebContactPresenceBridge');
                        } else if (onlineOriginals.setPresenceAvailable) {
                            ContactPresenceBridge.setPresenceAvailable = onlineOriginals.setPresenceAvailable;
                        }
                    }
                } catch (e) {}
                
                // ========== 方法4：拦截 WPP.conn.markAvailable ==========
                if (window.WPP && window.WPP.conn && window.WPP.conn.markAvailable) {
                    if (enabled) {
                        if (!onlineOriginals.markAvailable) {
                            onlineOriginals.markAvailable = window.WPP.conn.markAvailable;
                        }
                        window.WPP.conn.markAvailable = () => {
                            console.log('[WUPE.priv.online] 🔒 拦截 WPP.conn.markAvailable');
                            return Promise.resolve();
                        };
                        interceptCount++;
                        console.log('[WUPE.priv.online] ✅ [5] 已拦截 WPP.conn.markAvailable');
                    } else if (onlineOriginals.markAvailable) {
                        window.WPP.conn.markAvailable = onlineOriginals.markAvailable;
                    }
                }
                
                // ========== 如果启用隐藏，立即发送离线状态 ==========
                if (enabled) {
                    try {
                        if (window.Store?.PresenceUtils?.sendPresenceUnavailable) {
                            window.Store.PresenceUtils.sendPresenceUnavailable();
                            console.log('[WUPE.priv.online] ✅ 已发送离线状态');
                        } else if (window.WPP?.conn?.markUnavailable) {
                            window.WPP.conn.markUnavailable();
                            console.log('[WUPE.priv.online] ✅ 已通过 WPP 发送离线状态');
                        }
                    } catch (e) {}
                }
                
                console.log(`[WUPE.priv.online] ${enabled ? '✅ 隐藏已启用' : '✅ 显示已恢复'} (拦截 ${interceptCount} 个方法)`);
                return { success: true, enabled, interceptCount };
                
            } catch (error) {
                console.error('[WUPE.priv.online] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        // 存储输入状态原始方法
        const typingOriginals = {
            sendComposing: null,
            sendRecording: null,
            sendChatStateComposing: null,
            sendChatStateRecording: null,
            markIsComposing: null,
            markIsRecording: null
        };
        
        /**
         * 隐藏正在输入状态（增强版 - 多点拦截）
         * @param {boolean} enabled - true=隐藏，false=显示
         */
        window.WUPE.priv.digitando = function(enabled) {
            console.log(`[WUPE.priv.digitando] 设置输入状态隐藏: ${enabled}`);
            
            let interceptCount = 0;
            
            try {
                // ========== 方法1：拦截 Store.ChatState ==========
                if (window.Store && window.Store.ChatState) {
                    // sendComposing
                    if (window.Store.ChatState.sendComposing) {
                        if (enabled) {
                            if (!typingOriginals.sendComposing) {
                                typingOriginals.sendComposing = window.Store.ChatState.sendComposing;
                            }
                            window.Store.ChatState.sendComposing = () => {
                                console.log('[WUPE.priv.digitando] 🔒 拦截 sendComposing');
                                return Promise.resolve();
                            };
                            interceptCount++;
                        } else if (typingOriginals.sendComposing) {
                            window.Store.ChatState.sendComposing = typingOriginals.sendComposing;
                        }
                    }
                    
                    // sendRecording
                    if (window.Store.ChatState.sendRecording) {
                        if (enabled) {
                            if (!typingOriginals.sendRecording) {
                                typingOriginals.sendRecording = window.Store.ChatState.sendRecording;
                            }
                            window.Store.ChatState.sendRecording = () => {
                                console.log('[WUPE.priv.digitando] 🔒 拦截 sendRecording');
                                return Promise.resolve();
                            };
                            interceptCount++;
                        } else if (typingOriginals.sendRecording) {
                            window.Store.ChatState.sendRecording = typingOriginals.sendRecording;
                        }
                    }
                }
                
                // ========== 方法2：拦截 WAWebChatStateBridge ==========
                try {
                    const ChatStateBridge = window.require && window.require('WAWebChatStateBridge');
                    if (ChatStateBridge) {
                        if (ChatStateBridge.sendChatStateComposing) {
                            if (enabled) {
                                if (!typingOriginals.sendChatStateComposing) {
                                    typingOriginals.sendChatStateComposing = ChatStateBridge.sendChatStateComposing;
                                }
                                ChatStateBridge.sendChatStateComposing = () => {
                                    console.log('[WUPE.priv.digitando] 🔒 拦截 sendChatStateComposing');
                                    return Promise.resolve();
                                };
                                interceptCount++;
                            } else if (typingOriginals.sendChatStateComposing) {
                                ChatStateBridge.sendChatStateComposing = typingOriginals.sendChatStateComposing;
                            }
                        }
                        
                        if (ChatStateBridge.sendChatStateRecording) {
                            if (enabled) {
                                if (!typingOriginals.sendChatStateRecording) {
                                    typingOriginals.sendChatStateRecording = ChatStateBridge.sendChatStateRecording;
                                }
                                ChatStateBridge.sendChatStateRecording = () => {
                                    console.log('[WUPE.priv.digitando] 🔒 拦截 sendChatStateRecording');
                                    return Promise.resolve();
                                };
                                interceptCount++;
                            } else if (typingOriginals.sendChatStateRecording) {
                                ChatStateBridge.sendChatStateRecording = typingOriginals.sendChatStateRecording;
                            }
                        }
                    }
                } catch (e) {}
                
                // ========== 方法3：拦截 WPP.chat ==========
                if (window.WPP && window.WPP.chat) {
                    if (window.WPP.chat.markIsComposing) {
                        if (enabled) {
                            if (!typingOriginals.markIsComposing) {
                                typingOriginals.markIsComposing = window.WPP.chat.markIsComposing;
                            }
                            window.WPP.chat.markIsComposing = () => {
                                console.log('[WUPE.priv.digitando] 🔒 拦截 markIsComposing');
                                return Promise.resolve();
                            };
                            interceptCount++;
                        } else if (typingOriginals.markIsComposing) {
                            window.WPP.chat.markIsComposing = typingOriginals.markIsComposing;
                        }
                    }
                    
                    if (window.WPP.chat.markIsRecording) {
                        if (enabled) {
                            if (!typingOriginals.markIsRecording) {
                                typingOriginals.markIsRecording = window.WPP.chat.markIsRecording;
                            }
                            window.WPP.chat.markIsRecording = () => {
                                console.log('[WUPE.priv.digitando] 🔒 拦截 markIsRecording');
                                return Promise.resolve();
                            };
                            interceptCount++;
                        } else if (typingOriginals.markIsRecording) {
                            window.WPP.chat.markIsRecording = typingOriginals.markIsRecording;
                        }
                    }
                }
                
                console.log(`[WUPE.priv.digitando] ${enabled ? '✅ 隐藏已启用' : '✅ 显示已恢复'} (拦截 ${interceptCount} 个方法)`);
                return { success: true, enabled, interceptCount };
                
            } catch (error) {
                console.error('[WUPE.priv.digitando] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 隐藏已读回执（蓝勾）
         * @param {boolean} enabled - true=隐藏，false=显示
         */
        window.WUPE.priv.visualizou = function(enabled) {
            console.log(`[WUPE.priv.visualizou] 设置已读回执隐藏: ${enabled}`);
            
            try {
                // 方法1：拦截已读回执发送
                if (window.Store && window.Store.ReadSeen) {
                    if (enabled) {
                        // 保存原始方法
                        if (!window.Store.ReadSeen._originalSendSeen) {
                            window.Store.ReadSeen._originalSendSeen = window.Store.ReadSeen.sendSeen;
                        }
                        // 替换为空操作
                        window.Store.ReadSeen.sendSeen = () => Promise.resolve();
                        console.log('[WUPE.priv.visualizou] ✅ 已禁用已读回执');
                    } else {
                        // 恢复原始方法
                        if (window.Store.ReadSeen._originalSendSeen) {
                            window.Store.ReadSeen.sendSeen = window.Store.ReadSeen._originalSendSeen;
                        }
                    }
                    return { success: true, enabled };
                }
                
                // 方法2：修改配置
                if (window.Store && window.Store.Settings) {
                    window.Store.Settings.setReadReceipts(!enabled);
                    return { success: true, enabled };
                }
                
                console.warn('[WUPE.priv.visualizou] ⚠️ ReadSeen API不可用');
                return { success: false, error: 'API not available' };
                
            } catch (error) {
                console.error('[WUPE.priv.visualizou] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 隐藏状态查看记录
         * @param {boolean} enabled - true=隐藏，false=显示
         */
        window.WUPE.priv.viustatus = function(enabled) {
            console.log(`[WUPE.priv.viustatus] 设置状态查看记录隐藏: ${enabled}`);
            
            try {
                // 拦截状态查看通知
                if (window.Store && window.Store.StatusV3) {
                    if (enabled) {
                        // 保存原始方法
                        if (!window.Store.StatusV3._originalSendReadStatus) {
                            window.Store.StatusV3._originalSendReadStatus = window.Store.StatusV3.sendReadStatus;
                        }
                        // 替换为空操作
                        window.Store.StatusV3.sendReadStatus = () => Promise.resolve();
                        console.log('[WUPE.priv.viustatus] ✅ 已禁用状态查看记录');
                    } else {
                        // 恢复原始方法
                        if (window.Store.StatusV3._originalSendReadStatus) {
                            window.Store.StatusV3.sendReadStatus = window.Store.StatusV3._originalSendReadStatus;
                        }
                    }
                    return { success: true, enabled };
                }
                
                console.warn('[WUPE.priv.viustatus] ⚠️ StatusV3 API不可用');
                return { success: false, error: 'API not available' };
                
            } catch (error) {
                console.error('[WUPE.priv.viustatus] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 隐藏语音消息已听状态
         * @param {boolean} enabled - true=隐藏，false=显示
         */
        window.WUPE.priv.ouvindo = function(enabled) {
            console.log(`[WUPE.priv.ouvindo] 设置语音已听状态隐藏: ${enabled}`);
            
            try {
                // 拦截语音消息播放状态
                if (window.Store && window.Store.MediaPlayback) {
                    if (enabled) {
                        // 保存原始方法
                        if (!window.Store.MediaPlayback._originalSendPlayedReceipt) {
                            window.Store.MediaPlayback._originalSendPlayedReceipt = 
                                window.Store.MediaPlayback.sendPlayedReceipt;
                        }
                        // 替换为空操作
                        window.Store.MediaPlayback.sendPlayedReceipt = () => Promise.resolve();
                        console.log('[WUPE.priv.ouvindo] ✅ 已禁用语音已听状态');
                    } else {
                        // 恢复原始方法
                        if (window.Store.MediaPlayback._originalSendPlayedReceipt) {
                            window.Store.MediaPlayback.sendPlayedReceipt = 
                                window.Store.MediaPlayback._originalSendPlayedReceipt;
                        }
                    }
                    return { success: true, enabled };
                }
                
                console.warn('[WUPE.priv.ouvindo] ⚠️ MediaPlayback API不可用');
                return { success: false, error: 'API not available' };
                
            } catch (error) {
                console.error('[WUPE.priv.ouvindo] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 隐藏正在录音状态
         * @param {boolean} enabled - true=隐藏，false=显示
         */
        window.WUPE.priv.gravando = function(enabled) {
            console.log(`[WUPE.priv.gravando] 设置录音状态隐藏: ${enabled}`);
            
            try {
                // 拦截录音状态发送
                if (window.Store && window.Store.ChatState) {
                    if (enabled) {
                        // 保存原始方法
                        if (!window.Store.ChatState._originalSendRecording) {
                            window.Store.ChatState._originalSendRecording = window.Store.ChatState.sendRecording;
                        }
                        // 替换为空操作
                        window.Store.ChatState.sendRecording = () => Promise.resolve();
                        console.log('[WUPE.priv.gravando] ✅ 已禁用录音状态');
                    } else {
                        // 恢复原始方法
                        if (window.Store.ChatState._originalSendRecording) {
                            window.Store.ChatState.sendRecording = window.Store.ChatState._originalSendRecording;
                        }
                    }
                    return { success: true, enabled };
                }
                
                console.warn('[WUPE.priv.gravando] ⚠️ ChatState.sendRecording不可用');
                return { success: false, error: 'API not available' };
                
            } catch (error) {
                console.error('[WUPE.priv.gravando] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        console.log('[WUPE-Extended] ✅ WUPE.priv 命名空间已初始化');
        
        // ============================================
        // 2. WUPE.wa 扩展方法
        // ============================================
        
        if (!window.WUPE.wa) {
            window.WUPE.wa = {};
        }
        
        /**
         * 获取群组参与者（成员和管理员）
         * @param {string} groupId - 群组ID
         * @returns {Promise<Object>} 包含participants和admins数组
         */
        window.WUPE.wa.getParti = async function(groupId) {
            console.log(`[WUPE.wa.getParti] 获取群组参与者: ${groupId}`);
            
            try {
                // 方法1：从GroupMetadata获取
                if (window.Store && window.Store.GroupMetadata) {
                    const groupMeta = await window.Store.GroupMetadata.find(groupId);
                    
                    if (groupMeta && groupMeta.participants) {
                        const participants = groupMeta.participants.getModelsArray();
                        const admins = participants.filter(p => p.isAdmin || p.isSuperAdmin);
                        
                        console.log(`[WUPE.wa.getParti] ✅ 找到 ${participants.length} 个成员, ${admins.length} 个管理员`);
                        
                        return {
                            participants: participants.map(p => ({
                                id: p.id._serialized || p.id,
                                isAdmin: p.isAdmin || false,
                                isSuperAdmin: p.isSuperAdmin || false
                            })),
                            admins: admins.map(p => ({
                                id: p.id._serialized || p.id,
                                isAdmin: p.isAdmin,
                                isSuperAdmin: p.isSuperAdmin
                            }))
                        };
                    }
                }
                
                // 方法2：从Chat对象获取
                if (window.Store && window.Store.Chat) {
                    const chat = await window.Store.Chat.find(groupId);
                    
                    if (chat && chat.groupMetadata && chat.groupMetadata.participants) {
                        const participants = chat.groupMetadata.participants;
                        const admins = participants.filter(p => p.isAdmin || p.isSuperAdmin);
                        
                        console.log(`[WUPE.wa.getParti] ✅ 从Chat获取 ${participants.length} 个成员`);
                        
                        return {
                            participants: participants,
                            admins: admins
                        };
                    }
                }
                
                console.warn('[WUPE.wa.getParti] ⚠️ 未找到群组数据');
                return { participants: [], admins: [] };
                
            } catch (error) {
                console.error('[WUPE.wa.getParti] ❌ 失败:', error);
                return { participants: [], admins: [], error: error.message };
            }
        };
        
        console.log('[WUPE-Extended] ✅ WUPE.wa 扩展方法已添加');
        
        // ============================================
        // 3. WUPE.chat 扩展方法
        // ============================================
        
        if (!window.WUPE.chat) {
            window.WUPE.chat = {};
        }
        
        /**
         * ⭐⭐⭐ 发送文本消息（Send Text Message）
         * 
         * ❌ 已禁用：此实现会覆盖 wupe-page-context.js 中的正确实现
         * 
         * 问题：
         * 1. Store.Cmd.sendTextMsgToChat 方法在新版 WhatsApp 中已不存在
         * 2. 其他备用方法也都失败
         * 3. 覆盖了 wupe-page-context.js 中使用 SendMsgChatAction.addAndSendMsgToChat 的正确实现
         * 
         * 解决方案：
         * - 使用 wupe-page-context.js 中的实现（使用 WAWebSendMsgChatAction 模块）
         * - 该实现在脚本加载时先执行，不会被覆盖
         * 
         * 修复日期: 2025-10-27
         */
        
        /* 已注释掉 - 使用 wupe-page-context.js 中的实现
        
        window.WUPE.chat.stm = async function(chatId, message, options = {}) {
            console.log(`[WUPE.chat.stm] 📤 发送文本消息: ${chatId}`);
            console.log(`[WUPE.chat.stm] 消息: ${message.substring(0, 50)}...`);
            
            try {
                // 1. 获取聊天对象
                let chat = null;
                
                if (window.Store && window.Store.Chat) {
                    // 方法1: find（异步）
                    if (typeof window.Store.Chat.find === 'function') {
                        try {
                            chat = await window.Store.Chat.find(chatId);
                            console.log('[WUPE.chat.stm] ✓ 通过find找到聊天');
                        } catch (e) {
                            console.warn('[WUPE.chat.stm] find失败:', e.message);
                        }
                    }
                    
                    // 方法2: get（同步）
                    if (!chat && typeof window.Store.Chat.get === 'function') {
                        chat = window.Store.Chat.get(chatId);
                        if (chat) console.log('[WUPE.chat.stm] ✓ 通过get找到聊天');
                    }
                    
                    // 方法3: 从列表查找
                    if (!chat && typeof window.Store.Chat.getModelsArray === 'function') {
                        const chats = window.Store.Chat.getModelsArray();
                        chat = chats.find(c => {
                            const id = c.id._serialized || c.id;
                            return id === chatId;
                        });
                        if (chat) console.log('[WUPE.chat.stm] ✓ 从列表找到聊天');
                    }
                }
                
                if (!chat) {
                    console.error('[WUPE.chat.stm] ❌ 找不到聊天:', chatId);
                    return { success: false, error: 'Chat not found: ' + chatId };
                }
                
                // 2. 发送消息 - 多种方法尝试（参考原版WUPE）
                
                // ⭐ 方法A: Store.Cmd.sendTextMsgToChat（最可靠）
                if (window.Store && window.Store.Cmd && typeof window.Store.Cmd.sendTextMsgToChat === 'function') {
                    console.log('[WUPE.chat.stm] 🎯 使用 Store.Cmd.sendTextMsgToChat');
                    try {
                        await window.Store.Cmd.sendTextMsgToChat(chat, message);
                        console.log('[WUPE.chat.stm] ✅ 发送成功！');
                        return { success: true, method: 'Store.Cmd.sendTextMsgToChat' };
                    } catch (e) {
                        console.warn('[WUPE.chat.stm] sendTextMsgToChat失败:', e.message);
                    }
                }
                
                // 方法B: chat.sendMessage
                if (typeof chat.sendMessage === 'function') {
                    console.log('[WUPE.chat.stm] 🎯 使用 chat.sendMessage');
                    try {
                        await chat.sendMessage(message);
                        console.log('[WUPE.chat.stm] ✅ 发送成功！');
                        return { success: true, method: 'chat.sendMessage' };
                    } catch (e) {
                        console.warn('[WUPE.chat.stm] chat.sendMessage失败:', e.message);
                    }
                }
                
                // 方法C: Store.sendMessage
                if (window.Store && typeof window.Store.sendMessage === 'function') {
                    console.log('[WUPE.chat.stm] 🎯 使用 Store.sendMessage');
                    try {
                        await window.Store.sendMessage(chat, message);
                        console.log('[WUPE.chat.stm] ✅ 发送成功！');
                        return { success: true, method: 'Store.sendMessage' };
                    } catch (e) {
                        console.warn('[WUPE.chat.stm] Store.sendMessage失败:', e.message);
                    }
                }
                
                // 方法D: 使用wupeSimpleSend（DOM模拟）
                if (typeof window.wupeSimpleSend === 'function') {
                    console.log('[WUPE.chat.stm] 🎯 使用 wupeSimpleSend (DOM模拟)');
                    try {
                        const result = await window.wupeSimpleSend(chatId, message);
                        console.log('[WUPE.chat.stm] ✅ DOM模拟发送成功');
                        return result;
                    } catch (e) {
                        console.warn('[WUPE.chat.stm] wupeSimpleSend失败:', e.message);
                    }
                }
                
                // 所有方法都失败
                console.error('[WUPE.chat.stm] ❌ 所有发送方法都失败');
                return { success: false, error: 'No available sending method' };
                
            } catch (error) {
                console.error('[WUPE.chat.stm] ❌ 发送失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        */ // 结束注释
        
        /**
         * 发送私密消息（Send Private Message）
         * @param {string} chatId - 聊天ID
         * @param {string} message - 消息内容
         * @param {Object} options - 选项
         * @param {boolean} flag - 标志
         */
        window.WUPE.chat.spm = async function(chatId, message, options = {}, flag = true) {
            console.log(`[WUPE.chat.spm] 发送私密消息: ${chatId}`);
            
            try {
                // 获取聊天对象
                const chat = await window.Store.Chat.find(chatId);
                if (!chat) {
                    throw new Error('Chat not found');
                }
                
                // 使用简单发送方法
                if (window.wupeSimpleSend) {
                    const result = await window.wupeSimpleSend(chatId, message);
                    return result;
                }
                
                // 降级：使用标准发送
                if (window.Store && window.Store.Cmd && window.Store.Cmd.sendMsgText) {
                    await window.Store.Cmd.sendMsgText(chat, message);
                    console.log('[WUPE.chat.spm] ✅ 消息已发送');
                    return { success: true };
                }
                
                throw new Error('No sending method available');
                
            } catch (error) {
                console.error('[WUPE.chat.spm] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 获取消息对象
         * @param {string} msgId - 消息ID
         * @returns {Promise<Object>} 消息对象
         */
        window.WUPE.chat.getMsg = async function(msgId) {
            console.log(`[WUPE.chat.getMsg] 获取消息: ${msgId}`);
            
            try {
                // 方法1：从Msg集合获取
                if (window.Store && window.Store.Msg) {
                    const msg = await window.Store.Msg.get(msgId);
                    if (msg) {
                        console.log('[WUPE.chat.getMsg] ✅ 找到消息');
                        return msg;
                    }
                }
                
                // 方法2：遍历Chat查找
                if (window.Store && window.Store.Chat) {
                    const chats = window.Store.Chat.getModelsArray();
                    for (const chat of chats) {
                        if (chat.msgs) {
                            const msg = chat.msgs.get(msgId);
                            if (msg) {
                                console.log('[WUPE.chat.getMsg] ✅ 从Chat找到消息');
                                return msg;
                            }
                        }
                    }
                }
                
                console.warn('[WUPE.chat.getMsg] ⚠️ 消息未找到');
                return null;
                
            } catch (error) {
                console.error('[WUPE.chat.getMsg] ❌ 失败:', error);
                return null;
            }
        };
        
        /**
         * 过滤聊天列表
         * @param {Array} chats - 要显示的聊天数组
         */
        window.WUPE.chat.filtraChat = function(chats) {
            console.log(`[WUPE.chat.filtraChat] 过滤聊天列表: ${chats.length} 个聊天`);
            
            try {
                // 隐藏所有不在列表中的聊天
                if (window.Store && window.Store.Chat) {
                    const allChats = window.Store.Chat.getModelsArray();
                    const chatIds = chats.map(c => c.id._serialized || c.id);
                    
                    // 使用DOM操作隐藏/显示聊天
                    allChats.forEach(chat => {
                        const chatId = chat.id._serialized || chat.id;
                        const chatElement = document.querySelector(`[data-id="${chatId}"]`);
                        
                        if (chatElement) {
                            if (chatIds.includes(chatId)) {
                                chatElement.style.display = '';
                            } else {
                                chatElement.style.display = 'none';
                            }
                        }
                    });
                    
                    console.log('[WUPE.chat.filtraChat] ✅ 聊天已过滤');
                    return { success: true, filtered: chats.length };
                }
                
                console.warn('[WUPE.chat.filtraChat] ⚠️ Store.Chat不可用');
                return { success: false, error: 'API not available' };
                
            } catch (error) {
                console.error('[WUPE.chat.filtraChat] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 禁用聊天过滤
         */
        window.WUPE.chat.disableFilter = function() {
            console.log('[WUPE.chat.disableFilter] 禁用聊天过滤');
            
            try {
                // 显示所有聊天
                const allChatElements = document.querySelectorAll('[data-id]');
                allChatElements.forEach(element => {
                    element.style.display = '';
                });
                
                console.log('[WUPE.chat.disableFilter] ✅ 已显示所有聊天');
                return { success: true };
                
            } catch (error) {
                console.error('[WUPE.chat.disableFilter] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 发送文件消息（Send File Message）
         * @param {string} target - 目标（chatId或'status@broadcast'）
         * @param {File} file - 文件对象
         * @param {Object} options - 选项
         */
        window.WUPE.chat.sfm = async function(target, file, options = {}) {
            console.log(`[WUPE.chat.sfm] 发送文件消息: ${target}`);
            
            try {
                // 发送到状态
                if (target === 'status@broadcast') {
                    console.log('[WUPE.chat.sfm] 发送到状态');
                    
                    if (window.Store && window.Store.StatusV3) {
                        await window.Store.StatusV3.sendFileStatus(file, options);
                        console.log('[WUPE.chat.sfm] ✅ 状态已发送');
                        return { success: true, target: 'status' };
                    }
                }
                
                // 发送到聊天
                const chat = await window.Store.Chat.find(target);
                if (!chat) {
                    throw new Error('Chat not found');
                }
                
                if (window.Store && window.Store.Cmd) {
                    await window.Store.Cmd.sendMedia(chat, file, options);
                    console.log('[WUPE.chat.sfm] ✅ 文件已发送');
                    return { success: true, target: 'chat' };
                }
                
                throw new Error('Send media method not available');
                
            } catch (error) {
                console.error('[WUPE.chat.sfm] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 获取当前活动的聊天
         * @returns {Object} 活动聊天对象
         */
        window.WUPE.chat.getActive = function() {
            try {
                if (window.Store && window.Store.Chat) {
                    const activeChat = window.Store.Chat.getActive();
                    return activeChat;
                }
                return null;
            } catch (error) {
                console.error('[WUPE.chat.getActive] 失败:', error);
                return null;
            }
        };
        
        console.log('[WUPE-Extended] ✅ WUPE.chat 扩展方法已添加');
        
        // ============================================
        // 4. WUPE.MsgKey 类（消息密钥）
        // ============================================
        
        /**
         * MsgKey类 - 消息密钥对象
         */
        window.WUPE.MsgKey = function(options) {
            this.from = options.from;
            this.to = options.to;
            this.id = options.id;
            this.participant = options.participant;
            this.selfDir = options.selfDir || 'out';
            this._serialized = `${options.from._serialized || options.from}_${options.id}_${options.to._serialized || options.to}`;
            
            return this;
        };
        
        /**
         * 生成新的消息ID
         * @returns {Promise<string>} 消息ID
         */
        window.WUPE.MsgKey.newId = async function() {
            console.log('[WUPE.MsgKey.newId] 生成新消息ID');
            
            try {
                // 方法1：使用Store.Msg.newId
                if (window.Store && window.Store.Msg && typeof window.Store.Msg.newId === 'function') {
                    const id = await window.Store.Msg.newId();
                    console.log('[WUPE.MsgKey.newId] ✅ 生成ID:', id);
                    return id;
                }
                
                // 方法2：使用WidFactory
                if (window.Store && window.Store.WidFactory && typeof window.Store.WidFactory.createMsgId === 'function') {
                    const id = window.Store.WidFactory.createMsgId();
                    console.log('[WUPE.MsgKey.newId] ✅ 使用WidFactory生成ID');
                    return id;
                }
                
                // 方法3：生成随机ID
                const timestamp = Date.now();
                const random = Math.random().toString(36).substr(2, 9);
                const id = `${timestamp}_${random}`.toUpperCase();
                console.log('[WUPE.MsgKey.newId] ✅ 使用随机生成ID:', id);
                return id;
                
            } catch (error) {
                console.error('[WUPE.MsgKey.newId] ❌ 失败:', error);
                // 降级方案
                return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`.toUpperCase();
            }
        };
        
        console.log('[WUPE-Extended] ✅ WUPE.MsgKey 类已创建');
        
        // ============================================
        // 5. WUPE.EphemeralFields（临时消息字段）
        // ============================================
        
        window.WUPE.EphemeralFields = {
            /**
             * 获取临时消息字段
             * @param {Object} chat - 聊天对象
             * @returns {Object} 临时消息字段
             */
            getEphemeralFields: function(chat) {
                console.log('[WUPE.EphemeralFields.getEphemeralFields] 获取临时消息字段');
                
                try {
                    // 检查聊天是否启用了临时消息
                    if (chat && chat.ephemeralDuration) {
                        return {
                            ephemeralDuration: chat.ephemeralDuration,
                            ephemeralSettingTimestamp: chat.ephemeralSettingTimestamp || Date.now()
                        };
                    }
                    
                    // 返回空对象（非临时消息）
                    return {};
                    
                } catch (error) {
                    console.error('[WUPE.EphemeralFields.getEphemeralFields] 失败:', error);
                    return {};
                }
            }
        };
        
        console.log('[WUPE-Extended] ✅ WUPE.EphemeralFields 已创建');
        
        // ============================================
        // 6. WUPE 顶级方法
        // ============================================
        
        /**
         * 添加并发送消息到聊天（完全对齐新版逻辑）
         * @param {Object} chat - 聊天对象
         * @param {Object} msgData - 消息数据
         * @returns {Promise<Object>} 发送结果
         */
        window.WUPE.addAndSendMsgToChat = async function(chat, msgData) {
            console.log('[WUPE.addAndSendMsgToChat] 📤 发送消息');
            console.log('[WUPE.addAndSendMsgToChat] 📋 参数检查:');
            console.log('[WUPE.addAndSendMsgToChat]   chat:', chat?.id?._serialized);
            console.log('[WUPE.addAndSendMsgToChat]   msgData.body:', msgData?.body);
            console.log('[WUPE.addAndSendMsgToChat]   msgData.id:', msgData?.id?._serialized);
            
            try {
                // 方法1: 使用 WAWebSendMsgChatAction（与新版完全一致）⭐
                if (typeof window.require === 'function') {
                    try {
                        const SendMsgChatAction = window.require('WAWebSendMsgChatAction');
                        console.log('[WUPE.addAndSendMsgToChat] 📦 SendMsgChatAction:', !!SendMsgChatAction);
                        console.log('[WUPE.addAndSendMsgToChat] 📦 addAndSendMsgToChat 方法:', typeof SendMsgChatAction?.addAndSendMsgToChat);
                        
                        if (SendMsgChatAction && typeof SendMsgChatAction.addAndSendMsgToChat === 'function') {
                            console.log('[WUPE.addAndSendMsgToChat] 🚀 调用 SendMsgChatAction.addAndSendMsgToChat...');
                            
                            // 新版调用方式：await WUPE.addAndSendMsgToChat(d, g)
                            // 底层调用：await SendMsgChatAction.addAndSendMsgToChat(chat, msgData, undefined)
                            const result = await SendMsgChatAction.addAndSendMsgToChat(chat, msgData, undefined);
                            
                            console.log('[WUPE.addAndSendMsgToChat] ✅ 原生模块发送成功, result:', result);
                            return result;
                        } else {
                            console.warn('[WUPE.addAndSendMsgToChat] ⚠️ SendMsgChatAction.addAndSendMsgToChat 不可用');
                        }
                    } catch (err) {
                        console.error('[WUPE.addAndSendMsgToChat] ❌ require方法失败:', err.message);
                        console.error('[WUPE.addAndSendMsgToChat] 错误详情:', err);
                        throw err;  // 直接抛出，不要继续降级
                    }
                }
                
                // 方法2: 使用 Store.addAndSendMsgToChat（备用）
                if (window.Store && typeof window.Store.addAndSendMsgToChat === 'function') {
                    console.log('[WUPE.addAndSendMsgToChat] 🚀 调用 Store.addAndSendMsgToChat...');
                    const result = await window.Store.addAndSendMsgToChat(chat, msgData);
                    console.log('[WUPE.addAndSendMsgToChat] ✅ Store方法发送成功, result:', result);
                    return result;
                }
                
                // 所有方法都失败，直接报错
                throw new Error('addAndSendMsgToChat method not available');
                
            } catch (error) {
                console.error('[WUPE.addAndSendMsgToChat] ❌ 发送失败:', error.message);
                console.error('[WUPE.addAndSendMsgToChat] 完整错误:', error);
                throw error;
            }
        };
        
        console.log('[WUPE-Extended] ✅ WUPE 顶级方法已添加');
        
        // ============================================
        // 7. 触发就绪事件
        // ============================================
        
        console.log('[WUPE-Extended] ✅ 所有扩展API已加载完成');
        
        // 触发扩展API就绪事件
        window.dispatchEvent(new CustomEvent('wupeExtendedReady', {
            detail: {
                timestamp: Date.now(),
                version: '1.0.0',
                features: [
                    'WUPE.priv (隐私设置)',
                    'WUPE.wa.getParti (群组成员)',
                    'WUPE.chat 扩展方法',
                    'WUPE.MsgKey (消息密钥)',
                    'WUPE.EphemeralFields (临时消息)',
                    'WUPE 顶级方法'
                ]
            }
        }));
        
        
        // 标记扩展API已就绪
        window.WUPE._extendedAPILoaded = true;
        window.WUPE._loadedAPIs = window.WUPE._loadedAPIs || [];
        window.WUPE._loadedAPIs.push('extended');
    }
    
    // 启动初始化
    initExtendedAPI().catch(error => {
        console.error('[WUPE-Extended] ❌ 初始化失败:', error);
    });
    
})();


