/**
 * WUPE 发送消息桥接器
 * 连接Content Script和Page Context
 * 
 * 解决方案：
 * - Content Script无法直接访问WhatsApp Web的内部API
 * - Page Context可以访问，但无法访问Chrome Extension API
 * - 使用CustomEvent在两个上下文之间传递消息
 */

(function(window) {
    'use strict';
    
    console.log('[WUPE-Send-Bridge] 🚀 初始化发送桥接器');
    
    /**
     * 发送消息桥接器
     */
    window.WUPESendBridge = {
        /**
         * 发送文本消息
         * @param {string} chatId - 聊天ID（格式: number@c.us 或 number@g.us）
         * @param {string} message - 消息内容
         * @param {Object} options - 可选配置
         * @returns {Promise<Object>} 发送结果
         */
        sendTextMessage: function(chatId, message, options = {}) {
            return new Promise((resolve, reject) => {
                console.log('[WUPE-Send-Bridge] 📤 请求发送消息');
                console.log('[WUPE-Send-Bridge] Chat ID:', chatId);
                console.log('[WUPE-Send-Bridge] Message:', message);
                
                // 生成唯一请求ID
                const requestId = 'send_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                
                // 创建响应监听器（使用 postMessage）
                const responseHandler = function(event) {
                    // 🔧 修复: 使用 postMessage，数据在 event.data 中
                    if (!event.data || event.data.type !== 'wupeSendResponse') {
                        return;  // 不是我们的消息
                    }
                    
                    if (event.data.requestId === requestId) {
                        console.log('[WUPE-Send-Bridge] 📥 收到响应:', event.data);
                        
                        // 移除监听器并清除超时
                        window.removeEventListener('message', responseHandler);
                        clearTimeout(timeout);
                        
                        // 返回结果
                        if (event.data.success) {
                            console.log('[WUPE-Send-Bridge] ✅ 发送成功');
                            resolve(event.data);
                        } else {
                            console.error('[WUPE-Send-Bridge] ❌ 发送失败:', event.data.error);
                            reject(new Error(event.data.error || 'Send failed'));
                        }
                    }
                };
                
                // 注册响应监听器（监听 window.postMessage）
                window.addEventListener('message', responseHandler);
                
                // 设置超时（30秒）
                const timeout = setTimeout(() => {
                    window.removeEventListener('message', responseHandler);
                    console.error('[WUPE-Send-Bridge] ⏱️ 发送超时');
                    reject(new Error('Send timeout (30s)'));
                }, 30000);
                
                // 发送请求到页面上下文
                console.log('[WUPE-Send-Bridge] 发送请求事件...');
                window.dispatchEvent(new CustomEvent('wupeSendRequest', {
                    detail: {
                        requestId: requestId,
                        chatId: chatId,
                        message: message,
                        options: options,
                        timestamp: Date.now()
                    },
                    bubbles: true
                }));
            });
        },
        
        /**
         * 设置聊天状态（正在输入/录音/停止）
         * @param {string} chatId - 聊天ID
         * @param {string|number} state - 状态（0/composing/typing, 1/recording, 2/stop/paused）
         * @returns {Promise<Object>} 设置结果
         */
        setChatState: function(chatId, state) {
            return new Promise((resolve, reject) => {
                console.log('[WUPE-Send-Bridge] 🎭 设置聊天状态:', chatId, state);
                
                const requestId = 'state_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                
                const responseHandler = function(event) {
                    // 🔧 修复: 先检查 event.detail 是否存在
                    if (!event.detail) {
                        console.warn('[WUPE-Send-Bridge] ⚠️ 收到无效响应（detail为null）- setState');
                        return;
                    }
                    
                    if (event.detail.requestId === requestId) {
                        window.removeEventListener('wupeStateResponse', responseHandler);
                        
                        if (event.detail.success) {
                            console.log('[WUPE-Send-Bridge] ✅ 状态设置成功');
                            resolve(event.detail);
                        } else {
                            console.warn('[WUPE-Send-Bridge] ⚠️ 状态设置失败:', event.detail.error);
                            reject(new Error(event.detail.error || 'State set failed'));
                        }
                    }
                };
                
                window.addEventListener('wupeStateResponse', responseHandler);
                
                setTimeout(() => {
                    window.removeEventListener('wupeStateResponse', responseHandler);
                    reject(new Error('State timeout (5s)'));
                }, 5000);
                
                window.dispatchEvent(new CustomEvent('wupeStateRequest', {
                    detail: {
                        requestId: requestId,
                        chatId: chatId,
                        state: state,
                        timestamp: Date.now()
                    },
                    bubbles: true
                }));
            });
        },
        
        /**
         * 获取聊天对象
         * @param {string} chatId - 聊天ID
         * @returns {Promise<Object>} 聊天对象
         */
        getChat: function(chatId) {
            return new Promise((resolve, reject) => {
                console.log('[WUPE-Send-Bridge] 🔍 获取聊天对象:', chatId);
                
                const requestId = 'chat_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                
                const responseHandler = function(event) {
                    // 🔧 修复: 先检查 event.detail 是否存在
                    if (!event.detail) {
                        console.warn('[WUPE-Send-Bridge] ⚠️ 收到无效响应（detail为null）- getChat');
                        return;
                    }
                    
                    if (event.detail.requestId === requestId) {
                        window.removeEventListener('wupeChatResponse', responseHandler);
                        
                        if (event.detail.success) {
                            console.log('[WUPE-Send-Bridge] ✅ 找到聊天:', event.detail.chat);
                            resolve(event.detail.chat);
                        } else {
                            console.warn('[WUPE-Send-Bridge] ⚠️ 聊天不存在:', event.detail.error);
                            reject(new Error(event.detail.error || 'Get chat failed'));
                        }
                    }
                };
                
                window.addEventListener('wupeChatResponse', responseHandler);
                
                setTimeout(() => {
                    window.removeEventListener('wupeChatResponse', responseHandler);
                    reject(new Error('Get chat timeout (5s)'));
                }, 5000);
                
                window.dispatchEvent(new CustomEvent('wupeChatRequest', {
                    detail: {
                        requestId: requestId,
                        chatId: chatId,
                        timestamp: Date.now()
                    },
                    bubbles: true
                }));
            });
        },
        
        /**
         * 使用修复版方法发送文本消息（stmFixed）
         * @param {string} chatId - 聊天ID
         * @param {string} message - 消息内容
         * @param {Object} options - 可选配置
         * @returns {Promise<Object>} 发送结果
         */
        sendTextMessageFixed: function(chatId, message, options = {}) {
            return new Promise((resolve, reject) => {
                console.log('[WUPE-Send-Bridge] 📤 请求发送消息（stmFixed - 修复版）');
                console.log('[WUPE-Send-Bridge] Chat ID:', chatId);
                console.log('[WUPE-Send-Bridge] Message:', message.substring(0, 50) + '...');
                
                // 生成唯一请求ID
                const requestId = 'sendFixed_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                
                // 创建响应监听器
                const responseHandler = function(event) {
                    // 🔧 修复: 先检查 event.detail 是否存在
                    if (!event.detail) {
                        console.warn('[WUPE-Send-Bridge] ⚠️ 收到无效响应（detail为null）- stmFixed');
                        return;
                    }
                    
                    if (event.detail.requestId === requestId) {
                        console.log('[WUPE-Send-Bridge] 📥 收到stmFixed响应:', event.detail);
                        
                        // 移除监听器并清除超时
                        window.removeEventListener('wupeSendFixedResponse', responseHandler);
                        clearTimeout(timeout);
                        
                        // 返回结果
                        if (event.detail.success) {
                            console.log('[WUPE-Send-Bridge] ✅ stmFixed发送成功');
                            resolve(event.detail);
                        } else {
                            console.error('[WUPE-Send-Bridge] ❌ stmFixed发送失败:', event.detail.error);
                            reject(new Error(event.detail.error || 'Send failed'));
                        }
                    }
                };
                
                // 注册响应监听器
                window.addEventListener('wupeSendFixedResponse', responseHandler);
                
                // 设置超时（30秒）
                const timeout = setTimeout(() => {
                    window.removeEventListener('wupeSendFixedResponse', responseHandler);
                    console.error('[WUPE-Send-Bridge] ⏱️ stmFixed发送超时');
                    reject(new Error('Send timeout (30s)'));
                }, 30000);
                
                // 发送请求到页面上下文
                console.log('[WUPE-Send-Bridge] 发送stmFixed请求事件...');
                window.dispatchEvent(new CustomEvent('wupeSendFixedRequest', {
                    detail: {
                        requestId: requestId,
                        chatId: chatId,
                        message: message,
                        options: options,
                        timestamp: Date.now()
                    },
                    bubbles: true
                }));
            });
        },
        
        /**
         * 检查桥接器是否可用
         * @returns {boolean}
         */
        isAvailable: function() {
            // 检查是否在WhatsApp Web页面
            const isWhatsApp = window.location.hostname === 'web.whatsapp.com';
            
            // 检查页面上下文的发送函数是否已加载
            const hasSendFunction = typeof window.wupeSendTextMessage === 'function';
            
            console.log('[WUPE-Send-Bridge] 可用性检查:');
            console.log('  - 是WhatsApp Web:', isWhatsApp);
            console.log('  - 发送函数已加载:', hasSendFunction);
            
            return isWhatsApp && hasSendFunction;
        }
    };
    
    console.log('[WUPE-Send-Bridge] ✅ 桥接器已就绪');
    console.log('[WUPE-Send-Bridge] 💡 使用方法: WUPESendBridge.sendTextMessage(chatId, message)');
    
})(window);

