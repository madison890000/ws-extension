/**
 * 自动删除群组聊天 - 诊断工具
 * 用于快速诊断和修复自动删除功能的问题
 */

(function() {
    console.log('🔍 ========================================');
    console.log('🔍 自动删除群组聊天 - 诊断工具');
    console.log('🔍 ========================================');
    
    const results = {
        settings: {},
        apis: {},
        handler: {},
        issues: [],
        recommendations: []
    };
    
    // 1. 检查设置
    console.log('\n📋 1. 检查功能设置...');
    results.settings.apagaexcluido = localStorage.getItem('apagaexcluido') === 'true';
    results.settings.apagaeusai = localStorage.getItem('apagaeusai') === 'true';
    
    console.log('  - 自动删除被踢出消息:', results.settings.apagaexcluido ? '✅ 已启用' : '❌ 未启用');
    console.log('  - 自动删除退群消息:', results.settings.apagaeusai ? '✅ 已启用' : '❌ 未启用');
    
    if (!results.settings.apagaexcluido && !results.settings.apagaeusai) {
        results.issues.push('两个功能都未启用');
        results.recommendations.push('执行: localStorage.setItem("apagaexcluido", "true")');
        results.recommendations.push('执行: localStorage.setItem("apagaeusai", "true")');
    }
    
    // 2. 检查API可用性
    console.log('\n📋 2. 检查删除API可用性...');
    results.apis.wppChatDelete = !!(window.WPP?.chat?.delete);
    results.apis.wppChatDeleteChat = !!(window.WPP?.chat?.deleteChat);
    results.apis.wupeChatDeleteChat = !!(window.WUPE?.chat?.deleteChat);
    results.apis.wupeDeleteChat = !!(window.WUPE?.deleteChat);
    results.apis.storeCmdDeleteChat = !!(window.Store?.Cmd?.deleteChat);
    
    console.log('  - WPP.chat.delete:', results.apis.wppChatDelete ? '✅ 可用' : '❌ 不可用');
    console.log('  - WPP.chat.deleteChat:', results.apis.wppChatDeleteChat ? '✅ 可用' : '❌ 不可用');
    console.log('  - WUPE.chat.deleteChat:', results.apis.wupeChatDeleteChat ? '✅ 可用' : '❌ 不可用');
    console.log('  - WUPE.deleteChat:', results.apis.wupeDeleteChat ? '✅ 可用' : '❌ 不可用');
    console.log('  - Store.Cmd.deleteChat:', results.apis.storeCmdDeleteChat ? '✅ 可用' : '❌ 不可用');
    
    const availableApis = Object.values(results.apis).filter(v => v).length;
    console.log(`\n  总计: ${availableApis}/5 个API可用`);
    
    if (availableApis === 0) {
        results.issues.push('没有可用的删除API');
        results.recommendations.push('刷新页面重新加载 WhatsApp Web');
        results.recommendations.push('检查是否安装了最新版本的扩展');
    }
    
    // 3. 检查事件处理器
    console.log('\n📋 3. 检查事件处理器状态...');
    results.handler.exists = !!(window.GroupEventsHandlerWAJS);
    results.handler.initialized = window.GroupEventsHandlerWAJS?.isInitialized || false;
    results.handler.wppReady = window.GroupEventsHandlerWAJS?.isWPPReady || false;
    results.handler.listenersCount = window.GroupEventsHandlerWAJS?.eventListeners?.length || 0;
    
    console.log('  - 处理器存在:', results.handler.exists ? '✅ 是' : '❌ 否');
    console.log('  - 已初始化:', results.handler.initialized ? '✅ 是' : '❌ 否');
    console.log('  - WPP就绪:', results.handler.wppReady ? '✅ 是' : '❌ 否');
    console.log('  - 监听器数量:', results.handler.listenersCount);
    
    if (!results.handler.exists) {
        results.issues.push('事件处理器不存在');
        results.recommendations.push('检查扩展是否正确加载');
        results.recommendations.push('刷新页面重新加载扩展');
    } else if (!results.handler.initialized) {
        results.issues.push('事件处理器未初始化');
        results.recommendations.push('执行: await window.GroupEventsHandlerWAJS.init()');
    } else if (results.handler.listenersCount === 0) {
        results.issues.push('没有注册事件监听器');
        results.recommendations.push('重新初始化事件处理器');
    }
    
    // 4. 检查当前用户信息
    console.log('\n📋 4. 检查当前用户信息...');
    if (results.handler.exists) {
        results.handler.currentUserId = window.GroupEventsHandlerWAJS.currentUserId;
        results.handler.currentUserNumber = window.GroupEventsHandlerWAJS.currentUserNumber;
        results.handler.currentLidUser = window.GroupEventsHandlerWAJS.currentLidUser;
        
        console.log('  - 用户ID:', results.handler.currentUserId || '❌ 未获取');
        console.log('  - 用户号码:', results.handler.currentUserNumber || '❌ 未获取');
        console.log('  - LID用户:', results.handler.currentLidUser ? '✅ 已获取' : '❌ 未获取');
        
        if (!results.handler.currentUserId && !results.handler.currentLidUser) {
            results.issues.push('无法获取当前用户信息');
            results.recommendations.push('重新初始化事件处理器');
        }
    }
    
    // 5. 生成诊断报告
    console.log('\n📊 ========================================');
    console.log('📊 诊断报告');
    console.log('📊 ========================================');
    
    if (results.issues.length === 0) {
        console.log('✅ 未发现问题，功能应该正常工作');
    } else {
        console.log('❌ 发现以下问题:');
        results.issues.forEach((issue, i) => {
            console.log(`  ${i + 1}. ${issue}`);
        });
        
        console.log('\n💡 建议修复步骤:');
        results.recommendations.forEach((rec, i) => {
            console.log(`  ${i + 1}. ${rec}`);
        });
    }
    
    // 6. 提供快速修复函数
    window.quickFixAutoDelete = async function() {
        console.log('\n🔧 ========================================');
        console.log('🔧 执行快速修复...');
        console.log('🔧 ========================================');
        
        try {
            // 步骤1: 启用功能
            console.log('\n1️⃣ 启用功能...');
            localStorage.setItem('apagaexcluido', 'true');
            localStorage.setItem('apagaeusai', 'true');
            console.log('✅ 功能已启用');
            
            // 步骤2: 重新初始化事件处理器
            if (window.GroupEventsHandlerWAJS) {
                console.log('\n2️⃣ 重新初始化事件处理器...');
                
                // 先销毁
                if (window.GroupEventsHandlerWAJS.isInitialized) {
                    await window.GroupEventsHandlerWAJS.destroy();
                    console.log('✅ 已销毁旧的处理器');
                }
                
                // 再初始化
                await window.GroupEventsHandlerWAJS.init();
                console.log('✅ 事件处理器已重新初始化');
                
                // 检查状态
                console.log('\n3️⃣ 检查状态...');
                const stats = window.GroupEventsHandlerWAJS.getStats();
                console.log('  - 已初始化:', stats.isInitialized);
                console.log('  - WPP就绪:', stats.isWPPReady);
                console.log('  - 监听器数量:', stats.eventListenersCount);
                console.log('  - 自动删除被踢出:', stats.settings.apagaexcluido);
                console.log('  - 自动删除退群:', stats.settings.apagaeusai);
                
                if (stats.isInitialized && stats.eventListenersCount > 0) {
                    console.log('\n✅ ========================================');
                    console.log('✅ 快速修复完成！功能应该正常工作了');
                    console.log('✅ ========================================');
                    console.log('\n💡 测试方法:');
                    console.log('  1. 让另一个管理员将你踢出测试群组');
                    console.log('  2. 或者主动退出一个测试群组');
                    console.log('  3. 观察群组是否在3.5秒后自动消失');
                    return true;
                } else {
                    throw new Error('初始化后状态异常');
                }
            } else {
                throw new Error('事件处理器不存在');
            }
            
        } catch (error) {
            console.error('\n❌ ========================================');
            console.error('❌ 快速修复失败:', error.message);
            console.error('❌ ========================================');
            console.error('\n💡 建议:');
            console.error('  1. 刷新页面: location.reload()');
            console.error('  2. 检查扩展是否正确安装');
            console.error('  3. 查看控制台是否有其他错误');
            return false;
        }
    };
    
    // 7. 提供测试函数
    window.testAutoDeleteNow = async function(chatId) {
        console.log('\n🧪 ========================================');
        console.log('🧪 立即测试自动删除功能');
        console.log('🧪 ========================================');
        
        if (!chatId) {
            console.log('❌ 请提供聊天ID');
            console.log('💡 用法: testAutoDeleteNow("123456789@g.us")');
            console.log('💡 获取当前聊天ID: WUPE.chat.getActiveChat().id._serialized');
            return;
        }
        
        try {
            // 获取群组名称
            let groupName = '未知群组';
            try {
                if (window.WPP?.chat?.get) {
                    const chat = await window.WPP.chat.get(chatId);
                    groupName = chat?.name || chat?.formattedTitle || '未知群组';
                }
            } catch (e) {
                console.warn('获取群组名称失败:', e.message);
            }
            
            console.log('群组名称:', groupName);
            console.log('群组ID:', chatId);
            
            // 调用删除方法
            if (window.GroupEventsHandlerWAJS?.deleteChat) {
                console.log('\n开始删除...');
                await window.GroupEventsHandlerWAJS.deleteChat(chatId);
                console.log('\n✅ 删除成功！');
                console.log('💡 检查聊天列表，该群组应该已经消失');
                return true;
            } else {
                throw new Error('deleteChat 方法不可用');
            }
            
        } catch (error) {
            console.error('\n❌ 测试失败:', error.message);
            console.error('💡 请先执行: quickFixAutoDelete()');
            return false;
        }
    };
    
    console.log('\n✅ 诊断工具已加载');
    console.log('\n💡 可用命令:');
    console.log('  1. quickFixAutoDelete() - 快速修复所有问题');
    console.log('  2. testAutoDeleteNow("群组ID") - 立即测试删除功能');
    console.log('  3. 示例: testAutoDeleteNow(WUPE.chat.getActiveChat().id._serialized)');
    
    return results;
})();
