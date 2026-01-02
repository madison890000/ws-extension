/**
 * 定时状态 API 客户端
 * 与后端 whatsapp-api-service 通信
 */

class ScheduledStatusAPIClient {
    constructor() {
        // 从环境变量或配置获取API地址
        this.baseURL = this.getAPIBaseURL();
        this.phone = null;
        this.deviceId = null;
    }

    /**
     * 获取API基础URL
     */
    getAPIBaseURL() {
        // 优先使用全局配置（来自 api-config.js）
        if (typeof API_CONFIG !== 'undefined' && API_CONFIG.baseURL) {
            console.log('[ScheduledStatusAPI] 使用全局API配置:', API_CONFIG.baseURL);
            return API_CONFIG.baseURL;
        }
        
        // 尝试从localStorage获取
        const savedURL = localStorage.getItem('api_base_url');
        if (savedURL) {
            console.log('[ScheduledStatusAPI] 使用localStorage配置:', savedURL);
            return savedURL;
        }
        
        // 默认值（应该不会走到这里）
        console.warn('[ScheduledStatusAPI] 使用默认API地址（请检查配置）');
        return 'http://localhost:3000';
    }

    /**
     * 设置API基础URL
     */
    setAPIBaseURL(url) {
        this.baseURL = url;
        localStorage.setItem('api_base_url', url);
    }

    /**
     * 设置用户信息
     */
    setUserInfo(phone, deviceId) {
        this.phone = phone;
        this.deviceId = deviceId;
    }

    /**
     * 获取当前用户手机号
     */
    getPhone() {
        if (this.phone) return this.phone;
        
        // 从全局变量获取
        if (typeof mEandMe !== 'undefined' && mEandMe !== null && mEandMe.user && mEandMe.user !== '0000000000') {
            this.phone = mEandMe.user;
            return this.phone;
        }
        
        return null;
    }

    /**
     * 获取设备ID
     */
    getDeviceId() {
        if (this.deviceId) return this.deviceId;
        
        // 从localStorage获取或生成
        let deviceId = localStorage.getItem('device_id');
        if (!deviceId) {
            deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            localStorage.setItem('device_id', deviceId);
        }
        
        this.deviceId = deviceId;
        return deviceId;
    }

    /**
     * 发送HTTP请求
     */
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const headers = { ...options.headers };

        // 只有当 body 不是 FormData 时，才设置 application/json
        // FormData 会自动设置 Content-Type 为 multipart/form-data 并包含 boundary
        if (options.body && !(options.body instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
        }

        const config = {
            headers,
            ...options
        };

        try {
            console.log(`[API] ${options.method || 'GET'} ${url}`);
            
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || `HTTP ${response.status}: ${response.statusText}`);
            }

            return data;
        } catch (error) {
            console.error('[API] Request failed:', error);
            throw error;
        }
    }

    /**
     * 创建定时任务
     */
    async createScheduledStatus(taskData) {
        const phone = this.getPhone();
        const deviceId = this.getDeviceId();

        if (!phone) {
            throw new Error('Phone number not found');
        }

        // 如果有 mediaFile，使用 FormData 上传
        if (taskData.mediaFile) {
            console.log('[API] 使用 FormData 上传文件');
            const formData = new FormData();
            formData.append('phone', phone);
            formData.append('device_id', deviceId);
            formData.append('scheduled_time', taskData.scheduledTime);
            formData.append('type', 'media');
            formData.append('mediaFile', taskData.mediaFile); // 文件对象
            
            // 可选字段
            if (taskData.text) formData.append('text', taskData.text);
            if (taskData.color) formData.append('color', taskData.color);
            if (taskData.font) formData.append('font', taskData.font);
            if (taskData.maxExecutions) formData.append('max_executions', taskData.maxExecutions);
            if (taskData.repeatEnabled) formData.append('repeat_enabled', taskData.repeatEnabled);
            if (taskData.repeatConfig) formData.append('repeat_config', JSON.stringify(taskData.repeatConfig));
            if (taskData.mentions) formData.append('mentions', JSON.stringify(taskData.mentions));
            // 仍然传递 mediaType 以备不时之需
            if (taskData.mediaType) formData.append('mediaType', taskData.mediaType);

            return await this.request('/scheduled-status', {
                method: 'POST',
                body: formData
            });
        }

        // 原有的 JSON 方式 (降级)
        const requestData = {
            phone,
            device_id: deviceId,
            scheduled_time: taskData.scheduledTime,
            type: taskData.text ? 'text' : 'media',
            text: taskData.text,
            color: taskData.color || '#3051d3',
            font: taskData.font || 0,
            mentions: taskData.mentions || [],
            repeat_enabled: taskData.repeatEnabled || false,
            repeat_config: taskData.repeatConfig || null,
            max_executions: taskData.maxExecutions || null,
            // 如果没有 mediaFile 但有 mediaData (Base64)，仍然支持
            mediaData: taskData.mediaData,
            mediaType: taskData.mediaType
        };

        console.log('[API] 创建定时任务请求数据 (JSON):', {
            phone: requestData.phone,
            device_id: requestData.device_id,
            scheduled_time: requestData.scheduled_time,
            hasMediaData: !!requestData.mediaData,
            mediaDataLength: requestData.mediaData ? requestData.mediaData.length : 0
        });

        return await this.request('/scheduled-status', {
            method: 'POST',
            body: JSON.stringify(requestData)
        });
    }

    /**
     * 获取待执行任务
     */
    async getPendingStatuses() {
        const phone = this.getPhone();
        if (!phone) {
            throw new Error('Phone number not found');
        }

        return await this.request(`/scheduled-status/pending?phone=${phone}`);
    }

    /**
     * 获取到期任务
     */
    async getDueStatuses() {
        const currentTime = Date.now();
        return await this.request(`/scheduled-status/due?current_time=${currentTime}`);
    }

    /**
     * 获取待执行任务（用于缓存同步）
     */
    async getPendingTasks() {
        const phone = this.getPhone();
        if (!phone) {
            throw new Error('Phone number not found');
        }
        return await this.request(`/scheduled-status/pending?phone=${phone}&limit=1000`);
    }

    /**
     * 获取所有任务（分页）
     */
    async getAllStatuses(status = null, limit = 100, offset = 0) {
        const phone = this.getPhone();
        if (!phone) {
            throw new Error('Phone number not found');
        }

        let url = `/scheduled-status?phone=${phone}&limit=${limit}&offset=${offset}`;
        if (status) {
            url += `&status=${status}`;
        }

        return await this.request(url);
    }

    /**
     * 获取单个任务
     */
    async getStatusByTaskId(taskId) {
        return await this.request(`/scheduled-status/${taskId}`);
    }

    /**
     * 更新任务状态
     */
    async updateStatus(taskId, status, errorMessage = null) {
        return await this.request(`/scheduled-status/${taskId}/status`, {
            method: 'PUT',
            body: JSON.stringify({
                status,
                error_message: errorMessage
            })
        });
    }

    /**
     * 标记为已完成
     */
    async markAsCompleted(taskId) {
        return await this.request(`/scheduled-status/${taskId}/complete`, {
            method: 'PUT'
        });
    }

    /**
     * 标记为失败
     */
    async markAsFailed(taskId, errorMessage) {
        return await this.request(`/scheduled-status/${taskId}/fail`, {
            method: 'PUT',
            body: JSON.stringify({
                error_message: errorMessage
            })
        });
    }

    /**
     * 删除任务
     */
    async deleteStatus(taskId) {
        return await this.request(`/scheduled-status/${taskId}`, {
            method: 'DELETE'
        });
    }

    /**
     * 取消任务
     */
    async cancelStatus(taskId) {
        return await this.request(`/scheduled-status/${taskId}/cancel`, {
            method: 'PUT'
        });
    }

    /**
     * 获取统计信息
     */
    async getStats() {
        const phone = this.getPhone();
        if (!phone) {
            throw new Error('Phone number not found');
        }

        return await this.request(`/scheduled-status/stats?phone=${phone}`);
    }

    /**
     * 清理旧任务
     */
    async cleanupOldTasks(daysToKeep = 7) {
        return await this.request('/scheduled-status/cleanup', {
            method: 'POST',
            body: JSON.stringify({
                days_to_keep: daysToKeep
            })
        });
    }
}

// 创建全局实例
if (typeof window !== 'undefined') {
    window.scheduledStatusAPI = new ScheduledStatusAPIClient();
}
