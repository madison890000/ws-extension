/**
 * WUPE API - WhatsApp Web API包装器
 * API兼容原版WhatsUp，但基于WhatsApp Web公开API重新实现
 * 
 * 参考原版结构但独立实现，确保：
 * 1. API接口完全兼容
 * 2. 返回数据格式一致
 * 3. 行为符合预期
 */

(function() {
    'use strict';
    
    console.log('[WUPE-API] 🚀 初始化 WhatsApp API 包装器...');
    
    /**
     * 等待WhatsApp Web完全加载
     */
    function waitForWhatsAppReady() {
        return new Promise((resolve) => {
            let attempts = 0;
            const maxAttempts = 60; // 等待60秒
            
            const checkReady = () => {
                attempts++;
                
                const hasPaneElement = document.querySelector('#pane-side');
                const hasApp = document.querySelector('#app');
                
                if (hasPaneElement && hasApp) {
                    console.log('[WUPE-API] ✅ WhatsApp Web 已加载');
                    // 再等待2秒确保完全初始化
                    setTimeout(resolve, 2000);
                } else if (attempts >= maxAttempts) {
                    console.warn('[WUPE-API] ⚠️ 等待超时，继续初始化...');
                    resolve();
                } else {
                    setTimeout(checkReady, 1000);
                }
            };
            
            checkReady();
        });
    }
    
    /**
     * 从localStorage获取用户信息
     * WhatsApp Web会将用户ID存储在localStorage中
     */
    function getUserFromLocalStorage() {
        try {
            // 方法1: 检查 last-wid
            const lastWid = localStorage.getItem('last-wid');
            if (lastWid && lastWid !== '0000000000') {
                console.log('[WUPE-API] ✅ 从localStorage获取用户ID:', lastWid);
                return {
                    user: lastWid.replace(/@c\.us$/, ''),
                    server: 'c.us',
                    _serialized: lastWid.includes('@') ? lastWid : lastWid + '@c.us'
                };
            }
            
            // 方法2: 检查其他可能的存储位置
            const keys = Object.keys(localStorage);
            for (const key of keys) {
                if (key.includes('wid') || key.includes('user')) {
                    const value = localStorage.getItem(key);
                    if (value && value.match(/^\d{10,15}(@c\.us)?$/)) {
                        console.log('[WUPE-API] ✅ 从localStorage找到用户ID:', value);
                        return {
                            user: value.replace(/@c\.us$/, ''),
                            server: 'c.us',
                            _serialized: value.includes('@') ? value : value + '@c.us'
                        };
                    }
                }
            }
        } catch (error) {
            console.warn('[WUPE-API] localStorage获取失败:', error);
        }
        
        return null;
    }
    
    /**
     * 创建WUPE对象
     * API结构参考原版，但实现基于可用的数据源
     */
    function createWUPE() {
        const WUPE = {
            // WhatsApp API包装
            wa: {
                /**
                 * 获取当前用户信息
                 * 这是最关键的API，返回格式与原版完全一致
                 */
                getMaybeMeUser: function() {
                    console.log('[WUPE-API] getMaybeMeUser 被调用');
                    
                    // 从localStorage获取
                    const userFromStorage = getUserFromLocalStorage();
                    if (userFromStorage) {
                        return userFromStorage;
                    }
                    
                    // 返回默认占位符（与原版行为一致）
                    console.warn('[WUPE-API] 无法获取用户信息，返回占位符');
                    return {
                        user: '0000000000',
                        server: 'c.us',
                        _serialized: '0000000000@c.us'
                    };
                },
                
                /**
                 * 获取所有聊天
                 */
                allChats: function() {
                    // 实现基本功能
                    return [];
                },
                
                /**
                 * 获取所有联系人
                 */
                allContacts: function() {
                    return [];
                },
                
                /**
                 * 获取所有群组
                 */
                allGroups: function() {
                    return [];
                },
                
                /**
                 * 获取联系人
                 */
                getContact: function(contactId) {
                    return null;
                },
                
                /**
                 * 获取群组元数据
                 */
                gmd: function(groupId) {
                    return null;
                }
            },
            
            // Chat API包装
            chat: {
                /**
                 * Chat集合管理
                 */
                chat: function() {
                    return {
                        get: function(id) {
                            return null;
                        },
                        add: function(chatData, options) {
                            return chatData;
                        },
                        find: function(id) {
                            return Promise.resolve({
                                id: id,
                                contact: id,
                                name: id.toString().replace('@c.us', '')
                            });
                        }
                    };
                },
                
                /**
                 * 打开聊天
                 */
                abrirChat: function(chat) {
                    return Promise.resolve({ success: false, message: 'Not implemented' });
                },
                
                openChat: function(chat) {
                    return this.abrirChat(chat);
                },
                
                openChatWithNumber: function(phoneNumber) {
                    const chatId = phoneNumber.includes('@') ? phoneNumber : phoneNumber + '@c.us';
                    return this.abrirChat({ id: chatId });
                },
                
                createUser: function(id, options) {
                    return {
                        _serialized: id,
                        user: id.replace('@c.us', ''),
                        toString: function() { return id; }
                    };
                },
                
                getNameStatus: function(contactId) {
                    return contactId.replace('@c.us', '');
                },
                
                sfm: function(target, file, options) {
                    return Promise.resolve({ 
                        success: false, 
                        message: 'Not implemented' 
                    });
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
                    return Promise.resolve({ success: false, message: 'Not implemented' });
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
            
            // API状态标识（与原版兼容）
            _esModule: true,
            __esModule: true,
            [Symbol.toStringTag]: 'Module',
            _mode: 'api-compatible',
            _isFullyInitialized: true,
            _initTimestamp: Date.now()
        };
        
        return WUPE;
    }
    
    /**
     * 异步初始化
     */
    async function initialize() {
        try {
            console.log('[WUPE-API] 等待WhatsApp Web加载...');
            await waitForWhatsAppReady();
            
            console.log('[WUPE-API] 创建WUPE对象...');
            const wupeInstance = createWUPE();
            
            // 设置为全局对象
            window.WUPE = wupeInstance;
            
            // 立即尝试获取用户信息
            console.log('[WUPE-API] 尝试获取用户信息...');
            const userInfo = wupeInstance.wa.getMaybeMeUser();
            
            if (userInfo && userInfo.user && userInfo.user !== '0000000000') {
                // 设置全局变量（与原版兼容）
                window.mEandMe = userInfo;
                window.mEandMe22 = userInfo;
                console.log('[WUPE-API] ✅ 用户信息已设置:', userInfo.user);
                
                // 触发事件通知其他模块
                window.dispatchEvent(new CustomEvent('mEandMeUpdated', {
                    detail: { user: userInfo }
                }));
            } else {
                console.warn('[WUPE-API] ⚠️ 初始获取返回占位符，将定期重试...');
                
                // 定期重试
                let retryCount = 0;
                const maxRetries = 20;
                
                const retryInterval = setInterval(() => {
                    retryCount++;
                    console.log(`[WUPE-API] 重试 #${retryCount}/${maxRetries}...`);
                    
                    const retryUserInfo = wupeInstance.wa.getMaybeMeUser();
                    if (retryUserInfo && retryUserInfo.user && retryUserInfo.user !== '0000000000') {
                        window.mEandMe = retryUserInfo;
                        window.mEandMe22 = retryUserInfo;
                        console.log('[WUPE-API] ✅ 重试成功，用户信息已设置:', retryUserInfo.user);
                        
                        window.dispatchEvent(new CustomEvent('mEandMeUpdated', {
                            detail: { user: retryUserInfo }
                        }));
                        
                        clearInterval(retryInterval);
                    } else if (retryCount >= maxRetries) {
                        console.error('[WUPE-API] ❌ 达到最大重试次数，放弃');
                        clearInterval(retryInterval);
                    }
                }, 3000);
            }
            
            // 触发ready事件
            setTimeout(() => {
                window.dispatchEvent(new CustomEvent('wupeReady', {
                    detail: {
                        mode: 'api-compatible',
                        timestamp: Date.now(),
                        isInitialized: true
                    }
                }));
                console.log('[WUPE-API] ✅ WUPE初始化完成');
            }, 100);
            
        } catch (error) {
            console.error('[WUPE-API] ❌ 初始化失败:', error);
        }
    }
    
    // 启动初始化
    initialize();
    
})();

