/**
 * UnifiedMessageAPI - 页面上下文代理
 * 
 * 此脚本运行在页面上下文中，创建 window.UMA 的代理对象
 * 通过事件桥接与 Content Script 中的真实 UnifiedMessageAPI 通信
 */

(function() {
    'use strict';
    
    console.log('[UnifiedAPI-Page] 🔗 在页面上下文中创建代理对象...');
    
    // 创建一个代理对象，通过事件与 Content Script 通信
    window.UnifiedMessageAPI = {
        isInitialized: false,
        isWaJsLoaded: false,
        
        async init() {
            console.log('[UnifiedAPI-Page] 初始化（页面上下文代理）');
            this.isInitialized = true;
            return true;
        },
        
        async sendTextMessage(chatId, message, options) {
            console.log('[UnifiedAPI-Page] 📤 发送文本消息（通过事件桥接到 Content Script）');
            console.log('[UnifiedAPI-Page]   收件人:', chatId);
            console.log('[UnifiedAPI-Page]   消息:', message.substring(0, 50));
            
            return new Promise((resolve, reject) => {
                const requestId = 'page_proxy_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                
                // 超时设置
                const timeout = setTimeout(() => {
                    document.removeEventListener('UMAPageProxyResponse', handler);
                    reject(new Error('发送超时（页面代理）'));
                }, 30000);
                
                const handler = (event) => {
                    if (event.detail.requestId === requestId) {
                        clearTimeout(timeout);
                        document.removeEventListener('UMAPageProxyResponse', handler);
                        
                        console.log('[UnifiedAPI-Page] 📨 收到响应:', event.detail);
                        
                        if (event.detail.success) {
                            resolve(event.detail.result);
                        } else {
                            reject(new Error(event.detail.error));
                        }
                    }
                };
                
                document.addEventListener('UMAPageProxyResponse', handler);
                
                // 发送请求到 Content Script
                document.dispatchEvent(new CustomEvent('UMAPageProxyRequest', {
                    detail: {
                        requestId: requestId,
                        method: 'sendTextMessage',
                        args: [chatId, message, options]
                    }
                }));
                
                console.log('[UnifiedAPI-Page] ⏳ 等待 Content Script 响应...');
            });
        },
        
        async sendImageMessage(chatId, imageData, options) {
            console.log('[UnifiedAPI-Page] 📤 发送图片消息（代理）');
            // TODO: 实现代理
            throw new Error('图片消息暂不支持页面上下文代理');
        },
        
        getSupportedFeatures() {
            return this.isWaJsLoaded ? 
                ['sendText', 'sendImage', 'sendVideo', 'sendDocument', 'sendAudio', 'sendLocation', 'sendContact'] :
                ['sendText'];
        },
        
        getStats() {
            return {
                message: '📊 请在 Content Script 上下文中查看完整统计',
                note: '这是页面上下文代理对象'
            };
        },
        
        isFeatureSupported(feature) {
            return this.getSupportedFeatures().includes(feature);
        }
    };
    
    // 便捷别名
    window.UMA = window.UnifiedMessageAPI;
    
    console.log('[UnifiedAPI-Page] ✅ 页面上下文代理对象已创建');
    console.log('[UnifiedAPI-Page] 💡 这是一个代理对象，实际功能在 Content Script 中');
    console.log('[UnifiedAPI-Page] 💡 使用方法: await window.UMA.sendTextMessage(chatId, message)');
    console.log('[UnifiedAPI-Page] 💡 查看功能: window.UMA.getSupportedFeatures()');
    
})();

