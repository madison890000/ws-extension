/**
 * A.I. Assistant Module - API Client
 * API调用封装模块
 */

const AIAssistantAPI = {
    // 使用统一的 API 配置
    get baseURL() {
        return window.API_CONFIG?.baseURL || 'https://wup.plus';
    },
    timeout: 30000, // 30秒超时
    
    /**
     * 通用API调用方法
     * @param {string} endpoint - API端点
     * @param {Object} options - 请求选项
     * @returns {Promise<Object>} API响应
     */
    async call(endpoint, options = {}) {
        const {
            method = 'GET',
            data = null,
            headers = {},
            timeout = this.timeout
        } = options;
        
        try {
            console.log(`API Call: ${method} ${endpoint}`);
            
            const requestOptions = {
                method: method.toUpperCase(),
                headers: {
                    'Accept': 'application/json, text/plain, */*',
                    'Content-Type': 'application/json',
                    ...headers
                },
                signal: AbortSignal.timeout(timeout)
            };
            
            if (data && method.toUpperCase() !== 'GET') {
                requestOptions.body = JSON.stringify(data);
            }
            
            const response = await fetch(`${this.baseURL}${endpoint}`, requestOptions);
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new AIAssistantAPIError(
                    `API call failed: ${response.status} ${response.statusText}`,
                    response.status,
                    errorText
                );
            }
            
            const contentType = response.headers.get('content-type');
            let result;
            
            if (contentType && contentType.includes('application/json')) {
                result = await response.json();
            } else {
                result = await response.text();
            }
            
            console.log(`API Response: ${method} ${endpoint}`, result);
            return result;
            
        } catch (error) {
            console.error(`API Error: ${method} ${endpoint}`, error);
            
            if (error.name === 'AbortError') {
                throw new AIAssistantAPIError(
                    '请求超时',
                    'TIMEOUT',
                    { endpoint, method, timeout }
                );
            }
            
            if (error instanceof AIAssistantAPIError) {
                throw error;
            }
            
            throw new AIAssistantAPIError(
                '网络请求失败',
                'NETWORK_ERROR',
                { endpoint, method, originalError: error.message }
            );
        }
    },
    
    /**
     * GET请求
     * @param {string} endpoint - API端点
     * @param {Object} options - 请求选项
     * @returns {Promise<Object>} API响应
     */
    async get(endpoint, options = {}) {
        return await this.call(endpoint, { ...options, method: 'GET' });
    },
    
    /**
     * POST请求
     * @param {string} endpoint - API端点
     * @param {Object} data - 请求数据
     * @param {Object} options - 请求选项
     * @returns {Promise<Object>} API响应
     */
    async post(endpoint, data = null, options = {}) {
        return await this.call(endpoint, { ...options, method: 'POST', data });
    },
    
    /**
     * PUT请求
     * @param {string} endpoint - API端点
     * @param {Object} data - 请求数据
     * @param {Object} options - 请求选项
     * @returns {Promise<Object>} API响应
     */
    async put(endpoint, data = null, options = {}) {
        return await this.call(endpoint, { ...options, method: 'PUT', data });
    },
    
    /**
     * DELETE请求
     * @param {string} endpoint - API端点
     * @param {Object} options - 请求选项
     * @returns {Promise<Object>} API响应
     */
    async delete(endpoint, options = {}) {
        return await this.call(endpoint, { ...options, method: 'DELETE' });
    },
    
    /**
     * AI问答测试
     * @param {string} id - 测试ID
     * @param {string} text - 测试文本
     * @param {string} lid - 许可证ID
     * @returns {Promise<string>} AI回复
     */
    async testQuestion(id, text, lid) {
        return await this.post(`/s_pergunta/${id}?lid=${lid}`, { text });
    },
    
    /**
     * 语音转录
     * @param {string} audioBase64 - Base64编码的音频
     * @returns {Promise<string>} 转录文本
     */
    async transcribeAudio(audioBase64) {
        return await this.post('/transcaudio.png', { b64: audioBase64 });
    },
    
    /**
     * 语音合成
     * @param {string} text - 要合成的文本
     * @param {string} voice - 语音类型
     * @param {number} time - 时间参数
     * @returns {Promise<string>} 合成的语音数据
     */
    async synthesizeVoice(text, voice = 'default', time = 0) {
        return await this.post('/voice/', {
            texto: text,
            voz: voice,
            time: time
        });
    },
    
    /**
     * 创建语音克隆
     * @param {string} number - 手机号码
     * @param {string} name - 语音名称
     * @param {Array} audios - 音频文件数组
     * @param {string} lid - 许可证ID
     * @returns {Promise<Object>} 创建结果
     */
    async createVoiceClone(number, name, audios, lid) {
        return await this.post(`/s_criavoz/${number}`, {
            lid: lid,
            name: name,
            audios: audios
        });
    },
    
    /**
     * 删除语音克隆
     * @param {string} number - 手机号码
     * @param {string} lid - 许可证ID
     * @returns {Promise<Object>} 删除结果
     */
    async deleteVoiceClone(number, lid) {
        return await this.post(`/s_deletavoz/${number}`, { lid: lid });
    },
    
    /**
     * 连接设备
     * @param {string} number - 手机号码
     * @param {string} lid - 许可证ID
     * @returns {Promise<Object>} 连接结果
     */
    async connectDevice(number, lid) {
        return await this.get(`/s_conecta/${number}?lid=${lid}`);
    },
    
    /**
     * 断开设备
     * @param {string} number - 手机号码
     * @returns {Promise<Object>} 断开结果
     */
    async disconnectDevice(number) {
        return await this.post(`/s_desconecta/${number}`);
    },
    
    /**
     * 获取QR码
     * @param {string} number - 手机号码
     * @returns {Promise<Object>} QR码数据
     */
    async getQRCode(number) {
        return await this.get(`/loginb/${number}`);
    },
    
    /**
     * 验证许可证
     * @param {string} license - 许可证密钥
     * @returns {Promise<Object>} 验证结果
     */
    async validateLicense(license) {
        return await this.get(`/license/${license}`);
    },
    
    /**
     * 获取AI统计
     * @param {string} userId - 用户ID
     * @returns {Promise<Object>} 统计数据
     */
    async getAIStats(userId) {
        return await this.get(`/ai/stats/${userId}`);
    },
    
    /**
     * 获取AI报告
     * @param {string} userId - 用户ID
     * @param {string} period - 报告周期
     * @returns {Promise<Object>} 报告数据
     */
    async getAIReport(userId, period = 'month') {
        return await this.get(`/ai/reports/${userId}?period=${period}`);
    },
    
    /**
     * 记录用户反馈
     * @param {string} messageId - 消息ID
     * @param {string} feedback - 反馈内容
     * @param {string} userId - 用户ID
     * @returns {Promise<Object>} 记录结果
     */
    async recordFeedback(messageId, feedback, userId) {
        return await this.post('/ai/feedback/', {
            messageId: messageId,
            feedback: feedback,
            userId: userId,
            timestamp: new Date().toISOString()
        });
    },
    
    /**
     * 获取可用语音列表
     * @returns {Promise<Array>} 语音列表
     */
    async getAvailableVoices() {
        return await this.get('/voices/');
    },
    
    /**
     * 获取设备列表
     * @param {string} lid - 许可证ID
     * @returns {Promise<Array>} 设备列表
     */
    async getDevices(lid) {
        return await this.get(`/devices/?lid=${lid}`);
    },
    
    /**
     * 设置重试机制
     * @param {Function} fn - 要重试的函数
     * @param {number} maxRetries - 最大重试次数
     * @param {number} delay - 重试延迟（毫秒）
     * @returns {Promise<Object>} 函数执行结果
     */
    async withRetry(fn, maxRetries = 3, delay = 1000) {
        let lastError;
        
        for (let i = 0; i <= maxRetries; i++) {
            try {
                return await fn();
            } catch (error) {
                lastError = error;
                
                if (i === maxRetries) {
                    throw error;
                }
                
                // 只对网络错误进行重试
                if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT') {
                    console.log(`Retry ${i + 1}/${maxRetries} after ${delay}ms`);
                    await this.sleep(delay);
                    delay *= 2; // 指数退避
                } else {
                    throw error;
                }
            }
        }
        
        throw lastError;
    },
    
    /**
     * 延迟函数
     * @param {number} ms - 延迟毫秒数
     * @returns {Promise<void>}
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },
    
    /**
     * 设置请求拦截器
     * @param {Function} interceptor - 拦截器函数
     */
    setRequestInterceptor(interceptor) {
        this.requestInterceptor = interceptor;
    },
    
    /**
     * 设置响应拦截器
     * @param {Function} interceptor - 拦截器函数
     */
    setResponseInterceptor(interceptor) {
        this.responseInterceptor = interceptor;
    },
    
    /**
     * 获取请求统计
     * @returns {Object} 统计信息
     */
    getStats() {
        return {
            totalRequests: this.stats?.totalRequests || 0,
            successfulRequests: this.stats?.successfulRequests || 0,
            failedRequests: this.stats?.failedRequests || 0,
            averageResponseTime: this.stats?.averageResponseTime || 0
        };
    },
    
    /**
     * 重置统计
     */
    resetStats() {
        this.stats = {
            totalRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            averageResponseTime: 0,
            responseTimes: []
        };
    },
    
    /**
     * 更新统计
     * @param {boolean} success - 是否成功
     * @param {number} responseTime - 响应时间
     */
    updateStats(success, responseTime) {
        if (!this.stats) {
            this.resetStats();
        }
        
        this.stats.totalRequests++;
        
        if (success) {
            this.stats.successfulRequests++;
        } else {
            this.stats.failedRequests++;
        }
        
        this.stats.responseTimes.push(responseTime);
        
        // 保持最近100次请求的响应时间
        if (this.stats.responseTimes.length > 100) {
            this.stats.responseTimes.shift();
        }
        
        // 计算平均响应时间
        this.stats.averageResponseTime = this.stats.responseTimes.reduce((a, b) => a + b, 0) / this.stats.responseTimes.length;
    }
};

/**
 * AI Assistant API 错误类
 */
class AIAssistantAPIError extends Error {
    constructor(message, code, details = null) {
        super(message);
        this.name = 'AIAssistantAPIError';
        this.code = code;
        this.details = details;
        this.timestamp = new Date().toISOString();
    }
}

// 初始化统计
AIAssistantAPI.resetStats();

// 导出到全局作用域（浏览器环境）
if (typeof window !== 'undefined') {
    window.AIAssistantAPI = AIAssistantAPI;
    window.AIAssistantAPIError = AIAssistantAPIError;
}

// 同时支持 Node.js 环境（用于测试）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AIAssistantAPI, AIAssistantAPIError };
}
