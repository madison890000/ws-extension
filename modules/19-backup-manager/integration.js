/**
 * Backup Manager Integration
 * 备份管理器集成接口
 */

window.BackupManagerIntegration = {
    
    /**
     * 初始化集成
     */
    init() {
        
        // 注册全局事件监听器
        this.registerEventListeners();
        
        // 暴露API到全局作用域
        this.exposeGlobalAPI();
        
    },
    
    /**
     * 注册事件监听器
     */
    registerEventListeners() {
        // 监听导出数据事件（原版扩展的事件）
        window.addEventListener('exportadados', this.handleExportDataEvent.bind(this), false);
        
        // 监听接收数据事件
        window.addEventListener('recebedados', this.handleReceiveDataEvent.bind(this), false);
        
        // 监听Chrome存储变化
        if (chrome && chrome.storage && chrome.storage.onChanged) {
            chrome.storage.onChanged.addListener(this.handleStorageChange.bind(this));
        }
        
    },
    
    /**
     * 暴露全局API
     */
    exposeGlobalAPI() {
        // 主要API对象
        window.BackupManager = {
            // 显示备份管理器界面
            show: async function() {
                return await window.BackupManagerUI.show();
            },
            
            // 直接导出设置
            exportSettings: async function() {
                return await window.BackupManagerCore.exportAllSettings();
            },
            
            // 直接导入设置
            importSettings: async function(file) {
                return await window.BackupManagerCore.importSettingsFromFile(file);
            },
            
            // 获取当前设置
            getCurrentSettings: async function() {
                return await window.BackupManagerStorage.getAllExtensionData();
            },
            
            // 检查模块是否可用
            isAvailable: function() {
                return !!(window.BackupManagerCore && 
                         window.BackupManagerUI && 
                         window.BackupManagerStorage);
            },
            
            // 模块版本
            version: '1.0.0'
        };
        
        // 兼容性别名（与原版保持一致）
        window.Te = window.BackupManager.show; // 原版的函数名
        
    },
    
    /**
     * 处理导出数据事件（兼容原版）
     * @param {CustomEvent} event - 事件对象
     */
    handleExportDataEvent(event) {
        console.log('📤 接收到导出数据事件:', event.detail);
        
        // 触发数据收集和导出
        if (event.detail && event.detail.msg === 'now') {
            // 异步处理以避免阻塞
            setTimeout(() => {
                window.BackupManagerCore.exportAllSettings();
            }, 100);
        }
    },
    
    /**
     * 处理接收数据事件（兼容原版）
     * @param {CustomEvent} event - 事件对象
     */
    handleReceiveDataEvent(event) {
        console.log('📥 接收到数据事件:', event.detail);
        
        // 可以在这里处理接收到的数据
        if (event.detail && event.detail.msg) {
            // 数据已通过事件传递，可能需要进一步处理
            console.log('✅ 数据接收处理完成');
        }
    },
    
    /**
     * 处理Chrome存储变化
     * @param {Object} changes - 变化的项目
     * @param {string} namespace - 存储命名空间
     */
    handleStorageChange(changes, namespace) {
        if (namespace === 'local') {
            // 可以在这里监控重要配置的变化
            const importantKeys = ['workflow', 'msgautosalvas', 'msgautoprogramadas'];
            
            for (const key of importantKeys) {
                if (changes[key]) {
                    console.log(`🔄 重要配置项变化: ${key}`, changes[key]);
                }
            }
        }
    },
    
    /**
     * 与原版函数的兼容性包装
     */
    createCompatibilityWrappers() {
        // 如果需要与原版完全兼容，可以在这里创建包装函数
        
        // 原版的 Pf 函数 - 导出函数
        if (!window.Pf) {
            window.Pf = function() {
                console.log('🔄 调用兼容性导出函数');
                window.BackupManager.exportSettings();
            };
        }
        
        // 原版的 Qf 函数 - 导入函数
        if (!window.Qf) {
            window.Qf = function() {
                console.log('🔄 调用兼容性导入函数');
                // 需要文件输入，这里提供一个默认行为
                const fileInput = document.getElementById('arquivoimportar') || 
                                 document.getElementById('backupFileInput');
                if (fileInput && fileInput.files[0]) {
                    window.BackupManager.importSettings(fileInput.files[0]);
                } else {
                    window.BackupManagerCore.showFileSelectionError();
                }
            };
        }
        
    },
    
    /**
     * 检查扩展环境
     * @returns {boolean} 环境是否正常
     */
    checkEnvironment() {
        const checks = [
            { name: 'Chrome Extension API', check: () => !!(chrome && chrome.runtime) },
            { name: 'Chrome Storage API', check: () => !!(chrome && chrome.storage) },
            { name: 'LocalStorage', check: () => !!localStorage },
            { name: 'JSON Support', check: () => !!(JSON && JSON.stringify && JSON.parse) }
        ];
        
        const failed = checks.filter(check => !check.check());
        
        if (failed.length > 0) {
            console.error('❌ 环境检查失败:', failed.map(f => f.name));
            return false;
        }
        
        console.log('✅ 环境检查通过');
        return true;
    },
    
    /**
     * 获取用户信息（用于文件命名等）
     * @returns {Object} 用户信息
     */
    getUserInfo() {
        const userInfo = {
            id: 'unknown',
            name: 'whatsup-user',
            phone: 'unknown'
        };
        
        // 尝试从各种来源获取用户信息
        if (window.mEandMe && window.mEandMe !== null && window.mEandMe.user && window.mEandMe.user !== '0000000000') {
            userInfo.id = window.mEandMe.user;
            userInfo.name = window.mEandMe.user;
        }
        
        // 从localStorage获取
        const savedUser = localStorage.getItem('whatsup_user_id') ||
                         localStorage.getItem('current_user') ||
                         localStorage.getItem('user_phone');
        if (savedUser) {
            userInfo.id = savedUser;
            userInfo.name = savedUser;
        }
        
        return userInfo;
    },
    
    /**
     * 记录使用统计（如果需要）
     * @param {string} action - 操作类型
     * @param {Object} data - 额外数据
     */
    logUsage(action, data = {}) {
        try {
            const logEntry = {
                timestamp: Date.now(),
                action: action,
                user: this.getUserInfo().id,
                data: data,
                version: window.BackupManager.version
            };
            
            // 可以发送到分析服务或本地存储
            console.log('📊 使用统计:', logEntry);
            
            // 暂时存储到localStorage（可选）
            const logs = JSON.parse(localStorage.getItem('whatsup_backup_logs') || '[]');
            logs.push(logEntry);
            
            // 保留最近100条记录
            if (logs.length > 100) {
                logs.splice(0, logs.length - 100);
            }
            
            localStorage.setItem('whatsup_backup_logs', JSON.stringify(logs));
            
        } catch (error) {
            console.error('❌ 记录使用统计失败:', error);
        }
    }
};

