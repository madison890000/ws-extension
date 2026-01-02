/**
 * Backup Manager UI
 * 备份管理器用户界面组件
 */

window.BackupManagerUI = {
    
    // UI状态
    isModalOpen: false,
    selectedFile: null,
    
    /**
     * 显示备份管理器模态框
     */
    async show() {
        try {
            console.log('🎨 显示备份管理器界面...');
            
            if (this.isModalOpen) {
                console.log('⚠️ 模态框已经打开');
                return;
            }
            
            // 检查必要的依赖
            if (!this.checkDependencies()) {
                this.showDependencyError();
                return;
            }
            
            // 构建并显示界面
            await this.buildAndShowModal();
            
        } catch (error) {
            console.error('❌ 显示界面失败:', error);
            this.showGenericError(error);
        }
    },
    
    /**
     * 检查必要的依赖
     * @returns {boolean} 依赖是否满足
     */
    checkDependencies() {
        const requiredLibraries = [
            { name: 'alertify', check: () => typeof alertify !== 'undefined' },
            { name: 'jQuery', check: () => typeof $ !== 'undefined' || typeof jQuery !== 'undefined' }
        ];
        
        const missing = requiredLibraries.filter(lib => !lib.check());
        
        if (missing.length > 0) {
            console.error('❌ 缺少必要的库:', missing.map(lib => lib.name));
            return false;
        }
        
        return true;
    },
    
    /**
     * 构建并显示模态框
     */
    async buildAndShowModal() {
        const modalHTML = this.buildModalHTML();
        
        // 使用 Alertify 显示模态框
        const alertifyModal = alertify.confirm(modalHTML,
            // OK 回调（保存）
            (event, value) => {
                console.log('💾 模态框保存回调');
                // 保存操作在各自的按钮处理器中进行
            },
            // Cancel 回调（取消）
            () => {
                console.log('❌ 模态框取消');
                this.cleanup();
            }
        );
        
        // 配置模态框
        alertifyModal
            .set('title', '<i class="mdi mdi-transfer mr-1 pr-2"></i> ' + 
                 window.BackupManagerLocales.getText('title'))
            .set('resizable', false)
            .set('transition', 'fade')
            .resizeTo('625', '545')
            .set('maximizable', false)
            .set('modal', false)
            .pin()
            .set({
                labels: {
                    ok: window.BackupManagerLocales.getText('save'),
                    cancel: window.BackupManagerLocales.getText('close')
                }
            });
        
        // 设置状态
        this.isModalOpen = true;
        
        // 初始化事件处理器
        setTimeout(() => {
            this.initializeEventHandlers();
        }, 200);
        
        // 隐藏默认的OK按钮，因为我们有自定义按钮
        setTimeout(() => {
            const okButton = document.querySelector('.ajs-button.ajs-ok');
            if (okButton) {
                okButton.style.display = 'none';
            }
        }, 300);
        
        console.log('✅ 备份管理器界面已显示');
    },
    
    /**
     * 构建模态框HTML
     * @returns {string} HTML字符串
     */
    buildModalHTML() {
        return `
            <div class="col-xl-12 mt-2">
                <!-- 标题卡片 -->
                <div class="card bg-primary mini-stat position-relative">
                    <div class="card-body">
                        <div class="mini-stat-desc">
                            <div class="text-white" style="font-size: 0.80rem;">
                                ${window.BackupManagerLocales.getText('description')}
                                <h6 class="text-uppercase verti-label text-white-50" style="font-size: 0.50rem;top: 30px;">
                                    <strong>WhatsUp+</strong>
                                </h6>
                            </div>
                            <div class="mini-stat-icon">
                                <i class="mdi mdi-transfer display-2"></i>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- 导出卡片 -->
                <div class="card mt-3 mr-3 ml-3">
                    <div class="card-body" style="padding: 0.55rem;">
                        <h4 class="header-title">${window.BackupManagerLocales.getText('exportButton')}</h4>
                        <button type="button" id="exportAllSettingsBtn" 
                                class="btn btn-primary btn-lg btn-block waves-effect waves-light">
                            ${window.BackupManagerLocales.getText('exportAllSettings')}
                        </button>
                    </div>
                </div>
                
                <!-- 导入卡片 -->
                <div class="card mt-3 mr-3 ml-3">
                    <div class="card-body" style="padding: 0.55rem;">
                        <h4 class="header-title">${window.BackupManagerLocales.getText('importButton')}</h4>
                        
                        <!-- 文件选择器 -->
                        <div class="custom-file mt-2 mb-2">
                            <input type="file" 
                                   class="custom-file-input" 
                                   id="backupFileInput" 
                                   accept="application/json,.json" 
                                   type="file">
                            <label class="custom-file-label" 
                                   for="backupFileInput" 
                                   data-browse="${window.BackupManagerLocales.getText('browse')}">
                                ${window.BackupManagerLocales.getText('selectFile')}
                            </label>
                        </div>
                        
                        <button type="button" id="importAllSettingsBtn" 
                                class="btn btn-primary btn-lg btn-block waves-effect waves-light">
                            ${window.BackupManagerLocales.getText('importAllSettings')}
                        </button>
                    </div>
                </div>
            </div>
        `;
    },
    
    /**
     * 初始化事件处理器
     */
    initializeEventHandlers() {
        try {
            console.log('🔧 初始化事件处理器...');
            
            // 清理之前的事件处理器
            this.removeEventHandlers();
            
            // 导出按钮事件
            const exportBtn = document.getElementById('exportAllSettingsBtn');
            if (exportBtn) {
                exportBtn.addEventListener('click', this.handleExportClick.bind(this));
                console.log('✅ 导出按钮事件已绑定');
            }
            
            // 导入按钮事件
            const importBtn = document.getElementById('importAllSettingsBtn');
            if (importBtn) {
                importBtn.addEventListener('click', this.handleImportClick.bind(this));
                console.log('✅ 导入按钮事件已绑定');
            }
            
            // 文件选择器事件
            const fileInput = document.getElementById('backupFileInput');
            if (fileInput) {
                fileInput.addEventListener('change', this.handleFileSelection.bind(this));
                console.log('✅ 文件选择器事件已绑定');
            }
            
            // 重置文件选择器标签
            const fileLabel = document.querySelector('.custom-file-label');
            if (fileLabel) {
                fileLabel.textContent = window.BackupManagerLocales.getText('selectFile');
            }
            
        } catch (error) {
            console.error('❌ 初始化事件处理器失败:', error);
        }
    },
    
    /**
     * 移除事件处理器
     */
    removeEventHandlers() {
        const exportBtn = document.getElementById('exportAllSettingsBtn');
        const importBtn = document.getElementById('importAllSettingsBtn');
        const fileInput = document.getElementById('backupFileInput');
        
        if (exportBtn) {
            exportBtn.removeEventListener('click', this.handleExportClick);
        }
        if (importBtn) {
            importBtn.removeEventListener('click', this.handleImportClick);
        }
        if (fileInput) {
            fileInput.removeEventListener('change', this.handleFileSelection);
        }
    },
    
    /**
     * 处理导出按钮点击
     */
    async handleExportClick(event) {
        try {
            console.log('📤 导出按钮被点击');
            event.preventDefault();
            
            // 禁用按钮防止重复点击
            const button = event.target;
            button.disabled = true;
            button.innerHTML = window.BackupManagerLocales.getText('processing') + '...';
            
            // 执行导出
            await window.BackupManagerCore.exportAllSettings();
            
        } catch (error) {
            console.error('❌ 导出处理失败:', error);
        } finally {
            // 恢复按钮状态
            setTimeout(() => {
                const button = document.getElementById('exportAllSettingsBtn');
                if (button) {
                    button.disabled = false;
                    button.innerHTML = window.BackupManagerLocales.getText('exportAllSettings');
                }
            }, 2000);
        }
    },
    
    /**
     * 处理导入按钮点击
     */
    async handleImportClick(event) {
        try {
            console.log('📥 导入按钮被点击');
            event.preventDefault();
            
            // 检查是否选择了文件
            if (!this.selectedFile) {
                window.BackupManagerCore.showFileSelectionError();
                return;
            }
            
            // 禁用按钮防止重复点击
            const button = event.target;
            button.disabled = true;
            button.innerHTML = window.BackupManagerLocales.getText('processing') + '...';
            
            // 执行导入
            await window.BackupManagerCore.importSettingsFromFile(this.selectedFile);
            
        } catch (error) {
            console.error('❌ 导入处理失败:', error);
        } finally {
            // 恢复按钮状态
            setTimeout(() => {
                const button = document.getElementById('importAllSettingsBtn');
                if (button) {
                    button.disabled = false;
                    button.innerHTML = window.BackupManagerLocales.getText('importAllSettings');
                }
            }, 2000);
        }
    },
    
    /**
     * 处理文件选择
     */
    handleFileSelection(event) {
        try {
            console.log('📁 文件选择器改变');
            
            const file = event.target.files[0];
            if (!file) {
                this.selectedFile = null;
                this.updateFileLabel(window.BackupManagerLocales.getText('selectFile'));
                return;
            }
            
            this.selectedFile = file;
            
            // 更新标签显示文件信息
            const fileName = file.name.length > 35 ? 
                            file.name.substring(0, 35) + '...' : 
                            file.name;
            const fileSize = (file.size / 1024 / 1024).toFixed(2);
            const labelText = `${fileName} (${fileSize}MB)`;
            
            this.updateFileLabel(labelText);
            
            console.log('✅ 文件已选择:', file.name, `(${fileSize}MB)`);
            
        } catch (error) {
            console.error('❌ 文件选择处理失败:', error);
        }
    },
    
    /**
     * 更新文件标签文本
     * @param {string} text - 要显示的文本
     */
    updateFileLabel(text) {
        const label = document.querySelector('.custom-file-label');
        if (label) {
            label.textContent = text;
        }
    },
    
    /**
     * 清理资源
     */
    cleanup() {
        this.isModalOpen = false;
        this.selectedFile = null;
        this.removeEventHandlers();
        
        // 重置文件输入
        const fileInput = document.getElementById('backupFileInput');
        if (fileInput) {
            fileInput.value = null;
        }
        
        console.log('🧹 UI资源已清理');
    },
    
    /**
     * 显示依赖错误
     */
    showDependencyError() {
        const message = 'Required libraries not loaded. Please refresh the page and try again.';
        
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: 'Dependency Error',
                text: message,
                icon: 'error',
                showConfirmButton: true
            });
        } else {
            alert(message);
        }
    },
    
    /**
     * 显示通用错误
     * @param {Error} error - 错误对象
     */
    showGenericError(error) {
        const message = `Failed to open Backup Manager: ${error.message}`;
        
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: 'Error',
                text: message,
                icon: 'error',
                showConfirmButton: true
            });
        } else {
            alert(message);
        }
    }
};

