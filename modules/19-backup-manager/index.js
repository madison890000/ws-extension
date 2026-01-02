/**
 * Backup Manager Module Entry Point
 * 备份管理器模块主入口
 * 
 * 这个模块提供完整的扩展设置备份和恢复功能
 * 完全复刻原版 WhatsUp 的 Export/Import Backup 功能
 */

console.log('[Backup Manager] 📦 index.js 开始执行');

(function() {
    'use strict';
    
    // 检查依赖的组件是否已加载
    const checkDependencies = () => {
        const deps = {
            BackupManagerCore: !!window.BackupManagerCore,
            BackupManagerUI: !!window.BackupManagerUI,
            BackupManagerStorage: !!window.BackupManagerStorage,
            BackupManagerLocales: !!window.BackupManagerLocales,
            BackupManagerIntegration: !!window.BackupManagerIntegration
        };
        
        const missing = Object.keys(deps).filter(key => !deps[key]);
        
        if (missing.length > 0) {
            console.warn('[Backup Manager] ⚠️ 缺少依赖:', missing);
            return false;
        }
        
        console.log('[Backup Manager] ✅ 所有依赖已加载');
        return true;
    };
    
    // 初始化模块
    const initializeModule = () => {
        try {
            console.log('[Backup Manager] 🔧 开始初始化...');
            
            // 检查依赖
            if (!checkDependencies()) {
                console.error('[Backup Manager] ❌ 依赖检查失败');
                return false;
            }
            
            // 初始化集成接口
            if (window.BackupManagerIntegration && typeof window.BackupManagerIntegration.init === 'function') {
                window.BackupManagerIntegration.init();
                console.log('[Backup Manager] ✅ Integration 已初始化');
            } else {
                console.error('[Backup Manager] ❌ BackupManagerIntegration 不可用');
                return false;
            }
            
            // 验证 BackupManager 全局对象
            if (window.BackupManager && typeof window.BackupManager.show === 'function') {
                console.log('[Backup Manager] ✅ BackupManager 对象已创建');
                console.log('[Backup Manager] 📋 可用方法:', Object.keys(window.BackupManager));
            } else {
                console.error('[Backup Manager] ❌ BackupManager 对象未创建');
                return false;
            }
            
            console.log('[Backup Manager] 🎉 初始化完成');
            
            // 触发就绪事件
            window.dispatchEvent(new CustomEvent('backupManagerReady', {
                detail: { timestamp: Date.now() }
            }));
            
            return true;
            
        } catch (error) {
            console.error('[Backup Manager] ❌ 初始化失败:', error);
            return false;
        }
    };
    
    // 延迟初始化以确保所有依赖已加载
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(initializeModule, 200);
        });
    } else {
        setTimeout(initializeModule, 200);
    }
    
})();

console.log('[Backup Manager] ✅ index.js 加载完成');
