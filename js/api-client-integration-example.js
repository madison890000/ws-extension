/**
 * APIClient 集成示例
 * 展示如何使用简化的 APIClient 替代复杂的同步逻辑
 */

// ============================================
// 示例 1: 配置管理集成
// ============================================

/**
 * 简化的配置管理器 - 使用 APIClient
 */
class SimpleConfigManager {
    constructor(apiClient) {
        this.apiClient = apiClient;
        this.config = {};
    }

    /**
     * 加载配置 - 优先使用缓存，后台刷新
     */
    async load() {
        try {
            // 1. 先从缓存快速加载
            this.config = await this.apiClient.get('/config', { useCache: true });
            console.log('[ConfigManager] Config loaded from cache');
            
            // 2. 后台从 API 刷新（自动更新缓存）
            setTimeout(async () => {
                try {
                    this.config = await this.apiClient.get('/config');
                    console.log('[ConfigManager] Config refreshed from API');
                } catch (error) {
                    console.warn('[ConfigManager] Background refresh failed, using cached data');
                }
            }, 100);
            
            return this.config;
        } catch (error) {
            console.error('[ConfigManager] Failed to load config:', error);
            // 如果缓存也失败，返回默认配置
            return this.getDefaultConfig();
        }
    }

    /**
     * 保存配置 - 直接调用 API
     */
    async save(config) {
        try {
            const result = await this.apiClient.post('/config', config);
            this.config = result.data || config;
            console.log('[ConfigManager] Config saved to API');
            return result;
        } catch (error) {
            console.error('[ConfigManager] Failed to save config:', error);
            throw error;
        }
    }

    /**
     * 更新配置 - 直接调用 API
     */
    async update(updates) {
        try {
            const result = await this.apiClient.put('/config', updates);
            this.config = { ...this.config, ...updates };
            console.log('[ConfigManager] Config updated');
            return result;
        } catch (error) {
            console.error('[ConfigManager] Failed to update config:', error);
            throw error;
        }
    }

    /**
     * 获取默认配置
     */
    getDefaultConfig() {
        return {
            theme: 'light',
            language: 'en',
            notifications: true
        };
    }
}

// ============================================
// 示例 2: 保存消息管理集成
// ============================================

/**
 * 简化的保存消息管理器 - 使用 APIClient
 */
class SimpleSavedMessagesManager {
    constructor(apiClient) {
        this.apiClient = apiClient;
        this.messages = [];
    }

    /**
     * 获取所有消息 - 优先使用缓存
     */
    async getAll() {
        try {
            this.messages = await this.apiClient.get('/saved-messages', { useCache: true });
            return this.messages;
        } catch (error) {
            console.error('[SavedMessages] Failed to load messages:', error);
            return [];
        }
    }

    /**
     * 创建新消息 - 直接调用 API
     */
    async create(message) {
        try {
            const result = await this.apiClient.post('/saved-messages', message);
            console.log('[SavedMessages] Message created');
            
            // 刷新列表
            await this.getAll();
            
            return result;
        } catch (error) {
            console.error('[SavedMessages] Failed to create message:', error);
            throw error;
        }
    }

    /**
     * 更新消息 - 直接调用 API
     */
    async update(id, updates) {
        try {
            const result = await this.apiClient.put(`/saved-messages/${id}`, updates);
            console.log('[SavedMessages] Message updated');
            
            // 刷新列表
            await this.getAll();
            
            return result;
        } catch (error) {
            console.error('[SavedMessages] Failed to update message:', error);
            throw error;
        }
    }

    /**
     * 删除消息 - 直接调用 API
     */
    async delete(id) {
        try {
            await this.apiClient.delete(`/saved-messages/${id}`);
            console.log('[SavedMessages] Message deleted');
            
            // 刷新列表
            await this.getAll();
            
            return true;
        } catch (error) {
            console.error('[SavedMessages] Failed to delete message:', error);
            throw error;
        }
    }
}

// ============================================
// 使用示例
// ============================================

/**
 * 初始化和使用示例
 */
async function initExample() {
    // 1. 创建 APIClient 实例
    const apiClient = new APIClient({
        baseURL: 'http://localhost:3000/api'
    });

    // 2. 设置认证 token（如果需要）
    apiClient.setToken('your-auth-token-here');

    // 3. 创建配置管理器
    const configManager = new SimpleConfigManager(apiClient);

    // 4. 加载配置（优先使用缓存）
    const config = await configManager.load();
    console.log('Loaded config:', config);

    // 5. 更新配置
    await configManager.update({ theme: 'dark' });

    // 6. 创建保存消息管理器
    const messagesManager = new SimpleSavedMessagesManager(apiClient);

    // 7. 获取所有消息
    const messages = await messagesManager.getAll();
    console.log('Loaded messages:', messages);

    // 8. 创建新消息
    await messagesManager.create({
        title: 'Welcome Message',
        content: 'Hello, welcome to our service!',
        category: 'greetings'
    });
}

// ============================================
// 导出
// ============================================

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        SimpleConfigManager,
        SimpleSavedMessagesManager,
        initExample
    };
}

// 如果在浏览器环境中，添加到全局对象
if (typeof window !== 'undefined') {
    window.SimpleConfigManager = SimpleConfigManager;
    window.SimpleSavedMessagesManager = SimpleSavedMessagesManager;
}
