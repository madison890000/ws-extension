/**
 * 存储管理器
 * Storage Manager
 * 
 * 管理扩展配置数据的存储和读取
 */

export class StorageManager {
    constructor() {
        this.storageType = this.detectStorageType();
        this.prefix = 'whatsup_extension_';
    }

    /**
     * 检测存储类型
     * @returns {string} 存储类型
     */
    detectStorageType() {
        // 优先使用Chrome扩展存储
        if (typeof chrome !== 'undefined' && chrome.storage) {
            return 'chrome';
        }
        // 其次使用localStorage
        if (typeof localStorage !== 'undefined') {
            return 'localStorage';
        }
        // 最后使用内存存储
        return 'memory';
    }

    /**
     * 获取存储值
     * @param {string} key - 键名
     * @returns {Promise<*>} 存储值
     */
    async get(key) {
        const fullKey = this.prefix + key;
        
        switch (this.storageType) {
            case 'chrome':
                return new Promise((resolve, reject) => {
                    chrome.storage.local.get([fullKey], (result) => {
                        if (chrome.runtime.lastError) {
                            reject(chrome.runtime.lastError);
                        } else {
                            resolve(result[fullKey]);
                        }
                    });
                });
                
            case 'localStorage':
                try {
                    const value = localStorage.getItem(fullKey);
                    return value ? JSON.parse(value) : undefined;
                } catch (error) {
                    console.error('localStorage get error:', error);
                    return undefined;
                }
                
            case 'memory':
                return this.memoryStorage?.[fullKey];
                
            default:
                return undefined;
        }
    }

    /**
     * 设置存储值
     * @param {string} key - 键名
     * @param {*} value - 值
     * @returns {Promise<void>}
     */
    async set(key, value) {
        const fullKey = this.prefix + key;
        
        switch (this.storageType) {
            case 'chrome':
                return new Promise((resolve, reject) => {
                    chrome.storage.local.set({ [fullKey]: value }, () => {
                        if (chrome.runtime.lastError) {
                            reject(chrome.runtime.lastError);
                        } else {
                            resolve();
                        }
                    });
                });
                
            case 'localStorage':
                try {
                    localStorage.setItem(fullKey, JSON.stringify(value));
                } catch (error) {
                    console.error('localStorage set error:', error);
                    throw error;
                }
                break;
                
            case 'memory':
                if (!this.memoryStorage) {
                    this.memoryStorage = {};
                }
                this.memoryStorage[fullKey] = value;
                break;
        }
    }

    /**
     * 删除存储值
     * @param {string} key - 键名
     * @returns {Promise<void>}
     */
    async remove(key) {
        const fullKey = this.prefix + key;
        
        switch (this.storageType) {
            case 'chrome':
                return new Promise((resolve, reject) => {
                    chrome.storage.local.remove([fullKey], () => {
                        if (chrome.runtime.lastError) {
                            reject(chrome.runtime.lastError);
                        } else {
                            resolve();
                        }
                    });
                });
                
            case 'localStorage':
                localStorage.removeItem(fullKey);
                break;
                
            case 'memory':
                if (this.memoryStorage) {
                    delete this.memoryStorage[fullKey];
                }
                break;
        }
    }

    /**
     * 清空所有存储
     * @returns {Promise<void>}
     */
    async clear() {
        switch (this.storageType) {
            case 'chrome':
                return new Promise((resolve, reject) => {
                    // 获取所有键，然后删除以prefix开头的键
                    chrome.storage.local.get(null, (items) => {
                        if (chrome.runtime.lastError) {
                            reject(chrome.runtime.lastError);
                            return;
                        }
                        
                        const keysToRemove = Object.keys(items)
                            .filter(key => key.startsWith(this.prefix));
                        
                        if (keysToRemove.length === 0) {
                            resolve();
                            return;
                        }
                        
                        chrome.storage.local.remove(keysToRemove, () => {
                            if (chrome.runtime.lastError) {
                                reject(chrome.runtime.lastError);
                            } else {
                                resolve();
                            }
                        });
                    });
                });
                
            case 'localStorage':
                // 删除所有以prefix开头的键
                const keysToRemove = [];
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    if (key && key.startsWith(this.prefix)) {
                        keysToRemove.push(key);
                    }
                }
                keysToRemove.forEach(key => localStorage.removeItem(key));
                break;
                
            case 'memory':
                this.memoryStorage = {};
                break;
        }
    }

    /**
     * 获取所有存储的键
     * @returns {Promise<string[]>} 键名数组
     */
    async getAllKeys() {
        switch (this.storageType) {
            case 'chrome':
                return new Promise((resolve, reject) => {
                    chrome.storage.local.get(null, (items) => {
                        if (chrome.runtime.lastError) {
                            reject(chrome.runtime.lastError);
                        } else {
                            const keys = Object.keys(items)
                                .filter(key => key.startsWith(this.prefix))
                                .map(key => key.substring(this.prefix.length));
                            resolve(keys);
                        }
                    });
                });
                
            case 'localStorage':
                const keys = [];
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    if (key && key.startsWith(this.prefix)) {
                        keys.push(key.substring(this.prefix.length));
                    }
                }
                return keys;
                
            case 'memory':
                if (!this.memoryStorage) return [];
                return Object.keys(this.memoryStorage)
                    .filter(key => key.startsWith(this.prefix))
                    .map(key => key.substring(this.prefix.length));
                
            default:
                return [];
        }
    }

    /**
     * 获取存储使用情况
     * @returns {Promise<Object>} 使用情况信息
     */
    async getUsage() {
        switch (this.storageType) {
            case 'chrome':
                return new Promise((resolve, reject) => {
                    chrome.storage.local.getBytesInUse(null, (bytesInUse) => {
                        if (chrome.runtime.lastError) {
                            reject(chrome.runtime.lastError);
                        } else {
                            resolve({
                                type: 'chrome',
                                bytesInUse: bytesInUse,
                                quota: chrome.storage.local.QUOTA_BYTES || 5242880 // 5MB
                            });
                        }
                    });
                });
                
            case 'localStorage':
                let totalSize = 0;
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    if (key && key.startsWith(this.prefix)) {
                        const value = localStorage.getItem(key);
                        totalSize += key.length + (value ? value.length : 0);
                    }
                }
                return {
                    type: 'localStorage',
                    bytesInUse: totalSize * 2, // 每个字符2字节（UTF-16）
                    quota: 5242880 // 约5MB（浏览器限制）
                };
                
            case 'memory':
                return {
                    type: 'memory',
                    bytesInUse: JSON.stringify(this.memoryStorage || {}).length * 2,
                    quota: -1 // 无限制
                };
                
            default:
                return {
                    type: 'unknown',
                    bytesInUse: 0,
                    quota: 0
                };
        }
    }

    /**
     * 批量获取存储值
     * @param {string[]} keys - 键名数组
     * @returns {Promise<Object>} 键值对对象
     */
    async getMultiple(keys) {
        const result = {};
        
        for (const key of keys) {
            try {
                result[key] = await this.get(key);
            } catch (error) {
                console.error(`Failed to get key ${key}:`, error);
                result[key] = undefined;
            }
        }
        
        return result;
    }

    /**
     * 批量设置存储值
     * @param {Object} items - 键值对对象
     * @returns {Promise<void>}
     */
    async setMultiple(items) {
        const promises = Object.entries(items).map(([key, value]) => 
            this.set(key, value)
        );
        
        await Promise.all(promises);
    }

    /**
     * 检查存储是否可用
     * @returns {boolean} 是否可用
     */
    isAvailable() {
        switch (this.storageType) {
            case 'chrome':
                return typeof chrome !== 'undefined' && 
                       chrome.storage && 
                       chrome.storage.local;
                       
            case 'localStorage':
                try {
                    const testKey = '__storage_test__';
                    localStorage.setItem(testKey, 'test');
                    localStorage.removeItem(testKey);
                    return true;
                } catch {
                    return false;
                }
                
            case 'memory':
                return true;
                
            default:
                return false;
        }
    }

    /**
     * 获取存储类型
     * @returns {string} 存储类型
     */
    getStorageType() {
        return this.storageType;
    }

    /**
     * 监听存储变化
     * @param {Function} callback - 回调函数
     * @returns {Function} 取消监听的函数
     */
    onChanged(callback) {
        if (this.storageType === 'chrome' && chrome.storage.onChanged) {
            const listener = (changes, namespace) => {
                if (namespace === 'local') {
                    const relevantChanges = {};
                    for (const [key, change] of Object.entries(changes)) {
                        if (key.startsWith(this.prefix)) {
                            const cleanKey = key.substring(this.prefix.length);
                            relevantChanges[cleanKey] = {
                                oldValue: change.oldValue,
                                newValue: change.newValue
                            };
                        }
                    }
                    
                    if (Object.keys(relevantChanges).length > 0) {
                        callback(relevantChanges);
                    }
                }
            };
            
            chrome.storage.onChanged.addListener(listener);
            
            // 返回取消监听的函数
            return () => {
                chrome.storage.onChanged.removeListener(listener);
            };
        }
        
        // 对于其他存储类型，返回空函数
        return () => {};
    }
}
