/**
 * 同步管理器模块入口
 * Sync Manager Module Entry Point
 * 
 * 提供 API 数据与本地存储同步功能
 */

// 导出所有组件
export { SyncManager } from './sync-manager.js';
export { LocalStorageAdapter } from './local-storage-adapter.js';
export { SyncQueue } from './sync-queue.js';
export { ConflictResolver } from './conflict-resolver.js';
export { SyncStatus } from './sync-status.js';

// 导出类型和工具函数
export {
    createSyncData,
    createSyncOperation,
    createSyncResult,
    createSyncStatusInfo,
    createLoadResult,
    isValidSyncData,
    isValidSyncOperation,
    isValidSyncStatusInfo,
    serializeSyncData,
    deserializeSyncData,
    serializeSyncOperation,
    deserializeSyncOperation,
    generateOperationId,
    generateChecksum,
    syncDataEquals,
    cloneSyncData
} from './types.js';

// 默认导出 SyncManager
import { SyncManager } from './sync-manager.js';
export default SyncManager;

/**
 * 创建预配置的 SyncManager 实例
 * @param {Object} options - 配置选项
 * @returns {SyncManager}
 */
export function createSyncManager(options = {}) {
    const manager = new SyncManager(options);
    
    // 自动初始化
    if (options.autoInit !== false) {
        manager.init().catch(err => {
            console.error('[SyncManager] Auto-init failed:', err);
        });
    }
    
    return manager;
}
