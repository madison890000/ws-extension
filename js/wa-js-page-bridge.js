/**
 * WA-JS Page Bridge - WA-JS 页面上下文桥接器
 * 
 * 此脚本运行在页面上下文中（通过script标签注入）
 * 负责在页面上下文中调用 WPP API，并通过自定义事件与 Content Script 通信
 * 
 * 版本: 1.0.0
 * 创建: 2025-01-02
 */

(function() {
    'use strict';
    
    console.log('[WA-JS-PageBridge] 🚀 初始化 WA-JS 页面桥接器...');
    
    // ========================================
    // 等待 WPP 就绪
    // ========================================
    
    function waitForWPP(timeout = 30000) {
        return new Promise((resolve, reject) => {
            const startTime = Date.now();
            
            const checkInterval = setInterval(() => {
                if (window.WPP && window.WPP.isReady) {
                    clearInterval(checkInterval);
                    console.log('[WA-JS-PageBridge] ✅ WPP 已就绪');
                    resolve(window.WPP);
                } else if (Date.now() - startTime > timeout) {
                    clearInterval(checkInterval);
                    reject(new Error('WPP 初始化超时'));
                }
            }, 200);
        });
    }
    
    // ========================================
    // WA-JS API 调用处理器
    // ========================================
    
    /**
     * 转换 LID 格式到电话号码格式
     * @param {string} chatId - 聊天ID（可能是 @lid 或 @c.us 格式）
     * @returns {string} 转换后的聊天ID（@c.us 格式）
     */
    function convertLidToCus(chatId) {
        if (!chatId) return chatId;

        // 如果是 @lid 格式，尝试转换为 @c.us
        if (chatId.includes('@lid')) {
            console.log('[WA-JS-PageBridge] 🔄 检测到 LID 格式，尝试转换:', chatId);

            try {
                // 方法1: 使用 WPP.contact.getPhoneNumber
                if (window.WPP && window.WPP.contact && typeof window.WPP.contact.getPhoneNumber === 'function') {
                    const phoneWid = window.WPP.contact.getPhoneNumber(chatId);
                    if (phoneWid && phoneWid._serialized) {
                        console.log('[WA-JS-PageBridge] ✅ 转换成功 (方法1):', phoneWid._serialized);
                        return phoneWid._serialized;
                    }
                }

                // 方法2: 从 Contact Store 获取电话号码
                if (window.Store && window.Store.Contact) {
                    const contact = window.Store.Contact.get(chatId);
                    if (contact && contact.id && contact.id.user) {
                        const cusId = contact.id.user + '@c.us';
                        console.log('[WA-JS-PageBridge] ✅ 转换成功 (方法2):', cusId);
                        return cusId;
                    }
                }

                console.warn('[WA-JS-PageBridge] ⚠️ 无法转换 LID，使用原始ID');
            } catch (error) {
                console.error('[WA-JS-PageBridge] ❌ LID 转换失败:', error);
            }
        }

        return chatId;
    }

    /**
     * 发送文本消息
     */
    async function sendTextMessage(chatId, text, options = {}) {
        console.log('[WA-JS-PageBridge] 📤 发送文本消息');
        console.log('[WA-JS-PageBridge]   原始收件人:', chatId);

        // 转换 LID 格式
        chatId = convertLidToCus(chatId);
        console.log('[WA-JS-PageBridge]   最终收件人:', chatId);
        console.log('[WA-JS-PageBridge]   消息:', text.substring(0, 50));

        // 详细的 WPP 状态检查
        console.log('[WA-JS-PageBridge] 🔍 WPP 状态检查:');
        console.log('[WA-JS-PageBridge]   window.WPP:', !!window.WPP);
        console.log('[WA-JS-PageBridge]   window.WPP.isReady:', window.WPP?.isReady);
        console.log('[WA-JS-PageBridge]   window.WPP.chat:', !!window.WPP?.chat);
        console.log('[WA-JS-PageBridge]   window.WPP.chat.sendTextMessage:', typeof window.WPP?.chat?.sendTextMessage);

        if (!window.WPP || !window.WPP.isReady) {
            throw new Error('WPP 未就绪');
        }

        if (!window.WPP.chat) {
            throw new Error('WPP.chat 不存在');
        }

        if (typeof window.WPP.chat.sendTextMessage !== 'function') {
            // 列出所有可用的方法
            console.error('[WA-JS-PageBridge] ❌ WPP.chat 可用方法:', Object.keys(window.WPP.chat));
            throw new Error('WPP.chat.sendTextMessage 不可用');
        }

        const result = await window.WPP.chat.sendTextMessage(chatId, text, {
            createChat: true,
            waitForAck: true,
            ...options
        });

        console.log('[WA-JS-PageBridge] ✅ 发送成功:', result);

        return {
            success: true,
            messageId: result.id || result.messageId || result._serialized,
            ack: result.ack,
            timestamp: result.t || Date.now(),
            result: {
                id: result.id,
                ack: result.ack,
                t: result.t
            }
        };
    }
    
    /**
     * 发送媒体消息（图片、视频等）
     */
    async function sendFileMessage(chatId, file, options = {}) {
        console.log('[WA-JS-PageBridge] 📤 发送媒体消息');
        console.log('[WA-JS-PageBridge]   原始收件人:', chatId);

        // 转换 LID 格式
        chatId = convertLidToCus(chatId);
        console.log('[WA-JS-PageBridge]   最终收件人:', chatId);
        console.log('[WA-JS-PageBridge]   文件类型:', options.type);

        if (!window.WPP || !window.WPP.isReady) {
            throw new Error('WPP 未就绪');
        }

        if (!window.WPP.chat || typeof window.WPP.chat.sendFileMessage !== 'function') {
            throw new Error('WPP.chat.sendFileMessage 不可用');
        }

        const result = await window.WPP.chat.sendFileMessage(chatId, file, {
            createChat: true,
            waitForAck: true,
            ...options
        });

        console.log('[WA-JS-PageBridge] ✅ 媒体消息发送成功:', result);
        
        return {
            success: true,
            messageId: result.id || result.messageId,
            ack: result.ack,
            timestamp: result.t || Date.now()
        };
    }
    
    /**
     * 获取聊天信息
     */
    async function getChatInfo(chatId) {
        if (!window.WPP || !window.WPP.isReady) {
            throw new Error('WPP 未就绪');
        }
        
        if (!window.WPP.chat || typeof window.WPP.chat.get !== 'function') {
            throw new Error('WPP.chat.get 不可用');
        }
        
        const chat = await window.WPP.chat.get(chatId);
        
        return {
            id: chat.id,
            name: chat.name,
            isGroup: chat.isGroup,
            contact: chat.contact
        };
    }
    
    /**
     * 检查 WPP 状态
     */
    function getWPPStatus() {
        return {
            available: !!window.WPP,
            ready: !!(window.WPP && window.WPP.isReady),
            version: window.WPP?.version || null,
            modules: window.WPP ? Object.keys(window.WPP).filter(k => 
                typeof window.WPP[k] === 'object' && 
                window.WPP[k] !== null &&
                !k.startsWith('_')
            ) : []
        };
    }
    
    // ========================================
    // 事件监听器 - 处理来自 Content Script 的请求
    // ========================================
    
    async function setupEventListeners() {
        console.log('[WA-JS-PageBridge] 🔄 设置事件监听器...');
        
        // 等待 WPP 就绪
        try {
            await waitForWPP();
        } catch (error) {
            console.error('[WA-JS-PageBridge] ❌ WPP 初始化失败:', error);
            return;
        }
        
        // 监听 WA-JS API 调用请求
        window.addEventListener('WaJsApiRequest', async function(event) {
            const { requestId, method, params } = event.detail;
            
            console.log('[WA-JS-PageBridge] 📨 收到 API 请求:', {
                requestId,
                method,
                params: params ? '...' : 'none'
            });
            
            try {
                let result;
                
                // 根据方法名调用对应的处理函数
                switch (method) {
                    case 'sendTextMessage':
                        result = await sendTextMessage(params.chatId, params.text, params.options);
                        break;
                        
                    case 'sendFileMessage':
                        result = await sendFileMessage(params.chatId, params.file, params.options);
                        break;
                        
                    case 'getChatInfo':
                        result = await getChatInfo(params.chatId);
                        break;
                        
                    case 'getStatus':
                        result = getWPPStatus();
                        break;
                        
                    default:
                        throw new Error(`未知的方法: ${method}`);
                }
                
                // 发送成功响应
                window.dispatchEvent(new CustomEvent('WaJsApiResponse', {
                    detail: {
                        requestId: requestId,
                        success: true,
                        result: result,
                        timestamp: Date.now()
                    }
                }));
                
                console.log('[WA-JS-PageBridge] ✅ API 调用成功，已发送响应');
                
            } catch (error) {
                console.error('[WA-JS-PageBridge] ❌ API 调用失败:', error);
                
                // 发送错误响应
                window.dispatchEvent(new CustomEvent('WaJsApiResponse', {
                    detail: {
                        requestId: requestId,
                        success: false,
                        error: error.message,
                        errorStack: error.stack,
                        timestamp: Date.now()
                    }
                }));
            }
        });
        
        console.log('[WA-JS-PageBridge] ✅ 事件监听器已设置');
        
        // 触发就绪事件
        window.dispatchEvent(new CustomEvent('WaJsPageBridgeReady', {
            detail: {
                timestamp: Date.now(),
                wppVersion: window.WPP?.version || 'unknown'
            }
        }));
    }
    
    // ========================================
    // 暴露全局API（方便调试）
    // ========================================
    
    window.WaJsPageBridge = {
        sendTextMessage,
        sendFileMessage,
        getChatInfo,
        getStatus: getWPPStatus,
        isReady: () => !!(window.WPP && window.WPP.isReady)
    };
    
    console.log('[WA-JS-PageBridge] ✅ 桥接器已暴露到全局: window.WaJsPageBridge');
    
    // ========================================
    // 启动
    // ========================================
    
    setupEventListeners().catch(error => {
        console.error('[WA-JS-PageBridge] ❌ 初始化失败:', error);
    });
    
})();

