/**
 * WUPE Privacy Interceptor - 页面上下文脚本
 * 此脚本在页面上下文(MAIN world)中运行，可以直接访问 WhatsApp 的 Store 对象
 * 用于拦截已读回执、在线状态、正在输入等隐私功能
 */

(function() {
    'use strict';
    
    console.log('🔒 WUPE Privacy Interceptor loaded in page context');
    
    // 存储原始方法的引用
    const originalMethods = {
        // 已读回执相关（主要方法）
        sendConversationSeen: null,  // ⭐ 核心方法（WAWebChatSeenBridge）
        // 在线状态和输入状态
        setPresenceAvailable: null,  // ⭐ 在线状态（WAWebContactPresenceBridge）
        sendChatStateComposing: null, // ⭐ 正在输入（WAWebChatStateBridge）
        // 音频播放回执
        sendPlayedReceipt: null      // ⭐ 音频播放回执（WAWebPlayedReceiptBridge）
    };
    
    // 拦截器配置状态
    const interceptorState = {
        readReceiptsDisabled: false,
        onlineStatusHidden: false,
        typingStatusHidden: false,
        audioListeningHidden: false, // 音频播放回执
        statusViewedDisabled: false
    };
    
    /**
     * 等待 WhatsApp Store 对象加载完成
     * 新版 WhatsApp 不再有 Store.ReadSeen，而是使用 Store.Msg
     */
    function waitForStore() {
        console.log('⏳ 开始等待 window.Store 对象加载...');
        
        return new Promise((resolve) => {
            let attempts = 0;
            const maxAttempts = 100; // 10秒超时 (100 * 100ms)
            
            const checkStore = () => {
                attempts++;
                
                // 每10次尝试打印一次进度
                if (attempts % 10 === 0) {
                    console.log(`⏳ 正在等待 Store 对象... (尝试 ${attempts}/${maxAttempts})`, {
                        hasStore: !!window.Store,
                        hasMsg: !!window.Store?.Msg,
                        hasPresenceUtils: !!window.Store?.PresenceUtils,
                        hasRequire: !!window.require
                    });
                }
                
            // 新版 WhatsApp 使用 Store.Msg 而不是 Store.ReadSeen
            if (window.Store && window.Store.Msg) {
                console.log('%c✅ window.Store 对象加载完成！', 'color: #4CAF50; font-weight: bold; font-size: 14px;');
                console.log('📦 Store 对象详细信息:', {
                    hasMsg: !!window.Store.Msg,
                    hasChat: !!window.Store.Chat,
                    hasPresenceUtils: !!window.Store.PresenceUtils,
                    hasSendPresence: !!window.Store.PresenceUtils?.sendPresence,
                    storeKeys: Object.keys(window.Store).slice(0, 20) // 显示前20个属性
                });
                resolve(window.Store);
                return; // 🔧 修复：阻止继续执行轮询
            } else if (window.Store && attempts > 20) {
                // Store存在但没有Msg，可能需要等待更长时间，但不阻塞
                console.log('%c✅ window.Store 对象已加载（等待 Msg...）', 'color: #4CAF50; font-weight: bold; font-size: 14px;');
                resolve(window.Store);
                return; // 🔧 修复：阻止继续执行轮询
            } else if (window.require && attempts > 30) {
                // 尝试通过 require 获取 Store
                try {
                    const Store = window.require('WAWebCollections');
                    if (Store) {
                        window.Store = Store;
                        console.log('%c✅ window.Store 通过 require 加载完成！', 'color: #4CAF50; font-weight: bold; font-size: 14px;');
                        resolve(Store);
                        return;
                    }
                } catch (e) {
                    // 继续等待
                }
            }
            
            if (attempts >= maxAttempts) {
                // 超时但仍然尝试返回Store
                console.warn('%c⚠️ 等待 Store 对象超时！', 'color: #FF9800; font-weight: bold; font-size: 14px;');
                console.warn('当前状态:', {
                    hasWindow: !!window,
                    hasStore: !!window.Store,
                    hasMsg: !!window.Store?.Msg,
                    hasRequire: !!window.require,
                    attempts: attempts
                });
                resolve(window.Store || null);
                return;
            }
            
            // 继续检查
            setTimeout(checkStore, 100);
            };
            
            checkStore();
        });
    }
    
    /**
     * 初始化已读回执拦截器（新版 WhatsApp）
     * 新版 WhatsApp 使用 Msg.updateAck 和 sendReadReceipt 方法
     */
    async function initReadReceiptsInterceptor() {
        try {
            console.log('🚀 初始化已读回执拦截器...');
            
            const Store = await waitForStore();
            
            if (!Store) {
                console.error('❌ Store 对象加载失败，无法初始化拦截器');
                return;
            }
            
            // 新版 WhatsApp 使用 Store.Msg 而不是 Store.ReadSeen
            if (Store.Msg) {
                console.log('✅ 找到 Store.Msg 对象');
                
                // 等待获取消息实例来访问原型方法
                let retries = 0;
                const waitForMsgInstance = setInterval(() => {
                    retries++;
                    const msgs = Store.Msg.getModelsArray ? Store.Msg.getModelsArray() : [];
                    
                    if (msgs && msgs.length > 0) {
                        clearInterval(waitForMsgInstance);
                        const msgProto = Object.getPrototypeOf(msgs[0]);
                        
                        // 拦截 updateAck 方法
                        if (msgProto.updateAck) {
                            originalMethods.updateAck = msgProto.updateAck;
                            console.log('✅ 找到 updateAck 方法');
                        }
                        
                        // 拦截 sendReadReceipt 方法（如果存在）
                        if (msgProto.sendReadReceipt) {
                            originalMethods.sendReadReceipt = msgProto.sendReadReceipt;
                            console.log('✅ 找到 sendReadReceipt 方法');
                        }
                        
                        console.log('%c✅ 已读回执拦截器初始化完成！', 'color: #4CAF50; font-weight: bold; font-size: 14px;');
                        console.log('📌 原始方法已保存:', {
                            updateAck: typeof originalMethods.updateAck,
                            sendReadReceipt: typeof originalMethods.sendReadReceipt
                        });
                    } else if (retries > 50) {
                        // 5秒后仍然没有消息，停止等待
                        clearInterval(waitForMsgInstance);
                        console.warn('⚠️ 无法获取消息实例，已读回执拦截可能无法工作');
                    }
                }, 100);
            } else {
                console.warn('⚠️ Store.Msg 不存在，这可能不是标准的 WhatsApp Web 版本');
            }
            
        } catch (error) {
            console.error('%c❌ 初始化已读回执拦截器失败！', 'color: #F44336; font-weight: bold; font-size: 14px;');
            console.error('错误详情:', error);
        }
    }
    
    /**
     * 禁用已读回执（优化版）
     * 使用与在线状态相同的方式：通过 require 获取 WAWebChatSeenBridge 模块并拦截
     */
    function disableReadReceipts() {
        console.log('🔒 尝试禁用已读回执...');
        
        try {
            const ChatSeenBridge = window.require('WAWebChatSeenBridge');
            
            if (ChatSeenBridge && ChatSeenBridge.sendConversationSeen) {
                console.log('✅ 找到 WAWebChatSeenBridge.sendConversationSeen');
                
                // 保存原始方法
                if (!originalMethods.sendConversationSeen) {
                    originalMethods.sendConversationSeen = ChatSeenBridge.sendConversationSeen;
                    console.log('💾 已保存原始 sendConversationSeen 方法');
                }
                
                // 替换方法（类似在线状态的实现）
                ChatSeenBridge.sendConversationSeen = function(...args) {
                    const shouldBlock = localStorage.getItem('habilitatickazul') === 'true';
                    
                    if (shouldBlock) {
                        console.log('%c🔒 已拦截已读回执！(sendConversationSeen)', 'color: white; font-weight: bold; background: red; padding: 5px;');
                        return null; // 阻止发送
                    }
                    
                    // 不拦截时调用原始方法
                    return originalMethods.sendConversationSeen.apply(this, args);
                };
                
                interceptorState.readReceiptsDisabled = true;
                console.log('✅ 已拦截 sendConversationSeen 方法');
            } else {
                console.warn('⚠️ WAWebChatSeenBridge.sendConversationSeen 不存在');
            }
        } catch (error) {
            console.error('❌ 无法加载 WAWebChatSeenBridge:', error);
        }
    }
    
    /**
     * 启用已读回执（优化版）
     */
    function enableReadReceipts() {
        if (!interceptorState.readReceiptsDisabled) {
            console.log('ℹ️ 已读回执已经是启用状态');
            return;
        }
        
        try {
            // 恢复 WAWebChatSeenBridge.sendConversationSeen
            const ChatSeenBridge = window.require('WAWebChatSeenBridge');
            
            if (ChatSeenBridge && originalMethods.sendConversationSeen) {
                ChatSeenBridge.sendConversationSeen = originalMethods.sendConversationSeen;
                interceptorState.readReceiptsDisabled = false;
                console.log('✅ sendConversationSeen 已恢复');
            }
        } catch (error) {
            console.error('❌ 恢复 sendConversationSeen 失败:', error);
        }
    }
    
    // 存储更多原始方法（在线状态相关）
    const onlineOriginalMethods = {
        setPresenceAvailable: null,
        sendPresenceAvailable: null,
        setPresenceUnavailable: null,
        sendPresence: null,
        subscribe: null
    };
    
    /**
     * 隐藏在线状态（增强版 - 多点拦截）
     * 拦截多个可能发送在线状态的位置
     */
    function hideOnlineStatus() {
        console.log('🔒 尝试隐藏在线状态（增强版）...');
        
        let interceptCount = 0;
        
        // ========== 方法1：拦截 WAWebContactPresenceBridge ==========
        try {
            const ContactPresenceBridge = window.require('WAWebContactPresenceBridge');
            
            if (ContactPresenceBridge) {
                // 拦截 setPresenceAvailable
                if (ContactPresenceBridge.setPresenceAvailable) {
                    if (!onlineOriginalMethods.setPresenceAvailable) {
                        onlineOriginalMethods.setPresenceAvailable = ContactPresenceBridge.setPresenceAvailable;
                    }
                    ContactPresenceBridge.setPresenceAvailable = function(...args) {
                        if (localStorage.getItem('esconderonline') === 'true') {
                            console.log('%c🔒 拦截: setPresenceAvailable', 'background: #FF5722; color: white; padding: 2px 5px;');
                            return Promise.resolve();
                        }
                        return onlineOriginalMethods.setPresenceAvailable.apply(this, args);
                    };
                    interceptCount++;
                    console.log('✅ [1/5] 拦截 WAWebContactPresenceBridge.setPresenceAvailable');
                }
                
                // 拦截 setPresenceUnavailable (如果存在)
                if (ContactPresenceBridge.setPresenceUnavailable) {
                    if (!onlineOriginalMethods.setPresenceUnavailable) {
                        onlineOriginalMethods.setPresenceUnavailable = ContactPresenceBridge.setPresenceUnavailable;
                    }
                    // 不拦截离线状态，只保存原始方法
                    console.log('✅ [额外] 保存 setPresenceUnavailable 方法');
                }
            }
        } catch (e) {
            console.warn('⚠️ WAWebContactPresenceBridge 不可用:', e.message);
        }
        
        // ========== 方法2：拦截 Store.PresenceUtils ==========
        try {
            if (window.Store && window.Store.PresenceUtils) {
                // sendPresenceAvailable
                if (window.Store.PresenceUtils.sendPresenceAvailable) {
                    if (!onlineOriginalMethods.sendPresenceAvailable) {
                        onlineOriginalMethods.sendPresenceAvailable = window.Store.PresenceUtils.sendPresenceAvailable;
                    }
                    window.Store.PresenceUtils.sendPresenceAvailable = function(...args) {
                        if (localStorage.getItem('esconderonline') === 'true') {
                            console.log('%c🔒 拦截: Store.PresenceUtils.sendPresenceAvailable', 'background: #E91E63; color: white; padding: 2px 5px;');
                            return Promise.resolve();
                        }
                        return onlineOriginalMethods.sendPresenceAvailable.apply(this, args);
                    };
                    interceptCount++;
                    console.log('✅ [2/5] 拦截 Store.PresenceUtils.sendPresenceAvailable');
                }
                
                // sendPresence (通用)
                if (window.Store.PresenceUtils.sendPresence) {
                    if (!onlineOriginalMethods.sendPresence) {
                        onlineOriginalMethods.sendPresence = window.Store.PresenceUtils.sendPresence;
                    }
                    window.Store.PresenceUtils.sendPresence = function(available, ...rest) {
                        if (localStorage.getItem('esconderonline') === 'true' && available === true) {
                            console.log('%c🔒 拦截: Store.PresenceUtils.sendPresence(available=true)', 'background: #9C27B0; color: white; padding: 2px 5px;');
                            return Promise.resolve();
                        }
                        return onlineOriginalMethods.sendPresence.apply(this, [available, ...rest]);
                    };
                    interceptCount++;
                    console.log('✅ [3/5] 拦截 Store.PresenceUtils.sendPresence');
                }
            }
        } catch (e) {
            console.warn('⚠️ Store.PresenceUtils 拦截失败:', e.message);
        }
        
        // ========== 方法3：拦截 Store.Presence.subscribe ==========
        try {
            if (window.Store && window.Store.Presence && window.Store.Presence.subscribe) {
                if (!onlineOriginalMethods.subscribe) {
                    onlineOriginalMethods.subscribe = window.Store.Presence.subscribe;
                }
                window.Store.Presence.subscribe = function(...args) {
                    if (localStorage.getItem('esconderonline') === 'true') {
                        console.log('%c🔒 拦截: Store.Presence.subscribe', 'background: #3F51B5; color: white; padding: 2px 5px;');
                        return Promise.resolve();
                    }
                    return onlineOriginalMethods.subscribe.apply(this, args);
                };
                interceptCount++;
                console.log('✅ [4/5] 拦截 Store.Presence.subscribe');
            }
        } catch (e) {
            console.warn('⚠️ Store.Presence.subscribe 拦截失败:', e.message);
        }
        
        // ========== 方法4：拦截 WPP.conn (如果可用) ==========
        try {
            if (window.WPP && window.WPP.conn) {
                // 保存原始 markAvailable
                const originalMarkAvailable = window.WPP.conn.markAvailable;
                if (originalMarkAvailable) {
                    window.WPP.conn.markAvailable = function(...args) {
                        if (localStorage.getItem('esconderonline') === 'true') {
                            console.log('%c🔒 拦截: WPP.conn.markAvailable', 'background: #00BCD4; color: white; padding: 2px 5px;');
                            return Promise.resolve();
                        }
                        return originalMarkAvailable.apply(this, args);
                    };
                    interceptCount++;
                    console.log('✅ [5/5] 拦截 WPP.conn.markAvailable');
                }
            }
        } catch (e) {
            console.warn('⚠️ WPP.conn 拦截失败:', e.message);
        }
        
        // ========== 方法5：立即发送离线状态 ==========
        if (localStorage.getItem('esconderonline') === 'true') {
            try {
                // 尝试立即设置为离线
                if (window.Store && window.Store.PresenceUtils && window.Store.PresenceUtils.sendPresenceUnavailable) {
                    window.Store.PresenceUtils.sendPresenceUnavailable();
                    console.log('✅ 已发送离线状态 (sendPresenceUnavailable)');
                } else if (onlineOriginalMethods.setPresenceUnavailable) {
                    onlineOriginalMethods.setPresenceUnavailable();
                    console.log('✅ 已发送离线状态 (setPresenceUnavailable)');
                }
            } catch (e) {
                console.warn('⚠️ 发送离线状态失败:', e.message);
            }
        }
        
        interceptorState.onlineStatusHidden = true;
        console.log(`✅ 在线状态隐藏已启用 (共拦截 ${interceptCount} 个方法)`);
    }
    
    /**
     * 显示在线状态（恢复原始方法）
     */
    function showOnlineStatus() {
        if (!interceptorState.onlineStatusHidden) {
            console.log('ℹ️ 在线状态已经是显示状态');
            return;
        }
        
        let restoredCount = 0;
        
        // 恢复 WAWebContactPresenceBridge
        try {
            const ContactPresenceBridge = window.require('WAWebContactPresenceBridge');
            if (ContactPresenceBridge && onlineOriginalMethods.setPresenceAvailable) {
                ContactPresenceBridge.setPresenceAvailable = onlineOriginalMethods.setPresenceAvailable;
                restoredCount++;
            }
        } catch (e) {}
        
        // 恢复 Store.PresenceUtils
        try {
            if (window.Store && window.Store.PresenceUtils) {
                if (onlineOriginalMethods.sendPresenceAvailable) {
                    window.Store.PresenceUtils.sendPresenceAvailable = onlineOriginalMethods.sendPresenceAvailable;
                    restoredCount++;
                }
                if (onlineOriginalMethods.sendPresence) {
                    window.Store.PresenceUtils.sendPresence = onlineOriginalMethods.sendPresence;
                    restoredCount++;
                }
            }
        } catch (e) {}
        
        // 恢复 Store.Presence.subscribe
        try {
            if (window.Store && window.Store.Presence && onlineOriginalMethods.subscribe) {
                window.Store.Presence.subscribe = onlineOriginalMethods.subscribe;
                restoredCount++;
            }
        } catch (e) {}
        
        interceptorState.onlineStatusHidden = false;
        console.log(`✅ 在线状态显示已恢复 (共恢复 ${restoredCount} 个方法)`);
    }
    
    // 存储输入状态原始方法
    const typingOriginalMethods = {
        sendChatStateComposing: null,
        sendChatStateRecording: null,
        sendComposing: null,
        sendRecording: null,
        markIsComposing: null,
        markIsRecording: null
    };
    
    /**
     * 检查是否应该隐藏输入状态
     * 兼容多个 localStorage 键名
     */
    function shouldHideTyping() {
        // 兼容两个键名：esconderescrevendo（新版）和 esconderdigitando（旧版）
        return localStorage.getItem('esconderescrevendo') === 'true' || 
               localStorage.getItem('esconderdigitando') === 'true';
    }
    
    /**
     * 隐藏正在输入状态（增强版 - 多点拦截）
     * 拦截多个可能发送输入状态的位置
     */
    function hideTypingStatus() {
        console.log('🔒 尝试隐藏正在输入状态（增强版）...');
        
        let interceptCount = 0;
        
        // ========== 方法1：拦截 WAWebChatStateBridge ==========
        try {
            const ChatStateBridge = window.require('WAWebChatStateBridge');
            
            if (ChatStateBridge) {
                // sendChatStateComposing - 发送正在输入
                if (ChatStateBridge.sendChatStateComposing) {
                    if (!typingOriginalMethods.sendChatStateComposing) {
                        typingOriginalMethods.sendChatStateComposing = ChatStateBridge.sendChatStateComposing;
                    }
                    ChatStateBridge.sendChatStateComposing = function(...args) {
                        if (shouldHideTyping()) {
                            console.log('%c🔒 拦截: sendChatStateComposing', 'background: #E91E63; color: white; padding: 2px 5px;');
                            return Promise.resolve();
                        }
                        return typingOriginalMethods.sendChatStateComposing.apply(this, args);
                    };
                    interceptCount++;
                    console.log('✅ [1/6] 拦截 WAWebChatStateBridge.sendChatStateComposing');
                }
                
                // sendChatStateRecording - 发送正在录音
                if (ChatStateBridge.sendChatStateRecording) {
                    if (!typingOriginalMethods.sendChatStateRecording) {
                        typingOriginalMethods.sendChatStateRecording = ChatStateBridge.sendChatStateRecording;
                    }
                    ChatStateBridge.sendChatStateRecording = function(...args) {
                        if (shouldHideTyping()) {
                            console.log('%c🔒 拦截: sendChatStateRecording', 'background: #9C27B0; color: white; padding: 2px 5px;');
                            return Promise.resolve();
                        }
                        return typingOriginalMethods.sendChatStateRecording.apply(this, args);
                    };
                    interceptCount++;
                    console.log('✅ [2/6] 拦截 WAWebChatStateBridge.sendChatStateRecording');
                }
            }
        } catch (e) {
            console.warn('⚠️ WAWebChatStateBridge 不可用:', e.message);
        }
        
        // ========== 方法2：拦截 Store.ChatState ==========
        try {
            if (window.Store && window.Store.ChatState) {
                // sendComposing
                if (window.Store.ChatState.sendComposing) {
                    if (!typingOriginalMethods.sendComposing) {
                        typingOriginalMethods.sendComposing = window.Store.ChatState.sendComposing;
                    }
                    window.Store.ChatState.sendComposing = function(...args) {
                        if (shouldHideTyping()) {
                            console.log('%c🔒 拦截: Store.ChatState.sendComposing', 'background: #3F51B5; color: white; padding: 2px 5px;');
                            return Promise.resolve();
                        }
                        return typingOriginalMethods.sendComposing.apply(this, args);
                    };
                    interceptCount++;
                    console.log('✅ [3/6] 拦截 Store.ChatState.sendComposing');
                }
                
                // sendRecording
                if (window.Store.ChatState.sendRecording) {
                    if (!typingOriginalMethods.sendRecording) {
                        typingOriginalMethods.sendRecording = window.Store.ChatState.sendRecording;
                    }
                    window.Store.ChatState.sendRecording = function(...args) {
                        if (shouldHideTyping()) {
                            console.log('%c🔒 拦截: Store.ChatState.sendRecording', 'background: #00BCD4; color: white; padding: 2px 5px;');
                            return Promise.resolve();
                        }
                        return typingOriginalMethods.sendRecording.apply(this, args);
                    };
                    interceptCount++;
                    console.log('✅ [4/6] 拦截 Store.ChatState.sendRecording');
                }
            }
        } catch (e) {
            console.warn('⚠️ Store.ChatState 拦截失败:', e.message);
        }
        
        // ========== 方法3：拦截 WPP.chat ==========
        try {
            if (window.WPP && window.WPP.chat) {
                // markIsComposing
                if (window.WPP.chat.markIsComposing) {
                    if (!typingOriginalMethods.markIsComposing) {
                        typingOriginalMethods.markIsComposing = window.WPP.chat.markIsComposing;
                    }
                    window.WPP.chat.markIsComposing = function(...args) {
                        if (shouldHideTyping()) {
                            console.log('%c🔒 拦截: WPP.chat.markIsComposing', 'background: #FF5722; color: white; padding: 2px 5px;');
                            return Promise.resolve();
                        }
                        return typingOriginalMethods.markIsComposing.apply(this, args);
                    };
                    interceptCount++;
                    console.log('✅ [5/6] 拦截 WPP.chat.markIsComposing');
                }
                
                // markIsRecording
                if (window.WPP.chat.markIsRecording) {
                    if (!typingOriginalMethods.markIsRecording) {
                        typingOriginalMethods.markIsRecording = window.WPP.chat.markIsRecording;
                    }
                    window.WPP.chat.markIsRecording = function(...args) {
                        if (shouldHideTyping()) {
                            console.log('%c🔒 拦截: WPP.chat.markIsRecording', 'background: #795548; color: white; padding: 2px 5px;');
                            return Promise.resolve();
                        }
                        return typingOriginalMethods.markIsRecording.apply(this, args);
                    };
                    interceptCount++;
                    console.log('✅ [6/6] 拦截 WPP.chat.markIsRecording');
                }
            }
        } catch (e) {
            console.warn('⚠️ WPP.chat 拦截失败:', e.message);
        }
        
        interceptorState.typingStatusHidden = true;
        console.log(`✅ 正在输入状态隐藏已启用 (共拦截 ${interceptCount} 个方法)`);
    }
    
    /**
     * 显示正在输入状态（恢复原始方法）
     */
    function showTypingStatus() {
        if (!interceptorState.typingStatusHidden) {
            console.log('ℹ️ 正在输入状态已经是显示状态');
            return;
        }
        
        let restoredCount = 0;
        
        // 恢复 WAWebChatStateBridge
        try {
            const ChatStateBridge = window.require('WAWebChatStateBridge');
            if (ChatStateBridge) {
                if (typingOriginalMethods.sendChatStateComposing) {
                    ChatStateBridge.sendChatStateComposing = typingOriginalMethods.sendChatStateComposing;
                    restoredCount++;
                }
                if (typingOriginalMethods.sendChatStateRecording) {
                    ChatStateBridge.sendChatStateRecording = typingOriginalMethods.sendChatStateRecording;
                    restoredCount++;
                }
            }
        } catch (e) {}
        
        // 恢复 Store.ChatState
        try {
            if (window.Store && window.Store.ChatState) {
                if (typingOriginalMethods.sendComposing) {
                    window.Store.ChatState.sendComposing = typingOriginalMethods.sendComposing;
                    restoredCount++;
                }
                if (typingOriginalMethods.sendRecording) {
                    window.Store.ChatState.sendRecording = typingOriginalMethods.sendRecording;
                    restoredCount++;
                }
            }
        } catch (e) {}
        
        // 恢复 WPP.chat
        try {
            if (window.WPP && window.WPP.chat) {
                if (typingOriginalMethods.markIsComposing) {
                    window.WPP.chat.markIsComposing = typingOriginalMethods.markIsComposing;
                    restoredCount++;
                }
                if (typingOriginalMethods.markIsRecording) {
                    window.WPP.chat.markIsRecording = typingOriginalMethods.markIsRecording;
                    restoredCount++;
                }
            }
        } catch (e) {}
        
        interceptorState.typingStatusHidden = false;
        console.log(`✅ 正在输入状态显示已恢复 (共恢复 ${restoredCount} 个方法)`);
    }
    
    /**
     * 隐藏音频播放回执（终极方案 - 修改 ack getter）
     * 既然无法阻止 ack 更新，就让它读取时返回假值
     */
    function hideAudioListening() {
        console.log('🔒 尝试隐藏音频播放回执（修改 ack getter）...');
        
        try {
            if (!window.Store || !window.Store.Msg) {
                console.warn('⚠️ Store.Msg 不存在');
                return;
            }
            
            // 等待获取消息实例
            let retries = 0;
            const waitForMsgInstance = setInterval(() => {
                retries++;
                const msgs = window.Store.Msg.getModelsArray ? window.Store.Msg.getModelsArray() : [];
                
                if (msgs && msgs.length > 0) {
                    clearInterval(waitForMsgInstance);
                    const msgProto = Object.getPrototypeOf(msgs[0]);
                    
                    // 查找 ack 属性
                    const ackPropName = Object.getOwnPropertyDescriptor(msgProto, 'ack') ? 'ack' : '__x_ack';
                    const ackDescriptor = Object.getOwnPropertyDescriptor(msgProto, ackPropName);
                    
                    if (ackDescriptor && ackDescriptor.get) {
                        console.log(`✅ 找到 ${ackPropName} 属性`);
                        
                        // 保存原始 getter
                        if (!originalMethods.sendPlayedReceipt) {
                            originalMethods.sendPlayedReceipt = ackDescriptor.get;
                            console.log('💾 已保存原始 ack getter');
                        }
                        
                        // 创建新的 getter（返回假值）
                        const newGetter = function() {
                            const realAck = originalMethods.sendPlayedReceipt.call(this);
                            const shouldBlock = localStorage.getItem('hideAudioListening') === 'true';
                            
                            // 只对音频消息的已播放状态返回假值
                            if (shouldBlock && this.type === 'ptt' && realAck === 4) {
                                console.log('%c🔒 已伪装音频 ack 值！(4 → 1)', 'color: white; font-weight: bold; background: red; padding: 5px;');
                                return 1; // 返回"已发送"而不是"已播放"
                            }
                            
                            return realAck;
                        };
                        
                        // 尝试替换 getter（可能会失败因为 configurable: false）
                        try {
                            Object.defineProperty(msgProto, ackPropName, {
                                get: newGetter,
                                set: ackDescriptor.set,
                                enumerable: ackDescriptor.enumerable,
                                configurable: true
                            });
                            
                            interceptorState.audioListeningHidden = true;
                            console.log(`✅ 已替换 ${ackPropName} getter`);
                        } catch (e) {
                            // 无法修改原型，尝试在每个实例上覆盖
                            console.log('⚠️ 无法修改原型，尝试实例级别覆盖...');
                            
                            // 监听新消息并在实例级别覆盖 ack
                            const patchMessage = (msg) => {
                                if (msg.type === 'ptt' && !msg.id.fromMe) {
                                    try {
                                        Object.defineProperty(msg, 'ack', {
                                            get: function() {
                                                const realAck = originalMethods.sendPlayedReceipt.call(this);
                                                const shouldBlock = localStorage.getItem('hideAudioListening') === 'true';
                                                if (shouldBlock && realAck === 4) {
                                                    return 1;
                                                }
                                                return realAck;
                                            },
                                            configurable: true,
                                            enumerable: true
                                        });
                                    } catch (e) {}
                                }
                            };
                            
                            // 给现有消息打补丁
                            msgs.filter(m => m.type === 'ptt').forEach(patchMessage);
                            
                            interceptorState.audioListeningHidden = true;
                            console.log('✅ 已在实例级别覆盖 ack');
                        }
                    } else {
                        console.warn('⚠️ ack 属性不存在');
                    }
                } else if (retries > 50) {
                    clearInterval(waitForMsgInstance);
                    console.warn('⚠️ 无法获取消息实例');
                }
            }, 100);
            
        } catch (error) {
            console.error('❌ 隐藏音频播放回执失败:', error);
        }
    }
    
    /**
     * 显示音频播放回执（恢复 updateLastPlaybackProgress）
     */
    function showAudioListening() {
        if (!interceptorState.audioListeningHidden) {
            console.log('ℹ️ 音频播放回执已经是启用状态');
            return;
        }
        
        try {
            if (!window.Store || !window.Store.Msg) {
                return;
            }
            
            const msgs = window.Store.Msg.getModelsArray ? window.Store.Msg.getModelsArray() : [];
            
            if (msgs && msgs.length > 0 && originalMethods.sendPlayedReceipt) {
                const msgProto = Object.getPrototypeOf(msgs[0]);
                
                // 恢复 updateLastPlaybackProgress 方法
                if (msgProto.updateLastPlaybackProgress) {
                    msgProto.updateLastPlaybackProgress = originalMethods.sendPlayedReceipt;
                    interceptorState.audioListeningHidden = false;
                    console.log('✅ updateLastPlaybackProgress 已恢复');
                }
            }
        } catch (error) {
            console.error('❌ 恢复 updateLastPlaybackProgress 失败:', error);
        }
    }
    
    // 暴露全局接口
    window.WUPEPrivacyInterceptor = {
        // 已读回执
        disableReadReceipts,
        enableReadReceipts,
        
        // 在线状态
        hideOnlineStatus,
        showOnlineStatus,
        
        // 正在输入状态
        hideTypingStatus,
        showTypingStatus,
        
        // 音频播放回执
        hideAudioListening,
        showAudioListening,
        
        // 获取状态
        getState: () => ({ ...interceptorState }),
        
        // 初始化
        init: initReadReceiptsInterceptor
    };
    
    // 从localStorage读取设置并应用
    function applyStoredSettings() {
        try {
            console.log('📖 正在读取 localStorage 中的隐私设置...');
            
            // 安全获取localStorage值的辅助函数
            const getSafeLocalStorageValue = (key) => {
                try {
                    const value = localStorage.getItem(key);
                    return value !== null ? value : 'false';
                } catch (error) {
                    console.warn(`⚠️ 无法读取 localStorage 键 '${key}':`, error);
                    return 'false';
                }
            };
            
            // 已读回执
            const readReceiptsDisabled = getSafeLocalStorageValue('habilitatickazul') === 'true';
            console.log(`  - 已读回执禁用: ${readReceiptsDisabled ? '✅ 是' : '❌ 否'} (habilitatickazul=${getSafeLocalStorageValue('habilitatickazul')})`);
            if (readReceiptsDisabled) {
                disableReadReceipts();
            }
            
            // 在线状态
            const onlineHidden = getSafeLocalStorageValue('esconderonline') === 'true';
            console.log(`  - 隐藏在线状态: ${onlineHidden ? '✅ 是' : '❌ 否'} (esconderonline=${getSafeLocalStorageValue('esconderonline')})`);
            if (onlineHidden) {
                hideOnlineStatus();
            }
            
            // 正在输入（兼容两个键名：esconderescrevendo 和 esconderdigitando）
            const typingKey1 = getSafeLocalStorageValue('esconderescrevendo');
            const typingKey2 = getSafeLocalStorageValue('esconderdigitando');
            const typingHidden = typingKey1 === 'true' || typingKey2 === 'true';
            console.log(`  - 隐藏正在输入: ${typingHidden ? '✅ 是' : '❌ 否'} (esconderescrevendo=${typingKey1}, esconderdigitando=${typingKey2})`);
            if (typingHidden) {
                hideTypingStatus();
            }
            
            // 音频播放回执
            const audioListeningHidden = getSafeLocalStorageValue('hideAudioListening') === 'true';
            console.log(`  - 隐藏音频播放回执: ${audioListeningHidden ? '✅ 是' : '❌ 否'} (hideAudioListening=${getSafeLocalStorageValue('hideAudioListening')})`);
            if (audioListeningHidden) {
                hideAudioListening();
            }
            
            console.log('%c✅ 已应用存储的隐私设置', 'color: #4CAF50; font-weight: bold; font-size: 14px;', {
                readReceiptsDisabled,
                onlineHidden,
                typingHidden,
                audioListeningHidden
            });
        } catch (error) {
            console.error('%c❌ 应用存储设置时出错！', 'color: #F44336; font-weight: bold;');
            console.error('错误详情:', error);
            console.error('错误堆栈:', error.stack);
            
            // 尝试恢复到安全状态
            try {
                console.log('🔄 尝试恢复到安全状态...');
                interceptorState.readReceiptsDisabled = false;
                interceptorState.onlineStatusHidden = false;
                interceptorState.typingStatusHidden = false;
                interceptorState.audioListeningHidden = false;
                console.log('✅ 已恢复到安全状态');
            } catch (recoveryError) {
                console.error('❌ 恢复失败:', recoveryError);
            }
        }
    }
    
    // 监听来自content script的命令
    window.addEventListener('WUPE_PRIVACY_COMMAND', (event) => {
        const { action, enabled } = event.detail || {};
        
        console.log('📨 Received privacy command:', action, enabled);
        
        switch (action) {
            case 'readReceipts':
                enabled ? disableReadReceipts() : enableReadReceipts();
                break;
            case 'onlineStatus':
                enabled ? hideOnlineStatus() : showOnlineStatus();
                break;
            case 'typingStatus':
                enabled ? hideTypingStatus() : showTypingStatus();
                break;
            case 'audioListening':
                enabled ? hideAudioListening() : showAudioListening();
                break;
        }
    });
    
    // ⭐ 监听Extension Options的设置更新事件
    window.addEventListener('WUPE_PRIVACY_SETTINGS_UPDATED', (event) => {
        const { settings, timestamp } = event.detail || {};
        
        console.log('%c📨 收到隐私设置更新事件！', 'color: #2196F3; font-weight: bold;');
        console.log('   更新时间:', new Date(timestamp).toLocaleString());
        console.log('   新设置:', settings);
        
        // 重新应用所有存储的设置
        console.log('🔄 正在重新应用隐私设置...');
        applyStoredSettings();
    });
    
    // ⭐ 监听设置同步桥接器的通用设置更新事件
    window.addEventListener('SETTINGS_UPDATED', (event) => {
        const { settings, timestamp } = event.detail || {};
        
        console.log('%c📨 收到设置同步更新事件！', 'color: #4CAF50; font-weight: bold;');
        console.log('   更新时间:', new Date(timestamp).toLocaleString());
        console.log('   新设置:', settings);
        
        // 检查是否包含隐私相关设置
        const privacyKeys = ['habilitatickazul', 'esconderonline', 'esconderdigitando', 'hideAudioListening'];
        const hasPrivacyChanges = Object.keys(settings).some(key => privacyKeys.includes(key));
        
        if (hasPrivacyChanges) {
            console.log('🔒 检测到隐私设置更改，重新应用设置...');
            // 延迟一点时间确保 localStorage 已更新
            setTimeout(() => {
                applyStoredSettings();
            }, 100);
        }
    });
    
    // 初始化
    console.log('%c🚀 开始初始化 WUPE 隐私拦截器...', 'color: #2196F3; font-weight: bold; font-size: 16px;');
    console.log('================================================');
    
    initReadReceiptsInterceptor().then(() => {
        console.log('================================================');
        
        // 应用存储的设置
        applyStoredSettings();
        
        console.log('================================================');
        console.log('%c✅ WUPE 隐私拦截器初始化完成！', 'color: #4CAF50; font-weight: bold; font-size: 16px;');
        console.log('📊 最终状态:', interceptorState);
        console.log('================================================');
        
        // 通知content script已准备就绪
        window.dispatchEvent(new CustomEvent('WUPE_PRIVACY_READY', {
            detail: { state: interceptorState }
        }));
    });
})();

