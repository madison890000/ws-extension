/**
 * 冲突解决器
 * Conflict Resolver
 * 
 * 处理本地和远程数据冲突，使用时间戳进行解决
 * Requirements: 2.4
 */

import { isValidSyncData, cloneSyncData } from './types.js';

/**
 * 冲突解决策略
 * @typedef {'latest' | 'local' | 'remote' | 'merge'} ConflictStrategy
 */

/**
 * 冲突解决器类
 * 负责解决本地和远程数据之间的冲突
 */
export class ConflictResolver {
    /**
     * @param {Object} options - 配置选项
     * @param {ConflictStrategy} [options.defaultStrategy='latest'] - 默认解决策略
     * @param {Function} [options.mergeFunction] - 自定义合并函数
     */
    constructor(options = {}) {
        this.defaultStrategy = options.defaultStrategy || 'latest';
        this.mergeFunction = options.mergeFunction || null;
        this.conflictHistory = [];
        this.maxHistorySize = options.maxHistorySize || 100;
    }

    /**
     * 解决数据冲突
     * @param {Object} localData - 本地数据
     * @param {Object} remoteData - 远程数据
     * @param {Object} [options] - 解决选项
     * @param {ConflictStrategy} [options.strategy] - 使用的策略
     * @returns {Object} 解决后的数据
     */
    resolve(localData, remoteData, options = {}) {
        const strategy = options.strategy || this.defaultStrategy;

        // 处理空值情况
        if (!localData && !remoteData) {
            return null;
        }
        if (!localData) {
            return remoteData ? cloneSyncData(remoteData) : null;
        }
        if (!remoteData) {
            return cloneSyncData(localData);
        }

        // 验证数据
        const localValid = isValidSyncData(localData);
        const remoteValid = isValidSyncData(remoteData);

        if (!localValid && !remoteValid) {
            return null;
        }
        if (!localValid) {
            return cloneSyncData(remoteData);
        }
        if (!remoteValid) {
            return cloneSyncData(localData);
        }

        // 记录冲突
        this._recordConflict(localData, remoteData, strategy);

        // 根据策略解决冲突
        let resolved;
        switch (strategy) {
            case 'latest':
                resolved = this._resolveByTimestamp(localData, remoteData);
                break;
            case 'local':
                resolved = cloneSyncData(localData);
                break;
            case 'remote':
                resolved = cloneSyncData(remoteData);
                break;
            case 'merge':
                resolved = this._resolveMerge(localData, remoteData);
                break;
            default:
                resolved = this._resolveByTimestamp(localData, remoteData);
        }

        // 更新同步状态
        resolved.syncStatus = 'synced';

        return resolved;
    }

    /**
     * 使用时间戳解决冲突（最新的优先）
     * @param {Object} localData - 本地数据
     * @param {Object} remoteData - 远程数据
     * @returns {Object}
     * @private
     */
    _resolveByTimestamp(localData, remoteData) {
        const localTimestamp = localData.timestamp || 0;
        const remoteTimestamp = remoteData.timestamp || 0;

        // 如果时间戳相等，优先使用远程数据（服务器权威）
        if (localTimestamp > remoteTimestamp) {
            return cloneSyncData(localData);
        }
        return cloneSyncData(remoteData);
    }

    /**
     * 合并解决冲突
     * @param {Object} localData - 本地数据
     * @param {Object} remoteData - 远程数据
     * @returns {Object}
     * @private
     */
    _resolveMerge(localData, remoteData) {
        // 如果提供了自定义合并函数，使用它
        if (this.mergeFunction) {
            try {
                const merged = this.mergeFunction(localData, remoteData);
                if (isValidSyncData(merged)) {
                    return merged;
                }
            } catch (error) {
                console.error('[ConflictResolver] Merge function error:', error);
            }
        }

        // 默认合并策略：深度合并 value 对象
        const merged = cloneSyncData(remoteData);
        merged.timestamp = Math.max(localData.timestamp, remoteData.timestamp);
        merged.version = Math.max(localData.version, remoteData.version) + 1;

        // 如果 value 是对象，尝试深度合并
        if (this._isPlainObject(localData.value) && this._isPlainObject(remoteData.value)) {
            merged.value = this._deepMerge(localData.value, remoteData.value);
        } else {
            // 非对象值使用时间戳策略
            merged.value = localData.timestamp > remoteData.timestamp 
                ? localData.value 
                : remoteData.value;
        }

        return merged;
    }

    /**
     * 深度合并两个对象
     * @param {Object} obj1 - 第一个对象
     * @param {Object} obj2 - 第二个对象
     * @returns {Object}
     * @private
     */
    _deepMerge(obj1, obj2) {
        const result = { ...obj2 };

        for (const key of Object.keys(obj1)) {
            if (this._isPlainObject(obj1[key]) && this._isPlainObject(obj2[key])) {
                result[key] = this._deepMerge(obj1[key], obj2[key]);
            } else if (!(key in obj2)) {
                result[key] = obj1[key];
            }
            // 如果 key 在 obj2 中存在，保留 obj2 的值（远程优先）
        }

        return result;
    }

    /**
     * 检查是否为普通对象
     * @param {*} value - 要检查的值
     * @returns {boolean}
     * @private
     */
    _isPlainObject(value) {
        return value !== null && 
               typeof value === 'object' && 
               !Array.isArray(value) &&
               Object.prototype.toString.call(value) === '[object Object]';
    }

    /**
     * 记录冲突历史
     * @param {Object} localData - 本地数据
     * @param {Object} remoteData - 远程数据
     * @param {string} strategy - 使用的策略
     * @private
     */
    _recordConflict(localData, remoteData, strategy) {
        const record = {
            timestamp: Date.now(),
            key: localData.key,
            localTimestamp: localData.timestamp,
            remoteTimestamp: remoteData.timestamp,
            strategy,
            winner: localData.timestamp > remoteData.timestamp ? 'local' : 'remote'
        };

        this.conflictHistory.push(record);

        // 限制历史记录大小
        if (this.conflictHistory.length > this.maxHistorySize) {
            this.conflictHistory.shift();
        }
    }

    /**
     * 检测是否存在冲突
     * @param {Object} localData - 本地数据
     * @param {Object} remoteData - 远程数据
     * @returns {boolean}
     */
    hasConflict(localData, remoteData) {
        if (!localData || !remoteData) return false;
        if (!isValidSyncData(localData) || !isValidSyncData(remoteData)) return false;

        // 如果 key 相同但时间戳和值都不同，则存在冲突
        if (localData.key !== remoteData.key) return false;

        const sameTimestamp = localData.timestamp === remoteData.timestamp;
        const sameValue = JSON.stringify(localData.value) === JSON.stringify(remoteData.value);

        // 时间戳不同且值不同 = 冲突
        return !sameTimestamp && !sameValue;
    }

    /**
     * 获取冲突历史
     * @param {number} [limit] - 返回的最大记录数
     * @returns {Object[]}
     */
    getConflictHistory(limit) {
        if (limit) {
            return this.conflictHistory.slice(-limit);
        }
        return [...this.conflictHistory];
    }

    /**
     * 清除冲突历史
     */
    clearHistory() {
        this.conflictHistory = [];
    }

    /**
     * 获取冲突统计
     * @returns {Object}
     */
    getStats() {
        const stats = {
            totalConflicts: this.conflictHistory.length,
            byStrategy: {},
            byWinner: { local: 0, remote: 0 }
        };

        for (const record of this.conflictHistory) {
            stats.byStrategy[record.strategy] = (stats.byStrategy[record.strategy] || 0) + 1;
            stats.byWinner[record.winner]++;
        }

        return stats;
    }

    /**
     * 设置默认策略
     * @param {ConflictStrategy} strategy - 策略
     */
    setDefaultStrategy(strategy) {
        if (['latest', 'local', 'remote', 'merge'].includes(strategy)) {
            this.defaultStrategy = strategy;
        }
    }

    /**
     * 设置自定义合并函数
     * @param {Function} fn - 合并函数
     */
    setMergeFunction(fn) {
        if (typeof fn === 'function') {
            this.mergeFunction = fn;
        }
    }
}

export default ConflictResolver;
