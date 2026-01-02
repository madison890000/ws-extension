/**
 * A.I. Assistant Module - SiliconFlow API Client
 * 硅基流动 API 调用封装模块
 */

const SiliconFlowAPI = {
    // API 配置
    baseURL: 'https://api.siliconflow.cn/v1',
    apiKey: '', // 将在初始化时从 localStorage 读取
    timeout: 30000, // 30秒超时
    
    /**
     * 初始化 API Key
     */
    init() {
        // 从 localStorage 读取 API Key
        this.apiKey = localStorage.getItem('siliconflow_api_key') || '';
        
        if (!this.apiKey) {
            console.warn('SiliconFlow API Key not found. Please set it in localStorage with key "siliconflow_api_key"');
        } else {
            console.log('✅ SiliconFlow API initialized');
        }
    },
    
    /**
     * 设置 API Key
     * @param {string} apiKey - API 密钥
     */
    setApiKey(apiKey) {
        this.apiKey = apiKey;
        localStorage.setItem('siliconflow_api_key', apiKey);
        console.log('✅ SiliconFlow API Key saved');
    },
    
    /**
     * 获取 API Key
     * @returns {string} API 密钥
     */
    getApiKey() {
        return this.apiKey || localStorage.getItem('siliconflow_api_key') || '';
    },
    
    /**
     * 创建对话请求
     * @param {Array} messages - 消息数组 [{role: 'user', content: '...'}]
     * @param {Object} options - 可选参数
     * @returns {Promise<string>} AI 回复内容
     */
    async chat(messages, options = {}) {
        const {
            model = 'Qwen/Qwen2.5-7B-Instruct', // 默认使用 Qwen2.5-7B
            temperature = 0.7,
            max_tokens = 2000,
            stream = false,
            top_p = 0.9,
            frequency_penalty = 0.5,
            n = 1
        } = options;
        
        try {
            const apiKey = this.getApiKey();
            if (!apiKey) {
                throw new Error('API Key not set. Please call setApiKey() first or set it in localStorage.');
            }
            
            console.log('🤖 SiliconFlow Chat Request:', { model, messagesCount: messages.length });
            
            const requestBody = {
                model: model,
                messages: messages,
                temperature: temperature,
                max_tokens: max_tokens,
                top_p: top_p,
                frequency_penalty: frequency_penalty,
                n: n,
                stream: stream
            };
            
            const response = await fetch(`${this.baseURL}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(requestBody),
                signal: AbortSignal.timeout(this.timeout)
            });
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`SiliconFlow API Error: ${response.status} ${response.statusText} - ${errorText}`);
            }
            
            const data = await response.json();
            
            // 提取回复内容
            if (data.choices && data.choices.length > 0) {
                const reply = data.choices[0].message.content;
                console.log('✅ SiliconFlow Response received:', reply.substring(0, 100) + '...');
                return reply;
            } else {
                throw new Error('No response from SiliconFlow API');
            }
            
        } catch (error) {
            console.error('❌ SiliconFlow API Error:', error);
            
            if (error.name === 'AbortError') {
                throw new Error('请求超时，请稍后重试');
            }
            
            throw error;
        }
    },
    
    /**
     * 简单问答（单轮对话）
     * @param {string} question - 用户问题
     * @param {Object} options - 可选参数
     * @returns {Promise<string>} AI 回复
     */
    async ask(question, options = {}) {
        const messages = [
            {
                role: 'user',
                content: question
            }
        ];
        
        return await this.chat(messages, options);
    },
    
    /**
     * 带系统提示词的问答
     * @param {string} systemPrompt - 系统提示词
     * @param {string} userMessage - 用户消息
     * @param {Object} options - 可选参数
     * @returns {Promise<string>} AI 回复
     */
    async askWithSystem(systemPrompt, userMessage, options = {}) {
        const messages = [
            {
                role: 'system',
                content: systemPrompt
            },
            {
                role: 'user',
                content: userMessage
            }
        ];
        
        return await this.chat(messages, options);
    },
    
    /**
     * 多轮对话
     * @param {Array} conversationHistory - 对话历史
     * @param {string} newMessage - 新消息
     * @param {Object} options - 可选参数
     * @returns {Promise<string>} AI 回复
     */
    async continueConversation(conversationHistory, newMessage, options = {}) {
        const messages = [
            ...conversationHistory,
            {
                role: 'user',
                content: newMessage
            }
        ];
        
        return await this.chat(messages, options);
    },
    
    /**
     * 获取可用模型列表
     * 常用模型：
     * - Qwen/Qwen2.5-7B-Instruct (推荐，性价比高)
     * - Qwen/Qwen2.5-14B-Instruct
     * - Qwen/Qwen2.5-32B-Instruct
     * - Qwen/QwQ-32B (推理模型)
     * - deepseek-ai/DeepSeek-V3
     * - meta-llama/Llama-3.3-70B-Instruct
     */
    getAvailableModels() {
        return [
            { id: 'Qwen/Qwen2.5-7B-Instruct', name: 'Qwen2.5-7B (推荐)', description: '性价比高，适合日常对话' },
            { id: 'Qwen/Qwen2.5-14B-Instruct', name: 'Qwen2.5-14B', description: '更强的理解能力' },
            { id: 'Qwen/Qwen2.5-32B-Instruct', name: 'Qwen2.5-32B', description: '高级对话模型' },
            { id: 'Qwen/QwQ-32B', name: 'QwQ-32B', description: '推理专用模型' },
            { id: 'deepseek-ai/DeepSeek-V3', name: 'DeepSeek-V3', description: '深度思考模型' },
            { id: 'meta-llama/Llama-3.3-70B-Instruct', name: 'Llama-3.3-70B', description: 'Meta 大模型' },
            { id: 'THUDM/glm-4-9b-chat', name: 'GLM-4-9B', description: '智谱 AI 模型' },
            { id: 'Pro/Qwen/Qwen2.5-72B-Instruct', name: 'Qwen2.5-72B Pro', description: '专业版大模型' }
        ];
    },
    
    /**
     * 测试 API 连接
     * @returns {Promise<boolean>} 是否连接成功
     */
    async testConnection() {
        try {
            const response = await this.ask('你好', { max_tokens: 50 });
            console.log('✅ SiliconFlow API 连接测试成功:', response);
            return true;
        } catch (error) {
            console.error('❌ SiliconFlow API 连接测试失败:', error);
            return false;
        }
    },
    
    /**
     * 获取 API 统计信息
     * @returns {Object} 统计信息
     */
    getStats() {
        return {
            apiKey: this.apiKey ? '已设置 (***' + this.apiKey.slice(-6) + ')' : '未设置',
            baseURL: this.baseURL,
            timeout: this.timeout
        };
    }
};

// 自动初始化
if (typeof window !== 'undefined') {
    // 页面加载时初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            SiliconFlowAPI.init();
        });
    } else {
        SiliconFlowAPI.init();
    }
    
    // 导出到全局作用域
    window.SiliconFlowAPI = SiliconFlowAPI;
}

// 同时支持 Node.js 环境（用于测试）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SiliconFlowAPI;
}

