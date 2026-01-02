/**
 * WhatsUp+ Configuration Loader
 * 统一配置文件加载和管理
 * 
 * @version 1.0.0
 * @author WhatsUp+ Team
 */

(function(window) {
    'use strict';

    /**
     * 配置加载器类
     */
    class ConfigLoader {
        constructor() {
            this.config = {};
            this.isLoaded = false;
            this.loadPromise = null;
        }

        /**
         * 加载所有配置文件
         * @returns {Promise<Object>} 配置对象
         */
        async load() {
            if (this.isLoaded) {
                return this.config;
            }

            if (this.loadPromise) {
                return this.loadPromise;
            }

            this.loadPromise = this._performLoad();
            
            try {
                this.config = await this.loadPromise;
                this.isLoaded = true;
                return this.config;
            } catch (error) {
                console.error('[ConfigLoader] Failed to load configuration:', error);
                // 返回默认配置
                this.config = this._getDefaultConfig();
                this.isLoaded = true;
                return this.config;
            }
        }

        /**
         * 执行配置加载
         * @private
         */
        async _performLoad() {

            const config = {};

            // 1. 尝试从 Chrome Storage 加载
            config.stored = await this._loadFromStorage();

            // 2. 尝试从配置文件加载
            config.api = await this._loadApiConfig();
            config.oauth = await this._loadOAuthConfig();

            // 3. 合并配置（优先级：Storage > 文件 > 默认）
            const merged = this._mergeConfig(config);

            return merged;
        }

        /**
         * 从 Chrome Storage 加载配置
         * @private
         */
        async _loadFromStorage() {
            try {
                return new Promise((resolve) => {
                    chrome.storage.local.get(['api_config', 'oauth_config', 'app_config'], (result) => {
                        resolve(result || {});
                    });
                });
            } catch (error) {
                console.warn('[ConfigLoader] Failed to load from storage:', error);
                return {};
            }
        }

        /**
         * 加载 API 配置
         * @private
         */
        async _loadApiConfig() {
            try {
                // 尝试加载实际配置文件
                const response = await fetch(chrome.runtime.getURL('config/api-endpoints.json'));
                if (response.ok) {
                    return await response.json();
                }
            } catch (error) {
                console.warn('[ConfigLoader] API config file not found, using defaults');
            }

            // 返回默认API配置
            return {
                baseUrl: 'https://wup.plus',
                timeout: 10000,
                retries: 3
            };
        }

        /**
         * 加载 OAuth 配置
         * @private
         */
        async _loadOAuthConfig() {
            try {
                // 尝试加载实际配置文件
                const response = await fetch(chrome.runtime.getURL('config/oauth.json'));
                if (response.ok) {
                    return await response.json();
                }
            } catch (error) {
                console.warn('[ConfigLoader] OAuth config file not found, using defaults');
            }

            // 返回空OAuth配置（需要用户配置）
            return {
                client_id: null,
                client_secret: null
            };
        }

        /**
         * 合并配置
         * @private
         */
        _mergeConfig(sources) {
            const defaults = this._getDefaultConfig();
            
            // 合并顺序：默认 < 文件 < Storage
            return {
                ...defaults,
                ...(sources.api || {}),
                ...(sources.oauth || {}),
                ...(sources.stored.app_config || {}),
                
                // API配置（Storage优先）
                api: {
                    ...defaults.api,
                    ...(sources.api || {}),
                    ...(sources.stored.api_config || {})
                },
                
                // OAuth配置（Storage优先）
                oauth: {
                    ...defaults.oauth,
                    ...(sources.oauth || {}),
                    ...(sources.stored.oauth_config || {})
                }
            };
        }

        /**
         * 获取默认配置
         * @private
         */
        _getDefaultConfig() {
            return {
                // API配置
                api: {
                    baseUrl: 'https://wup.plus',
                    apiVersion: 'v1',
                    timeout: 10000,
                    retries: 3,
                    endpoints: {
                        // 基本端点
                        user: '/user',
                        license: '/license',
                        message: '/message',
                        voice: '/voice'
                    }
                },
                
                // OAuth配置
                oauth: {
                    client_id: null,
                    client_secret: null,
                    scopes: [
                        'https://www.googleapis.com/auth/contacts',
                        'https://www.googleapis.com/auth/userinfo.profile',
                        'https://www.googleapis.com/auth/userinfo.email'
                    ]
                },
                
                // 代理配置
                proxy: {
                    enabled: false,
                    provider: null,
                    port: null,
                    username: null,
                    password: null
                },
                
                // 应用配置
                app: {
                    debug: false,
                    language: 'en',
                    theme: 'light'
                }
            };
        }

        /**
         * 获取配置值
         * @param {string} key - 配置键（支持点号分隔的路径，如 'api.baseUrl'）
         * @param {*} defaultValue - 默认值
         * @returns {*} 配置值
         */
        get(key, defaultValue = null) {
            if (!this.isLoaded) {
                return defaultValue;
            }

            // 支持点号路径
            const keys = key.split('.');
            let value = this.config;
            
            for (const k of keys) {
                if (value && typeof value === 'object' && k in value) {
                    value = value[k];
                } else {
                    return defaultValue;
                }
            }
            
            return value !== undefined ? value : defaultValue;
        }

        /**
         * 设置配置值（保存到 Storage）
         * @param {string} key - 配置键
         * @param {*} value - 配置值
         * @returns {Promise<boolean>} 是否成功
         */
        async set(key, value) {
            try {
                // 更新内存中的配置
                const keys = key.split('.');
                let target = this.config;
                
                for (let i = 0; i < keys.length - 1; i++) {
                    const k = keys[i];
                    if (!(k in target) || typeof target[k] !== 'object') {
                        target[k] = {};
                    }
                    target = target[k];
                }
                
                target[keys[keys.length - 1]] = value;

                // 保存到 Storage
                const storageKey = this._getStorageKey(keys[0]);
                const storageValue = this.config[keys[0]];
                
                await new Promise((resolve) => {
                    chrome.storage.local.set({ [storageKey]: storageValue }, resolve);
                });

                return true;
            } catch (error) {
                console.error(`[ConfigLoader] Failed to save configuration: ${key}`, error);
                return false;
            }
        }

        /**
         * 获取存储键名
         * @private
         */
        _getStorageKey(section) {
            const mapping = {
                'api': 'api_config',
                'oauth': 'oauth_config',
                'proxy': 'proxy_config',
                'app': 'app_config'
            };
            return mapping[section] || `${section}_config`;
        }

        /**
         * 清除配置
         * @returns {Promise<boolean>}
         */
        async clear() {
            try {
                await new Promise((resolve) => {
                    chrome.storage.local.clear(resolve);
                });
                this.config = this._getDefaultConfig();
                return true;
            } catch (error) {
                console.error('[ConfigLoader] Failed to clear configuration:', error);
                return false;
            }
        }

        /**
         * 获取完整配置对象
         * @returns {Object}
         */
        getAll() {
            return { ...this.config };
        }

        /**
         * 检查配置是否完整
         * @returns {Object} 检查结果
         */
        validate() {
            const issues = [];

            // 检查 OAuth 配置
            if (!this.get('oauth.client_id')) {
                issues.push('OAuth client_id not configured');
            }

            // 检查 API 配置
            if (!this.get('api.baseUrl')) {
                issues.push('API baseUrl not configured');
            }

            return {
                valid: issues.length === 0,
                issues: issues
            };
        }
    }

    // 创建全局单例
    window.WupeConfigLoader = new ConfigLoader();

    // 自动加载配置
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.WupeConfigLoader.load();
        });
    } else {
        window.WupeConfigLoader.load();
    }


})(window);

