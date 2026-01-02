/**
 * A.I. Assistant Module - Core
 * 核心功能逻辑
 */

const AIAssistantCore = {
    /**
     * 构建AI消息上下文
     */
    async buildContext() {
        const systemPrompt = await AIAssistantStorage.getSystemPrompt();
        const trainingData = await AIAssistantStorage.getTrainingData();
        
        const messages = [];
        
        // 添加系统提示词
        if (systemPrompt) {
            messages.push({
                role: 'system',
                content: systemPrompt
            });
        }
        
        // 添加训练数据
        messages.push(...trainingData);
        
        return messages;
    },

    /**
     * 处理用户消息并生成回复
     */
    async processMessage(userMessage, chatId) {
        try {
            // 检查是否启用
            const enabled = await AIAssistantStorage.isEnabled();
            if (!enabled) {
                console.log('AI Assistant is disabled');
                return null;
            }

            // 检查工作时间
            const withinHours = await AIAssistantStorage.isWithinWorkingHours();
            if (!withinHours) {
                console.log('Outside working hours');
                return null;
            }

            // 构建上下文
            const context = await this.buildContext();
            
            // 添加用户消息
            context.push({
                role: 'user',
                content: userMessage
            });

            // 调用AI API生成回复
            const response = await this.callAIAPI(context);
            
            if (response) {
                // 更新统计
                await AIAssistantStorage.incrementCount('today');
                
                // 判断是私聊还是群聊
                if (chatId.includes('@g.us')) {
                    await AIAssistantStorage.incrementCount('group');
                } else {
                    await AIAssistantStorage.incrementCount('private');
                }
            }

            return response;
        } catch (error) {
            console.error('Failed to process message:', error);
            return null;
        }
    },

    /**
     * 调用AI API
     */
    async callAIAPI(messages) {
        try {
            // 检查是否使用硅基流动 API
            const useSiliconFlow = localStorage.getItem('use_siliconflow_api') === 'true';

            if (useSiliconFlow && typeof SiliconFlowAPI !== 'undefined') {
                // 使用硅基流动 API
                console.log('🤖 Using SiliconFlow API');

                // 获取系统提示词
                const systemPrompt = await AIAssistantStorage.getSystemPrompt();

                // 构建完整的消息数组
                const fullMessages = [];
                if (systemPrompt) {
                    fullMessages.push({
                        role: 'system',
                        content: systemPrompt
                    });
                }
                fullMessages.push(...messages);

                // 获取模型设置
                const model = localStorage.getItem('siliconflow_model') || 'Qwen/Qwen2.5-7B-Instruct';

                // 调用硅基流动 API
                const response = await SiliconFlowAPI.chat(fullMessages, {
                    model: model,
                    temperature: 0.7,
                    max_tokens: 2000
                });

                return response;
            } else {
                // 使用原有的 API（兼容旧版本）
                const userId = this.getUserId();
                let licenseId = this.getLicenseId();

                // 如果没有许可证ID，使用测试许可证
                if (!licenseId) {
                    licenseId = 'DEV-FREE-LICENSE-KEY-001'; // 测试用许可证
                    console.warn('使用测试许可证ID:', licenseId);
                }

                if (!userId) {
                    throw new Error('User ID not found');
                }

                const response = await AIAssistantAPI.testQuestion(userId, messages[messages.length - 1].content, licenseId);

                // 处理响应数据
                if (typeof response === 'string') {
                    return response;
                } else if (response && typeof response === 'object') {
                    // 尝试从对象中提取文本
                    return response.reply || response.text || response.message || response.content || JSON.stringify(response, null, 2);
                } else {
                    return '收到未知格式的响应';
                }
            }
        } catch (error) {
            console.error('AI API call failed:', error);
            return null;
        }
    },
    
    /**
     * 处理语音消息
     */
    async processVoiceMessage(audioData, chatId) {
        try {
            console.log('Processing voice message...', { chatId });
            
            // 转录音频
            const transcription = await AIAssistantVoice.transcribeAudio(audioData);
            
            if (!transcription || transcription.trim() === '') {
                throw new Error('Transcription is empty');
            }
            
            // 使用AI处理转录的文本
            const aiResponse = await this.processMessage(transcription, chatId);
            
            if (!aiResponse) {
                return {
                    success: false,
                    message: 'AI did not generate a response'
                };
            }
            
            // 合成语音回复
            const voiceResponse = await AIAssistantVoice.synthesizeVoice(aiResponse);
            
            return {
                success: true,
                transcription: transcription,
                aiResponse: aiResponse,
                voiceResponse: voiceResponse
            };
            
        } catch (error) {
            console.error('Voice message processing failed:', error);
            return {
                success: false,
                error: error.message
            };
        }
    },
    
    /**
     * 获取用户ID
     */
    getUserId() {
        return localStorage.getItem('wup_user_id') || 
               localStorage.getItem('ai_assistant_user_id') || 
               'anonymous';
    },
    
    /**
     * 获取许可证ID
     */
    getLicenseId() {
        return localStorage.getItem('wup_license_key') || 
               localStorage.getItem('wup_license_id') || 
               null;
    },

    /**
     * 验证训练数据
     */
    validateTrainingData(data) {
        if (!Array.isArray(data)) {
            return false;
        }

        for (const item of data) {
            if (!item.role || !item.content) {
                return false;
            }
            if (!['system', 'user', 'assistant'].includes(item.role)) {
                return false;
            }
        }

        return true;
    },

    /**
     * 导出训练数据
     */
    async exportTrainingData() {
        try {
            const systemPrompt = await AIAssistantStorage.getSystemPrompt();
            const trainingData = await AIAssistantStorage.getTrainingData();

            const exportData = {
                version: '1.0',
                exportDate: new Date().toISOString(),
                systemPrompt,
                trainingData
            };

            const blob = new Blob([JSON.stringify(exportData, null, 2)], {
                type: 'application/json'
            });
            
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ai-training-${Date.now()}.json`;
            a.click();
            
            URL.revokeObjectURL(url);
            return true;
        } catch (error) {
            console.error('Failed to export training data:', error);
            return false;
        }
    },

    /**
     * 导入训练数据
     */
    async importTrainingData(file) {
        try {
            const text = await file.text();
            const data = JSON.parse(text);

            if (!data.systemPrompt || !data.trainingData) {
                throw new Error('Invalid data format');
            }

            if (!this.validateTrainingData(data.trainingData)) {
                throw new Error('Invalid training data');
            }

            await AIAssistantStorage.saveSystemPrompt(data.systemPrompt);
            await AIAssistantStorage.saveTrainingData(data.trainingData);

            return true;
        } catch (error) {
            console.error('Failed to import training data:', error);
            return false;
        }
    },

    /**
     * 获取训练数据统计
     */
    async getTrainingStats() {
        const trainingData = await AIAssistantStorage.getTrainingData();
        
        let questionCount = 0;
        let answerCount = 0;

        trainingData.forEach(item => {
            if (item.role === 'user') questionCount++;
            if (item.role === 'assistant') answerCount++;
        });

        return {
            total: trainingData.length,
            questions: questionCount,
            answers: answerCount,
            pairs: Math.min(questionCount, answerCount)
        };
    },

    /**
     * 检查许可证
     */
    async checkLicense() {
        try {
            // 这里需要实现实际的许可证检查逻辑
            // 示例代码
            const licenseKey = localStorage.getItem('wup_license_key');
            if (!licenseKey) {
                return { valid: false, reason: 'no_license' };
            }

            // 验证许可证
            const response = await fetch(`https://whatsup.plus/api/license/${licenseKey}`);
            const data = await response.json();

            if (data.plan !== 'ai_assistant' && !data.plans?.includes('ai_assistant')) {
                return { valid: false, reason: 'plan_not_activated' };
            }

            return { valid: true, data };
        } catch (error) {
            console.error('License check failed:', error);
            return { valid: false, reason: 'check_failed' };
        }
    }
};

// 导出到全局作用域（浏览器环境）
if (typeof window !== 'undefined') {
    window.AIAssistantCore = AIAssistantCore;
}

// 同时支持 Node.js 环境（用于测试）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIAssistantCore;
}

