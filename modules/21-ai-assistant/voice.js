/**
 * A.I. Assistant Module - Voice Processing
 * 语音处理模块
 */

const AIAssistantVoice = {
    /**
     * 转录音频消息
     * @param {string} audioBase64 - Base64编码的音频数据
     * @returns {Promise<string>} 转录的文本
     */
    async transcribeAudio(audioBase64) {
        try {
            console.log('Starting audio transcription...');
            
            // 使用统一的 API 配置
            const apiUrl = window.API_CONFIG?.endpoints.voice.transcribeBase64() || 'https://wup.plus/transcaudio.png';
            
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json, text/plain, */*'
                },
                body: JSON.stringify({ 
                    b64: audioBase64 
                })
            });
            
            if (!response.ok) {
                throw new Error(`Transcription failed: ${response.status} ${response.statusText}`);
            }
            
            const transcription = await response.text();
            console.log('Audio transcription completed:', transcription);
            
            return transcription;
        } catch (error) {
            console.error('Audio transcription failed:', error);
            throw new AIAssistantError(
                '语音转录失败',
                'TRANSCRIPTION_ERROR',
                { originalError: error.message }
            );
        }
    },
    
    /**
     * 合成语音回复
     * @param {string} text - 要合成的文本
     * @param {string} voice - 语音类型
     * @param {number} time - 时间参数
     * @returns {Promise<string>} 合成的语音数据
     */
    async synthesizeVoice(text, voice = 'default', time = 0) {
        try {
            console.log('Starting voice synthesis...', { text, voice, time });
            
            // 使用统一的 API 配置
            const apiUrl = window.API_CONFIG?.endpoints.voice.synthesizeVoice() || 'https://wup.plus/voice/';
            
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json, text/plain, */*'
                },
                body: JSON.stringify({
                    texto: text,
                    voz: voice,
                    time: time
                })
            });
            
            if (!response.ok) {
                throw new Error(`Voice synthesis failed: ${response.status} ${response.statusText}`);
            }
            
            const voiceData = await response.text();
            console.log('Voice synthesis completed');
            
            return voiceData;
        } catch (error) {
            console.error('Voice synthesis failed:', error);
            throw new AIAssistantError(
                '语音合成失败',
                'SYNTHESIS_ERROR',
                { originalError: error.message }
            );
        }
    },
    
    /**
     * 创建语音克隆
     * @param {string} number - 手机号码
     * @param {string} name - 语音名称
     * @param {Array} audios - 音频文件数组
     * @returns {Promise<Object>} 创建结果
     */
    async createVoiceClone(number, name, audios) {
        try {
            console.log('Creating voice clone...', { number, name, audiosCount: audios.length });
            
            const licenseId = this.getLicenseId();
            if (!licenseId) {
                throw new Error('License ID not found');
            }
            
            const response = await fetch(`https://wup.plus/s_criavoz/${number}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json, text/plain, */*'
                },
                body: JSON.stringify({
                    lid: licenseId,
                    name: name,
                    audios: audios
                })
            });
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Voice clone creation failed: ${response.status} - ${errorText}`);
            }
            
            const result = await response.json();
            console.log('Voice clone created successfully:', result);
            
            return result;
        } catch (error) {
            console.error('Voice clone creation failed:', error);
            throw new AIAssistantError(
                '语音克隆创建失败',
                'VOICE_CLONE_CREATION_ERROR',
                { originalError: error.message }
            );
        }
    },
    
    /**
     * 删除语音克隆
     * @param {string} number - 手机号码
     * @returns {Promise<Object>} 删除结果
     */
    async deleteVoiceClone(number) {
        try {
            console.log('Deleting voice clone...', { number });
            
            const licenseId = this.getLicenseId();
            if (!licenseId) {
                throw new Error('License ID not found');
            }
            
            const response = await fetch(`https://wup.plus/s_deletavoz/${number}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json, text/plain, */*'
                },
                body: JSON.stringify({
                    lid: licenseId
                })
            });
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Voice clone deletion failed: ${response.status} - ${errorText}`);
            }
            
            const result = await response.json();
            console.log('Voice clone deleted successfully:', result);
            
            return result;
        } catch (error) {
            console.error('Voice clone deletion failed:', error);
            throw new AIAssistantError(
                '语音克隆删除失败',
                'VOICE_CLONE_DELETION_ERROR',
                { originalError: error.message }
            );
        }
    },
    
    /**
     * 获取可用语音列表
     * @returns {Promise<Array>} 语音列表
     */
    async getAvailableVoices() {
        try {
            console.log('Fetching available voices...');
            
            const response = await fetch('https://wup.plus/voices/', {
                method: 'GET',
                headers: {
                    'Accept': 'application/json, text/plain, */*'
                }
            });
            
            if (!response.ok) {
                throw new Error(`Failed to get voices: ${response.status} ${response.statusText}`);
            }
            
            const voices = await response.json();
            console.log('Available voices fetched:', voices.length);
            
            return voices;
        } catch (error) {
            console.error('Failed to get available voices:', error);
            // 返回默认语音列表
            return [
                { id: 'default', name: 'Default Voice', language: 'en' },
                { id: 'female', name: 'Female Voice', language: 'en' },
                { id: 'male', name: 'Male Voice', language: 'en' }
            ];
        }
    },
    
    /**
     * 获取语音克隆状态
     * @param {string} number - 手机号码
     * @returns {Promise<Object>} 语音状态
     */
    async getVoiceCloneStatus(number) {
        try {
            console.log('Checking voice clone status...', { number });
            
            const response = await fetch(`https://wup.plus/s_statusvoz/${number}`, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json, text/plain, */*'
                }
            });
            
            if (!response.ok) {
                throw new Error(`Failed to get voice status: ${response.status} ${response.statusText}`);
            }
            
            const status = await response.json();
            console.log('Voice clone status:', status);
            
            return status;
        } catch (error) {
            console.error('Failed to get voice clone status:', error);
            return {
                exists: false,
                status: 'unknown',
                error: error.message
            };
        }
    },
    
    /**
     * 处理语音消息
     * @param {Object} audioMessage - 音频消息对象
     * @param {string} chatId - 聊天ID
     * @returns {Promise<Object>} 处理结果
     */
    async processVoiceMessage(audioMessage, chatId) {
        try {
            console.log('Processing voice message...', { chatId });
            
            // 转录音频
            const transcription = await this.transcribeAudio(audioMessage.data);
            
            if (!transcription || transcription.trim() === '') {
                throw new Error('Transcription is empty');
            }
            
            // 使用AI处理转录的文本
            const aiResponse = await AIAssistantCore.processMessage(transcription, chatId);
            
            if (!aiResponse) {
                return {
                    success: false,
                    message: 'AI did not generate a response'
                };
            }
            
            // 合成语音回复
            const voiceResponse = await this.synthesizeVoice(aiResponse);
            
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
     * 获取许可证ID
     * @returns {string} 许可证ID
     */
    getLicenseId() {
        return localStorage.getItem('wup_license_key') || 
               localStorage.getItem('wup_license_id') || 
               null;
    },
    
    /**
     * 验证音频格式
     * @param {string} audioData - 音频数据
     * @returns {boolean} 是否有效
     */
    validateAudioFormat(audioData) {
        if (!audioData || typeof audioData !== 'string') {
            return false;
        }
        
        // 检查是否是有效的base64格式
        const base64Regex = /^data:audio\/([a-zA-Z0-9]+);base64,/;
        return base64Regex.test(audioData);
    },
    
    /**
     * 转换音频格式
     * @param {File} audioFile - 音频文件
     * @returns {Promise<string>} Base64编码的音频数据
     */
    async convertAudioToBase64(audioFile) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = function(e) {
                resolve(e.target.result);
            };
            
            reader.onerror = function(error) {
                reject(new Error('Failed to read audio file: ' + error.message));
            };
            
            reader.readAsDataURL(audioFile);
        });
    },
    
    /**
     * 获取音频文件信息
     * @param {File} audioFile - 音频文件
     * @returns {Object} 文件信息
     */
    getAudioFileInfo(audioFile) {
        return {
            name: audioFile.name,
            size: audioFile.size,
            type: audioFile.type,
            lastModified: audioFile.lastModified
        };
    }
};

/**
 * AI Assistant 错误类
 */
class AIAssistantError extends Error {
    constructor(message, code, details = null) {
        super(message);
        this.name = 'AIAssistantError';
        this.code = code;
        this.details = details;
        this.timestamp = new Date().toISOString();
    }
}

// 导出到全局作用域（浏览器环境）
if (typeof window !== 'undefined') {
    window.AIAssistantVoice = AIAssistantVoice;
    window.AIAssistantError = AIAssistantError;
}

// 同时支持 Node.js 环境（用于测试）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AIAssistantVoice, AIAssistantError };
}
