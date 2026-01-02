/**
 * 群组自动删除功能测试脚本 v2.0
 * 
 * 在 WhatsApp Web 控制台中运行此脚本来测试功能
 */

(function() {
    console.log('========================================');
    console.log('🧪 群组自动删除功能测试 v2.0');
    console.log('========================================');
    
    // 1. 检查模块是否加载
    console.log('\n📋 1. 检查模块加载状态:');
    if (window.GroupAutoDelete) {
        console.log('  ✅ GroupAutoDelete 模块已加载');
        const stats = window.GroupAutoDelete.getStats();
        console.log('  - 已初始化:', stats.isInitialized ? '✅' : '❌');
        console.log('  - 当前用户ID:', stats.currentUserId || '未知');
        console.log('  - 当前用户号码:', stats.currentUserNumber || '未知');
        console.log('  - 版本:', stats.version);
    } else {
        console.log('  ❌ GroupAutoDelete 模块未加载');
        console.log('  💡 请确保扩展已正确安装并刷新页面');
    }
    
    // 2. 检查功能设置
    console.log('\n📋 2. 检查功能设置:');
    const apagaexcluido = localStorage.getItem('apagaexcluido') === 'true';
    const apagaeusai = localStorage.getItem('apagaeusai') === 'true';
    console.log('  - 自动删除被踢出聊天:', apagaexcluido ? '✅ 已启用' : '❌ 未启用');
    console.log('  - 自动删除退出聊天:', apagaeusai ? '✅ 已启用' : '❌ 未启用');
    
    // 3. 检查 WPP API
    console.log('\n📋 3. 检查 WPP API:');
    console.log('  - WPP:', !!window.WPP ? '✅' : '❌');
    console.log('  - WPP.on:', typeof window.WPP?.on === 'function' ? '✅' : '❌');
    console.log('  - WPP.chat.delete:', typeof window.WPP?.chat?.delete === 'function' ? '✅' : '❌');
    console.log('  - WPP.isReady:', window.WPP?.isReady ? '✅' : '❌');
    
    // 4. 提供快捷命令
    console.log('\n📋 4. 可用命令:');
    console.log('  - enableGroupAutoDelete() - 启用功能');
    console.log('  - disableGroupAutoDelete() - 禁用功能');
    console.log('  - window.GroupAutoDelete.getStats() - 查看状态');
    console.log('  - window.GroupAutoDelete.init() - 手动初始化');
    
    // 5. 如果功能未启用，提供启用选项
    if (!apagaexcluido || !apagaeusai) {
        console.log('\n⚠️ 功能未完全启用！');
        console.log('运行以下命令启用:');
        console.log('  enableGroupAutoDelete()');
    }
    
    // 6. 如果模块未初始化，尝试初始化
    if (window.GroupAutoDelete && !window.GroupAutoDelete.isInitialized) {
        console.log('\n🔄 模块未初始化，尝试初始化...');
        window.GroupAutoDelete.init().then(() => {
            console.log('✅ 初始化完成');
            window.GroupAutoDelete.printStatus();
        }).catch(err => {
            console.error('❌ 初始化失败:', err);
        });
    }
    
    // 7. 监听测试
    console.log('\n📋 5. 设置测试监听器...');
    if (window.WPP && window.WPP.on) {
        window.WPP.on('group.participant_changed', (event) => {
            console.log('\n🔔 ========================================');
            console.log('🔔 [测试监听器] 群组成员变动事件!');
            console.log('🔔 事件数据:', JSON.stringify(event, null, 2));
            console.log('🔔 ========================================');
        });
        console.log('  ✅ 测试监听器已设置');
    } else {
        console.log('  ❌ 无法设置测试监听器 (WPP.on 不可用)');
    }
    
    console.log('\n========================================');
    console.log('💡 测试步骤:');
    console.log('1. 运行 enableGroupAutoDelete() 启用功能');
    console.log('2. 让别人把你踢出一个群组');
    console.log('3. 观察控制台输出');
    console.log('4. 聊天应该在3秒后自动删除');
    console.log('========================================');
})();
