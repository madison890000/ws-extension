/**
 * 回复发送器
 * 基于 WA-JS 发送自动回复消息
 * 
 * @module ReplySender
 * @version 1.0.0
 */

(function(window) {
    'use strict';

    /**
     * 回复发送器类
     */
    class ReplySender {
        constructor() {
            this.maxRetries = 3;
            this.retryDelay = 1000; // 1秒
        }

        /**
         * 发送文本消息
         * @param {Object} options - 发送选项
         * @returns {Promise<Object>} 发送结果
         */
        async send(options) {
            const {
                chatId,
                text,
                quoteMessageId = null,
                mentions = [],
                simulateTyping = true
            } = options;

            if (!window.WPP || !window.WPP.chat) {
                throw new Error('WPP.chat not available');
            }

            try {
                // 格式化chatId
                const formattedChatId = this.formatChatId(chatId);

                // 模拟输入状态
                if (simulateTyping) {
                    await this.simulateTyping(formattedChatId, text.length);
                }

                // 发送消息（带重试）
                const result = await this.sendWithRetry(async () => {
                    return await WPP.chat.sendTextMessage(
                        formattedChatId,
                        text,
                        {
                            quotedMsg: quoteMessageId,
                            mentionedJidList: mentions,
                            linkPreview: true
                        }
                    );
                });

                console.log('✅ [ReplySender] 消息发送成功');
                return result;

            } catch (error) {
                console.error('❌ [ReplySender] 发送消息失败:', error);
                throw error;
            }
        }

        /**
         * 发送图片消息
         * @param {Object} options - 发送选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendImage(options) {
            const {
                chatId,
                imageUrl,
                caption = '',
                quoteMessageId = null
            } = options;

            if (!window.WPP || !window.WPP.chat) {
                throw new Error('WPP.chat not available');
            }

            try {
                const formattedChatId = this.formatChatId(chatId);

                const result = await this.sendWithRetry(async () => {
                    return await WPP.chat.sendFileMessage(
                        formattedChatId,
                        imageUrl,
                        {
                            type: 'image',
                            caption: caption,
                            quotedMsg: quoteMessageId,
                            createChat: true
                        }
                    );
                });

                console.log('✅ [ReplySender] 图片发送成功');
                return result;

            } catch (error) {
                console.error('❌ [ReplySender] 发送图片失败:', error);
                throw error;
            }
        }

        /**
         * 发送视频消息
         * @param {Object} options - 发送选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendVideo(options) {
            const {
                chatId,
                videoUrl,
                caption = '',
                quoteMessageId = null
            } = options;

            if (!window.WPP || !window.WPP.chat) {
                throw new Error('WPP.chat not available');
            }

            try {
                const formattedChatId = this.formatChatId(chatId);

                const result = await this.sendWithRetry(async () => {
                    return await WPP.chat.sendFileMessage(
                        formattedChatId,
                        videoUrl,
                        {
                            type: 'video',
                            caption: caption,
                            quotedMsg: quoteMessageId,
                            createChat: true
                        }
                    );
                });

                console.log('✅ [ReplySender] 视频发送成功');
                return result;

            } catch (error) {
                console.error('❌ [ReplySender] 发送视频失败:', error);
                throw error;
            }
        }

        /**
         * 发送音频消息
         * @param {Object} options - 发送选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendAudio(options) {
            const {
                chatId,
                audioUrl,
                quoteMessageId = null
            } = options;

            if (!window.WPP || !window.WPP.chat) {
                throw new Error('WPP.chat not available');
            }

            try {
                const formattedChatId = this.formatChatId(chatId);

                const result = await this.sendWithRetry(async () => {
                    return await WPP.chat.sendFileMessage(
                        formattedChatId,
                        audioUrl,
                        {
                            type: 'audio',
                            quotedMsg: quoteMessageId,
                            createChat: true
                        }
                    );
                });

                console.log('✅ [ReplySender] 音频发送成功');
                return result;

            } catch (error) {
                console.error('❌ [ReplySender] 发送音频失败:', error);
                throw error;
            }
        }

        /**
         * 发送文档消息
         * @param {Object} options - 发送选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendDocument(options) {
            const {
                chatId,
                documentUrl,
                filename,
                caption = '',
                quoteMessageId = null
            } = options;

            if (!window.WPP || !window.WPP.chat) {
                throw new Error('WPP.chat not available');
            }

            try {
                const formattedChatId = this.formatChatId(chatId);

                const result = await this.sendWithRetry(async () => {
                    return await WPP.chat.sendFileMessage(
                        formattedChatId,
                        documentUrl,
                        {
                            type: 'document',
                            filename: filename,
                            caption: caption,
                            quotedMsg: quoteMessageId,
                            createChat: true
                        }
                    );
                });

                console.log('✅ [ReplySender] 文档发送成功');
                return result;
            } catch (error) {
                console.error('❌ [ReplySender] 发送文档失败:', error);
                throw error;
            }
        }

        /**
         * 模拟输入状态
         * @param {string} chatId - 聊天ID
         * @param {number} textLength - 文本长度
         * @returns {Promise<void>}
         */
        async simulateTyping(chatId, textLength = 0) {
            if (!window.WPP || !window.WPP.chat) {
                return;
            }

            try {
                // 根据文本长度计算模拟输入时间（50-200字符/秒）
                const typingSpeed = 100; // 字符/秒
                const minDelay = 500; // 最小延迟500ms
                const maxDelay = 5000; // 最大延迟5秒
                
                let duration = (textLength / typingSpeed) * 1000;
                duration = Math.max(minDelay, Math.min(maxDelay, duration));

                // 添加随机性（±20%）
                const randomFactor = 0.8 + Math.random() * 0.4;
                duration = Math.floor(duration * randomFactor);

                // 发送"正在输入"状态
                await WPP.chat.markIsComposing(chatId);

                // 等待指定时间
                await new Promise(resolve => setTimeout(resolve, duration));

                // 停止"正在输入"状态
                await WPP.chat.markIsPaused(chatId);

                console.log(`✅ [ReplySender] 模拟输入 ${duration}ms`);

            } catch (error) {
                console.error('⚠️ [ReplySender] 模拟输入失败:', error);
                // 不抛出错误，因为这不是关键功能
            }
        }

        /**
         * 格式化 chatId
         * @param {string} chatId - 原始chatId
         * @returns {string} 格式化后的chatId
         */
        formatChatId(chatId) {
            if (!chatId) {
                throw new Error('chatId is required');
            }

            // 如果已经包含@，直接返回
            if (chatId.includes('@')) {
                return chatId;
            }

            // 默认添加 @c.us（私聊）
            return `${chatId}@c.us`;
        }

        /**
         * 带重试的发送
         * @param {Function} sendFunction - 发送函数
         * @returns {Promise<Object>} 发送结果
         */
        async sendWithRetry(sendFunction) {
            let lastError = null;

            for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
                try {
                    return await sendFunction();
                } catch (error) {
                    lastError = error;
                    
                    if (attempt < this.maxRetries) {
                        console.warn(`⚠️ [ReplySender] 发送失败，${this.retryDelay}ms后重试 (${attempt}/${this.maxRetries})`);
                        await new Promise(resolve => setTimeout(resolve, this.retryDelay * attempt));
                    }
                }
            }

            throw lastError;
        }

        /**
         * 检查 WA-JS 是否可用
         * @returns {boolean} 是否可用
         */
        isAvailable() {
            return !!(window.WPP && window.WPP.chat);
        }

        /**
         * 获取支持的消息类型
         * @returns {Array<string>} 支持的类型列表
         */
        getSupportedTypes() {
            return ['text', 'image', 'video', 'audio', 'document'];
        }

        /**
         * 验证发送选项
         * @param {Object} options - 发送选项
         * @param {string} type - 消息类型
         * @returns {boolean} 是否有效
         */
        validateOptions(options, type) {
            if (!options.chatId) {
                throw new Error('chatId is required');
            }

            switch (type) {
                case 'text':
                    if (!options.text) {
                        throw new Error('text is required for text message');
                    }
                    break;

                case 'image':
                    if (!options.imageUrl) {
                        throw new Error('imageUrl is required for image message');
                    }
                    break;

                case 'video':
                    if (!options.videoUrl) {
                        throw new Error('videoUrl is required for video message');
                    }
                    break;

                case 'audio':
                    if (!options.audioUrl) {
                        throw new Error('audioUrl is required for audio message');
                    }
                    break;

                case 'document':
                    if (!options.documentUrl) {
                        throw new Error('documentUrl is required for document message');
                    }
                    if (!options.filename) {
                        throw new Error('filename is required for document message');
                    }
                    break;

                default:
                    throw new Error(`Unsupported message type: ${type}`);
            }

            return true;
        }

        /**
         * 获取发送器状态
         * @returns {Object} 状态信息
         */
        getStatus() {
            return {
                available: this.isAvailable(),
                supportedTypes: this.getSupportedTypes(),
                maxRetries: this.maxRetries,
                retryDelay: this.retryDelay
            };
        }
    }

    // 暴露到全局
    window.ReplySender = ReplySender;

    console.log('✅ [ReplySender] 回复发送器已加载');

})(window);

