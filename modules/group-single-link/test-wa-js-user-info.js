/**
 * WA-JS 用户信息获取测试脚本
 * 
 * 使用方法:
 * 1. 打开 WhatsApp Web (https://web.whatsapp.com)
 * 2. 确保已登录
 * 3. 打开浏览器控制台 (F12)
 * 4. 复制粘贴此脚本到控制台执行
 * 
 * 或者直接执行:
 * testWAJSUserInfo();
 */

async function testWAJSUserInfo() {
    console.log('='.repeat(60));
    console.log('🧪 WA-JS 用户信息获取测试');
    console.log('='.repeat(60));
    
    // 测试结果收集
    const results = {
        success: [],
        failed: [],
        warnings: []
    };
    
    // ========================================
    // 1. 检查 WPP 可用性
    // ========================================
    console.log('\n📋 1. 检查 WPP 可用性');
    console.log('-'.repeat(60));
    
    if (typeof window.WPP === 'undefined') {
        console.error('❌ window.WPP 未定义');
        results.failed.push('WPP 未加载');
        
        console.log('\n💡 可能的解决方案:');
        console.log('1. 确保已安装 WA-JS 库');
        console.log('2. 等待 WhatsApp Web 完全加载');
        console.log('3. 检查扩展是否正确注入了 WA-JS');
        
        return results;
    }
    
    console.log('✅ window.WPP 已定义');
    results.success.push('WPP 已加载');
    
    // 检查 isReady
    if (window.WPP.isReady) {
        console.log('✅ WPP.isReady = true');
        results.success.push('WPP 已就绪');
    } else {
        console.warn('⚠️ WPP.isReady = false');
        results.warnings.push('WPP 未就绪');
    }
    
    // 检查关键模块
    const modules = ['conn', 'profile', 'contact', 'chat', 'group'];
    console.log('\n📦 检查 WPP 模块:');
    modules.forEach(mod => {
        if (window.WPP[mod]) {
            console.log(`  ✅ WPP.${mod} 可用`);
            results.success.push(`模块 ${mod} 可用`);
        } else {
            console.warn(`  ⚠️ WPP.${mod} 不可用`);
            results.warnings.push(`模块 ${mod} 不可用`);
        }
    });
    
    // ========================================
    // 2. 检查连接状态
    // ========================================
    console.log('\n📋 2. 检查连接状态');
    console.log('-'.repeat(60));
    
    if (window.WPP.conn) {
        try {
            // 检查认证状态
            const isAuth = await window.WPP.conn.isAuthenticated();
            console.log(`  认证状态: ${isAuth ? '✅ 已认证' : '❌ 未认证'}`);
            if (isAuth) {
                results.success.push('已认证');
            } else {
                results.failed.push('未认证');
            }
            
            // 检查注册状态
            const isReg = window.WPP.conn.isRegistered();
            console.log(`  注册状态: ${isReg ? '✅ 已注册' : '❌ 未注册'}`);
            if (isReg) {
                results.success.push('已注册');
            } else {
                results.failed.push('未注册');
            }
            
            // 检查在线状态
            const isOnline = window.WPP.conn.isOnline();
            console.log(`  在线状态: ${isOnline ? '✅ 在线' : '⚠️ 离线'}`);
            if (isOnline) {
                results.success.push('在线');
            } else {
                results.warnings.push('离线');
            }
            
            // 检查平台
            try {
                const platform = window.WPP.conn.getPlatform();
                console.log(`  平台信息: ${platform}`);
                results.success.push(`平台: ${platform}`);
            } catch (e) {
                console.warn('  ⚠️ 无法获取平台信息:', e.message);
            }
            
        } catch (error) {
            console.error('❌ 检查连接状态失败:', error);
            results.failed.push('连接状态检查失败: ' + error.message);
        }
    } else {
        console.error('❌ WPP.conn 不可用');
        results.failed.push('conn 模块不可用');
    }
    
    // ========================================
    // 3. 获取用户 ID
    // ========================================
    console.log('\n📋 3. 获取用户 ID');
    console.log('-'.repeat(60));
    
    let myWid = null;
    
    if (window.WPP?.conn?.getMyUserId) {
        try {
            myWid = window.WPP.conn.getMyUserId();
            
            if (myWid) {
                console.log('✅ 成功获取用户 ID');
                console.log('  Wid 对象:', myWid);
                console.log('  - user:', myWid.user);
                console.log('  - server:', myWid.server);
                console.log('  - _serialized:', myWid._serialized);
                console.log('  - toString():', myWid.toString());
                
                results.success.push('获取到用户 ID');
                
                // 提取手机号码
                const phone = myWid.user || myWid._serialized?.replace(/@.*/, '') || '';
                console.log('  📞 手机号码:', phone);
                
            } else {
                console.error('❌ getMyUserId() 返回 null/undefined');
                results.failed.push('用户 ID 为空');
            }
        } catch (error) {
            console.error('❌ 获取用户 ID 失败:', error);
            results.failed.push('获取用户 ID 失败: ' + error.message);
        }
    } else {
        console.error('❌ WPP.conn.getMyUserId 不可用');
        results.failed.push('getMyUserId 方法不可用');
    }
    
    // ========================================
    // 4. 获取用户名
    // ========================================
    console.log('\n📋 4. 获取用户名');
    console.log('-'.repeat(60));
    
    if (window.WPP?.profile?.getMyProfileName) {
        try {
            const myName = window.WPP.profile.getMyProfileName();
            
            if (myName) {
                console.log('✅ 成功获取用户名:', myName);
                results.success.push('获取到用户名');
            } else {
                console.warn('⚠️ 用户名为空');
                results.warnings.push('用户名为空');
            }
        } catch (error) {
            console.error('❌ 获取用户名失败:', error);
            results.failed.push('获取用户名失败: ' + error.message);
        }
    } else {
        console.error('❌ WPP.profile.getMyProfileName 不可用');
        results.failed.push('getMyProfileName 方法不可用');
    }
    
    // ========================================
    // 5. 获取用户状态
    // ========================================
    console.log('\n📋 5. 获取用户状态');
    console.log('-'.repeat(60));
    
    if (window.WPP?.profile?.getMyStatus) {
        try {
            const myStatus = await window.WPP.profile.getMyStatus();
            
            if (myStatus) {
                console.log('✅ 成功获取用户状态:', myStatus);
                results.success.push('获取到用户状态');
            } else {
                console.warn('⚠️ 用户状态为空');
                results.warnings.push('用户状态为空');
            }
        } catch (error) {
            console.warn('⚠️ 获取用户状态失败:', error.message);
            results.warnings.push('获取用户状态失败');
        }
    } else {
        console.warn('⚠️ WPP.profile.getMyStatus 不可用');
        results.warnings.push('getMyStatus 方法不可用');
    }
    
    // ========================================
    // 6. 获取用户头像
    // ========================================
    console.log('\n📋 6. 获取用户头像');
    console.log('-'.repeat(60));
    
    if (window.WPP?.profile?.getMyProfilePicture) {
        try {
            const myPicture = await window.WPP.profile.getMyProfilePicture();
            
            if (myPicture) {
                console.log('✅ 成功获取用户头像:', myPicture.substring(0, 50) + '...');
                results.success.push('获取到用户头像');
            } else {
                console.warn('⚠️ 用户头像为空');
                results.warnings.push('用户头像为空');
            }
        } catch (error) {
            console.warn('⚠️ 获取用户头像失败:', error.message);
            results.warnings.push('获取用户头像失败');
        }
    } else {
        console.warn('⚠️ WPP.profile.getMyProfilePicture 不可用');
        results.warnings.push('getMyProfilePicture 方法不可用');
    }
    
    // ========================================
    // 7. 获取完整联系人信息
    // ========================================
    console.log('\n📋 7. 获取完整联系人信息');
    console.log('-'.repeat(60));
    
    if (myWid && window.WPP?.contact?.get) {
        try {
            const myContact = await window.WPP.contact.get(myWid);
            
            if (myContact) {
                console.log('✅ 成功获取联系人信息');
                console.log('  - id:', myContact.id);
                console.log('  - name:', myContact.name);
                console.log('  - pushname:', myContact.pushname);
                console.log('  - isMe:', myContact.isMe);
                console.log('  - isUser:', myContact.isUser);
                console.log('  - isBusiness:', myContact.isBusiness);
                
                results.success.push('获取到完整联系人信息');
            } else {
                console.warn('⚠️ 联系人信息为空');
                results.warnings.push('联系人信息为空');
            }
        } catch (error) {
            console.warn('⚠️ 获取联系人信息失败:', error.message);
            results.warnings.push('获取联系人信息失败');
        }
    } else {
        if (!myWid) {
            console.warn('⚠️ 无用户 ID，跳过');
        } else {
            console.warn('⚠️ WPP.contact.get 不可用');
            results.warnings.push('contact.get 方法不可用');
        }
    }
    
    // ========================================
    // 8. 完整示例：构建用户信息对象
    // ========================================
    console.log('\n📋 8. 构建完整用户信息对象');
    console.log('-'.repeat(60));
    
    try {
        const userInfo = await buildUserInfo();
        
        if (userInfo) {
            console.log('✅ 成功构建用户信息对象:');
            console.log(JSON.stringify(userInfo, null, 2));
            results.success.push('构建用户信息成功');
            
            // 保存到全局变量以供检查
            window.__TEST_USER_INFO__ = userInfo;
            console.log('\n💾 用户信息已保存到: window.__TEST_USER_INFO__');
        }
    } catch (error) {
        console.error('❌ 构建用户信息失败:', error);
        results.failed.push('构建用户信息失败: ' + error.message);
    }
    
    // ========================================
    // 9. 测试结果汇总
    // ========================================
    console.log('\n📊 测试结果汇总');
    console.log('='.repeat(60));
    
    console.log(`\n✅ 成功项 (${results.success.length}):`);
    results.success.forEach((item, i) => {
        console.log(`  ${i + 1}. ${item}`);
    });
    
    if (results.warnings.length > 0) {
        console.log(`\n⚠️ 警告项 (${results.warnings.length}):`);
        results.warnings.forEach((item, i) => {
            console.log(`  ${i + 1}. ${item}`);
        });
    }
    
    if (results.failed.length > 0) {
        console.log(`\n❌ 失败项 (${results.failed.length}):`);
        results.failed.forEach((item, i) => {
            console.log(`  ${i + 1}. ${item}`);
        });
    }
    
    // 计算成功率
    const totalTests = results.success.length + results.failed.length + results.warnings.length;
    const successRate = totalTests > 0 ? ((results.success.length / totalTests) * 100).toFixed(1) : 0;
    
    console.log(`\n📈 总体评分: ${successRate}% (${results.success.length}/${totalTests})`);
    
    if (results.failed.length === 0) {
        console.log('\n🎉 所有测试通过！');
    } else if (results.failed.length <= 2) {
        console.log('\n⚠️ 部分测试失败，但核心功能可用');
    } else {
        console.log('\n❌ 多项测试失败，请检查 WA-JS 配置');
    }
    
    console.log('\n' + '='.repeat(60));
    
    return results;
}

/**
 * 构建用户信息对象（完整示例）
 */
async function buildUserInfo() {
    // 检查 WPP 可用性
    if (!window.WPP?.conn || !window.WPP?.profile) {
        throw new Error('WA-JS (WPP) 未加载或不完整');
    }
    
    // 获取用户 ID
    const myWid = window.WPP.conn.getMyUserId();
    if (!myWid) {
        throw new Error('无法获取用户 ID');
    }
    
    // 获取用户名
    const myName = window.WPP.profile.getMyProfileName();
    
    // 提取手机号码
    const userId = myWid.user || myWid._serialized || myWid.toString();
    const cellphone = userId.replace('@c.us', '').replace('@s.whatsapp.net', '');
    
    // 构建基础信息
    const userInfo = {
        user_id: myWid._serialized || myWid.toString(),
        cellphone: cellphone,
        name: myName || 'WhatsApp User',
        wid: {
            user: myWid.user,
            server: myWid.server,
            _serialized: myWid._serialized
        },
        timestamp: new Date().toISOString()
    };
    
    // 尝试获取可选信息
    try {
        userInfo.status = await window.WPP.profile.getMyStatus();
    } catch (e) {
        console.debug('无法获取状态:', e.message);
    }
    
    try {
        userInfo.profilePicture = await window.WPP.profile.getMyProfilePicture();
    } catch (e) {
        console.debug('无法获取头像:', e.message);
    }
    
    try {
        userInfo.platform = window.WPP.conn.getPlatform();
    } catch (e) {
        console.debug('无法获取平台:', e.message);
    }
    
    try {
        userInfo.isOnline = window.WPP.conn.isOnline();
    } catch (e) {
        console.debug('无法获取在线状态:', e.message);
    }
    
    return userInfo;
}

/**
 * 快速测试 - 仅获取基础信息
 */
async function quickTest() {
    console.log('🚀 快速测试 WA-JS 用户信息获取');
    console.log('-'.repeat(60));
    
    try {
        const userInfo = await buildUserInfo();
        console.log('✅ 成功!');
        console.log('用户信息:', userInfo);
        return userInfo;
    } catch (error) {
        console.error('❌ 失败:', error.message);
        return null;
    }
}

// 自动执行完整测试
console.log('\n🎬 开始执行 WA-JS 用户信息获取测试...\n');
testWAJSUserInfo().then(results => {
    console.log('\n✨ 测试完成！');
    console.log('\n💡 提示:');
    console.log('  - 查看完整结果: window.__TEST_USER_INFO__');
    console.log('  - 重新运行完整测试: testWAJSUserInfo()');
    console.log('  - 运行快速测试: quickTest()');
});

// 导出函数供外部使用
window.testWAJSUserInfo = testWAJSUserInfo;
window.quickTest = quickTest;
window.buildUserInfo = buildUserInfo;

