/**
 * WUPE Core - Page Context Script
 * 此脚本运行在页面上下文中，可以直接访问WhatsApp的内部API
 * 
 * 这是修复WUPE用户信息获取问题的关键：
 * - 原版WhatsUp在页面上下文中运行，可以访问window.require
 * - Clone版在Content Script上下文中运行，无法访问内部API
 * - 解决方案：将核心代码注入到页面上下文
 */

(function() {
    'use strict';
    
    
    /**
     * 获取联系人和群组并存储到DOM
     */
    function storeContactsAndGroupsToDOM() {
        
        try {
            // 获取联系人
            const contacts = getAllContacts();
            const groups = getAllGroups();
            
            // 存储到DOM
            let dataContainer = document.getElementById('wupe-contacts-data');
            if (!dataContainer) {
                dataContainer = document.createElement('div');
                dataContainer.id = 'wupe-contacts-data';
                dataContainer.style.display = 'none';
                document.body.appendChild(dataContainer);
            }
            
            // 将数据序列化为JSON存储
            dataContainer.setAttribute('data-contacts', JSON.stringify(contacts));
            dataContainer.setAttribute('data-groups', JSON.stringify(groups));
            dataContainer.setAttribute('data-timestamp', Date.now().toString());
            
            // 触发事件通知Content Script
            window.dispatchEvent(new CustomEvent('wupeContactsReady', {
                detail: {
                    contactsCount: contacts.length,
                    groupsCount: groups.length
                },
                bubbles: true
            }));
        } catch (error) {
            console.error('[WUPE-Core-Page] 获取联系人/群组失败:', error);
        }
    }
    
    /**
     * 超级安全的属性访问函数 - 避免触发getter导致的递归
     */
    function ultraSafeGetProperty(obj, prop, defaultValue = undefined) {
        try {
            // 方法1：使用Object.getOwnPropertyDescriptor检查自身属性
            const descriptor = Object.getOwnPropertyDescriptor(obj, prop);
            if (descriptor && descriptor.value !== undefined) {
                return descriptor.value;
            }
            
            // 方法2：检查原型链上的属性描述符
            let current = obj;
            let depth = 0;
            while (current && depth < 10) { // 限制原型链深度，防止无限循环
                const desc = Object.getOwnPropertyDescriptor(current, prop);
                if (desc) {
                    // 如果是getter，跳过以避免触发递归
                    if (desc.get) {
                        return defaultValue;
                    }
                    if (desc.value !== undefined) {
                        return desc.value;
                    }
                }
                current = Object.getPrototypeOf(current);
                depth++;
            }
            
            return defaultValue;
        } catch (e) {
            console.warn(`[WUPE] 超级安全访问属性 ${prop} 失败:`, e.message);
            return defaultValue;
        }
    }
    
    /**
     * 基于ID格式判断联系人类型（避免访问危险属性）
     */
    function getContactTypeFromId(contactId) {
        if (!contactId) return { isUser: false, isGroup: false, isMe: false };
        
        const idStr = typeof contactId === 'string' ? contactId : 
                     (contactId._serialized || contactId.toString());
        
        return {
            isUser: idStr.includes('@c.us') || idStr.includes('@s.whatsapp.net'),
            isGroup: idStr.includes('@g.us'),
            isMe: false // 暂时不判断，后续可以通过用户信息对比
        };
    }
    
    /**
     * 获取所有联系人
     */
    function getAllContacts() {
        try {
            // 🛡️ 递归保护：检测是否已经在执行中
            if (window._wupeGetContactsInProgress) {
                console.warn('[WUPE-Core-Page] getAllContacts 已在执行中，跳过重复调用');
                return [];
            }
            window._wupeGetContactsInProgress = true;
            
            let allContacts = [];
            
            // 方法1：使用window.require
            if (typeof window.require === 'function') {
                try {
                    const ContactCollection = window.require('WAWebContactCollection');
                    
                    if (ContactCollection && typeof ContactCollection.getModelsArray === 'function') {
                        allContacts = ContactCollection.getModelsArray();
                        console.log('[WUPE-Core-Page] 从ContactCollection获取到', allContacts.length, '个原始联系人');
                    }
                } catch (e) {
                    console.warn('[WUPE-Core-Page] ContactCollection获取失败:', e.message);
                }
            }
            
            // 方法2：从window.Store获取（备用）
            if (allContacts.length === 0 && window.Store && window.Store.Contact) {
                try {
                    if (typeof window.Store.Contact.getModelsArray === 'function') {
                        allContacts = window.Store.Contact.getModelsArray();
                        console.log('[WUPE-Core-Page] 从Store.Contact获取到', allContacts.length, '个原始联系人');
                    }
                } catch (e) {
                    console.warn('[WUPE-Core-Page] Store.Contact获取失败:', e.message);
                }
            }
            
            // 🔍 调试：查看前几个联系人的属性（超级安全访问）
            if (allContacts.length > 0) {
                console.log('[WUPE-Core-Page] 📊 样本联系人属性检查 (前3个):');
                allContacts.slice(0, 3).forEach((c, idx) => {
                    const contactId = c.id?._serialized || c.id;
                    const typeInfo = getContactTypeFromId(contactId);
                    
                    console.log(`  联系人 ${idx + 1}:`, {
                        id: contactId,
                        name: c.name || c.pushname || 'Unknown',
                        isUser: typeInfo.isUser,
                        isGroup: typeInfo.isGroup,
                        isMe: typeInfo.isMe,
                        isBusiness: ultraSafeGetProperty(c, 'isBusiness', false),
                        isMyContact: ultraSafeGetProperty(c, 'isMyContact', false)
                    });
                });
            }
            
            // 过滤和映射联系人
            const contacts = allContacts
                .filter(c => {
                    try {
                        // 🔧 修复：基于ID格式判断类型，完全避免访问危险属性
                        const contactId = c.id?._serialized || c.id;
                        const typeInfo = getContactTypeFromId(contactId);
                        
                        // 只保留普通用户联系人，排除群组
                        const isValidContact = typeInfo.isUser && !typeInfo.isGroup;
                        
                        // 调试：记录被过滤掉的原因
                        if (!isValidContact && allContacts.indexOf(c) < 3) {
                            console.log(`  ❌ 过滤掉:`, {
                                id: contactId,
                                reason: typeInfo.isGroup ? 'isGroup' : !typeInfo.isUser ? 'notUser' : 'unknown',
                                typeInfo: typeInfo
                            });
                        }
                        
                        return isValidContact;
                    } catch (e) {
                        console.warn('[WUPE-Core-Page] 过滤联系人时出错:', e);
                        return false;
                    }
                })
                .map(c => {
                    try {
                        // 🔥 保持原始 ID 格式，不进行转换
                        let contactId;
                        let number;

                        // 优先使用 _serialized（保持原始格式）
                        if (c.id && c.id._serialized) {
                            contactId = c.id._serialized;
                        } else if (typeof c.id === 'string') {
                            contactId = c.id;
                        } else if (c.id && typeof c.id.toString === 'function') {
                            contactId = c.id.toString();
                        } else {
                            contactId = String(c.id);
                        }

                        // 提取电话号码（用于显示）
                        if (c.id && c.id.user) {
                            number = c.id.user;
                        } else {
                            number = contactId.replace('@c.us', '').replace('@lid', '').replace('@s.whatsapp.net', '');
                        }

                        // 🔧 优化联系人名称获取优先级（使用超级安全访问）
                        // 优先级：pushname > name > formattedName > formattedTitle > 电话号码
                        const displayName = ultraSafeGetProperty(c, 'pushname', '') || 
                                          ultraSafeGetProperty(c, 'name', '') || 
                                          ultraSafeGetProperty(c, 'formattedName', '') || 
                                          ultraSafeGetProperty(c, 'formattedTitle', '') || 
                                          number;

                        return {
                            id: contactId,  // 保持原始格式（可能是 @c.us 或 @lid）
                            name: displayName || number, // 确保有名称
                            pushname: ultraSafeGetProperty(c, 'pushname', ''),
                            number: number,
                            isMyContact: ultraSafeGetProperty(c, 'isMyContact', false)
                        };
                    } catch (e) {
                        console.warn('[WUPE-Core-Page] 映射联系人失败:', e);
                        return null;
                    }
                })
                .filter(c => c !== null); // 移除映射失败的联系人
            
            console.log('[WUPE-Core-Page] 最终处理后的联系人数量:', contacts.length);
            return contacts;
            
        } catch (error) {
            console.error('[WUPE-Core-Page] getAllContacts严重错误:', error);
            return [];
        } finally {
            // 🛡️ 清除递归保护标志
            window._wupeGetContactsInProgress = false;
        }
    }
    
    /**
     * 获取所有群组
     */
    function getAllGroups() {
        try {
            // 🛡️ 递归保护：检测是否已经在执行中
            if (window._wupeGetGroupsInProgress) {
                console.warn('[WUPE-Core-Page] getAllGroups 已在执行中，跳过重复调用');
                return [];
            }
            window._wupeGetGroupsInProgress = true;
            
            let allChats = [];
            
            // 方法1：使用window.require
            if (typeof window.require === 'function') {
                try {
                    const ChatCollection = window.require('WAWebChatCollection');
                    if (ChatCollection && typeof ChatCollection.getModelsArray === 'function') {
                        allChats = ChatCollection.getModelsArray();
                        console.log('[WUPE-Core-Page] 从ChatCollection获取到', allChats.length, '个原始聊天');
                    }
                } catch (e) {
                    console.warn('[WUPE-Core-Page] ChatCollection获取失败:', e.message);
                }
            }
            
            // 方法2：从window.Store获取（备用）
            if (allChats.length === 0 && window.Store && window.Store.Chat) {
                try {
                    if (typeof window.Store.Chat.getModelsArray === 'function') {
                        allChats = window.Store.Chat.getModelsArray();
                        console.log('[WUPE-Core-Page] 从Store.Chat获取到', allChats.length, '个原始聊天');
                    }
                } catch (e) {
                    console.warn('[WUPE-Core-Page] Store.Chat获取失败:', e.message);
                }
            }
            
            // 🔍 调试：查看前几个聊天的属性（超级安全访问）
            if (allChats.length > 0) {
                console.log('[WUPE-Core-Page] 📊 样本聊天属性检查 (前5个):');
                allChats.slice(0, 5).forEach((c, idx) => {
                    const chatId = c.id?._serialized || c.id;
                    const typeInfo = getContactTypeFromId(chatId);
                    
                    console.log(`  聊天 ${idx + 1}:`, {
                        id: chatId,
                        name: c.formattedTitle || c.name || 'Unknown',
                        isGroup: typeInfo.isGroup,
                        kind: ultraSafeGetProperty(c, 'kind', 'unknown'),
                        hasGroupMetadata: !!ultraSafeGetProperty(c, 'groupMetadata', null)
                    });
                });
            }
            
            // 过滤和映射群组
            const groups = allChats
                .filter(c => {
                    try {
                        // 🔧 修复：基于ID格式判断群组，避免访问危险属性
                        const chatId = c.id?._serialized || c.id;
                        const typeInfo = getContactTypeFromId(chatId);
                        
                        // 主要通过ID判断，辅助检查kind和groupMetadata
                        const isGroupChat = typeInfo.isGroup || 
                                          ultraSafeGetProperty(c, 'kind', '') === 'group' || 
                                          !!ultraSafeGetProperty(c, 'groupMetadata', null);
                        
                        // 调试：记录非群组的原因
                        if (!isGroupChat && allChats.indexOf(c) < 3) {
                            console.log(`  ℹ️ 非群组:`, {
                                id: chatId,
                                typeInfo: typeInfo,
                                kind: ultraSafeGetProperty(c, 'kind', 'unknown'),
                                hasGroupMetadata: !!ultraSafeGetProperty(c, 'groupMetadata', null)
                            });
                        }
                        
                        return isGroupChat;
                    } catch (e) {
                        console.warn('[WUPE-Core-Page] 过滤群组时出错:', e);
                        return false;
                    }
                })
                .map(c => {
                    try {
                        // 安全地获取id
                        let groupId;
                        if (typeof c.id === 'string') {
                            groupId = c.id;
                        } else if (c.id && c.id._serialized) {
                            groupId = c.id._serialized;
                        } else if (c.id && typeof c.id.toString === 'function') {
                            groupId = c.id.toString();
                        } else {
                            groupId = String(c.id);
                        }
                        
                        // 安全地获取名称（使用超级安全访问）
                        const groupName = ultraSafeGetProperty(c, 'formattedTitle', '') || 
                                        ultraSafeGetProperty(c.contact, 'name', '') || 
                                        ultraSafeGetProperty(c, 'name', '') || 
                                        'Unknown Group';
                        
                        return {
                            id: groupId,
                            name: groupName,
                            subject: groupName,
                            isGroup: true
                        };
                    } catch (e) {
                        console.warn('[WUPE-Core-Page] 映射群组失败:', e);
                        return null;
                    }
                })
                .filter(g => g !== null); // 移除映射失败的群组
            
            console.log('[WUPE-Core-Page] 最终处理后的群组数量:', groups.length);
            return groups;
            
        } catch (error) {
            console.error('[WUPE-Core-Page] getAllGroups严重错误:', error);
            return [];
        } finally {
            // 🛡️ 清除递归保护标志
            window._wupeGetGroupsInProgress = false;
        }
    }
    
    /**
     * 获取用户信息 - 使用新版WhatsApp API
     * 直接访问WhatsApp内部API
     */
    function getUserInfo() {
        // 方法1：使用window.require访问WAWebUserPrefsMeUser（新版API - 2024+）
        try {
            if (typeof window.require === 'function') {
                const MeUser = window.require('WAWebUserPrefsMeUser');
                
                if (MeUser && typeof MeUser.getMaybeMePnUser === 'function') {
                    // 优先使用 Pn (Phone Number) 用户
                    const pnUser = MeUser.getMaybeMePnUser();
                    
                    if (pnUser && pnUser.user && pnUser.user !== '0000000000') {
                        console.log('[WUPE-Core-Page] 用户号码:', pnUser.user);
                        return {
                            user: pnUser.user,
                            server: pnUser.server || 'c.us',
                            _serialized: pnUser._serialized || (pnUser.user + '@' + (pnUser.server || 'c.us')),
                            toString: function() { return this._serialized; }
                        };
                    }
                    
                    // 备用：尝试 Lid (Linked ID) 用户
                    if (typeof MeUser.getMaybeMeLidUser === 'function') {
                        const lidUser = MeUser.getMaybeMeLidUser();
                        if (lidUser && lidUser.user && lidUser.user !== '0000000000') {
                            console.log('[WUPE-Core-Page] ✅ 方法1备用成功 - WAWebUserPrefsMeUser.getMaybeMeLidUser');
                            console.log('[WUPE-Core-Page] 用户ID:', lidUser.user);
                            return {
                                user: lidUser.user,
                                server: lidUser.server || 'lid',
                                _serialized: lidUser._serialized || (lidUser.user + '@' + (lidUser.server || 'lid')),
                                toString: function() { return this._serialized; }
                            };
                        }
                    }
                    
                    console.log('[WUPE-Core-Page] ⚠️ getMaybeMePnUser和getMaybeMeLidUser都返回无效数据');
                } else {
                    console.log('[WUPE-Core-Page] ⚠️ WAWebUserPrefsMeUser或getMaybeMePnUser不可用');
                }
            } else {
                console.log('[WUPE-Core-Page] ⚠️ window.require不可用');
            }
        } catch (error) {
            console.warn('[WUPE-Core-Page] 方法1失败:', error.message);
        }
        
        // 方法2：使用WAWebConnModel.Conn（新版Store位置）
        try {
            if (typeof window.require === 'function') {
                const ConnModel = window.require('WAWebConnModel');
                
                if (ConnModel && ConnModel.Conn) {
                    // 尝试多种可能的属性名
                    const wid = ConnModel.Conn.wid || ConnModel.Conn.me || ConnModel.Conn.meUser;
                    
                    if (wid && wid.user && wid.user !== '0000000000') {
                        console.log('[WUPE-Core-Page] ✅ 方法2成功 - WAWebConnModel.Conn');
                        console.log('[WUPE-Core-Page] 用户号码:', wid.user);
                        return {
                            user: wid.user,
                            server: wid.server || 'c.us',
                            _serialized: wid._serialized || (wid.user + '@' + (wid.server || 'c.us')),
                            toString: function() { return this._serialized; }
                        };
                    }
                } else {
                    console.log('[WUPE-Core-Page] ⚠️ WAWebConnModel.Conn不可用');
                }
            }
        } catch (error) {
            console.warn('[WUPE-Core-Page] 方法2失败:', error.message);
        }
        
        // 方法3：尝试旧版Store.Conn.wid（向后兼容）
        try {
            if (window.Store && window.Store.Conn && window.Store.Conn.wid) {
                const wid = window.Store.Conn.wid;
                
                if (wid.user && wid.user !== '0000000000') {
                    console.log('[WUPE-Core-Page] ✅ 方法3成功 - 旧版Store.Conn.wid');
                    console.log('[WUPE-Core-Page] 用户号码:', wid.user);
                    return {
                        user: wid.user,
                        server: wid.server || 'c.us',
                        _serialized: wid._serialized || (wid.user + '@' + (wid.server || 'c.us')),
                        toString: function() { return this._serialized; }
                    };
                }
            }
        } catch (error) {
            console.warn('[WUPE-Core-Page] 方法3失败:', error.message);
        }
        
        // 方法4：尝试从其他Store位置获取（向后兼容）
        try {
            if (window.Store && window.Store.User) {
                // 尝试getMeUser方法
                if (typeof window.Store.User.getMeUser === 'function') {
                    const me = window.Store.User.getMeUser();
                    if (me && me.user && me.user !== '0000000000') {
                        console.log('[WUPE-Core-Page] ✅ 方法4成功 - Store.User.getMeUser');
                        console.log('[WUPE-Core-Page] 用户号码:', me.user);
                        return {
                            user: me.user,
                            server: me.server || 'c.us',
                            _serialized: me._serialized || (me.user + '@' + (me.server || 'c.us')),
                            toString: function() { return this._serialized; }
                        };
                    }
                }
            }
        } catch (error) {
            console.warn('[WUPE-Core-Page] 方法4失败:', error.message);
        }
        
        console.log('[WUPE-Core-Page] ❌ 所有方法都失败，返回null');
        return null;
    }
    
    /**
     * 设置全局变量并触发事件
     */
    function setUserInfo(userInfo) {
        // 设置全局变量（与原版兼容）
        window.mEandMe = userInfo;
        window.mEandMe22 = userInfo;
        
        console.log('[WUPE-Core-Page] ✅ 已设置全局变量 mEandMe 和 mEandMe22');
        console.log('[WUPE-Core-Page] 用户号码:', userInfo.user);
        
        // 将用户信息存储到DOM元素的data属性（跨上下文传递数据）
        // Content Script可以读取DOM元素的data属性
        let dataContainer = document.getElementById('wupe-user-data');
        if (!dataContainer) {
            dataContainer = document.createElement('div');
            dataContainer.id = 'wupe-user-data';
            dataContainer.style.display = 'none';
            document.body.appendChild(dataContainer);
        }
        
        dataContainer.setAttribute('data-user', userInfo.user);
        dataContainer.setAttribute('data-server', userInfo.server);
        dataContainer.setAttribute('data-serialized', userInfo._serialized);
        
        console.log('[WUPE-Core-Page] ✅ 用户信息已存储到DOM元素');
        
        // 缓存到 localStorage（供 license-manager.js 使用）
        try {
            const cachedUserInfo = {
                phone: '+' + userInfo.user,
                user: userInfo.user,
                server: userInfo.server,
                serialized: userInfo._serialized,
                timestamp: Date.now(),
                source: 'wupe-core-page'
            };
            localStorage.setItem('whatsapp_user_info_cache', JSON.stringify(cachedUserInfo));
            console.log('[WUPE-Core-Page] ✅ 用户信息已缓存到 localStorage');
            console.log('[WUPE-Core-Page] 缓存内容:', cachedUserInfo);
        } catch (error) {
            console.warn('[WUPE-Core-Page] ⚠️ localStorage 缓存失败:', error.message);
        }
        
        // 不自动加载联系人和群组（按需加载，提高性能）
        // 只在需要时（如打开消息群发对话框）才加载
        
        // 触发自定义事件通知Content Script和其他模块
        window.dispatchEvent(new CustomEvent('wupeUserReady', {
            detail: { 
                user: userInfo.user,
                server: userInfo.server,
                serialized: userInfo._serialized,
                timestamp: Date.now(),
                source: 'wupe-core-page'
            },
            bubbles: true
        }));
        
        // 也触发mEandMeUpdated事件（与现有代码兼容）
        window.dispatchEvent(new CustomEvent('mEandMeUpdated', {
            detail: { 
                user: userInfo.user,
                timestamp: Date.now()
            },
            bubbles: true
        }));
        
        console.log('[WUPE-Core-Page] ✅ 已触发事件通知');
    }
    
    /**
     * 重试机制
     */
    function startUserInfoRetry() {
        let attempts = 0;
        const maxAttempts = 30; // 最多尝试30次（30秒）
        let userInfoRetrieved = false; // 标记是否已成功获取用户信息
        
        function tryGetUser() {
            attempts++;
            console.log(`[WUPE-Core-Page] 尝试 ${attempts}/${maxAttempts}...`);
            
            // 检查WhatsApp API是否可用
            if (typeof window.require !== 'function' && !window.Store) {
                console.log('[WUPE-Core-Page] WhatsApp API不可用，等待...');
                if (attempts < maxAttempts) {
                    setTimeout(tryGetUser, 1000);
                }
                return false;
            }
            
            const userInfo = getUserInfo();
            
            if (userInfo && userInfo.user !== '0000000000') {
                // 标记已成功获取，防止重复执行
                userInfoRetrieved = true;
                
                // 成功获取
                setUserInfo(userInfo);
                
                // 获取用户信息后，立即尝试获取联系人（只执行一次）
                setTimeout(() => {
                    if (userInfoRetrieved) {
                        console.log('[WUPE-Core-Page] 用户信息获取成功，开始获取联系人...');
                        storeContactsAndGroupsToDOM();
                    }
                }, 500);
                
                return true; // 停止重试
            } else if (attempts >= maxAttempts) {
                console.error('[WUPE-Core-Page] ❌ 达到最大重试次数，放弃');
                console.error('[WUPE-Core-Page] 可能的原因:');
                console.error('  1. 用户未登录（还在扫码页面）');
                console.error('  2. WhatsApp Web还在初始化');
                console.error('  3. WhatsApp API发生变化');
                console.error('  4. 需要重新登录WhatsApp Web');
                
                // 即使没有用户信息，也尝试获取联系人（可能用户已登录但API不同）
                setTimeout(() => {
                    console.log('[WUPE-Core-Page] 尝试在没有用户信息的情况下获取联系人...');
                    storeContactsAndGroupsToDOM();
                }, 1000);
                
                return true; // 停止重试
            } else {
                // 继续重试
                setTimeout(tryGetUser, 1000); // 每秒重试一次
                return false;
            }
        }
        
        // 在多个时机尝试（参考原版策略）
        // 使用标志位防止并发执行
        setTimeout(() => !userInfoRetrieved && tryGetUser(), 100);   // 100ms
        setTimeout(() => !userInfoRetrieved && tryGetUser(), 500);   // 500ms  
        setTimeout(() => !userInfoRetrieved && tryGetUser(), 1000);  // 1秒
        setTimeout(() => !userInfoRetrieved && tryGetUser(), 2000);  // 2秒
        setTimeout(() => !userInfoRetrieved && tryGetUser(), 5000);  // 5秒
        
        // 如果前面都失败，开始定期重试（最后一次尝试）
        setTimeout(() => {
            if (!userInfoRetrieved && (!window.mEandMe || window.mEandMe.user === '0000000000')) {
                console.log('[WUPE-Core-Page] 早期尝试都失败，最后一次尝试...');
                tryGetUser();
            }
        }, 6000);
    }
    
    /**
     * 检查WhatsApp是否已加载
     */
    function isWhatsAppReady() {
        // 检查关键元素
        const hasPaneElement = document.querySelector('#pane-side');
        const hasApp = document.querySelector('#app');
        const hasRequire = typeof window.require === 'function';
        
        return !!(hasPaneElement || (hasApp && hasRequire));
    }
    
    /**
     * 等待WhatsApp加载后再开始
     */
    function waitForWhatsApp() {
        let checkAttempts = 0;
        const maxCheckAttempts = 100; // 最多等待10秒
        
        const checkInterval = setInterval(() => {
            checkAttempts++;
            
            if (isWhatsAppReady()) {
                console.log('[WUPE-Core-Page] ✅ WhatsApp已加载，开始获取用户信息');
                clearInterval(checkInterval);
                startUserInfoRetry();
            } else if (checkAttempts >= maxCheckAttempts) {
                console.warn('[WUPE-Core-Page] ⚠️ WhatsApp加载超时，仍然尝试获取用户信息');
                clearInterval(checkInterval);
                startUserInfoRetry();
            }
        }, 100);
    }
    
    /**
     * 提供手动刷新联系人接口
     */
    window.wupeRefreshContacts = function() {
        console.log('[WUPE-Core-Page] 手动刷新联系人和群组...');
        storeContactsAndGroupsToDOM();
        return {
            success: true,
            message: '联系人和群组已刷新'
        };
    };
    
    /**
     * 暴露安全函数供测试使用
     */
    window.ultraSafeGetProperty = ultraSafeGetProperty;
    window.getContactTypeFromId = getContactTypeFromId;
    
    /**
     * 提供手动调用接口（调试用）
     */
    window.wupeDebugGetUser = function() {
        console.log('=== 手动获取用户信息 ===');
        const userInfo = getUserInfo();
        
        if (userInfo && userInfo.user !== '0000000000') {
            setUserInfo(userInfo);
            console.log('✅ 成功！用户信息:', userInfo);
            return { success: true, user: userInfo };
        } else {
            console.error('❌ 失败！无法获取用户信息');
            
            // 输出调试信息
            console.log('调试信息:');
            console.log('  window.require:', typeof window.require);
            console.log('  window.Store:', !!window.Store);
            console.log('  window.Store.Conn:', !!window.Store?.Conn);
            console.log('  window.Store.Conn.wid:', !!window.Store?.Conn?.wid);
            
            if (typeof window.require === 'function') {
                try {
                    const UserPrefs = window.require('WAWebUserPrefsGeneral');
                    console.log('  WAWebUserPrefsGeneral:', !!UserPrefs);
                    if (UserPrefs) {
                        console.log('  getMaybeMeUser:', typeof UserPrefs.getMaybeMeUser);
                    }
                } catch (e) {
                    console.log('  WAWebUserPrefsGeneral: 加载失败', e.message);
                }
            }
            
            return { success: false };
        }
    };
    
    /**
     * 调试联系人名称获取
     */
    window.wupeDebugContactNames = function() {
        console.log('=== 调试联系人名称获取 ===');
        
        try {
            const contacts = getAllContacts();
            console.log(`获取到 ${contacts.length} 个联系人`);
            
            if (contacts.length > 0) {
                console.log('前10个联系人名称检查:');
                contacts.slice(0, 10).forEach((contact, idx) => {
                    console.log(`${idx + 1}. ID: ${contact.id}`);
                    console.log(`   名称: "${contact.name}"`);
                    console.log(`   pushname: "${contact.pushname}"`);
                    console.log(`   号码: "${contact.number}"`);
                    console.log('---');
                });
                
                // 统计名称类型
                let hasName = 0, hasOnlyNumber = 0;
                contacts.forEach(contact => {
                    if (contact.name && contact.name !== contact.number && !contact.name.match(/^\d+$/)) {
                        hasName++;
                    } else {
                        hasOnlyNumber++;
                    }
                });
                
                console.log(`📊 统计结果:`);
                console.log(`  有名称的联系人: ${hasName}`);
                console.log(`  只有号码的联系人: ${hasOnlyNumber}`);
                console.log(`  名称覆盖率: ${(hasName / contacts.length * 100).toFixed(1)}%`);
            }
            
            return { success: true, contacts: contacts };
        } catch (error) {
            console.error('调试联系人名称失败:', error);
            return { success: false, error: error.message };
        }
    };
    
    // 启动
    console.log('[WUPE-Core-Page] 等待WhatsApp加载...');
    waitForWhatsApp();
    
    // 也监听页面可见性变化，在页面重新可见时尝试获取
    document.addEventListener('visibilitychange', function() {
        if (!document.hidden && (!window.mEandMe || window.mEandMe.user === '0000000000')) {
            console.log('[WUPE-Core-Page] 页面可见，重新尝试获取用户信息');
            setTimeout(() => {
                const userInfo = getUserInfo();
                if (userInfo && userInfo.user !== '0000000000') {
                    setUserInfo(userInfo);
                }
            }, 1000);
        }
    });
    
    // 监听Content Script的刷新联系人请求
    window.addEventListener('refreshContactsRequest', function() {
        console.log('[WUPE-Core-Page] 收到刷新联系人请求');
        storeContactsAndGroupsToDOM();
    });
    
    // 监听postMessage通信
    window.addEventListener('message', function(event) {
        if (event.data && event.data.type === 'WUPE_REFRESH_CONTACTS' && event.data.source === 'content-script') {
            console.log('[WUPE-Core-Page] 收到postMessage刷新联系人请求');
            storeContactsAndGroupsToDOM();
        }
    });
    
    console.log('[WUPE-Core-Page] ✅ 初始化完成');
    console.log('[WUPE-Core-Page] 💡 提示: 可以在控制台调用 wupeDebugGetUser() 手动获取用户信息');
    console.log('[WUPE-Core-Page] 💡 提示: 可以在控制台调用 wupeRefreshContacts() 手动刷新联系人');
    
})();

