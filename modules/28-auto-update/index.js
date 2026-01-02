/**
 * Auto Update Module Entry Point
 * 自动更新模块入口
 * 
 * _需求: 4.1, 4.2, 4.3, 4.4, 6.1, 6.2, 6.3_
 */

(function() {
    'use strict';

    console.log('[AutoUpdate] Module loading...');

    /**
     * 初始化模块
     */
    function init() {
        // 确保依赖已加载
        if (typeof window.AutoUpdateLocales === 'undefined' ||
            typeof window.AutoUpdateCore === 'undefined' ||
            typeof window.AutoUpdateUI === 'undefined') {
            console.warn('[AutoUpdate] Dependencies not loaded, retrying...');
            setTimeout(init, 500);
            return;
        }

        // 初始化 UI
        window.AutoUpdateUI.init();

        // 注册到全局模块系统
        if (typeof window.WUP_MODULES === 'undefined') {
            window.WUP_MODULES = {};
        }
        
        window.WUP_MODULES.autoUpdate = {
            name: 'Auto Update',
            version: '1.0.0',
            locales: window.AutoUpdateLocales,
            core: window.AutoUpdateCore,
            ui: window.AutoUpdateUI,
            
            // 获取菜单项 HTML
            getMenuItemHTML: () => window.AutoUpdateUI.createMenuItem(),
            
            // 检查更新
            checkForUpdate: () => window.AutoUpdateCore.checkForUpdate(),
            
            // 获取状态
            getStatus: () => window.AutoUpdateCore.getUpdateStatus()
        };

        console.log('[AutoUpdate] Module initialized successfully');
    }

    // 页面加载完成后初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
