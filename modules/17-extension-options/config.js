/**
 * 配置管理器 - Options UI 复刻版本
 * Configuration Manager - Options UI Clone Version
 * 
 * 管理扩展的所有配置选项，复刻 WhatsAppNew 的配置结构
 */

export class ConfigManager {
    constructor(storage, locale) {
        this.storage = storage;
        this.locale = locale;
        this.config = new Map();
        this.defaultConfig = this.getDefaultConfig();
        this.listeners = new Set();
    }

    /**
     * 获取默认配置 - 复刻 WhatsAppNew 的选项结构
     * @returns {Object} 默认配置对象
     */
    getDefaultConfig() {
        return {
            // Display 显示设置
            display: {
                fullScreenMode: false
            },

            // Messages 消息设置
            messages: {
                restoreDeletedMessages: false
            },

            // Conversations 对话设置
            conversations: {
                keepUnreadOnTop: false
            },

            // Status 状态设置
            status: {
                downloadByClick: false
            },

            // Delete messages 删除消息设置
            deleteMessages: {
                unlimitedDelete: false
            },

            // Name in messages 消息中的姓名设置
            nameInMessages: {
                addNameAtBeginning: false
            },

            // Calls 通话设置
            calls: {
                autoRejectCalls: false
            },

            // Pinned conversations 固定对话设置
            pinnedConversations: {
                unlimitedPins: false
            },

            // File size 文件大小设置
            fileSize: {
                increaseVideoLimit: false
            },

            // Message sharing 消息分享设置
            messageSharing: {
                increaseSharingLimit: false
            },

            // Chats 聊天设置
            chats: {
                disableChatFilters: false
            },

            // Link preview 链接预览设置
            linkPreview: {
                enableLargePreview: false
            },

            // Quick messages 快捷消息设置
            quickMessages: {
                keepAlwaysOpen: false
            },

            // Shipping notifications 推送通知设置
            shippingNotifications: {
                disableAutoPush: false
            },

            // Notifications 通知设置
            notifications: {
                contactOnlineOffline: false,
                specificContactNotify: false,
                specificContactsList: [], // 特定联系人列表
                playSound: true
            },

            // 兼容旧版配置
            privacy: {
                hideOnlineStatus: false,
                hideTypingStatus: false,
                disableReadReceipts: false,
                contactOnlineNotify: false,
                specificContactNotify: false,
                statusDownload: false,
                autoRejectCalls: false,
                notificationSound: true,
                unlimitedDelete: false,
                showNameInMessage: false
            },

            // 主题设置
            theme: {
                current: 'light',
                autoSwitch: false
            },

            // 语言设置
            language: {
                current: 'auto'
            }
        };
    }

    /**
     * 获取配置项
     * @param {string} key - 配置键名，支持点号分隔的路径
     * @returns {*} 配置值
     */
    get(key) {
        const keys = key.split('.');
        
        // 首先从 Map 中获取顶层键
        const topKey = keys[0];
        let current = this.config.get(topKey);
        
        // 如果只有一个键，直接返回
        if (keys.length === 1) {
            return current !== undefined ? current : this.getDefaultValue(key);
        }
        
        // 遍历嵌套路径
        for (let i = 1; i < keys.length; i++) {
            const k = keys[i];
            if (current && typeof current === 'object' && k in current) {
                current = current[k];
            } else {
                return this.getDefaultValue(key);
            }
        }
        
        return current;
    }

    /**
     * 设置配置项
     * @param {string} key - 配置键名
     * @param {*} value - 配置值
     */
    set(key, value) {
        const keys = key.split('.');
        const topKey = keys[0];
        
        // 获取或创建顶层对象
        let topValue = this.config.get(topKey);
        if (topValue === undefined || typeof topValue !== 'object') {
            topValue = {};
        } else {
            // 深拷贝以避免引用问题
            topValue = JSON.parse(JSON.stringify(topValue));
        }
        
        // 如果只有一个键，直接设置
        if (keys.length === 1) {
            const oldValue = this.config.get(topKey);
            this.config.set(topKey, value);
            this.notifyListeners(key, value, oldValue);
            return;
        }
        
        // 遍历并设置嵌套值
        let target = topValue;
        for (let i = 1; i < keys.length - 1; i++) {
            const k = keys[i];
            if (!target[k] || typeof target[k] !== 'object') {
                target[k] = {};
            }
            target = target[k];
        }
        
        const lastKey = keys[keys.length - 1];
        const oldValue = target[lastKey];
        target[lastKey] = value;
        
        // 更新 Map
        this.config.set(topKey, topValue);
        this.notifyListeners(key, value, oldValue);
    }

    /**
     * 获取默认值
     * @param {string} key - 配置键名
     * @returns {*} 默认值
     */
    getDefaultValue(key) {
        const keys = key.split('.');
        let current = this.defaultConfig;
        
        for (const k of keys) {
            if (current && typeof current === 'object' && k in current) {
                current = current[k];
            } else {
                return undefined;
            }
        }
        
        return current;
    }

    /**
     * 检查配置项是否存在
     * @param {string} key - 配置键名
     * @returns {boolean} 是否存在
     */
    has(key) {
        return this.get(key) !== undefined;
    }

    /**
     * 删除配置项
     * @param {string} key - 配置键名
     */
    delete(key) {
        const keys = key.split('.');
        let current = Object.fromEntries(this.config);
        
        if (keys.length === 1) {
            delete current[keys[0]];
        } else {
            let target = current;
            for (let i = 0; i < keys.length - 1; i++) {
                const k = keys[i];
                if (!target[k] || typeof target[k] !== 'object') {
                    return;
                }
                target = target[k];
            }
            delete target[keys[keys.length - 1]];
        }
        
        this.config = new Map(Object.entries(current));
        this.notifyListeners(key, undefined, this.getDefaultValue(key));
    }

    /**
     * 获取所有配置
     * @returns {Object} 所有配置
     */
    getAll() {
        return Object.fromEntries(this.config);
    }

    /**
     * 设置多个配置项
     * @param {Object} configs - 配置对象
     */
    setAll(configs) {
        for (const [key, value] of Object.entries(configs)) {
            if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                for (const [subKey, subValue] of Object.entries(value)) {
                    this.set(`${key}.${subKey}`, subValue);
                }
            } else {
                this.set(key, value);
            }
        }
    }

    /**
     * 加载配置
     */
    async load() {
        try {
            const savedConfig = await this.storage.get('extensionConfig');
            if (savedConfig) {
                const mergedConfig = this.mergeConfigs(this.defaultConfig, savedConfig);
                // 深拷贝以避免引用问题
                this.config = new Map(Object.entries(JSON.parse(JSON.stringify(mergedConfig))));
            } else {
                this.config = new Map(Object.entries(JSON.parse(JSON.stringify(this.defaultConfig))));
            }
            console.log('[ConfigManager] Config loaded, keys:', Array.from(this.config.keys()));
        } catch (error) {
            console.error('Failed to load config:', error);
            this.config = new Map(Object.entries(JSON.parse(JSON.stringify(this.defaultConfig))));
        }
    }

    /**
     * 保存配置
     */
    async save() {
        try {
            const configObject = Object.fromEntries(this.config);
            await this.storage.set('extensionConfig', configObject);
        } catch (error) {
            console.error('Failed to save config:', error);
            throw error;
        }
    }

    /**
     * 重置配置
     */
    async reset() {
        this.config = new Map(Object.entries(this.defaultConfig));
        await this.save();
        this.notifyListeners('*', this.getAll(), {});
    }

    /**
     * 合并配置对象
     * @param {Object} defaultConfig - 默认配置
     * @param {Object} userConfig - 用户配置
     * @returns {Object} 合并后的配置
     */
    mergeConfigs(defaultConfig, userConfig) {
        const merged = { ...defaultConfig };
        
        for (const [key, value] of Object.entries(userConfig)) {
            if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                if (typeof merged[key] === 'object' && merged[key] !== null) {
                    merged[key] = this.mergeConfigs(merged[key], value);
                } else {
                    merged[key] = { ...value };
                }
            } else {
                merged[key] = value;
            }
        }
        
        return merged;
    }

    /**
     * 导出所有配置
     * @returns {Object} 配置数据
     */
    exportAll() {
        return {
            version: '1.0',
            timestamp: Date.now(),
            config: Object.fromEntries(this.config)
        };
    }

    /**
     * 导入配置
     * @param {Object} data - 导入的数据
     */
    async importAll(data) {
        try {
            if (data.config) {
                const mergedConfig = this.mergeConfigs(this.defaultConfig, data.config);
                this.config = new Map(Object.entries(mergedConfig));
                await this.save();
                this.notifyListeners('*', this.getAll(), {});
            }
        } catch (error) {
            console.error('Failed to import config:', error);
            throw error;
        }
    }

    /**
     * 添加配置变更监听器
     * @param {Function} listener - 监听器函数
     */
    addListener(listener) {
        this.listeners.add(listener);
    }

    /**
     * 移除配置变更监听器
     * @param {Function} listener - 监听器函数
     */
    removeListener(listener) {
        this.listeners.delete(listener);
    }

    /**
     * 通知所有监听器
     * @param {string} key - 配置键名
     * @param {*} newValue - 新值
     * @param {*} oldValue - 旧值
     */
    notifyListeners(key, newValue, oldValue) {
        for (const listener of this.listeners) {
            try {
                listener(key, newValue, oldValue);
            } catch (error) {
                console.error('Config listener error:', error);
            }
        }
    }

    /**
     * 获取配置摘要
     * @returns {Object} 配置摘要
     */
    getSummary() {
        const config = this.getAll();
        return {
            display: config.display?.fullScreenMode || false,
            messages: config.messages?.restoreDeletedMessages || false,
            calls: config.calls?.autoRejectCalls || false,
            theme: config.theme?.current || 'light',
            language: config.language?.current || 'auto'
        };
    }

    /**
     * 获取所有配置键（用于测试）
     * @returns {Array} 配置键列表
     */
    getAllConfigKeys() {
        const keys = [];
        const extractKeys = (obj, prefix = '') => {
            for (const [key, value] of Object.entries(obj)) {
                const fullKey = prefix ? `${prefix}.${key}` : key;
                if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                    extractKeys(value, fullKey);
                } else {
                    keys.push(fullKey);
                }
            }
        };
        extractKeys(this.defaultConfig);
        return keys;
    }
}
