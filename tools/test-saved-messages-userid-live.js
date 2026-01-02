/**
 * 快捷消息 user_id 实时测试工具
 * 在浏览器控制台中运行此脚本，实时测试 userId 获取
 */

(async function() {
    console.log('\n%c=== 快捷消息 user_id 实时测试 ===', 'color: #4CAF50; font-size: 16px; font-weight: bold');
    
    // 1. 检查 WhatsApp 全局变量
    console.log('\n%c1. 检查 WhatsApp 全局变量', 'color: #2196F3; font-weight: bold');
    
    if (typeof window.mEandMe !== 'undefined' && window.mEandMe !== null) {
        console.log('✅ mEandMe 存在');
        console.log('   user:', window.mEandMe.user);
        console.log('   pushname:', window.mEandMe.pushname);
    } else {
        console.log('❌ mEandMe 不存在（可能还在加载中）');
    }
    
    // 2. 测试 SavedMessagesSync
    console.log('\n%c2. 测试 SavedMessagesSync', 'color: #2196F3; font-weight: bold');
    
    try {
        // 动态导入模块
        const { SavedMessagesSync } = await import(chrome.runtime.getURL('modules/sync-manager/saved-messages-sync.js'));
        
        console.log('✅ SavedMessagesSync 模块加载成功');
        
        // 创建实例
        console.log('\n%c3. 创建实例并初始化', 'color: #2196F3; font-weight: bold');
        const sync = new SavedMessagesSync();
        
        console.log('⏳ 正在初始化（等待 WhatsApp 用户信息）...');
        const startTime = Date.now();
        
        await sync.init();
        
        const elapsed = Date.now() - startTime;
        console.log(`✅ 初始化完成（耗时: ${elapsed}ms）`);
        
        // 4. 验证结果
        console.log('\n%c4. 验证结果', 'color: #2196F3; font-weight: bold');
        console.log('userId:', sync.userId);
        
        if (sync.userId && !sync.userId.startsWith('device_') && !sync.userId.startsWith('temp_')) {
            console.log('%c✅ 成功获取真实的 WhatsApp 用户ID！', 'color: #4CAF50; font-weight: bold');
            console.log('   用户ID:', sync.userId);
            
            // 验证是否与 mEandMe 一致
            if (window.mEandMe && window.mEandMe.user === sync.userId) {
                console.log('%c✅ userId 与 mEandMe.user 一致！', 'color: #4CAF50; font-weight: bold');
            } else {
                console.log('%c⚠️ userId 与 mEandMe.user 不一致', 'color: #FF9800; font-weight: bold');
                console.log('   mEandMe.user:', window.mEandMe?.user);
                console.log('   sync.userId:', sync.userId);
            }
        } else {
            console.log('%c⚠️ 获取到的是降级方案（设备ID）', 'color: #FF9800; font-weight: bold');
            console.log('   这可能是因为 WhatsApp 还未完全加载');
        }
        
        // 5. 测试 API 端点
        console.log('\n%c5. 测试 API 端点', 'color: #2196F3; font-weight: bold');
        const listEndpoint = sync._getEndpoint('list');
        console.log('列表端点:', listEndpoint);
        
        if (listEndpoint.includes(sync.userId)) {
            console.log('✅ API 端点包含正确的 user_id');
        } else {
            console.log('❌ API 端点不包含 user_id');
        }
        
        // 6. 测试保存消息
        console.log('\n%c6. 测试保存消息（可选）', 'color: #2196F3; font-weight: bold');
        console.log('可以运行以下命令测试保存消息：');
        console.log('');
        console.log('  testSaveMessage()');
        
        window.testSaveMessage = async function() {
            console.log('\n%c=== 测试保存消息 ===', 'color: #4CAF50; font-weight: bold');
            
            const messageData = {
                user_id: sync.userId,
                name: '测试消息_' + Date.now(),
                content: '这是一条测试消息，用于验证 user_id 是否正确'
            };
            
            console.log('消息数据:', messageData);
            
            try {
                const apiUrl = window.API_CONFIG?.endpoints?.savedMessages?.create() || 
                    `${window.API_CONFIG?.baseURL || 'https://test-whatsapp.traneasy.com.cn'}/saved-messages`;
                
                console.log('API 端点:', apiUrl);
                
                const response = await fetch(apiUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(messageData)
                });
                
                const result = await response.json();
                console.log('API 响应:', result);
                
                if (result.success) {
                    console.log('%c✅ 保存成功！', 'color: #4CAF50; font-weight: bold');
                    console.log('   消息ID:', result.data?.id);
                    console.log('   user_id:', result.data?.user_id);
                } else {
                    console.log('%c❌ 保存失败', 'color: #f44336; font-weight: bold');
                    console.log('   错误:', result.message);
                }
                
                return result;
            } catch (error) {
                console.error('%c❌ 请求失败', 'color: #f44336; font-weight: bold');
                console.error('   错误:', error);
                return { success: false, error: error.message };
            }
        };
        
        console.log('\n%c=== 测试完成 ===', 'color: #4CAF50; font-size: 16px; font-weight: bold');
        console.log('');
        console.log('SavedMessagesSync 实例已保存到 window.testSyncInstance');
        window.testSyncInstance = sync;
        
    } catch (error) {
        console.error('%c❌ 测试失败', 'color: #f44336; font-weight: bold');
        console.error('错误:', error);
    }
})();
