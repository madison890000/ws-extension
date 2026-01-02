/**
 * 克隆群组功能测试脚本
 * 在 WhatsApp Web 控制台中运行此脚本来测试克隆功能
 * 
 * 使用方法:
 * 1. 打开 WhatsApp Web
 * 2. 按 F12 打开开发者工具
 * 3. 切换到 Console 标签
 * 4. 复制粘贴此脚本并运行
 */

(async function() {
    console.log('='.repeat(60));
    console.log('🧪 克隆群组功能测试');
    console.log('='.repeat(60));

    // 1. 检查 CloneGroupCore 是否加载
    console.log('\n📋 1. 检查 CloneGroupCore 模块...');
    if (window.CloneGroupCore) {
        console.log('✅ CloneGroupCore 已加载');
        console.log('   - isCloning:', window.CloneGroupCore.isCloning);
        console.log('   - currentUser:', window.CloneGroupCore.currentUser);
    } else {
        console.error('❌ CloneGroupCore 未加载');
        console.log('💡 请确保扩展已正确加载');
        return;
    }

    // 2. 检查 API 可用性
    console.log('\n📋 2. 检查 API 可用性...');
    
    const apis = {
        'WPP.group.getGroupInfoFromInviteCode': !!(window.WPP?.group?.getGroupInfoFromInviteCode),
        'WPP.group.create': !!(window.WPP?.group?.create),
        'WPP.group.setDescription': !!(window.WPP?.group?.setDescription),
        'WPP.group.setIcon': !!(window.WPP?.group?.setIcon),
        'Store.GroupInvite.queryGroupInvite': !!(window.Store?.GroupInvite?.queryGroupInvite),
        'Store.GroupUtils.createGroup': !!(window.Store?.GroupUtils?.createGroup),
        'WPPBridgeClient.getGroupInfoFromInviteCode': !!(window.WPPBridgeClient?.getGroupInfoFromInviteCode),
        'WPPBridgeClient.createGroup': !!(window.WPPBridgeClient?.createGroup)
    };

    let availableCount = 0;
    for (const [api, available] of Object.entries(apis)) {
        console.log(`   ${available ? '✅' : '❌'} ${api}`);
        if (available) availableCount++;
    }
    console.log(`\n   可用 API: ${availableCount}/${Object.keys(apis).length}`);

    // 3. 测试获取当前用户
    console.log('\n📋 3. 测试获取当前用户...');
    try {
        const user = await window.CloneGroupCore.getCurrentUser();
        if (user) {
            console.log('✅ 当前用户:', user);
        } else {
            console.warn('⚠️ 无法获取当前用户');
        }
    } catch (e) {
        console.error('❌ 获取当前用户失败:', e.message);
    }

    // 4. 测试获取群组信息（使用示例链接）
    console.log('\n📋 4. 测试获取群组信息...');
    console.log('💡 请提供一个有效的群组邀请码来测试');
    console.log('   示例: testGetGroupInfo("HbHRIZWkYOK8yMwURf5vaz")');

    // 定义测试函数
    window.testGetGroupInfo = async function(inviteCode) {
        console.log(`\n🔍 获取群组信息: ${inviteCode}`);
        try {
            const info = await window.CloneGroupCore.getGroupInfoFromLink(inviteCode);
            console.log('✅ 群组信息:', info);
            return info;
        } catch (e) {
            console.error('❌ 获取失败:', e.message);
            return null;
        }
    };

    // 定义克隆测试函数
    window.testCloneGroup = async function(inviteCode, count = 1) {
        console.log(`\n🔄 开始克隆测试: ${inviteCode}, 数量: ${count}`);
        
        if (!inviteCode) {
            console.error('❌ 请提供群组邀请码');
            return;
        }

        try {
            const results = await window.CloneGroupCore.cloneGroups(
                inviteCode,
                count,
                { from: 5, to: 10 }, // 测试用短间隔
                (progress) => {
                    console.log(`📊 进度: ${progress.current}/${progress.total} - ${progress.message}`);
                }
            );

            console.log('\n📊 克隆结果:');
            results.forEach((r, i) => {
                if (r.success) {
                    console.log(`   ✅ ${i + 1}. ${r.groupName} (${r.groupId})`);
                } else {
                    console.log(`   ❌ ${i + 1}. 失败: ${r.error}`);
                }
            });

            return results;
        } catch (e) {
            console.error('❌ 克隆失败:', e.message);
            return null;
        }
    };

    // 定义停止克隆函数
    window.stopClone = function() {
        console.log('⏹️ 停止克隆...');
        window.CloneGroupCore.stopCloning();
    };

    // 5. 显示可用命令
    console.log('\n' + '='.repeat(60));
    console.log('📚 可用测试命令:');
    console.log('='.repeat(60));
    console.log('');
    console.log('  testGetGroupInfo("邀请码")');
    console.log('    - 测试获取群组信息');
    console.log('');
    console.log('  testCloneGroup("邀请码", 数量)');
    console.log('    - 测试克隆群组（默认1个）');
    console.log('');
    console.log('  stopClone()');
    console.log('    - 停止正在进行的克隆');
    console.log('');
    console.log('='.repeat(60));

    // 6. 诊断信息
    console.log('\n📋 诊断信息:');
    console.log('   - WPP 版本:', window.WPP?.version || '未知');
    console.log('   - WPP 就绪:', window.WPP?.isReady || false);
    console.log('   - Store 可用:', !!window.Store);
    console.log('   - WPPBridgeClient 可用:', !!window.WPPBridgeClient);

})();
