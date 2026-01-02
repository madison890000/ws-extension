/**
 * 快速诊断联系人通知问题
 * Quick Diagnose Contact Notification Issue
 */

(function() {
    console.log('='.repeat(80));
    console.log('🔍 快速诊断联系人通知问题');
    console.log('='.repeat(80));
    
    // 1. 检查管理器
    console.log('\n1️⃣ 检查管理器状态');
    console.log('-'.repeat(80));
    if (window.WUPE_ContactOnlineNotify) {
        const m = window.WUPE_ContactOnlineNotify;
        console.log('✅ 管理器存在');
        console.log('  isEnabled:', m.isEnabled);
        console.log('  isInitialized:', m.isInitialized);
        console.log('  subscribedChats:', m.subscribedChats ? m.subscribedChats.size : 0);
        console.log('  presenceListeners:', m.presenceListeners ? m.presenceListeners.size : 0);
    } else {
        console.log('❌ 管理器不存在');
    }
    
    // 2. 检查新配置
    console.log('\n2️⃣ 检查新配置系统 (wupe_config)');
    console.log('-'.repeat(80));
    try {
        const config = JSON.parse(localStorage.getItem('wupe_config') || '{}');
        console.log('配置对象:', config);
        if (config.notifications) {
            console.log('notifications:', config.notifications);
            console.log('contactOnlineOffline:', config.notifications.contactOnlineOffline);
        } else {
            console.log('⚠️ notifications 配置不存在');
        }
    } catch (e) {
        console.error('❌ 解析配置失败:', e);
    }
    
    // 3. 检查旧配置
    console.log('\n3️⃣ 检查旧配置键');
    console.log('-'.repeat(80));
    const oldKeys = ['contactonlinenotify', 'contactOnlineNotify', 'notificaronline'];
    oldKeys.forEach(key => {
        const value = localStorage.getItem(key);
        console.log(`  ${key}:`, value);
    });
    
    // 4. 检查定时器
    console.log('\n4️⃣ 检查定时器');
    console.log('-'.repeat(80));
    if (window.WUPE_ContactOnlineNotify) {
        const m = window.WUPE_ContactOnlineNotify;
        console.log('  checkInterval:', m.checkInterval ? '运行中' : '未运行');
    }
    
    // 5. 提供修复命令
    console.log('\n5️⃣ 修复命令');
    console.log('-'.repeat(80));
    console.log('如果功能应该关闭但还在运行，请运行：');
    console.log('');
    console.log('window.WUPE_ContactOnlineNotify.disable();');
    console.log('localStorage.removeItem("contactonlinenotify");');
    console.log('localStorage.removeItem("contactOnlineNotify");');
    console.log('localStorage.removeItem("notificaronline");');
    console.log('const c = JSON.parse(localStorage.getItem("wupe_config")||"{}");');
    console.log('if(!c.notifications)c.notifications={};');
    console.log('c.notifications.contactOnlineOffline=false;');
    console.log('localStorage.setItem("wupe_config",JSON.stringify(c));');
    console.log('location.reload();');
    
    console.log('\n' + '='.repeat(80));
})();
