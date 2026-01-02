/**
 * Privacy Storage Management
 * 隐私设置存储管理
 */

class PrivacyStorage {
    constructor() {
        this.storageKey = 'whatsup_privacy_settings';
        this.defaultSettings = {
            // 隐私遮盖选项
            blurRecentMessages: false,
            blurContactNames: false,
            blurContactPhotos: false,
            blurMessages: false,
            
            // 隐私功能选项
            hideOnlineStatus: false,        // 隐藏在线状态 (Stealth Mode)
            hideTypingStatus: false,        // 隐藏正在输入状态
            hideAudioListening: false,      // 隐藏音频收听状态
            disableReadReceipts: false,     // 禁用已读回执 (蓝色勾选)
            disableStatusViewed: false,     // 禁用状态查看回执
            
            // 通知选项
            contactOnlineNotify: false,     // 联系人上线/下线通知
            specificContactNotify: false,   // 特定联系人通知
            autoRejectCalls: false,         // 自动拒绝来电
            notificationSound: true         // 通知声音
        };
        this.cache = null;
    }

    /**
     * 初始化存储
     */
    async init() {
        try {
            await this.loadSettings();
            console.log('✅ Privacy Storage initialized');
        } catch (error) {
            console.error('❌ Failed to initialize Privacy Storage:', error);
            throw error;
        }
    }

    /**
     * 加载设置
     */
    async loadSettings() {
        try {
            // 尝试从Chrome存储加载
            if (typeof chrome !== 'undefined' && chrome.storage) {
                const result = await chrome.storage.local.get(this.storageKey);
                this.cache = { ...this.defaultSettings, ...(result[this.storageKey] || {}) };
            } else {
                // 降级到localStorage
                const stored = localStorage.getItem(this.storageKey);
                const parsedSettings = stored ? JSON.parse(stored) : {};
                this.cache = { ...this.defaultSettings, ...parsedSettings };
            }
        } catch (error) {
            console.warn('Failed to load settings from storage, using defaults:', error);
            this.cache = { ...this.defaultSettings };
        }
    }

    /**
     * 保存设置
     */
    async saveSettings() {
        if (!this.cache) {
            return;
        }

        try {
            // 尝试保存到Chrome存储
            if (typeof chrome !== 'undefined' && chrome.storage) {
                await chrome.storage.local.set({
                    [this.storageKey]: this.cache
                });
            } else {
                // 降级到localStorage
                localStorage.setItem(this.storageKey, JSON.stringify(this.cache));
            }
        } catch (error) {
            console.error('Failed to save settings:', error);
            throw error;
        }
    }

    /**
     * 获取单个设置
     */
    async get(key) {
        if (!this.cache) {
            await this.loadSettings();
        }

        return this.cache[key] !== undefined ? this.cache[key] : this.defaultSettings[key];
    }

    /**
     * 设置单个值
     */
    async set(key, value) {
        if (!this.cache) {
            await this.loadSettings();
        }

        this.cache[key] = value;
        await this.saveSettings();
    }

    /**
     * 获取所有设置
     */
    async getAll() {
        if (!this.cache) {
            await this.loadSettings();
        }

        return { ...this.cache };
    }

    /**
     * 设置多个值
     */
    async setMultiple(settings) {
        if (!this.cache) {
            await this.loadSettings();
        }

        Object.assign(this.cache, settings);
        await this.saveSettings();
    }

    /**
     * 重置为默认设置
     */
    async reset() {
        this.cache = { ...this.defaultSettings };
        await this.saveSettings();
    }

    /**
     * 清除所有设置
     */
    async clear() {
        await this.reset();
    }

    /**
     * 导出设置
     */
    async export() {
        const settings = await this.getAll();
        return {
            version: '1.0',
            timestamp: Date.now(),
            settings: settings
        };
    }

    /**
     * 导入设置
     */
    async import(data) {
        if (!data || !data.settings) {
            throw new Error('Invalid import data');
        }

        // 验证设置键
        const validKeys = Object.keys(this.defaultSettings);
        const filteredSettings = {};

        Object.entries(data.settings).forEach(([key, value]) => {
            if (validKeys.includes(key)) {
                filteredSettings[key] = value;
            }
        });

        await this.setMultiple(filteredSettings);
        return filteredSettings;
    }

    /**
     * 获取设置统计
     */
    async getStats() {
        const settings = await this.getAll();
        const enabledCount = Object.values(settings).filter(Boolean).length;
        const totalCount = Object.keys(settings).length;

        return {
            total: totalCount,
            enabled: enabledCount,
            disabled: totalCount - enabledCount,
            percentage: Math.round((enabledCount / totalCount) * 100)
        };
    }

    /**
     * 监听设置变化
     */
    onChange(callback) {
        if (typeof chrome !== 'undefined' && chrome.storage) {
            chrome.storage.onChanged.addListener((changes, areaName) => {
                if (areaName === 'local' && changes[this.storageKey]) {
                    const newValue = changes[this.storageKey].newValue;
                    const oldValue = changes[this.storageKey].oldValue;
                    callback(newValue, oldValue);
                }
            });
        } else {
            // 对于localStorage，使用storage事件
            window.addEventListener('storage', (e) => {
                if (e.key === this.storageKey) {
                    const newValue = e.newValue ? JSON.parse(e.newValue) : null;
                    const oldValue = e.oldValue ? JSON.parse(e.oldValue) : null;
                    callback(newValue, oldValue);
                }
            });
        }
    }

    /**
     * 检查设置是否有效
     */
    validateSettings(settings) {
        const validKeys = Object.keys(this.defaultSettings);
        const errors = [];

        Object.entries(settings).forEach(([key, value]) => {
            if (!validKeys.includes(key)) {
                errors.push(`Invalid setting key: ${key}`);
            }

            if (typeof value !== 'boolean') {
                errors.push(`Invalid setting value for ${key}: expected boolean, got ${typeof value}`);
            }
        });

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * 获取设置描述
     */
    getSettingDescription(key) {
        const descriptions = {
            blurRecentMessages: 'Blur recent messages in chat list',
            blurContactNames: 'Blur contact names throughout the interface',
            blurContactPhotos: 'Blur contact profile photos',
            blurMessages: 'Blur message content in conversations',
            
            hideOnlineStatus: 'Hide your online status from others (Stealth Mode)',
            hideTypingStatus: 'Hide typing indicator when composing messages',
            hideAudioListening: 'Hide audio listening status',
            disableReadReceipts: 'Disable read receipts (blue checkmarks)',
            disableStatusViewed: 'Disable status viewed receipts',
            
            contactOnlineNotify: 'Get notified when contacts come online/offline',
            specificContactNotify: 'Enable notifications for specific contacts',
            autoRejectCalls: 'Automatically reject incoming calls',
            notificationSound: 'Enable notification sounds'
        };

        return descriptions[key] || 'No description available';
    }

    /**
     * 获取设置分组
     */
    getSettingsByCategory() {
        const settings = this.cache || this.defaultSettings;
        
        return {
            blur: {
                blurRecentMessages: settings.blurRecentMessages,
                blurContactNames: settings.blurContactNames,
                blurContactPhotos: settings.blurContactPhotos,
                blurMessages: settings.blurMessages
            },
            stealth: {
                hideOnlineStatus: settings.hideOnlineStatus,
                hideTypingStatus: settings.hideTypingStatus,
                hideAudioListening: settings.hideAudioListening,
                disableReadReceipts: settings.disableReadReceipts,
                disableStatusViewed: settings.disableStatusViewed
            },
            notifications: {
                contactOnlineNotify: settings.contactOnlineNotify,
                specificContactNotify: settings.specificContactNotify,
                autoRejectCalls: settings.autoRejectCalls,
                notificationSound: settings.notificationSound
            }
        };
    }

    /**
     * 批量操作：启用分组
     */
    async enableCategory(category) {
        const categorySettings = this.getSettingsByCategory()[category];
        if (!categorySettings) {
            throw new Error(`Invalid category: ${category}`);
        }

        const updates = {};
        Object.keys(categorySettings).forEach(key => {
            updates[key] = true;
        });

        await this.setMultiple(updates);
        return updates;
    }

    /**
     * 批量操作：禁用分组
     */
    async disableCategory(category) {
        const categorySettings = this.getSettingsByCategory()[category];
        if (!categorySettings) {
            throw new Error(`Invalid category: ${category}`);
        }

        const updates = {};
        Object.keys(categorySettings).forEach(key => {
            updates[key] = false;
        });

        await this.setMultiple(updates);
        return updates;
    }

    /**
     * 创建设置备份
     */
    async createBackup() {
        const settings = await this.getAll();
        const backup = {
            id: Date.now().toString(),
            name: `Privacy Backup ${new Date().toLocaleString()}`,
            timestamp: Date.now(),
            settings: settings
        };

        // 保存备份到存储
        const backups = await this.getBackups();
        backups.push(backup);
        
        // 只保留最近10个备份
        if (backups.length > 10) {
            backups.splice(0, backups.length - 10);
        }

        await this.saveBackups(backups);
        return backup;
    }

    /**
     * 获取所有备份
     */
    async getBackups() {
        try {
            if (typeof chrome !== 'undefined' && chrome.storage) {
                const result = await chrome.storage.local.get('whatsup_privacy_backups');
                return result.whatsup_privacy_backups || [];
            } else {
                const stored = localStorage.getItem('whatsup_privacy_backups');
                return stored ? JSON.parse(stored) : [];
            }
        } catch (error) {
            console.warn('Failed to load backups:', error);
            return [];
        }
    }

    /**
     * 保存备份列表
     */
    async saveBackups(backups) {
        try {
            if (typeof chrome !== 'undefined' && chrome.storage) {
                await chrome.storage.local.set({
                    whatsup_privacy_backups: backups
                });
            } else {
                localStorage.setItem('whatsup_privacy_backups', JSON.stringify(backups));
            }
        } catch (error) {
            console.error('Failed to save backups:', error);
            throw error;
        }
    }

    /**
     * 恢复备份
     */
    async restoreBackup(backupId) {
        const backups = await this.getBackups();
        const backup = backups.find(b => b.id === backupId);
        
        if (!backup) {
            throw new Error(`Backup not found: ${backupId}`);
        }

        await this.setMultiple(backup.settings);
        return backup.settings;
    }

    /**
     * 删除备份
     */
    async deleteBackup(backupId) {
        const backups = await this.getBackups();
        const filteredBackups = backups.filter(b => b.id !== backupId);
        await this.saveBackups(filteredBackups);
        return filteredBackups;
    }
}

// 暴露到全局作用域
window.PrivacyStorage = PrivacyStorage;
