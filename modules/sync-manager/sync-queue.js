/**
 * 同步队列
 * Sync Queue
 * 
 * 管理待同步的操作，支持离线操作队列和重试机制
 * Requirements: 2.2, 2.3
 */

import { createSyncOperation, isValidSyncOperation } from './types.js';

/**
 * 同步队列类
 * 管理离线操作的排队、持久化和处理
 */
export class SyncQueue {
    /**
     * @param {Object} options - 配置选项
     * @param {Object} [options.storage] - 存储适配器
     * @param {string} [options.storageKey='sync_queue'] - 队列存储键名
     * @param {number} [options.maxRetries=3] - 最大重试次数
     * @param {number} [options.baseRetryDelay=1000] - 基础重试延迟（毫秒）
     */
    constructor(options = {}) {
        this.storage = options.storage || null;
        this.storageKey = options.storageKey || 'sync_queue';
        this.maxRetries = options.maxRetries || 3;
        this.baseRetryDelay = options.baseRetryDelay || 1000;
        
        this.queue = [];
        this.processing = false;
        this.listeners = new Set();
    }

    /**
     * 添加操作到队列
     * @param {Object} operation - 同步操作
     * @returns {string} 操作ID
     */
    enqueue(operation) {
        // 如果传入的不是完整的 SyncOperation，创建一个
        let syncOp;
        if (isValidSyncOperation(operation)) {
            syncOp = operation;
        } else {
            syncOp = createSyncOperation(
                operation.type || 'update',
                operation.key,
                operation.data,
                {
                    id: operation.id,
                    timestamp: operation.timestamp,
                    retryCount: operation.retryCount || 0,
                    maxRetries: operation.maxRetries || this.maxRetries
                }
            );
        }

        // 检查是否已存在相同 key 的操作，如果存在则更新
        const existingIndex = this.queue.findIndex(op => op.key === syncOp.key);
        if (existingIndex !== -1) {
            // 保留较新的操作
            if (syncOp.timestamp >= this.queue[existingIndex].timestamp) {
                this.queue[existingIndex] = syncOp;
            }
        } else {
            this.queue.push(syncOp);
        }

        // 按时间戳排序（升序，最早的先处理）
        this._sortQueue();

        // 通知监听器
        this._notifyListeners('enqueue', syncOp);

        // 持久化队列
        this._persistAsync();

        return syncOp.id;
    }

    /**
     * 从队列中移除操作
     * @param {string} operationId - 操作ID
     * @returns {boolean} 是否成功移除
     */
    dequeue(operationId) {
        const index = this.queue.findIndex(op => op.id === operationId);
        if (index !== -1) {
            const removed = this.queue.splice(index, 1)[0];
            this._notifyListeners('dequeue', removed);
            this._persistAsync();
            return true;
        }
        return false;
    }

    /**
     * 获取队列中的下一个操作（不移除）
     * @returns {Object|null}
     */
    peek() {
        return this.queue.length > 0 ? this.queue[0] : null;
    }

    /**
     * 获取所有待处理的操作
     * @returns {Object[]}
     */
    getPending() {
        return [...this.queue];
    }

    /**
     * 获取队列长度
     * @returns {number}
     */
    get length() {
        return this.queue.length;
    }

    /**
     * 检查队列是否为空
     * @returns {boolean}
     */
    isEmpty() {
        return this.queue.length === 0;
    }

    /**
     * 处理队列中的操作
     * @param {Function} processor - 处理函数，接收操作并返回 Promise<boolean>
     * @returns {Promise<Object>} 处理结果
     */
    async process(processor) {
        if (this.processing) {
            return { processed: 0, failed: 0, remaining: this.queue.length };
        }

        this.processing = true;
        this._notifyListeners('processStart', { queueLength: this.queue.length });

        let processed = 0;
        let failed = 0;
        const failedOperations = [];

        try {
            // 复制队列以避免处理过程中的修改问题
            const operationsToProcess = [...this.queue];
            this.queue = [];

            for (const operation of operationsToProcess) {
                try {
                    const success = await processor(operation);
                    
                    if (success) {
                        processed++;
                        this._notifyListeners('operationSuccess', operation);
                    } else {
                        // 处理失败，检查是否需要重试
                        if (operation.retryCount < operation.maxRetries) {
                            failedOperations.push({
                                ...operation,
                                retryCount: operation.retryCount + 1
                            });
                        }
                        failed++;
                        this._notifyListeners('operationFailed', operation);
                    }
                } catch (error) {
                    console.error('[SyncQueue] Operation processing error:', error);
                    
                    // 错误时也检查重试
                    if (operation.retryCount < operation.maxRetries) {
                        failedOperations.push({
                            ...operation,
                            retryCount: operation.retryCount + 1
                        });
                    }
                    failed++;
                    this._notifyListeners('operationError', { operation, error });
                }
            }

            // 将失败的操作重新加入队列
            this.queue = [...failedOperations, ...this.queue];
            this._sortQueue();

        } finally {
            this.processing = false;
            await this._persistAsync();
            this._notifyListeners('processEnd', { processed, failed, remaining: this.queue.length });
        }

        return { processed, failed, remaining: this.queue.length };
    }

    /**
     * 持久化队列到存储
     * @returns {Promise<void>}
     */
    async persist() {
        if (!this.storage) return;

        try {
            await this.storage.set(this.storageKey, this.queue);
        } catch (error) {
            console.error('[SyncQueue] Failed to persist queue:', error);
        }
    }

    /**
     * 异步持久化（防抖）
     * @private
     */
    _persistAsync() {
        if (this._persistTimeout) {
            clearTimeout(this._persistTimeout);
        }
        this._persistTimeout = setTimeout(() => {
            this.persist();
        }, 100);
    }

    /**
     * 从存储恢复队列
     * @returns {Promise<void>}
     */
    async restore() {
        if (!this.storage) return;

        try {
            const savedQueue = await this.storage.get(this.storageKey);
            if (Array.isArray(savedQueue)) {
                // 验证并过滤有效的操作
                this.queue = savedQueue.filter(op => isValidSyncOperation(op));
                this._sortQueue();
                this._notifyListeners('restored', { count: this.queue.length });
            }
        } catch (error) {
            console.error('[SyncQueue] Failed to restore queue:', error);
        }
    }

    /**
     * 清空队列
     * @returns {Promise<void>}
     */
    async clear() {
        this.queue = [];
        this._notifyListeners('cleared', {});
        await this.persist();
    }

    /**
     * 获取指定 key 的操作
     * @param {string} key - 数据键名
     * @returns {Object|null}
     */
    getByKey(key) {
        return this.queue.find(op => op.key === key) || null;
    }

    /**
     * 移除指定 key 的所有操作
     * @param {string} key - 数据键名
     * @returns {number} 移除的操作数量
     */
    removeByKey(key) {
        const initialLength = this.queue.length;
        this.queue = this.queue.filter(op => op.key !== key);
        const removed = initialLength - this.queue.length;
        
        if (removed > 0) {
            this._notifyListeners('removedByKey', { key, count: removed });
            this._persistAsync();
        }
        
        return removed;
    }

    /**
     * 计算重试延迟（指数退避）
     * @param {number} retryCount - 当前重试次数
     * @returns {number} 延迟毫秒数
     */
    getRetryDelay(retryCount) {
        // 指数退避：baseDelay * 2^retryCount，最大 30 秒
        const delay = this.baseRetryDelay * Math.pow(2, retryCount);
        return Math.min(delay, 30000);
    }

    /**
     * 按时间戳排序队列
     * @private
     */
    _sortQueue() {
        this.queue.sort((a, b) => a.timestamp - b.timestamp);
    }

    /**
     * 添加事件监听器
     * @param {Function} listener - 监听器函数
     * @returns {Function} 取消监听的函数
     */
    addListener(listener) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    /**
     * 通知所有监听器
     * @param {string} event - 事件名称
     * @param {*} data - 事件数据
     * @private
     */
    _notifyListeners(event, data) {
        for (const listener of this.listeners) {
            try {
                listener(event, data);
            } catch (error) {
                console.error('[SyncQueue] Listener error:', error);
            }
        }
    }

    /**
     * 获取队列统计信息
     * @returns {Object}
     */
    getStats() {
        const byType = { create: 0, update: 0, delete: 0 };
        const byRetryCount = {};

        for (const op of this.queue) {
            byType[op.type] = (byType[op.type] || 0) + 1;
            byRetryCount[op.retryCount] = (byRetryCount[op.retryCount] || 0) + 1;
        }

        return {
            total: this.queue.length,
            byType,
            byRetryCount,
            processing: this.processing,
            oldestTimestamp: this.queue.length > 0 ? this.queue[0].timestamp : null,
            newestTimestamp: this.queue.length > 0 ? this.queue[this.queue.length - 1].timestamp : null
        };
    }
}

export default SyncQueue;
