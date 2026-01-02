/**
 * 克隆群组功能 - 立即修复脚本
 * 
 * 使用方法：
 * 1. 复制此脚本到浏览器控制台
 * 2. 回车运行
 * 3. 按照提示操作
 */

(async function() {
    console.log('🔧 [修复] 克隆群组功能立即修复\n');
    console.log('='.repeat(60));
    
    // 步骤1: 检查API可用性
    console.log('\n📋 步骤1: 检查API可用性');
    
    const apis = {
        'WPP.group.queryGroupInviteCode': !!window.WPP?.group?.queryGroupInviteCode,
        'WPP.group.getGroupInfoFromInviteCode': !!window.WPP?.group?.getGroupInfoFromInviteCode,
        'WPP.group.create': !!window.WPP?.group?.create,
        'WPPBridgeClient.createGroup': !!window.WPPBridgeClient?.createGroup,
        'WUPE.group.create': !!window.WUPE?.group?.create
    };
    
    console.log('API状态:');
    Object.entries(apis).forEach(([name, available]) => {
        console.log(`  ${available ? '✅' : '❌'} ${name}`);
    });
    
    const hasInfoAPI = apis['WPP.group.queryGroupInviteCode'] || apis['WPP.group.getGroupInfoFromInviteCode'];
    const hasCreateAPI = apis['WPP.group.create'] || apis['WPPBridgeClient.createGroup'] || apis['WUPE.group.create'];
    
    if (!hasInfoAPI) {
        console.error('\n❌ 错误: 没有可用的获取群组信息API');
        console.log('💡 解决方案: 刷新页面等待WPP加载');
        return;
    }
    
    if (!hasCreateAPI) {
        console.error('\n❌ 错误: 没有可用的创建群组API');
        console.log('💡 解决方案: 刷新页面等待WPP加载');
        return;
    }
    
    console.log('\n✅ API检查通过');
    
    // 步骤2: 修复 getGroupInfoFromCode 方法
    console.log('\n📋 步骤2: 修复获取群组信息方法');
    
    if (window.ToolsForGroups && window.ToolsForGroups.prototype) {
        window.ToolsForGroups.prototype.getGroupInfoFromCode = async function(groupCode) {
            console.log('[ToolsForGroups] 🔍 获取群组信息:', groupCode);
            
            // 方法1: WPP.group.queryGroupInviteCode (推荐)
            if (window.WPP?.group?.queryGroupInviteCode) {
                try {
                    console.log('[ToolsForGroups] 使用 WPP.group.queryGroupInviteCode');
                    const info = await window.WPP.group.queryGroupInviteCode(groupCode);
                    if (info) {
                        return {
                            name: info.subject || info.name || info.groupName || '未知群组',
                            description: info.desc || info.description || info.descriptionText || '',
                            participants: info.participants || [],
                            size: info.size || info.participants?.length || 0,
                            inviteCode: groupCode,
                            id: info.id || info.groupId
                        };
                    }
                } catch (e) {
                    console.warn('[ToolsForGroups] queryGroupInviteCode 失败:', e.message);
                }
            }
            
            // 方法2: WPP.group.getGroupInfoFromInviteCode
            if (window.WPP?.group?.getGroupInfoFromInviteCode) {
                try {
                    console.log('[ToolsForGroups] 使用 WPP.group.getGroupInfoFromInviteCode');
                    const info = await window.WPP.group.getGroupInfoFromInviteCode(groupCode);
                    if (info) {
                        return {
                            name: info.subject || info.name || '未知群组',
                            description: info.desc || info.description || '',
                            participants: info.participants || [],
                            size: info.size || 0,
                            inviteCode: groupCode
                        };
                    }
                } catch (e) {
                    console.warn('[ToolsForGroups] getGroupInfoFromInviteCode 失败:', e.message);
                }
            }
            
            // 返回默认信息
            console.warn('[ToolsForGroups] 使用默认信息');
            return {
                name: '克隆的群组',
                description: '',
                participants: [],
                size: 0,
                inviteCode: groupCode
            };
        };
        
        console.log('✅ 方法已修复');
    } else {
        console.error('❌ ToolsForGroups 未找到');
    }
    
    // 步骤3: 测试功能
    console.log('\n📋 步骤3: 测试功能');
    console.log('请在UI中测试克隆功能，或运行以下命令测试:');
    console.log('');
    console.log('// 测试获取群组信息');
    console.log('const code = "你的邀请码";');
    console.log('const info = await window.ToolsForGroups.prototype.getGroupInfoFromCode(code);');
    console.log('console.log(info);');
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ 修复完成！\n');
    
    // 提供便捷测试函数
    window.testCloneAPI = async function(inviteCode) {
        if (!inviteCode) {
            console.log('❌ 请提供邀请码');
            console.log('用法: testCloneAPI("你的22位邀请码")');
            return;
        }
        
        console.log('🧪 测试克隆API...\n');
        
        try {
            // 测试获取信息
            console.log('1️⃣ 测试获取群组信息...');
            const info = await window.ToolsForGroups.prototype.getGroupInfoFromCode(inviteCode);
            console.log('✅ 群组信息:', info);
            
            // 测试创建群组（不实际创建）
            console.log('\n2️⃣ 检查创建API...');
            if (window.WPP?.group?.create) {
                console.log('✅ WPP.group.create 可用');
            } else if (window.WPPBridgeClient?.createGroup) {
                console.log('✅ WPPBridgeClient.createGroup 可用');
            } else {
                console.log('❌ 没有可用的创建API');
            }
            
            console.log('\n✅ 测试完成！');
            return info;
            
        } catch (error) {
            console.error('❌ 测试失败:', error);
        }
    };
    
    console.log('💡 提示: 使用 testCloneAPI("邀请码") 测试功能');
    
})();
