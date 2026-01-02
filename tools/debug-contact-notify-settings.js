/**
 * 调试联系人上线通知设置
 * Debug Contact Online Notification Settings
 * 
 * 使用方法：在浏览器控制台运行此脚本
 */

(function() {
    'use strict';
    
    console.log('='.repeat(80));
    console.log('🔍 联系人上线通知设置调试工具');
    console.log('='.repeat(80));
    
    // 1. 检查管理器状态
    console.log('\n📦 1. 检查管理器状态');
    console.log('-'.repeat(80));
    
    if (window.WUPE_ContactOnlineNotify) {
        const manager = window.WUPE_ContactOnlineNotify;
        console.log('✅ 管理器已加载');
        console.log('状态:', {
            已初始化: manager.isInitialized,
            已启用: manager.isEnabled,
            已订阅聊天数: manager.subscribedChats ? manager.subscribedChats.size : 0,
            监听器数: manager.presenceListeners ? manager.presenceListeners.size : 0,
            日志条数: manager.presenceLog ? manager.presenceLog.length : 0
        });
    } else {
        console.error('❌ 管理器未加载！');
        console.log('可能原因：');
        console.log('1. contact-online-notify.js 未加载');
        console.log('2. 脚本加载失败');
        console.log('3. 页面需要刷新');
    }
    
    // 2. 检查新配置系统
    console.log('\n⚙️ 2. 检查新配置系统 (wupe_config)');
    console.log('-'.repeat(80));
    
    try {
        const configStr = localStorage.getItem('wupe_config');
        if (configStr) {
            const config = JSON.parse(configStr);
            console.log('✅ 新配置系统已找到');
            
            if (config.notifications) {
                console.log('notifications 配置:', config.notifications);
                console.log('contactOnlineOffline 值:', config.notifications.contactOnlineOffline);
                
                if (config.notifications.contactOnlineOffline === true) {
                    console.log('✅ 新配置系统中功能已启用');
                } else if (config.notifications.contactOnlineOffline === false) {
                    console.log('⚠️ 新配置系统中功能已禁用');
                } else {
                    console.log('❓ 新配置系统中值未设置或类型错误');
                }
            } else {
                console.log('⚠️ notifications 配置不存在');
            }
        } else {
            console.log('⚠️ 新配置系统未找到 (wupe_config)');
        }
    } catch (e) {
        console.error('❌ 解析新配置失败:', e);
    }
    
    // 3. 检查旧的 localStorage 键
    console.log('\n🔑 3. 检查旧的 localStorage 键');
    console.log('-'.repeat(80));
    
    const oldKeys = [
        'contactonlinenotify',
        'contactOnlineNotify',
        'notificaronline',
        'downloadstatus',
        'rejeitarchamadas'
    ];
    
    oldKeys.forEach(key => {
        const value = localStorage.getItem(key);
        if (value !== null) {
            console.log(`${key}: ${value}`);
        }
    });
    
    // 4. 检查是否有冲突
    console.log('\n⚠️ 4. 检查配置冲突');
    console.log('-'.repeat(80));
    
    let newConfigValue = null;
    let oldConfigValue = null;
    
    try {
        const configStr = localStorage.getItem('wupe_config');
        if (configStr) {
            const config = JSON.parse(configStr);
            newConfigValue = config.notifications?.contactOnlineOffline;
        }
    } catch (e) {}
    
    const oldKeys2 = ['contactonlinenotify', 'contactOnlineNotify', 'notificaronline'];
    oldConfigValue = oldKeys2.some(key => localStorage.getItem(key) === 'true');
    
    console.log('新配置值:', newConfigValue);
    console.log('旧配置值:', oldConfigValue);
    
    if (newConfigValue !== null && oldConfigValue !== newConfigValue) {
        console.warn('⚠️ 检测到配置冲突！');
        console.warn('新配置系统和旧键的值不一致');
        console.warn('建议：清除旧键，只使用新配置系统');
    } else if (newConfigValue === null && oldConfigValue) {
        console.warn('⚠️ 只有旧配置，没有新配置');
        console.warn('建议：在设置面板中重新保存设置');
    } else {
        console.log('✅ 配置一致');
    }
    
    // 5. 检查管理器实际状态
    console.log('\n🎯 5. 管理器实际状态');
    console.log('-'.repeat(80));
    
    if (window.WUPE_ContactOnlineNotify) {
        const manager = window.WUPE_ContactOnlineNotify;
        console.log('manager.isEnabled:', manager.isEnabled);
        
        if (newConfigValue === false && manager.isEnabled === true) {
            console.error('❌ BUG 确认：配置已禁用，但管理器仍然启用！');
            console.log('这就是您遇到的问题');
        } else if (newConfigValue === true && manager.isEnabled === false) {
            console.warn('⚠️ 配置已启用，但管理器未启用');
        } else {
            console.log('✅ 管理器状态与配置一致');
        }
    }
    
    // 6. 提供修复方案
    console.log('\n🔧 6. 修复方案');
    console.log('-'.repeat(80));
    
    if (window.WUPE_ContactOnlineNotify) {
        const manager = window.WUPE_ContactOnlineNotify;
        
        console.log('方案 1: 手动禁用管理器');
        console.log('运行: window.WUPE_ContactOnlineNotify.disable()');
        console.log('');
        
        console.log('方案 2: 清除旧配置键');
        console.log('运行以下命令:');
        console.log('localStorage.removeItem("contactonlinenotify");');
        console.log('localStorage.removeItem("contactOnlineNotify");');
        console.log('localStorage.removeItem("notificaronline");');
        console.log('');
        
        console.log('方案 3: 重新加载设置');
        console.log('运行: window.WUPE_ContactOnlineNotify.loadSettings()');
        console.log('');
        
        console.log('方案 4: 完整重置');
        console.log('运行以下命令:');
        console.log('window.WUPE_ContactOnlineNotify.disable();');
        console.log('localStorage.removeItem("contactonlinenotify");');
        console.log('localStorage.removeItem("contactOnlineNotify");');
        console.log('localStorage.removeItem("notificaronline");');
        console.log('location.reload();');
    }
    
    // 7. 一键修复
    console.log('\n🚀 7. 一键修复');
    console.log('-'.repeat(80));
    console.log('如果您确认要禁用通知，运行以下命令：');
    console.log('');
    console.log('fixContactNotify()');
    console.log('');
    
    // 暴露修复函数
    window.fixContactNotify = function() {
        console.log('🔧 开始修复...');
        
        // 1. 禁用管理器
        if (window.WUPE_ContactOnlineNotify) {
            window.WUPE_ContactOnlineNotify.disable();
            console.log('✅ 管理器已禁用');
        }
        
        // 2. 清除旧键
        localStorage.removeItem('contactonlinenotify');
        localStorage.removeItem('contactOnlineNotify');
        localStorage.removeItem('notificaronline');
        console.log('✅ 旧配置键已清除');
        
        // 3. 更新新配置
        try {
            const configStr = localStorage.getItem('wupe_config');
            if (configStr) {
                const config = JSON.parse(configStr);
                if (!config.notifications) {
                    config.notifications = {};
                }
                config.notifications.contactOnlineOffline = false;
                localStorage.setItem('wupe_config', JSON.stringify(config));
                console.log('✅ 新配置已更新');
            }
        } catch (e) {
            console.error('❌ 更新新配置失败:', e);
        }
        
        // 4. 重新加载设置
        if (window.WUPE_ContactOnlineNotify) {
            window.WUPE_ContactOnlineNotify.loadSettings();
            console.log('✅ 设置已重新加载');
        }
        
        console.log('');
        console.log('✅ 修复完成！');
        console.log('如果问题仍然存在，请刷新页面: location.reload()');
    };
    
    console.log('\n' + '='.repeat(80));
    console.log('调试完成');
    console.log('='.repeat(80));
    
})();
