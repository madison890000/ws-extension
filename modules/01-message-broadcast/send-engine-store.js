/**
 * 01-message-broadcast - 基于Store API的消息发送引擎
 * 使用WhatsApp官方Store对象发送消息，稳定性和性能更好
 */

(function(window) {
    'use strict';
    
    console.log('[SendEngine-Store] 🚀 初始化Store API发送引擎');
    
    /**
     * Store API消息发送引擎
     */
    window.MessageSendEngineStore = {
        // 发送方法枚举
        SEND_METHODS: {
            STORE_API: 'store_api',           // 使用Store API
            CHAT_METHOD: 'chat_method',       // 使用Chat对象方法
            DOM_SIMULATE: 'dom_simulate'      // DOM模拟（降级方案）
        },
        
        // 当前使用的方法
        currentMethod: null,
        
        // 统计信息
        stats: {
            attempts: 0,
            success: 0,
            failed: 0,
            methodUsage: {}
        },
        
        /**
         * 初始化发送引擎
         */
        init: function() {
            console.log('[SendEngine-Store] 检查Store对象可用性...');
            
            // 检查Store对象
            if (typeof window.Store === 'undefined') {
                console.error('[SendEngine-Store] ❌ Store对象不可用');
                return false;
            }
            
            // 检查必需的Store对象
            const requiredStores = ['Chat', 'Msg', 'Contact'];
            const missingStores = requiredStores.filter(store => !window.Store[store]);
            
            if (missingStores.length > 0) {
                console.error('[SendEngine-Store] ❌ 缺少Store对象:', missingStores);
                return false;
            }
            
            console.log('[SendEngine-Store] ✅ Store对象检查通过');
            
            // 检测可用的发送方法
            this.detectAvailableMethods();
            
            return true;
        },
        
        /**
         * 检测可用的发送方法
         */
        detectAvailableMethods: function() {
            console.log('[SendEngine-Store] 检测可用的发送方法...');
            
            const methods = [];
            
            // 检测Store API方法
            if (window.Store && window.Store.Msg && typeof window.Store.Msg.add === 'function') {
                methods.push(this.SEND_METHODS.STORE_API);
                console.log('[SendEngine-Store] ✓ Store API 可用');
            }
            
            // 检测Chat方法
            if (window.Store && window.Store.Chat) {
                const testChat = window.Store.Chat.at(0);
                if (testChat && typeof testChat.sendMessage === 'function') {
                    methods.push(this.SEND_METHODS.CHAT_METHOD);
                    console.log('[SendEngine-Store] ✓ Chat.sendMessage 可用');
                }
            }
            
            // DOM模拟总是可用（作为降级方案）
            methods.push(this.SEND_METHODS.DOM_SIMULATE);
            console.log('[SendEngine-Store] ✓ DOM模拟 可用');
            
            console.log('[SendEngine-Store] 可用方法:', methods);
            
            // 设置默认方法（优先使用Store API）
            this.currentMethod = methods[0];
            console.log('[SendEngine-Store] 默认使用:', this.currentMethod);
        },
        
        /**
         * 发送消息（主入口）
         * @param {string} chatId - 聊天ID
         * @param {string} messageText - 消息文本
         * @param {Object} options - 发送选项
         * @returns {Promise<boolean>} 是否成功
         */
        sendMessage: async function(chatId, messageText, options = {}) {
            this.stats.attempts++;
            
            // 格式化 chatId
            chatId = this.formatChatId(chatId);
            
            console.log('[SendEngine-Store] 📤 发送消息');
            console.log('[SendEngine-Store]   收件人:', chatId);
            console.log('[SendEngine-Store]   消息:', messageText.substring(0, 50) + '...');
            console.log('[SendEngine-Store]   方法:', this.currentMethod);
            
            try {
                let result = false;
                
                // 根据当前方法发送
                switch (this.currentMethod) {
                    case this.SEND_METHODS.STORE_API:
                        result = await this.sendViaStoreAPI(chatId, messageText, options);
                        break;
                        
                    case this.SEND_METHODS.CHAT_METHOD:
                        result = await this.sendViaChatMethod(chatId, messageText, options);
                        break;
                        
                    case this.SEND_METHODS.DOM_SIMULATE:
                        result = await this.sendViaDomSimulate(chatId, messageText, options);
                        break;
                        
                    default:
                        console.error('[SendEngine-Store] 未知的发送方法:', this.currentMethod);
                        result = false;
                }
                
                // 更新统计
                if (result) {
                    this.stats.success++;
                    this.stats.methodUsage[this.currentMethod] = 
                        (this.stats.methodUsage[this.currentMethod] || 0) + 1;
                    console.log('[SendEngine-Store] ✅ 发送成功');
                } else {
                    this.stats.failed++;
                    console.error('[SendEngine-Store] ❌ 发送失败');
                }
                
                return result;
                
            } catch (error) {
                this.stats.failed++;
                console.error('[SendEngine-Store] ❌ 发送异常:', error);
                return false;
            }
        },
        
        /**
         * 方法1: 使用Store API发送
         * @param {string} chatId - 聊天ID
         * @param {string} messageText - 消息文本
         * @param {Object} options - 选项
         * @returns {Promise<boolean>}
         */
        sendViaStoreAPI: async function(chatId, messageText, options) {
            console.log('[SendEngine-Store] 📡 使用Store API发送...');
            
            try {
                // 验证 chatId
                if (!chatId) {
                    console.error('[SendEngine-Store] ❌ chatId 为空');
                    return false;
                }
                
                // 1. 获取聊天对象（参考原版WUPE逻辑）
                let chat = null;
                
                // 方法1A: 使用find方法（原版WUPE首选）
                if (window.Store && window.Store.Chat && typeof window.Store.Chat.find === 'function') {
                    console.log('[SendEngine-Store] 使用Store.Chat.find查找...');
                    try {
                        chat = await window.Store.Chat.find(chatId);
                    } catch (error) {
                        console.warn('[SendEngine-Store] find方法失败:', error.message);
                    }
                }
                
                // 方法1B: 使用get方法（备用）
                if (!chat && window.Store && window.Store.Chat && typeof window.Store.Chat.get === 'function') {
                    console.log('[SendEngine-Store] 使用Store.Chat.get查找...');
                    chat = window.Store.Chat.get(chatId);
                }
                
                // 方法1C: 从聊天列表中查找
                if (!chat && window.Store && window.Store.Chat && typeof window.Store.Chat.getModelsArray === 'function') {
                    console.log('[SendEngine-Store] 从聊天列表查找...');
                    const allChats = window.Store.Chat.getModelsArray();
                    chat = allChats.find(c => {
                        const id = c.id._serialized || c.id;
                        return id === chatId;
                    });
                }
                
                if (!chat) {
                    console.error('[SendEngine-Store] ❌ 聊天不存在:', chatId);
                    return false;
                }
                
                console.log('[SendEngine-Store] ✓ 找到聊天:', chat.id._serialized || chat.id);
                
                // 2. 发送消息 - 使用原版WUPE方法顺序
                
                // 方式A: 使用Store.Cmd.sendTextMsgToChat（原版WUPE优先方法）
                if (window.Store && window.Store.Cmd && typeof window.Store.Cmd.sendTextMsgToChat === 'function') {
                    console.log('[SendEngine-Store] 🎯 使用Store.Cmd.sendTextMsgToChat (原版WUPE方法)');
                    try {
                        await window.Store.Cmd.sendTextMsgToChat(chat, messageText);
                        console.log('[SendEngine-Store] ✅ Cmd.sendTextMsgToChat成功');
                        return true;
                    } catch (error) {
                        console.warn('[SendEngine-Store] Cmd.sendTextMsgToChat失败:', error.message);
                    }
                }
                
                // 方式B: 使用Store.sendMessage（较新版本的方法）
                if (typeof window.Store.sendMessage === 'function') {
                    console.log('[SendEngine-Store] 🎯 使用Store.sendMessage');
                    try {
                        await window.Store.sendMessage(chat, messageText);
                        console.log('[SendEngine-Store] ✅ Store.sendMessage成功');
                        return true;
                    } catch (error) {
                        console.warn('[SendEngine-Store] Store.sendMessage失败:', error.message);
                    }
                }
                
                // 方式C: 使用Chat.sendMessage（直接方法）
                if (typeof chat.sendMessage === 'function') {
                    console.log('[SendEngine-Store] 🎯 使用chat.sendMessage');
                    try {
                        await chat.sendMessage(messageText);
                        console.log('[SendEngine-Store] ✅ chat.sendMessage成功');
                        return true;
                    } catch (error) {
                        console.warn('[SendEngine-Store] chat.sendMessage失败:', error.message);
                    }
                }
                
                // 方式D: 使用SendTextMessage（备用）
                if (typeof window.Store.SendTextMessage === 'function') {
                    console.log('[SendEngine-Store] 🎯 使用SendTextMessage');
                    try {
                        await window.Store.SendTextMessage(chat, messageText);
                        console.log('[SendEngine-Store] ✅ SendTextMessage成功');
                        return true;
                    } catch (error) {
                        console.warn('[SendEngine-Store] SendTextMessage失败:', error.message);
                    }
                }
                
                // 如果所有方式都失败
                console.error('[SendEngine-Store] ❌ 所有Store API方式都失败');
                console.error('[SendEngine-Store] 可用的Store属性:', Object.keys(window.Store || {}).slice(0, 20).join(', '));
                
                return false;
                
            } catch (error) {
                console.error('[SendEngine-Store] ❌ Store API异常:', error);
                console.error('[SendEngine-Store] Error stack:', error.stack);
                return false;
            }
        },
        
        /**
         * 方法2: 使用Chat对象方法发送
         * @param {string} chatId - 聊天ID
         * @param {string} messageText - 消息文本
         * @param {Object} options - 选项
         * @returns {Promise<boolean>}
         */
        sendViaChatMethod: async function(chatId, messageText, options) {
            console.log('[SendEngine-Store] 💬 使用Chat方法发送...');
            
            try {
                // 验证 chatId
                if (!chatId) {
                    console.error('[SendEngine-Store] ❌ chatId 为空');
                    return false;
                }
                
                // 获取聊天对象
                let chat = window.Store.Chat.get(chatId);
                if (!chat) {
                    // 尝试从聊天列表中查找
                    const allChats = window.Store.Chat.getModelsArray();
                    chat = allChats.find(c => {
                        const id = c.id._serialized || c.id;
                        return id === chatId;
                    });
                    
                    if (!chat) {
                        console.error('[SendEngine-Store] ❌ 聊天不存在:', chatId);
                        return false;
                    }
                }
                
                // 调用sendMessage方法
                if (typeof chat.sendMessage === 'function') {
                    await chat.sendMessage(messageText);
                    console.log('[SendEngine-Store] ✅ Chat.sendMessage成功');
                    return true;
                } else {
                    console.error('[SendEngine-Store] Chat.sendMessage方法不存在');
                    return false;
                }
                
            } catch (error) {
                console.error('[SendEngine-Store] Chat方法异常:', error);
                return false;
            }
        },
        
        /**
         * 方法3: DOM模拟发送（降级方案）
         * @param {string} chatId - 聊天ID
         * @param {string} messageText - 消息文本
         * @param {Object} options - 选项
         * @returns {Promise<boolean>}
         */
        sendViaDomSimulate: async function(chatId, messageText, options) {
            console.log('[SendEngine-Store] 🖱️ 使用DOM模拟发送...');
            
            return new Promise((resolve) => {
                // 生成唯一请求ID
                const requestId = 'send_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                
                // 设置超时
                const timeout = setTimeout(() => {
                    window.removeEventListener('wupeSimpleSendResponse', responseHandler);
                    console.error('[SendEngine-Store] DOM模拟超时');
                    resolve(false);
                }, 30000);
                
                // 响应处理器
                const responseHandler = (event) => {
                    if (event.detail.requestId === requestId) {
                        clearTimeout(timeout);
                        window.removeEventListener('wupeSimpleSendResponse', responseHandler);
                        
                        if (event.detail.success) {
                            console.log('[SendEngine-Store] ✅ DOM模拟成功');
                            resolve(true);
                        } else {
                            console.error('[SendEngine-Store] ❌ DOM模拟失败:', event.detail.error);
                            resolve(false);
                        }
                    }
                };
                
                // 注册响应监听器
                window.addEventListener('wupeSimpleSendResponse', responseHandler);
                
                // 发送请求
                window.dispatchEvent(new CustomEvent('wupeSimpleSendRequest', {
                    detail: {
                        requestId: requestId,
                        chatId: chatId,
                        message: messageText,
                        timestamp: Date.now()
                    },
                    bubbles: true
                }));
            });
        },
        
        /**
         * 确保聊天存在
         * @param {string} chatId - 聊天ID
         * @returns {Promise<boolean>}
         */
        ensureChat: async function(chatId) {
            try {
                console.log('[SendEngine-Store] 检查聊天是否存在:', chatId);
                
                // 方法1: 直接从Store.Chat获取
                let chat = window.Store.Chat.get(chatId);
                if (chat) {
                    console.log('[SendEngine-Store] ✅ 聊天已存在于Store.Chat');
                    return true;
                }
                
                // 方法2: 尝试从所有聊天中查找
                const allChats = window.Store.Chat.getModelsArray();
                chat = allChats.find(c => {
                    const id = c.id._serialized || c.id;
                    return id === chatId;
                });
                
                if (chat) {
                    console.log('[SendEngine-Store] ✅ 从聊天列表中找到');
                    return true;
                }
                
                // 方法3: 检查联系人是否存在
                const contact = window.Store.Contact.get(chatId);
                if (contact) {
                    console.log('[SendEngine-Store] ✓ 联系人存在，但没有聊天历史');
                    console.log('[SendEngine-Store] 💡 建议：先手动发送一条消息建立聊天');
                    // 即使没有聊天历史，也可以尝试发送
                    return true;
                }
                
                console.warn('[SendEngine-Store] ⚠️ 聊天和联系人都不存在:', chatId);
                return false;
                
            } catch (error) {
                console.error('[SendEngine-Store] 检查聊天失败:', error);
                return false;
            }
        },
        
        /**
         * 格式化聊天ID
         * @param {string} chatId - 原始聊天ID
         * @returns {string} 格式化后的聊天ID
         */
        formatChatId: function(chatId) {
            if (!chatId) return chatId;
            
            // 如果已经是正确格式，直接返回
            if (chatId.includes('@c.us') || chatId.includes('@g.us') || chatId.includes('@lid')) {
                return chatId;
            }
            
            // 如果只是数字，添加 @c.us 后缀
            if (/^\d+$/.test(chatId)) {
                return chatId + '@c.us';
            }
            
            // 其他情况，原样返回
            return chatId;
        },
        
        /**
         * 生成消息ID（WhatsApp格式）
         * @returns {string} 消息ID
         */
        generateMessageId: function() {
            // WhatsApp消息ID格式：20位大写字母和数字
            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
            let id = '';
            
            for (let i = 0; i < 20; i++) {
                id += chars.charAt(Math.floor(Math.random() * chars.length));
            }
            
            return id;
        },
        
        /**
         * 获取聊天名称
         * @param {string} chatId - 聊天ID
         * @returns {string} 聊天名称
         */
        getChatName: function(chatId) {
            try {
                const chat = window.Store.Chat.get(chatId);
                if (chat) {
                    return chat.name || chat.formattedTitle || chatId;
                }
                
                const contact = window.Store.Contact.get(chatId);
                if (contact) {
                    return contact.name || contact.pushname || contact.formattedName || chatId;
                }
                
                return chatId;
            } catch (error) {
                return chatId;
            }
        },
        
        /**
         * 获取统计信息
         * @returns {Object} 统计数据
         */
        getStats: function() {
            return {
                ...this.stats,
                successRate: this.stats.attempts > 0 
                    ? Math.round((this.stats.success / this.stats.attempts) * 100) 
                    : 0,
                currentMethod: this.currentMethod
            };
        },
        
        /**
         * 重置统计
         */
        resetStats: function() {
            this.stats = {
                attempts: 0,
                success: 0,
                failed: 0,
                methodUsage: {}
            };
        },
        
        /**
         * 切换发送方法
         * @param {string} method - 方法名称
         * @returns {boolean} 是否成功切换
         */
        switchMethod: function(method) {
            if (Object.values(this.SEND_METHODS).includes(method)) {
                this.currentMethod = method;
                console.log('[SendEngine-Store] 已切换发送方法:', method);
                return true;
            }
            
            console.error('[SendEngine-Store] 无效的发送方法:', method);
            return false;
        }
    };
    
    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => {
                window.MessageSendEngineStore.init();
            }, 1000);
        });
    } else {
        setTimeout(() => {
            window.MessageSendEngineStore.init();
        }, 1000);
    }
    
})(window);

