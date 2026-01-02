/**
 * 配置同步增强模块
 * Config Sync Enhancement Module
 * 
 * 为 ConfigManager 添加 API 同步功能
 * Requirements: 4.1, 4.2, 4.3, 4.4
 */

import { SyncManager, createSyncManager } from '../sync-manager/index.js';

/**
 * 配置同步增强类
 * 为现有的 ConfigManager 添加 API 同步能力
 */
export class ConfigSyncEnhancer {
    /**
     * @param {Object} configManager - ConfigManager 实例
     * @param {Object} options - 配置选项
     */
    constructor(configManager, options = {}) {
        this.configManager = configManager;
        this.syncManager = null;
        this.apiClient = options.apiClient || null;
        this.syncKey = options.syncKey || 'extensionConfig';
        this.enabled = options.enabled !== false;
        this.initialized = false;
        
        // 保存原始方法
        this._originalSave = configManager.save.bind(configManager);
        this._originalLoad = configManager.load.bind(configManager);
    }

    /**
     * 初始化同步功能
     * @param {Object} [apiClient] - API 客户端
     */
    async init(apiClient) {
        if (this.initialized) return;

        if (apiClient) {
            this.apiClient = apiClient;
        }

        // 创建 SyncManager
        this.syncManager = createSyncManager({
            apiClient: this.apiClient ? this._createConfigApiAdapter() : null,
            storagePrefix: 'whatsup_config_',
            autoSync: true,
            autoInit: false
        });

        // 增强 ConfigManager 的方法
        this._enhanceConfigManager();

        // 初始化 SyncManager
        await this.syncManager.init();

        this.initialized = true;
        console.log('[ConfigSyncEnhancer] Initialized');
    }

    /**
     * 创建配置 API 适配器
     * @returns {Object}
     * @private
     */
    _createConfigApiAdapter() {
        const apiClient = this.apiClient;
        
        return {
            async save(key, data) {
                // 调用 API 保存配置
                if (apiClient.saveConfig) {
                    return await apiClient.saveConfig(key, data);
                }
                if (apiClient.post) {
                    return await apiClient.post(`config/${key}`, data);
                }
                throw new Error('API client does not support save');
            },
            
            async load(key) {
                // 调用 API 加载配置
                if (apiClient.loadConfig) {
                    return await apiClient.loadConfig(key);
                }
                if (apiClient.get) {
                    return await apiClient.get(`config/${key}`);
                }
                return null;
            },
            
            async delete(key) {
                if (apiClient.deleteConfig) {
                    return await apiClient.deleteConfig(key);
                }
                if (apiClient.delete) {
                    return await apiClient.delete(`config/${key}`);
                }
            }
        };
    }

    /**
     * 增强 ConfigManager 的方法
     * @private
     */
    _enhanceConfigManager() {
        const self = this;
        const configManager = this.configManager;

        // 增强 save 方法
        configManager.save = async function() {
            // 先调用原始保存（保存到本地存储）
            await self._originalSave();

            // 如果启用了同步，同时保存到 API
            if (self.enabled && self.syncManager) {
                try {
                    const configData = this.getAll();
                    await self.syncManager.save(self.syncKey, configData);
                    console.log('[ConfigSyncEnhancer] Config synced to API');
                } catch (error) {
                    console.error('[ConfigSyncEnhancer] Sync save error:', error);
                    // 不阻止本地保存成功
                }
            }
        };

        // 增强 load 方法
        configManager.load = async function() {
            // 先从本地加载（快速启动）
            await self._originalLoad();

            // 如果启用了同步，尝试从 API 获取最新配置
            if (self.enabled && self.syncManager) {
                try {
                    const result = await self.syncManager.load(self.syncKey);
                    
                    if (result.success && result.data) {
                        // 检查远程配置是否更新
                        if (result.source === 'remote' || !result.isStale) {
                            // 合并远程配置
                            const mergedConfig = this.mergeConfigs(this.defaultConfig, result.data);
                            this.config = new Map(Object.entries(JSON.parse(JSON.stringify(mergedConfig))));
                            console.log('[ConfigSyncEnhancer] Config loaded from API');
                        }
                    }
                } catch (error) {
                    console.error('[ConfigSyncEnhancer] Sync load error:', error);
                    // 继续使用本地配置
                }
            }
        };

        // 添加同步状态方法
        configManager.getSyncStatus = function() {
            if (self.syncManager) {
                return self.syncManager.getStatus();
            }
            return { state: 'disabled', pendingCount: 0, isOnline: true };
        };

        // 添加手动同步方法
        configManager.syncNow = async function() {
            if (self.syncManager) {
                return await self.syncManager.sync();
            }
            return { success: false, reason: 'sync_disabled' };
        };

        // 添加检查待同步方法
        configManager.hasPendingSync = function() {
            if (self.syncManager) {
                return self.syncManager.hasPendingSync();
            }
            return false;
        };
    }

    /**
     * 设置 API 客户端
     * @param {Object} apiClient - API 客户端
     */
    setApiClient(apiClient) {
        this.apiClient = apiClient;
        if (this.syncManager) {
            this.syncManager.setApiClient(this._createConfigApiAdapter());
        }
    }

    /**
     * 启用/禁用同步
     * @param {boolean} enabled - 是否启用
     */
    setEnabled(enabled) {
        this.enabled = enabled;
    }

    /**
     * 获取同步状态
     * @returns {Object}
     */
    getStatus() {
        if (this.syncManager) {
            return {
                enabled: this.enabled,
                initialized: this.initialized,
                ...this.syncManager.getStatus()
            };
        }
        return {
            enabled: this.enabled,
            initialized: this.initialized,
            state: 'idle',
            pendingCount: 0
        };
    }

    /**
     * 手动触发同步
     * @returns {Promise<Object>}
     */
    async sync() {
        if (this.syncManager && this.enabled) {
            return await this.syncManager.sync();
        }
        return { success: false, reason: 'sync_disabled' };
    }

    /**
     * 销毁
     */
    destroy() {
        // 恢复原始方法
        if (this._originalSave) {
            this.configManager.save = this._originalSave;
        }
        if (this._originalLoad) {
            this.configManager.load = this._originalLoad;
        }

        // 销毁 SyncManager
        if (this.syncManager) {
            this.syncManager.destroy();
        }

        this.initialized = false;
    }
}

/**
 * 为 ConfigManager 添加同步功能的便捷函数
 * @param {Object} configManager - ConfigManager 实例
 * @param {Object} options - 配置选项
 * @returns {ConfigSyncEnhancer}
 */
export function enhanceConfigWithSync(configManager, options = {}) {
    const enhancer = new ConfigSyncEnhancer(configManager, options);
    return enhancer;
}

export default ConfigSyncEnhancer;
