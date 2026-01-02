/**
 * 🔧 修复联系人上线下线通知一直开启的问题
 * Fix for contact online/offline notification always being enabled
 * 
 * 在 WhatsApp Web 控制台中运行此脚本
 * 
 * 使用方法：复制整个脚本到 WhatsApp Web 的控制台中运行
 */

(function() {
    console.log('='.repeat(60));
    console.log('🔧 联系人通知 - 强制关闭工具');
    console.log('='.repeat(60));
    
    // 1. 检查当前状态
    console.log('\n📋 当前状态:');
    if (window.WUPE_ContactOnlineNotify) {
        const mgr = window.WUPE_ContactOnlineNotify;
        console.log('  isEnabled:', mgr.isEnabled);
        console.log('  isInitialized:', mgr.isInitialized);
        console.log('  subscribedChats:', mgr.subscribedChats?.size || 0);
        console.log('  presenceListeners:', mgr.presenceListeners?.size || 0);
        console.log('  checkInterval:', mgr.checkInterval ? '运行中' : '已停止');
    } else {
        console.log('  管理器未加载');
    }
    
    // 2. 强制停止所有监听
    console.log('\n🛑 强制停止所有监听...');
    
    if (window.WUPE_ContactOnlineNotify) {
        const mgr = window.WUPE_ContactOnlineNotify;
        
        // 强制设置 isEnabled 为 false
        mgr.isEnabled = false;
        console.log('  ✅ 已设置 isEnabled = false');
        
        // 移除所有 presence 监听器
        if (mgr.presenceListeners && mgr.presenceListeners.size > 0) {
            mgr.presenceListeners.forEach((listeners, chatId) => {
                try {
                    const chat = window.Store?.Chat?.get(chatId);
                    if (chat && chat.presence && chat.presence.off) {
                        if (typeof listeners === 'object' && !Array.isArray(listeners)) {
                            Object.entries(listeners).forEach(([eventName, listener]) => {
                                chat.presence.off(eventName, listener);
                            });
                        } else {
                            chat.presence.off('change:isOnline', listeners);
                        }
                    }
                } catch (e) {}
            });
            mgr.presenceListeners.clear();
            console.log('  ✅ 已移除所有 presence 监听器');
        }
        
        // 清除订阅的聊天
        if (mgr.subscribedChats) {
            mgr.subscribedChats.clear();
            console.log('  ✅ 已清除订阅的聊天');
        }
        
        // 停止定期检查
        if (mgr.checkInterval) {
            clearInterval(mgr.checkInterval);
            mgr.checkInterval = null;
            console.log('  ✅ 已停止定期检查');
        }
        
        // 调用 stop 方法（如果存在）
        if (typeof mgr.stop === 'function') {
            mgr.stop();
            console.log('  ✅ 已调用 stop() 方法');
        }
    }
    
    // 3. 清除所有相关的 localStorage 键
    console.log('\n🧹 清除 localStorage...');
    const oldKeys = ['contactonlinenotify', 'contactOnlineNotify', 'notificaronline'];
    oldKeys.forEach(key => {
        localStorage.removeItem(key);
    });
    console.log('  ✅ 已清除旧键:', oldKeys.join(', '));
    
    // 4. 更新 wupe_config
    try {
        const config = JSON.parse(localStorage.getItem('wupe_config') || '{}');
        if (!config.notifications) {
            config.notifications = {};
        }
        config.notifications.contactOnlineOffline = false;
        localStorage.setItem('wupe_config', JSON.stringify(config));
        console.log('  ✅ 已更新 wupe_config.notifications.contactOnlineOffline = false');
    } catch (e) {
        console.log('  ❌ 更新 wupe_config 失败:', e.message);
    }
    
    // 5. 停止 injected-features 中的监控（如果存在）
    // 检查 FeatureManager（可能是全局变量或挂载在不同位置）
    const featureManagers = [
        window.WUPE_InjectedFeatures,
        window.FeatureManager,
        window.WUPE?.FeatureManager
    ].filter(Boolean);
    
    featureManagers.forEach(fm => {
        // 停止 presenceMonitor 定时器
        if (fm.intervals?.presenceMonitor) {
            clearInterval(fm.intervals.presenceMonitor);
            fm.intervals.presenceMonitor = null;
            console.log('  ✅ 已停止 FeatureManager 的 presenceMonitor');
        }
        // 设置功能标志为 false
        if (fm.features) {
            fm.features.contactOnlineNotify = false;
            console.log('  ✅ 已设置 FeatureManager.features.contactOnlineNotify = false');
        }
        // 调用 stopPresenceMonitoring（如果存在）
        if (typeof fm.stopPresenceMonitoring === 'function') {
            fm.stopPresenceMonitoring();
            console.log('  ✅ 已调用 stopPresenceMonitoring()');
        }
    });
    
    if (featureManagers.length === 0) {
        console.log('  ⚠️ 未找到 FeatureManager 实例');
    }
    
    // 6. 验证修复结果
    console.log('\n' + '='.repeat(60));
    console.log('✅ 修复完成！');
    console.log('='.repeat(60));
    
    console.log('\n📋 修复后状态:');
    if (window.WUPE_ContactOnlineNotify) {
        const mgr = window.WUPE_ContactOnlineNotify;
        console.log('  isEnabled:', mgr.isEnabled);
        console.log('  subscribedChats:', mgr.subscribedChats?.size || 0);
        console.log('  presenceListeners:', mgr.presenceListeners?.size || 0);
        console.log('  checkInterval:', mgr.checkInterval ? '运行中' : '已停止');
    }
    
    console.log('\n💡 如果通知仍然出现，请刷新页面');
})();
