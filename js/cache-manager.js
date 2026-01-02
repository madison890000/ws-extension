/**
 * CacheManager - 简单的缓存管理器
 * 支持 Chrome Storage 和 localStorage
 * 用于缓存 API 响应数据
 */
class CacheManager {
    constructor() {
        this.prefix = 'api_cache_';
        this.useChrome = typeof chrome !== 'undefined' && chrome.storage;
    }

    /**
     * 获取缓存
     * @param {string} key - 缓存键
     * @returns {Promise<any|null>} 缓存的数据，如果不存在则返回 null
     */
    async get(key) {
        const cacheKey = this.prefix + key;
        
        if (this.useChrome) {
            return new Promise((resolve) => {
                chrome.storage.local.get([cacheKey], (result) => {
                    resolve(result[cacheKey] || null);
                });
            });
        } else {
            try {
                const cached = localStorage.getItem(cacheKey);
                return cached ? JSON.parse(cached) : null;
            } catch (error) {
                console.error('[CacheManager] Error reading from localStorage:', error);
                return null;
            }
        }
    }

    /**
     * 设置缓存
     * @param {string} key - 缓存键
     * @param {any} data - 要缓存的数据
     * @returns {Promise<void>}
     */
    async set(key, data) {
        const cacheKey = this.prefix + key;
        
        if (this.useChrome) {
            return new Promise((resolve) => {
                chrome.storage.local.set({ [cacheKey]: data }, resolve);
            });
        } else {
            try {
                localStorage.setItem(cacheKey, JSON.stringify(data));
            } catch (error) {
                console.error('[CacheManager] Error writing to localStorage:', error);
            }
        }
    }

    /**
     * 清除指定缓存
     * @param {string} key - 缓存键
     * @returns {Promise<void>}
     */
    async invalidate(key) {
        const cacheKey = this.prefix + key;
        
        if (this.useChrome) {
            return new Promise((resolve) => {
                chrome.storage.local.remove([cacheKey], resolve);
            });
        } else {
            try {
                localStorage.removeItem(cacheKey);
            } catch (error) {
                console.error('[CacheManager] Error removing from localStorage:', error);
            }
        }
    }

    /**
     * 清除所有缓存
     * @returns {Promise<void>}
     */
    async clear() {
        if (this.useChrome) {
            return new Promise((resolve) => {
                chrome.storage.local.get(null, (items) => {
                    const keys = Object.keys(items).filter(k => k.startsWith(this.prefix));
                    if (keys.length > 0) {
                        chrome.storage.local.remove(keys, resolve);
                    } else {
                        resolve();
                    }
                });
            });
        } else {
            try {
                Object.keys(localStorage)
                    .filter(k => k.startsWith(this.prefix))
                    .forEach(k => localStorage.removeItem(k));
            } catch (error) {
                console.error('[CacheManager] Error clearing localStorage:', error);
            }
        }
    }
}

// 导出供其他模块使用
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CacheManager;
}
