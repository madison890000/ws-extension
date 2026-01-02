/**
 * Backup Manager Loader
 * 按需加载备份管理器模块
 * 
 * 在 Content Script 环境中运行，使用 chrome API 加载模块
 */

(function() {
    'use strict';
    
    console.log('[Backup Manager] 🚀 初始化备份管理器加载器...');
    
    /**
     * 备份管理器加载器
     */
    class BackupManagerLoader {
        constructor() {
            this.isLoaded = false;
            this.isLoading = false;
            this.loadPromise = null;
        }
        
        /**
         * 加载备份管理器
         */
        async load() {
            if (this.isLoaded) {
                console.log('[Backup Manager] ✅ 已加载，返回现有实例');
                return window.BackupManager;
            }
            
            if (this.isLoading) {
                console.log('[Backup Manager] ⏳ 正在加载中...');
                return this.loadPromise;
            }
            
            console.log('[Backup Manager] 🔄 开始加载模块...');
            this.isLoading = true;
            
            this.loadPromise = this._performLoad();
            
            try {
                await this.loadPromise;
                this.isLoaded = true;
                console.log('[Backup Manager] ✅ 加载完成');
                return window.BackupManager;
            } catch (error) {
                console.error('[Backup Manager] ❌ 加载失败:', error);
                throw error;
            } finally {
                this.isLoading = false;
            }
        }
        
        /**
         * 执行加载
         */
        async _performLoad() {
            const modules = [
                'modules/19-backup-manager/locales.js',
                'modules/19-backup-manager/storage.js',
                'modules/19-backup-manager/core.js',
                'modules/19-backup-manager/ui.js',
                'modules/19-backup-manager/integration.js'
            ];
            
            // 加载样式
            await this._loadStyle('modules/19-backup-manager/styles.css');
            
            // 按顺序加载脚本
            for (const modulePath of modules) {
                await this._injectScript(modulePath);
                await new Promise(resolve => setTimeout(resolve, 50));
            }
            
            // 等待模块就绪
            await this._waitForReady();
            
            // 初始化集成
            if (window.BackupManagerIntegration) {
                window.BackupManagerIntegration.init();
            }
        }
        
        /**
         * 注入脚本到页面
         */
        _injectScript(path) {
            return new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = chrome.runtime.getURL(path);
                script.onload = () => {
                    console.log(`[Backup Manager] ✅ 加载: ${path}`);
                    resolve();
                };
                script.onerror = () => reject(new Error(`Failed to load: ${path}`));
                (document.head || document.documentElement).appendChild(script);
            });
        }
        
        /**
         * 加载样式
         */
        _loadStyle(path) {
            return new Promise((resolve, reject) => {
                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = chrome.runtime.getURL(path);
                link.onload = () => {
                    console.log(`[Backup Manager] ✅ 样式加载: ${path}`);
                    resolve();
                };
                link.onerror = () => reject(new Error(`Failed to load style: ${path}`));
                (document.head || document.documentElement).appendChild(link);
            });
        }
        
        /**
         * 等待模块就绪
         */
        async _waitForReady() {
            for (let i = 0; i < 50; i++) {
                if (window.BackupManager && typeof window.BackupManager.show === 'function') {
                    console.log('[Backup Manager] ✅ 模块已就绪');
                    return;
                }
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            throw new Error('Backup Manager failed to initialize');
        }
        
        /**
         * 显示备份管理器
         */
        async show() {
            await this.load();
            if (window.BackupManager && typeof window.BackupManager.show === 'function') {
                return window.BackupManager.show();
            }
            throw new Error('BackupManager.show is not available');
        }
    }
    
    // 创建全局实例
    const loader = new BackupManagerLoader();
    
    // 暴露到全局
    window.BackupManagerLoader = loader;
    window.loadBackupManager = () => loader.load();
    window.showBackupManager = () => loader.show();
    
    console.log('[Backup Manager] ✅ 加载器已初始化');
    
})();

