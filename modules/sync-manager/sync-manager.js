/**
 * 同步管理器
 * Sync Manager
 * 
 * 核心同步组件，协调本地存储和远程 API 之间的数据同步
 * Requirements: 1.1, 1.2, 4.1, 4.2
 */

import { LocalStorageAdapter } from './local-storage-adapter.js';
import { SyncQueue } from './sync-queue.js';
import { ConflictResolver } from './conflict-resolver.js';
import { SyncStatus } from './sync-status.js';
import { 
    createSyncData, 
    createSyncResult, 
    createLoadResult,
    isValidSyncData,
    cloneSyncData 
} from './types.js';

/**
 * 同步管理器类
 * 提供统一的数据保存和加载接口，自动处理本地和远程同步
 */
export class SyncManager {
    /**
     * @param {Object} options - 配置选项
     * @param {Object} [options.localStorage] - 本地存储适配器
     * @param {Object} [options.apiClient] - API 客户端
     * @param {Object} [options.conflictResolver] - 冲突解决器
     * @param {string} [options.storagePrefix] - 存储前缀
     */
    constructor(options = {}) {
        this.localStorage = options.localStorage || new LocalStorageAdapter({
            prefix: options.storagePrefix || 'whatsup_sync_'
        });
        this.apiClient = options.apiClient || null;
        this.conflictResolver = options.conflictResolver || new ConflictResolver();
        this.syncQueue = new SyncQueue({ storage: this.localStorage });
        this.status = new SyncStatus();
        
        this.isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
        this.listeners = new Set();
        this.syncInProgress = false;
        
        // 配置
        this.config = {
            autoSync: options.autoSync !== false,
            syncOnOnline: options.syncOnOnline !== false,
            backgroundRefresh: options.backgroundRefresh !== false,
            retryOnError: options.retryOnError !== false
        };

        this._setupNetworkListener();
    }

    /**
     * 设置网络状态监听器
     * @private
     */
    _setupNetworkListener() {
        if (typeof window !== 'undefined') {
            window.addEventListener('online', () => {
                this.isOnline = true;
                this._notifyListeners('online', {});
                if (this.config.syncOnOnline) {
                    this.sync();
                }
            });

            window.addEventListener('offline', () => {
                this.isOnline = false;
                this._notifyListeners('offline', {});
            });
        }
    }

    /**
     * 初始化同步管理器
     * @returns {Promise<void>}
     */
    async init() {
        try {
            // 恢复待同步队列
            await this.syncQueue.restore();
            
            // 更新状态
            this.status.setPendingCount(this.syncQueue.length);
            
            // 如果在线且有待同步项，触发同步
            if (this.isOnline && this.syncQueue.length > 0 && this.config.autoSync) {
                this.sync();
            }

            this._notifyListeners('initialized', {
                pendingCount: this.syncQueue.length,
                isOnline: this.isOnline
            });
        } catch (error) {
            console.error('[SyncManager] Initialization error:', error);
        }
    }

    /**
     * 保存数据 - 同时保存到本地和远程
     * @param {string} key - 数据键名
     * @param {*} value - 数据值
     * @param {Object} [options] - 保存选项
     * @returns {Promise<Object>} 同步结果
     */
    async save(key, value, options = {}) {
        const timestamp = Date.now();
        const syncData = createSyncData(key, value, {
            timestamp,
            version: options.version || 1,
            syncStatus: 'pending'
        });

        let localSaved = false;
        let remoteSaved = false;
        let error = null;

        // 1. 先保存到本地存储
        try {
            await this.localStorage.set(key, syncData);
            localSaved = true;
            this._notifyListeners('localSaved', { key, data: syncData });
        } catch (localError) {
            console.error('[SyncManager] Local save error:', localError);
            error = localError;
        }

        // 2. 尝试保存到远程 API
        if (this.isOnline && this.apiClient) {
            try {
                const remoteResult = await this._saveToApi(key, syncData, options);
                if (remoteResult.success) {
                    remoteSaved = true;
                    
                    // 更新本地数据状态为已同步
                    syncData.syncStatus = 'synced';
                    await this.localStorage.set(key, syncData);
                    
                    this._notifyListeners('remoteSaved', { key, data: syncData });
                }
            } catch (remoteError) {
                console.error('[SyncManager] Remote save error:', remoteError);
                error = error || remoteError;
                
                // 添加到同步队列
                if (this.config.retryOnError) {
                    this.syncQueue.enqueue({
                        type: 'update',
                        key,
                        data: syncData,
                        timestamp
                    });
                    this.status.incrementPending();
                }
            }
        } else if (!this.isOnline) {
            // 离线时添加到同步队列
            this.syncQueue.enqueue({
                type: 'update',
                key,
                data: syncData,
                timestamp
            });
            this.status.incrementPending();
        }

        const result = createSyncResult(localSaved || remoteSaved, {
            localSaved,
            remoteSaved,
            data: syncData,
            error,
            timestamp
        });

        this._notifyListeners('saved', { key, result });
        return result;
    }

    /**
     * 加载数据 - 本地优先，后台刷新
     * @param {string} key - 数据键名
     * @param {Object} [options] - 加载选项
     * @returns {Promise<Object>} 加载结果
     */
    async load(key, options = {}) {
        let localData = null;
        let remoteData = null;
        let source = 'none';

        // 1. 先从本地加载
        try {
            localData = await this.localStorage.get(key);
            if (localData) {
                source = 'local';
            }
        } catch (error) {
            console.error('[SyncManager] Local load error:', error);
        }

        // 2. 如果有本地数据，立即返回，同时在后台刷新
        if (localData && this.config.backgroundRefresh) {
            // 后台刷新
            this._backgroundRefresh(key, localData, options);
            
            return createLoadResult(true, localData.value, {
                source: 'local',
                isStale: localData.syncStatus === 'pending',
                timestamp: localData.timestamp
            });
        }

        // 3. 如果没有本地数据，尝试从远程加载
        if (this.isOnline && this.apiClient) {
            try {
                remoteData = await this._loadFromApi(key, options);
                if (remoteData) {
                    source = 'remote';
                    
                    // 保存到本地
                    const syncData = createSyncData(key, remoteData.value || remoteData, {
                        timestamp: remoteData.timestamp || Date.now(),
                        syncStatus: 'synced'
                    });
                    await this.localStorage.set(key, syncData);
                    
                    return createLoadResult(true, syncData.value, {
                        source: 'remote',
                        isStale: false,
                        timestamp: syncData.timestamp
                    });
                }
            } catch (error) {
                console.error('[SyncManager] Remote load error:', error);
            }
        }

        // 4. 返回本地数据（如果有）
        if (localData) {
            return createLoadResult(true, localData.value, {
                source: 'local',
                isStale: true,
                timestamp: localData.timestamp
            });
        }

        // 5. 没有数据
        return createLoadResult(false, null, {
            source: 'none',
            isStale: false,
            timestamp: Date.now()
        });
    }

    /**
     * 后台刷新数据
     * @param {string} key - 数据键名
     * @param {Object} localData - 本地数据
     * @param {Object} options - 选项
     * @private
     */
    async _backgroundRefresh(key, localData, options) {
        if (!this.isOnline || !this.apiClient) return;

        try {
            const remoteData = await this._loadFromApi(key, options);
            if (remoteData) {
                // 检查是否有冲突
                const remoteSyncData = createSyncData(key, remoteData.value || remoteData, {
                    timestamp: remoteData.timestamp || Date.now(),
                    syncStatus: 'synced'
                });

                if (this.conflictResolver.hasConflict(localData, remoteSyncData)) {
                    // 解决冲突
                    const resolved = this.conflictResolver.resolve(localData, remoteSyncData);
                    await this.localStorage.set(key, resolved);
                    this._notifyListeners('conflictResolved', { key, resolved });
                } else if (remoteSyncData.timestamp > localData.timestamp) {
                    // 远程数据更新，更新本地
                    await this.localStorage.set(key, remoteSyncData);
                    this._notifyListeners('backgroundRefreshed', { key, data: remoteSyncData });
                }
            }
        } catch (error) {
            console.error('[SyncManager] Background refresh error:', error);
        }
    }

    /**
     * 删除数据
     * @param {string} key - 数据键名
     * @returns {Promise<Object>} 同步结果
     */
    async delete(key) {
        const timestamp = Date.now();
        let localDeleted = false;
        let remoteDeleted = false;
        let error = null;

        // 1. 从本地删除
        try {
            await this.localStorage.remove(key);
            localDeleted = true;
        } catch (localError) {
            console.error('[SyncManager] Local delete error:', localError);
            error = localError;
        }

        // 2. 从远程删除
        if (this.isOnline && this.apiClient) {
            try {
                await this._deleteFromApi(key);
                remoteDeleted = true;
            } catch (remoteError) {
                console.error('[SyncManager] Remote delete error:', remoteError);
                error = error || remoteError;
                
                // 添加到同步队列
                if (this.config.retryOnError) {
                    this.syncQueue.enqueue({
                        type: 'delete',
                        key,
                        timestamp
                    });
                    this.status.incrementPending();
                }
            }
        } else if (!this.isOnline) {
            // 离线时添加到同步队列
            this.syncQueue.enqueue({
                type: 'delete',
                key,
                timestamp
            });
            this.status.incrementPending();
        }

        // 从同步队列中移除该 key 的其他操作
        this.syncQueue.removeByKey(key);

        return createSyncResult(localDeleted || remoteDeleted, {
            localSaved: localDeleted,
            remoteSaved: remoteDeleted,
            error,
            timestamp
        });
    }

    /**
     * 手动触发同步
     * @returns {Promise<Object>} 同步结果
     */
    async sync() {
        if (this.syncInProgress) {
            return { success: false, reason: 'sync_in_progress' };
        }

        if (!this.isOnline) {
            return { success: false, reason: 'offline' };
        }

        this.syncInProgress = true;
        this.status.startSync();
        this._notifyListeners('syncStart', {});

        try {
            const result = await this.syncQueue.process(async (operation) => {
                return await this._processOperation(operation);
            });

            if (result.remaining === 0) {
                this.status.syncSuccess();
            } else {
                this.status.update('idle', { pendingCount: result.remaining });
            }

            this._notifyListeners('syncComplete', result);
            return { success: true, ...result };

        } catch (error) {
            console.error('[SyncManager] Sync error:', error);
            this.status.syncError(error);
            this._notifyListeners('syncError', { error });
            return { success: false, error };

        } finally {
            this.syncInProgress = false;
        }
    }

    /**
     * 处理单个同步操作
     * @param {Object} operation - 同步操作
     * @returns {Promise<boolean>}
     * @private
     */
    async _processOperation(operation) {
        try {
            switch (operation.type) {
                case 'create':
                case 'update':
                    if (operation.data) {
                        const result = await this._saveToApi(operation.key, operation.data);
                        if (result.success) {
                            // 更新本地状态
                            const localData = await this.localStorage.get(operation.key);
                            if (localData) {
                                localData.syncStatus = 'synced';
                                await this.localStorage.set(operation.key, localData);
                            }
                        }
                        return result.success;
                    }
                    return false;

                case 'delete':
                    await this._deleteFromApi(operation.key);
                    return true;

                default:
                    console.warn('[SyncManager] Unknown operation type:', operation.type);
                    return false;
            }
        } catch (error) {
            console.error('[SyncManager] Operation processing error:', error);
            return false;
        }
    }

    /**
     * 保存到 API
     * @param {string} key - 键名
     * @param {Object} data - 数据
     * @param {Object} [options] - 选项
     * @returns {Promise<Object>}
     * @private
     */
    async _saveToApi(key, data, options = {}) {
        if (!this.apiClient) {
            return { success: false, error: 'No API client' };
        }

        try {
            // 调用 API 客户端的保存方法
            if (typeof this.apiClient.save === 'function') {
                await this.apiClient.save(key, data, options);
            } else if (typeof this.apiClient.post === 'function') {
                await this.apiClient.post(key, data);
            } else {
                throw new Error('API client does not support save operation');
            }
            return { success: true };
        } catch (error) {
            return { success: false, error };
        }
    }

    /**
     * 从 API 加载
     * @param {string} key - 键名
     * @param {Object} [options] - 选项
     * @returns {Promise<*>}
     * @private
     */
    async _loadFromApi(key, options = {}) {
        if (!this.apiClient) {
            return null;
        }

        try {
            if (typeof this.apiClient.load === 'function') {
                return await this.apiClient.load(key, options);
            } else if (typeof this.apiClient.get === 'function') {
                return await this.apiClient.get(key);
            }
            return null;
        } catch (error) {
            console.error('[SyncManager] API load error:', error);
            return null;
        }
    }

    /**
     * 从 API 删除
     * @param {string} key - 键名
     * @returns {Promise<void>}
     * @private
     */
    async _deleteFromApi(key) {
        if (!this.apiClient) return;

        if (typeof this.apiClient.delete === 'function') {
            await this.apiClient.delete(key);
        } else if (typeof this.apiClient.remove === 'function') {
            await this.apiClient.remove(key);
        }
    }

    /**
     * 获取同步状态
     * @returns {Object}
     */
    getStatus() {
        return this.status.getInfo();
    }

    /**
     * 获取所有本地数据键
     * @returns {Promise<string[]>}
     */
    async getAllKeys() {
        return await this.localStorage.getAllKeys();
    }

    /**
     * 检查是否有待同步数据
     * @returns {boolean}
     */
    hasPendingSync() {
        return this.syncQueue.length > 0;
    }

    /**
     * 获取待同步操作
     * @returns {Object[]}
     */
    getPendingOperations() {
        return this.syncQueue.getPending();
    }

    /**
     * 添加事件监听器
     * @param {Function} listener - 监听器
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
            } catch (error) {
                console.error('[SyncManager] Listener error:', error);
            }
        }
    }

    /**
     * 设置 API 客户端
     * @param {Object} apiClient - API 客户端
     */
    setApiClient(apiClient) {
        this.apiClient = apiClient;
    }

    /**
     * 销毁实例
     */
    destroy() {
        this.listeners.clear();
        this.status.destroy();
    }
}

export default SyncManager;
