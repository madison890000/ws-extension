/**
 * APIClient - 简化的 API 客户端
 * 直接调用 API，自动处理缓存
 * API 优先策略：所有操作直接调用 API，缓存仅用于加速和降级
 */
class APIClient {
    constructor(options = {}) {
        this.baseURL = options.baseURL || 'http://localhost:3000/api';
        this.cache = new CacheManager();
    }

    /**
     * GET 请求
     * @param {string} endpoint - API 端点（如 '/config'）
     * @param {Object} options - 请求选项
     * @param {boolean} options.useCache - 是否优先使用缓存
     * @returns {Promise<any>} API 响应数据
     */
    async get(endpoint, options = {}) {
        try {
            // 1. 如果需要快速响应，先返回缓存
            if (options.useCache) {
                const cached = await this.cache.get(endpoint);
                if (cached) {
                    console.log('[APIClient] Using cached data for:', endpoint);
                    return cached;
                }
            }

            // 2. 调用 API
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'GET',
                headers: this.getHeaders()
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();

            // 3. 缓存结果
            await this.cache.set(endpoint, data);

            return data;
        } catch (error) {
            console.error('[APIClient] GET failed:', error);

            // 4. 失败时尝试从缓存读取
            const cached = await this.cache.get(endpoint);
            if (cached) {
                console.warn('[APIClient] Using cached data due to API failure');
                return cached;
            }

            throw error;
        }
    }

    /**
     * POST 请求
     * @param {string} endpoint - API 端点
     * @param {any} data - 请求数据
     * @returns {Promise<any>} API 响应数据
     */
    async post(endpoint, data) {
        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.status} ${response.statusText}`);
            }

            const result = await response.json();

            // 清除相关缓存
            await this.cache.invalidate(endpoint);

            return result;
        } catch (error) {
            console.error('[APIClient] POST failed:', error);
            throw error;
        }
    }

    /**
     * PUT 请求
     * @param {string} endpoint - API 端点
     * @param {any} data - 请求数据
     * @returns {Promise<any>} API 响应数据
     */
    async put(endpoint, data) {
        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.status} ${response.statusText}`);
            }

            const result = await response.json();

            // 清除相关缓存
            await this.cache.invalidate(endpoint);

            return result;
        } catch (error) {
            console.error('[APIClient] PUT failed:', error);
            throw error;
        }
    }

    /**
     * DELETE 请求
     * @param {string} endpoint - API 端点
     * @returns {Promise<any>} API 响应数据
     */
    async delete(endpoint) {
        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.status} ${response.statusText}`);
            }

            // 清除相关缓存
            await this.cache.invalidate(endpoint);

            const result = await response.json();
            return result;
        } catch (error) {
            console.error('[APIClient] DELETE failed:', error);
            throw error;
        }
    }

    /**
     * 获取请求头
     * @returns {Object} HTTP 请求头
     */
    getHeaders() {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.getToken()}`
        };
    }

    /**
     * 获取认证 token
     * @returns {string} 认证 token
     */
    getToken() {
        // 从 localStorage 获取 token
        try {
            return localStorage.getItem('auth_token') || '';
        } catch (error) {
            console.error('[APIClient] Error getting token:', error);
            return '';
        }
    }

    /**
     * 设置认证 token
     * @param {string} token - 认证 token
     */
    setToken(token) {
        try {
            localStorage.setItem('auth_token', token);
        } catch (error) {
            console.error('[APIClient] Error setting token:', error);
        }
    }

    /**
     * 清除认证 token
     */
    clearToken() {
        try {
            localStorage.removeItem('auth_token');
        } catch (error) {
            console.error('[APIClient] Error clearing token:', error);
        }
    }
}

// 导出供其他模块使用
if (typeof module !== 'undefined' && module.exports) {
    module.exports = APIClient;
}
