/**
 * 快捷消息 user_id 调试工具
 * 在浏览器控制台中运行此脚本，检查 user_id 获取情况
 */

(function() {
    console.log('\n%c=== 快捷消息 user_id 调试工具 ===', 'color: #4CAF50; font-size: 16px; font-weight: bold');
    
    // 1. 检查 WhatsApp 全局变量
    console.log('\n%c1. 检查 WhatsApp 全局变量', 'color: #2196F3; font-weight: bold');
    
    if (typeof window.mEandMe !== 'undefined' && window.mEandMe !== null) {
        console.log('✅ mEandMe 存在');
        console.log('   user:', window.mEandMe.user);
        console.log('   pushname:', window.mEandMe.pushname);
        console.log('   _serialized:', window.mEandMe._serialized);
    } else {
        console.log('❌ mEandMe 不存在');
    }
    
    if (typeof window.mEandMe22 !== 'undefined' && window.mEandMe22 !== null) {
        console.log('✅ mEandMe22 存在');
        console.log('   user:', window.mEandMe22.user);
        console.log('   pushname:', window.mEandMe22.pushname);
        console.log('   _serialized:', window.mEandMe22._serialized);
    } else {
        console.log('❌ mEandMe22 不存在');
    }
    
    // 2. 检查 localStorage 缓存
    console.log('\n%c2. 检查 localStorage 缓存', 'color: #2196F3; font-weight: bold');
    
    const cachedUserId = localStorage.getItem('whatsup_current_user_id');
    if (cachedUserId) {
        console.log('✅ 缓存的 user_id:', cachedUserId);
    } else {
        console.log('❌ 没有缓存的 user_id');
    }
    
    const deviceId = localStorage.getItem('device_id');
    if (deviceId) {
        console.log('✅ 设备 ID:', deviceId);
    } else {
        console.log('❌ 没有设备 ID');
    }
    
    // 3. 模拟获取 userId 的逻辑
    console.log('\n%c3. 模拟获取 userId', 'color: #2196F3; font-weight: bold');
    
    function getCurrentUserId() {
        // 方法1: mEandMe.user
        if (typeof window.mEandMe !== 'undefined' && window.mEandMe !== null && 
            window.mEandMe.user && window.mEandMe.user !== '0000000000') {
            console.log('✅ 使用 mEandMe.user:', window.mEandMe.user);
            return window.mEandMe.user;
        }
        
        // 方法2: mEandMe22.user
        if (typeof window.mEandMe22 !== 'undefined' && window.mEandMe22 !== null && 
            window.mEandMe22.user && window.mEandMe22.user !== '0000000000') {
            console.log('✅ 使用 mEandMe22.user:', window.mEandMe22.user);
            return window.mEandMe22.user;
        }
        
        // 方法3: localStorage 缓存
        const cachedUserId = localStorage.getItem('whatsup_current_user_id');
        if (cachedUserId && cachedUserId !== 'device_' && !cachedUserId.startsWith('temp_')) {
            console.log('✅ 使用缓存的 userId:', cachedUserId);
            return cachedUserId;
        }
        
        // 方法4: 设备ID
        let deviceId = localStorage.getItem('device_id');
        if (!deviceId) {
            deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            localStorage.setItem('device_id', deviceId);
        }
        console.log('⚠️ 使用设备ID:', deviceId);
        return deviceId;
    }
    
    const userId = getCurrentUserId();
    console.log('\n%c最终获取的 userId:', 'color: #FF9800; font-weight: bold', userId);
    
    // 4. 检查 API 端点
    console.log('\n%c4. 检查 API 端点', 'color: #2196F3; font-weight: bold');
    
    const baseUrl = window.API_CONFIG?.baseURL || 'https://test-whatsapp.traneasy.com.cn';
    const listEndpoint = `${baseUrl}/saved-messages?user_id=${userId}`;
    const createEndpoint = `${baseUrl}/saved-messages`;
    const deleteEndpoint = `${baseUrl}/saved-messages/{id}?user_id=${userId}`;
    
    console.log('列表端点:', listEndpoint);
    console.log('创建端点:', createEndpoint);
    console.log('删除端点:', deleteEndpoint);
    
    // 5. 检查 SavedMessagesSync 实例
    console.log('\n%c5. 检查 SavedMessagesSync 实例', 'color: #2196F3; font-weight: bold');
    
    if (typeof window.savedMessagesSyncInstance !== 'undefined') {
        console.log('✅ SavedMessagesSync 实例存在');
        console.log('   userId:', window.savedMessagesSyncInstance.userId);
        console.log('   initialized:', window.savedMessagesSyncInstance.initialized);
    } else {
        console.log('❌ SavedMessagesSync 实例不存在');
    }
    
    // 6. 提供测试函数
    console.log('\n%c6. 测试函数', 'color: #2196F3; font-weight: bold');
    console.log('可以在控制台中运行以下函数进行测试：');
    console.log('');
    console.log('  testGetUserId()        - 测试获取 userId');
    console.log('  testSaveMessage()      - 测试保存消息');
    console.log('  testLoadMessages()     - 测试加载消息');
    console.log('  clearUserIdCache()     - 清除 userId 缓存');
    console.log('  setUserIdCache(id)     - 设置 userId 缓存');
    
    // 测试函数
    window.testGetUserId = function() {
        console.log('\n%c=== 测试获取 userId ===', 'color: #4CAF50; font-weight: bold');
        const userId = getCurrentUserId();
        console.log('userId:', userId);
        return userId;
    };
    
    window.testSaveMessage = async function() {
        console.log('\n%c=== 测试保存消息 ===', 'color: #4CAF50; font-weight: bold');
        const userId = getCurrentUserId();
        
        const messageData = {
            user_id: userId,
            name: '测试消息_' + Date.now(),
            content: '这是一条测试消息'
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
                console.log('✅ 保存成功');
            } else {
                console.log('❌ 保存失败:', result.message);
            }
            
            return result;
        } catch (error) {
            console.error('❌ 请求失败:', error);
            return { success: false, error: error.message };
        }
    };
    
    window.testLoadMessages = async function() {
        console.log('\n%c=== 测试加载消息 ===', 'color: #4CAF50; font-weight: bold');
        const userId = getCurrentUserId();
        
        try {
            const apiUrl = window.API_CONFIG?.endpoints?.savedMessages?.list(userId) || 
                `${window.API_CONFIG?.baseURL || 'https://test-whatsapp.traneasy.com.cn'}/saved-messages?user_id=${userId}`;
            
            console.log('API 端点:', apiUrl);
            
            const response = await fetch(apiUrl);
            const result = await response.json();
            
            console.log('API 响应:', result);
            
            if (result.success) {
                console.log('✅ 加载成功，消息数量:', result.data?.length || 0);
                console.table(result.data);
            } else {
                console.log('❌ 加载失败:', result.message);
            }
            
            return result;
        } catch (error) {
            console.error('❌ 请求失败:', error);
            return { success: false, error: error.message };
        }
    };
    
    window.clearUserIdCache = function() {
        console.log('\n%c=== 清除 userId 缓存 ===', 'color: #4CAF50; font-weight: bold');
        localStorage.removeItem('whatsup_current_user_id');
        console.log('✅ 缓存已清除');
    };
    
    window.setUserIdCache = function(userId) {
        console.log('\n%c=== 设置 userId 缓存 ===', 'color: #4CAF50; font-weight: bold');
        localStorage.setItem('whatsup_current_user_id', userId);
        console.log('✅ 缓存已设置:', userId);
    };
    
    console.log('\n%c=== 调试工具加载完成 ===', 'color: #4CAF50; font-size: 16px; font-weight: bold');
    console.log('');
})();
