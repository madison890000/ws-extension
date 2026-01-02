/**
 * 测试被踢出自动删除功能
 * 在浏览器控制台运行此脚本
 */

(async function testKickAutoDelete() {
    console.log('========================================');
    console.log('🧪 测试被踢出自动删除功能 v1.1.0');
    console.log('========================================');
    
    // 1. 检查功能状态
    console.log('\n📋 1. 检查功能状态:');
    const apagaexcluido = localStorage.getItem('apagaexcluido') === 'true';
    const apagaeusai = localStorage.getItem('apagaeusai') === 'true';
    console.log('  - 自动删除被踢出消息:', apagaexcluido ? '✅ 已启用' : '❌ 未启用');
    console.log('  - 自动删除退群消息:', apagaeusai ? '✅ 已启用' : '❌ 未启用');
    
    // 2. 检查事件处理器
    console.log('\n📋 2. 检查事件处理器:');
    if (window.GroupEventsHandlerWAJS) {
        const stats = window.GroupEventsHandlerWAJS.getStats();
        console.log('  - 已初始化:', stats.isInitialized ? '✅' : '❌');
        console.log('  - WPP就绪:', stats.isWPPReady ? '✅' : '❌');
        console.log('  - 监听器数量:', stats.eventListenersCount);
        console.log('  - 待处理删除:', stats.pendingDeletionsCount);
        console.log('  - 已处理踢出消息:', stats.processedKickMessagesCount);
        console.log('  - 版本:', stats.version);
    } else {
        console.log('  ❌ GroupEventsHandlerWAJS 未加载');
    }
    
    // 3. 检查 API 可用性
    console.log('\n📋 3. 检查 API 可用性:');
    console.log('  - WPP:', !!window.WPP);
    console.log('  - WPP.ev:', !!window.WPP?.ev);
    console.log('  - WPP.whatsapp.MsgStore:', !!window.WPP?.whatsapp?.MsgStore);
    console.log('  - WPP.chat.delete:', !!window.WPP?.chat?.delete);
    console.log('  - Store.Msg:', !!window.Store?.Msg);
    
    // 4. 启用功能（如果未启用）
    console.log('\n📋 4. 功能控制:');
    if (!apagaexcluido) {
        console.log('  💡 要启用自动删除被踢出消息，运行:');
        console.log('     localStorage.setItem("apagaexcluido", "true")');
    }
    if (!apagaeusai) {
        console.log('  💡 要启用自动删除退群消息，运行:');
        console.log('     localStorage.setItem("apagaeusai", "true")');
    }
    
    // 5. 模拟测试
    console.log('\n📋 5. 模拟测试:');
    console.log('  💡 要模拟被踢出消息，运行:');
    console.log('     window.testKickNotification("群组ID")');
    
    // 提供模拟测试函数
    window.testKickNotification = async function(chatId) {
        if (!chatId) {
            console.log('用法: testKickNotification("群组ID")');
            console.log('例如: testKickNotification("123456789@g.us")');
            return;
        }
        
        console.log('🧪 模拟被踢出通知:', chatId);
        
        if (window.GroupEventsHandlerWAJS) {
            // 模拟被踢出消息
            const mockMsg = {
                id: { _serialized: 'test_' + Date.now() },
                type: 'gp2',
                subtype: 'remove',
                chatId: { _serialized: chatId },
                from: { _serialized: chatId }
            };
            
            window.GroupEventsHandlerWAJS.handleGroupNotificationMessage(mockMsg);
            console.log('✅ 已触发模拟被踢出通知');
        } else {
            console.log('❌ GroupEventsHandlerWAJS 未加载');
        }
    };
    
    // 6. 快速启用/禁用
    window.enableKickAutoDelete = function() {
        localStorage.setItem('apagaexcluido', 'true');
        console.log('✅ 已启用自动删除被踢出消息');
    };
    
    window.disableKickAutoDelete = function() {
        localStorage.setItem('apagaexcluido', 'false');
        console.log('✅ 已禁用自动删除被踢出消息');
    };
    
    console.log('\n========================================');
    console.log('💡 可用命令:');
    console.log('  - enableKickAutoDelete()  - 启用功能');
    console.log('  - disableKickAutoDelete() - 禁用功能');
    console.log('  - testKickNotification("群组ID") - 模拟测试');
    console.log('========================================');
    
})();
