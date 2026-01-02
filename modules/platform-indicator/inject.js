/**
 * Platform Indicator 注入脚本
 * 处理上下文隔离，获取WhatsApp数据
 */

(function() {
    'use strict';

    class PlatformIndicatorInjector {
        constructor() {
            this.currentUserInfo = null;
            this.initializeInjector();
        }

        initializeInjector() {
            console.log('🔄 [Platform Indicator Inject] 注入脚本正在初始化...');
            
            // 等待WUPE或WPP可用
            this.waitForWhatsAppAPIs().then(() => {
                this.setupMessageListeners();
                this.getCurrentUserInfo();
                console.log('✅ [Platform Indicator Inject] 注入脚本初始化完成');
            });
        }

        async waitForWhatsAppAPIs() {
            const maxAttempts = 30;
            let attempts = 0;

            while (attempts < maxAttempts) {
                if (this.isAPIAvailable()) {
                    return true;
                }
                
                attempts++;
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
            
            throw new Error('WhatsApp APIs not available');
        }

        isAPIAvailable() {
            // 检查多种可能的API
            return (
                (typeof window.WUPE !== 'undefined' && 
                 window.WUPE.chat && 
                 typeof window.WUPE.chat.chat === 'function') ||
                (typeof window.WPP !== 'undefined' && 
                 window.WPP.chat && 
                 typeof window.WPP.chat.list === 'function') ||
                (typeof window.Store !== 'undefined' && 
                 window.Store.Chat)
            );
        }

        setupMessageListeners() {
            window.addEventListener('message', (event) => {
                if (event.data?.source !== 'whatsup-tool-content') return;

                try {
                    switch (event.data.type) {
                        case 'PLATFORM_INDICATOR_GET_ACTIVE_CHAT':
                            this.handleGetActiveChat(event.data.attempt);
                            break;
                            
                        case 'PLATFORM_INDICATOR_GET_LAST_MESSAGE':
                            this.handleGetLastMessage(event.data.data);
                            break;
                            
                        default:
                            console.log('🔍 [Platform Indicator Inject] 未知消息类型:', event.data.type);
                    }
                } catch (error) {
                    console.log('⚠️ [Platform Indicator Inject] 消息处理错误:', error);
                    this.sendResponse('PLATFORM_INDICATOR_ERROR_RESPONSE', { error: error.message });
                }
            });
        }

        getCurrentUserInfo() {
            try {
                if (window.WUPE && window.WUPE.me) {
                    this.currentUserInfo = window.WUPE.me;
                } else if (window.WPP && window.WPP.conn) {
                    this.currentUserInfo = window.WPP.conn.me;
                } else if (window.Store && window.Store.Me) {
                    this.currentUserInfo = window.Store.Me;
                }
                
                console.log('🔍 [Platform Indicator Inject] 当前用户信息:', this.currentUserInfo);
            } catch (error) {
                console.log('⚠️ [Platform Indicator Inject] 获取用户信息失败:', error);
            }
        }

        handleGetActiveChat(attempt = 1) {
            try {
                let activeChat = null;
                console.log(`🔍 [Platform Indicator Inject] 尝试获取活跃聊天 (第${attempt}次)`);

                // 方法1: 使用WUPE API
                if (window.WUPE && window.WUPE.chat && window.WUPE.chat.chat) {
                    try {
                        const chats = window.WUPE.chat.chat();
                        if (chats && chats.where) {
                            const activeChatArray = chats.where({ active: true });
                            if (activeChatArray && activeChatArray.length > 0) {
                                activeChat = activeChatArray[0];
                                console.log('✅ [Platform Indicator Inject] 通过WUPE获取到活跃聊天');
                            }
                        }
                    } catch (wupeError) {
                        console.log('⚠️ [Platform Indicator Inject] WUPE API调用失败:', wupeError);
                    }
                }

                // 方法2: 使用WPP API
                if (!activeChat && window.WPP && window.WPP.chat) {
                    try {
                        if (window.WPP.chat.getActiveChat) {
                            activeChat = window.WPP.chat.getActiveChat();
                            if (activeChat) {
                                console.log('✅ [Platform Indicator Inject] 通过WPP获取到活跃聊天');
                            }
                        }
                    } catch (wppError) {
                        console.log('⚠️ [Platform Indicator Inject] WPP API调用失败:', wppError);
                    }
                }

                // 方法3: 使用Store API  
                if (!activeChat && window.Store && window.Store.Chat) {
                    try {
                        const chats = window.Store.Chat.models || window.Store.Chat;
                        if (Array.isArray(chats)) {
                            activeChat = chats.find(chat => chat.active === true);
                            if (activeChat) {
                                console.log('✅ [Platform Indicator Inject] 通过Store获取到活跃聊天');
                            }
                        }
                    } catch (storeError) {
                        console.log('⚠️ [Platform Indicator Inject] Store API调用失败:', storeError);
                    }
                }

                // 方法4: 通过DOM获取当前聊天ID
                if (!activeChat) {
                    try {
                        activeChat = this.getActiveChatFromDOM();
                        if (activeChat) {
                            console.log('✅ [Platform Indicator Inject] 通过DOM获取到活跃聊天');
                        }
                    } catch (domError) {
                        console.log('⚠️ [Platform Indicator Inject] DOM获取失败:', domError);
                    }
                }

                // 验证获取到的聊天数据
                if (activeChat && this.validateChatData(activeChat)) {
                    // 清理聊天数据，只保留可序列化的属性
                    const cleanedChat = this.cleanChatData(activeChat);
                    this.sendResponse('PLATFORM_INDICATOR_ACTIVE_CHAT_RESPONSE', cleanedChat);
                } else {
                    console.log(`⚠️ [Platform Indicator Inject] 第${attempt}次获取活跃聊天失败或数据无效`);
                    this.sendResponse('PLATFORM_INDICATOR_ACTIVE_CHAT_RESPONSE', null);
                }

            } catch (error) {
                console.log('⚠️ [Platform Indicator Inject] 获取活跃聊天时发生严重错误:', error);
                this.sendResponse('PLATFORM_INDICATOR_ACTIVE_CHAT_RESPONSE', null);
            }
        }

        validateChatData(chat) {
            try {
                // 基本结构验证
                if (!chat || typeof chat !== 'object') {
                    return false;
                }

                // ID验证 - 必须有有效的聊天ID
                if (!chat.id) {
                    return false;
                }

                const chatId = chat.id._serialized || chat.id;
                if (typeof chatId !== 'string' || !chatId.includes('@')) {
                    return false;
                }

                // 排除无效的聊天类型
                if (chatId.includes('@broadcast') || chatId.includes('@status')) {
                    return false;
                }

                return true;
            } catch (error) {
                console.log('⚠️ [Platform Indicator Inject] 聊天数据验证失败:', error);
                return false;
            }
        }

        cleanChatData(chat) {
            try {
                // 只提取可序列化的必要属性
                const cleaned = {
                    id: {},
                    isGroup: false
                };

                // 提取ID信息
                if (chat.id) {
                    if (typeof chat.id === 'string') {
                        cleaned.id = {
                            _serialized: chat.id,
                            user: chat.id.split('@')[0]
                        };
                    } else if (chat.id._serialized) {
                        cleaned.id = {
                            _serialized: chat.id._serialized,
                            user: chat.id.user || chat.id._serialized.split('@')[0]
                        };
                    } else {
                        cleaned.id = {
                            _serialized: chat.id.toString(),
                            user: chat.id.toString().split('@')[0]
                        };
                    }
                }

                // 提取群组状态
                if (typeof chat.isGroup === 'boolean') {
                    cleaned.isGroup = chat.isGroup;
                } else if (chat.id && typeof chat.id === 'string') {
                    cleaned.isGroup = chat.id.includes('@g.us');
                } else if (chat.id && chat.id._serialized) {
                    cleaned.isGroup = chat.id._serialized.includes('@g.us');
                }

                // 提取其他安全属性
                const safeProperties = ['name', 'formattedTitle', '__x_formattedTitle'];
                safeProperties.forEach(prop => {
                    if (chat[prop] && typeof chat[prop] === 'string') {
                        cleaned[prop] = chat[prop];
                    }
                });

                console.log('✅ [Platform Indicator Inject] 聊天数据已清理:', cleaned);
                return cleaned;

            } catch (error) {
                console.log('⚠️ [Platform Indicator Inject] 清理聊天数据时出错:', error);
                // 返回最基本的数据结构
                return {
                    id: {
                        _serialized: 'unknown@c.us',
                        user: 'unknown'
                    },
                    isGroup: false
                };
            }
        }

        getActiveChatFromDOM() {
            try {
                // 从聊天头部获取数据属性
                const headerElements = document.querySelectorAll('[data-id]');
                for (let element of headerElements) {
                    const dataId = element.getAttribute('data-id');
                    if (dataId && dataId.includes('@')) {
                        return {
                            id: {
                                _serialized: dataId,
                                user: dataId.split('@')[0]
                            },
                            isGroup: dataId.includes('@g.us')
                        };
                    }
                }

                // 从URL获取聊天ID
                const urlMatch = window.location.href.match(/\/chat\/([^\/]+)/);
                if (urlMatch && urlMatch[1]) {
                    const chatId = decodeURIComponent(urlMatch[1]);
                    return {
                        id: {
                            _serialized: chatId,
                            user: chatId.split('@')[0]
                        },
                        isGroup: chatId.includes('@g.us')
                    };
                }
            } catch (error) {
                console.log('⚠️ [Platform Indicator Inject] DOM获取聊天ID失败:', error);
            }
            
            return null;
        }

        handleGetLastMessage(data) {
            try {
                if (!data || !data.chatId) {
                    this.sendResponse('PLATFORM_INDICATOR_LAST_MESSAGE_RESPONSE', null);
                    return;
                }

                let lastMessage = null;

                // 方法1: 使用WUPE API
                if (window.WUPE && window.WUPE.chat && window.WUPE.chat.get) {
                    const chatObj = window.WUPE.chat.get(data.chatId);
                    if (chatObj && chatObj.msgs && chatObj.msgs._models) {
                        const messages = chatObj.msgs._models;
                        
                        // 过滤出非本人发送的消息
                        const nonSelfMessages = messages.filter(msg => {
                            if (!msg.from || !this.currentUserInfo) return true;
                            
                            const fromId = msg.from._serialized || msg.from.user;
                            const myId = this.currentUserInfo._serialized || this.currentUserInfo.user;
                            
                            return fromId !== myId && 
                                   msg.type !== 'e2e_notification' && 
                                   msg.type !== 'gp2';
                        });

                        if (nonSelfMessages.length > 0) {
                            lastMessage = nonSelfMessages[nonSelfMessages.length - 1];
                        }
                    }
                }

                // 方法2: 使用WPP API
                if (!lastMessage && window.WPP && window.WPP.chat) {
                    if (window.WPP.chat.getMessages) {
                        window.WPP.chat.getMessages(data.chatId, { count: 50 }).then(messages => {
                            if (messages && messages.length > 0) {
                                const nonSelfMessages = messages.filter(msg => {
                                    if (!msg.from || !this.currentUserInfo) return true;
                                    
                                    const fromId = msg.from || msg.author;
                                    const myId = this.currentUserInfo._serialized || this.currentUserInfo.user;
                                    
                                    return fromId !== myId && 
                                           msg.type !== 'e2e_notification';
                                });

                                if (nonSelfMessages.length > 0) {
                                    lastMessage = nonSelfMessages[nonSelfMessages.length - 1];
                                }
                            }
                            
                            // 清理消息数据后发送
                            const cleanedMessage = lastMessage ? this.cleanMessageData(lastMessage) : null;
                            this.sendResponse('PLATFORM_INDICATOR_LAST_MESSAGE_RESPONSE', cleanedMessage);
                        }).catch(error => {
                            console.log('⚠️ [Platform Indicator Inject] WPP获取消息失败:', error);
                            this.sendResponse('PLATFORM_INDICATOR_LAST_MESSAGE_RESPONSE', null);
                        });
                        return; // 异步处理，直接返回
                    }
                }

                // 方法3: 使用Store API
                if (!lastMessage && window.Store && window.Store.Msg) {
                    const chat = window.Store.Chat.get(data.chatId);
                    if (chat && chat.msgs && chat.msgs.models) {
                        const messages = chat.msgs.models;
                        
                        const nonSelfMessages = messages.filter(msg => {
                            if (!msg.from || !this.currentUserInfo) return true;
                            
                            const fromId = msg.from._serialized || msg.from;
                            const myId = this.currentUserInfo._serialized || this.currentUserInfo.user;
                            
                            return fromId !== myId && msg.type !== 'e2e_notification';
                        });

                        if (nonSelfMessages.length > 0) {
                            lastMessage = nonSelfMessages[nonSelfMessages.length - 1];
                        }
                    }
                }

                // 清理消息数据后发送
                const cleanedMessage = lastMessage ? this.cleanMessageData(lastMessage) : null;
                this.sendResponse('PLATFORM_INDICATOR_LAST_MESSAGE_RESPONSE', cleanedMessage);

            } catch (error) {
                console.log('⚠️ [Platform Indicator Inject] 获取最后消息失败:', error);
                this.sendResponse('PLATFORM_INDICATOR_LAST_MESSAGE_RESPONSE', null);
            }
        }

        cleanMessageData(message) {
            try {
                // 只提取消息ID等关键信息
                const cleaned = {};

                // 提取消息ID - 这是平台检测的核心
                if (message.id) {
                    if (typeof message.id === 'string') {
                        cleaned.id = { id: message.id };
                    } else if (message.id.id) {
                        cleaned.id = { id: message.id.id };
                    } else if (message.id._serialized) {
                        // 从序列化ID中提取实际ID部分
                        const parts = message.id._serialized.split('_');
                        cleaned.id = { id: parts[parts.length - 1] || message.id._serialized };
                    }
                }

                // 提取发送者信息
                if (message.from) {
                    if (typeof message.from === 'string') {
                        cleaned.from = { _serialized: message.from };
                    } else if (message.from._serialized) {
                        cleaned.from = { _serialized: message.from._serialized };
                    }
                }

                // 提取消息类型
                if (message.type && typeof message.type === 'string') {
                    cleaned.type = message.type;
                }

                console.log('✅ [Platform Indicator Inject] 消息数据已清理:', cleaned);
                return cleaned;

            } catch (error) {
                console.log('⚠️ [Platform Indicator Inject] 清理消息数据时出错:', error);
                // 返回空对象避免进一步错误
                return null;
            }
        }

        sendResponse(type, data) {
            try {
                window.postMessage({
                    type: type,
                    source: 'whatsup-tool-inject',
                    data: data
                }, '*');
            } catch (error) {
                console.log('⚠️ [Platform Indicator Inject] 发送响应时出错:', error);
            }
        }
    }

    // 初始化注入器
    new PlatformIndicatorInjector();

})();
