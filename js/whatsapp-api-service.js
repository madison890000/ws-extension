/**
 * WhatsApp API Service - 统一的 WA-JS/WPP 访问抽象层
 * 
 * 功能：
 * - 解决上下文隔离问题（Content Script ←→ Page Context）
 * - 提供统一的API接口给所有模块使用
 * - 自动缓存（5秒TTL，避免频繁调用）
 * - 递归保护（防止重复调用导致栈溢出）
 * - 统一的错误处理和重试机制
 * - 智能去重（基于ID）
 * 
 * 架构：
 * ┌───────────────────┐
 * │  各个模块使用     │ (消息群发、群组管理、联系人导出等)
 * └────────┬──────────┘
 *          │ 调用统一API
 *          ▼
 * ┌───────────────────────────────────────┐
 * │  WhatsAppAPIService (本文件)          │ ⬅️ 新增抽象层
 * │  • 缓存管理                           │
 * │  • 递归保护                           │
 * │  • 错误处理                           │
 * │  • 数据去重                           │
 * └────────┬──────────────────────────────┘
 *          │ 依赖
 *          ▼
 * ┌───────────────────────────────────────┐
 * │  WPPBridgeClient (已存在)             │ Content Script (ISOLATED)
 * │  • 提供基础API                        │
 * └────────┬──────────────────────────────┘
 *          │ postMessage
 *          ▼
 * ┌───────────────────────────────────────┐
 * │  WPP Bridge (已存在)                  │ Page Context (MAIN)
 * │  • 访问 window.WPP                    │
 * └───────────────────────────────────────┘
 * 
 * 使用示例：
 * ```javascript
 * // 等待服务就绪
 * await window.WhatsAppAPI.waitReady();
 * 
 * // 获取所有联系人（自动缓存、去重、递归保护）
 * const contacts = await window.WhatsAppAPI.getAllContacts();
 * 
 * // 获取所有群组
 * const groups = await window.WhatsAppAPI.getAllGroups();
 * 
 * // 发送消息
 * await window.WhatsAppAPI.sendTextMessage(chatId, text);
 * 
 * // 强制刷新缓存
 * const freshGroups = await window.WhatsAppAPI.getAllGroups({ forceRefresh: true });
 * 
 * // 清除所有缓存
 * window.WhatsAppAPI.clearCache();
 * ```
 * 
 * 版本: 1.0.0
 * 创建: 2025-01-27
 */

(function(window) {
    'use strict';
    
    // 防止重复加载
    if (window.WhatsAppAPIService) {
        console.warn('[WhatsAppAPI] ⚠️ 服务已存在，跳过重复初始化');
        return;
    }
    
    // 只在主框架中初始化（优化性能）
    if (window !== window.top) {
        console.log('[WhatsAppAPI] ℹ️ 检测到 iframe 环境，跳过初始化（服务只在主框架中运行）');
        return;
    }
    
    class WhatsAppAPIService {
        constructor() {
            // 初始化状态
            this.isReady = false;
            this.isInitializing = false;
            this.initPromise = null;
            
            // 缓存配置
            this.cache = {
                contacts: { 
                    data: null, 
                    timestamp: 0, 
                    ttl: 5000,      // 5秒缓存
                    inProgress: false 
                },
                groups: { 
                    data: null, 
                    timestamp: 0, 
                    ttl: 5000,      // 5秒缓存
                    inProgress: false 
                },
                chats: { 
                    data: null, 
                    timestamp: 0, 
                    ttl: 5000,      // 5秒缓存
                    inProgress: false 
                }
            };
            
            // 统计信息
            this.stats = {
                contactsCalls: 0,
                contactsCacheHits: 0,
                groupsCalls: 0,
                groupsCacheHits: 0,
                messagesSent: 0,
                errors: 0
            };
            
            console.log('[WhatsAppAPI] 📦 服务实例已创建');
        }
        
        /**
         * 初始化服务（只执行一次）
         * @returns {Promise<boolean>} 初始化是否成功
         */
        async init() {
            // 如果已经初始化完成
            if (this.isReady) {
                console.log('[WhatsAppAPI] ✅ 服务已就绪，跳过初始化');
                return true;
            }
            
            // 如果正在初始化，返回现有的Promise
            if (this.initPromise) {
                console.log('[WhatsAppAPI] ⏳ 等待现有初始化完成...');
                return this.initPromise;
            }
            
            // 开始新的初始化
            this.isInitializing = true;
            this.initPromise = this._performInit();
            
            return this.initPromise;
        }
        
        /**
         * 执行实际的初始化
         * @private
         */
        async _performInit() {
            console.log('[WhatsAppAPI] 🚀 开始初始化服务...');
            
            try {
                // 步骤1: 加载 WA-JS
                await this._loadWaJs();
                console.log('[WhatsAppAPI] ✅ WA-JS 已加载');
                
                // 步骤2: 等待 WPPBridgeClient 加载
                await this._waitForBridgeClient();
                console.log('[WhatsAppAPI] ✅ WPPBridgeClient 已加载');
                
                // 步骤3: 等待 WPPBridgeClient 就绪
                if (!window.WPPBridgeClient.isReady) {
                    console.log('[WhatsAppAPI] ⏳ 等待 WPPBridgeClient 初始化...');
                    await this._waitForBridgeClientReady();
                }
                console.log('[WhatsAppAPI] ✅ WPPBridgeClient 已就绪');
                
                // 步骤4: 验证核心API可用性
                const wppStatus = await this._verifyWPPAvailability();
                if (!wppStatus.available) {
                    throw new Error('WPP 不可用');
                }
                console.log('[WhatsAppAPI] ✅ WPP 可用，版本:', wppStatus);
                
                // 初始化完成
                this.isReady = true;
                this.isInitializing = false;
                
                console.log('[WhatsAppAPI] ✨ 服务初始化完成');
                console.log('[WhatsAppAPI] 📊 可用API:', this._getAvailableAPIs());
                
                // 触发就绪事件
                document.dispatchEvent(new CustomEvent('whatsappApiServiceReady', {
                    detail: {
                        timestamp: Date.now(),
                        version: '1.0.0'
                    }
                }));
                
                return true;
                
            } catch (error) {
                this.isInitializing = false;
                this.isReady = false;
                this.stats.errors++;
                
                console.error('[WhatsAppAPI] ❌ 初始化失败:', error);
                
                // 触发错误事件
                document.dispatchEvent(new CustomEvent('whatsappApiServiceError', {
                    detail: {
                        error: error.message,
                        timestamp: Date.now()
                    }
                }));
                
                throw error;
            }
        }
        
        /**
         * 加载 WA-JS
         * @private
         */
        async _loadWaJs() {
            console.log('[WhatsAppAPI] 🔄 加载 WA-JS...');
            
            // 检查 WaJsLoader 是否存在
            if (!window.WaJsLoader) {
                console.warn('[WhatsAppAPI] ⚠️ WaJsLoader 未加载，跳过 WA-JS 加载');
                console.warn('[WhatsAppAPI] ℹ️ 将依赖于页面自带的 WPP');
                return;
            }
            
            try {
                // 使用 WaJsLoader 加载 WA-JS
                await window.WaJsLoader.load();
                console.log('[WhatsAppAPI] ✅ WA-JS 加载成功');
            } catch (error) {
                console.warn('[WhatsAppAPI] ⚠️ WA-JS 加载失败:', error);
                console.warn('[WhatsAppAPI] ℹ️ 将依赖于页面自带的 WPP');
            }
        }
        
        /**
         * 等待 WPPBridgeClient 加载
         * @private
         */
        _waitForBridgeClient() {
            return new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error('等待 WPPBridgeClient 加载超时（10秒）'));
                }, 10000);
                
                const check = () => {
                    if (window.WPPBridgeClient) {
                        clearTimeout(timeout);
                        resolve();
                    } else {
                        setTimeout(check, 100);
                    }
                };
                
                check();
            });
        }
        
        /**
         * 等待 WPPBridgeClient 就绪
         * @private
         */
        _waitForBridgeClientReady() {
            return new Promise((resolve, reject) => {
                // 如果已经就绪
                if (window.WPPBridgeClient.isReady) {
                    resolve();
                    return;
                }
                
                const timeout = setTimeout(() => {
                    reject(new Error('等待 WPPBridgeClient 就绪超时（15秒）'));
                }, 15000);
                
                // 监听就绪事件
                document.addEventListener('wppBridgeClientReady', () => {
                    clearTimeout(timeout);
                    resolve();
                }, { once: true });
            });
        }
        
        /**
         * 验证 WPP 可用性
         * @private
         */
        async _verifyWPPAvailability() {
            console.log('[WhatsAppAPI] 🔍 验证 WPP 可用性...');
            
            // 重试机制：最多等待 30 秒
            const maxRetries = 30;
            const retryInterval = 1000; // 1秒
            
            for (let i = 0; i < maxRetries; i++) {
                try {
                    const status = await window.WPPBridgeClient.checkWPP();
                    console.log(`[WhatsAppAPI] 📊 WPP 状态检查 (${i + 1}/${maxRetries}):`, status);
                    
                    if (status.available) {
                        console.log('[WhatsAppAPI] ✅ WPP 可用');
                        return status;
                    }
                    
                    // WPP 未加载，等待重试
                    console.log(`[WhatsAppAPI] ⏳ WPP 未就绪，${retryInterval}ms 后重试...`);
                    await new Promise(resolve => setTimeout(resolve, retryInterval));
                    
                } catch (error) {
                    console.warn(`[WhatsAppAPI] ⚠️ WPP 状态检查失败 (${i + 1}/${maxRetries}):`, error);
                    
                    // 继续重试
                    if (i < maxRetries - 1) {
                        await new Promise(resolve => setTimeout(resolve, retryInterval));
                    }
                }
            }
            
            // 所有重试都失败
            console.error('[WhatsAppAPI] ❌ WPP 在 30 秒内未就绪');
            return { available: false, ready: false };
        }
        
        /**
         * 获取可用的API列表
         * @private
         */
        _getAvailableAPIs() {
            return [
                'getAllContacts()',
                'getAllGroups()',
                'getAllChats()',
                'getUnsavedContacts()',
                'sendTextMessage(chatId, text)',
                'getActiveChat()',
                'getGroupParticipants(groupId)',
                'getContactInfo(contactId)',
                'clearCache()',
                'getStats()'
            ];
        }
        
        // ========================================
        // 公共API - 联系人管理
        // ========================================
        
        /**
         * 获取所有联系人（带缓存和递归保护）
         * @param {Object} options - 选项
         * @param {boolean} options.forceRefresh - 强制刷新缓存
         * @returns {Promise<Array>} 联系人列表
         */
        async getAllContacts(options = {}) {
            this._ensureReady();
            
            const { forceRefresh = false } = options;
            this.stats.contactsCalls++;
            
            // 递归保护
            if (this.cache.contacts.inProgress) {
                console.warn('[WhatsAppAPI] ⚠️ getAllContacts 已在执行中，等待完成...');
                // 等待当前执行完成
                return this._waitForCacheUpdate('contacts');
            }
            
            // 缓存检查
            if (!forceRefresh && this._isCacheValid('contacts')) {
                console.log('[WhatsAppAPI] 📦 返回缓存的联系人数据');
                this.stats.contactsCacheHits++;
                return this.cache.contacts.data;
            }
            
            // 标记执行中
            this.cache.contacts.inProgress = true;
            
            try {
                console.log('[WhatsAppAPI] 🔄 获取联系人...');
                const contacts = await window.WPPBridgeClient.getAllContacts();
                
                // 数据处理：去重
                const uniqueContacts = this._deduplicateById(contacts);
                
                // 更新缓存
                this.cache.contacts = {
                    data: uniqueContacts,
                    timestamp: Date.now(),
                    ttl: 5000,
                    inProgress: false
                };
                
                console.log(`[WhatsAppAPI] ✅ 获取 ${uniqueContacts.length} 个联系人`);
                return uniqueContacts;
                
            } catch (error) {
                this.stats.errors++;
                console.error('[WhatsAppAPI] ❌ 获取联系人失败:', error);
                this.cache.contacts.inProgress = false;
                throw new Error(`获取联系人失败: ${error.message}`);
            }
        }
        
        /**
         * 获取所有群组（带缓存和递归保护）
         * @param {Object} options - 选项
         * @param {boolean} options.forceRefresh - 强制刷新缓存
         * @returns {Promise<Array>} 群组列表
         */
        async getAllGroups(options = {}) {
            this._ensureReady();
            
            const { forceRefresh = false } = options;
            this.stats.groupsCalls++;
            
            // 递归保护
            if (this.cache.groups.inProgress) {
                console.warn('[WhatsAppAPI] ⚠️ getAllGroups 已在执行中，等待完成...');
                return this._waitForCacheUpdate('groups');
            }
            
            // 缓存检查
            if (!forceRefresh && this._isCacheValid('groups')) {
                console.log('[WhatsAppAPI] 📦 返回缓存的群组数据');
                this.stats.groupsCacheHits++;
                return this.cache.groups.data;
            }
            
            // 标记执行中
            this.cache.groups.inProgress = true;
            
            try {
                console.log('[WhatsAppAPI] 🔄 获取群组...');
                const groups = await window.WPPBridgeClient.getAllGroups();
                
                // 数据处理：去重
                const uniqueGroups = this._deduplicateById(groups, ['id', 'group_id']);
                
                // 更新缓存
                this.cache.groups = {
                    data: uniqueGroups,
                    timestamp: Date.now(),
                    ttl: 5000,
                    inProgress: false
                };
                
                console.log(`[WhatsAppAPI] ✅ 获取 ${uniqueGroups.length} 个群组`);
                return uniqueGroups;
                
            } catch (error) {
                this.stats.errors++;
                console.error('[WhatsAppAPI] ❌ 获取群组失败:', error);
                this.cache.groups.inProgress = false;
                throw new Error(`获取群组失败: ${error.message}`);
            }
        }
        
        /**
         * 获取所有聊天（非群组）
         * @param {Object} options - 选项
         * @param {boolean} options.forceRefresh - 强制刷新缓存
         * @returns {Promise<Array>} 聊天列表
         */
        async getAllChats(options = {}) {
            this._ensureReady();
            
            const { forceRefresh = false } = options;
            
            if (this.cache.chats.inProgress) {
                console.warn('[WhatsAppAPI] ⚠️ getAllChats 已在执行中，等待完成...');
                return this._waitForCacheUpdate('chats');
            }
            
            if (!forceRefresh && this._isCacheValid('chats')) {
                console.log('[WhatsAppAPI] 📦 返回缓存的聊天数据');
                return this.cache.chats.data;
            }
            
            this.cache.chats.inProgress = true;
            
            try {
                console.log('[WhatsAppAPI] 🔄 获取聊天...');
                const chats = await window.WPPBridgeClient.getAllChats();
                
                const uniqueChats = this._deduplicateById(chats);
                
                this.cache.chats = {
                    data: uniqueChats,
                    timestamp: Date.now(),
                    ttl: 5000,
                    inProgress: false
                };
                
                console.log(`[WhatsAppAPI] ✅ 获取 ${uniqueChats.length} 个聊天`);
                return uniqueChats;
                
            } catch (error) {
                this.stats.errors++;
                console.error('[WhatsAppAPI] ❌ 获取聊天失败:', error);
                this.cache.chats.inProgress = false;
                throw new Error(`获取聊天失败: ${error.message}`);
            }
        }
        
        /**
         * 获取未保存的联系人
         * @returns {Promise<Array>} 未保存联系人列表
         */
        async getUnsavedContacts() {
            this._ensureReady();
            
            try {
                console.log('[WhatsAppAPI] 🔄 获取未保存的联系人...');
                const contacts = await window.WPPBridgeClient.getUnsavedContacts();
                console.log(`[WhatsAppAPI] ✅ 获取 ${contacts.length} 个未保存联系人`);
                return contacts;
            } catch (error) {
                this.stats.errors++;
                console.error('[WhatsAppAPI] ❌ 获取未保存联系人失败:', error);
                throw new Error(`获取未保存联系人失败: ${error.message}`);
            }
        }
        
        // ========================================
        // 公共API - 消息发送
        // ========================================
        
        /**
         * 发送文本消息
         * @param {string} chatId - 聊天ID
         * @param {string} text - 文本内容
         * @returns {Promise<Object>} 发送结果
         */
        async sendTextMessage(chatId, text) {
            this._ensureReady();
            
            try {
                console.log(`[WhatsAppAPI] 📤 发送消息到 ${chatId}`);
                const result = await window.WPPBridgeClient.sendTextMessage(chatId, text);
                this.stats.messagesSent++;
                console.log(`[WhatsAppAPI] ✅ 消息发送成功`);
                return result;
            } catch (error) {
                this.stats.errors++;
                console.error('[WhatsAppAPI] ❌ 发送消息失败:', error);
                throw new Error(`发送消息失败: ${error.message}`);
            }
        }
        
        /**
         * 获取当前活动聊天
         * @returns {Promise<Object|null>} 活动聊天对象
         */
        async getActiveChat() {
            this._ensureReady();
            
            try {
                const activeChat = await window.WPPBridgeClient.getActiveChat();
                return activeChat;
            } catch (error) {
                console.error('[WhatsAppAPI] ❌ 获取活动聊天失败:', error);
                throw new Error(`获取活动聊天失败: ${error.message}`);
            }
        }
        
        // ========================================
        // 公共API - 群组管理
        // ========================================
        
        /**
         * 获取群组参与者
         * @param {string} groupId - 群组ID
         * @returns {Promise<Object>} 包含群组信息和参与者列表
         */
        async getGroupParticipants(groupId) {
            this._ensureReady();
            
            try {
                console.log(`[WhatsAppAPI] 🔄 获取群组 ${groupId} 的参与者...`);
                const result = await window.WPPBridgeClient.getGroupParticipants(groupId);
                console.log(`[WhatsAppAPI] ✅ 获取 ${result.participants?.length || 0} 个参与者`);
                return result;
            } catch (error) {
                this.stats.errors++;
                console.error('[WhatsAppAPI] ❌ 获取群组参与者失败:', error);
                throw new Error(`获取群组参与者失败: ${error.message}`);
            }
        }
        
        /**
         * 获取联系人详细信息
         * @param {string} contactId - 联系人ID
         * @returns {Promise<Object>} 联系人信息
         */
        async getContactInfo(contactId) {
            this._ensureReady();
            
            try {
                const info = await window.WPPBridgeClient.getContactInfo(contactId);
                return info;
            } catch (error) {
                console.error('[WhatsAppAPI] ❌ 获取联系人信息失败:', error);
                throw new Error(`获取联系人信息失败: ${error.message}`);
            }
        }
        
        // ========================================
        // 状态（Status）相关方法
        // ========================================
        
        /**
         * 获取我的状态查看记录（排行榜功能）
         * @returns {Promise<Object|null>} 状态对象，包含 readKeys, readCount 等
         */
        async getMyStatus() {
            this._ensureReady();
            
            try {
                console.log('[WhatsAppAPI] 📱 获取状态查看记录...');
                const result = await window.WPPBridgeClient.getStatusV2();
                
                if (!result) {
                    console.log('[WhatsAppAPI] ℹ️ 没有状态数据');
                    return null;
                }
                
                console.log('[WhatsAppAPI] ✅ 成功获取状态查看记录:', {
                    readCount: result.readCount,
                    totalCount: result.totalCount,
                    hasReadKeys: !!result.readKeys
                });
                return result;
            } catch (error) {
                console.error('[WhatsAppAPI] ❌ 获取状态查看记录失败:', error);
                throw new Error(`获取状态查看记录失败: ${error.message}`);
            }
        }
        
        /**
         * 获取联系人信息（通过ID）
         * @param {string} contactId - 联系人ID
         * @returns {Promise<Object>} 联系人信息
         */
        async getContact(contactId) {
            this._ensureReady();
            
            try {
                console.log('[WhatsAppAPI] 👤 获取联系人:', contactId);
                const result = await window.WPPBridgeClient.getContact(contactId);
                
                if (!result) {
                    console.warn('[WhatsAppAPI] ⚠️ 联系人不存在:', contactId);
                    return null;
                }
                
                return result;
            } catch (error) {
                console.error('[WhatsAppAPI] ❌ 获取联系人失败:', error);
                throw new Error(`获取联系人失败: ${error.message}`);
            }
        }
        
        /**
         * 批量获取联系人信息
         * @param {Array<string>} contactIds - 联系人ID列表
         * @returns {Promise<Array>} 联系人信息列表
         */
        async getContacts(contactIds) {
            this._ensureReady();
            
            if (!Array.isArray(contactIds) || contactIds.length === 0) {
                return [];
            }
            
            try {
                console.log(`[WhatsAppAPI] 👥 批量获取 ${contactIds.length} 个联系人...`);
                
                // 并发获取，但限制并发数
                const batchSize = 5;
                const results = [];
                
                for (let i = 0; i < contactIds.length; i += batchSize) {
                    const batch = contactIds.slice(i, i + batchSize);
                    const batchResults = await Promise.allSettled(
                        batch.map(id => this.getContact(id))
                    );
                    
                    // 过滤成功的结果
                    batchResults.forEach((result, index) => {
                        if (result.status === 'fulfilled' && result.value) {
                            results.push(result.value);
                        } else if (result.status === 'rejected') {
                            console.warn(`[WhatsAppAPI] ⚠️ 获取联系人失败: ${batch[index]}`, result.reason);
                        }
                    });
                }
                
                console.log(`[WhatsAppAPI] ✅ 成功获取 ${results.length}/${contactIds.length} 个联系人`);
                return results;
            } catch (error) {
                console.error('[WhatsAppAPI] ❌ 批量获取联系人失败:', error);
                throw new Error(`批量获取联系人失败: ${error.message}`);
            }
        }
        
        // ========================================
        // 工具方法
        // ========================================
        
        /**
         * 等待服务就绪
         * @param {number} timeout - 超时时间（毫秒）
         * @returns {Promise<boolean>}
         */
        async waitReady(timeout = 30000) {
            if (this.isReady) {
                return true;
            }
            
            return new Promise((resolve, reject) => {
                const timer = setTimeout(() => {
                    reject(new Error('等待 WhatsAppAPI 服务就绪超时'));
                }, timeout);
                
                document.addEventListener('whatsappApiServiceReady', () => {
                    clearTimeout(timer);
                    resolve(true);
                }, { once: true });
                
                // 如果还没开始初始化，立即初始化
                if (!this.isInitializing && !this.isReady) {
                    this.init().catch(reject);
                }
            });
        }
        
        /**
         * 清除所有缓存
         */
        clearCache() {
            console.log('[WhatsAppAPI] 🗑️ 清除所有缓存');
            
            Object.keys(this.cache).forEach(key => {
                this.cache[key] = {
                    data: null,
                    timestamp: 0,
                    ttl: 5000,
                    inProgress: false
                };
            });
        }
        
        /**
         * 清除特定类型的缓存
         * @param {string} type - 缓存类型 (contacts|groups|chats)
         */
        clearCacheType(type) {
            if (this.cache[type]) {
                console.log(`[WhatsAppAPI] 🗑️ 清除 ${type} 缓存`);
                this.cache[type] = {
                    data: null,
                    timestamp: 0,
                    ttl: 5000,
                    inProgress: false
                };
            }
        }
        
        /**
         * 获取统计信息
         * @returns {Object} 统计数据
         */
        getStats() {
            const cacheStats = {};
            Object.keys(this.cache).forEach(key => {
                const cache = this.cache[key];
                cacheStats[key] = {
                    cached: !!cache.data,
                    itemCount: cache.data ? cache.data.length : 0,
                    age: cache.timestamp ? Date.now() - cache.timestamp : 0,
                    valid: this._isCacheValid(key)
                };
            });
            
            return {
                ...this.stats,
                cache: cacheStats,
                isReady: this.isReady,
                cacheHitRate: {
                    contacts: this.stats.contactsCalls > 0 
                        ? (this.stats.contactsCacheHits / this.stats.contactsCalls * 100).toFixed(2) + '%'
                        : '0%',
                    groups: this.stats.groupsCalls > 0 
                        ? (this.stats.groupsCacheHits / this.stats.groupsCalls * 100).toFixed(2) + '%'
                        : '0%'
                }
            };
        }
        
        // ========================================
        // 私有方法
        // ========================================
        
        /**
         * 确保服务已就绪
         * @private
         */
        _ensureReady() {
            if (!this.isReady) {
                throw new Error('WhatsAppAPI 服务未就绪，请先调用 init() 或 waitReady()');
            }
        }
        
        /**
         * 检查缓存是否有效
         * @private
         */
        _isCacheValid(key) {
            const cache = this.cache[key];
            if (!cache || !cache.data || cache.inProgress) {
                return false;
            }
            
            const age = Date.now() - cache.timestamp;
            return age < cache.ttl;
        }
        
        /**
         * 等待缓存更新完成
         * @private
         */
        _waitForCacheUpdate(key) {
            return new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error(`等待 ${key} 缓存更新超时`));
                }, 30000);
                
                const check = () => {
                    if (!this.cache[key].inProgress) {
                        clearTimeout(timeout);
                        resolve(this.cache[key].data);
                    } else {
                        setTimeout(check, 100);
                    }
                };
                
                check();
            });
        }
        
        /**
         * 根据 ID 去重
         * @private
         * @param {Array} items - 数据数组
         * @param {Array} idFields - ID字段名数组
         * @returns {Array} 去重后的数组
         */
        _deduplicateById(items, idFields = ['id']) {
            if (!Array.isArray(items)) {
                return [];
            }
            
            const map = new Map();
            
            items.forEach(item => {
                // 尝试多个可能的 ID 字段
                let id = null;
                for (const field of idFields) {
                    if (item[field]) {
                        id = item[field];
                        break;
                    }
                }
                
                // 如果所有字段都没有，尝试其他常见字段
                if (!id) {
                    id = item.chatId || item.group_id || item._serialized;
                }
                
                // 只保留第一个出现的项
                if (id && !map.has(id)) {
                    map.set(id, item);
                }
            });
            
            return Array.from(map.values());
        }
    }
    
    // ========================================
    // 初始化并暴露全局单例
    // ========================================
    
    
    // 创建全局单例
    const apiInstance = new WhatsAppAPIService();
    
    // 使用 Object.defineProperty 防止被覆盖或删除
    Object.defineProperty(window, 'WhatsAppAPIService', {
        value: WhatsAppAPIService,
        writable: false,      // 不可重写
        configurable: false,  // 不可删除
        enumerable: true      // 可枚举
    });
    
    Object.defineProperty(window, 'WhatsAppAPI', {
        value: apiInstance,
        writable: false,      // 不可重写
        configurable: false,  // 不可删除
        enumerable: true      // 可枚举
    });
    
    
    // 自动初始化（异步，不阻塞其他脚本）
    window.WhatsAppAPI.init().then(() => {
        
    }).catch(error => {
        console.error('[WhatsAppAPI] ❌ 自动初始化失败，可稍后手动调用 init():', error);
    });
    
})(window);
