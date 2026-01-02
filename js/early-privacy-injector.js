/**
 * Early Privacy Injector
 * 在页面加载的最早期注入，拦截所有可能的已读回执发送机制
 * 必须在 document_start 时注入
 */

(function() {
    'use strict';
    
    console.log('%c🔒 Early Privacy Injector - 早期隐私注入器加载', 'color: #FF5722; font-weight: bold;');
    
    // 创建一个脚本注入到页面上下文
    const script = document.createElement('script');
    script.textContent = `
        (function() {
            console.log('🔒 页面上下文隐私拦截器初始化...');
            
            // 方法1：拦截 XMLHttpRequest
            const OriginalXHR = window.XMLHttpRequest;
            window.XMLHttpRequest = function() {
                const xhr = new OriginalXHR();
                const originalSend = xhr.send;
                const originalOpen = xhr.open;
                
                let requestUrl = '';
                xhr.open = function(method, url, ...args) {
                    requestUrl = url;
                    return originalOpen.call(this, method, url, ...args);
                };
                
                xhr.send = function(data) {
                    if (localStorage.getItem('habilitatickazul') === 'true') {
                        if (data && (data.includes('read') || data.includes('ack'))) {
                            console.log('🔒 XHR 拦截已读回执:', requestUrl, data.substring(0, 100));
                            return; // 阻止发送
                        }
                    }
                    return originalSend.call(this, data);
                };
                
                return xhr;
            };
            
            // 方法2：拦截 fetch
            const originalFetch = window.fetch;
            window.fetch = function(url, options) {
                if (localStorage.getItem('habilitatickazul') === 'true') {
                    if (options && options.body) {
                        const body = options.body.toString();
                        if (body.includes('read') || body.includes('ack')) {
                            console.log('🔒 Fetch 拦截已读回执:', url, body.substring(0, 100));
                            return Promise.resolve(new Response('{}'));
                        }
                    }
                }
                return originalFetch.call(this, url, options);
            };
            
            // 方法3：拦截 WebSocket（最早期）
            const OriginalWebSocket = window.WebSocket;
            window.WebSocket = function(...args) {
                console.log('🔌 WebSocket 连接:', args[0]);
                const ws = new OriginalWebSocket(...args);
                const originalSend = ws.send;
                
                ws.send = function(data) {
                    const str = data.toString();
                    
                    // 记录所有发送
                    if (str.length < 1000) {
                        console.log('📤 WS发送:', str.substring(0, 150));
                    }
                    
                    if (localStorage.getItem('habilitatickazul') === 'true') {
                        // 检查是否是已读回执
                        if (str.includes('receipt') || str.includes('read') || 
                            str.includes('"ack":3') || str.includes('"ack":4') ||
                            str.includes('"cmd":"ack"')) {
                            console.log('%c🔒 WebSocket 拦截已读回执！', 'color: #FF5722; font-weight: bold; font-size: 14px;');
                            console.log('被拦截的消息:', str);
                            return; // 阻止发送
                        }
                    }
                    
                    return originalSend.call(this, data);
                };
                
                return ws;
            };
            
            console.log('✅ 早期拦截器已设置：XHR + Fetch + WebSocket');
        })();
    `;
    
    // 立即注入到页面
    (document.head || document.documentElement).appendChild(script);
    script.remove(); // 注入后移除script标签
    
    console.log('✅ Early Privacy Injector 已注入到页面上下文');
})();

