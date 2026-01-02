/**
 * 群组单链接 API 封装
 * 处理与后端API的所有通信
 */

class GroupSingleLinkAPI {
    constructor() {
        // 从全局API配置获取基础URL
        if (!window.API_CONFIG || !window.API_CONFIG.baseURL) {
            console.error('CRITICAL: API_CONFIG not loaded');
            throw new Error('API configuration missing');
        }
        
        // 确保包含 /v1 前缀
        let baseURL = window.API_CONFIG.baseURL;
        // 如果baseURL不包含/v1，则添加
        if (!baseURL.endsWith('/v1')) {
            // 移除末尾的斜杠（如果有）
            baseURL = baseURL.replace(/\/$/, '');
            // 添加 /v1 前缀
            baseURL = `${baseURL}/v1`;
        }
        this.baseURL = baseURL;
    }

    /**
     * 检查API服务器健康状态
     */
    async checkHealth() {
        try {
            const healthUrl = `${this.baseURL.replace('/v1', '')}/health`;
            console.log(`[API] 🔍 检查服务器健康状态: ${healthUrl}`);
            
            const response = await fetch(healthUrl, {
                method: 'GET',
                timeout: 5000
            });
            
            if (response.ok) {
                console.log('[API] ✅ 服务器健康状态正常');
                return true;
            } else {
                console.warn('[API] ⚠️ 服务器响应异常:', response.status);
                return false;
            }
        } catch (error) {
            console.error('[API] ❌ 服务器健康检查失败:', error.message);
            return false;
        }
    }

    /**
     * 通用API请求方法
     */
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            method: options.method || 'GET',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        };

        if (options.body) {
            config.body = JSON.stringify(options.body);
        }

        try {
            console.log(`[API] 📡 ${config.method} ${url}`);
            
            const response = await fetch(url, config);
            
            // 尝试解析JSON响应
            let data;
            try {
                data = await response.json();
            } catch (parseError) {
                console.warn('[API] ⚠️ 响应不是有效的JSON:', parseError);
                data = { error: 'Invalid JSON response' };
            }

            if (!response.ok) {
                const errorMsg = data.error || data.message || `HTTP ${response.status}: ${response.statusText}`;
                console.error(`[API] ❌ 请求失败:`, errorMsg);
                throw new Error(errorMsg);
            }

            console.log(`[API] ✅ 请求成功`);
            return data;
        } catch (error) {
            // 详细的错误日志
            console.error('[API] ❌ API请求错误:', {
                url: url,
                method: config.method,
                error: error.message,
                stack: error.stack
            });
            
            // 抛出更友好的错误消息
            const friendlyError = new Error(
                error.message.includes('fetch') || error.message.includes('NetworkError')
                    ? `无法连接到服务器 (${this.baseURL})\n请确认：\n1. 后端服务器是否运行\n2. 网络连接是否正常`
                    : error.message
            );
            friendlyError.originalError = error;
            throw friendlyError;
        }
    }

    /**
     * 创建群组单链接
     */
    async createSingleLink(linkData) {
        // user_id 应该在 core.js 中已经处理过，这里直接使用
        return await this.request('/single-link', {
            method: 'POST',
            body: linkData
        });
    }

    /**
     * 获取单链接详情
     */
    async getSingleLink(linkId) {
        return await this.request(`/single-link/${linkId}`);
    }

    /**
     * 获取用户的所有单链接
     */
    async getUserSingleLinks(userId, options = {}) {
        // 验证 userId 参数
        if (!userId) {
            throw new Error('userId is required');
        }
        
        // userId 应该在 core.js 中已经处理过，这里直接使用
        const params = new URLSearchParams();
        if (options.limit) params.append('limit', options.limit);
        if (options.offset) params.append('offset', options.offset);
        if (options.is_active !== undefined) params.append('is_active', options.is_active);

        const query = params.toString();
        const endpoint = `/single-link/user/${userId}${query ? '?' + query : ''}`;

        return await this.request(endpoint);
    }

    /**
     * 更新单链接
     * 现在使用数据库id而不是link_id
     */
    async updateSingleLink(id, updates) {
        return await this.request(`/single-link/id/${id}`, {
            method: 'PUT',
            body: updates
        });
    }

    /**
     * 删除单链接
     */
    async deleteSingleLink(linkId) {
        return await this.request(`/single-link/${linkId}`, {
            method: 'DELETE'
        });
    }

    /**
     * 添加群组到单链接
     */
    async addGroupToSingleLink(linkId, groupData) {
        return await this.request(`/single-link/${linkId}/group`, {
            method: 'POST',
            body: groupData
        });
    }

    /**
     * 更新单链接中的群组
     */
    async updateGroupInSingleLink(linkId, groupId, updates) {
        return await this.request(`/single-link/${linkId}/group/${groupId}`, {
            method: 'PUT',
            body: updates
        });
    }

    /**
     * 从单链接中移除群组
     */
    async removeGroupFromSingleLink(linkId, groupId) {
        return await this.request(`/single-link/${linkId}/group/${groupId}`, {
            method: 'DELETE'
        });
    }

    /**
     * 获取单链接统计信息
     */
    async getSingleLinkStatistics(linkId) {
        return await this.request(`/single-link/${linkId}/statistics`);
    }

    /**
     * 访问单链接（测试用）
     */
    async visitSingleLink(linkId) {
        return await this.request(`/join/${linkId}`);
    }
}

// 暴露到全局
window.GroupSingleLinkAPI = GroupSingleLinkAPI;

