/**
 * Single Link for Groups - Storage Management
 * 群组链接存储管理
 */

class GroupLinkStorage {
    constructor() {
        this.storageKey = 'linksdegrupos';
        this.statsKey = 'groupLinkStats';
        this.isInitialized = false;
    }

    /**
     * 初始化存储
     */
    async init() {
        try {
            console.log('💾 Initializing Group Link Storage...');
            
            // 确保存储结构存在
            await this.ensureStorageStructure();
            
            this.isInitialized = true;
            console.log('✅ Group Link Storage initialized');
            
            return true;
        } catch (error) {
            console.error('❌ Failed to initialize storage:', error);
            throw error;
        }
    }

    /**
     * 确保存储结构存在
     */
    async ensureStorageStructure() {
        try {
            const existingData = await this.getFromStorage(this.storageKey);
            if (!existingData) {
                // 创建默认存储结构
                await this.saveToStorage(this.storageKey, []);
                console.log('📁 Created default storage structure');
            }
        } catch (error) {
            console.error('❌ Failed to ensure storage structure:', error);
            throw error;
        }
    }

    /**
     * 保存群组链接配置
     */
    async saveGroupLink(config) {
        try {
            const allLinks = await this.getAllGroupLinks();
            const existingIndex = allLinks.findIndex(link => link.id === config.id);

            if (existingIndex >= 0) {
                // 更新existing配置
                allLinks[existingIndex] = config;
            } else {
                // 添加新配置
                allLinks.push(config);
            }

            await this.saveToStorage(this.storageKey, allLinks);
            
            // 触发更新事件
            this.dispatchStorageEvent('groupLinksUpdated', { 
                action: existingIndex >= 0 ? 'updated' : 'created',
                config 
            });

            console.log('✅ Group link saved:', config.id);
            return config;

        } catch (error) {
            console.error('❌ Failed to save group link:', error);
            throw error;
        }
    }

    /**
     * 获取单个群组链接配置
     */
    async getGroupLink(linkId) {
        try {
            const allLinks = await this.getAllGroupLinks();
            return allLinks.find(link => link.id === linkId) || null;
        } catch (error) {
            console.error('❌ Failed to get group link:', error);
            throw error;
        }
    }

    /**
     * 获取所有群组链接配置
     */
    async getAllGroupLinks() {
        try {
            const data = await this.getFromStorage(this.storageKey);
            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.error('❌ Failed to get all group links:', error);
            return [];
        }
    }

    /**
     * 删除群组链接配置
     */
    async deleteGroupLink(linkId) {
        try {
            const allLinks = await this.getAllGroupLinks();
            const filteredLinks = allLinks.filter(link => link.id !== linkId);
            
            if (filteredLinks.length === allLinks.length) {
                throw new Error('Group link not found: ' + linkId);
            }

            await this.saveToStorage(this.storageKey, filteredLinks);
            
            // 同时删除统计数据
            await this.deleteLinkStats(linkId);

            // 触发删除事件
            this.dispatchStorageEvent('groupLinksUpdated', { 
                action: 'deleted',
                linkId 
            });

            console.log('✅ Group link deleted:', linkId);
            return true;

        } catch (error) {
            console.error('❌ Failed to delete group link:', error);
            throw error;
        }
    }

    /**
     * 保存链接统计信息
     */
    async saveLinkStats(linkId, stats) {
        try {
            const allStats = await this.getFromStorage(this.statsKey) || {};
            allStats[linkId] = {
                ...allStats[linkId],
                ...stats,
                lastUpdated: Date.now()
            };

            await this.saveToStorage(this.statsKey, allStats);
            console.log('📊 Link stats saved:', linkId);
            
            return allStats[linkId];
        } catch (error) {
            console.error('❌ Failed to save link stats:', error);
            throw error;
        }
    }

    /**
     * 获取链接统计信息
     */
    async getLinkStats(linkId) {
        try {
            const allStats = await this.getFromStorage(this.statsKey) || {};
            return allStats[linkId] || null;
        } catch (error) {
            console.error('❌ Failed to get link stats:', error);
            return null;
        }
    }

    /**
     * 删除链接统计信息
     */
    async deleteLinkStats(linkId) {
        try {
            const allStats = await this.getFromStorage(this.statsKey) || {};
            delete allStats[linkId];
            await this.saveToStorage(this.statsKey, allStats);
            console.log('🗑️ Link stats deleted:', linkId);
        } catch (error) {
            console.error('❌ Failed to delete link stats:', error);
        }
    }

    /**
     * 从Chrome存储中获取数据
     */
    async getFromStorage(key) {
        return new Promise((resolve, reject) => {
            try {
                if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                    // 使用Chrome存储API
                    chrome.storage.local.get(key, (result) => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else {
                            resolve(result[key]);
                        }
                    });
                } else {
                    // 后备方案：使用localStorage
                    const data = localStorage.getItem(key);
                    resolve(data ? JSON.parse(data) : null);
                }
            } catch (error) {
                reject(error);
            }
        });
    }

    /**
     * 保存数据到Chrome存储
     */
    async saveToStorage(key, data) {
        return new Promise((resolve, reject) => {
            try {
                if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                    // 使用Chrome存储API
                    chrome.storage.local.set({ [key]: data }, () => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else {
                            resolve();
                        }
                    });
                } else {
                    // 后备方案：使用localStorage
                    localStorage.setItem(key, JSON.stringify(data));
                    resolve();
                }
            } catch (error) {
                reject(error);
            }
        });
    }

    /**
     * 从存储中删除数据
     */
    async removeFromStorage(key) {
        return new Promise((resolve, reject) => {
            try {
                if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                    // 使用Chrome存储API
                    chrome.storage.local.remove(key, () => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else {
                            resolve();
                        }
                    });
                } else {
                    // 后备方案：使用localStorage
                    localStorage.removeItem(key);
                    resolve();
                }
            } catch (error) {
                reject(error);
            }
        });
    }

    /**
     * 清空所有群组链接数据
     */
    async clearAllData() {
        try {
            await this.removeFromStorage(this.storageKey);
            await this.removeFromStorage(this.statsKey);
            
            // 重新初始化存储结构
            await this.ensureStorageStructure();
            
            console.log('🧹 All group link data cleared');
            
            // 触发清空事件
            this.dispatchStorageEvent('groupLinksCleared', {});
            
            return true;
        } catch (error) {
            console.error('❌ Failed to clear all data:', error);
            throw error;
        }
    }

    /**
     * 导出所有数据
     */
    async exportData() {
        try {
            const groupLinks = await this.getAllGroupLinks();
            const stats = await this.getFromStorage(this.statsKey) || {};
            
            const exportData = {
                version: '1.0',
                timestamp: Date.now(),
                groupLinks,
                stats
            };
            
            console.log('📤 Data exported');
            return exportData;
        } catch (error) {
            console.error('❌ Failed to export data:', error);
            throw error;
        }
    }

    /**
     * 导入数据
     */
    async importData(importData) {
        try {
            if (!importData || typeof importData !== 'object') {
                throw new Error('Invalid import data');
            }

            // 验证数据格式
            if (!Array.isArray(importData.groupLinks)) {
                throw new Error('Invalid group links data');
            }

            // 保存群组链接
            await this.saveToStorage(this.storageKey, importData.groupLinks);
            
            // 保存统计数据（如果存在）
            if (importData.stats && typeof importData.stats === 'object') {
                await this.saveToStorage(this.statsKey, importData.stats);
            }

            console.log('📥 Data imported successfully');
            
            // 触发导入事件
            this.dispatchStorageEvent('groupLinksImported', { 
                count: importData.groupLinks.length 
            });
            
            return true;
        } catch (error) {
            console.error('❌ Failed to import data:', error);
            throw error;
        }
    }

    /**
     * 获取存储使用情况
     */
    async getStorageUsage() {
        try {
            const groupLinks = await this.getAllGroupLinks();
            const stats = await this.getFromStorage(this.statsKey) || {};
            
            const usage = {
                groupLinksCount: groupLinks.length,
                statsCount: Object.keys(stats).length,
                totalSize: JSON.stringify({ groupLinks, stats }).length
            };
            
            return usage;
        } catch (error) {
            console.error('❌ Failed to get storage usage:', error);
            return { groupLinksCount: 0, statsCount: 0, totalSize: 0 };
        }
    }

    /**
     * 触发存储事件
     */
    dispatchStorageEvent(eventName, detail) {
        try {
            const event = new CustomEvent(eventName, { detail });
            window.dispatchEvent(event);
        } catch (error) {
            console.warn('⚠️ Failed to dispatch storage event:', error);
        }
    }

    /**
     * 验证存储数据完整性
     */
    async validateData() {
        try {
            const groupLinks = await this.getAllGroupLinks();
            const issues = [];

            for (const link of groupLinks) {
                if (!link.id) {
                    issues.push('Missing link ID');
                }
                if (!Array.isArray(link.grupos)) {
                    issues.push(`Invalid grupos array for link ${link.id}`);
                }
                if (typeof link.max !== 'number') {
                    issues.push(`Invalid max value for link ${link.id}`);
                }
            }

            return {
                isValid: issues.length === 0,
                issues,
                totalLinks: groupLinks.length
            };
        } catch (error) {
            console.error('❌ Failed to validate data:', error);
            return { isValid: false, issues: ['Validation failed'], totalLinks: 0 };
        }
    }
}

// 暴露到全局作用域
window.GroupLinkStorage = GroupLinkStorage;
