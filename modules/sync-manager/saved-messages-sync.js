/**
 * 保存消息同步模块
 * Saved Messages Sync Module
 * 
 * 为保存的消息提供 API 和本地存储同步功能
 * Requirements: 5.1, 5.2, 5.3, 5.4
 */

import { SyncManager, createSyncManager } from './index.js';

/**
 * 保存消息同步管理器
 * 提供消息模板的双向同步功能
 */
export class SavedMessagesSync {
    /**
     * @param {Object} options - 配置选项
     * @param {Object} [options.apiClient] - API 客户端
     * @param {string} [options.userId] - 用户 ID
     */
    constructor(options = {}) {
        this.apiClient = options.apiClient || null;
        // 如果没有传入 userId，尝试自动获取
        this.userId = options.userId || this._tryGetCurrentUserId();
        this.storageKey = 'saved_messages';
        this.syncManager = null;
        this.listeners = new Set();
        this.initialized = false;
        
        if (this.userId) {
            console.log('[SavedMessagesSync] Constructor - userId:', this.userId);
        } else {
            console.warn('[SavedMessagesSync] Constructor - userId not available yet');
        }
    }

    /**
     * 尝试获取当前用户ID（构造函数中使用，不输出警告）
     * @returns {string|null}
     * @private
     */
    _tryGetCurrentUserId() {
        // 方法1: 从全局变量 mEandMe 获取
        if (typeof window.mEandMe !== 'undefined' && window.mEandMe !== null && 
            window.mEandMe.user && window.mEandMe.user !== '0000000000') {
            return window.mEandMe.user;
        }
        
        // 方法2: 从全局变量 mEandMe22 获取
        if (typeof window.mEandMe22 !== 'undefined' && window.mEandMe22 !== null && 
            window.mEandMe22.user && window.mEandMe22.user !== '0000000000') {
            return window.mEandMe22.user;
        }
        
        // 方法3: 从 localStorage 缓存获取
        const cachedUserId = localStorage.getItem('whatsup_current_user_id');
        if (cachedUserId && cachedUserId !== 'device_' && !cachedUserId.startsWith('temp_')) {
            return cachedUserId;
        }
        
        return null;
    }

    /**
     * 初始化
     * @param {Object} [apiClient] - API 客户端
     * @param {string} [userId] - 用户 ID
     */
    async init(apiClient, userId) {
        if (this.initialized) return;

        if (apiClient) this.apiClient = apiClient;
        
        // 如果没有传入 userId，等待并自动获取当前 WhatsApp 账号
        if (userId) {
            this.userId = userId;
            console.log('[SavedMessagesSync] 使用传入的 userId:', this.userId);
        } else {
            // 等待获取真实的 WhatsApp 用户ID
            this.userId = await this._waitForUserId();
            console.log('[SavedMessagesSync] 自动获取的 userId:', this.userId);
        }

        // 缓存 userId
        if (this.userId && !this.userId.startsWith('device_') && !this.userId.startsWith('temp_')) {
            localStorage.setItem('whatsup_current_user_id', this.userId);
        }

        // 创建 SyncManager
        this.syncManager = createSyncManager({
            apiClient: this.apiClient ? this._createApiAdapter() : null,
            storagePrefix: 'whatsup_messages_',
            autoSync: true,
            autoInit: false
        });

        // 监听同步事件
        this.syncManager.addListener((event, data) => {
            this._notifyListeners(event, data);
        });

        await this.syncManager.init();
        
        // 设置 userId 监听器（监听账号切换）
        this._setupUserIdWatcher();
        
        this.initialized = true;

        console.log('[SavedMessagesSync] ✅ 初始化完成，userId:', this.userId);
    }

    /**
     * 设置 userId 监听器（监听账号切换）
     * @private
     */
    _setupUserIdWatcher() {
        // 定期检查 userId 是否变化（用于账号切换场景）
        this._userIdWatcherInterval = setInterval(() => {
            const currentUserId = this._tryGetCurrentUserId();
            
            // 如果检测到真实的用户ID，且与当前不同
            if (currentUserId && 
                !currentUserId.startsWith('device_') && 
                !currentUserId.startsWith('temp_') &&
                currentUserId !== this.userId) {
                
                console.log('[SavedMessagesSync] 🔄 检测到账号切换:', {
                    old: this.userId,
                    new: currentUserId
                });
                
                this.setUserId(currentUserId);
            }
        }, 5000); // 每5秒检查一次
    }

    /**
     * 等待并获取当前用户ID（从 WhatsApp）
     * @param {number} [timeout=10000] - 超时时间（毫秒）
     * @returns {Promise<string>}
     * @private
     */
    async _waitForUserId(timeout = 10000) {
        const startTime = Date.now();
        
        // 先尝试直接获取
        const immediateUserId = this._tryGetCurrentUserId();
        if (immediateUserId && !immediateUserId.startsWith('device_')) {
            console.log('[SavedMessagesSync] 立即获取到 userId:', immediateUserId);
            return immediateUserId;
        }
        
        console.log('[SavedMessagesSync] 等待 WhatsApp 用户信息加载...');
        
        // 等待 mEandMe 变量可用
        return new Promise((resolve) => {
            const checkInterval = setInterval(() => {
                const userId = this._tryGetCurrentUserId();
                
                // 如果获取到真实的用户ID（不是设备ID）
                if (userId && !userId.startsWith('device_') && !userId.startsWith('temp_')) {
                    clearInterval(checkInterval);
                    console.log('[SavedMessagesSync] ✅ 成功获取 userId:', userId);
                    resolve(userId);
                    return;
                }
                
                // 超时处理
                if (Date.now() - startTime > timeout) {
                    clearInterval(checkInterval);
                    const fallbackId = userId || this._getOrCreateDeviceId();
                    console.warn('[SavedMessagesSync] ⚠️ 超时，使用降级方案:', fallbackId);
                    resolve(fallbackId);
                }
            }, 100); // 每100ms检查一次
        });
    }

    /**
     * 获取当前用户ID（从 WhatsApp）- 同步版本
     * @returns {string}
     * @private
     */
    _getCurrentUserId() {
        const userId = this._tryGetCurrentUserId();
        if (userId) {
            return userId;
        }
        
        // 如果获取不到，使用设备ID
        return this._getOrCreateDeviceId();
    }

    /**
     * 获取或创建设备ID
     * @returns {string}
     * @private
     */
    _getOrCreateDeviceId() {
        let deviceId = localStorage.getItem('device_id');
        if (!deviceId) {
            deviceId = `device_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
            localStorage.setItem('device_id', deviceId);
        }
        return deviceId;
    }

    /**
     * 创建 API 适配器
     * @returns {Object}
     * @private
     */
    _createApiAdapter() {
        const self = this;
        
        return {
            async save(key, data) {
                if (!self.apiClient) throw new Error('No API client');
                
                const endpoint = self._getEndpoint('create');
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        user_id: self.userId,
                        ...data.value
                    })
                });
                
                if (!response.ok) {
                    throw new Error(`API error: ${response.status}`);
                }
                
                return await response.json();
            },
            
            async load(key) {
                if (!self.apiClient) return null;
                
                const endpoint = self._getEndpoint('list');
                const response = await fetch(endpoint);
                
                if (!response.ok) return null;
                
                return await response.json();
            },
            
            async delete(key) {
                if (!self.apiClient) return;
                
                const endpoint = self._getEndpoint('delete', key);
                await fetch(endpoint, { method: 'DELETE' });
            }
        };
    }

    /**
     * 获取 API 端点
     * @param {string} action - 操作类型
     * @param {string} [id] - 消息 ID
     * @returns {string}
     * @private
     */
    _getEndpoint(action, id) {
        // 使用 API_CONFIG 如果可用
        if (typeof API_CONFIG !== 'undefined' && API_CONFIG.endpoints?.savedMessages) {
            const endpoints = API_CONFIG.endpoints.savedMessages;
            switch (action) {
                case 'list':
                    return endpoints.list(this.userId);
                case 'create':
                    return endpoints.create();
                case 'update':
                    return endpoints.update(id);
                case 'delete':
                    return endpoints.delete(id, this.userId);
                default:
                    return endpoints.list(this.userId);
            }
        }
        
        // 默认端点
        const baseUrl = this.apiClient?.baseURL || '';
        switch (action) {
            case 'list':
                return `${baseUrl}/saved-messages?user_id=${this.userId}`;
            case 'create':
                return `${baseUrl}/saved-messages`;
            case 'update':
                return `${baseUrl}/saved-messages/${id}`;
            case 'delete':
                return `${baseUrl}/saved-messages/${id}?user_id=${this.userId}`;
            default:
                return `${baseUrl}/saved-messages`;
        }
    }

    /**
     * 获取所有保存的消息
     * @returns {Promise<Array>}
     */
    async getAll() {
        if (!this.syncManager) {
            return this._getFromLocalStorage();
        }

        const result = await this.syncManager.load(this.storageKey);
        
        if (result.success && result.data) {
            return Array.isArray(result.data) ? result.data : [];
        }
        
        return [];
    }

    /**
     * 从本地存储获取
     * @returns {Promise<Array>}
     * @private
     */
    async _getFromLocalStorage() {
        try {
            const data = localStorage.getItem('whatsup_messages_' + this.storageKey);
            if (data) {
                const parsed = JSON.parse(data);
                return parsed.value || [];
            }
        } catch (e) {
            console.error('[SavedMessagesSync] Local storage error:', e);
        }
        return [];
    }

    /**
     * 获取单个消息
     * @param {string} id - 消息 ID
     * @returns {Promise<Object|null>}
     */
    async get(id) {
        const messages = await this.getAll();
        return messages.find(m => m.id === id) || null;
    }

    /**
     * 创建新消息
     * @param {Object} message - 消息数据
     * @returns {Promise<Object>}
     */
    async create(message) {
        const newMessage = {
            id: message.id || this._generateId(),
            title: message.title || '',
            content: message.content || '',
            category: message.category || 'general',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            ...message
        };

        // 获取现有消息
        const messages = await this.getAll();
        messages.push(newMessage);

        // 保存
        if (this.syncManager) {
            await this.syncManager.save(this.storageKey, messages);
        } else {
            await this._saveToLocalStorage(messages);
        }

        this._notifyListeners('created', { message: newMessage });
        return newMessage;
    }

    /**
     * 更新消息
     * @param {string} id - 消息 ID
     * @param {Object} updates - 更新数据
     * @returns {Promise<Object|null>}
     */
    async update(id, updates) {
        const messages = await this.getAll();
        const index = messages.findIndex(m => m.id === id);
        
        if (index === -1) return null;

        const updatedMessage = {
            ...messages[index],
            ...updates,
            updatedAt: Date.now()
        };
        
        messages[index] = updatedMessage;

        // 保存
        if (this.syncManager) {
            await this.syncManager.save(this.storageKey, messages);
        } else {
            await this._saveToLocalStorage(messages);
        }

        this._notifyListeners('updated', { message: updatedMessage });
        return updatedMessage;
    }

    /**
     * 删除消息
     * @param {string} id - 消息 ID
     * @returns {Promise<boolean>}
     */
    async delete(id) {
        const messages = await this.getAll();
        const index = messages.findIndex(m => m.id === id);
        
        if (index === -1) return false;

        const deleted = messages.splice(index, 1)[0];

        // 保存
        if (this.syncManager) {
            await this.syncManager.save(this.storageKey, messages);
        } else {
            await this._saveToLocalStorage(messages);
        }

        this._notifyListeners('deleted', { message: deleted });
        return true;
    }

    /**
     * 保存到本地存储
     * @param {Array} messages - 消息数组
     * @private
     */
    async _saveToLocalStorage(messages) {
        try {
            localStorage.setItem(
                'whatsup_messages_' + this.storageKey,
                JSON.stringify({ value: messages, timestamp: Date.now() })
            );
        } catch (e) {
            console.error('[SavedMessagesSync] Save error:', e);
        }
    }

    /**
     * 生成唯一 ID
     * @returns {string}
     * @private
     */
    _generateId() {
        return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * 手动同步
     * @returns {Promise<Object>}
     */
    async sync() {
        if (this.syncManager) {
            return await this.syncManager.sync();
        }
        return { success: false, reason: 'not_initialized' };
    }

    /**
     * 获取同步状态
     * @returns {Object}
     */
    getStatus() {
        if (this.syncManager) {
            return this.syncManager.getStatus();
        }
        return { state: 'idle', pendingCount: 0, isOnline: true };
    }

    /**
     * 添加监听器
     * @param {Function} listener - 监听器函数
     * @returns {Function} 取消监听函数
     */
    addListener(listener) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    /**
     * 通知监听器
     * @param {string} event - 事件名
     * @param {Object} data - 数据
     * @private
     */
    _notifyListeners(event, data) {
        for (const listener of this.listeners) {
            try {
                listener(event, data);
            } catch (e) {
                console.error('[SavedMessagesSync] Listener error:', e);
            }
        }
    }

    /**
     * 设置用户 ID
     * @param {string} userId - 用户 ID
     */
    setUserId(userId) {
        if (!userId) {
            userId = this._getCurrentUserId();
        }
        this.userId = userId;
        console.log('[SavedMessagesSync] userId updated to:', this.userId);
        
        // 缓存到 localStorage
        if (userId && !userId.startsWith('device_') && !userId.startsWith('temp_')) {
            localStorage.setItem('whatsup_current_user_id', userId);
        }
    }

    /**
     * 设置 API 客户端
     * @param {Object} apiClient - API 客户端
     */
    setApiClient(apiClient) {
        this.apiClient = apiClient;
        if (this.syncManager) {
            this.syncManager.setApiClient(this._createApiAdapter());
        }
    }

    /**
     * 销毁
     */
    destroy() {
        // 清除 userId 监听器
        if (this._userIdWatcherInterval) {
            clearInterval(this._userIdWatcherInterval);
            this._userIdWatcherInterval = null;
        }
        
        if (this.syncManager) {
            this.syncManager.destroy();
        }
        this.listeners.clear();
        this.initialized = false;
    }
}

// 创建全局实例
let savedMessagesSyncInstance = null;

/**
 * 获取 SavedMessagesSync 单例
 * @param {Object} [options] - 配置选项
 * @returns {SavedMessagesSync}
 */
export function getSavedMessagesSync(options = {}) {
    if (!savedMessagesSyncInstance) {
        savedMessagesSyncInstance = new SavedMessagesSync(options);
    }
    return savedMessagesSyncInstance;
}

export default SavedMessagesSync;
