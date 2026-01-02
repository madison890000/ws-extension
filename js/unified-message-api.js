/**
 * Unified Message API - 统一消息发送API
 * 
 * 功能:
 * - 整合 SimpleSendEngine 和 WA-JS Adapter
 * - 提供统一的消息发送接口
 * - 自动选择最佳引擎
 * - 实现降级策略
 * - 懒加载WA-JS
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
        ENABLE_FALLBACK: true,          // 启用降级策略
        LAZY_LOAD_WA_JS: true,          // 启用懒加载
        PREFER_SIMPLE_ENGINE: true,     // 文本消息优先使用SimpleSendEngine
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
        warn: (...args) => console.warn('[UnifiedAPI]', ...args),
        error: (...args) => console.error('[UnifiedAPI]', ...args),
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
            this.waJsAdapter = null;         // WaJsAdapter实例
            this.waJsLoader = null;          // WaJsLoader实例
            this.isInitialized = false;      // 是否已初始化
            this.isWaJsLoaded = false;       // WA-JS是否已加载
            
            // 统计信息
            this.stats = {
                totalMessages: 0,
                simpleEngineMessages: 0,
                waJsMessages: 0,
                failedMessages: 0,
                fallbackMessages: 0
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
                logger.warn('API已初始化，跳过');
                return;
            }
            
            logger.log('🔄 初始化统一消息API...');
            
            try {
                // 1. 初始化WaJsLoader
                this.waJsLoader = window.WaJsLoader;
                if (!this.waJsLoader) {
                    throw new Error('WaJsLoader未找到，请确保已加载wa-js-loader.js');
                }
                
                // 2. 初始化SimpleSendEngine
                await this._initSimpleEngine();
                
                // 3. 不立即加载WA-JS，等待首次使用时再加载
                if (CONFIG.LAZY_LOAD_WA_JS) {
                    logger.success('基础引擎就绪');
                    logger.log('💡 增强功能将在首次使用时自动加载');
                } else {
                    // 如果配置为预加载，立即加载WA-JS
                    await this._ensureWaJsLoaded();
                }
                
                this.isInitialized = true;
                
                // 触发初始化完成事件
                this._dispatchEvent('initialized', {
                    hasSimpleEngine: !!this.simpleEngine,
                    hasWaJs: this.isWaJsLoaded
                });
                
                logger.success('统一消息API初始化完成');
                
            } catch (error) {
                logger.error('❌ 初始化失败:', error);
                throw error;
            }
        }
        
        /**
         * 初始化SimpleSendEngine
         * @private
         * @returns {Promise<void>}
         */
        async _initSimpleEngine() {
            // 注意：SimpleSendEngine 运行在页面上下文中，content script 无法直接访问
            // 我们使用事件桥接机制来间接使用它
            
            logger.log('💡 SimpleSendEngine 运行在页面上下文，使用事件桥接');
            
            // 创建一个简单的代理对象，使用事件桥接
            this.simpleEngine = {
                isReady: true,
                sendTextMessage: async (chatId, message, options) => {
                    return await this._sendViaEventBridge(chatId, message, options);
                }
            };
            
            logger.success('SimpleSendEngine 已就绪');
            return;
        }
        
        /**
         * 通过事件桥接发送消息
         * @private
         */
        async _sendViaEventBridge(chatId, message, options) {
            return new Promise((resolve, reject) => {
                const requestId = 'uma_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                
                // 设置超时（30秒）
                const timeout = setTimeout(() => {
                    window.removeEventListener('MessageBroadcastResponse', responseHandler);
                    reject(new Error('发送超时'));
                }, 30000);
                
                // 响应处理器
                const responseHandler = function(event) {
                    if (event.detail.requestId === requestId) {
                        clearTimeout(timeout);
                        window.removeEventListener('MessageBroadcastResponse', responseHandler);
                        
                        if (event.detail.success) {
                            resolve({
                                success: true,
                                messageId: event.detail.messageId
                            });
                        } else {
                            reject(new Error(event.detail.error || '发送失败'));
                        }
                    }
                };
                
                // 注册响应监听器
                window.addEventListener('MessageBroadcastResponse', responseHandler);
                
                // 发送请求事件到页面上下文
                window.dispatchEvent(new CustomEvent('MessageBroadcastRequest', {
                    detail: {
                        requestId: requestId,
                        recipientId: chatId,
                        message: message,
                        config: options || {},
                        timestamp: Date.now()
                    }
                }));
            });
        }
        
        /**
         * 确保WA-JS已加载（懒加载核心）
         * @private
         * @returns {Promise<void>}
         */
        async _ensureWaJsLoaded() {
            if (this.isWaJsLoaded && this.waJsAdapter) {
                return;
            }
            
            logger.log('🔄 首次使用增强功能，正在加载WA-JS...');
            
            try {
                // 使用WaJsLoader加载WA-JS
                const wpp = await this.waJsLoader.load();
                
                // 创建WaJsAdapter实例
                this.waJsAdapter = new window.WaJsAdapter(wpp);
                
                this.isWaJsLoaded = true;
                
                logger.success('WA-JS加载完成，增强功能已启用');
                
                // 触发加载完成事件
                this._dispatchEvent('waJsLoaded', {
                    adapter: this.waJsAdapter
                });
                
            } catch (error) {
                logger.error('❌ WA-JS加载失败:', error);
                throw error;
            }
        }
        
        // ========================================
        // 文本消息
        // ========================================
        
        /**
         * 发送文本消息
         * @param {string} chatId - 聊天ID
         * @param {string} message - 消息内容
         * @param {Object} options - 选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendTextMessage(chatId, message, options = {}) {
            this.stats.totalMessages++;
            
            try {
                // 策略1: 优先使用SimpleSendEngine（快速稳定）通过事件桥接
                if (CONFIG.PREFER_SIMPLE_ENGINE && this.simpleEngine) {
                    logger.log('📤 使用 SimpleSendEngine (事件桥接) 发送文本消息');
                    
                    const result = await this.simpleEngine.sendTextMessage(chatId, message, {
                        waitForAck: options.waitForAck !== false,
                        ...options
                    });
                    
                    this.stats.simpleEngineMessages++;
                    return result;
                }
                
                // 策略2: 使用WA-JS（如果SimpleSendEngine不可用或配置禁用）
                await this._ensureWaJsLoaded();
                
                logger.log('📤 使用 WA-JS 发送文本消息');
                
                const result = await this.waJsAdapter.sendTextMessage(chatId, message, options);
                
                this.stats.waJsMessages++;
                return result;
                
            } catch (error) {
                logger.error('发送失败:', error.message);
                
                // 降级策略
                if (CONFIG.ENABLE_FALLBACK && options.enableFallback !== false) {
                    return await this._fallbackSendText(chatId, message, options, error);
                }
                
                this.stats.failedMessages++;
                throw error;
            }
        }
        
        /**
         * 文本消息降级发送
         * @private
         */
        async _fallbackSendText(chatId, message, options, originalError) {
            logger.warn('尝试降级发送...');
            
            try {
                // 如果SimpleSendEngine失败，尝试WA-JS
                if (CONFIG.PREFER_SIMPLE_ENGINE && !this.isWaJsLoaded) {
                    await this._ensureWaJsLoaded();
                    logger.log('📤 降级: 使用 WA-JS 发送');
                    
                    const result = await this.waJsAdapter.sendTextMessage(chatId, message, options);
                    
                    this.stats.fallbackMessages++;
                    this.stats.waJsMessages++;
                    
                    logger.success('降级发送成功');
                    return result;
                }
                
                // 如果WA-JS失败，尝试SimpleSendEngine
                if (!CONFIG.PREFER_SIMPLE_ENGINE && this.simpleEngine) {
                    logger.log('📤 降级: 使用 SimpleSendEngine 发送');
                    
                    const result = await this.simpleEngine.sendTextMessage(chatId, message, {
                        waitForAck: options.waitForAck !== false,
                        ...options
                    });
                    
                    this.stats.fallbackMessages++;
                    this.stats.simpleEngineMessages++;
                    
                    logger.success('降级发送成功');
                    return result;
                }
                
                throw originalError;
                
            } catch (fallbackError) {
                logger.error('降级发送也失败:', fallbackError.message);
                this.stats.failedMessages++;
                throw new Error(`所有发送方式都失败: ${originalError.message}, ${fallbackError.message}`);
            }
        }
        
        // ========================================
        // 多媒体消息（必须使用WA-JS）
        // ========================================
        
        /**
         * 发送图片消息
         * @param {string} chatId - 聊天ID
         * @param {Blob|File|string} imageData - 图片数据
         * @param {Object} options - 选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendImageMessage(chatId, imageData, options = {}) {
            this.stats.totalMessages++;
            
            try {
                await this._ensureWaJsLoaded();
                
                const result = await this.waJsAdapter.sendImageMessage(chatId, imageData, options);
                
                this.stats.waJsMessages++;
                return result;
                
            } catch (error) {
                this.stats.failedMessages++;
                logger.error('图片消息发送失败:', error);
                throw error;
            }
        }
        
        /**
         * 发送视频消息
         * @param {string} chatId - 聊天ID
         * @param {Blob|File|string} videoData - 视频数据
         * @param {Object} options - 选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendVideoMessage(chatId, videoData, options = {}) {
            this.stats.totalMessages++;
            
            try {
                await this._ensureWaJsLoaded();
                
                const result = await this.waJsAdapter.sendVideoMessage(chatId, videoData, options);
                
                this.stats.waJsMessages++;
                return result;
                
            } catch (error) {
                this.stats.failedMessages++;
                logger.error('视频消息发送失败:', error);
                throw error;
            }
        }
        
        /**
         * 发送文档消息
         * @param {string} chatId - 聊天ID
         * @param {Blob|File|string} documentData - 文档数据
         * @param {Object} options - 选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendDocumentMessage(chatId, documentData, options = {}) {
            this.stats.totalMessages++;
            
            try {
                await this._ensureWaJsLoaded();
                
                const result = await this.waJsAdapter.sendDocumentMessage(chatId, documentData, options);
                
                this.stats.waJsMessages++;
                return result;
                
            } catch (error) {
                this.stats.failedMessages++;
                logger.error('文档消息发送失败:', error);
                throw error;
            }
        }
        
        /**
         * 发送音频消息
         * @param {string} chatId - 聊天ID
         * @param {Blob|File|string} audioData - 音频数据
         * @param {Object} options - 选项
         * @returns {Promise<Object>} 发送结果
         */
        async sendAudioMessage(chatId, audioData, options = {}) {
            this.stats.totalMessages++;
            
            try {
                await this._ensureWaJsLoaded();
                
                const result = await this.waJsAdapter.sendAudioMessage(chatId, audioData, options);
                
                this.stats.waJsMessages++;
                return result;
                
            } catch (error) {
                this.stats.failedMessages++;
                logger.error('音频消息发送失败:', error);
                throw error;
            }
        }
        
        /**
         * 发送位置消息
         * @param {string} chatId - 聊天ID
         * @param {number} latitude - 纬度
         * @param {number} longitude - 经度
         * @param {string} name - 位置名称
         * @returns {Promise<Object>} 发送结果
         */
        async sendLocationMessage(chatId, latitude, longitude, name) {
            this.stats.totalMessages++;
            
            try {
                await this._ensureWaJsLoaded();
                
                const result = await this.waJsAdapter.sendLocationMessage(chatId, latitude, longitude, name);
                
                this.stats.waJsMessages++;
                return result;
                
            } catch (error) {
                this.stats.failedMessages++;
                logger.error('位置消息发送失败:', error);
                throw error;
            }
        }
        
        /**
         * 发送联系人卡片
         * @param {string} chatId - 聊天ID
         * @param {string} contactId - 联系人ID
         * @param {string} name - 联系人名称
         * @returns {Promise<Object>} 发送结果
         */
        async sendContactMessage(chatId, contactId, name) {
            this.stats.totalMessages++;
            
            try {
                await this._ensureWaJsLoaded();
                
                const result = await this.waJsAdapter.sendContactMessage(chatId, contactId, name);
                
                this.stats.waJsMessages++;
                return result;
                
            } catch (error) {
                this.stats.failedMessages++;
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
         * @returns {boolean}
         */
        isFeatureSupported(feature) {
            const baseFeatures = ['sendText'];
            const enhancedFeatures = [
                'sendImage', 'sendVideo', 'sendDocument', 'sendAudio',
                'sendLocation', 'sendContact'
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
         * @returns {string[]}
         */
        getSupportedFeatures() {
            const baseFeatures = ['sendText'];
            
            if (this.isWaJsLoaded) {
                return [
                    ...baseFeatures,
                    'sendImage', 'sendVideo', 'sendDocument', 'sendAudio',
                    'sendLocation', 'sendContact'
                ];
            }
            
            return baseFeatures;
        }
        
        // ========================================
        // 统计信息
        // ========================================
        
        /**
         * 获取统计信息
         * @returns {Object}
         */
        getStats() {
            return {
                ...this.stats,
                isWaJsLoaded: this.isWaJsLoaded,
                hasSimpleEngine: !!this.simpleEngine,
                supportedFeaturesCount: this.getSupportedFeatures().length,
                successRate: this.stats.totalMessages > 0 ? 
                    ((this.stats.totalMessages - this.stats.failedMessages) / this.stats.totalMessages * 100).toFixed(2) + '%' : 
                    'N/A'
            };
        }
        
        /**
         * 重置统计信息
         */
        resetStats() {
            this.stats = {
                totalMessages: 0,
                simpleEngineMessages: 0,
                waJsMessages: 0,
                failedMessages: 0,
                fallbackMessages: 0
            };
            logger.log('统计信息已重置');
        }
        
        // ========================================
        // 事件系统
        // ========================================
        
        /**
         * 触发自定义事件
         * @private
         */
        _dispatchEvent(eventName, detail) {
            const event = new CustomEvent(`unifiedMessageAPI:${eventName}`, {
                detail: detail
            });
            window.dispatchEvent(event);
        }
        
        /**
         * 监听事件
         */
        on(eventName, callback) {
            window.addEventListener(`unifiedMessageAPI:${eventName}`, (event) => {
                callback(event.detail);
            });
        }
    }
    
    // ========================================
    // 导出全局单例
    // ========================================
    
    // 在 Content Script 上下文中创建实例
    const unifiedAPIInstance = new UnifiedMessageAPI();
    window.UnifiedMessageAPI = unifiedAPIInstance;
    window.UMA = unifiedAPIInstance;
    
    logger.log('✅ UnifiedMessageAPI 已加载 (Content Script 上下文)');
    logger.log('💡 使用方法: await window.UnifiedMessageAPI.init()');
    
    // ========================================
    // 监听页面上下文代理的请求
    // ========================================
    
    document.addEventListener('UMAPageProxyRequest', async (event) => {
        const { requestId, method, args } = event.detail;
        
        logger.log(`📨 收到页面上下文代理请求: ${method}`);
        
        try {
            let result;
            
            // 根据方法名调用对应的功能
            switch (method) {
                case 'sendTextMessage':
                    result = await unifiedAPIInstance.sendTextMessage(...args);
                    break;
                    
                case 'sendImageMessage':
                    result = await unifiedAPIInstance.sendImageMessage(...args);
                    break;
                    
                default:
                    throw new Error(`不支持的方法: ${method}`);
            }
            
            // 发送成功响应
            document.dispatchEvent(new CustomEvent('UMAPageProxyResponse', {
                detail: {
                    requestId: requestId,
                    success: true,
                    result: result
                }
            }));
            
            logger.log(`✅ 页面代理请求处理成功: ${method}`);
            
        } catch (error) {
            logger.error(`❌ 页面代理请求失败: ${error.message}`);
            
            // 发送错误响应
            document.dispatchEvent(new CustomEvent('UMAPageProxyResponse', {
                detail: {
                    requestId: requestId,
                    success: false,
                    error: error.message
                }
            }));
        }
    });
    
    logger.log('✅ 已启动页面上下文代理监听器');
    
})(window);

