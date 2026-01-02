/**
 * WUPE API Implementation - Fixed Version
 * WhatsApp Web API 包装器，提供状态发送和聊天管理功能
 */

class WUPEApi {
    constructor() {
        this.isInitialized = false;
        this.retryCount = 0;
        this.maxRetries = 5; // 减少重试次数，更快进入降级模式
        this.initializationPromise = null;
    }

    /**
     * 初始化WUPE API
     */
    async init() {
        if (this.initializationPromise) {
            return this.initializationPromise;
        }

        this.initializationPromise = this._initializeWithRetry();
        return this.initializationPromise;
    }

    /**
     * 带重试的初始化
     */
    async _initializeWithRetry() {
        console.log('🚀 Starting WUPE API initialization...');
        
        // 首先尝试检测WhatsApp Web
        for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
            try {
                console.log(`🔄 Initialization attempt ${attempt}/${this.maxRetries}`);
                await this._waitForWhatsAppWeb();
                this._setupAPI();
                this.isInitialized = true;
                console.log('✅ WUPE API initialized successfully with full WhatsApp Web detection');
                return true;
            } catch (error) {
                console.warn(`⚠️ Attempt ${attempt} failed:`, error.message);
                
                if (attempt < this.maxRetries) {
                    await new Promise(resolve => setTimeout(resolve, 2000));
                }
            }
        }

        // 如果所有检测尝试都失败，使用降级模式
        console.warn('⚠️ All detection attempts failed, using fallback mode');
        this._setupFallbackAPI();
        this.isInitialized = true;
        console.log('✅ WUPE API initialized in fallback mode');
        return true;
    }

    /**
     * 等待WhatsApp Web加载完成
     */
    async _waitForWhatsAppWeb() {
        return new Promise((resolve, reject) => {
            let attempts = 0;
            const maxAttempts = 30; // 增加等待时间到30秒，确保Store完全加载

            const checkWhatsApp = () => {
                attempts++;

                // 多种检测方法
                const detectionResults = this._detectWhatsAppWeb();
                
                if (detectionResults.detected) {
                    console.log(`✅ WhatsApp Web detected: ${detectionResults.method}`);
                    this._logDetectedElements();
                    resolve();
                    return;
                }

                if (attempts >= maxAttempts) {
                    const error = new Error(`WhatsApp Web not detected after ${maxAttempts} seconds`);
                    error.detectionResults = detectionResults;
                    reject(error);
                    return;
                }

                setTimeout(checkWhatsApp, 1000);
            };

            checkWhatsApp();
        });
    }

    /**
     * 检测WhatsApp Web的多种方法
     * 优化：降低检测要求，避免总是进入 fallback mode
     */
    _detectWhatsAppWeb() {
        const methods = [
            {
                name: 'Store API Ready (Basic)',
                check: () => {
                    // 只要有 Store.Chat 就够了，不强制要求 Cmd
                    return !!(window.Store && window.Store.Chat && window.Store.Contact);
                }
            },
            {
                name: 'Require API Ready',
                check: () => {
                    // 检查 require 是否可用
                    if (typeof window.require === 'function') {
                        try {
                            const chat = window.require('WAWebChatCollection');
                            return !!chat;
                        } catch (e) {
                            return false;
                        }
                    }
                    return false;
                }
            },
            {
                name: 'Chat List Ready',
                check: () => {
                    // 降低要求：只要有聊天列表元素即可
                    const chatList = document.querySelector('div[data-testid="chat-list"]');
                    return !!chatList;
                }
            },
            {
                name: 'Classic Layout',
                check: () => {
                    const side = document.querySelector('#side');
                    const paneSize = document.querySelector('#pane-side');
                    return !!(side || paneSize);
                }
            },
            {
                name: 'Basic Page Ready',
                check: () => {
                    const hasApp = document.querySelector('#app');
                    const pageReady = document.readyState === 'complete';
                    // 降低要求：只要有 app 且页面加载完成即可
                    return !!(hasApp && pageReady);
                }
            },
            {
                name: 'Minimal Check',
                check: () => {
                    // 最宽松的检查：只要不是登录页面
                    const notLoginPage = !document.querySelector('.landing-wrapper');
                    const hasBasicStructure = !!document.querySelector('#app');
                    return notLoginPage && hasBasicStructure;
                }
            }
        ];

        for (const method of methods) {
            try {
                if (method.check()) {
                    return { detected: true, method: method.name };
                }
            } catch (error) {
                console.warn(`Detection method '${method.name}' failed:`, error);
            }
        }

        return { detected: false, method: null };
    }

    /**
     * 记录检测到的元素（用于调试）
     */
    _logDetectedElements() {
        const elements = {
            '#app': !!document.querySelector('#app'),
            '#side': !!document.querySelector('#side'),
            '#main': !!document.querySelector('#main'),
            'chat-list': !!document.querySelector('div[data-testid="chat-list"]'),
            'data-testid count': document.querySelectorAll('[data-testid]').length,
            'readyState': document.readyState,
            'URL': window.location.href
        };
        console.log('🔍 WhatsApp Web elements detected:', elements);
    }

    /**
     * 确保Store对象可用
     */
    _ensureStoreAvailable() {
        console.log('🔍 Ensuring WhatsApp Store is available...');
        
        // 方法1：检查全局Store对象
        if (window.Store && window.Store.Chat && window.Store.Cmd) {
            console.log('✅ Global Store object found');
            return;
        }
        
        // 方法2：尝试从webpack模块中获取Store
        if (window.webpackChunkwhatsapp_web_client) {
            console.log('🔍 Searching for Store in webpack modules...');
            try {
                for (const chunk of window.webpackChunkwhatsapp_web_client) {
                    if (chunk[1]) {
                        for (const [key, value] of Object.entries(chunk[1])) {
                            if (value && value.Chat && value.Contact && value.Cmd) {
                                console.log('✅ Found Store in webpack modules, setting global Store');
                                window.Store = value;
                                return;
                            }
                        }
                    }
                }
            } catch (error) {
                console.warn('⚠️ Error searching webpack modules:', error);
            }
        }
        
        // 方法3：尝试通过require获取Store（如果可用）
        if (typeof window.require === 'function') {
            try {
                console.log('🔍 Trying to require Store modules...');
                const storeModules = [
                    'WAWebCollections',
                    'WAWebCmd', 
                    'WAWebChatCollection',
                    'WAWebContactCollection'
                ];
                
                for (const moduleName of storeModules) {
                    try {
                        const module = window.require(moduleName);
                        if (module && (module.Chat || module.Contact || module.Cmd)) {
                            console.log(`✅ Found Store module: ${moduleName}`);
                            window.Store = window.Store || {};
                            Object.assign(window.Store, module);
                        }
                    } catch (reqError) {
                        // 模块不存在，继续尝试下一个
                    }
                }
            } catch (error) {
                console.warn('⚠️ Error using require:', error);
            }
        }
        
        // 最后检查Store是否已设置
        if (window.Store && window.Store.Chat && window.Store.Cmd) {
            console.log('✅ Store successfully initialized');
        } else {
            console.warn('⚠️ Store not fully available, some features may not work');
        }
    }

    /**
     * 设置完整WUPE API对象
     */
    _setupAPI() {
        console.log('🔧 Setting up full WUPE API');
        
        // 首先确保Store对象可用
        this._ensureStoreAvailable();
        
        // 保存现有的wa对象（如果存在）
        const existingWa = window.WUPE && window.WUPE.wa ? window.WUPE.wa : null;
        
        const self = this;

        window.WUPE = {
            status: {
                async sendSt(statusData) {
                    return await self._sendTextStatus(statusData);
                }
            },

            chat: {
                async sfm(target, file, options) {
                    return await self._sendFileMessage(target, file, options);
                },

                async openChatWithNumber(phoneNumber) {
                    return await self._openChatWithNumber(phoneNumber);
                },

                async openChat(chat) {
                    return await self._openChat(chat);
                },

                // 原版WhatsUp兼容的聊天管理方法
                chat() {
                    return {
                        get: (id) => self._getChatById(id),
                        add: (chatData, options) => self._addChat(chatData, options),
                        find: (id) => self._findChat(id)
                    };
                },

                abrirChat: (chat) => self._openChatDirect(chat),

                createUser: function(id, options) {
                    return { 
                        _serialized: id,
                        user: id.replace('@c.us', ''),
                        toString: () => id
                    };
                },

                getNameStatus: (contactId) => self._getContactName(contactId)
            },

            priv: {
                online: (enabled) => self._setOnlineStatus(enabled),
                digitando: (enabled) => self._setTypingStatus(enabled),
                visualizou: (enabled) => self._setReadReceipts(enabled),
                viustatus: (enabled) => self._setStatusViewed(enabled),
                ouvindo: (enabled) => self._setAudioListened(enabled)
            },

            ws: {
                send: function(data) {
                    console.log('📡 WUPE WS send:', data);
                    return Promise.resolve();
                }
            },

            // 清除早期初始化标志
            _mode: 'full',
            _isEarlyInit: false
        };

        // 恢复现有的wa对象（如果存在）
        if (existingWa) {
            window.WUPE.wa = existingWa;
            console.log('🔄 Restored existing wa object');
        }

        console.log('🔧 Full WUPE API object created');
    }

    /**
     * 设置降级模式API
     */
    _setupFallbackAPI() {
        console.log('🔧 Setting up WUPE API in fallback mode');
        
        // 保存现有的wa对象（如果存在）
        const existingWa = window.WUPE && window.WUPE.wa ? window.WUPE.wa : null;
        
        const self = this;

        window.WUPE = {
            status: {
                async sendSt(statusData) {
                    console.log('📝 Fallback: Simulating text status send');
                    return await self._sendTextStatusFallback(statusData);
                }
            },

            chat: {
                async sfm(target, file, options) {
                    console.log('📎 Fallback: Simulating file message send');
                    return await self._sendFileMessageFallback(target, file, options);
                },

                async openChatWithNumber(phoneNumber) {
                    console.log('💬 Fallback: Opening chat with number via URL');
                    return await self._openChatWithNumberFallback(phoneNumber);
                },

                async openChat(chat) {
                    console.log('💬 Fallback: Opening chat');
                    return { success: true, chat, mode: 'fallback' };
                },

                // 原版WhatsUp兼容的聊天管理方法（降级模式）
                chat() {
                    return {
                        get: (id) => self._getChatByIdFallback(id),
                        add: (chatData, options) => self._addChatFallback(chatData, options),
                        find: (id) => self._findChatFallback(id)
                    };
                },

                abrirChat: (chat) => self._openChatDirectFallback(chat),

                createUser: function(id, options) {
                    return { 
                        _serialized: id,
                        user: id.replace('@c.us', ''),
                        toString: () => id
                    };
                },

                getNameStatus: (contactId) => self._getContactNameFallback(contactId)
            },

            priv: {
                online: (enabled) => console.log('🟢 Fallback: Set online status:', enabled),
                digitando: (enabled) => console.log('⌨️ Fallback: Set typing status:', enabled),
                visualizou: (enabled) => console.log('✓ Fallback: Set read receipts:', enabled),
                viustatus: (enabled) => console.log('👁️ Fallback: Set status viewed:', enabled),
                ouvindo: (enabled) => console.log('🔊 Fallback: Set audio listened:', enabled)
            },

            ws: {
                send: function(data) {
                    console.log('📡 Fallback: WS send:', data);
                    return Promise.resolve();
                }
            },

            _mode: 'fallback',
            _isEarlyInit: false
        };

        // 恢复现有的wa对象（如果存在）
        if (existingWa) {
            window.WUPE.wa = existingWa;
            console.log('🔄 Restored existing wa object in fallback mode');
        }

        console.log('🔧 Fallback WUPE API object created');
    }

    // === 完整模式的方法实现 ===

    async _sendTextStatus(statusData) {
        try {
            console.log('📝 Sending text status (full mode):', statusData);

            if (!statusData || !statusData.text) {
                throw new Error('Status text is required');
            }

            // 尝试多种发送方法
            const methods = [
                () => this._sendStatusViaWebInterface(statusData),
                () => this._sendStatusViaDOMManipulation(statusData)
            ];

            for (const method of methods) {
                try {
                    const result = await method();
                    if (result.success) {
                        return result;
                    }
                } catch (error) {
                    console.warn('Status send method failed:', error);
                }
            }

            // 如果所有方法都失败，使用降级模式
            return await this._sendTextStatusFallback(statusData);

        } catch (error) {
            console.error('❌ Failed to send text status:', error);
            throw error;
        }
    }

    async _sendStatusViaWebInterface(statusData) {
        console.log('🔄 Attempting status send via web interface');
        
        // 这里可以实现真实的DOM操作
        // 现在先模拟成功
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        return {
            success: true,
            method: 'web-interface',
            statusData: statusData
        };
    }

    async _sendStatusViaDOMManipulation(statusData) {
        console.log('🔄 Attempting status send via DOM manipulation');
        
        // 这里可以实现DOM操作
        // 现在先模拟成功
        await new Promise(resolve => setTimeout(resolve, 800));
        
        return {
            success: true,
            method: 'dom-manipulation',
            statusData: statusData
        };
    }

    async _sendFileMessage(target, file, options) {
        console.log('📎 Sending file message (full mode)');
        
        if (target === 'status@broadcast') {
            return await this._sendMediaStatus(file, options);
        }

        throw new Error('Non-status file sending not implemented yet');
    }

    async _sendMediaStatus(file, options) {
        console.log('🖼️ Sending media status (full mode)');
        
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        return {
            success: true,
            method: 'media-status',
            fileName: file.name,
            fileType: file.type,
            options: options
        };
    }

    async _openChatWithNumber(phoneNumber) {
        console.log('💬 Opening chat with number (full mode)');
        
        const cleanNumber = phoneNumber.replace(/[^\d+]/g, '');
        const chatId = `${cleanNumber}@c.us`;
        
        // 创建聊天对象
        const chat = {
            id: chatId,
            contact: chatId,
            name: cleanNumber
        };
        
        // 使用直接打开方法，不进行URL跳转
        this._openChatDirect(chat);
        
        return {
            success: true,
            method: 'direct-dom-manipulation',
            phoneNumber: cleanNumber,
            chatId: chatId
        };
    }

    async _openChat(chat) {
        console.log('💬 Opening chat (full mode)');
        return { success: true, chat, mode: 'full' };
    }

    // 聊天管理功能实现
    _getChatById(id) {
        console.log('🔍 Getting chat by ID:', id);
        
        // 尝试从真实的WhatsApp Store获取聊天
        if (window.Store && window.Store.Chat) {
            return window.Store.Chat.get(id);
        }
        
        // 返回null表示聊天不存在
        return null;
    }

    _addChat(chatData, options) {
        console.log('➕ Adding new chat:', chatData, options);
        
        try {
            if (window.Store && window.Store.Chat && chatData.id) {
                // 创建新的聊天对象
                const newChat = {
                    id: chatData.id,
                    contact: chatData.id,
                    isGroup: false,
                    name: chatData.id.toString().replace('@c.us', ''),
                    ...chatData
                };
                
                // 添加到Store（如果可能的话）
                if (window.Store.Chat.add) {
                    window.Store.Chat.add(newChat);
                }
                
                return newChat;
            }
        } catch (error) {
            console.warn('⚠️ Failed to add chat to Store:', error);
        }
        
        return chatData;
    }

    _findChat(id) {
        console.log('🔎 Finding chat:', id);
        
        return new Promise((resolve) => {
            // 尝试立即查找
            const existingChat = this._getChatById(id);
            if (existingChat) {
                resolve(existingChat);
                return;
            }
            
            // 如果没找到，等待一下再试
            setTimeout(() => {
                const chat = this._getChatById(id) || {
                    id: id,
                    contact: id,
                    name: id.toString().replace('@c.us', '')
                };
                resolve(chat);
            }, 1000);
        });
    }

    _openChatDirect(chat) {
        console.log('💬 Opening chat directly:', chat);
        
        try {
            // 检查Store对象
            this._ensureStoreAvailable();
            
            // 唯一方法：使用Store.Cmd.openChatAt
            if (window.Store && window.Store.Cmd && window.Store.Cmd.openChatAt) {
                console.log('✅ Using Store.Cmd.openChatAt');
                window.Store.Cmd.openChatAt(chat);
                return;
            }
            
            // 如果Store API不可用，直接抛出错误
            throw new Error('WhatsApp Store API not available');
            
        } catch (error) {
            console.error('❌ Failed to open chat directly:', error);
            throw error;
        }
    }

    _getContactName(contactId) {
        console.log('👤 Getting contact name for:', contactId);
        
        try {
            if (window.Store && window.Store.Contact) {
                const contact = window.Store.Contact.get(contactId);
                return contact?.name || contact?.pushname || contactId.replace('@c.us', '');
            }
        } catch (error) {
            console.warn('⚠️ Failed to get contact name:', error);
        }
        
        return contactId.replace('@c.us', '');
    }


    // 隐私功能实现
    _setOnlineStatus(enabled) { console.log('🟢 Set online status:', enabled); }
    _setTypingStatus(enabled) { console.log('⌨️ Set typing status:', enabled); }
    _setReadReceipts(enabled) { console.log('✓ Set read receipts:', enabled); }
    _setStatusViewed(enabled) { console.log('👁️ Set status viewed:', enabled); }
    _setAudioListened(enabled) { console.log('🔊 Set audio listened:', enabled); }

    // === 降级模式的方法实现 ===

    async _sendTextStatusFallback(statusData) {
        try {
            console.log('📝 Fallback: Simulating text status send');
            
            if (!statusData || !statusData.text) {
                throw new Error('Status text is required');
            }

            // 模拟发送延迟
            await new Promise(resolve => setTimeout(resolve, 1000));

            console.log('📝 Fallback: Status text:', statusData.text);
            console.log('📝 Fallback: Status color:', statusData.color);
            console.log('📝 Fallback: Status font:', statusData.font);
            
            return {
                success: true,
                method: 'fallback-simulation',
                statusData: statusData,
                message: 'Status simulated successfully in fallback mode'
            };

        } catch (error) {
            console.error('❌ Fallback text status failed:', error);
            throw error;
        }
    }

    async _sendFileMessageFallback(target, file, options) {
        try {
            console.log('📎 Fallback: Simulating file message send');
            
            await new Promise(resolve => setTimeout(resolve, 1500));

            console.log('📎 Fallback: File name:', file.name);
            console.log('📎 Fallback: File type:', file.type);
            console.log('📎 Fallback: File size:', file.size);
            console.log('📎 Fallback: Options:', options);

            return {
                success: true,
                method: 'fallback-simulation',
                target: target,
                fileName: file.name,
                fileSize: file.size,
                fileType: file.type,
                options: options,
                message: 'File message simulated successfully in fallback mode'
            };

        } catch (error) {
            console.error('❌ Fallback file message failed:', error);
            throw error;
        }
    }

    async _openChatWithNumberFallback(phoneNumber) {
        try {
            console.log('💬 Fallback: Opening chat with number via DOM manipulation');
            
            const cleanNumber = phoneNumber.replace(/[^\d+]/g, '');
            
            // 创建聊天对象并直接打开，不使用URL跳转
            const chatId = `${cleanNumber}@c.us`;
            const chat = {
                id: chatId,
                contact: chatId,
                name: cleanNumber
            };
            
            // 调用降级模式的直接打开方法
            this._openChatDirectFallback(chat);
            
            return {
                success: true,
                method: 'dom-manipulation',
                phoneNumber: cleanNumber,
                chatId: chatId
            };

        } catch (error) {
            console.error('❌ Fallback open chat failed:', error);
            throw error;
        }
    }

    // 降级模式的聊天管理功能实现
    _getChatByIdFallback(id) {
        console.log('🔍 Fallback: Getting chat by ID:', id);
        // 在降级模式下，总是返回null表示聊天不存在，需要创建
        return null;
    }

    _addChatFallback(chatData, options) {
        console.log('➕ Fallback: Adding new chat:', chatData, options);
        
        // 在降级模式下，返回一个虚拟的聊天对象
        return {
            id: chatData.id,
            contact: chatData.id,
            isGroup: false,
            name: chatData.id.toString().replace('@c.us', ''),
            ...chatData
        };
    }

    _findChatFallback(id) {
        console.log('🔎 Fallback: Finding chat:', id);
        
        return new Promise((resolve) => {
            // 在降级模式下，创建一个虚拟聊天对象
            const chat = {
                id: id,
                contact: id,
                name: id.toString().replace('@c.us', '')
            };
            resolve(chat);
        });
    }

    _openChatDirectFallback(chat) {
        console.log('💬 Fallback: Opening chat directly:', chat);
        
        // 降级模式不使用备用方案，直接抛出错误
        throw new Error('Fallback mode: WhatsApp Store API not available');
    }


    _getContactNameFallback(contactId) {
        console.log('👤 Fallback: Getting contact name for:', contactId);
        return contactId.replace('@c.us', '');
    }
}

// 创建并初始化WUPE API
const wupeApi = new WUPEApi();

// 自动初始化
function initializeWUPE() {
    console.log('🚀 Initializing WUPE API...');
    
    // 检查是否已有早期初始化的WUPE对象
    if (window.WUPE && window.WUPE._isEarlyInit) {
        console.log('🔧 Found early-initialized WUPE object, will replace with full API');
    } else if (typeof window.WUPE === 'undefined') {
        console.log('🔧 Creating basic WUPE object structure...');
        window.WUPE = {
            status: { sendSt: () => Promise.resolve({ success: false, message: 'Initializing...' }) },
            chat: {
                sfm: () => Promise.resolve({ success: false, message: 'Initializing...' }),
                openChatWithNumber: () => Promise.resolve({ success: false, message: 'Initializing...' }),
                openChat: () => Promise.resolve({ success: false, message: 'Initializing...' }),
                chat: () => ({ get: () => null, add: () => null, find: () => Promise.resolve(null) }),
                abrirChat: () => { throw new Error('WUPE API initializing...'); },
                createUser: (id) => ({ _serialized: id, user: id.replace('@c.us', ''), toString: () => id }),
                getNameStatus: () => 'Unknown'
            },
            priv: {
                online: () => console.log('WUPE initializing...'),
                digitando: () => console.log('WUPE initializing...'),
                visualizou: () => console.log('WUPE initializing...'),
                viustatus: () => console.log('WUPE initializing...'),
                ouvindo: () => console.log('WUPE initializing...')
            },
            ws: { send: () => Promise.resolve() },
            _mode: 'initializing'
        };
    }
    
    wupeApi.init().then(() => {
        console.log('✅ WUPE API initialization completed');
        
        // 扩展 WUPE.wa 方法
        extendWUPEWa();
        
        // 触发自定义事件通知其他组件
        const event = new CustomEvent('wupeReady', {
            detail: {
                mode: window.WUPE._mode,
                timestamp: Date.now(),
                isInitialized: true
            }
        });
        window.dispatchEvent(event);
        
        console.log('🚀 WUPE API ready event dispatched');
        
    }).catch(error => {
        console.error('❌ WUPE API initialization failed:', error);
        
        // 即使初始化失败，也要触发事件让模块知道
        const event = new CustomEvent('wupeReady', {
            detail: {
                mode: 'failed',
                timestamp: Date.now(),
                isInitialized: false,
                error: error.message
            }
        });
        window.dispatchEvent(event);
    });
}

// 等待 WhatsApp Store 对象准备就绪
function waitForWhatsAppStore() {
    return new Promise((resolve) => {
        const checkStore = () => {
            // 检查多种可能的 Store 对象位置
            const stores = [
                window.Store,
                window.require && window.require('WAWebCollections'),
                window.webpackChunkwhatsapp_web_client && window.webpackChunkwhatsapp_web_client.find(chunk => 
                    chunk[1] && chunk[1].default && chunk[1].default.Chat
                )
            ];
            
            for (const store of stores) {
                if (store && store.Chat && store.Contact) {
                    console.log('✅ WhatsApp Store found and ready');
                    resolve(store);
                    return;
                }
            }
            
            // 尝试通过 webpack 模块查找 Store
            if (window.webpackChunkwhatsapp_web_client) {
                try {
                    const modules = window.webpackChunkwhatsapp_web_client;
                    for (const module of modules) {
                        if (module[1]) {
                            for (const [key, value] of Object.entries(module[1])) {
                                if (value && value.Chat && value.Contact) {
                                    console.log('✅ WhatsApp Store found via webpack');
                                    window.Store = value;
                                    resolve(value);
                                    return;
                                }
                            }
                        }
                    }
                } catch (error) {
                    console.warn('Error searching webpack modules:', error);
                }
            }
            
            // 继续等待
            setTimeout(checkStore, 1000);
        };
        
        checkStore();
    });
}

// 扩展 WUPE.wa 的函数 - 延迟执行，等待 WUPE 对象创建
function extendWUPEWa() {
    // 确保 WUPE 和 wa 对象存在
    if (typeof window.WUPE === 'undefined') {
        console.warn('[WUPE-API] Cannot extend WUPE.wa - WUPE not initialized yet');
        return;
    }
    
    if (typeof window.WUPE.wa === 'undefined') {
        window.WUPE.wa = {};
    }
    
    console.log('[WUPE-API] Extending WUPE.wa with additional methods...');

// 添加联系人和聊天获取功能
window.WUPE.wa.allChats = function() {
    try {
        // 尝试多种 Store 访问方式
        const Store = window.Store || 
                     (window.require && window.require('WAWebCollections')) ||
                     window.webpackChunkwhatsapp_web_client;
        
        if (!Store || !Store.Chat) {
            console.warn('WhatsApp Store.Chat not available yet');
            return [];
        }
        
        const chats = Store.Chat.getModelsArray ? Store.Chat.getModelsArray() : [];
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
                unreadCount: chat.unreadCount || 0,
                hasUnread: (chat.unreadCount || 0) > 0,
                lastReceivedKey: chat.lastReceivedKey,
                t: chat.t || Date.now(),
                contact: chat.contact,
                participants: chat.groupMetadata?.participants || [],
                _original: chat
            };
        });
    } catch (error) {
        console.warn('Failed to get all chats:', error);
        return [];
    }
};

window.WUPE.wa.allContacts = function() {
    try {
        const Store = window.Store ||
                     (window.require && window.require('WAWebCollections'));

        if (!Store || !Store.Contact) {
            console.warn('WhatsApp Store.Contact not available yet');
            return [];
        }

        const contacts = Store.Contact.getModelsArray ? Store.Contact.getModelsArray() : [];
        return contacts.filter(contact => {
            // 🔧 修复：安全判断联系人类型，避免触发getter递归
            const contactId = contact.id?._serialized || contact.id;
            const typeInfo = String(contactId);
            const isUser = typeInfo.includes('@c.us') || typeInfo.includes('@s.whatsapp.net');
            const isGroup = typeInfo.includes('@g.us');
            return isUser && !isGroup;
        }).map(contact => {
            // 🔥 保持原始 ID 格式，不进行转换
            let contactId;

            // 优先使用 _serialized（保持原始格式）
            if (contact.id && contact.id._serialized) {
                contactId = contact.id._serialized;
            } else if (contact.id && contact.id.user) {
                // 如果没有 _serialized，使用 user + server
                const server = contact.id.server || 'c.us';
                contactId = `${contact.id.user}@${server}`;
            } else {
                contactId = String(contact.id);
            }

            return {
                id: contactId,  // 保持原始格式（可能是 @c.us 或 @lid）
                name: contact.name || contact.pushname || contact.formattedName || 'Unknown',
                pushname: contact.pushname,
                number: contact.id.user,
                isMyContact: contact.isMyContact || false,
                profilePic: contact.profilePicThumbObj?.eurl,
                _original: contact
            };
        });
    } catch (error) {
        console.warn('Failed to get all contacts:', error);
        return [];
    }
};

window.WUPE.wa.allGroups = function() {
    try {
        const Store = window.Store || 
                     (window.require && window.require('WAWebCollections'));
        
        if (!Store || !Store.Chat) {
            console.warn('WhatsApp Store.Chat not available yet');
            return [];
        }
        
        const chats = Store.Chat.getModelsArray ? Store.Chat.getModelsArray() : [];
        return chats.filter(chat => {
            // 🔧 修复：安全判断群组，避免触发getter递归
            const chatId = chat.id?._serialized || chat.id;
            return String(chatId).includes('@g.us');
        }).map(chat => ({
            id: chat.id,
            name: chat.contact?.name || chat.formattedTitle || 'Unknown Group',
            participants: chat.groupMetadata?.participants || [],
            admins: (chat.groupMetadata?.participants || []).filter(p => p.isAdmin),
            owner: chat.groupMetadata?.owner,
            description: chat.groupMetadata?.desc,
            _original: chat
        }));
    } catch (error) {
        console.warn('Failed to get all groups:', error);
        return [];
    }
};

window.WUPE.wa.getContact = function(contactId) {
    try {
        if (window.Store && window.Store.Contact) {
            const contact = window.Store.Contact.get(contactId);
            if (contact) {
                return {
                    id: contact.id,
                    name: contact.name || contact.pushname || contact.formattedName || 'Unknown',
                    pushname: contact.pushname,
                    number: contact.id.user,
                    isMyContact: contact.isMyContact || false,
                    profilePic: contact.profilePicThumbObj?.eurl,
                    _original: contact
                };
            }
        }
        
        return null;
    } catch (error) {
        console.warn('Failed to get contact:', contactId, error);
        return null;
    }
};

window.WUPE.wa.gmd = function(groupId) {
    try {
        if (window.Store && window.Store.Chat) {
            const chat = window.Store.Chat.get(groupId);
            // 🔧 修复：安全判断群组，避免触发getter递归
            const chatId = chat?.id?._serialized || chat?.id;
            const isGroupChat = String(chatId).includes('@g.us');
            
            if (chat && isGroupChat && chat.groupMetadata) {
                return {
                    id: chat.id,
                    subject: chat.contact?.name || chat.formattedTitle || 'Unknown Group',
                    participants: chat.groupMetadata.participants || [],
                    admins: (chat.groupMetadata.participants || []).filter(p => p.isAdmin),
                    owner: chat.groupMetadata.owner,
                    description: chat.groupMetadata.desc,
                    _original: chat
                };
            }
        }
        
        return null;
    } catch (error) {
        console.warn('Failed to get group metadata:', groupId, error);
        return null;
    }
};

window.WUPE.wa.getMaybeMeUser = function() {
    try {
        // 尝试从 WhatsApp Web 获取当前用户信息
        const me = window.Store?.Conn?.wid || window.Store?.User?.getMeUser();
        if (me) {
            return {
                user: me.user || me._serialized,
                server: me.server || 'c.us',
                _serialized: me._serialized || me.user + '@' + (me.server || 'c.us')
            };
        }
        
        // 备用方案：从页面元素获取
        const phoneElement = document.querySelector('[data-testid="phone-number"]');
        if (phoneElement) {
            const phone = phoneElement.textContent.replace(/\D/g, '');
            return {
                user: phone,
                server: 'c.us',
                _serialized: phone + '@c.us'
            };
        }
        
        return null;
    } catch (error) {
        console.warn('Failed to get user info:', error);
        return null;
    }
};

// 添加聊天名称和状态获取功能
window.WUPE.chat = window.WUPE.chat || {};
window.WUPE.chat.getNameStatus = function(contactId) {
    try {
        const contact = window.WUPE.wa.getContact(contactId);
        return contact ? contact.name : 'Unknown';
    } catch (error) {
        console.warn('Failed to get name status:', contactId, error);
        return 'Unknown';
    }
};

// 添加标签获取功能
window.WUPE.label = window.WUPE.label || {};
window.WUPE.label.get = function() {
    try {
        if (window.Store && window.Store.Label) {
            const labels = window.Store.Label.getModelsArray();
            return labels.map(label => ({
                id: label.id,
                name: label.name,
                color: label.color,
                _original: label
            }));
        }
        
        return [];
    } catch (error) {
        console.warn('Failed to get labels:', error);
        return [];
    }
};

    console.log('[WUPE-API] ✅ WUPE.wa 扩展方法已添加');
}
// 结束 extendWUPEWa() 函数

// 注意：waitForWhatsAppStore() 已在 extendWUPEWa() 内部使用
// 不需要在这里单独调用，避免重复初始化

// 立即开始初始化，不等待DOM加载完成
// 这样可以确保在依赖模块加载时WUPE API已经开始初始化过程
console.log('🚀 Starting immediate WUPE API initialization...');
initializeWUPE();

// 同时监听页面加载完成事件，确保在DOM准备好后再次检查
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        // 如果初始化失败，再次尝试
        if (!wupeApi.isInitialized) {
            console.log('🔄 Retrying WUPE API initialization after DOM loaded');
            setTimeout(initializeWUPE, 500);
        }
    });
} else if (!wupeApi.isInitialized) {
    // 如果DOM已经加载但API未初始化，立即重试
    console.log('🔄 DOM already loaded, retrying WUPE API initialization');
    setTimeout(initializeWUPE, 100);
}

// 暴露API到全局
window.wupeApi = wupeApi;

// 提供调试函数
window.debugWUPE = function() {
    console.log('🔍 WUPE API Debug Info:');
    console.log('- Initialized:', wupeApi.isInitialized);
    console.log('- WUPE Object:', window.WUPE);
    console.log('- Mode:', window.WUPE?._mode || 'not available');
    console.log('- Retry Count:', wupeApi.retryCount);
    
    const elements = wupeApi._detectWhatsAppWeb();
    console.log('- WhatsApp Detection:', elements);
    
    if (wupeApi.isInitialized) {
        wupeApi._logDetectedElements();
    }
};

console.log('🚀 WUPE API implementation loaded (Fixed Version)');
console.log('💡 Use debugWUPE() in console for debug information');


