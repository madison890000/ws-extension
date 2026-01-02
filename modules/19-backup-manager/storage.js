/**
 * Backup Manager Storage
 * 存储管理模块 - 处理数据导出导入的核心逻辑
 */

window.BackupManagerStorage = {
    
    /**
     * 获取扩展的所有数据用于导出
     * @returns {Promise<Object>} 包含所有设置的对象
     */
    async getAllExtensionData() {
        try {
            console.log('📊 开始收集扩展数据...');
            
            // 获取Chrome存储的所有数据
            const chromeData = await new Promise((resolve) => {
                chrome.storage.local.get(null, (data) => {
                    resolve(data || {});
                });
            });
            
            // 获取localStorage数据
            const localStorageData = this.getLocalStorageData();
            
            // 过滤和处理数据
            const exportData = {};
            const fileData = {};
            
            // 遍历所有Chrome存储项
            for (const [key, value] of Object.entries(chromeData)) {
                // 排除临时和敏感数据
                if (this.shouldExcludeKey(key)) {
                    continue;
                }
                
                // 分离文件数据和配置数据
                if (key.includes('file_')) {
                    fileData[key] = value;
                } else {
                    // 对特定类型的数据进行编码
                    if (key.includes('msgautosalvas')) {
                        exportData[key] = btoa(unescape(encodeURIComponent(value)));
                    } else {
                        exportData[key] = value;
                    }
                }
            }
            
            // 将文件数据添加到导出数据中
            Object.assign(exportData, fileData);
            
            // 添加localStorage数据到导出
            exportData._localStorage = localStorageData;
            
            // 添加导出元数据
            exportData._exportMetadata = {
                timestamp: Date.now(),
                version: this.getExtensionVersion(),
                userAgent: navigator.userAgent,
                exportedBy: 'WhatsUp+ Backup Manager',
                dataTypes: {
                    chromeStorage: Object.keys(exportData).length - Object.keys(fileData).length - 2, // 减去_localStorage和_exportMetadata
                    fileData: Object.keys(fileData).length,
                    localStorage: Object.keys(localStorageData).length
                }
            };
            
            console.log('✅ 数据收集完成:');
            console.log('  - Chrome Storage项目:', exportData._exportMetadata.dataTypes.chromeStorage);
            console.log('  - 文件数据项目:', exportData._exportMetadata.dataTypes.fileData);
            console.log('  - LocalStorage项目:', exportData._exportMetadata.dataTypes.localStorage);
            console.log('  - 总项目数:', Object.keys(exportData).length);
            
            return exportData;
            
        } catch (error) {
            console.error('❌ 获取扩展数据失败:', error);
            throw error;
        }
    },
    
    /**
     * 获取localStorage中的重要数据
     * @returns {Object} localStorage数据对象
     */
    getLocalStorageData() {
        const localStorageData = {};
        
        // 定义需要备份的localStorage键
        const importantKeys = [
            'whatsup-extension-settings',    // 扩展设置
            'whatsup_language',               // 语言设置
            'whatsup_theme',                  // 主题设置
            'whatsup_user',                   // 用户信息
            'esconderonline',                 // 隐藏在线状态
            'esconderdigitando',              // 隐藏正在输入
            'habilitatickazul',               // 已读回执
            'hideAudioListening',             // 隐藏音频播放
            'disableStatusViewed',            // 禁用状态查看
            'workflow',                       // 工作流数据
            'msgautosalvas',                  // 自动保存的消息
            'msgautoprogramadas'              // 定时消息
        ];
        
        // 收集所有匹配的localStorage项
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            
            // 检查是否是需要备份的键
            const shouldInclude = importantKeys.some(pattern => {
                if (pattern.endsWith('*')) {
                    return key.startsWith(pattern.slice(0, -1));
                }
                return key === pattern || key.startsWith(pattern);
            });
            
            if (shouldInclude && !this.shouldExcludeKey(key)) {
                try {
                    const value = localStorage.getItem(key);
                    if (value !== null) {
                        localStorageData[key] = value;
                    }
                } catch (error) {
                    console.warn(`⚠️ 无法读取localStorage项: ${key}`, error);
                }
            }
        }
        
        console.log('📦 收集了', Object.keys(localStorageData).length, '个localStorage项');
        
        return localStorageData;
    },
    
    /**
     * 检查是否应排除某个键
     * @param {string} key - 存储键名
     * @returns {boolean} 是否应排除
     */
    shouldExcludeKey(key) {
        const excludePatterns = [
            'mylicenid',           // 许可证ID
            'agrupador',           // 临时数据
            'webhook-entrada',     // Webhook入口
            'webhook-entradapersonal', // 个人Webhook
            '_temp_',              // 临时数据
            '_cache_',             // 缓存数据
            '_session_'            // 会话数据
        ];
        
        return excludePatterns.some(pattern => key.includes(pattern));
    },
    
    /**
     * 获取扩展版本
     * @returns {string} 版本号
     */
    getExtensionVersion() {
        try {
            return chrome.runtime.getManifest().version || '1.0.0';
        } catch (error) {
            return '1.0.0';
        }
    },
    
    /**
     * 计算对象的大小（MB）
     * @param {Object} obj - 要计算的对象
     * @returns {number} 大小（MB）
     */
    getObjectSizeInMB(obj) {
        try {
            const jsonString = JSON.stringify(obj);
            const sizeInBytes = new Blob([jsonString]).size;
            return sizeInBytes / (1024 * 1024); // 转换为MB
        } catch (error) {
            console.error('❌ 计算对象大小失败:', error);
            return 0;
        }
    },
    
    /**
     * 创建下载文件
     * @param {Object} data - 要下载的数据
     * @param {string} filename - 文件名
     */
    downloadAsFile(data, filename) {
        try {
            console.log('📥 开始下载文件:', filename);
            
            const jsonString = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            
            // 创建隐藏的下载链接
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.style.display = 'none';
            
            // 添加到DOM并触发下载
            document.body.appendChild(link);
            link.click();
            
            // 清理
            setTimeout(() => {
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
                console.log('✅ 文件下载完成并清理资源');
            }, 100);
            
        } catch (error) {
            console.error('❌ 文件下载失败:', error);
            throw error;
        }
    },
    
    /**
     * 处理大文件导出（分块处理）
     * @param {Object} data - 要导出的数据
     * @param {string} filename - 文件名
     */
    async exportLargeFile(data, filename) {
        try {
            console.log('📦 处理大文件导出...');
            
            // 显示处理进度
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    title: window.BackupManagerLocales.getText('processing'),
                    html: window.BackupManagerLocales.getText('preparingLargeFile'),
                    allowOutsideClick: false,
                    didOpen: () => {
                        Swal.showLoading();
                    }
                });
            }
            
            // 异步处理数据
            await new Promise(resolve => setTimeout(resolve, 100));
            
            // 分块处理大对象
            const processedData = await this.processLargeObject(data);
            
            // 下载文件
            this.downloadAsFile(processedData, filename);
            
            // 关闭进度提示
            if (typeof Swal !== 'undefined') {
                Swal.close();
            }
            
            console.log('✅ 大文件导出完成');
            
        } catch (error) {
            console.error('❌ 大文件导出失败:', error);
            if (typeof Swal !== 'undefined') {
                Swal.close();
            }
            throw error;
        }
    },
    
    /**
     * 处理大对象（优化内存使用）
     * @param {Object} data - 要处理的数据
     * @returns {Promise<Object>} 处理后的数据
     */
    async processLargeObject(data) {
        return new Promise((resolve, reject) => {
            try {
                // 分批处理大对象
                const batchSize = 1000;
                const entries = Object.entries(data);
                const processedData = {};
                
                let processed = 0;
                
                const processBatch = () => {
                    const batch = entries.slice(processed, processed + batchSize);
                    
                    batch.forEach(([key, value]) => {
                        processedData[key] = value;
                    });
                    
                    processed += batchSize;
                    
                    if (processed < entries.length) {
                        // 继续处理下一批
                        setTimeout(processBatch, 0);
                    } else {
                        // 处理完成
                        resolve(processedData);
                    }
                };
                
                processBatch();
                
            } catch (error) {
                reject(error);
            }
        });
    },
    
    /**
     * 导入备份数据
     * @param {File} file - 备份文件
     * @returns {Promise<boolean>} 导入是否成功
     */
    async importBackupData(file) {
        try {
            console.log('📤 开始导入备份数据...');
            
            // 读取文件内容
            const fileContent = await this.readFileAsText(file);
            const backupData = JSON.parse(fileContent);
            
            // 验证备份数据
            if (!this.validateBackupData(backupData)) {
                throw new Error('Invalid backup file format');
            }
            
            // 批量导入数据
            await this.importDataBatch(backupData);
            
            console.log('✅ 备份数据导入完成');
            return true;
            
        } catch (error) {
            console.error('❌ 导入备份数据失败:', error);
            throw error;
        }
    },
    
    /**
     * 读取文件为文本
     * @param {File} file - 文件对象
     * @returns {Promise<string>} 文件内容
     */
    readFileAsText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = function(event) {
                resolve(event.target.result);
            };
            
            reader.onerror = function(error) {
                reject(error);
            };
            
            reader.readAsText(file);
        });
    },
    
    /**
     * 验证备份数据格式
     * @param {Object} data - 备份数据
     * @returns {boolean} 是否有效
     */
    validateBackupData(data) {
        if (!data || typeof data !== 'object') {
            return false;
        }
        
        // 检查是否是有效的备份文件
        return true; // 简化验证，实际可以更严格
    },
    
    /**
     * 批量导入数据
     * @param {Object} backupData - 备份数据
     */
    async importDataBatch(backupData) {
        const batchSize = 100;
        const entries = Object.entries(backupData);
        
        console.log('📥 开始批量导入数据，总项目数:', entries.length);
        
        // 首先恢复localStorage数据
        if (backupData._localStorage) {
            console.log('📦 恢复localStorage数据...');
            await this.restoreLocalStorageData(backupData._localStorage);
        }
        
        for (let i = 0; i < entries.length; i += batchSize) {
            const batch = entries.slice(i, i + batchSize);
            
            // 处理当前批次
            for (const [key, value] of batch) {
                // 跳过元数据和localStorage数据（已处理）
                if (key === '_exportMetadata' || key === '_localStorage') {
                    continue;
                }
                
                // 处理文件数据
                if (key.includes('file_')) {
                    const cleanKey = key.substring(key.indexOf('file_'));
                    await this.saveToStorage(cleanKey, value);
                    // 也保存到全局变量（如果存在）
                    if (window.Ma) {
                        window.Ma[cleanKey.replace('file_', '')] = value;
                    }
                } else {
                    // 处理配置数据
                    const cleanKey = key.replace(/[0-9]/g, '');
                    
                    // 特殊处理某些数据类型
                    if (cleanKey === 'workflow') {
                        if (window.zb !== undefined) {
                            window.zb = decodeURIComponent(escape(atob(value)));
                        }
                    } else if (cleanKey === 'msgautosalvas') {
                        if (window.na !== undefined) {
                            window.na = value;
                        }
                    } else if (cleanKey === 'msgautoprogramadas') {
                        if (window.Na !== undefined) {
                            window.Na = value;
                        }
                    }
                    
                    // 保存到localStorage和Chrome存储
                    localStorage.setItem(cleanKey, value);
                    await this.saveToStorage(cleanKey, value);
                }
            }
            
            // 给UI一个更新的机会
            await new Promise(resolve => setTimeout(resolve, 10));
        }
        
        console.log('✅ 批量导入完成');
    },
    
    /**
     * 恢复localStorage数据
     * @param {Object} localStorageData - localStorage数据对象
     */
    async restoreLocalStorageData(localStorageData) {
        if (!localStorageData || typeof localStorageData !== 'object') {
            console.warn('⚠️ 没有localStorage数据需要恢复');
            return;
        }
        
        let restoredCount = 0;
        let errorCount = 0;
        
        for (const [key, value] of Object.entries(localStorageData)) {
            try {
                localStorage.setItem(key, value);
                restoredCount++;
            } catch (error) {
                console.error(`❌ 恢复localStorage项失败: ${key}`, error);
                errorCount++;
            }
        }
        
        console.log(`✅ localStorage恢复完成: ${restoredCount}个成功, ${errorCount}个失败`);
        
        // 如果有扩展设置被恢复，触发设置更新事件
        if (localStorageData['whatsup-extension-settings']) {
            try {
                window.dispatchEvent(new CustomEvent('WUPE_SETTINGS_RESTORED', {
                    detail: {
                        timestamp: Date.now(),
                        source: 'backup-restore'
                    }
                }));
                console.log('📨 已发送设置恢复事件');
            } catch (error) {
                console.warn('⚠️ 发送设置恢复事件失败:', error);
            }
        }
    },
    
    /**
     * 保存数据到Chrome存储
     * @param {string} key - 键名
     * @param {*} value - 值
     */
    async saveToStorage(key, value) {
        return new Promise((resolve) => {
            chrome.storage.local.set({ [key]: value }, () => {
                resolve();
            });
        });
    }
};

