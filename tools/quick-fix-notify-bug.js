/**
 * 快速修复联系人通知 BUG
 * Quick Fix for Contact Notification Bug
 * 
 * 使用方法：
 * 1. 打开浏览器控制台（F12）
 * 2. 复制此脚本内容并粘贴到控制台
 * 3. 按回车运行
 */

(function() {
    'use strict';
    
    console.log('%c🔧 联系人通知 BUG 快速修复工具', 'font-size: 16px; font-weight: bold; color: #00a884;');
    console.log('='.repeat(60));
    
    // 检查管理器
    if (!window.WUPE_ContactOnlineNotify) {
        console.error('❌ 错误：管理器未找到');
        console.log('请刷新页面后重试');
        return;
    }
    
    const manager = window.WUPE_ContactOnlineNotify;
    
    // 显示当前状态
    console.log('\n📊 当前状态:');
    console.log('  管理器已启用:', manager.isEnabled);
    console.log('  已订阅聊天数:', manager.subscribedChats ? manager.subscribedChats.size : 0);
    
    // 检查配置
    let newConfigValue = null;
    try {
        const configStr = localStorage.getItem('wupe_config');
        if (configStr) {
            const config = JSON.parse(configStr);
            newConfigValue = config.notifications?.contactOnlineOffline;
        }
    } catch (e) {}
    
    console.log('  新配置值:', newConfigValue);
    
    // 判断是否需要修复
    if (newConfigValue === false && manager.isEnabled === true) {
        console.log('\n⚠️ 检测到 BUG：配置已禁用，但管理器仍在运行');
        console.log('\n🔧 开始自动修复...\n');
        
        // 1. 禁用管理器
        manager.disable();
        console.log('✅ 1/4 管理器已禁用');
        
        // 2. 清除旧键
        localStorage.removeItem('contactonlinenotify');
        localStorage.removeItem('contactOnlineNotify');
        localStorage.removeItem('notificaronline');
        console.log('✅ 2/4 旧配置键已清除');
        
        // 3. 确保新配置正确
        try {
            const configStr = localStorage.getItem('wupe_config');
            if (configStr) {
                const config = JSON.parse(configStr);
                if (!config.notifications) {
                    config.notifications = {};
                }
                config.notifications.contactOnlineOffline = false;
                localStorage.setItem('wupe_config', JSON.stringify(config));
                console.log('✅ 3/4 新配置已确认');
            }
        } catch (e) {
            console.error('❌ 更新新配置失败:', e);
        }
        
        // 4. 重新加载设置
        manager.loadSettings();
        console.log('✅ 4/4 设置已重新加载');
        
        // 验证修复
        console.log('\n🎯 验证修复结果:');
        console.log('  管理器已启用:', manager.isEnabled);
        console.log('  已订阅聊天数:', manager.subscribedChats ? manager.subscribedChats.size : 0);
        
        if (manager.isEnabled === false && manager.subscribedChats.size === 0) {
            console.log('\n%c✅ 修复成功！', 'font-size: 14px; font-weight: bold; color: #00a884;');
            console.log('通知功能已完全禁用，不会再收到提示。');
        } else {
            console.log('\n%c⚠️ 修复可能未完全生效', 'font-size: 14px; font-weight: bold; color: #ff9800;');
            console.log('建议刷新页面: location.reload()');
        }
        
    } else if (newConfigValue === false && manager.isEnabled === false) {
        console.log('\n%c✅ 状态正常', 'font-size: 14px; font-weight: bold; color: #00a884;');
        console.log('配置和管理器状态一致，功能已正确禁用。');
        
    } else if (newConfigValue === true) {
        console.log('\n%cℹ️ 功能已启用', 'font-size: 14px; font-weight: bold; color: #2196f3;');
        console.log('如果您想禁用通知，请在设置面板中取消勾选。');
        
    } else {
        console.log('\n%c❓ 配置状态未知', 'font-size: 14px; font-weight: bold; color: #9e9e9e;');
        console.log('请在设置面板中重新配置。');
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('修复工具运行完成');
    console.log('='.repeat(60));
    
})();
