/**
 * Backup Manager Lazy Loader
 * 备份管理器懒加载器
 * 
 * 按需加载备份管理器模块，优化初始页面加载性能
 */

(function() {
    'use strict';
    
    /**
     * 备份管理器懒加载器类
     */
    class BackupManagerLazyLoader {
        constructor() {
            this.isLoaded = false;
            this.isLoading = false;
            this.loadPromise = null;
            this.moduleInstance = null;
            
            // 模块配置
            this.MODULE_PATH = 'modules/19-backup-manager/';
            this.REQUIRED_SCRIPTS = [
                'locales.js',
                'storage.js',
                'core.js',
                'ui.js',
                'integration.js'
            ];
            this.STYLES = ['styles.css'];
            
            console.log('🔄 BackupManagerLazyLoader 已创建');
        }
        
        /**
         * 加载备份管理器模块
         * @returns {Promise<Object>} 模块实例
         */
        async load() {
            if (this.isLoaded && this.moduleInstance) {
                console.log('✅ 备份管理器已加载，返回现有实例');
                return this.moduleInstance;
            }
            
            if (this.isLoading) {
                console.log('⏳ 备份管理器正在加载，等待完成...');
                return this.loadPromise;
            }
            
            console.log('🚀 开始加载备份管理器模块...');
            this.isLoading = true;
            
            this.loadPromise = this.performLoad();
            
            try {
                const result = await this.loadPromise;
                this.isLoaded = true;
                this.moduleInstance = result;
                console.log('✅ 备份管理器模块加载完成');
                return result;
            } catch (error) {
                console.error('❌ 备份管理器加载失败:', error);
                this.isLoading = false;
                throw error;
            } finally {
                this.isLoading = false;
            }
        }
        
        /**
         * 执行实际的加载操作
         * @returns {Promise<Object>} 模块实例
         */
        async performLoad() {
            try {
                // 1. 加载样式文件
                await this.loadStyles();
                
                // 2. 按顺序加载JavaScript文件
                await this.loadScripts();
                
                // 3. 等待模块初始化完成
                await this.waitForModuleReady();
                
                // 4. 初始化集成接口
                await this.initializeIntegration();
                
                // 5. 返回模块实例
                return this.getModuleInstance();
                
            } catch (error) {
                console.error('❌ 执行加载失败:', error);
                throw error;
            }
        }
        
        /**
         * 初始化集成接口
         * @returns {Promise<void>}
         */
        async initializeIntegration() {
            console.log('🔧 初始化集成接口...');
            
            if (window.BackupManagerIntegration && typeof window.BackupManagerIntegration.init === 'function') {
                window.BackupManagerIntegration.init();
                console.log('✅ BackupManagerIntegration 已初始化');
            } else {
                console.warn('⚠️ BackupManagerIntegration.init 不可用');
            }
            
            // 创建兼容性包装器
            if (window.BackupManagerIntegration && typeof window.BackupManagerIntegration.createCompatibilityWrappers === 'function') {
                window.BackupManagerIntegration.createCompatibilityWrappers();
                console.log('✅ 兼容性包装器已创建');
            }
            
            // 验证 BackupManager 全局对象是否已创建
            if (window.BackupManager) {
                console.log('✅ window.BackupManager 已创建');
            } else {
                console.warn('⚠️ window.BackupManager 未创建');
            }
        }
        
        /**
         * 加载样式文件
         * @returns {Promise<void>}
         */
        async loadStyles() {
            console.log('📦 加载备份管理器样式...');
            
            const promises = this.STYLES.map(filename => {
                return new Promise((resolve, reject) => {
                    const link = document.createElement('link');
                    link.rel = 'stylesheet';
                    link.type = 'text/css';
                    link.href = chrome.runtime.getURL(this.MODULE_PATH + filename);
                    
                    link.onload = () => {
                        console.log(`✅ 样式加载成功: ${filename}`);
                        resolve();
                    };
                    
                    link.onerror = (error) => {
                        console.error(`❌ 样式加载失败: ${filename}`, error);
                        reject(new Error(`Failed to load style: ${filename}`));
                    };
                    
                    (document.head || document.documentElement).appendChild(link);
                });
            });
            
            await Promise.all(promises);
            console.log('✅ 所有样式文件加载完成');
        }
        
        /**
         * 加载JavaScript脚本
         * @returns {Promise<void>}
         */
        async loadScripts() {
            console.log('📦 加载备份管理器脚本...');
            
            // 按顺序加载脚本（确保依赖关系正确）
            for (const filename of this.REQUIRED_SCRIPTS) {
                await this.loadScript(filename);
                // 给每个脚本一些初始化时间
                await new Promise(resolve => setTimeout(resolve, 50));
            }
            
            console.log('✅ 所有脚本文件加载完成');
            
            // 立即检查哪些模块已经可用
            const immediateCheck = this.checkModuleAvailability(true);
            console.log('📊 立即可用性检查:', immediateCheck);
        }
        
        /**
         * 加载单个脚本文件
         * @param {string} filename - 文件名
         * @returns {Promise<void>}
         */
        loadScript(filename) {
            return new Promise((resolve, reject) => {
                console.log(`📄 加载脚本: ${filename}`);
                
                const script = document.createElement('script');
                script.src = chrome.runtime.getURL(this.MODULE_PATH + filename);
                script.type = 'text/javascript';
                
                script.onload = () => {
                    console.log(`✅ 脚本加载成功: ${filename}`);
                    resolve();
                };
                
                script.onerror = (error) => {
                    console.error(`❌ 脚本加载失败: ${filename}`, error);
                    reject(new Error(`Failed to load script: ${filename}`));
                };
                
                (document.head || document.documentElement).appendChild(script);
            });
        }
        
        /**
         * 等待模块完全初始化
         * @returns {Promise<void>}
         */
        async waitForModuleReady() {
            console.log('⏳ 等待备份管理器模块就绪...');
            
            const maxAttempts = 50; // 5秒超时
            const checkInterval = 100; // 100ms检查间隔
            
            for (let i = 0; i < maxAttempts; i++) {
                const availability = this.checkModuleAvailability(true); // 详细检查
                
                if (availability.allReady) {
                    console.log('✅ 备份管理器模块已就绪');
                    return;
                }
                
                // 每10次尝试输出一次状态
                if (i % 10 === 0 && i > 0) {
                    console.log(`⏳ 等待中... (${i}/${maxAttempts})`, availability);
                }
                
                await new Promise(resolve => setTimeout(resolve, checkInterval));
            }
            
            // 最后一次详细检查，输出缺失的模块
            const finalCheck = this.checkModuleAvailability(true);
            console.error('❌ 模块初始化超时，缺失的模块:', finalCheck.missing);
            
            throw new Error(`Backup Manager module failed to initialize within timeout. Missing: ${finalCheck.missing.join(', ')}`);
        }
        
        /**
         * 检查模块是否可用
         * @param {boolean} detailed - 是否返回详细信息
         * @returns {boolean|Object} 是否可用或详细状态
         */
        checkModuleAvailability(detailed = false) {
            const modules = {
                BackupManagerCore: !!window.BackupManagerCore,
                BackupManagerUI: !!window.BackupManagerUI,
                BackupManagerStorage: !!window.BackupManagerStorage,
                BackupManagerLocales: !!window.BackupManagerLocales,
                BackupManagerIntegration: !!window.BackupManagerIntegration
            };
            
            if (!detailed) {
                return Object.values(modules).every(v => v);
            }
            
            // 返回详细信息
            const missing = Object.keys(modules).filter(key => !modules[key]);
            const ready = Object.keys(modules).filter(key => modules[key]);
            
            return {
                allReady: missing.length === 0,
                modules: modules,
                missing: missing,
                ready: ready,
                readyCount: ready.length,
                totalCount: Object.keys(modules).length
            };
        }
        
        /**
         * 获取模块实例
         * @returns {Object} 模块API对象
         */
        getModuleInstance() {
            if (!this.checkModuleAvailability()) {
                throw new Error('Backup Manager module not available');
            }
            
            // 返回统一的API接口
            return {
                // 显示备份管理器UI
                show: () => window.BackupManagerUI.show(),
                
                // 导出设置
                exportSettings: () => window.BackupManagerCore.exportAllSettings(),
                
                // 导入设置
                importSettings: (file) => window.BackupManagerCore.importSettingsFromFile(file),
                
                // 获取所有数据
                getAllData: () => window.BackupManagerStorage.getAllExtensionData(),
                
                // 检查是否可用
                isAvailable: () => this.checkModuleAvailability(),
                
                // 模块信息
                version: '1.0.0',
                name: 'BackupManager',
                
                // 内部组件访问（调试用）
                _core: window.BackupManagerCore,
                _ui: window.BackupManagerUI,
                _storage: window.BackupManagerStorage,
                _locales: window.BackupManagerLocales,
                _integration: window.BackupManagerIntegration
            };
        }
        
        /**
         * 加载并显示备份管理器
         * @returns {Promise<void>}
         */
        async loadAndShow() {
            try {
                console.log('🎯 加载并显示备份管理器...');
                
                // 加载模块
                const module = await this.load();
                
                // 显示界面
                await module.show();
                
                console.log('✅ 备份管理器已显示');
                
            } catch (error) {
                console.error('❌ 加载并显示备份管理器失败:', error);
                this.showErrorNotification(error);
                throw error;
            }
        }
        
        /**
         * 显示错误通知
         * @param {Error} error - 错误对象
         */
        showErrorNotification(error) {
            const message = `Failed to load Backup Manager: ${error.message}`;
            
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    title: 'Loading Error',
                    text: message,
                    icon: 'error',
                    confirmButtonText: 'OK'
                });
            } else if (typeof toastr !== 'undefined') {
                toastr.error(message, 'Loading Error');
            } else {
                console.error('📢', message);
            }
        }
        
        /**
         * 卸载模块（清理资源）
         */
        unload() {
            console.log('🧹 卸载备份管理器模块...');
            
            this.isLoaded = false;
            this.isLoading = false;
            this.loadPromise = null;
            this.moduleInstance = null;
            
            // 清理全局对象（可选）
            // 注意：这可能会影响其他依赖该模块的功能
            /*
            delete window.BackupManager;
            delete window.BackupManagerCore;
            delete window.BackupManagerUI;
            delete window.BackupManagerStorage;
            delete window.BackupManagerLocales;
            delete window.BackupManagerIntegration;
            */
            
            console.log('✅ 备份管理器模块已卸载');
        }
        
        /**
         * 预加载模块（不显示界面）
         * @returns {Promise<Object>}
         */
        async preload() {
            console.log('🔄 预加载备份管理器模块...');
            return await this.load();
        }
    }
    
    // 创建全局实例
    const loader = new BackupManagerLazyLoader();
    
    // 暴露到全局作用域
    window.BackupManagerLazyLoader = loader;
    
    // 提供便捷方法
    window.loadBackupManager = () => loader.load();
    window.showBackupManager = () => loader.loadAndShow();
    
    // 提供调试方法
    window.checkBackupManagerStatus = () => {
        console.log('🔍 检查备份管理器状态...');
        console.log('Loader状态:', {
            isLoaded: loader.isLoaded,
            isLoading: loader.isLoading,
            moduleInstance: !!loader.moduleInstance
        });
        
        const availability = loader.checkModuleAvailability(true);
        console.log('模块可用性:', availability);
        
        if (window.BackupManager) {
            console.log('✅ window.BackupManager 已创建');
            console.log('BackupManager API:', Object.keys(window.BackupManager));
        } else {
            console.log('❌ window.BackupManager 不存在');
        }
        
        return availability;
    };
    
    console.log('✅ BackupManagerLazyLoader 已初始化');
    console.log('💡 调试提示: 运行 window.checkBackupManagerStatus() 查看模块状态');
    
})();

