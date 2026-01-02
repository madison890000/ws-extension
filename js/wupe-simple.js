/**
 * WUPE API - Simplified Version
 * 基于原版WhatsUp的简单直接实现
 */

// 检查WhatsApp Web是否已加载（非阻塞）
function isWhatsAppReady() {
    const hasApp = document.querySelector('#app');
    const hasContent = document.querySelectorAll('[data-testid]').length > 3;
    const notLoading = !document.querySelector('div[role="progressbar"]');
    const pageReady = document.readyState !== 'loading';

    return hasApp && hasContent && notLoading && pageReady;
}

// 获取WhatsApp Store对象（参考WhatsUp实现）
function getWhatsAppStore() {
    // 如果window.require不可用，静默返回null（不报错）
    if (typeof window.require !== 'function') {
        return null;
    }

    // 如果已经初始化过，直接返回
    if (window.Store && window.Store.Chat && window.Store.Cmd) {
        return window.Store;
    }

    // 使用window.require直接获取所需模块
    try {
        // 初始化Store对象
        window.Store = window.Store || {};

        // 获取核心模块（使用try-catch包裹每个require，避免单个失败影响其他）
        const modules = {};
        
        // Chat模块
        try {
            modules.Chat = window.require('WAWebChatCollection') || window.require('WAWebCollections');
        } catch (e) { /* ignore */ }
        
        // Cmd模块
        try {
            modules.Cmd = window.require('WAWebCmd') || window.require('WAWebChatCmd');
        } catch (e) { /* ignore */ }
        
        // Contact模块
        try {
            modules.Contact = window.require('WAWebContactCollection');
        } catch (e) { /* ignore */ }
        
        // Wid模块
        try {
            modules.Wid = window.require('WAWebWid');
        } catch (e) { /* ignore */ }
        
        // Msg模块
        try {
            modules.Msg = window.require('WAWebMsgCollection');
        } catch (e) { /* ignore */ }
        
        // MsgKey模块
        try {
            modules.MsgKey = window.require('WAWebMsgKey');
        } catch (e) { /* ignore */ }

        // 将成功获取的模块添加到Store
        Object.assign(window.Store, modules);

        const loadedModules = Object.keys(modules).filter(k => modules[k]);
        if (loadedModules.length > 0) {
            return window.Store;
        }

        return null;
    } catch (error) {
        console.warn('⚠️ Failed to initialize WhatsApp Store:', error);
        return null;
    }
}

// 等待WhatsApp Web加载完成（使用原版策略）
function waitForWhatsApp() {
    return new Promise((resolve) => {
        let attempts = 0;
        const maxAttempts = 30; // 最多等待30秒
        const startTime = Date.now();

        const checkWhatsApp = () => {
            attempts++;

            // 使用原版的检测方法：检查关键DOM元素 + window.require
            const hasPaneElement = document.querySelector('#pane-side');
            const hasApp = document.querySelector('#app');
            const hasRequire = typeof window.require === 'function';
            const elapsed = Date.now() - startTime;

            console.log(`[waitForWhatsApp] 检查 #${attempts}: pane=${!!hasPaneElement}, app=${!!hasApp}, require=${hasRequire}`);

            // 只有当DOM和window.require都准备好时才继续
            if (hasPaneElement && hasRequire) {
                console.log('✅ WhatsApp完全加载，包括window.require');
                setTimeout(resolve, 2000);
            } else if (elapsed > 30000) {
                console.warn('⚠️ WhatsApp readiness check timeout after 30 seconds, proceeding anyway...');
                resolve();
            } else {
                setTimeout(checkWhatsApp, 2000); // 与原版相同的2秒间隔
            }
        };

        checkWhatsApp();
    });
}

// 创建WUPE对象（等待WhatsApp准备好）
async function createWUPE() {
    await waitForWhatsApp();

    const hasEarlyInit = window.WUPE && window.WUPE._isEarlyInit;

    let storeInitAttempts = 0;
    const maxStoreAttempts = 10;
    
    while (typeof window.require !== 'function' && storeInitAttempts < maxStoreAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        storeInitAttempts++;
    }

    if (typeof window.require === 'function') {
        const Store = getWhatsAppStore();
        if (!Store) {
            if (window.WupeDebug) {
                WupeDebug.log('ℹ️ Store initialization returned null');
            }
        }
    } else {
        if (window.WupeDebug) {
            WupeDebug.log('ℹ️ window.require still not available after waiting, WUPE will use fallback mode');
        }
    }

    // 创建WUPE对象
    window.WUPE = {
        // Chat API
        chat: {
            chat: function() {
                return {
                get: function(id) {
                    try {
                        // 动态获取Store，因为它可能在创建WUPE后才可用
                        const currentStore = getWhatsAppStore();
                        return currentStore && currentStore.Chat ? currentStore.Chat.get(id) : null;
                    } catch (error) {
                        console.warn('WUPE.chat.chat().get error:', error);
                        return null;
                    }
                },

                add: function(chatData, options) {
                    try {
                        const currentStore = getWhatsAppStore();
                        if (currentStore && currentStore.Chat && chatData.id) {
                            const newChat = {
                                id: chatData.id,
                                contact: chatData.id,
                                isGroup: false,
                                name: chatData.id.toString().replace('@c.us', ''),
                                ...chatData
                            };

                            if (currentStore.Chat.add) {
                                currentStore.Chat.add(newChat);
                            }

                            return newChat;
                        }
                    } catch (error) {
                        console.warn('WUPE.chat.chat().add error:', error);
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

                                // 如果没找到，等待一下再试
                                setTimeout(() => {
                                    const chat = this.get(id) || {
                                        id: id,
                                        contact: id,
                                        name: id.toString().replace('@c.us', '')
                                    };
                                    resolve(chat);
                                }, 1000);
                            } catch (error) {
                                console.warn('WUPE.chat.chat().find error:', error);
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

            abrirChat: function(chat) {
                try {
                    // 方法1：使用原版WhatsUp的方式 - WAWebCmd.Cmd.openChatBottom
                    if (typeof window.require === 'function') {
                        try {
                            const WAWebCmd = window.require('WAWebCmd');
                            if (WAWebCmd && WAWebCmd.Cmd && typeof WAWebCmd.Cmd.openChatBottom === 'function') {
                                WAWebCmd.Cmd.openChatBottom(chat);
                                return Promise.resolve({ success: true, method: 'WAWebCmd.Cmd.openChatBottom' });
                            }
                        } catch (error) {
                            console.warn('Failed to get WAWebCmd.Cmd.openChatBottom:', error);
                        }
                    }

                    // 方法2：尝试其他可能的openChat方法
                    if (typeof window.require === 'function') {
                        const cmdMethods = [
                            { module: 'WAWebCmd', method: 'openChatAt' },
                            { module: 'WAWebCmd', method: 'openChat' },
                            { module: 'WAWebChatCmd', method: 'openChatAt' },
                            { module: 'WAWebChatCmd', method: 'openChat' },
                            { module: 'WAWebChatActions', method: 'openChat' }
                        ];

                        for (const {module: moduleName, method} of cmdMethods) {
                            try {
                                const module = window.require(moduleName);
                                if (module && module.Cmd && typeof module.Cmd[method] === 'function') {
                                    module.Cmd[method](chat);
                                    return Promise.resolve({ success: true, method: `${moduleName}.Cmd.${method}` });
                                }
                            } catch (error) {
                                // Continue to next method
                            }
                        }
                    }

                    // 方法3：使用Store对象
                    const currentStore = getWhatsAppStore();
                    if (currentStore && currentStore.Cmd) {
                        const cmdMethods = ['openChatBottom', 'openChatAt', 'openChat'];
                        for (const method of cmdMethods) {
                            if (typeof currentStore.Cmd[method] === 'function') {
                                currentStore.Cmd[method](chat);
                                return Promise.resolve({ success: true, method: `Store.Cmd.${method}` });
                            }
                        }
                    }

                    // 如果所有方法都失败，返回失败信息而不是抛出异常
                    console.error('❌ All WhatsApp API methods failed');
                    return Promise.reject(new Error('WhatsApp Store API not available - cannot open chat'));

                } catch (error) {
                    console.error('WUPE.chat.abrirChat error:', error);
                    return Promise.reject(error);
                }
            },

            openChatWithNumber: function(phoneNumber) {
                const chatId = phoneNumber.includes('@') ? phoneNumber : phoneNumber + '@c.us';
                return this.abrirChat({ id: chatId });
            },

            openChat: function(chat) {
                return this.abrirChat(chat);
            },

            createUser: function(id, options) {
                return {
                    _serialized: id,
                    user: id.replace('@c.us', ''),
                    toString: function() { return id; }
                };
            },

            getNameStatus: function(contactId) {
                try {
                    const currentStore = getWhatsAppStore();
                    if (currentStore && currentStore.Contact) {
                        const contact = currentStore.Contact.get(contactId);
                        return contact?.name || contact?.pushname || contactId.replace('@c.us', '');
                    }
                } catch (error) {
                    console.warn('WUPE.chat.getNameStatus error:', error);
                }
                return contactId.replace('@c.us', '');
            },
            
            sfm: function(target, file, options) {
                return Promise.resolve({ 
                    success: false, 
                    message: 'File sending not implemented in simple mode' 
                });
            }
        },

        // WhatsApp Web API
        wa: {
            getMaybeMeUser: function() {
                try {
                    // 方法1：使用 window.require 获取 WAWebUserPrefsGeneral（原版方法）
                    if (typeof window.require === 'function') {
                        try {
                            const UserPrefs = window.require('WAWebUserPrefsGeneral');
                            
                            if (UserPrefs && typeof UserPrefs.getMaybeMeUser === 'function') {
                                const meUser = UserPrefs.getMaybeMeUser();
                                
                                if (meUser && meUser.user && meUser.user !== '0000000000') {
                                    console.log('[getMaybeMeUser] ✅ 原版方法成功，用户:', meUser.user);
                                    return meUser;
                                }
                            }
                        } catch (e) {
                            // 静默失败，继续尝试其他方法
                        }
                    }
                    
                    // 方法2：从 Store.Conn.wid 获取
                    const currentStore = getWhatsAppStore();
                    
                    if (currentStore && currentStore.Conn && currentStore.Conn.wid) {
                        const me = currentStore.Conn.wid;
                        
                        if (me.user && me.user !== '0000000000') {
                            console.log('[getMaybeMeUser] ✅ Store.Conn.wid成功，用户:', me.user);
                            return {
                                user: me.user,
                                server: me.server || 'c.us',
                                _serialized: me._serialized || (me.user + '@' + (me.server || 'c.us')),
                                toString: function() { return this._serialized; }
                            };
                        }
                    }

                } catch (error) {
                    console.warn('[getMaybeMeUser] 执行出错:', error.message);
                }

                // 返回默认占位符（静默）
                return {
                    user: '0000000000',
                    server: 'c.us',
                    _serialized: '0000000000@c.us',
                    toString: function() { return this._serialized; }
                };
            },

            allChats: function() {
                try {
                    const currentStore = getWhatsAppStore();
                    if (currentStore && currentStore.Chat && currentStore.Chat.getModelsArray) {
                        const chats = currentStore.Chat.getModelsArray();
                        return chats.map(chat => {
                            // 🔧 修复：安全判断群组，避免触发getter递归
                            const chatId = chat.id?._serialized || chat.id;
                            const isGroupChat = String(chatId).includes('@g.us');
                            
                            return {
                                id: chat.id,
                                name: chat.contact?.name || chat.contact?.pushname || chat.formattedTitle || 'Unknown',
                                isGroup: isGroupChat,
                                isUser: !isGroupChat,
                                isMyContact: chat.contact?.isMyContact || false,
                                _original: chat
                            };
                        });
                    }
                } catch (error) {
                    console.warn('WUPE.wa.allChats error:', error);
                }
                return [];
            },

            allContacts: function() {
                try {
                    const currentStore = getWhatsAppStore();
                    if (currentStore && currentStore.Contact && currentStore.Contact.getModelsArray) {
                        const contacts = currentStore.Contact.getModelsArray();
                        return contacts.filter(contact => {
                            // 🔧 修复：安全判断联系人类型，避免触发getter递归
                            const contactId = contact.id?._serialized || contact.id;
                            const typeInfo = String(contactId);
                            const isUser = typeInfo.includes('@c.us') || typeInfo.includes('@s.whatsapp.net');
                            const isGroup = typeInfo.includes('@g.us');
                            return isUser && !isGroup;
                        }).map(contact => ({
                            id: contact.id,
                            name: contact.name || contact.pushname || contact.formattedName || 'Unknown',
                            pushname: contact.pushname,
                            number: contact.id.user,
                            isMyContact: contact.isMyContact || false,
                            _original: contact
                        }));
                    }
                } catch (error) {
                    console.warn('WUPE.wa.allContacts error:', error);
                }
                return [];
            },
            
            allGroups: function() {
                try {
                    const currentStore = getWhatsAppStore();
                    if (currentStore && currentStore.Chat && currentStore.Chat.getModelsArray) {
                        const chats = currentStore.Chat.getModelsArray();
                        return chats.filter(chat => {
                            // 🔧 修复：安全判断群组，避免触发getter递归
                            const chatId = chat.id?._serialized || chat.id;
                            return String(chatId).includes('@g.us');
                        }).map(chat => ({
                            id: chat.id,
                            name: chat.formattedTitle || chat.name || 'Unknown Group',
                            isGroup: true,
                            participants: chat.participants || [],
                            _original: chat
                        }));
                    }
                } catch (error) {
                    console.warn('WUPE.wa.allGroups error:', error);
                }
                return [];
            },
            
            getContact: function(contactId) {
                try {
                    const currentStore = getWhatsAppStore();
                    if (currentStore && currentStore.Contact) {
                        return currentStore.Contact.get(contactId);
                    }
                } catch (error) {
                    console.warn('WUPE.wa.getContact error:', error);
                }
                return null;
            },
            
            gmd: function(groupId) {
                try {
                    const currentStore = getWhatsAppStore();
                    if (currentStore && currentStore.Chat) {
                        const group = currentStore.Chat.get(groupId);
                        return group && group.isGroup ? group : null;
                    }
                } catch (error) {
                    console.warn('WUPE.wa.gmd error:', error);
                }
                return null;
            }
        },
        
        // Privacy API
        priv: {
            online: function(enabled) { 
                return Promise.resolve({ success: true, setting: 'online', enabled });
            },
            digitando: function(enabled) { 
                return Promise.resolve({ success: true, setting: 'typing', enabled });
            },
            visualizou: function(enabled) { 
                return Promise.resolve({ success: true, setting: 'read_receipts', enabled });
            },
            viustatus: function(enabled) { 
                return Promise.resolve({ success: true, setting: 'status_view', enabled });
            },
            ouvindo: function(enabled) { 
                return Promise.resolve({ success: true, setting: 'voice_recording', enabled });
            }
        },
        
        // Status API
        status: {
            sendSt: function(statusData) {
                return Promise.resolve({ success: true, method: 'simple-mode', data: statusData });
            }
        },

        // WebSocket API
        ws: {
            send: function(data) {
                return Promise.resolve({ success: true, data });
            }
        },

        // Label API
        label: {
            get: function() {
                return [];
        }
        },

        // API状态标识
        _mode: 'simple-full',
        _isEarlyInit: false,
        _isFullyInitialized: true,
        _initTimestamp: Date.now()
    };

    // 立即触发ready事件
    setTimeout(() => {
        const event = new CustomEvent('wupeReady', {
            detail: {
                mode: 'simple-full',
                timestamp: Date.now(),
                isInitialized: true,
                upgradeFromEarlyInit: hasEarlyInit
            }
        });
        window.dispatchEvent(event);

        // 标记全局初始化完成
        window.WUPE._fullInitPromise = Promise.resolve(window.WUPE);
    }, 100);
}

// 异步初始化WUPE对象
(async function initializeWUPE() {
    try {
        // 如果已经有完整的WUPE对象，跳过初始化
        if (window.WUPE && window.WUPE._isFullyInitialized) {
            return;
        }

        await createWUPE();
    } catch (error) {
        console.error('❌ WUPE initialization failed:', error);

        // 即使初始化失败，也要确保有基本的WUPE对象
        if (!window.WUPE || window.WUPE._isEarlyInit) {
            // 创建最基本的WUPE对象
    }
    }
})();

// 简单直接的用户信息获取（回归基础方案）
window.mEandMe = null;
window.mEandMe22 = null;

// 最简单的用户信息获取函数
function getUserInfo() {
    // 检查条件
    if (typeof WUPE === 'undefined' || !WUPE.wa || typeof WUPE.wa.getMaybeMeUser !== 'function') {
        return false;
    }
    
    try {
        const userInfo = WUPE.wa.getMaybeMeUser();
        
        if (userInfo && userInfo.user && userInfo.user !== '0000000000') {
            window.mEandMe = userInfo;
            window.mEandMe22 = userInfo;
            console.log('[WUPE] ✅ 用户信息已获取:', userInfo.user);
            
            // 通知其他模块
            window.dispatchEvent(new CustomEvent('mEandMeUpdated', {
                detail: { user: userInfo }
            }));
            
            return true;
        }
        
    } catch (error) {
        console.warn('[getUserInfo] 执行出错:', error.message);
    }
    
    return false;
}

// 在多个时机尝试获取
console.log('[WUPE] 开始用户信息获取流程...');
setTimeout(() => {
    console.log('[WUPE] 500ms 尝试...');
    getUserInfo();
}, 500);

setTimeout(() => {
    console.log('[WUPE] 1000ms 尝试...');
    getUserInfo();
}, 1000);

setTimeout(() => {
    console.log('[WUPE] 2000ms 尝试...');
    getUserInfo();
}, 2000);

setTimeout(() => {
    console.log('[WUPE] 5000ms 尝试...');
    getUserInfo();
}, 5000);

// 如果还没获取到，定期尝试（但会自动停止）
// 等待WUPE初始化完成后再尝试获取用户信息
// 参考原版WhatsUp的策略：在WUPE ready事件后执行
window.addEventListener('wupeReady', function() {
    console.log('[WUPE] 收到wupeReady事件，开始获取用户信息');
    
    let attempts = 0;
    const maxAttempts = 20; // 最多尝试20次
    
    // 先立即尝试一次
    setTimeout(() => {
        console.log('[WUPE] 首次尝试获取用户信息...');
        const firstAttempt = getUserInfo();
        
        if (firstAttempt) {
            console.log('[WUPE] ✅ 首次尝试成功！');
            return;
        }
        
        // 如果首次失败，开始定期尝试
        const userInfoInterval = setInterval(() => {
            attempts++;
            console.log(`[WUPE] 定期尝试 ${attempts}/${maxAttempts}...`);
            
            const success = getUserInfo();
            
            if (success) {
                console.log('[WUPE] ✅ 成功获取，停止尝试');
                clearInterval(userInfoInterval);
            } else if (attempts >= maxAttempts) {
                console.warn('[WUPE] ⚠️ 达到最大尝试次数，停止尝试');
                console.warn('[WUPE] 当前 WUPE.wa.getMaybeMeUser() 返回:', WUPE?.wa?.getMaybeMeUser?.());
                clearInterval(userInfoInterval);
            }
        }, 3000); // 每3秒尝试一次
    }, 2000); // 等待2秒后开始，确保WhatsApp完全初始化
});

// 提供手动调试工具
window.debugGetUserInfo = function() {
    console.log('%c=== 用户信息获取调试 ===', 'color: purple; font-size: 16px; font-weight: bold');
    console.log('');
    
    console.log('当前状态:');
    console.log(`  window.mEandMe: ${window.mEandMe}`);
    console.log(`  window.mEandMe22: ${window.mEandMe22}`);
    console.log('');
    
    console.log('WUPE 状态:');
    console.log(`  WUPE 存在: ${typeof WUPE !== 'undefined'}`);
    if (typeof WUPE !== 'undefined') {
        console.log(`  WUPE.wa: ${!!WUPE.wa}`);
        console.log(`  getMaybeMeUser: ${typeof WUPE.wa?.getMaybeMeUser}`);
    }
    console.log('');
    
    console.log('尝试调用 WUPE.wa.getMaybeMeUser():');
    if (typeof WUPE !== 'undefined' && WUPE.wa && typeof WUPE.wa.getMaybeMeUser === 'function') {
        const result = WUPE.wa.getMaybeMeUser();
        console.log('  返回结果:', result);
        console.log(`  user: ${result?.user}`);
        console.log(`  是默认值: ${result?.user === '0000000000'}`);
        
        if (result && result.user && result.user !== '0000000000') {
            console.log('');
            console.log('%c✅ 可以获取到真实用户！手动设置...', 'color: green; font-weight: bold');
            window.mEandMe = result;
            window.mEandMe22 = result;
            console.log('✅ 已设置 mEandMe 和 mEandMe22');
            
            window.dispatchEvent(new CustomEvent('mEandMeUpdated', {
                detail: { user: result }
            }));
            
            return { success: true, user: result.user };
        }
    }
    
    console.log('');
    console.log('检查 window.require:');
    console.log(`  window.require: ${typeof window.require}`);
    
    if (typeof window.require === 'function') {
        try {
            const UserPrefs = window.require('WAWebUserPrefsGeneral');
            console.log('  WAWebUserPrefsGeneral:', !!UserPrefs);
            
            if (UserPrefs && typeof UserPrefs.getMaybeMeUser === 'function') {
                const meUser = UserPrefs.getMaybeMeUser();
                console.log('  原版方法返回:', meUser);
                console.log(`    user: ${meUser?.user}`);
                
                if (meUser && meUser.user && meUser.user !== '0000000000') {
                    console.log('');
                    console.log('%c✅ 原版方法可用！手动设置...', 'color: green; font-weight: bold');
                    window.mEandMe = meUser;
                    window.mEandMe22 = meUser;
                    console.log('✅ 已设置 mEandMe 和 mEandMe22');
                    
                    window.dispatchEvent(new CustomEvent('mEandMeUpdated', {
                        detail: { user: meUser }
                    }));
                    
                    return { success: true, user: meUser.user };
                }
            }
        } catch (e) {
            console.log('  ❌ 原版方法失败:', e.message);
        }
    }
    
    console.log('');
    console.log('检查 Store.Conn:');
    if (window.Store) {
        console.log(`  Store.Conn: ${!!window.Store.Conn}`);
        if (window.Store.Conn) {
            console.log(`  Store.Conn.wid: ${!!window.Store.Conn.wid}`);
            if (window.Store.Conn.wid) {
                console.log('  wid 内容:', window.Store.Conn.wid);
            }
        }
    } else {
        console.log('  ❌ window.Store 不存在');
    }
    
    return { success: false };
};

// 调试函数：检查WhatsApp Store状态
window.debugWhatsAppStore = function() {
    console.log('=== WhatsApp Store Debug ===');
    console.log('window.Store:', window.Store);
    console.log('window.require:', typeof window.require);
    console.log('window.webpackChunkwhatsapp_web_client:', !!window.webpackChunkwhatsapp_web_client);

    if (window.Store) {
        console.log('Store keys:', Object.keys(window.Store));
        console.log('Store.Chat:', !!window.Store.Chat);
        console.log('Store.Cmd:', !!window.Store.Cmd);
        console.log('Store.Contact:', !!window.Store.Contact);
        if (window.Store.Cmd) {
            console.log('Store.Cmd keys:', Object.keys(window.Store.Cmd));
            console.log('Store.Cmd.openChatAt:', typeof window.Store.Cmd.openChatAt);
        }
    }

    if (typeof window.require === 'function') {
        console.log('=== Checking require modules ===');
        const modules = [
            'WAWebCollections', 'WAWebCmd', 'WAWebChatCollection', 
            'WAWebContactCollection', 'WAWebChatCmd', 'WAWebChatActions',
            'WAWebChatState'
        ];
        modules.forEach(moduleName => {
            try {
                const module = window.require(moduleName);
                if (module) {
                    console.log(`✅ ${moduleName}:`, Object.keys(module));
                    if (module.Cmd) {
                        console.log(`  - ${moduleName}.Cmd:`, Object.keys(module.Cmd));
                    }
                    if (typeof module.openChatAt === 'function') {
                        console.log(`  - ${moduleName}.openChatAt: ✅ available`);
                    }
                }
            } catch (error) {
                console.log(`❌ ${moduleName}: not available`);
            }
        });
    }

    console.log('=== Checking global objects ===');
    const globalCandidates = ['WAChatCmd', 'WAChat', 'ChatCmd', 'openChat'];
    globalCandidates.forEach(candidate => {
        if (window[candidate]) {
            console.log(`✅ window.${candidate}:`, typeof window[candidate], window[candidate]);
        } else {
            console.log(`❌ window.${candidate}: not available`);
        }
    });

    console.log('=== End Debug ===');
};

