/**
 * UnifiedMessageAPI - 统一消息发送接口
 * 
 * 功能: 整合SimpleSendEngine和WPPConnect/wa-js，提供统一的消息发送API
 * 策略: 懒加载wa-js，按需引入增强功能
 * 
 * 版本: 1.0.0
 * 创建: 2025-01-01
 * 作者: WhatsUp+ Team
 * 
 * 使用示例:
 * ```javascript
 * // 初始化
 * const api = window.UnifiedMessageAPI;
 * await api.init();
 * 
 * // 发送文本消息（使用SimpleSendEngine，快速）
 * await api.sendTextMessage('123456@c.us', 'Hello World!');
 * 
 * // 发送图片消息（自动加载wa-js，首次稍慢）
 * await api.sendImageMessage('123456@c.us', imageBlob, {
 *     caption: '看这张图片！'
 * });
 * ```
 */

(function(window) {
    'use strict';
    
    // ========================================
    // 配置常量
    // ========================================
    
    const CONFIG = {
        WA_JS_PATH: 'js/public/wppconnect-wa.js',
        WA_JS_LOAD_TIMEOUT: 10000, // 10秒超时
        WA_JS_READY_CHECK_INTERVAL: 100, // 100ms检查一次
        DEBUG_MODE: true, // 开发模式，生产环境改为false
    };
    
    // ========================================
    // 日志工具
    // ========================================
    
    const logger = {
        log: (...args) => {
            if (CONFIG.DEBUG_MODE) {
                console.log('[UnifiedAPI]', ...args);
            }
        },
        
        warn: (...args) => {
            console.warn('[UnifiedAPI]', ...args);
        },
        
        error: (...args) => {
            console.error('[UnifiedAPI]', ...args);
        },
        
        success: (...args) => {
            if (CONFIG.DEBUG_MODE) {
                console.log('[UnifiedAPI] ✅', ...args);
            }
        }
    };
    
    // ========================================
    // UnifiedMessageAPI 类
    // ========================================
    
    class UnifiedMessageAPI {
        constructor() {
            this.simpleEngine = null;        // SimpleSendEngine实例
            this.waJsEngine = null;          // WPP对象
            this.isWaJsLoaded = false;       // wa-js是否已加载
            this.waJsLoadPromise = null;     // 避免重复加载
            this.isInitialized = false;      // 是否已初始化
            
            // 统计信息
            this.stats = {
                textMessagesSent: 0,
                mediaMessagesSent: 0,
                waJsLoadTime: 0,
                lastLoadTime: null
            };
        }
        
        // ========================================
        // 初始化
        // ========================================
        
        /**
         * 初始化API
         * @returns {Promise<void>}
         */
        async init() {
            if (this.isInitialized) {
                logger.warn('API已经初始化，跳过');
                return;
            }
            
            logger.log('🔄 初始化统一消息API...');
            
            try {
                // 1. 初始化SimpleSendEngine（必须）
                await this.initSimpleEngine();
                
                // 2. 不立即加载wa-js，等待首次使用时再加载
                logger.success('基础引擎就绪');
                logger.log('💡 增强功能将在首次使用时自动加载');
                
                this.isInitialized = true;
                
                // 触发初始化完成事件
                this.dispatchEvent('initialized', {
                    hasSimpleEngine: !!this.simpleEngine,
                    hasWaJs: this.isWaJsLoaded
                });
                
            } catch (error) {
                logger.error('❌ 初始化失败:', error);
                throw error;
            }
        }
        
        /**
         * 初始化SimpleSendEngine
         * @returns {Promise<void>}
         */
        async initSimpleEngine() {
            // 检查是否已有全局SimpleSendEngine实例
            if (window.SimpleSendEngine) {
                this.simpleEngine = new window.SimpleSendEngine();
            } else if (window.globalSendEngine) {
                // 使用全局已初始化的实例
                this.simpleEngine = window.globalSendEngine;
            } else {
                throw new Error('SimpleSendEngine不可用，请确保已加载message-broadcast-page-handler.js');
            }
            
            // 如果还未初始化，执行初始化
            if (!this.simpleEngine.isReady) {
                await this.simpleEngine.init();
            }
            
            logger.success('SimpleSendEngine已就绪');
        }
        
        // ========================================
        // WA-JS懒加载
        // ========================================
        
        /**
         * 确保wa-js已加载（懒加载核心逻辑）
         * @returns {Promise<void>}
         */
        async ensureWaJsLoaded() {
            // 如果已加载，直接返回
            if (this.isWaJsLoaded) {
                return;
            }
            
            // 如果正在加载，等待完成
            if (this.waJsLoadPromise) {
                logger.log('⏳ wa-js正在加载中，等待完成...');
                return await this.waJsLoadPromise;
            }
            
            // 开始加载
            logger.log('🔄 首次使用增强功能，正在加载WA-JS...');
            const startTime = performance.now();
            
            this.waJsLoadPromise = this.loadWaJs();
            
            try {
                await this.waJsLoadPromise;
                this.isWaJsLoaded = true;
                
                const loadTime = performance.now() - startTime;
                this.stats.waJsLoadTime = loadTime;
                this.stats.lastLoadTime = new Date().toISOString();
                
                logger.success(`WA-JS加载完成 (耗时: ${Math.round(loadTime)}ms)`);
                
                // 触发加载完成事件
                this.dispatchEvent('waJsLoaded', {
                    loadTime: loadTime
                });
                
            } catch (error) {
                logger.error('❌ WA-JS加载失败:', error);
                throw error;
            } finally {
                this.waJsLoadPromise = null;
            }
        }
        
        /**
         * 加载wa-js脚本
         * @returns {Promise<void>}
         */
        loadWaJs() {
            return new Promise((resolve, reject) => {
                // 检查是否已经加载了
                if (window.WPP && window.WPP.isReady) {
                    this.waJsEngine = window.WPP;
                    resolve();
                    return;
                }
                
                // 创建script标签
                const script = document.createElement('script');
                script.src = chrome.runtime.getURL(CONFIG.WA_JS_PATH);
                
                script.onload = () => {
                    logger.log('📦 WA-JS脚本已加载，等待初始化...');
                    
                    // 等待WPP对象就绪
                    const checkReady = setInterval(() => {
                        if (window.WPP && window.WPP.isReady) {
                            clearInterval(checkReady);
                            this.waJsEngine = window.WPP;
                            logger.success('WPP对象已就绪');
                            resolve();
                        }
                    }, CONFIG.WA_JS_READY_CHECK_INTERVAL);
                    
                    // 超时处理
                    setTimeout(() => {
                        clearInterval(checkReady);
                        reject(new Error(`WPP初始化超时（${CONFIG.WA_JS_LOAD_TIMEOUT}ms）`));
                    }, CONFIG.WA_JS_LOAD_TIMEOUT);
                };
                
                script.onerror = (error) => {
                    logger.error('脚本加载失败');
                    reject(new Error('WA-JS脚本加载失败'));
                };
                
                // 注入到页面
                document.head.appendChild(script);
            });
        }
        
        // ========================================
        // 消息发送 - 文本
        // ========================================
        
        /**
         * 发送文本消息
         * @param {string} chatId - 聊天ID（例如：'123456@c.us'或'123456@g.us'）
         * @param {string} message - 消息内容
         * @param {Object} options - 选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendTextMessage(chatId, message, options = {}) {
            try {
                logger.log('📤 发送文本消息');
                logger.log('  收件人:', chatId);
                logger.log('  内容:', message.substring(0, 50) + (message.length > 50 ? '...' : ''));
                
                // 策略: 优先使用SimpleSendEngine（已验证稳定）
                const result = await this.simpleEngine.sendTextMessage(chatId, message, {
                    waitForAck: options.waitForAck !== false,
                    ...options
                });
                
                this.stats.textMessagesSent++;
                logger.success('文本消息发送成功');
                
                return result;
                
            } catch (error) {
                logger.error('SimpleSendEngine发送失败，尝试WA-JS降级:', error.message);
                
                // 降级策略: 如果SimpleSendEngine失败，尝试使用wa-js
                if (options.enableFallback !== false) {
                    try {
                        await this.ensureWaJsLoaded();
                        
                        const result = await this.waJsEngine.chat.sendTextMessage(chatId, message, {
                            createChat: options.createChat !== false,
                            waitForAck: options.waitForAck !== false,
                            ...options
                        });
                        
                        logger.success('WA-JS降级发送成功');
                        return result;
                        
                    } catch (fallbackError) {
                        logger.error('WA-JS降级也失败:', fallbackError.message);
                        throw fallbackError;
                    }
                }
                
                throw error;
            }
        }
        
        // ========================================
        // 消息发送 - 图片
        // ========================================
        
        /**
         * 发送图片消息
         * @param {string} chatId - 聊天ID
         * @param {Blob|File|string} imageData - 图片数据（Blob、File对象或base64字符串）
         * @param {Object} options - 选项
         * @param {string} [options.caption] - 图片说明
         * @param {boolean} [options.isViewOnce] - 是否仅查看一次
         * @param {boolean} [options.isHD] - 是否高清（HD）
         * @returns {Promise<Object>} 发送结果
         */
        async sendImageMessage(chatId, imageData, options = {}) {
            // 图片消息必须使用wa-js
            await this.ensureWaJsLoaded();
            
            try {
                logger.log('📤 发送图片消息');
                logger.log('  收件人:', chatId);
                logger.log('  说明:', options.caption || '(无)');
                
                const result = await this.waJsEngine.chat.sendFileMessage(chatId, imageData, {
                    type: 'image',
                    caption: options.caption,
                    isViewOnce: options.isViewOnce || false,
                    isHD: options.isHD || false,
                    createChat: options.createChat !== false,
                    waitForAck: options.waitForAck !== false,
                    ...options
                });
                
                this.stats.mediaMessagesSent++;
                logger.success('图片消息发送成功');
                
                return result;
                
            } catch (error) {
                logger.error('图片消息发送失败:', error);
                throw error;
            }
        }
        
        // ========================================
        // 消息发送 - 视频
        // ========================================
        
        /**
         * 发送视频消息
         * @param {string} chatId - 聊天ID
         * @param {Blob|File|string} videoData - 视频数据
         * @param {Object} options - 选项
         * @param {string} [options.caption] - 视频说明
         * @param {boolean} [options.isGif] - 是否作为GIF发送
         * @param {boolean} [options.isViewOnce] - 是否仅查看一次
         * @returns {Promise<Object>} 发送结果
         */
        async sendVideoMessage(chatId, videoData, options = {}) {
            await this.ensureWaJsLoaded();
            
            try {
                logger.log('📤 发送视频消息');
                logger.log('  收件人:', chatId);
                
                const result = await this.waJsEngine.chat.sendFileMessage(chatId, videoData, {
                    type: 'video',
                    caption: options.caption,
                    isGif: options.isGif || false,
                    isViewOnce: options.isViewOnce || false,
                    createChat: options.createChat !== false,
                    waitForAck: options.waitForAck !== false,
                    ...options
                });
                
                this.stats.mediaMessagesSent++;
                logger.success('视频消息发送成功');
                
                return result;
                
            } catch (error) {
                logger.error('视频消息发送失败:', error);
                throw error;
            }
        }
        
        // ========================================
        // 消息发送 - 文档
        // ========================================
        
        /**
         * 发送文档消息
         * @param {string} chatId - 聊天ID
         * @param {Blob|File|string} documentData - 文档数据
         * @param {Object} options - 选项
         * @param {string} [options.filename] - 文件名
         * @param {string} [options.caption] - 说明
         * @returns {Promise<Object>} 发送结果
         */
        async sendDocumentMessage(chatId, documentData, options = {}) {
            await this.ensureWaJsLoaded();
            
            try {
                logger.log('📤 发送文档消息');
                logger.log('  收件人:', chatId);
                logger.log('  文件名:', options.filename || '(未指定)');
                
                const result = await this.waJsEngine.chat.sendFileMessage(chatId, documentData, {
                    type: 'document',
                    filename: options.filename || 'document',
                    caption: options.caption,
                    createChat: options.createChat !== false,
                    waitForAck: options.waitForAck !== false,
                    ...options
                });
                
                this.stats.mediaMessagesSent++;
                logger.success('文档消息发送成功');
                
                return result;
                
            } catch (error) {
                logger.error('文档消息发送失败:', error);
                throw error;
            }
        }
        
        // ========================================
        // 消息发送 - 音频
        // ========================================
        
        /**
         * 发送音频消息
         * @param {string} chatId - 聊天ID
         * @param {Blob|File|string} audioData - 音频数据
         * @param {Object} options - 选项
         * @param {boolean} [options.isPtt] - 是否为语音消息（PTT）
         * @param {boolean} [options.waveform] - 是否生成波形
         * @returns {Promise<Object>} 发送结果
         */
        async sendAudioMessage(chatId, audioData, options = {}) {
            await this.ensureWaJsLoaded();
            
            try {
                logger.log('📤 发送音频消息');
                logger.log('  收件人:', chatId);
                logger.log('  语音消息(PTT):', options.isPtt ? '是' : '否');
                
                const result = await this.waJsEngine.chat.sendFileMessage(chatId, audioData, {
                    type: 'audio',
                    isPtt: options.isPtt !== false,
                    waveform: options.waveform !== false,
                    createChat: options.createChat !== false,
                    waitForAck: options.waitForAck !== false,
                    ...options
                });
                
                this.stats.mediaMessagesSent++;
                logger.success('音频消息发送成功');
                
                return result;
                
            } catch (error) {
                logger.error('音频消息发送失败:', error);
                throw error;
            }
        }
        
        // ========================================
        // 消息发送 - 位置
        // ========================================
        
        /**
         * 发送位置消息
         * @param {string} chatId - 聊天ID
         * @param {number} latitude - 纬度
         * @param {number} longitude - 经度
         * @param {string} [name] - 位置名称
         * @returns {Promise<Object>} 发送结果
         */
        async sendLocationMessage(chatId, latitude, longitude, name) {
            await this.ensureWaJsLoaded();
            
            try {
                logger.log('📤 发送位置消息');
                logger.log('  收件人:', chatId);
                logger.log('  坐标:', `${latitude}, ${longitude}`);
                
                const result = await this.waJsEngine.chat.sendLocationMessage(
                    chatId,
                    latitude,
                    longitude,
                    name || '选定位置'
                );
                
                this.stats.mediaMessagesSent++;
                logger.success('位置消息发送成功');
                
                return result;
                
            } catch (error) {
                logger.error('位置消息发送失败:', error);
                throw error;
            }
        }
        
        // ========================================
        // 消息发送 - 联系人卡片
        // ========================================
        
        /**
         * 发送联系人卡片
         * @param {string} chatId - 聊天ID
         * @param {string} contactId - 联系人ID
         * @param {string} [name] - 联系人名称
         * @returns {Promise<Object>} 发送结果
         */
        async sendContactMessage(chatId, contactId, name) {
            await this.ensureWaJsLoaded();
            
            try {
                logger.log('📤 发送联系人卡片');
                logger.log('  收件人:', chatId);
                logger.log('  联系人:', contactId);
                
                const result = await this.waJsEngine.chat.sendVCardContactMessage(
                    chatId,
                    contactId,
                    name
                );
                
                this.stats.mediaMessagesSent++;
                logger.success('联系人卡片发送成功');
                
                return result;
                
            } catch (error) {
                logger.error('联系人卡片发送失败:', error);
                throw error;
            }
        }
        
        // ========================================
        // 功能检测
        // ========================================
        
        /**
         * 检查是否支持某个功能
         * @param {string} feature - 功能名称
         * @returns {boolean} 是否支持
         */
        isFeatureSupported(feature) {
            // SimpleSendEngine支持的基础功能
            const baseFeatures = ['sendText'];
            
            // wa-js提供的增强功能
            const enhancedFeatures = [
                'sendImage', 'sendVideo', 'sendDocument', 'sendAudio',
                'sendSticker', 'sendLocation', 'sendContact',
                'sendList', 'sendButtons', 'sendPoll',
                'editMessage', 'deleteMessage', 'forwardMessage',
                'sendReaction'
            ];
            
            if (baseFeatures.includes(feature)) {
                return true;
            }
            
            if (enhancedFeatures.includes(feature)) {
                return this.isWaJsLoaded;
            }
            
            return false;
        }
        
        /**
         * 获取所有支持的功能列表
         * @returns {string[]} 功能列表
         */
        getSupportedFeatures() {
            const baseFeatures = ['sendText'];
            
            if (this.isWaJsLoaded) {
                return [
                    ...baseFeatures,
                    'sendImage', 'sendVideo', 'sendDocument', 'sendAudio',
                    'sendSticker', 'sendLocation', 'sendContact',
                    'sendList', 'sendButtons', 'sendPoll',
                    'editMessage', 'deleteMessage', 'forwardMessage',
                    'sendReaction'
                ];
            }
            
            return baseFeatures;
        }
        
        // ========================================
        // 统计信息
        // ========================================
        
        /**
         * 获取统计信息
         * @returns {Object} 统计数据
         */
        getStats() {
            return {
                ...this.stats,
                isWaJsLoaded: this.isWaJsLoaded,
                hasSimpleEngine: !!this.simpleEngine,
                supportedFeaturesCount: this.getSupportedFeatures().length
            };
        }
        
        /**
         * 重置统计信息
         */
        resetStats() {
            this.stats.textMessagesSent = 0;
            this.stats.mediaMessagesSent = 0;
            logger.log('统计信息已重置');
        }
        
        // ========================================
        // 事件系统
        // ========================================
        
        /**
         * 触发自定义事件
         * @param {string} eventName - 事件名称
         * @param {Object} detail - 事件详情
         */
        dispatchEvent(eventName, detail) {
            const event = new CustomEvent(`unifiedMessageAPI:${eventName}`, {
                detail: detail
            });
            window.dispatchEvent(event);
        }
        
        /**
         * 监听事件
         * @param {string} eventName - 事件名称
         * @param {Function} callback - 回调函数
         */
        on(eventName, callback) {
            window.addEventListener(`unifiedMessageAPI:${eventName}`, (event) => {
                callback(event.detail);
            });
        }
    }
    
    // ========================================
    // 导出到全局
    // ========================================
    
    // 创建全局单例
    window.UnifiedMessageAPI = new UnifiedMessageAPI();
    
    // 便捷的全局别名
    window.UMA = window.UnifiedMessageAPI;
    
    logger.log('✅ UnifiedMessageAPI已加载');
    logger.log('💡 使用方法: await window.UnifiedMessageAPI.init()');
    
})(window);

