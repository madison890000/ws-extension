/**
 * WA-JS 桥接器辅助函数
 * 提供全局的 WA-JS API 调用方法
 */

(function(window) {
    'use strict';
    
    // 请求计数器
    let requestCounter = 0;
    
    /**
     * 通过页面上下文桥接器调用 WA-JS API
     * @param {string} method - API方法名
     * @param {object} params - 参数
     * @param {number} timeout - 超时时间(ms)
     * @returns {Promise<any>} - API调用结果
     */
    window.callWaJsApi = function(method, params, timeout = 15000) {
        return new Promise((resolve, reject) => {
            const requestId = `wajs_${Date.now()}_${++requestCounter}`;
            
            console.log('[WA-JS-Helper] 📤 调用 WA-JS API:', {
                requestId,
                method,
                params
            });
            
            // 设置超时
            const timeoutId = setTimeout(() => {
                cleanup();
                reject(new Error(`WA-JS API 调用超时 (${timeout}ms)`));
            }, timeout);
            
            // 监听响应
            const responseHandler = function(event) {
                if (event.detail.requestId !== requestId) {
                    return; // 不是我们的响应
                }
                
                cleanup();
                
                if (event.detail.success) {
                    console.log('[WA-JS-Helper] ✅ WA-JS API 调用成功:', event.detail.result);
                    resolve(event.detail.result);
                } else {
                    console.error('[WA-JS-Helper] ❌ WA-JS API 调用失败:', event.detail.error);
                    reject(new Error(event.detail.error));
                }
            };
            
            // 清理函数
            const cleanup = () => {
                clearTimeout(timeoutId);
                window.removeEventListener('WaJsApiResponse', responseHandler);
            };
            
            // 注册响应监听器
            window.addEventListener('WaJsApiResponse', responseHandler);
            
            // 发送请求
            window.dispatchEvent(new CustomEvent('WaJsApiRequest', {
                detail: {
                    requestId: requestId,
                    method: method,
                    params: params
                }
            }));
        });
    };
    
    /**
     * 检查 WA-JS 是否就绪
     * @returns {Promise<boolean>}
     */
    window.checkWaJsReady = async function() {
        try {
            const status = await window.callWaJsApi('getStatus', {}, 3000);
            return status.ready === true;
        } catch (error) {
            console.warn('[WA-JS-Helper] WA-JS 状态检查失败:', error.message);
            return false;
        }
    };
    
    /**
     * 等待 WA-JS 就绪
     * @param {number} maxWaitTime - 最大等待时间(ms)
     * @returns {Promise<boolean>}
     */
    window.waitForWaJsReady = async function(maxWaitTime = 30000) {
        const startTime = Date.now();
        
        while (Date.now() - startTime < maxWaitTime) {
            const isReady = await window.checkWaJsReady();
            if (isReady) {
                console.log('[WA-JS-Helper] ✅ WA-JS 已就绪');
                return true;
            }
            
            // 等待 1 秒后重试
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
        console.error('[WA-JS-Helper] ❌ WA-JS 等待超时');
        return false;
    };
    
    console.log('[WA-JS-Helper] ✅ WA-JS 辅助函数已加载');
    console.log('[WA-JS-Helper] 💡 使用 callWaJsApi(method, params) 调用 WA-JS API');
    
})(window);

