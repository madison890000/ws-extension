/**
 * Page Context Bridge Injector
 * 从Content Script注入脚本到页面上下文
 */

(function() {
    'use strict';
    
    console.log('[BridgeInjector] 🚀 Starting bridge injection...');
    
    /**
     * 注入脚本到页面上下文
     */
    function injectPageScript() {
        try {
            // 检查是否已注入
            if (document.getElementById('wupe-page-bridge')) {
                console.log('[BridgeInjector] Bridge already injected');
                return;
            }
            
            const script = document.createElement('script');
            script.id = 'wupe-page-bridge';
            script.src = chrome.runtime.getURL('js/page-context-bridge.js');
            
            // 注入到head或documentElement
            (document.head || document.documentElement).appendChild(script);
            
            console.log('[BridgeInjector] ✅ Bridge script injected');
            
            // 注入后移除script标签（代码已执行）
            script.onload = function() {
                console.log('[BridgeInjector] Bridge script loaded');
                // 不移除，保留用于调试
            };
            
            script.onerror = function(error) {
                console.error('[BridgeInjector] Failed to load bridge script:', error);
            };
            
        } catch (error) {
            console.error('[BridgeInjector] Injection failed:', error);
        }
    }
    
    /**
     * 监听来自Page Context的消息
     */
    function setupMessageListener() {
        window.addEventListener('message', function(event) {
            // 只处理来自同一窗口的消息
            if (event.source !== window) return;
            
            // 处理用户信息响应
            if (event.data.type === 'WUPE_USER_INFO_RESPONSE') {
                console.log('[BridgeInjector] 收到用户信息:', event.data.data);
                
                if (event.data.data && event.data.data.user && event.data.data.user !== '0000000000') {
                    // 设置全局变量
                    window.mEandMe = event.data.data;
                    window.mEandMe22 = event.data.data;
                    
                    console.log('[BridgeInjector] ✅ 用户信息已设置:', event.data.data.user);
                    
                    // 触发自定义事件通知其他模块
                    window.dispatchEvent(new CustomEvent('mEandMeUpdated', {
                        detail: { user: event.data.data }
                    }));
                    
                    // 触发WUPE就绪事件（如果还没触发）
                    if (!window.__WUPE_READY_FIRED__) {
                        window.__WUPE_READY_FIRED__ = true;
                        window.dispatchEvent(new CustomEvent('wupeUserReady', {
                            detail: { user: event.data.data }
                        }));
                    }
                } else {
                    console.log('[BridgeInjector] ⚠️ 收到无效用户信息或占位符');
                }
            }
            
            // 处理window.require状态响应
            if (event.data.type === 'WUPE_REQUIRE_STATUS') {
                console.log('[BridgeInjector] Require status:', {
                    hasRequire: event.data.hasRequire,
                    hasStore: event.data.hasStore
                });
            }
        });
        
        console.log('[BridgeInjector] ✅ Message listener setup');
    }
    
    /**
     * 请求用户信息
     */
    function requestUserInfo() {
        console.log('[BridgeInjector] 请求用户信息...');
        window.postMessage({
            type: 'WUPE_GET_USER_INFO',
            timestamp: Date.now()
        }, '*');
    }
    
    /**
     * 检查window.require状态
     */
    function checkRequireStatus() {
        window.postMessage({
            type: 'WUPE_CHECK_REQUIRE',
            timestamp: Date.now()
        }, '*');
    }
    
    // 暴露到全局，供调试使用
    window.WUPEBridge = {
        requestUserInfo: requestUserInfo,
        checkRequireStatus: checkRequireStatus
    };
    
    // 初始化流程
    function initialize() {
        console.log('[BridgeInjector] Initializing...');
        
        // 1. 设置消息监听器
        setupMessageListener();
        
        // 2. 等待DOM加载
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', function() {
                injectPageScript();
            });
        } else {
            // DOM已加载，立即注入
            injectPageScript();
        }
        
        // 3. 可以手动请求用户信息
        // requestUserInfo会由page-context-bridge自动发送，但也可以手动触发
        console.log('[BridgeInjector] 提示：可以使用 WUPEBridge.requestUserInfo() 手动请求用户信息');
    }
    
    // 启动
    initialize();
    
})();

