/**
 * 调试克隆群组API - 检查可用的API方法
 * 
 * 在浏览器控制台运行此脚本
 */

(async function() {
    console.log('🔍 [调试] 检查克隆群组API可用性\n');
    console.log('='.repeat(60));
    
    // 测试邀请码
    const testCode = 'I0oElWHnQEQJxbxm2zKiyH'; // 你的邀请码
    
    // 1. 检查 WPPBridgeClient
    console.log('\n1️⃣ WPPBridgeClient:');
    console.log('   存在:', !!window.WPPBridgeClient);
    if (window.WPPBridgeClient) {
        console.log('   .getGroupInfoFromInviteCode:', typeof window.WPPBridgeClient.getGroupInfoFromInviteCode);
        console.log('   .createGroup:', typeof window.WPPBridgeClient.createGroup);
        
        if (window.WPPBridgeClient.getGroupInfoFromInviteCode) {
            try {
                console.log('   🧪 测试获取群组信息...');
                const info = await window.WPPBridgeClient.getGroupInfoFromInviteCode(testCode);
                console.log('   ✅ 成功:', info);
            } catch (e) {
                console.log('   ❌ 失败:', e.message);
            }
        }
    }
    
    // 2. 检查 WPP.group
    console.log('\n2️⃣ WPP.group:');
    console.log('   存在:', !!window.WPP?.group);
    if (window.WPP?.group) {
        console.log('   .getGroupInfoFromInviteCode:', typeof window.WPP.group.getGroupInfoFromInviteCode);
        console.log('   .create:', typeof window.WPP.group.create);
        console.log('   .join:', typeof window.WPP.group.join);
        console.log('   .queryGroupInviteCode:', typeof window.WPP.group.queryGroupInviteCode);
        
        // 列出所有可用方法
        console.log('   所有方法:', Object.keys(window.WPP.group).filter(k => typeof window.WPP.group[k] === 'function'));
        
        if (window.WPP.group.getGroupInfoFromInviteCode) {
            try {
                console.log('   🧪 测试获取群组信息...');
                const info = await window.WPP.group.getGroupInfoFromInviteCode(testCode);
                console.log('   ✅ 成功:', info);
            } catch (e) {
                console.log('   ❌ 失败:', e.message);
            }
        }
        
        // 尝试 queryGroupInviteCode
        if (window.WPP.group.queryGroupInviteCode) {
            try {
                console.log('   🧪 测试 queryGroupInviteCode...');
                const info = await window.WPP.group.queryGroupInviteCode(testCode);
                console.log('   ✅ 成功:', info);
            } catch (e) {
                console.log('   ❌ 失败:', e.message);
            }
        }
    }
    
    // 3. 检查 WUPE.group
    console.log('\n3️⃣ WUPE.group:');
    console.log('   存在:', !!window.WUPE?.group);
    if (window.WUPE?.group) {
        console.log('   .getGroupInfoFromInviteCode:', typeof window.WUPE.group.getGroupInfoFromInviteCode);
        console.log('   .create:', typeof window.WUPE.group.create);
        console.log('   所有方法:', Object.keys(window.WUPE.group).filter(k => typeof window.WUPE.group[k] === 'function'));
        
        if (window.WUPE.group.getGroupInfoFromInviteCode) {
            try {
                console.log('   🧪 测试获取群组信息...');
                const info = await window.WUPE.group.getGroupInfoFromInviteCode(testCode);
                console.log('   ✅ 成功:', info);
            } catch (e) {
                console.log('   ❌ 失败:', e.message);
            }
        }
    }
    
    // 4. 检查 Store
    console.log('\n4️⃣ Store (底层API):');
    console.log('   存在:', !!window.Store);
    if (window.Store) {
        console.log('   .GroupInvite:', !!window.Store.GroupInvite);
        console.log('   .GroupMetadata:', !!window.Store.GroupMetadata);
        console.log('   .Wap:', !!window.Store.Wap);
        
        if (window.Store.GroupInvite) {
            console.log('   GroupInvite 方法:', Object.keys(window.Store.GroupInvite).filter(k => typeof window.Store.GroupInvite[k] === 'function'));
        }
        
        if (window.Store.Wap) {
            console.log('   Wap 方法:', Object.keys(window.Store.Wap).filter(k => typeof window.Store.Wap[k] === 'function'));
        }
    }
    
    // 5. 尝试直接加入群组（这会获取群组信息）
    console.log('\n5️⃣ 尝试通过加入获取信息:');
    if (window.WPP?.group?.join) {
        try {
            console.log('   🧪 测试 WPP.group.join (只获取信息，不实际加入)...');
            // 注意：这个方法会实际加入群组！
            console.log('   ⚠️ 跳过实际测试，避免加入群组');
        } catch (e) {
            console.log('   ❌ 失败:', e.message);
        }
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ 检查完成\n');
    
    // 推荐方案
    console.log('💡 推荐方案:');
    if (window.WPP?.group?.queryGroupInviteCode) {
        console.log('   使用 WPP.group.queryGroupInviteCode');
    } else if (window.WPP?.group?.getGroupInfoFromInviteCode) {
        console.log('   使用 WPP.group.getGroupInfoFromInviteCode');
    } else if (window.WPP?.group?.join) {
        console.log('   使用 WPP.group.join (会实际加入群组)');
    } else {
        console.log('   ❌ 没有可用的API方法');
    }
    
})();
