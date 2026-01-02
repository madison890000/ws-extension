/**
 * 同步状态管理
 * Sync Status Management
 * 
 * 管理同步状态，提供状态转换和监听功能
 * Requirements: 3.1, 3.2, 3.3, 3.4
 */

import { createSyncStatusInfo, isValidSyncStatusInfo } from './types.js';

/**
 * 有效的状态转换映射
 * @type {Object}
 */
const VALID_TRANSITIONS = {
    'idle': ['syncing'],
    'syncing': ['success', 'error', 'idle'],
    'success': ['idle', 'syncing'],
    'error': ['idle', 'syncing']
};

/**
 * 同步状态类
 * 管理同步操作的状态，支持状态转换和事件监听
 */
export class SyncStatus {
    /**
     * @param {Object} options - 配置选项
     * @param {boolean} [options.strictTransitions=false] - 是否严格检查状态转换
     */
    constructor(options = {}) {
        this.state = 'idle';
        this.lastSyncTime = null;
        this.pendingCount = 0;
        this.error = null;
        this.isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
        
        this.strictTransitions = options.strictTransitions || false;
        this.listeners = new Set();
        this.stateHistory = [];
        this.maxHistorySize = options.maxHistorySize || 50;

        // 监听网络状态变化
        this._setupNetworkListener();
    }

    /**
     * 设置网络状态监听器
     * @private
     */
    _setupNetworkListener() {
        if (typeof window !== 'undefined') {
            this._onlineHandler = () => {
                this.isOnline = true;
                this._notifyListeners('online', { isOnline: true });
            };
            this._offlineHandler = () => {
                this.isOnline = false;
                this._notifyListeners('offline', { isOnline: false });
            };

            window.addEventListener('online', this._onlineHandler);
            window.addEventListener('offline', this._offlineHandler);
        }
    }

    /**
     * 更新状态
     * @param {string} newState - 新状态
     * @param {Object} [details] - 状态详情
     * @returns {boolean} 是否成功更新
     */
    update(newState, details = {}) {
        // 验证状态值
        if (!['idle', 'syncing', 'success', 'error'].includes(newState)) {
            console.error(`[SyncStatus] Invalid state: ${newState}`);
            return false;
        }

        // 检查状态转换是否有效
        if (this.strictTransitions && !this._isValidTransition(this.state, newState)) {
            console.warn(`[SyncStatus] Invalid transition: ${this.state} -> ${newState}`);
            return false;
        }

        const oldState = this.state;
        this.state = newState;

        // 更新相关属性
        if (details.pendingCount !== undefined) {
            this.pendingCount = details.pendingCount;
        }

        if (details.error !== undefined) {
            this.error = details.error;
        } else if (newState !== 'error') {
            this.error = null;
        }

        // 更新最后同步时间
        if (newState === 'success') {
            this.lastSyncTime = Date.now();
        }

        // 记录状态历史
        this._recordStateChange(oldState, newState, details);

        // 通知监听器
        this._notifyListeners('stateChange', {
            oldState,
            newState,
            ...details
        });

        return true;
    }

    /**
     * 检查状态转换是否有效
     * @param {string} from - 当前状态
     * @param {string} to - 目标状态
     * @returns {boolean}
     * @private
     */
    _isValidTransition(from, to) {
        const validTargets = VALID_TRANSITIONS[from];
        return validTargets && validTargets.includes(to);
    }

    /**
     * 记录状态变化
     * @param {string} oldState - 旧状态
     * @param {string} newState - 新状态
     * @param {Object} details - 详情
     * @private
     */
    _recordStateChange(oldState, newState, details) {
        this.stateHistory.push({
            timestamp: Date.now(),
            from: oldState,
            to: newState,
            details
        });

        // 限制历史记录大小
        if (this.stateHistory.length > this.maxHistorySize) {
            this.stateHistory.shift();
        }
    }

    /**
     * 获取当前状态信息
     * @returns {Object}
     */
    getInfo() {
        return createSyncStatusInfo(this.state, {
            lastSyncTime: this.lastSyncTime,
            pendingCount: this.pendingCount,
            error: this.error,
            isOnline: this.isOnline
        });
    }

    /**
     * 开始同步
     * @param {Object} [details] - 详情
     * @returns {boolean}
     */
    startSync(details = {}) {
        return this.update('syncing', details);
    }

    /**
     * 同步成功
     * @param {Object} [details] - 详情
     * @returns {boolean}
     */
    syncSuccess(details = {}) {
        return this.update('success', { ...details, pendingCount: 0 });
    }

    /**
     * 同步失败
     * @param {string|Error} error - 错误信息
     * @param {Object} [details] - 详情
     * @returns {boolean}
     */
    syncError(error, details = {}) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return this.update('error', { ...details, error: errorMessage });
    }

    /**
     * 重置为空闲状态
     * @returns {boolean}
     */
    reset() {
        return this.update('idle', { pendingCount: 0, error: null });
    }

    /**
     * 设置待同步数量
     * @param {number} count - 数量
     */
    setPendingCount(count) {
        this.pendingCount = Math.max(0, count);
        this._notifyListeners('pendingCountChange', { pendingCount: this.pendingCount });
    }

    /**
     * 增加待同步数量
     * @param {number} [amount=1] - 增加量
     */
    incrementPending(amount = 1) {
        this.setPendingCount(this.pendingCount + amount);
    }

    /**
     * 减少待同步数量
     * @param {number} [amount=1] - 减少量
     */
    decrementPending(amount = 1) {
        this.setPendingCount(this.pendingCount - amount);
    }

    /**
     * 检查是否正在同步
     * @returns {boolean}
     */
    isSyncing() {
        return this.state === 'syncing';
    }

    /**
     * 检查是否有错误
     * @returns {boolean}
     */
    hasError() {
        return this.state === 'error' || this.error !== null;
    }

    /**
     * 检查是否有待同步项
     * @returns {boolean}
     */
    hasPending() {
        return this.pendingCount > 0;
    }

    /**
     * 添加状态变更监听器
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
     * @param {Object} data - 事件数据
     * @private
     */
    _notifyListeners(event, data) {
        const info = this.getInfo();
        for (const listener of this.listeners) {
            try {
                listener(event, { ...data, status: info });
            } catch (error) {
                console.error('[SyncStatus] Listener error:', error);
            }
        }
    }

    /**
     * 获取状态历史
     * @param {number} [limit] - 返回的最大记录数
     * @returns {Object[]}
     */
    getHistory(limit) {
        if (limit) {
            return this.stateHistory.slice(-limit);
        }
        return [...this.stateHistory];
    }

    /**
     * 清除状态历史
     */
    clearHistory() {
        this.stateHistory = [];
    }

    /**
     * 获取自上次同步以来的时间（毫秒）
     * @returns {number|null}
     */
    getTimeSinceLastSync() {
        if (this.lastSyncTime === null) {
            return null;
        }
        return Date.now() - this.lastSyncTime;
    }

    /**
     * 检查是否需要同步（基于时间阈值）
     * @param {number} threshold - 时间阈值（毫秒）
     * @returns {boolean}
     */
    needsSync(threshold = 60000) {
        if (this.pendingCount > 0) return true;
        if (this.lastSyncTime === null) return true;
        return this.getTimeSinceLastSync() > threshold;
    }

    /**
     * 获取状态摘要
     * @returns {Object}
     */
    getSummary() {
        return {
            state: this.state,
            isOnline: this.isOnline,
            hasPending: this.hasPending(),
            hasError: this.hasError(),
            lastSyncTime: this.lastSyncTime,
            timeSinceLastSync: this.getTimeSinceLastSync()
        };
    }

    /**
     * 销毁实例，清理资源
     */
    destroy() {
        if (typeof window !== 'undefined') {
            if (this._onlineHandler) {
                window.removeEventListener('online', this._onlineHandler);
            }
            if (this._offlineHandler) {
                window.removeEventListener('offline', this._offlineHandler);
            }
        }
        this.listeners.clear();
        this.stateHistory = [];
    }
}

export default SyncStatus;
