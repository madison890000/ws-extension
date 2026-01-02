/**
 * 存储桥接器 - Content Script 端
 * 运行在 Content Script 上下文，提供 chrome.storage 访问
 * 
 * @version 1.0.0
 */

(function() {
    'use strict';

    console.log('🌉 [StorageBridge] Content Script 端已加载');

    // 监听来自页面的存储请求
    window.addEventListener('message', async (event) => {
        // 只处理来自同源的消息
        if (event.source !== window) return;
        
        // 只处理存储请求
        if (!event.data || event.data.type !== 'AUTOMATION_STORAGE_REQUEST') return;

        const { requestId, action, key, value, data } = event.data;

        try {
            let result = null;

            switch (action) {
                case 'get':
                    result = await new Promise(resolve => {
                        chrome.storage.local.get(key, resolve);
                    });
                    break;

                case 'set':
                    await new Promise(resolve => {
                        chrome.storage.local.set({ [key]: value }, resolve);
                    });
                    result = { success: true };
                    break;

                case 'remove':
                    await new Promise(resolve => {
                        chrome.storage.local.remove(key, resolve);
                    });
                    result = { success: true };
                    break;

                case 'clear':
                    await new Promise(resolve => {
                        chrome.storage.local.clear(resolve);
                    });
                    result = { success: true };
                    break;

                default:
                    throw new Error(`Unknown action: ${action}`);
            }

            // 发送响应
            window.postMessage({
                type: 'AUTOMATION_STORAGE_RESPONSE',
                requestId: requestId,
                success: true,
                result: result
            }, '*');

        } catch (error) {
            // 发送错误响应
            window.postMessage({
                type: 'AUTOMATION_STORAGE_RESPONSE',
                requestId: requestId,
                success: false,
                error: error.message
            }, '*');
        }
    });

    console.log('✅ [StorageBridge] Content Script 端已就绪');
})();

