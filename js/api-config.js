/**
 * WhatsUp+ Extension - API Configuration
 * 统一的 API 端点配置文件
 * 
 * 使用说明：
 * 1. 开发环境：使用本地 API 服务 (http://localhost:3000)
 * 2. 生产环境：使用远程 API 服务 (https://your-api-domain.com)
 * 
 * 切换方式：修改 IS_DEVELOPMENT 变量
 */

(function() {
    'use strict';

    // ============================================
    // 环境配置
    // ============================================
    
    /**
     * 是否为开发环境
     * true: 使用本地 API (localhost:3000)
     * false: 使用生产 API
     */
    const IS_DEVELOPMENT = false;
    
    /**
     * 开发环境 API 配置
     */
    const DEVELOPMENT_CONFIG = {
        baseURL: 'https://test-whatsapp.traneasy.com.cn',
        apiVersion: 'v1',
        timeout: 30000 // 30秒超时
    };
    
    /**
     * 生产环境 API 配置
     */
    const PRODUCTION_CONFIG = {
        baseURL: 'https://test-whatsapp.traneasy.com.cn',
        apiVersion: 'v1',
        timeout: 30000
    };
    
    // 根据环境选择配置
    const CONFIG = IS_DEVELOPMENT ? DEVELOPMENT_CONFIG : PRODUCTION_CONFIG;
    
    // ============================================
    // API 端点定义
    // ============================================
    
    /**
     * 获取完整的 API URL
     * @param {string} path - API 路径
     * @returns {string} 完整的 API URL
     */
    function getApiUrl(path) {
        // 如果路径已经包含完整URL，直接返回
        if (path.startsWith('http://') || path.startsWith('https://')) {
            return path;
        }
        
        // 移除开头的斜杠
        const cleanPath = path.startsWith('/') ? path.slice(1) : path;
        
        // 对于 v1 API，添加版本前缀
        if (cleanPath.startsWith('v1/')) {
            return `${CONFIG.baseURL}/${cleanPath}`;
        }
        
        // 对于传统API端点（兼容旧格式）
        return `${CONFIG.baseURL}/${cleanPath}`;
    }
    
    /**
     * API 端点配置
     */
    const API_ENDPOINTS = {
        // ===== 认证模块 =====
        auth: {
            register: () => getApiUrl('v1/auth/register'),
            login: () => getApiUrl('v1/auth/login'),
            refresh: () => getApiUrl('v1/auth/refresh'),
            profile: () => getApiUrl('v1/auth/profile')
        },
        
        // ===== 许可证管理 =====
        license: {
            verify: (key) => getApiUrl(`v1/license/${key}`),
            activate: () => getApiUrl('v1/license/activate'),
            checkActivation: () => getApiUrl('v1/license/check-activation'),
            increment: (key) => getApiUrl(`v1/license/${key}/increment`),
            decrement: (key) => getApiUrl(`v1/license/${key}/decrement`)
        },
        
        // ===== 代理网络 =====
        proxy: {
            list: () => getApiUrl('v1/proxys/'),
            countries: () => getApiUrl('v1/proxys/countries'),
            get: (id) => getApiUrl(`v1/proxys/${id}`)
        },
        
        // ===== 语音处理模块 =====
        voice: {
            // 语音转文本 (STT)
            transcribe: () => getApiUrl('v1/voice/transcribe'),
            transcribeBase64: () => getApiUrl('v1/voice/transcribe-base64'),
            // 兼容旧版本端点
            transcribeAudio: () => getApiUrl('transcaudio.png'),
            
            // 文本转语音 (TTS)
            synthesize: () => getApiUrl('v1/voice/synthesize'),
            // 兼容旧版本端点
            synthesizeVoice: () => getApiUrl('voice/'),
            
            // 语音克隆
            clone: () => getApiUrl('v1/voices/clone'),
            list: (userId, cellphone) => getApiUrl(`v1/voices?user_id=${userId || ''}&cellphone=${cellphone || ''}`),
            get: (voiceId) => getApiUrl(`v1/voices/${voiceId}`),
            delete: (voiceId) => getApiUrl(`v1/voices/${voiceId}`)
        },
        
        // ===== 设备管理 =====
        device: {
            qrcode: () => getApiUrl('v1/devices/qrcode'),
            connect: () => getApiUrl('v1/devices/connect'),
            disconnect: () => getApiUrl('v1/devices/disconnect'),
            list: (userId) => getApiUrl(`v1/devices?user_id=${userId}`),
            get: (deviceId) => getApiUrl(`v1/devices/${deviceId}`),
            delete: (deviceId) => getApiUrl(`v1/devices/${deviceId}`),
            updateStatus: (deviceId) => getApiUrl(`v1/devices/${deviceId}/status`)
        },
        
        // ===== 消息管理 =====
        messages: {
            send: () => getApiUrl('v1/messages/send'),
            bulkSend: () => getApiUrl('v1/messages/bulk-send'),
            get: (messageId) => getApiUrl(`v1/messages/${messageId}`),
            history: () => getApiUrl('v1/messages/history')
        },
        
        // ===== 联系人管理 =====
        contacts: {
            list: () => getApiUrl('v1/contacts'),
            create: () => getApiUrl('v1/contacts'),
            import: () => getApiUrl('v1/contacts/import'),
            export: () => getApiUrl('v1/contacts/export'),
            syncGoogle: () => getApiUrl('v1/contacts/sync-google')
        },
        
        // ===== 群组管理 =====
        groups: {
            public: () => getApiUrl('v1/public-groups'),
            total: () => getApiUrl('v1/grupos-total'),
            details: (groupId) => getApiUrl(`v1/bf/${groupId}`),
            // 兼容旧版本端点
            publicGroups: (query, direction) => getApiUrl(`v1/public-groups?c=${query || ''}&d=${direction || 'desc'}`),
            groupsTotal: (query) => getApiUrl(`v1/grupos-total/?c=${query || ''}`),
            // 群组链接管理
            createAggregator: (id) => getApiUrl(`v1/gl/${id}`),
            sendLinks: (id) => getApiUrl(`v1/gl/${id}`),
            deleteLink: (id) => getApiUrl(`v1/groupslink/${id}`)
        },
        
        // ===== Webhook 管理 =====
        webhooks: {
            // 标准 Webhook
            get: (id) => getApiUrl(`v1/webhook/${id}`),
            create: (id) => getApiUrl(`v1/webhook/${id}`),
            update: (id) => getApiUrl(`v1/webhook/${id}`),
            delete: (id) => getApiUrl(`v1/webhook/${id}`),
            list: (cellphone) => getApiUrl(`v1/webhook/user/list?cellphone=${cellphone}`),
            
            // Smart Webhook
            createSmart: (id) => getApiUrl(`v1/smart-webhook/smart/${id}`),
            getSmart: (id) => getApiUrl(`v1/smart-webhook/smart/${id}`),
            updateSmartParams: (id) => getApiUrl(`v1/smart-webhook/smart/${id}/params`),
            deleteSmart: (id) => getApiUrl(`v1/smart-webhook/smart/${id}`),
            
            // Smart WH v2
            createSmartWH: (id) => getApiUrl(`v1/smart-wh/smart-wh/${id}`),
            getSmartWH: (id) => getApiUrl(`v1/smart-wh/smart-wh/${id}`),
            saveSmartWHMessage: (id) => getApiUrl(`v1/smart-wh/smart-wh/${id}/message`),
            deleteSmartWH: (id) => getApiUrl(`v1/smart-wh/smart-wh/${id}`)
        },
        
        // ===== 文件管理 =====
        files: {
            upload: () => getApiUrl('v1/upload-files-wup/'),
            get: (hash) => getApiUrl(`v1/files/${hash}`),
            download: (hash) => getApiUrl(`v1/files/${hash}/download`),
            delete: (hash) => getApiUrl(`v1/files/${hash}`),
            userList: (userId, limit) => getApiUrl(`v1/files/user/list?user_id=${userId}&limit=${limit || 50}`)
        },
        
        // ===== 设备管理 =====
        devices: {
            qrcode: () => getApiUrl('v1/devices/qrcode'),
            // 兼容旧版本端点
            loginQR: (number) => getApiUrl(`loginb/${number}`),
            connect: () => getApiUrl('v1/devices/connect'),
            // 兼容旧版本端点
            connectDevice: (number) => getApiUrl(`s_conecta/${number}`),
            disconnect: () => getApiUrl('v1/devices/disconnect'),
            // 兼容旧版本端点  
            disconnectDevice: (number) => getApiUrl(`s_desconecta/${number}`),
            list: () => getApiUrl('v1/devices')
        },
        
        // ===== Flow 流程管理 =====
        flows: {
            list: (cellphone) => getApiUrl(`v1/flows?cellphone=${cellphone}`),
            create: () => getApiUrl('v1/flows'),
            // 兼容旧版本端点
            getFlow: (id) => getApiUrl(`s_flow/${id}`),
            get: (flowId) => getApiUrl(`v1/flows/${flowId}`),
            update: (flowId) => getApiUrl(`v1/flows/${flowId}`),
            delete: (flowId) => getApiUrl(`v1/flows/${flowId}`),
            execute: (flowId) => getApiUrl(`v1/flows/${flowId}/execute`),
            toggle: (flowId) => getApiUrl(`v1/flows/${flowId}/toggle`)
        },
        
        // ===== 统计分析 =====
        stats: {
            quota: (userId) => getApiUrl(`v1/user/quota?user_id=${userId}`),
            usage: (userId, startDate, endDate) => getApiUrl(`v1/stats/usage?user_id=${userId}&start_date=${startDate || ''}&end_date=${endDate || ''}`),
            messages: (userId, period) => getApiUrl(`v1/stats/messages?user_id=${userId || ''}&period=${period || '30days'}`),
            apiCalls: (userId, limit) => getApiUrl(`v1/stats/api-calls?user_id=${userId || ''}&limit=${limit || 100}`),
            record: () => getApiUrl('v1/stats/record')
        },
        
        // ===== 自动回复 =====
        autoReply: {
            rules: (userId, cellphone) => getApiUrl(`v1/auto-reply/rules?user_id=${userId || ''}&cellphone=${cellphone || ''}`),
            getRule: (ruleId) => getApiUrl(`v1/auto-reply/rules/${ruleId}`),
            createRule: () => getApiUrl('v1/auto-reply/rules'),
            updateRule: (ruleId) => getApiUrl(`v1/auto-reply/rules/${ruleId}`),
            deleteRule: (ruleId) => getApiUrl(`v1/auto-reply/rules/${ruleId}`),
            toggleRule: (ruleId) => getApiUrl(`v1/auto-reply/rules/${ruleId}/toggle`),
            matchRule: () => getApiUrl('v1/auto-reply/match')
        },
        
        // ===== 个性化数据 =====
        personal: {
            get: (id) => getApiUrl(`v1/s_personal/${id}`),
            save: (id) => getApiUrl(`v1/s_personal/${id}`),
            delete: (id) => getApiUrl(`v1/s_personal/${id}`)
        },
        
        // ===== 消息功能 =====
        message: {
            testQuestion: (id, lid) => getApiUrl(`v1/s_pergunta/${id}?lid=${lid}`),
            sendButton: (number) => getApiUrl(`v1/enviabotao/${number}`),
            getStatus: (messageId) => getApiUrl(`v1/messages/${messageId}`),
            getPending: (limit) => getApiUrl(`v1/messages/pending/list?limit=${limit || 100}`),
            updateStatus: (messageId) => getApiUrl(`v1/messages/${messageId}/status`)
        },
        
        // ===== 工具功能 =====
        utility: {
            preview: (link) => getApiUrl(`v1/preview/${encodeURIComponent(link)}`),
            gli: (id) => getApiUrl(`v1/gli/${id}`),
            wri: (id) => getApiUrl(`v1/wri/${id}`),
            checkVersion: () => getApiUrl('v1/wa-verr-14')
        },
        
        // ===== 保存的消息 =====
        savedMessages: {
            list: (userId) => getApiUrl(`saved-messages?user_id=${userId}`),
            get: (id, userId) => getApiUrl(`saved-messages/${id}?user_id=${userId}`),
            create: () => getApiUrl('saved-messages'),
            update: (id) => getApiUrl(`saved-messages/${id}`),
            delete: (id, userId) => getApiUrl(`saved-messages/${id}?user_id=${userId}`)
        },
        
        // ===== 定时状态管理 =====
        scheduledStatus: {
            // 创建定时任务
            create: () => getApiUrl('scheduled-status'),
            // 获取所有任务
            list: (phone, status, limit, offset) => {
                let url = `scheduled-status?phone=${phone}&limit=${limit || 100}&offset=${offset || 0}`;
                if (status) url += `&status=${status}`;
                return getApiUrl(url);
            },
            // 获取待执行任务
            pending: (phone, limit) => getApiUrl(`scheduled-status/pending?phone=${phone}&limit=${limit || 100}`),
            // 获取到期任务
            due: (currentTime, limit) => getApiUrl(`scheduled-status/due?current_time=${currentTime || Date.now()}&limit=${limit || 50}`),
            // 获取统计信息
            stats: (phone) => getApiUrl(`scheduled-status/stats?phone=${phone}`),
            // 获取单个任务
            get: (taskId) => getApiUrl(`scheduled-status/${taskId}`),
            // 更新任务状态
            updateStatus: (taskId) => getApiUrl(`scheduled-status/${taskId}/status`),
            // 标记为已完成
            complete: (taskId) => getApiUrl(`scheduled-status/${taskId}/complete`),
            // 标记为失败
            fail: (taskId) => getApiUrl(`scheduled-status/${taskId}/fail`),
            // 取消任务
            cancel: (taskId) => getApiUrl(`scheduled-status/${taskId}/cancel`),
            // 删除任务
            delete: (taskId) => getApiUrl(`scheduled-status/${taskId}`),
            // 清理旧任务
            cleanup: () => getApiUrl('scheduled-status/cleanup')
        }
    };
    
    // ============================================
    // API 客户端工具函数
    // ============================================
    
    /**
     * 通用 API 调用方法
     * @param {string} url - API URL
     * @param {Object} options - fetch 选项
     * @returns {Promise<Object>} API 响应
     */
    async function apiCall(url, options = {}) {
        const {
            method = 'GET',
            data = null,
            headers = {},
            timeout = CONFIG.timeout
        } = options;
        
        try {
            const requestOptions = {
                method: method.toUpperCase(),
                headers: {
                    'Accept': 'application/json, text/plain, */*',
                    'Content-Type': 'application/json',
                    ...headers
                },
                signal: AbortSignal.timeout(timeout)
            };
            
            // 添加认证 token（如果存在）
            const token = await getAuthToken();
            if (token) {
                requestOptions.headers['Authorization'] = `Bearer ${token}`;
            }
            
            if (data && method.toUpperCase() !== 'GET') {
                requestOptions.body = JSON.stringify(data);
            }
            
            console.log(`🌐 API Call: ${method} ${url}`);
            const response = await fetch(url, requestOptions);
            
            if (!response.ok) {
                throw new Error(`API call failed: ${response.status} ${response.statusText}`);
            }
            
            const contentType = response.headers.get('content-type');
            let result;
            
            if (contentType && contentType.includes('application/json')) {
                result = await response.json();
            } else {
                result = await response.text();
            }
            
            console.log(`✅ API Response: ${method} ${url}`, result);
            return result;
            
        } catch (error) {
            console.error(`❌ API Error: ${method} ${url}`, error);
            throw error;
        }
    }
    
    /**
     * 获取认证 Token
     * @returns {Promise<string|null>} 认证 Token
     */
    async function getAuthToken() {
        try {
            // 从 Chrome Storage 获取 token
            const result = await chrome.storage.local.get(['authToken', 'apiKey']);
            return result.authToken || result.apiKey || null;
        } catch (error) {
            console.warn('Failed to get auth token:', error);
            return null;
        }
    }
    
    /**
     * 设置认证 Token
     * @param {string} token - 认证 Token
     */
    async function setAuthToken(token) {
        try {
            await chrome.storage.local.set({ authToken: token });
            console.log('✅ Auth token saved');
        } catch (error) {
            console.error('Failed to save auth token:', error);
        }
    }
    
    // ============================================
    // 导出配置
    // ============================================
    
    // 确定全局对象 (兼容 Window 和 ServiceWorkerGlobalScope)
    const globalScope = typeof globalThis !== 'undefined' ? globalThis : 
                        (typeof window !== 'undefined' ? window : self);
    
    /**
     * API 配置对象
     */
    globalScope.API_CONFIG = {
        // 配置信息
        config: CONFIG,
        isDevelopment: IS_DEVELOPMENT,
        baseURL: CONFIG.baseURL,
        apiVersion: CONFIG.apiVersion,
        timeout: CONFIG.timeout,
        
        // API 端点
        endpoints: API_ENDPOINTS,
        
        // 工具方法
        getApiUrl: getApiUrl,
        apiCall: apiCall,
        getAuthToken: getAuthToken,
        setAuthToken: setAuthToken,
        
        // 便捷方法
        get: (url, options) => apiCall(url, { ...options, method: 'GET' }),
        post: (url, data, options) => apiCall(url, { ...options, method: 'POST', data }),
        put: (url, data, options) => apiCall(url, { ...options, method: 'PUT', data }),
        delete: (url, options) => apiCall(url, { ...options, method: 'DELETE' }),
        
        // 环境切换（用于调试）
        switchToDevelopment: () => {
            console.warn('⚠️ 切换到开发环境需要重新加载扩展');
            console.info('请修改 api-config.js 中的 IS_DEVELOPMENT 为 true');
        },
        switchToProduction: () => {
            console.warn('⚠️ 切换到生产环境需要重新加载扩展');
            console.info('请修改 api-config.js 中的 IS_DEVELOPMENT 为 false');
        }
    };
    
    // 调试信息
    globalScope.debugAPI = function() {
        console.log('=== API Configuration Debug ===');
        console.log('Environment:', IS_DEVELOPMENT ? 'DEVELOPMENT' : 'PRODUCTION');
        console.log('Base URL:', CONFIG.baseURL);
        console.log('API Version:', CONFIG.apiVersion);
        console.log('Timeout:', CONFIG.timeout);
        console.log('Endpoints:', API_ENDPOINTS);
        console.log('===============================');
    };
    
    console.log('💡 Use debugAPI() in console for configuration details');
    
})();

