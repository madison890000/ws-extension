/**
 * WhatsUp+ Analytics Storage Module
 * 数据分析模块的数据存储处理
 */

class AnalyticsStorage {
    constructor() {
        this.storageKey = 'whatsup_analytics_data';
        this.configKey = 'whatsup_analytics_config';
        this.cacheKey = 'whatsup_analytics_cache';
        this.syncEnabled = true;
        
        // 默认配置
        this.defaultConfig = {
            retentionDays: 90,  // 数据保留天数
            autoExport: false,  // 自动导出
            exportInterval: 7,  // 导出间隔（天）
            syncToCloud: false, // 同步到云端
            maxRecords: 10000,  // 最大记录数
            enableTracking: true, // 启用追踪
            trackingInterval: 60000, // 追踪间隔（毫秒）
            aggregateDaily: true, // 每日聚合
            compressionEnabled: true // 启用压缩
        };
    }

    /**
     * 初始化存储
     */
    async init() {
        try {
            console.log('💾 Initializing Analytics Storage...');
            
            // 加载配置
            await this.loadConfig();
            
            // 检查并清理过期数据
            await this.cleanupExpiredData();
            
            // 初始化缓存
            await this.initializeCache();
            
            console.log('✅ Analytics Storage initialized');
            return this;
        } catch (error) {
            console.error('❌ Failed to initialize Analytics Storage:', error);
            throw error;
        }
    }

    /**
     * 加载配置
     */
    async loadConfig() {
        try {
            const stored = localStorage.getItem(this.configKey);
            if (stored) {
                this.config = { ...this.defaultConfig, ...JSON.parse(stored) };
            } else {
                this.config = { ...this.defaultConfig };
                await this.saveConfig();
            }
            console.log('⚙️ Analytics config loaded:', this.config);
        } catch (error) {
            console.error('❌ Failed to load config:', error);
            this.config = { ...this.defaultConfig };
        }
    }

    /**
     * 保存配置
     */
    async saveConfig(config = null) {
        try {
            if (config) {
                this.config = { ...this.config, ...config };
            }
            localStorage.setItem(this.configKey, JSON.stringify(this.config));
            console.log('💾 Analytics config saved');
            return true;
        } catch (error) {
            console.error('❌ Failed to save config:', error);
            return false;
        }
    }

    /**
     * 获取配置
     */
    getConfig(key = null) {
        if (key) {
            return this.config[key];
        }
        return { ...this.config };
    }

    /**
     * 加载分析数据
     */
    async loadData() {
        try {
            // 优先从localStorage加载
            const storedData = localStorage.getItem(this.storageKey);
            if (storedData) {
                const data = JSON.parse(storedData);
                console.log(`📊 Loaded ${data.messages?.length || 0} analytics records from localStorage`);
                return data;
            }

            // 如果localStorage为空，尝试从Chrome Storage加载
            if (typeof chrome !== 'undefined' && chrome.storage) {
                return new Promise((resolve) => {
                    chrome.storage.local.get([this.storageKey], (result) => {
                        if (result[this.storageKey]) {
                            console.log(`📊 Loaded ${result[this.storageKey].messages?.length || 0} analytics records from Chrome Storage`);
                            resolve(result[this.storageKey]);
                        } else {
                            resolve(this.createEmptyData());
                        }
                    });
                });
            }

            return this.createEmptyData();
        } catch (error) {
            console.error('❌ Failed to load analytics data:', error);
            return this.createEmptyData();
        }
    }

    /**
     * 保存分析数据
     */
    async saveData(data) {
        try {
            // 确保数据结构完整
            const dataToSave = {
                messages: data.messages || [],
                stats: data.stats || {},
                lastUpdate: Date.now(),
                version: '1.0.0'
            };

            // 压缩数据（如果启用）
            if (this.config.compressionEnabled) {
                dataToSave.messages = this.compressMessages(dataToSave.messages);
            }

            // 限制记录数量
            if (dataToSave.messages.length > this.config.maxRecords) {
                console.warn(`⚠️ Message count (${dataToSave.messages.length}) exceeds max (${this.config.maxRecords}), trimming...`);
                dataToSave.messages = dataToSave.messages.slice(-this.config.maxRecords);
            }

            // 保存到localStorage
            localStorage.setItem(this.storageKey, JSON.stringify(dataToSave));

            // 如果启用同步，也保存到Chrome Storage
            if (this.syncEnabled && typeof chrome !== 'undefined' && chrome.storage) {
                chrome.storage.local.set({ [this.storageKey]: dataToSave }, () => {
                    if (chrome.runtime.lastError) {
                        console.error('❌ Chrome Storage save failed:', chrome.runtime.lastError);
                    } else {
                        console.log('☁️ Analytics data synced to Chrome Storage');
                    }
                });
            }

            console.log(`💾 Saved ${dataToSave.messages.length} analytics records`);
            return true;
        } catch (error) {
            console.error('❌ Failed to save analytics data:', error);
            return false;
        }
    }

    /**
     * 添加单条记录
     */
    async addRecord(record) {
        try {
            const data = await this.loadData();
            
            // 添加时间戳（如果没有）
            if (!record.timestamp) {
                record.timestamp = new Date().toISOString();
            }
            if (!record.data) {
                record.data = Date.now();
            }

            data.messages.push(record);
            await this.saveData(data);
            
            return true;
        } catch (error) {
            console.error('❌ Failed to add record:', error);
            return false;
        }
    }

    /**
     * 批量添加记录
     */
    async addRecords(records) {
        try {
            const data = await this.loadData();
            
            records.forEach(record => {
                if (!record.timestamp) {
                    record.timestamp = new Date().toISOString();
                }
                if (!record.data) {
                    record.data = Date.now();
                }
                data.messages.push(record);
            });

            await this.saveData(data);
            console.log(`📊 Added ${records.length} records`);
            return true;
        } catch (error) {
            console.error('❌ Failed to add records:', error);
            return false;
        }
    }

    /**
     * 删除记录
     */
    async deleteRecord(recordId) {
        try {
            const data = await this.loadData();
            data.messages = data.messages.filter(msg => msg.id !== recordId);
            await this.saveData(data);
            return true;
        } catch (error) {
            console.error('❌ Failed to delete record:', error);
            return false;
        }
    }

    /**
     * 清空所有数据
     */
    async clearData() {
        try {
            const emptyData = this.createEmptyData();
            
            // 清空localStorage
            localStorage.removeItem(this.storageKey);
            
            // 清空Chrome Storage
            if (typeof chrome !== 'undefined' && chrome.storage) {
                await new Promise((resolve) => {
                    chrome.storage.local.remove([this.storageKey], resolve);
                });
            }
            
            console.log('🗑️ All analytics data cleared');
            return true;
        } catch (error) {
            console.error('❌ Failed to clear data:', error);
            return false;
        }
    }

    /**
     * 清理过期数据
     */
    async cleanupExpiredData() {
        try {
            const data = await this.loadData();
            const retentionMs = this.config.retentionDays * 24 * 60 * 60 * 1000;
            const cutoffTime = Date.now() - retentionMs;
            
            const originalCount = data.messages.length;
            data.messages = data.messages.filter(msg => {
                const msgTime = msg.data || Date.parse(msg.timestamp);
                return msgTime >= cutoffTime;
            });

            const removedCount = originalCount - data.messages.length;
            if (removedCount > 0) {
                await this.saveData(data);
                console.log(`🧹 Cleaned up ${removedCount} expired records`);
            }

            return removedCount;
        } catch (error) {
            console.error('❌ Failed to cleanup expired data:', error);
            return 0;
        }
    }

    /**
     * 压缩消息数据
     */
    compressMessages(messages) {
        // 简单的压缩：移除重复数据，只保留必要字段
        return messages.map(msg => ({
            id: msg.id,
            para: msg.para,
            msg_tipo: msg.msg_tipo,
            disparo_tipo: msg.disparo_tipo,
            data: msg.data,
            agendado: msg.agendado
        }));
    }

    /**
     * 导出数据为JSON
     */
    async exportToJSON() {
        try {
            const data = await this.loadData();
            const exportData = {
                version: '1.0.0',
                exportDate: new Date().toISOString(),
                totalRecords: data.messages.length,
                data: data
            };

            const blob = new Blob([JSON.stringify(exportData, null, 2)], {
                type: 'application/json'
            });

            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `WhatsUp_Analytics_${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(url);

            console.log('📤 Data exported to JSON');
            return true;
        } catch (error) {
            console.error('❌ Failed to export to JSON:', error);
            return false;
        }
    }

    /**
     * 从JSON导入数据
     */
    async importFromJSON(file) {
        try {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                
                reader.onload = async (e) => {
                    try {
                        const importData = JSON.parse(e.target.result);
                        
                        if (!importData.data || !importData.data.messages) {
                            throw new Error('Invalid data format');
                        }

                        // 合并导入的数据
                        const currentData = await this.loadData();
                        const mergedMessages = [...currentData.messages, ...importData.data.messages];
                        
                        // 去重（基于时间戳和目标）
                        const uniqueMessages = this.deduplicateMessages(mergedMessages);
                        
                        currentData.messages = uniqueMessages;
                        await this.saveData(currentData);

                        console.log(`📥 Imported ${importData.data.messages.length} records`);
                        resolve(true);
                    } catch (error) {
                        reject(error);
                    }
                };

                reader.onerror = () => reject(new Error('Failed to read file'));
                reader.readAsText(file);
            });
        } catch (error) {
            console.error('❌ Failed to import from JSON:', error);
            return false;
        }
    }

    /**
     * 去重消息
     */
    deduplicateMessages(messages) {
        const seen = new Set();
        return messages.filter(msg => {
            const key = `${msg.para}_${msg.data}_${msg.msg_tipo}`;
            if (seen.has(key)) {
                return false;
            }
            seen.add(key);
            return true;
        });
    }

    /**
     * 初始化缓存
     */
    async initializeCache() {
        try {
            this.cache = {
                stats: null,
                lastStatsUpdate: 0,
                aggregatedData: null,
                lastAggregation: 0
            };
            console.log('💾 Analytics cache initialized');
        } catch (error) {
            console.error('❌ Failed to initialize cache:', error);
        }
    }

    /**
     * 获取缓存的统计数据
     */
    getCachedStats() {
        const cacheAge = Date.now() - this.cache.lastStatsUpdate;
        const maxAge = this.config.trackingInterval || 60000; // 默认1分钟

        if (this.cache.stats && cacheAge < maxAge) {
            console.log('📊 Using cached stats (age:', cacheAge, 'ms)');
            return this.cache.stats;
        }

        return null;
    }

    /**
     * 更新缓存的统计数据
     */
    setCachedStats(stats) {
        this.cache.stats = stats;
        this.cache.lastStatsUpdate = Date.now();
        console.log('💾 Stats cached');
    }

    /**
     * 创建空数据结构
     */
    createEmptyData() {
        return {
            messages: [],
            stats: {},
            lastUpdate: null,
            version: '1.0.0'
        };
    }

    /**
     * 获取存储统计信息
     */
    async getStorageStats() {
        try {
            const data = await this.loadData();
            const dataSize = JSON.stringify(data).length;

            return {
                totalRecords: data.messages.length,
                storageSize: dataSize,
                storageSizeKB: (dataSize / 1024).toFixed(2),
                storageSizeMB: (dataSize / 1024 / 1024).toFixed(2),
                lastUpdate: data.lastUpdate,
                retentionDays: this.config.retentionDays,
                maxRecords: this.config.maxRecords,
                utilizationPercent: ((data.messages.length / this.config.maxRecords) * 100).toFixed(2)
            };
        } catch (error) {
            console.error('❌ Failed to get storage stats:', error);
            return null;
        }
    }

    /**
     * 启用/禁用同步
     */
    setSyncEnabled(enabled) {
        this.syncEnabled = enabled;
        console.log(`☁️ Sync ${enabled ? 'enabled' : 'disabled'}`);
    }

    /**
     * 获取模块信息
     */
    getInfo() {
        return {
            name: 'Analytics Storage',
            version: '1.0.0',
            storageKey: this.storageKey,
            syncEnabled: this.syncEnabled,
            config: this.config
        };
    }
}

// 创建全局实例
window.AnalyticsStorage = new AnalyticsStorage();

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AnalyticsStorage;
}

