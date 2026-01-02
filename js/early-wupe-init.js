/**
 * Early WUPE Initialization
 * 在所有其他脚本加载前创建基本的WUPE对象结构
 * 参考原版 WhatsUp 的实现，提供完整的早期API功能
 * 
 * 目的：
 * 1. 防止第三方库中的WUPE引用导致"not defined"错误
 * 2. 提供基本功能的实际实现，而不仅仅是占位符
 * 3. 在WhatsApp完全加载前提供降级功能
 */

(function() {
    'use strict';
    
    // ==================== 工具函数 ====================
    
    /**
     * 检查WhatsApp Web是否已加载
     */
    function isWhatsAppReady() {
        const hasApp = document.querySelector('#app');
        const hasPaneElement = document.querySelector('#pane-side');
        const notLoading = !document.querySelector('div[role="progressbar"]');
        return hasApp && hasPaneElement && notLoading;
    }
    
    /**
     * 安全地获取WhatsApp Store对象
     * 如果不可用，返回null而不抛出异常
     */
    function getWhatsAppStore() {
        if (typeof window.require !== 'function') {
            return null;
        }
        
        if (window.Store && window.Store.Chat) {
            return window.Store;
        }
        
        try {
            window.Store = window.Store || {};
            
            // 尝试获取核心模块
            const modules = {};
            
            try { modules.Chat = window.require('WAWebChatCollection'); } catch (e) {}
            try { modules.Cmd = window.require('WAWebCmd'); } catch (e) {}
            try { modules.Contact = window.require('WAWebContactCollection'); } catch (e) {}
            try { modules.Wid = window.require('WAWebWid'); } catch (e) {}
            
            Object.assign(window.Store, modules);
            
            return window.Store.Chat ? window.Store : null;
        } catch (error) {
            return null;
        }
    }
    
    /**
     * 获取当前用户信息
     * 使用原版 WhatsUp 的方法：WAWebUserPrefsGeneral.getMaybeMeUser()
     * 不使用降级方案，要么成功要么返回占位符
     */
    function getMaybeMeUser() {
        // 优先使用全局已设置的值（可能已被 wupe-simple.js 设置）
        if (window.mEandMe && window.mEandMe.user && window.mEandMe.user !== '0000000000') {
            return window.mEandMe;
        }
        
        if (window.mEandMe22 && window.mEandMe22.user && window.mEandMe22.user !== '0000000000') {
            return window.mEandMe22;
        }
        
        // 使用原版方法获取
        if (typeof window.require === 'function') {
            try {
                const UserPrefs = window.require('WAWebUserPrefsGeneral');
                if (UserPrefs && typeof UserPrefs.getMaybeMeUser === 'function') {
                    const meUser = UserPrefs.getMaybeMeUser();
                    if (meUser && meUser.user && meUser.user !== '0000000000') {
                        return meUser;
                    }
                }
            } catch (error) {
                // 静默失败
            }
        }
        
        // 返回默认占位符（与原版一致）
        return {
            user: '0000000000',
            server: 'c.us',
            _serialized: '0000000000@c.us',
            toString: function() { return this._serialized; }
        };
    }
    
    /**
     * 解析手机号，确保格式正确
     */
    function parsePhoneNumber(phone) {
        if (!phone) return null;
        
        // 如果已经包含@c.us，直接返回
        if (phone.includes('@')) {
            return phone;
        }
        
        // 移除所有非数字字符
        const cleaned = phone.replace(/\D/g, '');
        
        if (cleaned.length >= 8 && cleaned.length <= 15) {
            return cleaned + '@c.us';
        }
        
        return null;
    }
    
    // ==================== 创建WUPE对象 ====================
    
    window.WUPE = {
        // ============ Status API ============
        status: {
            /**
             * 发送文本状态
             * 参考原版WhatsUp的实现
             */
            sendSt: function(statusData) {
                console.log('📱 WUPE.status.sendSt called (early-init mode)');
                
                // 检查WhatsApp是否准备好
                if (!isWhatsAppReady()) {
                    console.warn('⏳ WhatsApp not ready yet');
                    return Promise.resolve({ 
                        success: false, 
                        message: 'WhatsApp is still loading...' 
                    });
                }
                
                // 尝试使用原版方法
                if (typeof window.require === 'function') {
                    try {
                        const StatusV3 = window.require('WAWebStatusPostingV3');
                        if (StatusV3 && StatusV3.sendTextStatus) {
                            return StatusV3.sendTextStatus(statusData);
                        }
                    } catch (error) {
                        console.warn('StatusV3 not available:', error.message);
                    }
                }
                
                // 降级处理
                return Promise.resolve({ 
                    success: false, 
                    message: 'Status API not ready yet, please wait for full initialization' 
                });
            }
        },

        // ============ Chat API ============
        chat: {
            /**
             * 发送文件到聊天/状态
             */
            sfm: function(target, file, options) {
                console.log('📎 WUPE.chat.sfm called (early-init mode)');
                
                if (!isWhatsAppReady()) {
                    return Promise.resolve({ 
                        success: false, 
                        message: 'WhatsApp is still loading...' 
                    });
                }
                
                // 在早期初始化阶段，文件发送需要完整的WhatsApp API
                // 这里只返回占位符，等待完整初始化
                return Promise.resolve({ 
                    success: false, 
                    message: 'File sending requires full WUPE API initialization' 
                });
            },
            
            /**
             * 打开指定电话号码的聊天
             */
            openChatWithNumber: function(phoneNumber) {
                console.log('💬 WUPE.chat.openChatWithNumber called:', phoneNumber);
                
                const chatId = parsePhoneNumber(phoneNumber);
                if (!chatId) {
                    return Promise.resolve({ 
                        success: false, 
                        message: 'Invalid phone number format' 
                    });
                }
                
                return this.openChat({ id: chatId });
            },
            
            /**
             * 打开聊天
             * 使用原版WhatsUp的方法
             */
            openChat: function(chat) {
                console.log('💬 WUPE.chat.openChat called:', chat);
                
                if (!chat || !chat.id) {
                    return Promise.resolve({ 
                        success: false, 
                        message: 'Invalid chat object' 
                    });
                }
                
                return this.abrirChat(chat);
            },
            
            /**
             * Chat集合管理
             * 提供get, add, find方法
             */
            chat: function() {
                return {
                    get: function(id) {
                        try {
                            const store = getWhatsAppStore();
                            if (store && store.Chat) {
                                return store.Chat.get(id);
                            }
                        } catch (error) {
                            console.warn('WUPE.chat.chat().get error:', error.message);
                        }
                        return null;
                    },
                    
                    add: function(chatData, options) {
                        try {
                            const store = getWhatsAppStore();
                            if (store && store.Chat && chatData.id) {
                                const newChat = {
                                    id: chatData.id,
                                    contact: chatData.id,
                                    isGroup: false,
                                    name: chatData.id.toString().replace('@c.us', ''),
                                    ...chatData
                                };
                                
                                if (store.Chat.add) {
                                    store.Chat.add(newChat);
                                }
                                
                                return newChat;
                            }
                        } catch (error) {
                            console.warn('WUPE.chat.chat().add error:', error.message);
                        }
                        return chatData;
                    },
                    
                    find: function(id) {
                        return new Promise((resolve) => {
                            try {
                                const existingChat = this.get(id);
                                if (existingChat) {
                                    resolve(existingChat);
                                    return;
                                }
                                
                                // 等待一下再试
                                setTimeout(() => {
                                    const chat = this.get(id) || {
                                        id: id,
                                        contact: id,
                                        name: id.toString().replace('@c.us', '')
                                    };
                                    resolve(chat);
                                }, 1000);
                            } catch (error) {
                                console.warn('WUPE.chat.chat().find error:', error.message);
                                resolve({
                                    id: id,
                                    contact: id,
                                    name: id.toString().replace('@c.us', '')
                                });
                            }
                        });
                    }
                };
            },
            
            /**
             * 打开聊天（葡萄牙语命名，与原版保持一致）
             * 这是核心的打开聊天方法
             */
            abrirChat: function(chat) {
                try {
                    // 方法1: 使用原版WhatsUp的WAWebCmd.Cmd.openChatBottom
                    if (typeof window.require === 'function') {
                        try {
                            const WAWebCmd = window.require('WAWebCmd');
                            if (WAWebCmd && WAWebCmd.Cmd && typeof WAWebCmd.Cmd.openChatBottom === 'function') {
                                WAWebCmd.Cmd.openChatBottom(chat);
                                console.log('✅ Chat opened using WAWebCmd.Cmd.openChatBottom');
                                return Promise.resolve({ success: true, chat: chat, method: 'WAWebCmd.Cmd.openChatBottom' });
                            }
                        } catch (error) {
                            // 继续尝试其他方法
                        }
                    }
                    
                    // 方法2: 尝试其他可能的方法
                    if (typeof window.require === 'function') {
                        const cmdMethods = [
                            { module: 'WAWebCmd', method: 'openChatAt' },
                            { module: 'WAWebCmd', method: 'openChat' },
                            { module: 'WAWebChatCmd', method: 'openChatAt' }
                        ];
                        
                        for (const {module: moduleName, method} of cmdMethods) {
                            try {
                                const module = window.require(moduleName);
                                if (module && module.Cmd && typeof module.Cmd[method] === 'function') {
                                    module.Cmd[method](chat);
                                    console.log(`✅ Chat opened using ${moduleName}.Cmd.${method}`);
                                    return Promise.resolve({ success: true, chat: chat, method: `${moduleName}.Cmd.${method}` });
                                }
                            } catch (error) {
                                // 继续尝试下一个方法
                            }
                        }
                    }
                    
                    // 方法3: 使用Store对象
                    const store = getWhatsAppStore();
                    if (store && store.Cmd) {
                        const cmdMethods = ['openChatBottom', 'openChatAt', 'openChat'];
                        for (const method of cmdMethods) {
                            if (typeof store.Cmd[method] === 'function') {
                                store.Cmd[method](chat);
                                console.log(`✅ Chat opened using Store.Cmd.${method}`);
                                return Promise.resolve({ success: true, chat: chat, method: `Store.Cmd.${method}` });
                            }
                        }
                    }
                    
                    // 所有方法都失败
                    console.warn('⚠️ All chat opening methods failed, waiting for full WUPE API');
                    return Promise.reject(new Error('WhatsApp API not ready yet, please wait...'));
                    
                } catch (error) {
                    console.error('❌ WUPE.chat.abrirChat error:', error);
                    return Promise.reject(error);
                }
            },
            
            /**
             * 创建用户对象
             */
            createUser: function(id, options) {
                const serialized = parsePhoneNumber(id) || id;
                return { 
                    _serialized: serialized,
                    user: serialized.replace('@c.us', ''),
                    server: 'c.us',
                    toString: function() { return serialized; }
                };
            },
            
            /**
             * 获取联系人姓名/状态
             */
            getNameStatus: function(contactId) {
                try {
                    const store = getWhatsAppStore();
                    if (store && store.Contact) {
                        const contact = store.Contact.get(contactId);
                        if (contact) {
                            return contact.name || contact.pushname || contact.id.toString().replace('@c.us', '');
                        }
                    }
                } catch (error) {
                    console.warn('WUPE.chat.getNameStatus error:', error.message);
                }
                return contactId.replace('@c.us', '');
            }
        },

        // ============ Privacy API ============
        priv: {
            online: function(enabled) {
                console.log('👻 WUPE.priv.online:', enabled ? 'disabled' : 'enabled');
                // 隐私功能需要完整的WhatsApp API，这里只记录
            },
            
            digitando: function(enabled) {
                console.log('⌨️ WUPE.priv.digitando (typing indicator):', enabled ? 'disabled' : 'enabled');
            },
            
            visualizou: function(enabled) {
                console.log('👀 WUPE.priv.visualizou (read receipts):', enabled ? 'disabled' : 'enabled');
            },
            
            viustatus: function(enabled) {
                console.log('📱 WUPE.priv.viustatus (status view receipts):', enabled ? 'disabled' : 'enabled');
            },
            
            ouvindo: function(enabled) {
                console.log('🎧 WUPE.priv.ouvindo (voice message listening):', enabled ? 'disabled' : 'enabled');
            }
        },

        // ============ WebSocket API ============
        ws: {
            send: function(data) {
                console.log('🔌 WUPE.ws.send:', data);
                return Promise.resolve({ success: true });
            }
        },

        // ============ WhatsApp Web API Extensions ============
        wa: {
            /**
             * 获取所有聊天
             */
            allChats: function() {
                try {
                    const store = getWhatsAppStore();
                    if (store && store.Chat) {
                        const chats = [];
                        store.Chat.forEach(chat => {
                            chats.push(chat);
                        });
                        return chats;
                    }
                } catch (error) {
                    console.warn('WUPE.wa.allChats error:', error.message);
                }
                return [];
            },
            
            /**
             * 获取所有联系人
             */
            allContacts: function() {
                try {
                    const store = getWhatsAppStore();
                    if (store && store.Contact) {
                        const contacts = [];
                        store.Contact.forEach(contact => {
                            contacts.push(contact);
                        });
                        return contacts;
                    }
                } catch (error) {
                    console.warn('WUPE.wa.allContacts error:', error.message);
                }
                return [];
            },
            
            /**
             * 获取所有群组
             */
            allGroups: function() {
                try {
                    const chats = this.allChats();
                    return chats.filter(chat => chat.isGroup);
                } catch (error) {
                    console.warn('WUPE.wa.allGroups error:', error.message);
                }
                return [];
            },
            
            /**
             * 获取指定联系人
             */
            getContact: function(contactId) {
                try {
                    const store = getWhatsAppStore();
                    if (store && store.Contact) {
                        return store.Contact.get(contactId);
                    }
                } catch (error) {
                    console.warn('WUPE.wa.getContact error:', error.message);
                }
                return null;
            },
            
            /**
             * 获取群组元数据
             */
            gmd: function(groupId) {
                try {
                    const store = getWhatsAppStore();
                    if (store && store.Chat) {
                        const group = store.Chat.get(groupId);
                        if (group && group.isGroup) {
                            return {
                                id: group.id,
                                name: group.name,
                                participants: group.participants || [],
                                owner: group.owner,
                                creation: group.creation,
                                desc: group.desc
                            };
                        }
                    }
                } catch (error) {
                    console.warn('WUPE.wa.gmd error:', error.message);
                }
                return null;
            },
            
            /**
             * 获取当前用户信息
             * 使用与原版WhatsUp完全相同的逻辑
             */
            getMaybeMeUser: getMaybeMeUser
        },

        // ============ Label API ============
        label: {
            get: function() {
                try {
                    const store = getWhatsAppStore();
                    if (store && store.Label) {
                        const labels = [];
                        store.Label.forEach(label => {
                            labels.push(label);
                        });
                        return labels;
                    }
                } catch (error) {
                    console.warn('WUPE.label.get error:', error.message);
                }
                return [];
            }
        },

        // ============ API状态标识 ============
        _mode: 'early-init',
        _isEarlyInit: true,
        _isFullyInitialized: false,
        _fullInitPromise: null,
        
        /**
         * 等待完整初始化
         * 其他模块可以调用这个方法来等待WUPE完全初始化
         */
        waitForFullInit: function() {
            if (this._isFullyInitialized) {
                return Promise.resolve();
            }
            
            if (this._fullInitPromise) {
                return this._fullInitPromise;
            }
            
            this._fullInitPromise = new Promise((resolve) => {
                const checkInit = () => {
                    if (window.WUPE && window.WUPE._isFullyInitialized) {
                        resolve();
                    } else {
                        setTimeout(checkInit, 500);
                    }
                };
                checkInit();
            });
            
            return this._fullInitPromise;
        }
    };
    
    // 触发早期初始化完成事件
    window.dispatchEvent(new CustomEvent('wupeEarlyInit', {
        detail: { mode: 'early-init', timestamp: Date.now() }
    }));
    
    console.log('🔧 WUPE Early Initialization completed (with functional implementations)');
    
})();
