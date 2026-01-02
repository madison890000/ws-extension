/**
 * 群组单链接 - 初始化流程诊断工具
 * 
 * 使用方法：在控制台执行 diagnoseInitFlow()
 */

window.diagnoseInitFlow = async function() {
    console.log('='.repeat(70));
    console.log('🔍 群组单链接初始化流程诊断');
    console.log('='.repeat(70));
    
    const results = {
        steps: [],
        errors: [],
        warnings: []
    };
    
    // ========================================
    // 步骤 1: 检查模块类是否已加载
    // ========================================
    console.log('\n📋 步骤 1/8: 检查模块类是否已加载');
    console.log('-'.repeat(70));
    
    const classes = [
        'GroupSingleLinkModule',
        'GroupSingleLinkCore', 
        'GroupSingleLinkUI',
        'GroupSingleLinkAPI',
        'GroupSingleLinkStorage',
        'GroupSingleLinkLocales'
    ];
    
    for (const cls of classes) {
        if (typeof window[cls] === 'function') {
            console.log(`  ✅ ${cls} 已加载`);
            results.steps.push(`${cls} 已加载`);
        } else {
            console.error(`  ❌ ${cls} 未加载`);
            results.errors.push(`${cls} 未加载`);
        }
    }
    
    // ========================================
    // 步骤 2: 检查 WA-JS 状态
    // ========================================
    console.log('\n📋 步骤 2/8: 检查 WA-JS (WPP) 状态');
    console.log('-'.repeat(70));
    
    if (typeof window.WPP === 'undefined') {
        console.error('  ❌ WPP 未定义');
        results.errors.push('WPP 未定义');
    } else {
        console.log('  ✅ WPP 已定义');
        console.log('    - isReady:', window.WPP.isReady);
        console.log('    - conn:', typeof window.WPP.conn);
        console.log('    - profile:', typeof window.WPP.profile);
        
        if (window.WPP.isReady) {
            results.steps.push('WPP 已就绪');
        } else {
            results.warnings.push('WPP 未就绪');
        }
        
        // 测试获取用户信息
        try {
            const myWid = window.WPP.conn.getMyUserId();
            if (myWid) {
                console.log('  ✅ 可以获取用户 ID:', myWid.user);
                results.steps.push('WPP 可以获取用户 ID');
            } else {
                console.error('  ❌ getMyUserId() 返回空');
                results.errors.push('getMyUserId() 返回空');
            }
        } catch (e) {
            console.error('  ❌ 获取用户 ID 失败:', e.message);
            results.errors.push('获取用户 ID 失败: ' + e.message);
        }
    }
    
    // ========================================
    // 步骤 3: 检查模块实例
    // ========================================
    console.log('\n📋 步骤 3/8: 检查模块实例');
    console.log('-'.repeat(70));
    
    if (window.GroupSingleLink) {
        console.log('  ✅ GroupSingleLink 实例存在');
        console.log('    - isInitialized:', window.GroupSingleLink.isInitialized);
        console.log('    - core:', !!window.GroupSingleLink.core);
        console.log('    - ui:', !!window.GroupSingleLink.ui);
        
        results.steps.push('GroupSingleLink 实例存在');
    } else {
        console.error('  ❌ GroupSingleLink 实例不存在');
        results.errors.push('GroupSingleLink 实例不存在');
    }
    
    // ========================================
    // 步骤 4: 检查 Core 实例状态
    // ========================================
    console.log('\n📋 步骤 4/8: 检查 Core 实例状态');
    console.log('-'.repeat(70));
    
    if (window.GroupSingleLink?.core) {
        const core = window.GroupSingleLink.core;
        console.log('  ✅ Core 实例存在');
        console.log('    - currentUser:', core.currentUser);
        
        if (core.currentUser) {
            console.log('    - user_id:', core.currentUser.user_id);
            console.log('    - cellphone:', core.currentUser.cellphone);
            console.log('    - name:', core.currentUser.name);
            console.log('    - isTemporary:', core.currentUser.isTemporary);
            console.log('    - source:', core.currentUser.source);
            
            if (core.currentUser.isTemporary) {
                results.warnings.push('Core 中的用户是临时用户');
            } else {
                results.steps.push('Core 中有真实用户信息');
            }
        } else {
            console.error('  ❌ Core.currentUser 为空');
            results.errors.push('Core.currentUser 为空');
        }
    } else {
        console.error('  ❌ Core 实例不存在');
        results.errors.push('Core 实例不存在');
    }
    
    // ========================================
    // 步骤 5: 检查缓存内容
    // ========================================
    console.log('\n📋 步骤 5/8: 检查缓存内容');
    console.log('-'.repeat(70));
    
    try {
        const cached = await chrome.storage.local.get('groupSingleLinks_userInfo');
        const userInfo = cached['groupSingleLinks_userInfo'];
        
        if (userInfo) {
            console.log('  ✅ 缓存中有用户信息');
            console.log('    - user_id:', userInfo.user_id);
            console.log('    - cellphone:', userInfo.cellphone);
            console.log('    - name:', userInfo.name);
            console.log('    - isTemporary:', userInfo.isTemporary);
            console.log('    - source:', userInfo.source);
            console.log('    - fetchedAt:', userInfo.fetchedAt ? new Date(userInfo.fetchedAt).toLocaleString() : 'N/A');
            
            if (userInfo.isTemporary) {
                results.warnings.push('缓存中是临时用户');
            } else {
                results.steps.push('缓存中有真实用户信息');
            }
        } else {
            console.log('  ⚪ 缓存中没有用户信息');
            results.warnings.push('缓存为空');
        }
    } catch (e) {
        console.error('  ❌ 读取缓存失败:', e.message);
        results.errors.push('读取缓存失败');
    }
    
    // ========================================
    // 步骤 6: 手动测试 loadUserInfo()
    // ========================================
    console.log('\n📋 步骤 6/8: 手动测试 loadUserInfo()');
    console.log('-'.repeat(70));
    
    if (window.GroupSingleLink?.core) {
        try {
            console.log('  🔄 正在调用 core.loadUserInfo()...');
            const userInfo = await window.GroupSingleLink.core.loadUserInfo();
            
            console.log('  ✅ loadUserInfo() 执行成功');
            console.log('    返回的用户信息:', userInfo);
            
            if (userInfo.isTemporary) {
                results.warnings.push('loadUserInfo() 返回临时用户');
            } else {
                results.steps.push('loadUserInfo() 返回真实用户');
            }
        } catch (e) {
            console.error('  ❌ loadUserInfo() 失败:', e);
            results.errors.push('loadUserInfo() 失败: ' + e.message);
        }
    }
    
    // ========================================
    // 步骤 7: 检查代码是否最新
    // ========================================
    console.log('\n📋 步骤 7/8: 检查 core.loadUserInfo() 代码');
    console.log('-'.repeat(70));
    
    if (window.GroupSingleLinkCore) {
        const coreInstance = new window.GroupSingleLinkCore();
        const loadUserInfoCode = coreInstance.loadUserInfo.toString();
        
        // 检查是否包含新代码的特征
        if (loadUserInfoCode.includes('强制优先从 WA-JS 获取')) {
            console.log('  ✅ core.loadUserInfo() 包含最新代码');
            results.steps.push('代码已更新');
        } else {
            console.error('  ❌ core.loadUserInfo() 是旧代码');
            console.error('  ⚠️ 需要重新加载扩展！');
            results.errors.push('代码未更新，需要重新加载扩展');
        }
        
        // 显示代码前几行
        const lines = loadUserInfoCode.split('\n').slice(0, 10);
        console.log('  代码前几行:');
        lines.forEach((line, i) => {
            console.log(`    ${i + 1}: ${line.trim()}`);
        });
    }
    
    // ========================================
    // 步骤 8: 生成修复建议
    // ========================================
    console.log('\n📋 步骤 8/8: 生成修复建议');
    console.log('-'.repeat(70));
    
    console.log('\n🎯 问题诊断结果:');
    console.log('='.repeat(70));
    
    if (results.errors.length === 0 && results.warnings.length === 0) {
        console.log('✅ 一切正常！');
    } else {
        if (results.errors.length > 0) {
            console.log('\n❌ 发现的错误:');
            results.errors.forEach((err, i) => {
                console.log(`  ${i + 1}. ${err}`);
            });
        }
        
        if (results.warnings.length > 0) {
            console.log('\n⚠️ 发现的警告:');
            results.warnings.forEach((warn, i) => {
                console.log(`  ${i + 1}. ${warn}`);
            });
        }
        
        console.log('\n💡 修复建议:');
        console.log('-'.repeat(70));
        
        // 分析并给出建议
        if (results.errors.includes('代码未更新，需要重新加载扩展')) {
            console.log('  1️⃣ 【最重要】重新加载 Chrome 扩展');
            console.log('     - 打开 chrome://extensions/');
            console.log('     - 找到您的扩展');
            console.log('     - 点击"重新加载"按钮（圆形箭头图标）');
            console.log('     - 刷新 WhatsApp Web 页面');
            console.log('');
        }
        
        if (results.warnings.includes('WPP 未就绪')) {
            console.log('  2️⃣ 等待 WA-JS (WPP) 加载');
            console.log('     - 等待 10-15 秒');
            console.log('     - 或刷新页面');
            console.log('');
        }
        
        if (results.warnings.includes('缓存中是临时用户')) {
            console.log('  3️⃣ 清除临时用户缓存');
            console.log('     执行: await chrome.storage.local.remove("groupSingleLinks_userInfo");');
            console.log('');
        }
        
        if (results.errors.includes('WPP 未定义')) {
            console.log('  4️⃣ 检查 WA-JS 是否正确注入');
            console.log('     - 确认扩展已正确安装');
            console.log('     - 检查 manifest.json 的 content_scripts 配置');
            console.log('');
        }
    }
    
    console.log('\n📊 统计:');
    console.log(`  ✅ 成功: ${results.steps.length}`);
    console.log(`  ⚠️ 警告: ${results.warnings.length}`);
    console.log(`  ❌ 错误: ${results.errors.length}`);
    
    console.log('\n' + '='.repeat(70));
    
    return results;
};

// 简化版诊断
window.quickDiagnose = async function() {
    console.log('🔍 快速诊断...\n');
    
    // 1. 检查代码是否最新
    if (window.GroupSingleLinkCore) {
        const coreInstance = new window.GroupSingleLinkCore();
        const loadUserInfoCode = coreInstance.loadUserInfo.toString();
        
        if (loadUserInfoCode.includes('强制优先从 WA-JS 获取')) {
            console.log('✅ 代码已更新');
        } else {
            console.error('❌ 代码未更新 - 需要重新加载扩展！');
            console.log('\n💡 解决方法:');
            console.log('  1. 打开 chrome://extensions/');
            console.log('  2. 找到您的扩展并点击"重新加载"');
            console.log('  3. 刷新 WhatsApp Web 页面');
            return false;
        }
    }
    
    // 2. 检查 WPP
    if (!window.WPP?.isReady) {
        console.warn('⚠️ WPP 未就绪 - 等待几秒后重试');
        return false;
    }
    console.log('✅ WPP 已就绪');
    
    // 3. 测试获取用户信息
    try {
        const myWid = window.WPP.conn.getMyUserId();
        if (myWid) {
            console.log('✅ 可以获取用户信息:', myWid.user);
        } else {
            console.error('❌ 无法获取用户 ID');
            return false;
        }
    } catch (e) {
        console.error('❌ 获取用户信息失败:', e.message);
        return false;
    }
    
    // 4. 检查 Core 状态
    if (window.GroupSingleLink?.core?.currentUser) {
        const user = window.GroupSingleLink.core.currentUser;
        console.log('\n当前用户信息:');
        console.log('  ID:', user.user_id);
        console.log('  手机:', user.cellphone);
        console.log('  姓名:', user.name);
        console.log('  是否临时:', user.isTemporary);
        console.log('  来源:', user.source);
        
        if (user.isTemporary) {
            console.warn('\n⚠️ 仍然是临时用户！');
            console.log('💡 建议: 清除缓存并重新打开功能');
            console.log('执行: await chrome.storage.local.remove("groupSingleLinks_userInfo");');
        } else {
            console.log('\n🎉 用户信息正常！');
        }
    }
    
    return true;
};

console.log('✅ 诊断工具已加载');
console.log('使用方法:');
console.log('  - diagnoseInitFlow()  完整诊断');
console.log('  - quickDiagnose()     快速诊断');

