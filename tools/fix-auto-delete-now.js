/**
 * 自动删除群组聊天 - 立即修复工具
 * 一键诊断并修复自动删除功能
 */

(async function() {
    console.log('🔧 ========================================');
    console.log('🔧 自动删除群组聊天 - 立即修复');
    console.log('🔧 ========================================');
    
    // 步骤1: 检查功能状态
    console.log('\n📋 步骤1: 检查功能状态...');
    const apagaexcluido = localStorage.getItem('apagaexcluido') === 'true';
    const apagaeusai = localStorage.getItem('apagaeusai') === 'true';
    
    console.log('  - 自动删除被踢出消息:', apagaexcluido ? '✅ 已启用' : '❌ 未启用');
    console.log('  - 自动删除退群消息:', apagaeusai ? '✅ 已启用' : '❌ 未启用');
    
    if (!apagaexcluido && !apagaeusai) {
        console.log('\n⚠️ 两个功能都未启用，正在启用...');
        localStorage.setItem('apagaexcluido', 'true');
        localStorage.setItem('apagaeusai', 'true');
        console.log('✅ 功能已启用');
    }
    
    // 步骤2: 检查事件处理器
    console.log('\n📋 步骤2: 检查事件处理器...');
    if (!window.GroupEventsHandlerWAJS) {
        console.error('❌ 事件处理器不存在！');
        console.error('💡 请刷新页面: location.reload()');
        return;
    }
    
    console.log('  - 处理器存在: ✅');
    console.log('  - 已初始化:', window.GroupEventsHandlerWAJS.isInitialized ? '✅' : '❌');
    console.log('  - WPP就绪:', window.GroupEventsHandlerWAJS.isWPPReady ? '✅' : '❌');
    console.log('  - 监听器数量:', window.GroupEventsHandlerWAJS.eventListeners?.length || 0);
    
    // 步骤3: 检查删除API
    console.log('\n📋 步骤3: 检查删除API可用性...');
    const apis = {
        'WPP.chat.delete': !!(window.WPP?.chat?.delete),
        'WPP.chat.deleteChat': !!(window.WPP?.chat?.deleteChat),
        'WUPE.chat.deleteChat': !!(window.WUPE?.chat?.deleteChat),
        'WUPE.deleteChat': !!(window.WUPE?.deleteChat),
        'Store.Cmd.deleteChat': !!(window.Store?.Cmd?.deleteChat)
    };
    
    let availableCount = 0;
    for (const [api, available] of Object.entries(apis)) {
        console.log(`  - ${api}:`, available ? '✅ 可用' : '❌ 不可用');
        if (available) availableCount++;
    }
    
    console.log(`\n  总计: ${availableCount}/5 个API可用`);
    
    if (availableCount === 0) {
        console.error('❌ 没有可用的删除API！');
        console.error('💡 请刷新页面: location.reload()');
        return;
    }
    
    // 步骤4: 重新初始化事件处理器
    console.log('\n📋 步骤4: 重新初始化事件处理器...');
    try {
        if (window.GroupEventsHandlerWAJS.isInitialized) {
            console.log('  - 销毁旧的处理器...');
            await window.GroupEventsHandlerWAJS.destroy();
            console.log('  ✅ 已销毁');
        }
        
        console.log('  - 重新初始化...');
        await window.GroupEventsHandlerWAJS.init();
        console.log('  ✅ 初始化完成');
        
        // 验证初始化结果
        const stats = window.GroupEventsHandlerWAJS.getStats();
        console.log('\n  验证结果:');
        console.log('    - 已初始化:', stats.isInitialized ? '✅' : '❌');
        console.log('    - WPP就绪:', stats.isWPPReady ? '✅' : '❌');
        console.log('    - 监听器数量:', stats.eventListenersCount);
        console.log('    - 自动删除被踢出:', stats.settings.apagaexcluido ? '✅' : '❌');
        console.log('    - 自动删除退群:', stats.settings.apagaeusai ? '✅' : '❌');
        
        if (!stats.isInitialized || stats.eventListenersCount === 0) {
            throw new Error('初始化后状态异常');
        }
        
    } catch (error) {
        console.error('❌ 初始化失败:', error.message);
        console.error('💡 请刷新页面后重试: location.reload()');
        return;
    }
    
    // 步骤5: 提供测试函数
    console.log('\n✅ ========================================');
    console.log('✅ 修复完成！');
    console.log('✅ ========================================');
    
    console.log('\n🧪 测试方法:');
    console.log('  方法1: 真实场景测试');
    console.log('    - 让另一个管理员将你踢出测试群组');
    console.log('    - 或者主动退出一个测试群组');
    console.log('    - 观察群组是否在3.5秒后自动消失');
    
    console.log('\n  方法2: 手动测试删除');
    console.log('    1. 打开一个群组聊天');
    console.log('    2. 执行: testDeleteNow()');
    
    // 提供快速测试函数
    window.testDeleteNow = async function() {
        console.log('\n🧪 ========================================');
        console.log('🧪 测试删除当前聊天');
        console.log('🧪 ========================================');
        
        try {
            // 获取当前聊天
            let chatId = null;
            let chatName = '未知';
            
            if (window.WUPE?.chat?.getActiveChat) {
                const activeChat = window.WUPE.chat.getActiveChat();
                chatId = activeChat?.id?._serialized || activeChat?.id;
                chatName = activeChat?.name || activeChat?.formattedTitle || '未知';
            } else if (window.WPP?.chat?.getActiveChat) {
                const activeChat = await window.WPP.chat.getActiveChat();
                chatId = activeChat?.id?._serialized || activeChat?.id;
                chatName = activeChat?.name || activeChat?.formattedTitle || '未知';
            }
            
            if (!chatId) {
                console.error('❌ 无法获取当前聊天ID');
                console.error('💡 请先打开一个群组聊天');
                return;
            }
            
            console.log('聊天名称:', chatName);
            console.log('聊天ID:', chatId);
            
            // 确认删除
            if (!confirm(`确定要删除聊天 "${chatName}" 吗？\n\n这将立即删除该聊天，无法撤销！`)) {
                console.log('❌ 用户取消了删除');
                return;
            }
            
            console.log('\n开始删除...');
            await window.GroupEventsHandlerWAJS.deleteChat(chatId);
            console.log('\n✅ 删除成功！');
            console.log('💡 检查聊天列表，该聊天应该已经消失');
            
        } catch (error) {
            console.error('\n❌ 测试失败:', error.message);
            console.error('💡 查看上面的详细日志');
        }
    };
    
    // 提供监控函数
    window.monitorAutoDelete = function() {
        console.log('\n👁️ ========================================');
        console.log('👁️ 开始监控自动删除事件');
        console.log('👁️ ========================================');
        console.log('💡 现在可以测试被踢出或退出群组');
        console.log('💡 所有相关日志都会显示在控制台');
        console.log('💡 执行 stopMonitor() 停止监控');
        
        // 保存原始方法
        const originalDeleteChat = window.GroupEventsHandlerWAJS.deleteChat.bind(window.GroupEventsHandlerWAJS);
        const originalHandleRemoved = window.GroupEventsHandlerWAJS.handleCurrentUserRemoved.bind(window.GroupEventsHandlerWAJS);
        const originalHandleLeft = window.GroupEventsHandlerWAJS.handleCurrentUserLeft.bind(window.GroupEventsHandlerWAJS);
        
        // 包装方法以添加额外日志
        window.GroupEventsHandlerWAJS.deleteChat = async function(chatId) {
            console.log('🔔 [MONITOR] deleteChat 被调用:', chatId);
            try {
                const result = await originalDeleteChat(chatId);
                console.log('🔔 [MONITOR] deleteChat 成功');
                return result;
            } catch (error) {
                console.error('🔔 [MONITOR] deleteChat 失败:', error.message);
                throw error;
            }
        };
        
        window.GroupEventsHandlerWAJS.handleCurrentUserRemoved = async function(data) {
            console.log('🔔 [MONITOR] handleCurrentUserRemoved 被调用:', data);
            return await originalHandleRemoved(data);
        };
        
        window.GroupEventsHandlerWAJS.handleCurrentUserLeft = async function(data) {
            console.log('🔔 [MONITOR] handleCurrentUserLeft 被调用:', data);
            return await originalHandleLeft(data);
        };
        
        // 提供停止监控函数
        window.stopMonitor = function() {
            console.log('👁️ 停止监控');
            window.GroupEventsHandlerWAJS.deleteChat = originalDeleteChat;
            window.GroupEventsHandlerWAJS.handleCurrentUserRemoved = originalHandleRemoved;
            window.GroupEventsHandlerWAJS.handleCurrentUserLeft = originalHandleLeft;
        };
    };
    
    console.log('\n💡 可用命令:');
    console.log('  - testDeleteNow() - 测试删除当前聊天');
    console.log('  - monitorAutoDelete() - 开启监控模式');
    console.log('  - stopMonitor() - 停止监控');
    
})();
