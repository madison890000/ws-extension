/**
 * WA-JS Adapter - WPPConnect/wa-js 适配器
 * 
 * 功能:
 * - 封装 WPP API调用
 * - 提供统一的错误处理
 * - 实现各种消息类型发送
 * - 简化复杂的API参数
 * 
 * 版本: 1.0.0
 * 创建: 2025-01-01
 */

(function(window) {
    'use strict';
    
    // ========================================
    // 配置
    // ========================================
    
    const CONFIG = {
        DEBUG_MODE: true,
        DEFAULT_WAIT_FOR_ACK: true,
        DEFAULT_CREATE_CHAT: true,
        MESSAGE_TIMEOUT: 30000  // 30秒超时
    };
    
    // ========================================
    // 日志工具
    // ========================================
    
    const logger = {
        log: (...args) => {
            if (CONFIG.DEBUG_MODE) {
                console.log('[WaJsAdapter]', ...args);
            }
        },
        warn: (...args) => console.warn('[WaJsAdapter]', ...args),
        error: (...args) => console.error('[WaJsAdapter]', ...args),
        success: (...args) => {
            if (CONFIG.DEBUG_MODE) {
                console.log('[WaJsAdapter] ✅', ...args);
            }
        }
    };
    
    // ========================================
    // WaJsAdapter 类
    // ========================================
    
    class WaJsAdapter {
        constructor(wpp) {
            if (!wpp) {
                throw new Error('WPP对象未提供');
            }
            
            this.wpp = wpp;
            this.stats = {
                textMessages: 0,
                imageMessages: 0,
                videoMessages: 0,
                documentMessages: 0,
                audioMessages: 0,
                locationMessages: 0,
                contactMessages: 0,
                failedMessages: 0
            };
        }
        
        // ========================================
        // 文本消息
        // ========================================
        
        /**
         * 发送文本消息
         * @param {string} chatId - 聊天ID
         * @param {string} text - 消息文本
         * @param {Object} options - 选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendTextMessage(chatId, text, options = {}) {
            try {
                logger.log('📤 发送文本消息 (WA-JS)');
                logger.log('  收件人:', chatId);
                logger.log('  内容:', text.substring(0, 50) + (text.length > 50 ? '...' : ''));
                
                const result = await this.wpp.chat.sendTextMessage(chatId, text, {
                    createChat: options.createChat !== false,
                    waitForAck: options.waitForAck !== false,
                    detectMentioned: options.detectMentioned !== false,
                    ...options
                });
                
                this.stats.textMessages++;
                logger.success('文本消息发送成功 (WA-JS)');
                
                return this._normalizeResult(result);
                
            } catch (error) {
                this.stats.failedMessages++;
                logger.error('文本消息发送失败 (WA-JS):', error);
                throw this._normalizeError(error);
            }
        }
        
        // ========================================
        // 图片消息
        // ========================================
        
        /**
         * 发送图片消息
         * @param {string} chatId - 聊天ID
         * @param {Blob|File|string} imageData - 图片数据
         * @param {Object} options - 选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendImageMessage(chatId, imageData, options = {}) {
            try {
                logger.log('📤 发送图片消息 (WA-JS)');
                logger.log('  收件人:', chatId);
                logger.log('  说明:', options.caption || '(无)');
                logger.log('  仅看一次:', options.isViewOnce ? '是' : '否');
                logger.log('  高清:', options.isHD ? '是' : '否');
                
                const result = await this.wpp.chat.sendFileMessage(chatId, imageData, {
                    type: 'image',
                    caption: options.caption || '',
                    isViewOnce: options.isViewOnce || false,
                    isHD: options.isHD || false,
                    createChat: options.createChat !== false,
                    waitForAck: options.waitForAck !== false,
                    ...options
                });
                
                this.stats.imageMessages++;
                logger.success('图片消息发送成功 (WA-JS)');
                
                return this._normalizeResult(result);
                
            } catch (error) {
                this.stats.failedMessages++;
                logger.error('图片消息发送失败 (WA-JS):', error);
                throw this._normalizeError(error);
            }
        }
        
        // ========================================
        // 视频消息
        // ========================================
        
        /**
         * 发送视频消息
         * @param {string} chatId - 聊天ID
         * @param {Blob|File|string} videoData - 视频数据
         * @param {Object} options - 选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendVideoMessage(chatId, videoData, options = {}) {
            try {
                logger.log('📤 发送视频消息 (WA-JS)');
                logger.log('  收件人:', chatId);
                logger.log('  说明:', options.caption || '(无)');
                logger.log('  GIF模式:', options.isGif ? '是' : '否');
                
                const result = await this.wpp.chat.sendFileMessage(chatId, videoData, {
                    type: 'video',
                    caption: options.caption || '',
                    isGif: options.isGif || false,
                    isViewOnce: options.isViewOnce || false,
                    isHD: options.isHD || false,
                    createChat: options.createChat !== false,
                    waitForAck: options.waitForAck !== false,
                    ...options
                });
                
                this.stats.videoMessages++;
                logger.success('视频消息发送成功 (WA-JS)');
                
                return this._normalizeResult(result);
                
            } catch (error) {
                this.stats.failedMessages++;
                logger.error('视频消息发送失败 (WA-JS):', error);
                throw this._normalizeError(error);
            }
        }
        
        // ========================================
        // 文档消息
        // ========================================
        
        /**
         * 发送文档消息
         * @param {string} chatId - 聊天ID
         * @param {Blob|File|string} documentData - 文档数据
         * @param {Object} options - 选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendDocumentMessage(chatId, documentData, options = {}) {
            try {
                logger.log('📤 发送文档消息 (WA-JS)');
                logger.log('  收件人:', chatId);
                logger.log('  文件名:', options.filename || '(未指定)');
                
                const result = await this.wpp.chat.sendFileMessage(chatId, documentData, {
                    type: 'document',
                    filename: options.filename || 'document',
                    caption: options.caption || '',
                    createChat: options.createChat !== false,
                    waitForAck: options.waitForAck !== false,
                    ...options
                });
                
                this.stats.documentMessages++;
                logger.success('文档消息发送成功 (WA-JS)');
                
                return this._normalizeResult(result);
                
            } catch (error) {
                this.stats.failedMessages++;
                logger.error('文档消息发送失败 (WA-JS):', error);
                throw this._normalizeError(error);
            }
        }
        
        // ========================================
        // 音频消息
        // ========================================
        
        /**
         * 发送音频消息
         * @param {string} chatId - 聊天ID
         * @param {Blob|File|string} audioData - 音频数据
         * @param {Object} options - 选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendAudioMessage(chatId, audioData, options = {}) {
            try {
                logger.log('📤 发送音频消息 (WA-JS)');
                logger.log('  收件人:', chatId);
                logger.log('  PTT模式:', options.isPtt !== false ? '是' : '否');
                
                const result = await this.wpp.chat.sendFileMessage(chatId, audioData, {
                    type: 'audio',
                    isPtt: options.isPtt !== false,
                    waveform: options.waveform !== false,
                    createChat: options.createChat !== false,
                    waitForAck: options.waitForAck !== false,
                    ...options
                });
                
                this.stats.audioMessages++;
                logger.success('音频消息发送成功 (WA-JS)');
                
                return this._normalizeResult(result);
                
            } catch (error) {
                this.stats.failedMessages++;
                logger.error('音频消息发送失败 (WA-JS):', error);
                throw this._normalizeError(error);
            }
        }
        
        // ========================================
        // 位置消息
        // ========================================
        
        /**
         * 发送位置消息
         * @param {string} chatId - 聊天ID
         * @param {number} latitude - 纬度
         * @param {number} longitude - 经度
         * @param {string} name - 位置名称
         * @returns {Promise<Object>} 发送结果
         */
        async sendLocationMessage(chatId, latitude, longitude, name) {
            try {
                logger.log('📤 发送位置消息 (WA-JS)');
                logger.log('  收件人:', chatId);
                logger.log('  坐标:', `${latitude}, ${longitude}`);
                logger.log('  名称:', name || '(未指定)');
                
                const result = await this.wpp.chat.sendLocationMessage(
                    chatId,
                    latitude,
                    longitude,
                    name || '选定位置'
                );
                
                this.stats.locationMessages++;
                logger.success('位置消息发送成功 (WA-JS)');
                
                return this._normalizeResult(result);
                
            } catch (error) {
                this.stats.failedMessages++;
                logger.error('位置消息发送失败 (WA-JS):', error);
                throw this._normalizeError(error);
            }
        }
        
        // ========================================
        // 联系人卡片
        // ========================================
        
        /**
         * 发送联系人卡片
         * @param {string} chatId - 聊天ID
         * @param {string} contactId - 联系人ID
         * @param {string} name - 联系人名称
         * @returns {Promise<Object>} 发送结果
         */
        async sendContactMessage(chatId, contactId, name) {
            try {
                logger.log('📤 发送联系人卡片 (WA-JS)');
                logger.log('  收件人:', chatId);
                logger.log('  联系人:', contactId);
                
                const result = await this.wpp.chat.sendVCardContactMessage(
                    chatId,
                    contactId,
                    name
                );
                
                this.stats.contactMessages++;
                logger.success('联系人卡片发送成功 (WA-JS)');
                
                return this._normalizeResult(result);
                
            } catch (error) {
                this.stats.failedMessages++;
                logger.error('联系人卡片发送失败 (WA-JS):', error);
                throw this._normalizeError(error);
            }
        }
        
        // ========================================
        // 辅助方法
        // ========================================
        
        /**
         * 规范化发送结果
         * @private
         * @param {Object} result - 原始结果
         * @returns {Object} 规范化的结果
         */
        _normalizeResult(result) {
            return {
                success: true,
                messageId: result.id || result.messageId,
                ack: result.ack,
                timestamp: result.t || Date.now(),
                from: result.from,
                to: result.to,
                rawResult: result
            };
        }
        
        /**
         * 规范化错误信息
         * @private
         * @param {Error} error - 原始错误
         * @returns {Error} 规范化的错误
         */
        _normalizeError(error) {
            const normalizedError = new Error(
                `[WA-JS] ${error.message || '发送失败'}`
            );
            normalizedError.originalError = error;
            normalizedError.code = error.code || 'UNKNOWN_ERROR';
            return normalizedError;
        }
        
        /**
         * 获取统计信息
         * @returns {Object} 统计数据
         */
        getStats() {
            const total = this.stats.textMessages + 
                         this.stats.imageMessages + 
                         this.stats.videoMessages + 
                         this.stats.documentMessages + 
                         this.stats.audioMessages + 
                         this.stats.locationMessages + 
                         this.stats.contactMessages;
            
            return {
                ...this.stats,
                totalMessages: total,
                successRate: total > 0 ? ((total - this.stats.failedMessages) / total * 100).toFixed(2) + '%' : 'N/A'
            };
        }
        
        /**
         * 重置统计信息
         */
        resetStats() {
            this.stats = {
                textMessages: 0,
                imageMessages: 0,
                videoMessages: 0,
                documentMessages: 0,
                audioMessages: 0,
                locationMessages: 0,
                contactMessages: 0,
                failedMessages: 0
            };
            logger.log('统计信息已重置');
        }
        
        /**
         * 检查WPP是否可用
         * @returns {boolean}
         */
        isWPPAvailable() {
            return this.wpp && this.wpp.isReady;
        }
        
        /**
         * 获取WPP版本信息
         * @returns {string}
         */
        getWPPVersion() {
            return this.wpp && this.wpp.version ? this.wpp.version : 'unknown';
        }
    }
    
    // ========================================
    // 导出
    // ========================================
    
    window.WaJsAdapter = WaJsAdapter;
    
    logger.log('✅ WaJsAdapter 已加载');
    
})(window);

