/**
 * Backup Manager Core
 * 备份管理器核心逻辑
 */

window.BackupManagerCore = {
    
    // 配置常量
    MAX_FILE_SIZE_MB: 500,
    SUPPORTED_FILE_TYPES: ['application/json', 'text/json'],
    
    /**
     * 导出所有设置
     * @returns {Promise<boolean>} 导出是否成功
     */
    async exportAllSettings() {
        try {
            console.log('🚀 开始导出所有设置...');
            
            // 显示导出进度
            this.showExportProgress();
            
            // 获取所有扩展数据
            const allData = await window.BackupManagerStorage.getAllExtensionData();
            
            // 检查文件大小
            const fileSizeInMB = window.BackupManagerStorage.getObjectSizeInMB(allData);
            console.log(`📊 数据大小: ${fileSizeInMB.toFixed(2)} MB`);
            
            if (fileSizeInMB > this.MAX_FILE_SIZE_MB) {
                // 文件太大，使用分块处理
                await this.handleLargeFileExport(allData);
            } else {
                // 直接导出
                await this.handleNormalExport(allData);
            }
            
            // 显示成功消息
            this.showExportSuccess();
            
            console.log('✅ 导出完成');
            return true;
            
        } catch (error) {
            console.error('❌ 导出失败:', error);
            this.showExportError(error);
            return false;
        }
    },
    
    /**
     * 处理正常大小文件的导出
     * @param {Object} data - 要导出的数据
     */
    async handleNormalExport(data) {
        // 生成文件名
        const filename = this.generateBackupFilename();
        
        // 关闭进度提示
        if (typeof Swal !== 'undefined') {
            Swal.close();
        }
        
        // 下载文件
        window.BackupManagerStorage.downloadAsFile(data, filename);
    },
    
    /**
     * 处理大文件导出
     * @param {Object} data - 要导出的数据
     */
    async handleLargeFileExport(data) {
        const filename = this.generateBackupFilename();
        await window.BackupManagerStorage.exportLargeFile(data, filename);
    },
    
    /**
     * 生成备份文件名
     * @returns {string} 文件名
     */
    generateBackupFilename() {
        const user = this.getCurrentUser();
        const timestamp = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
        return `${user}-backup-${timestamp}.json`;
    },
    
    /**
     * 获取当前用户标识
     * @returns {string} 用户标识
     */
    getCurrentUser() {
        // 尝试从全局变量获取用户信息
        if (window.mEandMe && window.mEandMe !== null && window.mEandMe.user && window.mEandMe.user !== '0000000000') {
            return window.mEandMe.user;
        }
        
        // 从localStorage获取
        const savedUser = localStorage.getItem('whatsup_user') || 
                         localStorage.getItem('currentUser');
        if (savedUser) {
            return savedUser;
        }
        
        // 默认用户名
        return 'whatsup-user';
    },
    
    /**
     * 导入设置从文件
     * @param {File} file - 备份文件
     * @returns {Promise<boolean>} 导入是否成功
     */
    async importSettingsFromFile(file) {
        try {
            console.log('📥 开始导入设置...');
            
            // 验证文件
            if (!this.validateImportFile(file)) {
                throw new Error('Invalid file format');
            }
            
            // 显示导入进度
            this.showImportProgress();
            
            // 导入数据
            await window.BackupManagerStorage.importBackupData(file);
            
            // 显示成功消息
            this.showImportSuccess();
            
            console.log('✅ 导入完成');
            return true;
            
        } catch (error) {
            console.error('❌ 导入失败:', error);
            this.showImportError(error);
            return false;
        }
    },
    
    /**
     * 验证导入文件
     * @param {File} file - 文件对象
     * @returns {boolean} 是否有效
     */
    validateImportFile(file) {
        if (!file) {
            console.error('❌ 没有选择文件');
            return false;
        }
        
        // 检查文件类型
        if (!this.SUPPORTED_FILE_TYPES.includes(file.type) && 
            !file.name.toLowerCase().endsWith('.json')) {
            console.error('❌ 不支持的文件类型:', file.type);
            return false;
        }
        
        // 检查文件大小
        const fileSizeInMB = file.size / (1024 * 1024);
        if (fileSizeInMB > this.MAX_FILE_SIZE_MB * 2) { // 允许导入稍大的文件
            console.error('❌ 文件太大:', fileSizeInMB, 'MB');
            return false;
        }
        
        return true;
    },
    
    /**
     * 显示导出进度
     */
    showExportProgress() {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: window.BackupManagerLocales.getText('wait'),
                html: window.BackupManagerLocales.getText('exportingSettings'),
                timer: 0,
                allowOutsideClick: false,
                icon: 'info',
                showConfirmButton: false,
                didOpen: () => {
                    Swal.showLoading();
                }
            });
        }
    },
    
    /**
     * 显示导入进度
     */
    showImportProgress() {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: window.BackupManagerLocales.getText('wait'),
                html: window.BackupManagerLocales.getText('importingSettings'),
                timer: 125500,
                allowOutsideClick: false,
                icon: 'info',
                showConfirmButton: false,
                didOpen: () => {
                    Swal.showLoading();
                }
            });
        }
    },
    
    /**
     * 显示导出成功消息
     */
    showExportSuccess() {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: window.BackupManagerLocales.getText('exportButton'),
                html: window.BackupManagerLocales.getText('exportSuccess'),
                timer: 3500,
                icon: 'success',
                showConfirmButton: true
            });
        } else if (typeof toastr !== 'undefined') {
            toastr.success(window.BackupManagerLocales.getText('exportSuccess'));
        }
    },
    
    /**
     * 显示导入成功消息
     */
    showImportSuccess() {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: window.BackupManagerLocales.getText('importButton'),
                html: window.BackupManagerLocales.getText('importSuccess'),
                timer: 3500,
                icon: 'success',
                showConfirmButton: false
            });
        } else if (typeof toastr !== 'undefined') {
            toastr.success(window.BackupManagerLocales.getText('importSuccess'));
        }
    },
    
    /**
     * 显示导出错误消息
     * @param {Error} error - 错误对象
     */
    showExportError(error) {
        let errorMessage = window.BackupManagerLocales.getText('exportError');
        
        // 检查是否是文件大小错误
        if (error.message && error.message.includes('size')) {
            errorMessage = window.BackupManagerLocales.getText('fileSizeError');
        } else if (error.message) {
            errorMessage += '<br>Error: ' + error.message;
        }
        
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: window.BackupManagerLocales.getText('exportError'),
                html: errorMessage,
                icon: 'error',
                showConfirmButton: true
            });
        } else if (typeof toastr !== 'undefined') {
            toastr.error(errorMessage);
        }
    },
    
    /**
     * 显示导入错误消息
     * @param {Error} error - 错误对象
     */
    showImportError(error) {
        let errorMessage = window.BackupManagerLocales.getText('importError');
        
        if (error.message) {
            if (error.message.includes('Invalid file')) {
                errorMessage = window.BackupManagerLocales.getText('invalidFileFormat');
            } else {
                errorMessage += '<br>Error: ' + error.message;
            }
        }
        
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: window.BackupManagerLocales.getText('importErrorTitle'),
                html: errorMessage,
                icon: 'error',
                showConfirmButton: true
            });
        } else if (typeof toastr !== 'undefined') {
            toastr.error(errorMessage);
        }
    },
    
    /**
     * 显示文件选择错误
     */
    showFileSelectionError() {
        const message = window.BackupManagerLocales.getText('selectFileError');
        
        if (typeof toastr !== 'undefined') {
            toastr.warning(message);
        } else {
            alert(message);
        }
    }
};

