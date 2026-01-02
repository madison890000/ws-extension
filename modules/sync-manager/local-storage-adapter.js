/**
 * 本地存储适配器
 * Local Storage Adapter
 * 
 * 统一 Chrome Storage 和 localStorage 接口，提供自动回退机制
 * Requirements: 1.1, 1.2
 */

import { isValidSyncData } from './types.js';

/**
 * 本地存储适配器类
 * 优先使用 Chrome Storage API，自动回退到 localStorage
 */
export class LocalStorageAdapter {
    /**
     * @param {Object} options - 配置选项
     * @param {string} [options.prefix='whatsup_sync_'] - 键名前缀
     * @param {boolean} [options.preferChrome=true] - 是否优先使用 Chrome Storage
     */
    constructor(options = {}) {
        this.prefix = options.prefix || 'whatsup_sync_';
        this.preferChrome = options.preferChrome !== false;
        this.useChrome = this._detectChromeStorage();
        this._memoryFallback = {}; // 内存回退存储
    }

    /**
     * 检测 Chrome Storage 是否可用
     * @returns {boolean}
     * @private
     */
    _detectChromeStorage() {
        try {
            return this.preferChrome && 
                   typeof chrome !== 'undefined' && 
                   chrome.storage && 
                   chrome.storage.local &&
                   typeof chrome.storage.local.get === 'function';
        } catch (e) {
            return false;
        }
    }

    /**
     * 检测 localStorage 是否可用
     * @returns {boolean}
     * @private
     */
    _detectLocalStorage() {
        try {
            const testKey = '__storage_test__';
            localStorage.setItem(testKey, 'test');
            localStorage.removeItem(testKey);
            return true;
        } catch (e) {
            return false;
        }
    }

    /**
     * 获取完整的键名（带前缀）
     * @param {string} key - 原始键名
     * @returns {string}
     * @private
     */
    _getFullKey(key) {
        return this.prefix + key;
    }

    /**
     * 从完整键名中移除前缀
     * @param {string} fullKey - 完整键名
     * @returns {string}
     * @private
     */
    _removePrefix(fullKey) {
        if (fullKey.startsWith(this.prefix)) {
            return fullKey.substring(this.prefix.length);
        }
        return fullKey;
    }

    /**
     * 获取数据
     * @param {string} key - 数据键名
     * @returns {Promise<*>} 存储的数据，不存在则返回 null
     */
    async get(key) {
        const fullKey = this._getFullKey(key);

        // 尝试 Chrome Storage
        if (this.useChrome) {
            try {
                return await this._getChromeStorage(fullKey);
            } catch (error) {
                console.warn('[LocalStorageAdapter] Chrome Storage get failed, falling back:', error);
            }
        }

        // 回退到 localStorage
        if (this._detectLocalStorage()) {
            try {
                return this._getLocalStorage(fullKey);
            } catch (error) {
                console.warn('[LocalStorageAdapter] localStorage get failed, using memory:', error);
            }
        }

        // 最终回退到内存存储
        return this._memoryFallback[fullKey] || null;
    }

    /**
     * 从 Chrome Storage 获取数据
     * @param {string} fullKey - 完整键名
     * @returns {Promise<*>}
     * @private
     */
    async _getChromeStorage(fullKey) {
        return new Promise((resolve, reject) => {
            chrome.storage.local.get([fullKey], (result) => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    resolve(result[fullKey] || null);
                }
            });
        });
    }

    /**
     * 从 localStorage 获取数据
     * @param {string} fullKey - 完整键名
     * @returns {*}
     * @private
     */
    _getLocalStorage(fullKey) {
        const value = localStorage.getItem(fullKey);
        if (value === null) return null;
        
        try {
            return JSON.parse(value);
        } catch (e) {
            // 如果不是 JSON，返回原始字符串
            return value;
        }
    }

    /**
     * 设置数据
     * @param {string} key - 数据键名
     * @param {*} data - 要存储的数据
     * @returns {Promise<void>}
     */
    async set(key, data) {
        const fullKey = this._getFullKey(key);

        // 尝试 Chrome Storage
        if (this.useChrome) {
            try {
                await this._setChromeStorage(fullKey, data);
                return;
            } catch (error) {
                console.warn('[LocalStorageAdapter] Chrome Storage set failed, falling back:', error);
            }
        }

        // 回退到 localStorage
        if (this._detectLocalStorage()) {
            try {
                this._setLocalStorage(fullKey, data);
                return;
            } catch (error) {
                console.warn('[LocalStorageAdapter] localStorage set failed, using memory:', error);
            }
        }

        // 最终回退到内存存储
        this._memoryFallback[fullKey] = data;
    }

    /**
     * 设置 Chrome Storage 数据
     * @param {string} fullKey - 完整键名
     * @param {*} data - 数据
     * @returns {Promise<void>}
     * @private
     */
    async _setChromeStorage(fullKey, data) {
        return new Promise((resolve, reject) => {
            chrome.storage.local.set({ [fullKey]: data }, () => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    resolve();
                }
            });
        });
    }

    /**
     * 设置 localStorage 数据
     * @param {string} fullKey - 完整键名
     * @param {*} data - 数据
     * @private
     */
    _setLocalStorage(fullKey, data) {
        const value = typeof data === 'string' ? data : JSON.stringify(data);
        localStorage.setItem(fullKey, value);
    }

    /**
     * 删除数据
     * @param {string} key - 数据键名
     * @returns {Promise<void>}
     */
    async remove(key) {
        const fullKey = this._getFullKey(key);

        // 尝试 Chrome Storage
        if (this.useChrome) {
            try {
                await this._removeChromeStorage(fullKey);
            } catch (error) {
                console.warn('[LocalStorageAdapter] Chrome Storage remove failed:', error);
            }
        }

        // 同时从 localStorage 删除
        if (this._detectLocalStorage()) {
            try {
                localStorage.removeItem(fullKey);
            } catch (error) {
                console.warn('[LocalStorageAdapter] localStorage remove failed:', error);
            }
        }

        // 从内存删除
        delete this._memoryFallback[fullKey];
    }

    /**
     * 从 Chrome Storage 删除数据
     * @param {string} fullKey - 完整键名
     * @returns {Promise<void>}
     * @private
     */
    async _removeChromeStorage(fullKey) {
        return new Promise((resolve, reject) => {
            chrome.storage.local.remove([fullKey], () => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    resolve();
                }
            });
        });
    }

    /**
     * 获取所有键名（不含前缀）
     * @returns {Promise<string[]>}
     */
    async getAllKeys() {
        const keys = new Set();

        // 从 Chrome Storage 获取
        if (this.useChrome) {
            try {
                const chromeKeys = await this._getAllChromeStorageKeys();
                chromeKeys.forEach(k => keys.add(k));
            } catch (error) {
                console.warn('[LocalStorageAdapter] Chrome Storage getAllKeys failed:', error);
            }
        }

        // 从 localStorage 获取
        if (this._detectLocalStorage()) {
            try {
                const localKeys = this._getAllLocalStorageKeys();
                localKeys.forEach(k => keys.add(k));
            } catch (error) {
                console.warn('[LocalStorageAdapter] localStorage getAllKeys failed:', error);
            }
        }

        // 从内存获取
        Object.keys(this._memoryFallback)
            .filter(k => k.startsWith(this.prefix))
            .map(k => this._removePrefix(k))
            .forEach(k => keys.add(k));

        return Array.from(keys);
    }

    /**
     * 获取 Chrome Storage 中的所有键
     * @returns {Promise<string[]>}
     * @private
     */
    async _getAllChromeStorageKeys() {
        return new Promise((resolve, reject) => {
            chrome.storage.local.get(null, (items) => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    const keys = Object.keys(items)
                        .filter(k => k.startsWith(this.prefix))
                        .map(k => this._removePrefix(k));
                    resolve(keys);
                }
            });
        });
    }

    /**
     * 获取 localStorage 中的所有键
     * @returns {string[]}
     * @private
     */
    _getAllLocalStorageKeys() {
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(this.prefix)) {
                keys.push(this._removePrefix(key));
            }
        }
        return keys;
    }

    /**
     * 清空所有数据（仅清空带前缀的数据）
     * @returns {Promise<void>}
     */
    async clear() {
        const keys = await this.getAllKeys();
        await Promise.all(keys.map(key => this.remove(key)));
    }

    /**
     * 批量获取数据
     * @param {string[]} keys - 键名数组
     * @returns {Promise<Object>} 键值对对象
     */
    async getMultiple(keys) {
        const result = {};
        await Promise.all(
            keys.map(async (key) => {
                result[key] = await this.get(key);
            })
        );
        return result;
    }

    /**
     * 批量设置数据
     * @param {Object} items - 键值对对象
     * @returns {Promise<void>}
     */
    async setMultiple(items) {
        await Promise.all(
            Object.entries(items).map(([key, value]) => this.set(key, value))
        );
    }

    /**
     * 检查键是否存在
     * @param {string} key - 键名
     * @returns {Promise<boolean>}
     */
    async has(key) {
        const value = await this.get(key);
        return value !== null;
    }

    /**
     * 获取存储使用情况
     * @returns {Promise<Object>}
     */
    async getUsage() {
        const usage = {
            type: 'unknown',
            bytesInUse: 0,
            quota: 0,
            itemCount: 0
        };

        if (this.useChrome) {
            try {
                const chromeUsage = await this._getChromeStorageUsage();
                usage.type = 'chrome';
                usage.bytesInUse = chromeUsage.bytesInUse;
                usage.quota = chromeUsage.quota;
            } catch (error) {
                console.warn('[LocalStorageAdapter] Failed to get Chrome Storage usage:', error);
            }
        } else if (this._detectLocalStorage()) {
            usage.type = 'localStorage';
            usage.bytesInUse = this._getLocalStorageSize();
            usage.quota = 5 * 1024 * 1024; // 约 5MB
        } else {
            usage.type = 'memory';
            usage.bytesInUse = JSON.stringify(this._memoryFallback).length * 2;
            usage.quota = -1; // 无限制
        }

        usage.itemCount = (await this.getAllKeys()).length;
        return usage;
    }

    /**
     * 获取 Chrome Storage 使用情况
     * @returns {Promise<Object>}
     * @private
     */
    async _getChromeStorageUsage() {
        return new Promise((resolve, reject) => {
            chrome.storage.local.getBytesInUse(null, (bytesInUse) => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    resolve({
                        bytesInUse,
                        quota: chrome.storage.local.QUOTA_BYTES || 5242880
                    });
                }
            });
        });
    }

    /**
     * 获取 localStorage 使用大小
     * @returns {number}
     * @private
     */
    _getLocalStorageSize() {
        let totalSize = 0;
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(this.prefix)) {
                const value = localStorage.getItem(key);
                totalSize += (key.length + (value ? value.length : 0)) * 2;
            }
        }
        return totalSize;
    }

    /**
     * 获取当前使用的存储类型
     * @returns {string}
     */
    getStorageType() {
        if (this.useChrome) return 'chrome';
        if (this._detectLocalStorage()) return 'localStorage';
        return 'memory';
    }

    /**
     * 监听存储变化（仅 Chrome Storage 支持）
     * @param {Function} callback - 回调函数
     * @returns {Function} 取消监听的函数
     */
    onChanged(callback) {
        if (!this.useChrome || !chrome.storage.onChanged) {
            return () => {}; // 返回空函数
        }

        const listener = (changes, namespace) => {
            if (namespace !== 'local') return;

            const relevantChanges = {};
            for (const [key, change] of Object.entries(changes)) {
                if (key.startsWith(this.prefix)) {
                    const cleanKey = this._removePrefix(key);
                    relevantChanges[cleanKey] = {
                        oldValue: change.oldValue,
                        newValue: change.newValue
                    };
                }
            }

            if (Object.keys(relevantChanges).length > 0) {
                callback(relevantChanges);
            }
        };

        chrome.storage.onChanged.addListener(listener);
        return () => chrome.storage.onChanged.removeListener(listener);
    }
}

export default LocalStorageAdapter;
