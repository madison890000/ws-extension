/**
 * 自动删除功能诊断脚本 v2
 * 
 * 在 WhatsApp Web 控制台中运行此脚本来诊断问题
 * 
 * 使用方法：
 * 1. 打开 WhatsApp Web
 * 2. 按 F12 打开开发者工具
 * 3. 切换到 Console 标签
 * 4. 复制粘贴此脚本并按 Enter 运行
 */

(async function diagnoseAutoDelete() {
    console.log('========================================');
    console.log('🔍 自动删除功能诊断 v2');
    console.log('========================================');
    
    const results = {
        settings: {},
        handler: {},
        apis: {},
        issues: [],
        recommendations: []
    };
    
    // 1. 检查设置
    console.log('\n📋 1. 检查功能设置...');
    results.settings.apagaexcluido = localStorage.getItem('apagaexcluido') === 'true';
    results.settings.apagaeusai = localStorage.getItem('apagaeusai') === 'true';
    results.settings.entralinksgrupos = localStorage.getItem('entralinksgrupos') === 'true';
    
    console.log('  - 自动删除被踢出消息:', results.settings.apagaexcluido ? '✅ 已启用' : '❌ 未启用');
    console.log('  - 自动删除退群消息:', results.settings.apagaeusai ? '✅ 已启用' : '❌ 未启用');
    console.log('  - 自动加入群组链接:', results.settings.entralinksgrupos ? '✅ 已启用' : '❌ 未启用');
    
    if (!results.settings.apagaexcluido && !results.settings.apagaeusai) {
        results.issues.push('两个自动删除功能都未启用');
        results.recommendations.push('在 Tools for Groups 中启用功能，或运行: localStorage.setItem("apagaexcluido", "true")');
    }
    
    // 2. 检查事件处理器
    console.log('\n📋 2. 检查事件处理器...');
    results.handler.exists = !!window.GroupEventsHandlerWAJS;
    results.handler.initialized = window.GroupEventsHandlerWAJS?.isInitialized || false;
    results.handler.wppReady = window.GroupEventsHandlerWAJS?.isWPPReady || false;
    results.handler.listenersCount = window.GroupEventsHandlerWAJS?.eventListeners?.length || 0;
    
    console.log('  - 处理器存在:', results.handler.exists ? '✅' : '❌');
    console.log('  - 已初始化:', results.handler.initialized ? '✅' : '❌');
    console.log('  - WPP就绪:', results.handler.wppReady ? '✅' : '❌');
    console.log('  - 监听器数量:', results.handler.listenersCount);
    
    if (!results.handler.exists) {
        results.issues.push('GroupEventsHandlerWAJS 不存在');
        results.recommendations.push('检查 manifest.json 中是否正确引用了 group-events-handler-wajs.js');
    } else if (!results.handler.initialized) {
        results.issues.push('事件处理器未初始化');
        results.recommendations.push('运行: await window.GroupEventsHandlerWAJS.init()');
    } else if (results.handler.listenersCount === 0) {
        results.issues.push('没有注册事件监听器');
        results.recommendations.push('重新初始化: window.GroupEventsHandlerWAJS.destroy(); await window.GroupEventsHandlerWAJS.init()');
    }
    
    // 3. 检查 WPP API
    console.log('\n📋 3. 检查 WPP API...');
    results.apis.WPP = !!window.WPP;
    results.apis.WPP_ev = !!window.WPP?.ev;
    results.apis.WPP_chat = !!window.WPP?.chat;
    results.apis.WPP_chat_delete = !!window.WPP?.chat?.delete;
    results.apis.WPP_whatsapp = !!window.WPP?.whatsapp;
    results.apis.WPP_whatsapp_MsgStore = !!window.WPP?.whatsapp?.MsgStore;
    results.apis.Store_Msg = !!window.Store?.Msg;
    
    console.log('  - WPP:', results.apis.WPP ? '✅' : '❌');
    console.log('  - WPP.ev:', results.apis.WPP_ev ? '✅' : '❌');
    console.log('  - WPP.chat:', results.apis.WPP_chat ? '✅' : '❌');
    console.log('  - WPP.chat.delete:', results.apis.WPP_chat_delete ? '✅' : '❌');
    console.log('  - WPP.whatsapp:', results.apis.WPP_whatsapp ? '✅' : '❌');
    console.log('  - WPP.whatsapp.MsgStore:', results.apis.WPP_whatsapp_MsgStore ? '✅' : '❌');
    console.log('  - Store.Msg:', results.apis.Store_Msg ? '✅' : '❌');
    
    if (!results.apis.WPP) {
        results.issues.push('WPP 库未加载');
        results.recommendations.push('刷新页面，等待 WhatsApp Web 完全加载');
    }
    
    if (!results.apis.WPP_whatsapp_MsgStore && !results.apis.Store_Msg) {
        results.issues.push('消息存储 API 不可用');
        results.recommendations.push('这可能是 WhatsApp 更新导致的，需要更新 WPP 库');
    }
    
    // 4. 检查监听器详情
    if (results.handler.exists && results.handler.initialized) {
        console.log('\n📋 4. 检查监听器详情...');
        const listeners = window.GroupEventsHandlerWAJS.eventListeners || [];
        listeners.forEach((l, i) => {
            console.log(`  - 监听器 ${i + 1}: ${l.event} (目标: ${l.target?.constructor?.name || 'unknown'})`);
        });
    }
    
    // 5. 总结
    console.log('\n========================================');
    console.log('📊 诊断结果总结');
    console.log('========================================');
    
    if (results.issues.length === 0) {
        console.log('✅ 没有发现问题！功能应该正常工作。');
        console.log('💡 如果功能仍然不工作，可能是 WhatsApp 的群组通知消息格式发生了变化。');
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
    
    // 6. 提供快速修复命令
    console.log('\n========================================');
    console.log('🔧 快速修复命令');
    console.log('========================================');
    console.log('// 1. 启用功能:');
    console.log('localStorage.setItem("apagaexcluido", "true");');
    console.log('localStorage.setItem("apagaeusai", "true");');
    console.log('');
    console.log('// 2. 初始化/重新初始化处理器:');
    console.log('if (window.GroupEventsHandlerWAJS) {');
    console.log('  window.GroupEventsHandlerWAJS.destroy();');
    console.log('  await window.GroupEventsHandlerWAJS.init();');
    console.log('  console.log("✅ 处理器已重新初始化");');
    console.log('}');
    console.log('');
    console.log('// 3. 检查状态:');
    console.log('window.GroupEventsHandlerWAJS?.getStats()');
    
    // 7. 自动修复选项
    console.log('\n========================================');
    console.log('🚀 自动修复');
    console.log('========================================');
    
    window.autoFixGroupEvents = async function() {
        console.log('🔧 开始自动修复...');
        
        // 启用功能
        localStorage.setItem('apagaexcluido', 'true');
        localStorage.setItem('apagaeusai', 'true');
        console.log('✅ 功能已启用');
        
        // 重新初始化处理器
        if (window.GroupEventsHandlerWAJS) {
            try {
                window.GroupEventsHandlerWAJS.destroy();
                await window.GroupEventsHandlerWAJS.init();
                console.log('✅ 处理器已重新初始化');
                
                const stats = window.GroupEventsHandlerWAJS.getStats();
                console.log('📊 当前状态:', stats);
                
                if (stats.eventListenersCount > 0) {
                    console.log('✅ 修复成功！监听器已设置。');
                } else {
                    console.log('⚠️ 监听器数量为0，可能需要刷新页面。');
                }
            } catch (error) {
                console.error('❌ 初始化失败:', error);
            }
        } else {
            console.log('❌ GroupEventsHandlerWAJS 不存在，请刷新页面');
        }
    };
    
    console.log('运行 autoFixGroupEvents() 来自动修复问题');
    
    return results;
})();
