/**
 * 测试集成到消息监听器的自动加入群组功能
 * 
 * 使用方法:
 * 1. 在浏览器控制台中运行此脚本
 * 2. 调用 testAutoJoinIntegrated() 查看状态
 * 3. 调用 testAutoJoinWithLink("链接") 测试加入功能
 */

(function() {
    'use strict';
    
    console.log('='.repeat(60));
    console.log('🧪 自动加入群组功能测试工具（集成版）');
    console.log('='.repeat(60));
    
    /**
     * 测试自动加入功能状态
     */
    window.testAutoJoinIntegrated = function() {
        console.log('\n📊 检查自动加入功能状态...\n');
        
        // 1. 检查配置
        const autoJoinEnabled = localStorage.getItem('entralinksgrupos') === 'true';
        console.log('1️⃣ 配置状态:');
        console.log('   entralinksgrupos:', autoJoinEnabled ? '✅ 已启用' : '❌ 未启用');
        
        // 2. 检查消息监听器
        console.log('\n2️⃣ 消息监听器状态:');
        if (window.GroupCommandsMessageListener) {
            console.log('   ✅ GroupCommandsMessageListener 类已加载');
        } else {
            console.log('   ❌ GroupCommandsMessageListener 类未加载');
        }
        
        // 3. 检查 WPP API
        console.log('\n3️⃣ 可用的加入群组 API:');
        const apis = [
            { name: 'WPPBridgeClient.joinGroup', check: () => window.WPPBridgeClient?.joinGroup },
            { name: 'WUPE.group.joinViaLink', check: () => window.WUPE?.group?.joinViaLink },
            { name: 'WPP.group.join', check: () => window.WPP?.group?.join },
            { name: 'Store.GroupInvite', check: () => window.Store?.GroupInvite }
        ];
        
        apis.forEach(api => {
            const available = api.check();
            console.log(`   ${available ? '✅' : '❌'} ${api.name}`);
        });
        
        // 4. 检查历史记录
        console.log('\n4️⃣ 自动加入历史:');
        try {
            const history = JSON.parse(localStorage.getItem('autoJoinHistory') || '[]');
            console.log(`   共 ${history.length} 条记录`);
            if (history.length > 0) {
                console.log('   最近 5 条:');
                history.slice(-5).forEach((record, index) => {
                    const date = new Date(record.timestamp).toLocaleString('zh-CN');
                    console.log(`   ${index + 1}. ${record.inviteCode} - ${date}`);
                });
            }
        } catch (e) {
            console.log('   ❌ 读取历史失败:', e.message);
        }
        
        // 5. 使用建议
        console.log('\n💡 使用建议:');
        if (!autoJoinEnabled) {
            console.log('   ⚠️ 自动加入功能未启用');
            console.log('   执行以下命令启用:');
            console.log('   localStorage.setItem("entralinksgrupos", "true")');
            console.log('   然后刷新页面');
        } else {
            console.log('   ✅ 功能已启用，发送群组链接到任何聊天即可自动加入');
            console.log('   测试命令: testAutoJoinWithLink("https://chat.whatsapp.com/XXXXXX")');
        }
        
        console.log('\n' + '='.repeat(60));
    };
    
    /**
     * 测试加入指定群组链接
     */
    window.testAutoJoinWithLink = async function(link) {
        console.log('\n🧪 测试加入群组链接...\n');
        
        if (!link) {
            console.error('❌ 请提供群组链接');
            console.log('用法: testAutoJoinWithLink("https://chat.whatsapp.com/XXXXXX")');
            return;
        }
        
        // 提取邀请码
        const match = link.match(/chat\.whatsapp\.com\/([A-Za-z0-9]{22})/);
        if (!match) {
            console.error('❌ 无效的群组链接');
            return;
        }
        
        const inviteCode = match[1];
        console.log('📋 邀请码:', inviteCode);
        
        // 检查是否已处理过
        const history = JSON.parse(localStorage.getItem('autoJoinHistory') || '[]');
        const alreadyJoined = history.some(record => record.inviteCode === inviteCode);
        if (alreadyJoined) {
            console.warn('⚠️ 此群组链接已经加入过了');
        }
        
        // 尝试加入
        console.log('\n🔄 尝试加入群组...\n');
        
        try {
            let result = null;
            let method = '';
            
            // 方法1: WPPBridgeClient.joinGroup
            if (window.WPPBridgeClient && window.WPPBridgeClient.joinGroup) {
                method = 'WPPBridgeClient.joinGroup';
                console.log('使用方法:', method);
                result = await window.WPPBridgeClient.joinGroup(inviteCode);
            }
            // 方法2: WUPE.group.joinViaLink
            else if (window.WUPE && window.WUPE.group && window.WUPE.group.joinViaLink) {
                method = 'WUPE.group.joinViaLink';
                console.log('使用方法:', method);
                result = await window.WUPE.group.joinViaLink(inviteCode);
            }
            // 方法3: WPP.group.join
            else if (window.WPP && window.WPP.group && window.WPP.group.join) {
                method = 'WPP.group.join';
                console.log('使用方法:', method);
                result = await window.WPP.group.join(inviteCode);
            }
            // 方法4: Store.GroupInvite
            else if (window.Store && window.Store.GroupInvite) {
                method = 'Store.GroupInvite.sendJoinGroupViaInvite';
                console.log('使用方法:', method);
                result = await window.Store.GroupInvite.sendJoinGroupViaInvite(inviteCode);
            }
            else {
                throw new Error('没有可用的加入群组 API');
            }
            
            console.log('\n✅ 成功加入群组!');
            console.log('结果:', result);
            
            // 记录到历史
            if (!alreadyJoined) {
                history.push({
                    inviteCode,
                    timestamp: Date.now(),
                    date: new Date().toISOString()
                });
                localStorage.setItem('autoJoinHistory', JSON.stringify(history));
                console.log('✅ 已记录到历史');
            }
            
        } catch (error) {
            console.error('\n❌ 加入群组失败:', error);
            console.error('错误详情:', error.message);
        }
        
        console.log('\n' + '='.repeat(60));
    };
    
    /**
     * 切换自动加入功能
     */
    window.toggleAutoJoinIntegrated = function() {
        const currentState = localStorage.getItem('entralinksgrupos') === 'true';
        const newState = !currentState;
        
        localStorage.setItem('entralinksgrupos', newState.toString());
        
        console.log('\n🔄 自动加入功能状态已切换:');
        console.log(`   ${currentState ? '✅ 已启用' : '❌ 已禁用'} → ${newState ? '✅ 已启用' : '❌ 已禁用'}`);
        console.log('\n💡 建议刷新页面以使更改生效');
        console.log('='.repeat(60));
    };
    
    /**
     * 清除自动加入历史
     */
    window.clearAutoJoinHistory = function() {
        localStorage.removeItem('autoJoinHistory');
        console.log('✅ 已清除自动加入历史');
    };
    
    /**
     * 模拟发送群组链接消息
     */
    window.simulateGroupLinkMessage = function(link) {
        console.log('\n🎭 模拟发送群组链接消息...\n');
        
        if (!link) {
            console.error('❌ 请提供群组链接');
            console.log('用法: simulateGroupLinkMessage("https://chat.whatsapp.com/XXXXXX")');
            return;
        }
        
        // 检查是否启用
        const autoJoinEnabled = localStorage.getItem('entralinksgrupos') === 'true';
        if (!autoJoinEnabled) {
            console.warn('⚠️ 自动加入功能未启用，请先启用:');
            console.log('   toggleAutoJoinIntegrated()');
            return;
        }
        
        // 创建一个临时的消息元素
        const chatContainer = document.querySelector('#main');
        if (!chatContainer) {
            console.error('❌ 未找到聊天容器');
            return;
        }
        
        const messageDiv = document.createElement('div');
        messageDiv.setAttribute('data-id', 'test-message-' + Date.now());
        messageDiv.innerHTML = `<span class="selectable-text">${link}</span>`;
        
        chatContainer.appendChild(messageDiv);
        
        console.log('✅ 已模拟发送消息，等待自动加入...');
        console.log('💡 检查控制台日志查看自动加入过程');
        
        // 5秒后移除测试消息
        setTimeout(() => {
            messageDiv.remove();
            console.log('🧹 已清理测试消息');
        }, 5000);
    };
    
    // 自动运行状态检查
    console.log('\n💡 可用命令:');
    console.log('   testAutoJoinIntegrated() - 查看功能状态');
    console.log('   testAutoJoinWithLink("链接") - 测试加入群组');
    console.log('   toggleAutoJoinIntegrated() - 切换功能开关');
    console.log('   clearAutoJoinHistory() - 清除历史记录');
    console.log('   simulateGroupLinkMessage("链接") - 模拟发送消息');
    console.log('\n');
    
    // 自动检查状态
    testAutoJoinIntegrated();
    
})();
