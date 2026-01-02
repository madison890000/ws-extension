/**
 * 群组事件处理器启动脚本
 * 
 * 此脚本应该在 mainscript.js 中被调用
 * 或者作为独立的 content script 在 manifest.json 中引用
 * 
 * @version 1.0.0
 */

(function() {
    'use strict';
    
    console.log('[InitGroupEvents] 🚀 准备初始化群组事件处理器...');
    
    /**
     * 启动群组事件处理器
     * 脚本运行在页面上下文，waitForWPP 会自动等待就绪，无需固定延迟
     */
    function startGroupEventsHandler() {
        // 短暂延迟确保基础脚本加载完成
        const STARTUP_DELAY = 2000; // 2秒足够
        
        setTimeout(async () => {
            try {
                // 检查处理器是否已加载
                if (!window.GroupEventsHandlerWAJS) {
                    console.error('[InitGroupEvents] ❌ GroupEventsHandlerWAJS 未找到');
                    console.log('[InitGroupEvents] 💡 请确保在 manifest.json 中正确引用了 group-events-handler-wajs.js');
                    return;
                }
                
                // 检查是否已经初始化
                if (window.GroupEventsHandlerWAJS.isInitialized) {
                    console.log('[InitGroupEvents] ⏭️ 处理器已经初始化，跳过');
                    return;
                }
                
                console.log('[InitGroupEvents] 🎯 开始初始化群组事件处理器...');
                
                // 初始化处理器
                await window.GroupEventsHandlerWAJS.init();
                
                console.log('[InitGroupEvents] ✅ 群组事件处理器初始化成功！');
                
                // 打印统计信息
                const stats = window.GroupEventsHandlerWAJS.getStats();
                console.log('[InitGroupEvents] 📊 当前状态:', stats);
                
                // 打印功能状态
                console.log('[InitGroupEvents] 🎛️ 功能状态:');
                console.log('  - 自动删除被踢出消息:', stats.settings.apagaexcluido ? '✅ 已启用' : '❌ 未启用');
                console.log('  - 自动删除退群消息:', stats.settings.apagaeusai ? '✅ 已启用' : '❌ 未启用');
                console.log('  - 自动加入群组链接:', stats.settings.entralinksgrupos ? '✅ 已启用' : '❌ 未启用');
                
                // 暴露快捷控制方法
                window.toggleGroupAutoDelete = function() {
                    const current = localStorage.getItem('apagaexcluido') === 'true';
                    localStorage.setItem('apagaexcluido', (!current).toString());
                    console.log('自动删除被踢出消息:', !current ? '✅ 已启用' : '❌ 已禁用');
                };
                
                window.toggleGroupAutoLeave = function() {
                    const current = localStorage.getItem('apagaeusai') === 'true';
                    localStorage.setItem('apagaeusai', (!current).toString());
                    console.log('自动删除退群消息:', !current ? '✅ 已启用' : '❌ 已禁用');
                };
                
                window.toggleGroupAutoJoin = function() {
                    const current = localStorage.getItem('entralinksgrupos') === 'true';
                    localStorage.setItem('entralinksgrupos', (!current).toString());
                    console.log('自动加入群组链接:', !current ? '✅ 已启用' : '❌ 已禁用');
                };
                
                console.log('[InitGroupEvents] 💡 提示: 使用以下命令快速切换功能:');
                console.log('  - toggleGroupAutoDelete() - 切换自动删除被踢出消息');
                console.log('  - toggleGroupAutoLeave() - 切换自动删除退群消息');
                console.log('  - toggleGroupAutoJoin() - 切换自动加入群组');
                
            } catch (error) {
                console.error('[InitGroupEvents] ❌ 初始化失败:', error);
                console.error('[InitGroupEvents] 错误详情:', error.stack);
            }
        }, STARTUP_DELAY);
        
        console.log(`[InitGroupEvents] ⏳ 已安排在 ${STARTUP_DELAY}ms 后启动处理器`);
    }
    
    /**
     * 页面加载完成后启动
     */
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startGroupEventsHandler);
    } else {
        // DOM 已经加载完成，直接启动
        startGroupEventsHandler();
    }
    
    console.log('[InitGroupEvents] ✅ 启动脚本已加载');
    
})();

