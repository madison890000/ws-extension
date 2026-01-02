/**
 * 同步管理器类型定义
 * Sync Manager Type Definitions
 * 
 * 定义数据同步系统使用的所有数据结构
 * Requirements: 6.1, 6.2
 */

/**
 * @typedef {'synced' | 'pending' | 'conflict'} SyncStatusType
 * 同步状态类型
 */

/**
 * @typedef {'idle' | 'syncing' | 'success' | 'error'} SyncStateType
 * 同步状态机状态
 */

/**
 * @typedef {'create' | 'update' | 'delete'} OperationType
 * 操作类型
 */

/**
 * 同步数据结构
 * @typedef {Object} SyncData
 * @property {string} key - 数据键名
 * @property {*} value - 实际数据
 * @property {number} timestamp - 最后修改时间戳 (毫秒)
 * @property {number} version - 数据版本号
 * @property {SyncStatusType} syncStatus - 同步状态
 * @property {string} [checksum] - 数据校验和（可选）
 */

/**
 * 同步操作
 * @typedef {Object} SyncOperation
 * @property {string} id - 操作唯一ID
 * @property {OperationType} type - 操作类型
 * @property {string} key - 数据键名
 * @property {SyncData} [data] - 操作数据
 * @property {number} timestamp - 操作时间戳
 * @property {number} retryCount - 重试次数
 * @property {number} maxRetries - 最大重试次数
 */

/**
 * 同步结果
 * @typedef {Object} SyncResult
 * @property {boolean} success - 是否成功
 * @property {boolean} localSaved - 本地是否保存成功
 * @property {boolean} remoteSaved - 远程是否保存成功
 * @property {SyncData} [data] - 同步后的数据
 * @property {Error} [error] - 错误信息
 * @property {number} timestamp - 操作时间戳
 */

/**
 * 同步状态信息
 * @typedef {Object} SyncStatusInfo
 * @property {SyncStateType} state - 当前状态
 * @property {number|null} lastSyncTime - 最后同步时间
 * @property {number} pendingCount - 待同步数量
 * @property {string|null} error - 错误信息
 * @property {boolean} isOnline - 是否在线
 */

/**
 * 加载结果
 * @typedef {Object} LoadResult
 * @property {boolean} success - 是否成功
 * @property {*} data - 加载的数据
 * @property {string} source - 数据来源 ('local' | 'remote' | 'cache')
 * @property {boolean} isStale - 数据是否过期
 * @property {number} timestamp - 数据时间戳
 */

// ============================================
// 工厂函数 - 创建数据结构
// ============================================

/**
 * 创建 SyncData 对象
 * @param {string} key - 数据键名
 * @param {*} value - 数据值
 * @param {Partial<SyncData>} [options] - 可选参数
 * @returns {SyncData}
 */
export function createSyncData(key, value, options = {}) {
    return {
        key,
        value,
        timestamp: options.timestamp || Date.now(),
        version: options.version || 1,
        syncStatus: options.syncStatus || 'pending',
        checksum: options.checksum || generateChecksum(value)
    };
}

/**
 * 创建 SyncOperation 对象
 * @param {OperationType} type - 操作类型
 * @param {string} key - 数据键名
 * @param {SyncData} [data] - 操作数据
 * @param {Partial<SyncOperation>} [options] - 可选参数
 * @returns {SyncOperation}
 */
export function createSyncOperation(type, key, data = null, options = {}) {
    return {
        id: options.id || generateOperationId(),
        type,
        key,
        data,
        timestamp: options.timestamp || Date.now(),
        retryCount: options.retryCount || 0,
        maxRetries: options.maxRetries || 3
    };
}

/**
 * 创建 SyncResult 对象
 * @param {boolean} success - 是否成功
 * @param {Partial<SyncResult>} [options] - 可选参数
 * @returns {SyncResult}
 */
export function createSyncResult(success, options = {}) {
    return {
        success,
        localSaved: options.localSaved || false,
        remoteSaved: options.remoteSaved || false,
        data: options.data || null,
        error: options.error || null,
        timestamp: options.timestamp || Date.now()
    };
}

/**
 * 创建 SyncStatusInfo 对象
 * @param {SyncStateType} [state] - 状态
 * @param {Partial<SyncStatusInfo>} [options] - 可选参数
 * @returns {SyncStatusInfo}
 */
export function createSyncStatusInfo(state = 'idle', options = {}) {
    return {
        state,
        lastSyncTime: options.lastSyncTime || null,
        pendingCount: options.pendingCount || 0,
        error: options.error || null,
        isOnline: options.isOnline !== undefined ? options.isOnline : (typeof navigator !== 'undefined' ? navigator.onLine : true)
    };
}

/**
 * 创建 LoadResult 对象
 * @param {boolean} success - 是否成功
 * @param {*} data - 数据
 * @param {Partial<LoadResult>} [options] - 可选参数
 * @returns {LoadResult}
 */
export function createLoadResult(success, data, options = {}) {
    return {
        success,
        data,
        source: options.source || 'local',
        isStale: options.isStale || false,
        timestamp: options.timestamp || Date.now()
    };
}

// ============================================
// 验证函数
// ============================================

/**
 * 验证 SyncData 对象
 * @param {*} data - 要验证的数据
 * @returns {boolean}
 */
export function isValidSyncData(data) {
    if (!data || typeof data !== 'object') return false;
    if (typeof data.key !== 'string' || data.key.length === 0) return false;
    if (typeof data.timestamp !== 'number' || data.timestamp <= 0) return false;
    if (typeof data.version !== 'number' || data.version < 1) return false;
    if (!['synced', 'pending', 'conflict'].includes(data.syncStatus)) return false;
    return true;
}

/**
 * 验证 SyncOperation 对象
 * @param {*} operation - 要验证的操作
 * @returns {boolean}
 */
export function isValidSyncOperation(operation) {
    if (!operation || typeof operation !== 'object') return false;
    if (typeof operation.id !== 'string' || operation.id.length === 0) return false;
    if (!['create', 'update', 'delete'].includes(operation.type)) return false;
    if (typeof operation.key !== 'string' || operation.key.length === 0) return false;
    if (typeof operation.timestamp !== 'number' || operation.timestamp <= 0) return false;
    if (typeof operation.retryCount !== 'number' || operation.retryCount < 0) return false;
    if (typeof operation.maxRetries !== 'number' || operation.maxRetries < 0) return false;
    return true;
}

/**
 * 验证 SyncStatusInfo 对象
 * @param {*} status - 要验证的状态
 * @returns {boolean}
 */
export function isValidSyncStatusInfo(status) {
    if (!status || typeof status !== 'object') return false;
    if (!['idle', 'syncing', 'success', 'error'].includes(status.state)) return false;
    if (status.lastSyncTime !== null && (typeof status.lastSyncTime !== 'number' || status.lastSyncTime < 0)) return false;
    if (typeof status.pendingCount !== 'number' || status.pendingCount < 0) return false;
    if (typeof status.isOnline !== 'boolean') return false;
    return true;
}

// ============================================
// 序列化函数
// ============================================

/**
 * 序列化 SyncData 为 JSON 字符串
 * @param {SyncData} data - 要序列化的数据
 * @returns {string}
 * @throws {Error} 序列化失败时抛出错误
 */
export function serializeSyncData(data) {
    if (!isValidSyncData(data)) {
        throw new Error('Invalid SyncData: cannot serialize');
    }
    return JSON.stringify(data);
}

/**
 * 反序列化 JSON 字符串为 SyncData
 * @param {string} json - JSON 字符串
 * @returns {SyncData}
 * @throws {Error} 反序列化失败时抛出错误
 */
export function deserializeSyncData(json) {
    if (typeof json !== 'string') {
        throw new Error('Invalid input: expected string');
    }
    
    let data;
    try {
        data = JSON.parse(json);
    } catch (e) {
        throw new Error(`JSON parse error: ${e.message}`);
    }
    
    if (!isValidSyncData(data)) {
        throw new Error('Invalid SyncData structure after deserialization');
    }
    
    return data;
}

/**
 * 序列化 SyncOperation 为 JSON 字符串
 * @param {SyncOperation} operation - 要序列化的操作
 * @returns {string}
 */
export function serializeSyncOperation(operation) {
    if (!isValidSyncOperation(operation)) {
        throw new Error('Invalid SyncOperation: cannot serialize');
    }
    return JSON.stringify(operation);
}

/**
 * 反序列化 JSON 字符串为 SyncOperation
 * @param {string} json - JSON 字符串
 * @returns {SyncOperation}
 */
export function deserializeSyncOperation(json) {
    if (typeof json !== 'string') {
        throw new Error('Invalid input: expected string');
    }
    
    let operation;
    try {
        operation = JSON.parse(json);
    } catch (e) {
        throw new Error(`JSON parse error: ${e.message}`);
    }
    
    if (!isValidSyncOperation(operation)) {
        throw new Error('Invalid SyncOperation structure after deserialization');
    }
    
    return operation;
}

// ============================================
// 工具函数
// ============================================

/**
 * 生成操作唯一ID
 * @returns {string}
 */
export function generateOperationId() {
    return `op_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * 生成数据校验和
 * @param {*} value - 数据值
 * @returns {string}
 */
export function generateChecksum(value) {
    const str = JSON.stringify(value);
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
    }
    return hash.toString(16);
}

/**
 * 比较两个 SyncData 是否相等（忽略时间戳）
 * @param {SyncData} a - 第一个数据
 * @param {SyncData} b - 第二个数据
 * @returns {boolean}
 */
export function syncDataEquals(a, b) {
    if (!a || !b) return a === b;
    return a.key === b.key && 
           JSON.stringify(a.value) === JSON.stringify(b.value) &&
           a.version === b.version;
}

/**
 * 克隆 SyncData 对象
 * @param {SyncData} data - 要克隆的数据
 * @returns {SyncData}
 */
export function cloneSyncData(data) {
    return JSON.parse(JSON.stringify(data));
}

// 默认导出所有类型和函数
export default {
    // 工厂函数
    createSyncData,
    createSyncOperation,
    createSyncResult,
    createSyncStatusInfo,
    createLoadResult,
    // 验证函数
    isValidSyncData,
    isValidSyncOperation,
    isValidSyncStatusInfo,
    // 序列化函数
    serializeSyncData,
    deserializeSyncData,
    serializeSyncOperation,
    deserializeSyncOperation,
    // 工具函数
    generateOperationId,
    generateChecksum,
    syncDataEquals,
    cloneSyncData
};
