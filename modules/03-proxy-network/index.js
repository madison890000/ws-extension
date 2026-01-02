/**
 * 代理网络模块 - 主入口
 */

(function() {
    'use strict';

    // 初始化模块
    AsyncUtils.waitForCondition(() => {
        return window.ProxyNetworkLocales && 
               window.ProxyNetworkCore && 
               window.ProxyNetworkUI && 
               window.ProxyNetworkIntegration;
    }).then(() => {
        
        try {
            // 初始化核心功能
            window.ProxyNetworkCore.init();
            
            // 初始化UI
            window.ProxyNetworkUI.init();
            
            // 初始化集成
            window.ProxyNetworkIntegration.init();
            
            // 暴露全局接口
            window.ProxyNetwork = {
                // 核心方法
                connect: (ip) => window.ProxyNetworkCore.connectProxy(ip),
                disconnect: () => window.ProxyNetworkCore.disconnectProxy(),
                getStatus: () => window.ProxyNetworkCore.getStatus(),
                refresh: () => window.ProxyNetworkCore.refresh(),
                checkIP: () => window.ProxyNetworkCore.checkCurrentIP(),
                
                // UI方法
                show: () => window.ProxyNetworkUI.showModal(),
                hide: () => window.ProxyNetworkUI.hideModal(),
                
                // 调试方法
                debug: () => {
                    console.log('=== 代理网络模块状态 ===');
                    console.log('核心模块:', window.ProxyNetworkCore ? '✅' : '❌');
                    console.log('UI模块:', window.ProxyNetworkUI ? '✅' : '❌');
                    console.log('集成模块:', window.ProxyNetworkIntegration ? '✅' : '❌');
                    console.log('当前状态:', window.ProxyNetworkCore ? window.ProxyNetworkCore.getStatus() : 'N/A');
                    console.log('Bootstrap:', typeof bootstrap !== 'undefined' ? '✅' : '❌');
                    console.log('jQuery:', typeof $ !== 'undefined' ? '✅' : '❌');
                    console.log('SweetAlert2:', typeof Swal !== 'undefined' ? '✅' : '❌');
                    return window.ProxyNetworkCore ? window.ProxyNetworkCore.getStatus() : null;
                }
            };
            
            console.log("✅ 代理网络模块初始化完成");
            
            // 触发模块就绪事件
            const event = new CustomEvent('proxyNetworkReady');
            window.dispatchEvent(event);
            
        } catch (error) {
            console.error("代理网络模块初始化失败:", error);
        }
    }).catch(error => {
        console.error("代理网络模块依赖加载超时:", error);
    });

})();

