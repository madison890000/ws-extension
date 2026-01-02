/**
 * 群组单链接 - 核心业务逻辑
 */

class GroupSingleLinkCore {
    constructor() {
        this.api = new GroupSingleLinkAPI();
        this.storage = new GroupSingleLinkStorage();
        this.currentUser = null;
        this.links = [];
        this.selectedGroups = [];
        this.isOfflineMode = false; // 标记是否处于离线模式
    }

    /**
     * 初始化
     */
    async init() {
        try {
            console.log('🚀 Initializing GroupSingleLinkCore...');

            // 加载用户信息
            await this.loadUserInfo();

            // 加载用户设置
            this.settings = await this.storage.getSettings();

            console.log('✅ GroupSingleLinkCore initialized');
            return true;
        } catch (error) {
            console.error('❌ Failed to initialize GroupSingleLinkCore:', error);
            return false;
        }
    }

    /**
     * 加载用户信息
     * 强制优先从 WA-JS 获取最新用户信息，而不是使用缓存
     */
    async loadUserInfo() {
        try {
            console.log('📱 开始获取用户信息...');
            
            // ======================================================
            // 策略1: 强制优先从 WA-JS (WPP) 获取最新用户信息
            // 使用桥接客户端（解决上下文隔离问题）
            // ======================================================
            
            // 方式 A: 使用桥接客户端（推荐）
            if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                try {
                    console.log('🔍 [优先] 使用桥接客户端获取用户信息...');
                    
                    // 通过桥接获取用户 ID
                    const myWid = await window.WPPBridgeClient.getMyUserId();
                    
                    if (myWid) {
                        console.log('✅ 成功获取用户 Wid:', myWid);
                        
                        // 获取用户名
                        let myName;
                        try {
                            myName = await window.WPPBridgeClient.getMyProfileName();
                            console.log('✅ 成功获取用户名:', myName);
                        } catch (nameError) {
                            console.warn('⚠️ 获取用户名失败，使用默认值:', nameError.message);
                            myName = 'WhatsApp User';
                        }
                        
                        // 提取手机号码
                        const userId = myWid.user || myWid._serialized;
                        const cellphone = userId.replace('@c.us', '').replace('@s.whatsapp.net', '');
                        
                        this.currentUser = {
                            user_id: myWid._serialized || `${myWid.user}@${myWid.server}`,
                            cellphone: cellphone,
                            name: myName,
                            wid: myWid,
                            source: 'WA-JS-Bridge',
                            fetchedAt: Date.now()
                        };
                        
                        console.log('✅ [WA-JS-Bridge] 获取到用户信息:', {
                            user_id: this.currentUser.user_id,
                            cellphone: this.currentUser.cellphone,
                            name: this.currentUser.name,
                            source: this.currentUser.source
                        });
                        
                        // 保存到缓存（覆盖旧缓存）
                        await this.storage.saveUserInfo(this.currentUser);
                        console.log('💾 已保存到缓存（覆盖旧数据）');
                        
                        return this.currentUser;
                    } else {
                        console.warn('⚠️ 桥接客户端 getMyUserId() 返回空值');
                    }
                } catch (e) {
                    console.warn('⚠️ 桥接客户端获取用户信息失败:', e);
                }
            } else if (!window.WPPBridgeClient) {
                console.warn('⚠️ 桥接客户端未加载');
            } else if (!window.WPPBridgeClient.isReady) {
                console.warn('⚠️ 桥接客户端未就绪，正在等待...');
                // 等待桥接客户端就绪
                try {
                    await new Promise((resolve, reject) => {
                        const timeout = setTimeout(() => reject(new Error('桥接客户端就绪超时')), 5000);
                        document.addEventListener('wppBridgeClientReady', () => {
                            clearTimeout(timeout);
                            resolve();
                        }, { once: true });
                    });
                    console.log('✅ 桥接客户端已就绪，重试...');
                    // 重试获取用户信息
                    return await this.loadUserInfo();
                } catch (waitError) {
                    console.error('❌ 等待桥接客户端就绪失败:', waitError);
                }
            }
            
            // 方式 B: 直接访问 window.WPP（可能因上下文隔离而失败）
            if (window.WPP?.conn && window.WPP?.profile) {
                try {
                    console.log('🔍 [降级] 尝试直接访问 WA-JS...');
                    
                    // 获取用户 ID (Wid 对象)
                    const myWid = window.WPP.conn.getMyUserId();
                    
                    if (myWid) {
                        console.log('✅ 成功获取用户 Wid:', myWid);
                        
                        // 获取用户名
                        let myName;
                        try {
                            myName = window.WPP.profile.getMyProfileName();
                            console.log('✅ 成功获取用户名:', myName);
                        } catch (nameError) {
                            console.warn('⚠️ 获取用户名失败，使用默认值:', nameError.message);
                            myName = 'WhatsApp User';
                        }
                        
                        // 提取手机号码 (从 Wid 的 user 属性)
                        const userId = myWid.user || myWid._serialized || myWid.toString();
                        const cellphone = userId.replace('@c.us', '').replace('@s.whatsapp.net', '');
                        
                        this.currentUser = {
                            user_id: myWid._serialized || myWid.toString(),
                            cellphone: cellphone,
                            name: myName,
                            wid: myWid, // 保存完整的 Wid 对象
                            source: 'WA-JS-Direct',
                            fetchedAt: Date.now()
                        };
                        
                        console.log('✅ [WA-JS-Direct] 获取到用户信息:', {
                            user_id: this.currentUser.user_id,
                            cellphone: this.currentUser.cellphone,
                            name: this.currentUser.name,
                            source: this.currentUser.source
                        });
                        
                        // 保存到缓存（覆盖旧缓存）
                        await this.storage.saveUserInfo(this.currentUser);
                        console.log('💾 已保存到缓存（覆盖旧数据）');
                        
                        return this.currentUser;
                    } else {
                        console.warn('⚠️ WA-JS getMyUserId() 返回空值');
                    }
                } catch (e) {
                    console.warn('⚠️ WA-JS 直接访问失败（可能是上下文隔离）:', e);
                }
            } else {
                console.warn('⚠️ WA-JS (WPP) 未加载或模块不可用');
                console.log('  - window.WPP:', typeof window.WPP);
                console.log('  - window.WPP.conn:', typeof window.WPP?.conn);
                console.log('  - window.WPP.profile:', typeof window.WPP?.profile);
            }

            // ======================================================
            // 策略2: 如果 WA-JS 失败，尝试从 Store 获取
            // ======================================================
            if (!this.currentUser && window.Store?.Conn) {
                try {
                    console.log('🔍 [降级] 尝试从 Store 获取用户信息...');
                    const me = window.Store.Conn.me;
                    if (me) {
                        this.currentUser = {
                            user_id: me.user || me._serialized || me.id,
                            cellphone: (me.user || me._serialized || '').replace('@c.us', '').replace('@s.whatsapp.net', ''),
                            name: me.pushname || me.name || 'WhatsApp User',
                            source: 'Store',
                            fetchedAt: Date.now()
                        };
                        console.log('✅ [Store] 获取到用户信息:', this.currentUser);
                        
                        // 保存到缓存
                        await this.storage.saveUserInfo(this.currentUser);
                        return this.currentUser;
                    }
                } catch (e) {
                    console.warn('⚠️ Store 获取用户信息失败:', e);
                }
            }

            // ======================================================
            // 策略3: 如果 WA-JS 和 Store 都失败，尝试从缓存读取
            // ======================================================
            if (!this.currentUser) {
                console.log('🔍 [降级] 尝试从缓存读取用户信息...');
                const cachedUser = await this.storage.getUserInfo();
                
                if (cachedUser && !cachedUser.isTemporary) {
                    console.log('✅ [缓存] 使用缓存的用户信息:', cachedUser);
                    this.currentUser = cachedUser;
                    return this.currentUser;
                } else if (cachedUser && cachedUser.isTemporary) {
                    console.warn('⚠️ 缓存中是临时用户，不使用');
                } else {
                    console.warn('⚠️ 缓存中没有用户信息');
                }
            }

            // ======================================================
            // 策略4: 最后降级 - 创建临时用户
            // ======================================================
            if (!this.currentUser) {
                console.warn('⚠️ 所有方法都失败，创建临时用户');
                const tempUserId = 'temp_user_' + Date.now();
                this.currentUser = {
                    user_id: tempUserId,
                    cellphone: tempUserId,
                    name: 'Temporary User',
                    isTemporary: true,
                    source: 'temporary',
                    fetchedAt: Date.now()
                };
                console.log('⚠️ [临时] 创建临时用户:', this.currentUser);
                
                // 不保存临时用户到缓存
            }

            console.log('✅ 最终用户信息:', this.currentUser);
            return this.currentUser;
            
        } catch (error) {
            console.error('❌ 加载用户信息时发生错误:', error);
            
            // 最终兜底：创建临时用户
            const tempUserId = 'temp_user_' + Date.now();
            this.currentUser = {
                user_id: tempUserId,
                cellphone: tempUserId,
                name: 'Temporary User',
                isTemporary: true,
                source: 'error',
                error: error.message,
                fetchedAt: Date.now()
            };
            return this.currentUser;
        }
    }

    /**
     * 创建单链接
     */
    async createLink(linkData) {
        try {
            console.log('📝 Creating single link...', linkData);

            // 验证数据
            if (!linkData.title || !linkData.groups || linkData.groups.length === 0) {
                throw new Error('Title and groups are required');
            }

            // 添加用户信息
            if (this.currentUser) {
                // 去除 @c.us 或 @s.whatsapp.net 后缀，只保留纯数字ID用于API调用
                let cleanUserId = String(this.currentUser.user_id).trim();
                cleanUserId = cleanUserId.replace(/@c\.us$/i, '').replace(/@s\.whatsapp\.net$/i, '');
                const atIndex = cleanUserId.indexOf('@');
                if (atIndex > 0) {
                    cleanUserId = cleanUserId.substring(0, atIndex);
                }
                linkData.user_id = cleanUserId;
                linkData.cellphone = this.currentUser.cellphone;
            }

            // 调用API创建
            const response = await this.api.createSingleLink(linkData);

            if (response.success) {
                // 保存到缓存
                const link = {
                    ...response.data,
                    ...linkData
                };
                await this.storage.saveLinkToCache(link);

                console.log('✅ Single link created:', response.data);
                return response.data;
            } else {
                throw new Error(response.error || 'Failed to create link');
            }
        } catch (error) {
            console.error('❌ Failed to create link:', error);
            throw error;
        }
    }

    /**
     * 获取用户的所有单链接
     * 强制从 WA-JS 获取最新用户信息，确保使用当前登录账号
     */
    async getUserLinks(options = {}) {
        try {
            // ======================================================
            // 强制从 WA-JS 获取最新用户信息（不使用缓存）
            // ======================================================
            console.log('📱 获取用户链接前，先获取最新用户信息...');
            
            let currentUserId;
            
            // 优先从桥接客户端获取最新用户 ID
            if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                try {
                    const myWid = await window.WPPBridgeClient.getMyUserId();
                    if (myWid) {
                        currentUserId = myWid._serialized || `${myWid.user}@${myWid.server}`;
                        console.log('✅ [WA-JS-Bridge] 获取到最新用户 ID:', currentUserId);
                        
                        // 同时更新 this.currentUser（如果需要）
                        if (!this.currentUser || this.currentUser.user_id !== currentUserId) {
                            console.log('🔄 检测到用户变化或未初始化，重新加载用户信息...');
                            await this.loadUserInfo();
                        }
                    } else {
                        console.warn('⚠️ 桥接客户端 getMyUserId() 返回空值');
                    }
                } catch (e) {
                    console.warn('⚠️ 从桥接客户端获取用户 ID 失败:', e.message);
                }
            }
            
            // 降级：尝试直接访问 WA-JS
            if (!currentUserId && window.WPP?.conn) {
                try {
                    const myWid = window.WPP.conn.getMyUserId();
                    if (myWid) {
                        currentUserId = myWid._serialized || myWid.toString();
                        console.log('✅ [WA-JS-Direct] 获取到最新用户 ID:', currentUserId);
                        
                        // 同时更新 this.currentUser（如果需要）
                        if (!this.currentUser || this.currentUser.user_id !== currentUserId) {
                            console.log('🔄 检测到用户变化或未初始化，重新加载用户信息...');
                            await this.loadUserInfo();
                        }
                    } else {
                        console.warn('⚠️ WA-JS getMyUserId() 返回空值');
                    }
                } catch (e) {
                    console.warn('⚠️ 从 WA-JS 获取用户 ID 失败:', e.message);
                }
            }
            
            // 如果 WA-JS 获取失败，尝试从 Store 获取
            if (!currentUserId && window.Store?.Conn) {
                try {
                    const me = window.Store.Conn.me;
                    if (me) {
                        currentUserId = me.user || me._serialized || me.id;
                        console.log('✅ [Store] 获取到用户 ID:', currentUserId);
                    }
                } catch (e) {
                    console.warn('⚠️ 从 Store 获取用户 ID 失败:', e.message);
                }
            }
            
            // 如果都失败了，使用 this.currentUser
            if (!currentUserId) {
                console.log('⚠️ 无法从 WA-JS/Store 获取用户 ID，尝试使用缓存的用户信息...');
                
                if (!this.currentUser) {
                    console.log('📱 用户信息未加载，尝试加载...');
                    await this.loadUserInfo();
                }
                
                if (this.currentUser) {
                    currentUserId = this.currentUser.user_id;
                    console.log('✅ [缓存] 使用缓存的用户 ID:', currentUserId);
                } else {
                    throw new Error('无法获取用户信息，请确认：\n1. 已登录 WhatsApp Web\n2. WA-JS 已加载\n3. 页面已完全加载');
                }
            }
            
            // 验证用户 ID
            if (!currentUserId || currentUserId.startsWith('temp_user_')) {
                throw new Error('获取到的是临时用户 ID，无法加载链接。请刷新页面后重试。');
            }

            // 去除 @c.us 或 @s.whatsapp.net 后缀，只保留纯数字ID用于API调用
            let cleanUserId = String(currentUserId).trim();
            cleanUserId = cleanUserId.replace(/@c\.us$/i, '').replace(/@s\.whatsapp\.net$/i, '');
            // 如果还有 @ 符号，取 @ 前面的部分
            const atIndex = cleanUserId.indexOf('@');
            if (atIndex > 0) {
                cleanUserId = cleanUserId.substring(0, atIndex);
            }

            console.log('📥 正在从API。。。。。。。。加载用户链接...', {
                user_id: currentUserId,
                clean_user_id: cleanUserId,
                options: options
            });

            try {
                const response = await this.api.getUserSingleLinks(
                    cleanUserId,
                    options
                );

                if (response.success) {
                    this.links = response.data.links;
                    this.isOfflineMode = false; // 成功连接API

                    // 缓存所有链接
                    for (const link of this.links) {
                        await this.storage.saveLinkToCache(link);
                    }

                    console.log('✅ 已从API加载 ' + this.links.length + ' 个链接');
                    return this.links;
                } else {
                    throw new Error(response.error || '加载链接失败');
                }
            } catch (apiError) {
                // API失败时，尝试从本地缓存加载
                console.warn('⚠️ API加载失败，尝试从本地缓存加载...', apiError.message);
                this.isOfflineMode = true; // 标记为离线模式
                
                const cachedLinks = await this.storage.getAllCachedLinks();
                
                if (cachedLinks && cachedLinks.length > 0) {
                    // 过滤出当前用户的链接
                    this.links = cachedLinks.filter(link => 
                        link.user_id === currentUserId || link.cellphone === this.currentUser?.cellphone
                    );
                    
                    console.log(`✅ 从本地缓存加载了 ${this.links.length} 个链接`);
                    console.warn('⚠️ 当前处于离线模式，数据可能不是最新的');
                    
                    return this.links;
                } else {
                    console.log('ℹ️ 本地缓存为空，返回空列表');
                    return [];
                }
            }
        } catch (error) {
            console.error('❌ 加载用户链接失败:', error.message);
            throw error;
        }
    }

    /**
     * 获取单链接详情
     */
    async getLinkDetails(linkId) {
        try {
            console.log('📥 Loading link details:', linkId);

            // 先尝试从缓存加载
            const cached = await this.storage.getCachedLink(linkId);
            if (cached && cached.groups) {
                console.log('✅ Loaded from cache');
                return cached;
            }

            // 从API加载
            const response = await this.api.getSingleLink(linkId);

            if (response.success) {
                const linkData = response.data;

                // 保存到缓存
                await this.storage.saveLinkToCache(linkData);

                console.log('✅ Link details loaded');
                return linkData;
            } else {
                throw new Error(response.error || 'Failed to load link details');
            }
        } catch (error) {
            console.error('❌ Failed to load link details:', error);
            throw error;
        }
    }

    /**
     * 更新单链接
     * 现在使用数据库id而不是link_id
     */
    async updateLink(id, updates) {
        try {
            console.log('📝 Updating link:', id, updates);

            // 添加user_id用于后端验证
            if (this.currentUser) {
                // 去除 @c.us 或 @s.whatsapp.net 后缀，只保留纯数字ID用于API调用
                let cleanUserId = String(this.currentUser.user_id).trim();
                cleanUserId = cleanUserId.replace(/@c\.us$/i, '').replace(/@s\.whatsapp\.net$/i, '');
                const atIndex = cleanUserId.indexOf('@');
                if (atIndex > 0) {
                    cleanUserId = cleanUserId.substring(0, atIndex);
                }
                updates.user_id = cleanUserId;
            }

            const response = await this.api.updateSingleLink(id, updates);

            if (response.success) {
                // 重新加载链接列表以获取最新数据
                // 缓存会在下次加载时自动更新
                console.log('✅ Link updated');
                return true;
            } else {
                throw new Error(response.error || 'Failed to update link');
            }
        } catch (error) {
            console.error('❌ Failed to update link:', error);
            throw error;
        }
    }

    /**
     * 删除单链接
     */
    async deleteLink(linkId) {
        try {
            console.log('🗑️ Deleting link:', linkId);

            const response = await this.api.deleteSingleLink(linkId);

            if (response.success) {
                // 从缓存中删除
                await this.storage.removeLinkFromCache(linkId);

                // 从列表中删除
                this.links = this.links.filter(link => link.link_id !== linkId);

                console.log('✅ Link deleted');
                return true;
            } else {
                throw new Error(response.error || 'Failed to delete link');
            }
        } catch (error) {
            console.error('❌ Failed to delete link:', error);
            throw error;
        }
    }

    /**
     * 添加群组到单链接
     */
    async addGroup(linkId, groupData) {
        try {
            console.log('📝 Adding group to link:', linkId, groupData);

            const response = await this.api.addGroupToSingleLink(linkId, groupData);

            if (response.success) {
                // 更新缓存
                const cached = await this.storage.getCachedLink(linkId);
                if (cached) {
                    if (!cached.groups) cached.groups = [];
                    cached.groups.push(groupData);
                    await this.storage.saveLinkToCache(cached);
                }

                // 保存到最近使用
                await this.addToRecentGroups(groupData);

                console.log('✅ Group added');
                return response.data;
            } else {
                throw new Error(response.error || 'Failed to add group');
            }
        } catch (error) {
            console.error('❌ Failed to add group:', error);
            throw error;
        }
    }

    /**
     * 更新群组信息
     */
    async updateGroup(linkId, groupId, updates) {
        try {
            console.log('📝 Updating group:', linkId, groupId, updates);

            const response = await this.api.updateGroupInSingleLink(linkId, groupId, updates);

            if (response.success) {
                // 更新缓存
                const cached = await this.storage.getCachedLink(linkId);
                if (cached && cached.groups) {
                    const index = cached.groups.findIndex(g => g.group_id === groupId);
                    if (index !== -1) {
                        cached.groups[index] = {
                            ...cached.groups[index],
                            ...updates
                        };
                        await this.storage.saveLinkToCache(cached);
                    }
                }

                console.log('✅ Group updated');
                return true;
            } else {
                throw new Error(response.error || 'Failed to update group');
            }
        } catch (error) {
            console.error('❌ Failed to update group:', error);
            throw error;
        }
    }

    /**
     * 移除群组
     */
    async removeGroup(linkId, groupId) {
        try {
            console.log('🗑️ Removing group:', linkId, groupId);

            const response = await this.api.removeGroupFromSingleLink(linkId, groupId);

            if (response.success) {
                // 更新缓存
                const cached = await this.storage.getCachedLink(linkId);
                if (cached && cached.groups) {
                    cached.groups = cached.groups.filter(g => g.group_id !== groupId);
                    await this.storage.saveLinkToCache(cached);
                }

                console.log('✅ Group removed');
                return true;
            } else {
                throw new Error(response.error || 'Failed to remove group');
            }
        } catch (error) {
            console.error('❌ Failed to remove group:', error);
            throw error;
        }
    }

    /**
     * 获取统计信息
     */
    async getStatistics(linkId) {
        try {
            console.log('📊 Loading statistics:', linkId);

            const response = await this.api.getSingleLinkStatistics(linkId);

            if (response.success) {
                console.log('✅ Statistics loaded');
                return response.data;
            } else {
                throw new Error(response.error || 'Failed to load statistics');
            }
        } catch (error) {
            console.error('❌ Failed to load statistics:', error);
            throw error;
        }
    }

    /**
     * 从WhatsApp获取当前聊天的群组列表
     * 使用 WPPBridgeClient 通过桥接获取群组信息（解决上下文隔离问题）
     * 只使用 window.WPP?.group?.getAllGroups 获取群组信息，不降级处理
     */
    async getWhatsAppGroups() {
        try {
            console.log('📥 Loading WhatsApp groups...');

            // ======================================================
            // 使用 WPPBridgeClient 通过桥接获取群组（解决上下文隔离问题）
            // ======================================================
            
            // 确保桥接客户端已初始化
            if (!window.WPPBridgeClient) {
                throw new Error('WPPBridgeClient 未加载，请刷新页面重试');
            }
            
            // 等待桥接客户端就绪
            if (!window.WPPBridgeClient.isReady) {
                console.log('⏳ 等待桥接客户端就绪...');
                await new Promise((resolve, reject) => {
                    const timeout = setTimeout(() => {
                        reject(new Error('桥接客户端就绪超时'));
                    }, 10000); // 10秒超时
                    
                    const checkReady = () => {
                        if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                            clearTimeout(timeout);
                            resolve();
                        } else {
                            setTimeout(checkReady, 100);
                        }
                    };
                    
                    // 如果桥接客户端正在初始化，等待就绪事件
                    if (window.WPPBridgeClient) {
                        document.addEventListener('wppBridgeClientReady', () => {
                            clearTimeout(timeout);
                            resolve();
                        }, { once: true });
                        
                        // 同时轮询检查
                        checkReady();
                    } else {
                        clearTimeout(timeout);
                        reject(new Error('WPPBridgeClient 未加载'));
                    }
                });
            }
            
            console.log('🔍 使用 WPPBridgeClient.getAllGroups() 获取群组...');
            
            // 通过桥接客户端获取群组
            const allGroups = await window.WPPBridgeClient.getAllGroups();
            
            if (!Array.isArray(allGroups)) {
                throw new Error('获取到的群组数据格式不正确');
            }
            
            console.log(`✅ [WPPBridgeClient.getAllGroups] 获取到 ${allGroups.length} 个群组`);
            
            // 使用 Map 进行去重（参考消息群发模块的实现）
            const groupsMap = new Map();
            
            // 处理群组数据（桥接已返回序列化的简单对象，包括邀请链接）
            for (const group of allGroups) {
                try {
                    // 获取群组ID（桥接已序列化，但需要确保是字符串格式）
                    let groupId = group.group_id || group.id;
                    
                    // 如果 groupId 是对象，提取 _serialized
                    if (groupId && typeof groupId === 'object') {
                        groupId = groupId._serialized || groupId.toString();
                    }
                    
                    // 如果仍然没有 groupId，尝试从 id 字段获取
                    if (!groupId && group.id) {
                        if (typeof group.id === 'string') {
                            groupId = group.id;
                        } else if (group.id._serialized) {
                            groupId = group.id._serialized;
                        } else {
                            groupId = String(group.id);
                        }
                    }
                    
                    if (!groupId) {
                        console.warn('⚠️ 跳过无效群组对象:', group);
                        continue;
                    }
                    
                    // 检查是否已存在（去重）
                    if (groupsMap.has(groupId)) {
                        console.log(`⚠️ 跳过重复群组: ${groupId}`);
                        continue;
                    }
                    
                    // 桥接已返回序列化的数据（包括邀请链接），直接使用
                    const groupData = {
                        group_id: groupId,
                        group_name: group.group_name || group.name || group.subject || groupId,
                        current_members: group.current_members || 0,
                        max_members: group.max_members || 256,
                        invite_link: group.invite_link || null  // 桥接脚本已经获取了邀请链接
                    };
                    
                    // 打印邀请链接状态
                    if (groupData.invite_link) {
                        console.log(`✅ 群组 "${groupData.group_name}" 有邀请链接: ${groupData.invite_link}`);
                    } else {
                        console.log(`ℹ️ 群组 "${groupData.group_name}" 无邀请链接`);
                    }

                    // 添加到 Map（去重）
                    groupsMap.set(groupId, groupData);
                } catch (e) {
                    console.warn('⚠️ 处理群组时出错:', e.message);
                }
            }
            
            // 从 Map 中提取去重后的群组列表
            const groups = Array.from(groupsMap.values());
            
            console.log(`✅ 成功处理 ${groups.length} 个群组（已去重，原始数量: ${allGroups.length}）`);
            return groups;
            
        } catch (error) {
            console.error('❌ 获取WhatsApp群组失败:', error);
            throw error; // 抛出错误而不是返回空数组，让调用者知道失败
        }
    }

    /**
     * 添加到最近使用的群组
     */
    async addToRecentGroups(group) {
        try {
            const recent = await this.storage.getRecentGroups();
            
            // 移除重复项
            const filtered = recent.filter(g => g.group_id !== group.group_id);
            
            // 添加到开头
            filtered.unshift(group);
            
            // 保存
            await this.storage.saveRecentGroups(filtered);
        } catch (error) {
            console.error('❌ Failed to add to recent groups:', error);
        }
    }

    /**
     * 复制链接到剪贴板
     */
    async copyLinkToClipboard(url) {
        try {
            await navigator.clipboard.writeText(url);
            console.log('✅ Link copied to clipboard');
            return true;
        } catch (error) {
            console.error('❌ Failed to copy to clipboard:', error);
            
            // 降级方案
            try {
                const textArea = document.createElement('textarea');
                textArea.value = url;
                textArea.style.position = 'fixed';
                textArea.style.left = '-999999px';
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
                return true;
            } catch (e) {
                console.error('❌ Fallback copy also failed:', e);
                return false;
            }
        }
    }
}

// 暴露到全局
window.GroupSingleLinkCore = GroupSingleLinkCore;

