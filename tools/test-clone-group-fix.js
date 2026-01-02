/**
 * 克隆群组功能修复测试脚本
 * 在 WhatsApp Web 控制台中运行此脚本来测试修复
 */

(async function() {
    console.log('='.repeat(60));
    console.log('🔧 克隆群组功能修复测试');
    console.log('='.repeat(60));

    // 测试群组邀请码（请替换为实际的邀请码）
    const testInviteCode = 'I0oElWHnQEQJxbxm2zKiyH';

    console.log('\n📋 测试邀请码:', testInviteCode);

    // 1. 测试 API 可用性
    console.log('\n' + '='.repeat(40));
    console.log('1️⃣ 检查 API 可用性');
    console.log('='.repeat(40));

    const apis = {
        'WPPBridgeClient': !!window.WPPBridgeClient,
        'WPPBridgeClient.getGroupInfoFromInviteCode': !!window.WPPBridgeClient?.getGroupInfoFromInviteCode,
        'WPPBridgeClient.createGroup': !!window.WPPBridgeClient?.createGroup,
        'WPPBridgeClient.setGroupIcon': !!window.WPPBridgeClient?.setGroupIcon,
        'window.require': typeof window.require === 'function',
        'WPP.group.getGroupInfoFromInviteCode': !!window.WPP?.group?.getGroupInfoFromInviteCode,
        'WPP.group.create': !!window.WPP?.group?.create,
        'Store.GroupInvite.queryGroupInvite': !!window.Store?.GroupInvite?.queryGroupInvite,
        'CloneGroupCore': !!window.CloneGroupCore
    };

    for (const [api, available] of Object.entries(apis)) {
        console.log(`  ${available ? '✅' : '❌'} ${api}`);
    }

    // 2. 测试桥接方法
    console.log('\n' + '='.repeat(40));
    console.log('2️⃣ 测试桥接方法 (WPPBridgeClient)');
    console.log('='.repeat(40));

    // 方法 A: WPPBridgeClient.getGroupInfoFromInviteCode (推荐)
    console.log('\n📌 方法 A: WPPBridgeClient.getGroupInfoFromInviteCode');
    try {
        if (window.WPPBridgeClient?.getGroupInfoFromInviteCode) {
            const result = await window.WPPBridgeClient.getGroupInfoFromInviteCode(testInviteCode);
            console.log('  ✅ 成功!');
            console.log('  结果:', result);
            if (result) {
                console.log('  群组名称:', result.subject);
                console.log('  群组 ID:', result.id);
                console.log('  群组大小:', result.size);
                console.log('  使用方法:', result._method);
            }
        } else {
            console.log('  ❌ WPPBridgeClient.getGroupInfoFromInviteCode 不可用');
        }
    } catch (e) {
        console.log('  ❌ 失败:', e.message);
    }

    // 3. 测试 CloneGroupCore
    console.log('\n' + '='.repeat(40));
    console.log('3️⃣ 测试 CloneGroupCore.getGroupInfoFromLink');
    console.log('='.repeat(40));

    try {
        if (window.CloneGroupCore?.getGroupInfoFromLink) {
            const result = await window.CloneGroupCore.getGroupInfoFromLink(testInviteCode);
            console.log('  ✅ 成功!');
            console.log('  结果:', result);
        } else {
            console.log('  ❌ CloneGroupCore 未加载');
        }
    } catch (e) {
        console.log('  ❌ 失败:', e.message);
    }

    console.log('\n' + '='.repeat(60));
    console.log('🏁 测试完成');
    console.log('='.repeat(60));
    console.log('\n💡 如果桥接方法成功，克隆功能应该可以正常工作了！');
    console.log('\n⚠️ 如果仍然失败，可能的原因:');
    console.log('   1. 邀请链接已过期或无效');
    console.log('   2. 需要刷新页面重新加载扩展');
    console.log('   3. WPP Bridge 未正确初始化');

})();
