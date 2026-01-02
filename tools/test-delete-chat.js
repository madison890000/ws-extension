/**
 * 测试删除聊天功能
 * 用于调试自动删除群组聊天的问题
 */

(async function() {
    console.log('🧪 ========================================');
    console.log('🧪 测试删除聊天功能');
    console.log('🧪 ========================================');
    
    // 检查 WPP API 可用性
    console.log('\n📋 检查 WPP API:');
    console.log('  - WPP:', !!window.WPP);
    console.log('  - WPP.chat:', !!window.WPP?.chat);
    console.log('  - WPP.chat.delete:', !!window.WPP?.chat?.delete);
    console.log('  - WPP.chat.deleteChat:', !!window.WPP?.chat?.deleteChat);
    console.log('  - WPP.chat.clear:', !!window.WPP?.chat?.clear);
    
    // 列出所有 WPP.chat 的方法
    if (window.WPP?.chat) {
        console.log('\n📋 WPP.chat 可用方法:');
        Object.keys(window.WPP.chat)
            .filter(key => typeof window.WPP.chat[key] === 'function')
            .forEach(method => {
                console.log(`  - WPP.chat.${method}`);
            });
    }
    
    // 检查 WUPE API
    console.log('\n📋 检查 WUPE API:');
    console.log('  - WUPE:', !!window.WUPE);
    console.log('  - WUPE.chat:', !!window.WUPE?.chat);
    console.log('  - WUPE.chat.deleteChat:', !!window.WUPE?.chat?.deleteChat);
    console.log('  - WUPE.deleteChat:', !!window.WUPE?.deleteChat);
    
    // 检查 Store API
    console.log('\n📋 检查 Store API:');
    console.log('  - Store:', !!window.Store);
    console.log('  - Store.Chat:', !!window.Store?.Chat);
    console.log('  - Store.Cmd:', !!window.Store?.Cmd);
    console.log('  - Store.Cmd.deleteChat:', !!window.Store?.Cmd?.deleteChat);
    
    // 提供测试函数
    window.testDeleteChat = async function(chatId) {
        console.log('\n🧪 ========================================');
        console.log('🧪 测试删除聊天:', chatId);
        console.log('🧪 ========================================');
        
        if (!chatId) {
            console.error('❌ 请提供聊天ID');
            console.log('用法: testDeleteChat("123456789@g.us")');
            return;
        }
        
        const results = [];
        
        // 方法1: WPP.chat.delete
        try {
            console.log('\n🔧 方法1: WPP.chat.delete');
            if (window.WPP?.chat?.delete) {
                const result = await window.WPP.chat.delete(chatId);
                console.log('✅ 成功:', result);
                results.push({ method: 'WPP.chat.delete', success: true, result });
            } else {
                console.log('⏭️ API 不可用');
                results.push({ method: 'WPP.chat.delete', success: false, error: 'API不可用' });
            }
        } catch (error) {
            console.error('❌ 失败:', error.message);
            results.push({ method: 'WPP.chat.delete', success: false, error: error.message });
        }
        
        // 方法2: WPP.chat.deleteChat
        try {
            console.log('\n🔧 方法2: WPP.chat.deleteChat');
            if (window.WPP?.chat?.deleteChat) {
                const result = await window.WPP.chat.deleteChat(chatId);
                console.log('✅ 成功:', result);
                results.push({ method: 'WPP.chat.deleteChat', success: true, result });
            } else {
                console.log('⏭️ API 不可用');
                results.push({ method: 'WPP.chat.deleteChat', success: false, error: 'API不可用' });
            }
        } catch (error) {
            console.error('❌ 失败:', error.message);
            results.push({ method: 'WPP.chat.deleteChat', success: false, error: error.message });
        }
        
        // 方法3: WUPE.chat.deleteChat
        try {
            console.log('\n🔧 方法3: WUPE.chat.deleteChat');
            if (window.WUPE?.chat?.deleteChat) {
                const result = await window.WUPE.chat.deleteChat(chatId);
                console.log('✅ 成功:', result);
                results.push({ method: 'WUPE.chat.deleteChat', success: true, result });
            } else {
                console.log('⏭️ API 不可用');
                results.push({ method: 'WUPE.chat.deleteChat', success: false, error: 'API不可用' });
            }
        } catch (error) {
            console.error('❌ 失败:', error.message);
            results.push({ method: 'WUPE.chat.deleteChat', success: false, error: error.message });
        }
        
        // 方法4: WUPE.deleteChat
        try {
            console.log('\n🔧 方法4: WUPE.deleteChat');
            if (window.WUPE?.deleteChat) {
                const result = await window.WUPE.deleteChat(chatId);
                console.log('✅ 成功:', result);
                results.push({ method: 'WUPE.deleteChat', success: true, result });
            } else {
                console.log('⏭️ API 不可用');
                results.push({ method: 'WUPE.deleteChat', success: false, error: 'API不可用' });
            }
        } catch (error) {
            console.error('❌ 失败:', error.message);
            results.push({ method: 'WUPE.deleteChat', success: false, error: error.message });
        }
        
        // 方法5: Store.Cmd.deleteChat
        try {
            console.log('\n🔧 方法5: Store.Cmd.deleteChat');
            if (window.Store?.Cmd?.deleteChat && window.Store?.Chat) {
                const chat = await window.Store.Chat.find(chatId);
                if (chat) {
                    const result = await window.Store.Cmd.deleteChat(chat);
                    console.log('✅ 成功:', result);
                    results.push({ method: 'Store.Cmd.deleteChat', success: true, result });
                } else {
                    console.log('⏭️ 聊天未找到');
                    results.push({ method: 'Store.Cmd.deleteChat', success: false, error: '聊天未找到' });
                }
            } else {
                console.log('⏭️ API 不可用');
                results.push({ method: 'Store.Cmd.deleteChat', success: false, error: 'API不可用' });
            }
        } catch (error) {
            console.error('❌ 失败:', error.message);
            results.push({ method: 'Store.Cmd.deleteChat', success: false, error: error.message });
        }
        
        // 总结
        console.log('\n📊 ========================================');
        console.log('📊 测试结果总结:');
        console.log('📊 ========================================');
        results.forEach((r, i) => {
            console.log(`${i + 1}. ${r.method}: ${r.success ? '✅ 成功' : '❌ 失败'}`);
            if (!r.success) {
                console.log(`   错误: ${r.error}`);
            }
        });
        
        const successCount = results.filter(r => r.success).length;
        console.log(`\n总计: ${successCount}/${results.length} 个方法成功`);
        
        return results;
    };
    
    console.log('\n✅ 测试工具已加载');
    console.log('💡 使用方法:');
    console.log('  1. testDeleteChat("群组ID") - 测试删除指定聊天');
    console.log('  2. 示例: testDeleteChat("123456789@g.us")');
    console.log('\n💡 获取群组ID:');
    console.log('  - 打开群组聊天');
    console.log('  - 在控制台执行: WUPE.chat.getActiveChat().id._serialized');
    
})();
