/**
 * 群组单链接 - 本地存储管理
 * 使用Chrome Storage API管理本地数据
 */

class GroupSingleLinkStorage {
    constructor() {
        this.storageKey = 'groupSingleLinks';
        this.cacheKey = 'groupSingleLinksCache';
        this.cacheExpiry = 5 * 60 * 1000; // 5分钟缓存
    }

    /**
     * 保存单链接到本地缓存
     */
    async saveLinkToCache(link) {
        try {
            const cached = await this.getCachedLinks();
            cached[link.link_id] = {
                ...link,
                cachedAt: Date.now()
            };

            await chrome.storage.local.set({
                [this.cacheKey]: cached
            });

            console.log('✅ Link cached:', link.link_id);
        } catch (error) {
            console.error('❌ Failed to cache link:', error);
        }
    }

    /**
     * 获取缓存的单链接
     */
    async getCachedLinks() {
        try {
            const result = await chrome.storage.local.get(this.cacheKey);
            return result[this.cacheKey] || {};
        } catch (error) {
            console.error('❌ Failed to get cached links:', error);
            return {};
        }
    }

    /**
     * 获取特定缓存的单链接
     */
    async getCachedLink(linkId) {
        try {
            const cached = await this.getCachedLinks();
            const link = cached[linkId];

            if (!link) return null;

            // 检查缓存是否过期
            if (Date.now() - link.cachedAt > this.cacheExpiry) {
                console.log('⚠️ Cache expired for link:', linkId);
                return null;
            }

            return link;
        } catch (error) {
            console.error('❌ Failed to get cached link:', error);
            return null;
        }
    }

    /**
     * 获取所有缓存的链接（作为数组）
     */
    async getAllCachedLinks() {
        try {
            const cached = await this.getCachedLinks();
            // 将对象转换为数组
            return Object.values(cached).filter(link => {
                // 只返回未过期的链接
                if (Date.now() - link.cachedAt > this.cacheExpiry) {
                    return false;
                }
                return true;
            });
        } catch (error) {
            console.error('❌ Failed to get all cached links:', error);
            return [];
        }
    }

    /**
     * 从缓存中删除单链接
     */
    async removeLinkFromCache(linkId) {
        try {
            const cached = await this.getCachedLinks();
            delete cached[linkId];

            await chrome.storage.local.set({
                [this.cacheKey]: cached
            });

            console.log('✅ Link removed from cache:', linkId);
        } catch (error) {
            console.error('❌ Failed to remove link from cache:', error);
        }
    }

    /**
     * 清除所有缓存
     */
    async clearCache() {
        try {
            await chrome.storage.local.remove(this.cacheKey);
            console.log('✅ Cache cleared');
        } catch (error) {
            console.error('❌ Failed to clear cache:', error);
        }
    }

    /**
     * 保存用户设置
     */
    async saveSettings(settings) {
        try {
            const key = `${this.storageKey}_settings`;
            await chrome.storage.local.set({
                [key]: {
                    ...settings,
                    updatedAt: Date.now()
                }
            });

            console.log('✅ Settings saved');
        } catch (error) {
            console.error('❌ Failed to save settings:', error);
        }
    }

    /**
     * 获取用户设置
     */
    async getSettings() {
        try {
            const key = `${this.storageKey}_settings`;
            const result = await chrome.storage.local.get(key);
            return result[key] || {
                defaultStrategy: 'least_members',
                defaultMaxMembers: 256,
                autoRefresh: true,
                refreshInterval: 60000 // 1分钟
            };
        } catch (error) {
            console.error('❌ Failed to get settings:', error);
            return {};
        }
    }

    /**
     * 保存最近使用的群组
     */
    async saveRecentGroups(groups) {
        try {
            const key = `${this.storageKey}_recentGroups`;
            await chrome.storage.local.set({
                [key]: groups.slice(0, 20) // 只保留最近20个
            });

            console.log('✅ Recent groups saved');
        } catch (error) {
            console.error('❌ Failed to save recent groups:', error);
        }
    }

    /**
     * 获取最近使用的群组
     */
    async getRecentGroups() {
        try {
            const key = `${this.storageKey}_recentGroups`;
            const result = await chrome.storage.local.get(key);
            return result[key] || [];
        } catch (error) {
            console.error('❌ Failed to get recent groups:', error);
            return [];
        }
    }

    /**
     * 保存用户信息
     */
    async saveUserInfo(userInfo) {
        try {
            const key = `${this.storageKey}_userInfo`;
            await chrome.storage.local.set({
                [key]: {
                    ...userInfo,
                    updatedAt: Date.now()
                }
            });

            console.log('✅ User info saved');
        } catch (error) {
            console.error('❌ Failed to save user info:', error);
        }
    }

    /**
     * 获取用户信息
     */
    async getUserInfo() {
        try {
            const key = `${this.storageKey}_userInfo`;
            const result = await chrome.storage.local.get(key);
            return result[key] || null;
        } catch (error) {
            console.error('❌ Failed to get user info:', error);
            return null;
        }
    }

    /**
     * 获取存储使用情况
     */
    async getStorageUsage() {
        try {
            const bytes = await chrome.storage.local.getBytesInUse();
            return {
                bytes,
                kb: (bytes / 1024).toFixed(2),
                mb: (bytes / (1024 * 1024)).toFixed(2)
            };
        } catch (error) {
            console.error('❌ Failed to get storage usage:', error);
            return null;
        }
    }

    /**
     * 清除所有数据
     */
    async clearAll() {
        try {
            const keys = [
                this.storageKey,
                this.cacheKey,
                `${this.storageKey}_settings`,
                `${this.storageKey}_recentGroups`,
                `${this.storageKey}_userInfo`
            ];

            await chrome.storage.local.remove(keys);
            console.log('✅ All data cleared');
        } catch (error) {
            console.error('❌ Failed to clear all data:', error);
        }
    }
}

// 暴露到全局
window.GroupSingleLinkStorage = GroupSingleLinkStorage;

