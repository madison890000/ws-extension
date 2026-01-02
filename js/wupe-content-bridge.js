/**
 * WUPE Content Script Bridge
 * 在Content Script上下文中创建WUPE代理对象
 * 桥接页面上下文中的真实WUPE对象
 */

(function() {
    'use strict';
    
    
    // 检查是否已经有完整的WUPE对象
    if (window.WUPE && window.WUPE._mode === 'content-bridge' && 
        window.WUPE.wa && typeof window.WUPE.wa.getChats === 'function') {
        return;
    }
    
    
    // 从DOM元素读取用户信息（跨上下文通信）
    function getUserFromDOM() {
        const dataContainer = document.getElementById('wupe-user-data');
        if (dataContainer) {
            const user = dataContainer.getAttribute('data-user');
            const server = dataContainer.getAttribute('data-server');
            const serialized = dataContainer.getAttribute('data-serialized');
            
            if (user && user !== '0000000000') {
                return {
                    user: user,
                    server: server || 'c.us',
                    _serialized: serialized || (user + '@' + (server || 'c.us')),
                    toString: function() { return this._serialized; }
                };
            }
        }
        
        return {
            user: '0000000000',
            server: 'c.us',
            _serialized: '0000000000@c.us'
        };
    }
    
    // 从DOM元素读取联系人列表
    function getContactsFromDOM() {
        try {
            const dataContainer = document.getElementById('wupe-contacts-data');
            
            if (!dataContainer) {
                console.warn('[WUPE-Bridge] ❌ 未找到 #wupe-contacts-data DOM元素');
                return [];
            }
            
            
            const contactsJSON = dataContainer.getAttribute('data-contacts');
            
            if (!contactsJSON) {
                console.warn('[WUPE-Bridge] ❌ data-contacts 属性为空');
                return [];
            }
            
            
            const contacts = JSON.parse(contactsJSON);
            
            if (contacts.length > 0) {
                console.log('[WUPE-Bridge] 📋 前3个联系人示例:', contacts.slice(0, 3));
            }
            
            return contacts;
            
        } catch (error) {
            console.error('[WUPE-Bridge] ❌ 从DOM读取联系人失败:', error);
            console.error('[WUPE-Bridge] 错误堆栈:', error.stack);
        }
        return [];
    }
    
    // 从DOM元素读取群组列表
    function getGroupsFromDOM() {
        try {
            const dataContainer = document.getElementById('wupe-contacts-data');
            
            if (!dataContainer) {
                console.warn('[WUPE-Bridge] ❌ 未找到 #wupe-contacts-data DOM元素');
                return [];
            }
            
            
            const groupsJSON = dataContainer.getAttribute('data-groups');
            
            if (!groupsJSON) {
                console.warn('[WUPE-Bridge] ❌ data-groups 属性为空');
                console.log('[WUPE-Bridge] DOM元素属性:', {
                    hasDataContacts: !!dataContainer.getAttribute('data-contacts'),
                    hasDataGroups: !!dataContainer.getAttribute('data-groups'),
                    hasDataTimestamp: !!dataContainer.getAttribute('data-timestamp'),
                    timestamp: dataContainer.getAttribute('data-timestamp')
                });
                return [];
            }
            
            
            const groups = JSON.parse(groupsJSON);
            
            return groups;
            
        } catch (error) {
            console.error('[WUPE-Bridge] ❌ 从DOM读取群组失败:', error);
            console.error('[WUPE-Bridge] 错误堆栈:', error.stack);
        }
        return [];
    }
    
    // 创建一个代理WUPE对象
    window.WUPE = {
        wa: {
            getMaybeMeUser: function() {
                // 从DOM元素读取（跨上下文访问）
                return getUserFromDOM();
            },
            
            allChats: function() {
                // 返回联系人和群组的组合
                const contacts = getContactsFromDOM();
                const groups = getGroupsFromDOM();
                return [...contacts, ...groups];
            },
            
            allContacts: function() {
                // 从DOM读取联系人数据
                return getContactsFromDOM();
            },
            
            allGroups: function() {
                // 从DOM读取群组数据
                return getGroupsFromDOM();
            },
            
            getContact: function(contactId) {
                // 从联系人列表中查找
                const contacts = getContactsFromDOM();
                const contact = contacts.find(c => c.id === contactId);
                if (contact) {
                    return {
                        id: { _serialized: contact.id },
                        name: contact.name,
                        pushname: contact.pushname,
                        isMyContact: contact.isMyContact
                    };
                }
                return null;
            },
            
            getChat: async function(chatId) {
                // 返回一个基本的chat对象
                return {
                    id: { _serialized: chatId },
                    contact: chatId,
                    name: chatId.replace('@c.us', '').replace('@g.us', '')
                };
            },
            
            getChats: function() {
                // 返回所有聊天（联系人+群组）
                return this.allChats();
            },
            
            gmd: function(groupId) {
                // 从群组列表中查找
                const groups = getGroupsFromDOM();
                const group = groups.find(g => g.id === groupId);
                if (group) {
                    return {
                        id: { _serialized: group.id },
                        subject: group.name,
                        name: group.name
                    };
                }
                return null;
            }
        },
        
        chat: {
            chat: function() {
                return {
                    get: (id) => null,
                    add: (chatData, options) => chatData,
                    find: (id) => Promise.resolve({
                        id: id,
                        contact: id,
                        name: id.toString().replace('@c.us', '')
                    })
                };
            },
            
            abrirChat: function(chat) {
                return Promise.resolve({ success: false, message: 'Not implemented in bridge' });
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
                const contacts = getContactsFromDOM();
                const contact = contacts.find(c => c.id === contactId);
                return contact ? contact.name : contactId.replace('@c.us', '');
            },
            
            // 发送文本消息
            stm: async function(chatId, message, options = {}) {
                
                // 🔧 实现真正的发送逻辑：调用页面上下文的 WUPE.chat.stm
                return new Promise((resolve, reject) => {
                    const requestId = 'stm_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                    
                    // 监听响应
                    const responseHandler = (event) => {
                        if (event.detail && event.detail.requestId === requestId) {
                            window.removeEventListener('wupeStmResponse', responseHandler);
                            clearTimeout(timeoutId);
                            
                            if (event.detail.success) {
                                resolve({
                                    success: true,
                                    method: event.detail.method || 'page-context',
                                    result: event.detail.result
                                });
                            } else {
                                console.error('[WUPE-Bridge] ❌ stm 发送失败:', event.detail.error);
                                resolve({
                                    success: false,
                                    error: event.detail.error
                                });
                            }
                        }
                    };
                    
                    // 设置超时（10秒）
                    const timeoutId = setTimeout(() => {
                        window.removeEventListener('wupeStmResponse', responseHandler);
                        console.error('[WUPE-Bridge] ⏱️ stm 请求超时');
                        resolve({
                            success: false,
                            error: 'Request timeout'
                        });
                    }, 10000);
                    
                    window.addEventListener('wupeStmResponse', responseHandler);
                    
                    // 发送请求到页面上下文
                    const event = new CustomEvent('wupeStmRequest', {
                        detail: {
                            requestId: requestId,
                            chatId: chatId,
                            message: message,
                            options: options
                        },
                        bubbles: true
                    });
                    window.dispatchEvent(event);
                    
                });
            },
            
            // 发送文件消息
            sfm: function(chatId, file, options) {
                console.log('[WUPE-Bridge] sfm: 发送文件消息到', chatId);
                return Promise.resolve({ 
                    success: true,
                    message: 'File message queued'
                });
            },
            
            // 设置聊天状态（正在输入/录音）
            state: function(stateType, contactId) {
                // 0 = typing, 1 = recording, 2 = stop
                return Promise.resolve();
            },
            
            // 获取联系人/群组名称
            getName: function(id) {
                // 先尝试从联系人列表查找
                const contacts = getContactsFromDOM();
                const contact = contacts.find(c => c.id === id);
                if (contact) {
                    return contact.name;
                }
                
                // 再尝试从群组列表查找
                const groups = getGroupsFromDOM();
                const group = groups.find(g => g.id === id);
                if (group) {
                    return group.name;
                }
                
                // 如果都找不到，返回清理后的ID
                return id.replace('@c.us', '').replace('@g.us', '');
            },
            
            // 获取真实姓名
            getRealName: function(id) {
                // 与getName类似，但可以有不同的逻辑
                return this.getName(id);
            }
        },
        
        priv: {
            online: (enabled) => Promise.resolve({ success: true, setting: 'online', enabled }),
            digitando: (enabled) => Promise.resolve({ success: true, setting: 'typing', enabled }),
            visualizou: (enabled) => Promise.resolve({ success: true, setting: 'read_receipts', enabled }),
            viustatus: (enabled) => Promise.resolve({ success: true, setting: 'status_view', enabled }),
            ouvindo: (enabled) => Promise.resolve({ success: true, setting: 'voice_recording', enabled })
        },
        
        status: {
            sendSt: function(statusData) {
                return Promise.resolve({ success: false, message: 'Not implemented in bridge' });
            }
        },
        
        ws: {
            send: function(data) {
                return Promise.resolve({ success: true, data });
            }
        },
        
        label: {
            get: function() {
                return [];
            }
        },
        
        // ============================================
        // WUPE.group - 群组管理 API (跨上下文桥接)
        // ============================================
        group: {
            /**
             * 修改群组标题（通过页面上下文）
             */
            setSubject: async function(groupId, subject) {
                
                return new Promise((resolve) => {
                    const requestId = 'group_setSubject_' + Date.now();
                    
                    const responseHandler = (event) => {
                        if (event.detail && event.detail.requestId === requestId) {
                            window.removeEventListener('wupeGroupResponse', responseHandler);
                            clearTimeout(timeoutId);
                            console.log('[WUPE-Bridge] ✅ setSubject 完成:', event.detail);
                            resolve(event.detail);
                        }
                    };
                    
                    const timeoutId = setTimeout(() => {
                        window.removeEventListener('wupeGroupResponse', responseHandler);
                        console.error('[WUPE-Bridge] ⏱️ setSubject 超时');
                        resolve({ success: false, error: 'Timeout' });
                    }, 10000);
                    
                    window.addEventListener('wupeGroupResponse', responseHandler);
                    
                    window.dispatchEvent(new CustomEvent('wupeGroupRequest', {
                        detail: {
                            requestId: requestId,
                            method: 'setSubject',
                            params: { groupId, subject }
                        }
                    }));
                });
            },
            
            /**
             * 修改群组描述
             */
            setDescription: async function(groupId, description) {
                console.log('[WUPE-Bridge] group.setDescription:', groupId);
                
                return new Promise((resolve) => {
                    const requestId = 'group_setDescription_' + Date.now();
                    
                    const responseHandler = (event) => {
                        if (event.detail && event.detail.requestId === requestId) {
                            window.removeEventListener('wupeGroupResponse', responseHandler);
                            clearTimeout(timeoutId);
                            resolve(event.detail);
                        }
                    };
                    
                    const timeoutId = setTimeout(() => {
                        window.removeEventListener('wupeGroupResponse', responseHandler);
                        resolve({ success: false, error: 'Timeout' });
                    }, 10000);
                    
                    window.addEventListener('wupeGroupResponse', responseHandler);
                    
                    window.dispatchEvent(new CustomEvent('wupeGroupRequest', {
                        detail: {
                            requestId: requestId,
                            method: 'setDescription',
                            params: { groupId, description }
                        }
                    }));
                });
            },
            
            /**
             * 修改群组图片
             */
            setPicture: async function(groupId, base64Image) {
                console.log('[WUPE-Bridge] group.setPicture:', groupId);
                
                return new Promise((resolve) => {
                    const requestId = 'group_setPicture_' + Date.now();
                    
                    const responseHandler = (event) => {
                        if (event.detail && event.detail.requestId === requestId) {
                            window.removeEventListener('wupeGroupResponse', responseHandler);
                            clearTimeout(timeoutId);
                            resolve(event.detail);
                        }
                    };
                    
                    const timeoutId = setTimeout(() => {
                        window.removeEventListener('wupeGroupResponse', responseHandler);
                        resolve({ success: false, error: 'Timeout' });
                    }, 10000);
                    
                    window.addEventListener('wupeGroupResponse', responseHandler);
                    
                    window.dispatchEvent(new CustomEvent('wupeGroupRequest', {
                        detail: {
                            requestId: requestId,
                            method: 'setPicture',
                            params: { groupId, base64Image }
                        }
                    }));
                });
            },
            
            /**
             * 修改群组权限
             */
            setProperty: async function(groupId, property, value) {
                console.log('[WUPE-Bridge] group.setProperty:', groupId, property, value);
                
                return new Promise((resolve) => {
                    const requestId = 'group_setProperty_' + Date.now();
                    
                    const responseHandler = (event) => {
                        if (event.detail && event.detail.requestId === requestId) {
                            window.removeEventListener('wupeGroupResponse', responseHandler);
                            clearTimeout(timeoutId);
                            resolve(event.detail);
                        }
                    };
                    
                    const timeoutId = setTimeout(() => {
                        window.removeEventListener('wupeGroupResponse', responseHandler);
                        resolve({ success: false, error: 'Timeout' });
                    }, 10000);
                    
                    window.addEventListener('wupeGroupResponse', responseHandler);
                    
                    window.dispatchEvent(new CustomEvent('wupeGroupRequest', {
                        detail: {
                            requestId: requestId,
                            method: 'setProperty',
                            params: { groupId, property, value }
                        }
                    }));
                });
            },
            
            /**
             * 添加成员到群组
             */
            addParticipants: async function(groupId, participants) {
                console.log('[WUPE-Bridge] group.addParticipants:', groupId, participants.length);
                
                return new Promise((resolve) => {
                    const requestId = 'group_addParticipants_' + Date.now();
                    
                    const responseHandler = (event) => {
                        if (event.detail && event.detail.requestId === requestId) {
                            window.removeEventListener('wupeGroupResponse', responseHandler);
                            clearTimeout(timeoutId);
                            resolve(event.detail);
                        }
                    };
                    
                    const timeoutId = setTimeout(() => {
                        window.removeEventListener('wupeGroupResponse', responseHandler);
                        resolve({ success: false, error: 'Timeout' });
                    }, 10000);
                    
                    window.addEventListener('wupeGroupResponse', responseHandler);
                    
                    window.dispatchEvent(new CustomEvent('wupeGroupRequest', {
                        detail: {
                            requestId: requestId,
                            method: 'addParticipants',
                            params: { groupId, participants }
                        }
                    }));
                });
            },
            
            /**
             * 提升成员为管理员
             */
            promoteParticipants: async function(groupId, participants) {
                console.log('[WUPE-Bridge] group.promoteParticipants:', groupId, participants.length);
                
                return new Promise((resolve) => {
                    const requestId = 'group_promoteParticipants_' + Date.now();
                    
                    const responseHandler = (event) => {
                        if (event.detail && event.detail.requestId === requestId) {
                            window.removeEventListener('wupeGroupResponse', responseHandler);
                            clearTimeout(timeoutId);
                            resolve(event.detail);
                        }
                    };
                    
                    const timeoutId = setTimeout(() => {
                        window.removeEventListener('wupeGroupResponse', responseHandler);
                        resolve({ success: false, error: 'Timeout' });
                    }, 10000);
                    
                    window.addEventListener('wupeGroupResponse', responseHandler);
                    
                    window.dispatchEvent(new CustomEvent('wupeGroupRequest', {
                        detail: {
                            requestId: requestId,
                            method: 'promoteParticipants',
                            params: { groupId, participants }
                        }
                    }));
                });
            },
            
            /**
             * 创建群组
             */
            create: async function(subject, participants) {
                console.log('[WUPE-Bridge] group.create:', subject, participants?.length);
                
                return new Promise((resolve) => {
                    const requestId = 'group_create_' + Date.now();
                    
                    const responseHandler = (event) => {
                        if (event.detail && event.detail.requestId === requestId) {
                            window.removeEventListener('wupeGroupResponse', responseHandler);
                            clearTimeout(timeoutId);
                            resolve(event.detail);
                        }
                    };
                    
                    const timeoutId = setTimeout(() => {
                        window.removeEventListener('wupeGroupResponse', responseHandler);
                        resolve({ success: false, error: 'Timeout' });
                    }, 10000);
                    
                    window.addEventListener('wupeGroupResponse', responseHandler);
                    
                    window.dispatchEvent(new CustomEvent('wupeGroupRequest', {
                        detail: {
                            requestId: requestId,
                            method: 'create',
                            params: { subject, participants }
                        }
                    }));
                });
            },
            
            /**
             * 获取群组信息（通过邀请码）
             */
            getGroupByInvite: async function(inviteCode) {
                console.log('[WUPE-Bridge] group.getGroupByInvite:', inviteCode);
                
                return new Promise((resolve) => {
                    const requestId = 'group_getGroupByInvite_' + Date.now();
                    
                    const responseHandler = (event) => {
                        if (event.detail && event.detail.requestId === requestId) {
                            window.removeEventListener('wupeGroupResponse', responseHandler);
                            clearTimeout(timeoutId);
                            resolve(event.detail);
                        }
                    };
                    
                    const timeoutId = setTimeout(() => {
                        window.removeEventListener('wupeGroupResponse', responseHandler);
                        resolve({ success: false, error: 'Timeout' });
                    }, 10000);
                    
                    window.addEventListener('wupeGroupResponse', responseHandler);
                    
                    window.dispatchEvent(new CustomEvent('wupeGroupRequest', {
                        detail: {
                            requestId: requestId,
                            method: 'getGroupByInvite',
                            params: { inviteCode }
                        }
                    }));
                });
            },
            
            /**
             * 离开群组（销毁群组）
             */
            leave: async function(groupId) {
                console.log('[WUPE-Bridge] group.leave:', groupId);
                
                return new Promise((resolve) => {
                    const requestId = 'group_leave_' + Date.now();
                    
                    const responseHandler = (event) => {
                        if (event.detail && event.detail.requestId === requestId) {
                            window.removeEventListener('wupeGroupResponse', responseHandler);
                            clearTimeout(timeoutId);
                            console.log('[WUPE-Bridge] ✅ leave 完成:', event.detail);
                            resolve(event.detail);
                        }
                    };
                    
                    const timeoutId = setTimeout(() => {
                        window.removeEventListener('wupeGroupResponse', responseHandler);
                        console.error('[WUPE-Bridge] ⏱️ leave 超时');
                        resolve({ success: false, error: 'Timeout' });
                    }, 10000);
                    
                    window.addEventListener('wupeGroupResponse', responseHandler);
                    
                    window.dispatchEvent(new CustomEvent('wupeGroupRequest', {
                        detail: {
                            requestId: requestId,
                            method: 'leave',
                            params: { groupId }
                        }
                    }));
                });
            }
        },
        
        _mode: 'content-bridge',
        _isEarlyInit: false,
        _isFullyInitialized: true,
        _initTimestamp: Date.now()
    };
    
    
    // 保存WUPE对象引用（防止被覆盖）
    const WUPE_BACKUP = window.WUPE;
    
    // 使用defineProperty和setter监控WUPE对象的修改
    let currentWUPE = window.WUPE;
    
    try {
        Object.defineProperty(window, 'WUPE', {
            get: function() {
                // 如果WUPE被设置为undefined或null，自动恢复
                if (!currentWUPE || !currentWUPE.wa) {
                    currentWUPE = WUPE_BACKUP;
                }
                return currentWUPE;
            },
            set: function(value) {
                // 如果有人试图覆盖WUPE，记录警告但保持原对象
                if (!value || !value.wa || value._mode !== 'content-bridge') {
                    console.warn('[WUPE-Bridge] ⚠️ 阻止WUPE被覆盖！试图设置:', value);
                    console.warn('[WUPE-Bridge] 保持原有的content-bridge实现');
                    // 不允许覆盖
                } else {
                    currentWUPE = value;
                }
            },
            configurable: true  // 允许重新配置（以防需要调试）
        });
        console.log('[WUPE-Bridge] 🔒 WUPE对象已锁定，带自动恢复保护');
    } catch (error) {
        console.error('[WUPE-Bridge] ❌ 无法设置WUPE保护:', error.message);
        // 降级：至少保存一个备份
        window.__WUPE_BACKUP__ = WUPE_BACKUP;
        console.log('[WUPE-Bridge] 💾 WUPE备份已保存到 window.__WUPE_BACKUP__');
    }
    
    // 立即检查是否已有用户信息（从DOM读取）
    const existingUser = getUserFromDOM();
    if (existingUser && existingUser.user !== '0000000000') {
        console.log('[WUPE-Bridge] ✅ 用户信息已存在:', existingUser.user);
        
        // 设置Content Script上下文的全局变量
        window.mEandMe = existingUser;
        window.mEandMe22 = existingUser;
        
        // 立即触发ready事件
        setTimeout(() => {
            const event = new CustomEvent('wupeReady', {
                detail: {
                    mode: 'content-bridge',
                    timestamp: Date.now(),
                    isInitialized: true
                }
            });
            window.dispatchEvent(event);
            console.log('[WUPE-Bridge] ✅ wupeReady事件已触发');
        }, 100);
    }
    
    // 监听页面上下文的用户信息更新
    // 从DOM元素读取用户信息（跨上下文通信）
    window.addEventListener('wupeUserReady', function(event) {
        console.log('[WUPE-Bridge] 📡 收到wupeUserReady事件');
        
        // 从DOM元素读取用户信息
        const userInfo = getUserFromDOM();
        
        if (userInfo && userInfo.user !== '0000000000') {
            console.log('[WUPE-Bridge] ✅ 从DOM获取用户信息:', userInfo.user);
            
            // 设置Content Script上下文的全局变量
            window.mEandMe = userInfo;
            window.mEandMe22 = userInfo;
            
            // 触发wupeReady事件给Content Script模块
            setTimeout(() => {
                const bridgeEvent = new CustomEvent('wupeReady', {
                    detail: {
                        mode: 'content-bridge',
                        timestamp: Date.now(),
                        isInitialized: true,
                        user: userInfo.user
                    }
                });
                window.dispatchEvent(bridgeEvent);
                console.log('[WUPE-Bridge] ✅ 转发wupeReady事件到Content Script');
            }, 50);
        } else {
            console.warn('[WUPE-Bridge] ⚠️ DOM中没有找到有效的用户信息');
        }
    });
    
    // 也监听mEandMeUpdated事件
    window.addEventListener('mEandMeUpdated', function(event) {
        console.log('[WUPE-Bridge] 📡 收到mEandMeUpdated事件');
        
        // 从DOM元素读取
        const userInfo = getUserFromDOM();
        
        if (userInfo && userInfo.user !== '0000000000') {
            console.log('[WUPE-Bridge] ✅ 从DOM获取用户信息:', userInfo.user);
            
            // 设置Content Script上下文的全局变量
            window.mEandMe = userInfo;
            window.mEandMe22 = userInfo;
            
            // 触发wupeReady事件
            setTimeout(() => {
                const bridgeEvent = new CustomEvent('wupeReady', {
                    detail: {
                        mode: 'content-bridge',
                        timestamp: Date.now(),
                        isInitialized: true,
                        user: userInfo.user
                    }
                });
                window.dispatchEvent(bridgeEvent);
            }, 50);
        }
    });
    
    // 定期检查用户信息（以防事件错过）
    let checkCount = 0;
    const maxChecks = 20;
    
    const checkInterval = setInterval(() => {
        checkCount++;
        
        // 从DOM读取用户信息
        const userInfo = getUserFromDOM();
        
        if (userInfo && userInfo.user !== '0000000000') {
            console.log('[WUPE-Bridge] ✅ 检测到用户信息:', userInfo.user);
            
            // 设置Content Script上下文的全局变量
            window.mEandMe = userInfo;
            window.mEandMe22 = userInfo;
            
            // 触发事件
            const event = new CustomEvent('wupeReady', {
                detail: {
                    mode: 'content-bridge',
                    timestamp: Date.now(),
                    isInitialized: true,
                    user: userInfo.user
                }
            });
            window.dispatchEvent(event);
            
            clearInterval(checkInterval);
            console.log('[WUPE-Bridge] ✅ 用户信息确认完成');
        } else if (checkCount >= maxChecks) {
            console.warn('[WUPE-Bridge] ⚠️ 达到最大检查次数，停止检查');
            clearInterval(checkInterval);
            
            // 即使没有用户信息也触发事件，让模块可以继续
            const event = new CustomEvent('wupeReady', {
                detail: {
                    mode: 'content-bridge',
                    timestamp: Date.now(),
                    isInitialized: true,
                    noUser: true
                }
            });
            window.dispatchEvent(event);
        }
    }, 500);
    
    console.log('[WUPE-Bridge] 🌉 桥接初始化完成');
    
    // 提供刷新联系人的Content Script接口
    window.refreshWUPEContacts = function() {
        console.log('[WUPE-Bridge] 触发页面上下文刷新联系人...');
        
        // 触发事件到页面上下文
        const event = new CustomEvent('refreshContactsRequest', {
            bubbles: true
        });
        window.dispatchEvent(event);
        
        // 等待一下让页面上下文处理
        return new Promise((resolve) => {
            // 增加等待时间，确保页面上下文有足够时间处理
            setTimeout(() => {
                const contacts = getContactsFromDOM();
                const groups = getGroupsFromDOM();
                
                console.log(`[WUPE-Bridge] 刷新完成: ${contacts.length} 个联系人, ${groups.length} 个群组`);
                
                // 如果仍然没有数据，尝试直接调用页面上下文的函数
                if (contacts.length === 0 && groups.length === 0) {
                    console.log('[WUPE-Bridge] 尝试直接调用页面上下文函数...');
                    
                    // 尝试直接调用页面上下文的刷新函数
                    try {
                        // 通过postMessage与页面上下文通信
                        window.postMessage({
                            type: 'WUPE_REFRESH_CONTACTS',
                            source: 'content-script'
                        }, '*');
                        
                        // 再等待一下
                        setTimeout(() => {
                            const retryContacts = getContactsFromDOM();
                            const retryGroups = getGroupsFromDOM();
                            
                            console.log(`[WUPE-Bridge] 重试后: ${retryContacts.length} 个联系人, ${retryGroups.length} 个群组`);
                            
                            resolve({
                                success: retryContacts.length > 0 || retryGroups.length > 0,
                                contactsCount: retryContacts.length,
                                groupsCount: retryGroups.length
                            });
                        }, 2000);
                    } catch (error) {
                        console.error('[WUPE-Bridge] 直接调用失败:', error);
                        resolve({
                            success: false,
                            contactsCount: 0,
                            groupsCount: 0,
                            error: error.message
                        });
                    }
                } else {
                    resolve({
                        success: true,
                        contactsCount: contacts.length,
                        groupsCount: groups.length
                    });
                }
            }, 1500);
        });
    };
    
    // ========================================================================
    // wupeSendMessage 桥接函数 - 解决上下文隔离问题
    // ========================================================================
    
    /**
     * wupeSendMessage 桥接函数
     * 将 Content Script 的调用桥接到 Page Context 中的真实 wupeSendMessage
     * 
     * 问题：wupeSendMessage 定义在 Page Context (wupe-send-simple.js)
     *      但 Content Script 无法直接访问
     * 解决：通过事件机制桥接调用
     */
    window.wupeSendMessage = async function(chatId, message) {
        console.log('[WUPE-Bridge] wupeSendMessage: 桥接调用', chatId);
        
        return new Promise((resolve) => {
            const requestId = 'sendmsg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            
            // 监听响应
            const responseHandler = (event) => {
                if (event.detail && event.detail.requestId === requestId) {
                    window.removeEventListener('wupeSendMessageResponse', responseHandler);
                    clearTimeout(timeoutId);
                    
                    console.log('[WUPE-Bridge] wupeSendMessage: 收到响应', event.detail);
                    resolve(event.detail);
                }
            };
            
            // 超时保护（10秒）
            const timeoutId = setTimeout(() => {
                window.removeEventListener('wupeSendMessageResponse', responseHandler);
                console.error('[WUPE-Bridge] wupeSendMessage: 请求超时');
                resolve({
                    success: false,
                    error: 'Request timeout'
                });
            }, 10000);
            
            window.addEventListener('wupeSendMessageResponse', responseHandler);
            
            // 发送请求事件到页面上下文
            const event = new CustomEvent('wupeSendMessageRequest', {
                detail: {
                    requestId: requestId,
                    chatId: chatId,
                    message: message
                },
                bubbles: true
            });
            window.dispatchEvent(event);
            
            console.log('[WUPE-Bridge] 📤 wupeSendMessage 请求已发送, requestId:', requestId);
        });
    };
    
    console.log('[WUPE-Bridge] ✅ wupeSendMessage 桥接函数已创建');
    
})();

