/**
 * 扩展选项UI管理器 - 完整版本
 * Extension Options UI Manager - Complete Version
 * 
 * 包含所有隐私设置、消息设置、主题设置和高级设置
 */

export class ExtensionOptionsUI {
    constructor(config, locale) {
        this.config = config;
        this.locale = locale;
        this.modal = null;
        this.isVisible = false;
        this.currentTab = 'privacy';
        this.formElements = new Map();
    }

    /**
     * 初始化UI
     */
    init() {
        this.createModal();
        this.bindEvents();
        this.loadFormValues();
    }

    /**
     * 创建模态框
     */
    createModal() {
        const modalHTML = this.getModalHTML();
        
        // 创建模态框元素
        const modalElement = document.createElement('div');
        modalElement.innerHTML = modalHTML;
        this.modal = modalElement.firstElementChild;
        
        // 添加到页面
        document.body.appendChild(this.modal);
        
        // 缓存表单元素
        this.initFormElements();
    }

    /**
     * 获取模态框HTML
     * @returns {string} HTML字符串
     */
    getModalHTML() {
        return `
        <div class="modal fade" id="extensionOptionsModal" tabindex="-1" role="dialog" aria-labelledby="extensionOptionsModalLabel" aria-hidden="true">
            <div class="modal-dialog modal-lg modal-dialog-centered" role="document">
                <div class="modal-content" style="border-radius: 12px; border: none; box-shadow: 0 10px 25px rgba(0,0,0,0.2);">
                    ${this.getModalContentHTML()}
                </div>
            </div>
        </div>
        `;
    }

    /**
     * 获取模态框内容HTML（不包括外层modal容器）
     * @returns {string} HTML字符串
     */
    getModalContentHTML() {
        return `
                    <!-- 模态框头部 -->
                    <div class="modal-header" style="background: linear-gradient(135deg, #25d366 0%, #128c7e 100%); color: white; border-radius: 12px 12px 0 0; border: none; padding: 20px 24px;">
                        <h5 class="modal-title" id="extensionOptionsModalLabel" style="font-weight: 600; font-size: 18px;">
                            <i class="mdi mdi-fingerprint-off mr-2" style="font-size: 20px;"></i>${this.locale.getText('opcoes12')}
                        </h5>
                        <button type="button" class="close text-white" data-bs-dismiss="modal" data-dismiss="modal" aria-label="Close" style="border: none; background: none; font-size: 24px; line-height: 1; opacity: 0.9; padding: 0; margin: 0; font-weight: 300;">
                            <span aria-hidden="true">&times;</span>
                        </button>
                    </div>
                    
                    <!-- 模态框内容 -->
                    <div class="modal-body p-0">
                        <!-- 标签页导航 -->
                        <ul class="nav nav-tabs" role="tablist" style="border-bottom: 1px solid #e9ecef; margin: 0; background: #f8f9fa;">
                            <li class="nav-item">
                                <a class="nav-link active" id="privacy-tab" data-bs-toggle="tab" data-toggle="tab" href="#privacy-panel" role="tab" 
                                   style="color: #25d366; border: none; border-bottom: 3px solid #25d366; font-weight: 500;">
                                    <i class="mdi mdi-fingerprint-off mr-1"></i>${this.locale.getText('privacidade')}
                                </a>
                            </li>
                            <li class="nav-item">
                                <a class="nav-link" id="messages-tab" data-bs-toggle="tab" data-toggle="tab" href="#messages-panel" role="tab" 
                                   style="color: #6c757d; border: none; border-bottom: 3px solid transparent; font-weight: 500;">
                                    <i class="mdi mdi-message-text mr-1"></i>${this.locale.getText('messages')}
                                </a>
                            </li>
                            <li class="nav-item">
                                <a class="nav-link" id="theme-tab" data-bs-toggle="tab" data-toggle="tab" href="#theme-panel" role="tab" 
                                   style="color: #6c757d; border: none; border-bottom: 3px solid transparent; font-weight: 500;">
                                    <i class="mdi mdi-palette mr-1"></i>${this.locale.getText('theme')}
                                </a>
                            </li>
                            <li class="nav-item">
                                <a class="nav-link" id="advanced-tab" data-bs-toggle="tab" data-toggle="tab" href="#advanced-panel" role="tab" 
                                   style="color: #6c757d; border: none; border-bottom: 3px solid transparent; font-weight: 500;">
                                    <i class="mdi mdi-settings-outline mr-1"></i>${this.locale.getText('advanced')}
                                </a>
                            </li>
                        </ul>

                        <!-- 标签页内容 -->
                        <div class="tab-content" style="min-height: 500px; padding: 24px;">
                            ${this.getPrivacyPanelHTML()}
                            ${this.getMessagesPanelHTML()}
                            ${this.getThemePanelHTML()}
                            ${this.getAdvancedPanelHTML()}
                        </div>
                    </div>

                    <!-- 模态框底部 -->
                    <div class="modal-footer" style="border-top: 1px solid #e9ecef; padding: 20px 24px; background: #f8f9fa; border-radius: 0 0 12px 12px;">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal" data-dismiss="modal" 
                                style="border-radius: 6px; font-weight: 500; padding: 10px 20px; border: none; background: #6c757d;">
                            ${this.locale.getText('cancelar')}
                        </button>
                        <button type="button" class="btn btn-success" id="saveConfigBtn" 
                                style="border-radius: 6px; font-weight: 500; padding: 10px 20px; border: none; background: #25d366;">
                            ${this.locale.getText('salvar')}
                        </button>
                    </div>
        `;
    }

    /**
     * 获取隐私设置面板HTML
     * @returns {string} HTML字符串
     */
    getPrivacyPanelHTML() {
        return `
            <!-- 隐私设置面板 -->
            <div class="tab-pane fade show active" id="privacy-panel" role="tabpanel">
                <div class="privacy-intro mb-4" style="background: #f8f9fa; padding: 16px; border-radius: 8px; border-left: 4px solid #25d366;">
                    <p class="mb-0" style="color: #495057; font-size: 14px;">${this.locale.getText('privacidademsg1')}</p>
                </div>
                
                <!-- 状态下载 -->
                <div class="form-group mb-4">
                    <div class="d-flex align-items-center mb-2">
                        <input type="checkbox" id="statusDownload" data-config="privacy.statusDownload" 
                               class="form-check-input me-3" style="margin-right: 12px;">
                        <label for="statusDownload" style="font-weight: 500; font-size: 15px; color: #333; margin: 0; cursor: pointer;">
                            ${this.locale.getText('privacidademsg44')}
                        </label>
                    </div>
                    <small class="form-text text-muted" style="font-size: 13px; margin-left: 24px;">
                        ${this.locale.getText('statusDownloadDesc')}
                    </small>
                </div>
                
                <!-- 自动拒绝通话 -->
                <div class="form-group mb-4">
                    <div class="d-flex align-items-center mb-2">
                        <input type="checkbox" id="autoRejectCalls" data-config="privacy.autoRejectCalls" 
                               class="form-check-input me-3" style="margin-right: 12px;">
                        <label for="autoRejectCalls" style="font-weight: 500; font-size: 15px; color: #333; margin: 0; cursor: pointer;">
                            ${this.locale.getText('privacidademsg444')}
                        </label>
                    </div>
                    <small class="form-text text-muted" style="font-size: 13px; margin-left: 24px;">
                        ${this.locale.getText('autoRejectCallsDesc')}
                    </small>
                </div>
                
                <!-- 通知声音 -->
                <div class="form-group mb-4">
                    <div class="d-flex align-items-center mb-2">
                        <input type="checkbox" id="notificationSound" data-config="privacy.notificationSound" 
                               class="form-check-input me-3" style="margin-right: 12px;">
                        <label for="notificationSound" style="font-weight: 500; font-size: 15px; color: #333; margin: 0; cursor: pointer;">
                            ${this.locale.getText('privacidademsg448')}
                        </label>
                    </div>
                    <small class="form-text text-muted" style="font-size: 13px; margin-left: 24px;">
                        ${this.locale.getText('notificationSoundDesc')}
                    </small>
                </div>
                
                <!-- 无限制删除消息 -->
                <div class="form-group mb-4">
                    <div class="d-flex align-items-center mb-2">
                        <input type="checkbox" id="unlimitedDelete" data-config="privacy.unlimitedDelete" 
                               class="form-check-input me-3" style="margin-right: 12px;">
                        <label for="unlimitedDelete" style="font-weight: 500; font-size: 15px; color: #333; margin: 0; cursor: pointer;">
                            ${this.locale.getText('privacidademsg44deletarilimit')}
                        </label>
                    </div>
                    <small class="form-text text-muted" style="font-size: 13px; margin-left: 24px;">
                        ${this.locale.getText('unlimitedDeleteDesc')}
                    </small>
                </div>
                
                <!-- 消息开头显示姓名 -->
                <div class="form-group mb-4">
                    <div class="d-flex align-items-center mb-2">
                        <input type="checkbox" id="showNameInMessage" data-config="privacy.showNameInMessage" 
                               class="form-check-input me-3" style="margin-right: 12px;">
                        <label for="showNameInMessage" style="font-weight: 500; font-size: 15px; color: #333; margin: 0; cursor: pointer;">
                            ${this.locale.getText('privacidademsg44_')}
                        </label>
                    </div>
                    <small class="form-text text-muted" style="font-size: 13px; margin-left: 24px;">
                        ${this.locale.getText('showNameInMessageDesc')}
                    </small>
                </div>
            </div>
        `;
    }

    /**
     * 获取消息设置面板HTML
     * @returns {string} HTML字符串
     */
    getMessagesPanelHTML() {
        return `
            <!-- 消息设置面板 -->
            <div class="tab-pane fade" id="messages-panel" role="tabpanel">
                <div class="messages-intro mb-4" style="background: #f8f9fa; padding: 16px; border-radius: 8px; border-left: 4px solid #007bff;">
                    <p class="mb-0" style="color: #495057; font-size: 14px;">${this.locale.getText('messagesDesc')}</p>
                </div>
                
                <!-- 消息标签功能 -->
                <div class="form-group mb-4">
                    <div class="d-flex align-items-center mb-2">
                        <input type="checkbox" id="enableMessageTags" data-config="messages.enableTags" 
                               class="form-check-input me-3" style="margin-right: 12px;">
                        <label for="enableMessageTags" style="font-weight: 500; font-size: 15px; color: #333; margin: 0; cursor: pointer;">
                            ${this.locale.getText('infomsgautotag')}
                        </label>
                    </div>
                    <small class="form-text text-muted" style="font-size: 13px; margin-left: 24px;">
                        ${this.locale.getText('enableMessageTagsDesc')}
                    </small>
                </div>
                
                <!-- 自动消息功能 -->
                <div class="form-group mb-4">
                    <div class="d-flex align-items-center mb-2">
                        <input type="checkbox" id="enableAutoMessage" data-config="messages.enableAutoMessage" 
                               class="form-check-input me-3" style="margin-right: 12px;">
                        <label for="enableAutoMessage" style="font-weight: 500; font-size: 15px; color: #333; margin: 0; cursor: pointer;">
                            ${this.locale.getText('msgauto')}
                        </label>
                    </div>
                    <small class="form-text text-muted" style="font-size: 13px; margin-left: 24px;">
                        ${this.locale.getText('autoMessageDesc')}
                    </small>
                </div>
            </div>
        `;
    }

    /**
     * 获取主题设置面板HTML
     * @returns {string} HTML字符串
     */
    getThemePanelHTML() {
        return `
            <!-- 主题设置面板 -->
            <div class="tab-pane fade" id="theme-panel" role="tabpanel">
                <div class="theme-intro mb-4" style="background: #f8f9fa; padding: 16px; border-radius: 8px; border-left: 4px solid #6f42c1;">
                    <p class="mb-0" style="color: #495057; font-size: 14px;">${this.locale.getText('themeDesc')}</p>
                </div>
                
                <!-- 当前主题选择 -->
                <div class="form-group mb-4">
                    <label for="currentTheme" style="font-weight: 600; font-size: 15px; color: #333; margin-bottom: 12px; display: block;">
                        ${this.locale.getText('currentTheme')}
                    </label>
                    <select class="form-control" id="currentTheme" data-config="theme.current" 
                            style="border-radius: 8px; border: 1px solid #ddd; padding: 12px 16px; font-size: 14px; background: white;">
                        <option value="light">${this.locale.getText('temaclaro')}</option>
                        <option value="dark">${this.locale.getText('temaescuro')}</option>
                    </select>
                    <small class="form-text text-muted" style="font-size: 13px; margin-top: 8px;">
                        ${this.locale.getText('currentThemeDesc')}
                    </small>
                </div>
                
                <!-- 自动主题切换 -->
                <div class="form-group mb-4">
                    <div class="d-flex align-items-center mb-2">
                        <input type="checkbox" id="autoTheme" data-config="theme.autoSwitch" 
                               class="form-check-input me-3" style="margin-right: 12px;">
                        <label for="autoTheme" style="font-weight: 500; font-size: 15px; color: #333; margin: 0; cursor: pointer;">
                            ${this.locale.getText('autoTheme')}
                        </label>
                    </div>
                    <small class="form-text text-muted" style="font-size: 13px; margin-left: 24px;">
                        ${this.locale.getText('autoThemeDesc')}
                    </small>
                </div>
            </div>
        `;
    }

    /**
     * 获取高级设置面板HTML
     * @returns {string} HTML字符串
     */
    getAdvancedPanelHTML() {
        return `
            <!-- 高级设置面板 -->
            <div class="tab-pane fade" id="advanced-panel" role="tabpanel">
                <div class="advanced-intro mb-4" style="background: #f8f9fa; padding: 16px; border-radius: 8px; border-left: 4px solid #dc3545;">
                    <p class="mb-0" style="color: #495057; font-size: 14px;">${this.locale.getText('advancedDesc')}</p>
                </div>
                
                <!-- 语言设置 -->
                <div class="form-group mb-4">
                    <label for="currentLanguage" style="font-weight: 600; font-size: 15px; color: #333; margin-bottom: 12px; display: block;">
                        ${this.locale.getText('language')}
                    </label>
                    <select class="form-control" id="currentLanguage" data-config="language.current" 
                            style="border-radius: 8px; border: 1px solid #ddd; padding: 12px 16px; font-size: 14px; background: white;">
                        ${this.generateLanguageOptions()}
                    </select>
                    <small class="form-text text-muted" style="font-size: 13px; margin-top: 8px;">
                        ${this.locale.getText('languageDesc')}
                    </small>
                </div>
                
                
                <!-- 备份和导入 -->
                <div class="form-group mb-4">
                    <label style="font-weight: 600; font-size: 15px; color: #333; margin-bottom: 12px; display: block;">
                        ${this.locale.getText('backupImport')}
                    </label>
                    <div class="d-flex gap-2">
                        <button type="button" class="btn btn-outline-primary" id="exportConfigBtn" style="border-radius: 6px;">
                            <i class="mdi mdi-download mr-1"></i>${this.locale.getText('exportConfig')}
                        </button>
                        <button type="button" class="btn btn-outline-secondary" id="importConfigBtn" style="border-radius: 6px;">
                            <i class="mdi mdi-upload mr-1"></i>${this.locale.getText('importConfig')}
                        </button>
                        <input type="file" id="importConfigFile" accept=".json" style="display: none;">
                    </div>
                    <small class="form-text text-muted" style="font-size: 13px; margin-top: 8px;">
                        ${this.locale.getText('backupImportDesc')}
                    </small>
                </div>
            </div>
        `;
    }

    /**
     * 生成语言选项
     * @returns {string} 选项HTML
     */
    generateLanguageOptions() {
        if (!this.locale || !this.locale.getSupportedLanguages) {
            return `
                <option value="auto">${this.locale.getText('autoDetect')}</option>
                <option value="en">English</option>
                <option value="pt">Português</option>
                <option value="es">Español</option>
                <option value="fr">Français</option>
                <option value="zh_CN">简体中文</option>
            `;
        }

        const supportedLanguages = this.locale.getSupportedLanguages();
        return supportedLanguages.map(lang => 
            `<option value="${lang.code}">${lang.nativeName}</option>`
        ).join('');
    }

    /**
     * 初始化表单元素
     */
    initFormElements() {
        if (!this.modal) return;
        
        const form = this.modal.querySelector('.modal-body');
        const elements = form.querySelectorAll('[data-config]');
        
        elements.forEach(element => {
            const configKey = element.dataset.config;
            this.formElements.set(configKey, element);
        });
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        if (!this.modal) return;

        // 保存按钮
        const saveBtn = this.modal.querySelector('#saveConfigBtn');
        if (saveBtn) {
            saveBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.saveConfig();
            });
        }

        // 取消/关闭按钮
        const cancelBtns = this.modal.querySelectorAll('[data-bs-dismiss="modal"], [data-dismiss="modal"]');
        cancelBtns.forEach(btn => {
            btn.addEventListener('click', () => this.hideModal());
        });

        // 导出配置按钮
        const exportBtn = this.modal.querySelector('#exportConfigBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportConfig());
        }

        // 导入配置按钮
        const importBtn = this.modal.querySelector('#importConfigBtn');
        const importFile = this.modal.querySelector('#importConfigFile');
        if (importBtn && importFile) {
            importBtn.addEventListener('click', () => importFile.click());
            importFile.addEventListener('change', (e) => this.importConfig(e));
        }

        // 表单元素变更事件
        this.formElements.forEach((element, configKey) => {
            if (element.type === 'checkbox') {
                element.addEventListener('change', () => {
                    this.config.set(configKey, element.checked);
                });
            } else if (element.type === 'select-one') {
                element.addEventListener('change', async () => {
                    this.config.set(configKey, element.value);
                    
                    // 特殊处理语言切换
                    if (configKey === 'language.current') {
                        try {
                            // Language changed to: element.value
                            
                            // 设置语言
                            await this.locale.setLanguage(element.value);
                            
                            // 重新生成模态框内容以应用新语言
                            await this.regenerateModalContent();
                            
                            // 显示成功提示
                            this.showToast(this.locale.getText('configSaved'), 'success');
                        } catch (error) {
                            console.error('Failed to switch language:', error);
                            this.showToast(this.locale.getText('configSaveFailed'), 'error');
                        }
                    }
                });
            }
        });

        // 标签页切换事件
        const tabs = this.modal.querySelectorAll('[data-toggle="tab"], [data-bs-toggle="tab"]');
        tabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                const targetId = tab.getAttribute('href');
                
                // 移除所有活动状态
                this.modal.querySelectorAll('.nav-link').forEach(link => {
                    link.classList.remove('active');
                    link.style.color = '#6c757d';
                    link.style.borderBottom = 'none';
                });
                this.modal.querySelectorAll('.tab-pane').forEach(pane => {
                    pane.classList.remove('show', 'active');
                });
                
                // 激活目标标签页
                tab.classList.add('active');
                tab.style.color = '#25d366';
                tab.style.borderBottom = '2px solid #25d366';
                
                const targetPane = this.modal.querySelector(targetId);
                if (targetPane) {
                    targetPane.classList.add('show', 'active');
                }
                
                // 更新模态框标题
                const modalTitle = this.modal.querySelector('.modal-title');
                if (modalTitle) {
                    const tabText = tab.textContent.trim();
                    const tabIcon = tab.querySelector('i').className;
                    modalTitle.innerHTML = `<i class="${tabIcon} mr-2" style="font-size: 20px;"></i>${tabText}`;
                }
            });
        });
    }

    /**
     * 重新生成模态框内容（用于语言切换）
     */
    async regenerateModalContent() {
        if (!this.modal) return;
        
        try {
            // 保存当前激活的标签页
            const activeTab = this.modal.querySelector('.nav-link.active');
            const activeTabTarget = activeTab ? activeTab.getAttribute('href') : '#privacy-panel';
            
            // 重新生成模态框内容
            const modalContent = this.modal.querySelector('.modal-content');
            if (modalContent) {
                modalContent.innerHTML = this.getModalContentHTML();
            }
            
            // 重新初始化
            this.initFormElements();
            this.bindEvents();
            this.loadFormValues();
            
            // 恢复激活的标签页
            const newActiveTab = this.modal.querySelector(`[href="${activeTabTarget}"]`);
            const newActivePane = this.modal.querySelector(activeTabTarget);
            
            if (newActiveTab && newActivePane) {
                // 移除所有活动状态
                this.modal.querySelectorAll('.nav-link').forEach(link => {
                    link.classList.remove('active');
                    link.style.color = '#6c757d';
                    link.style.borderBottom = 'none';
                });
                this.modal.querySelectorAll('.tab-pane').forEach(pane => {
                    pane.classList.remove('show', 'active');
                });
                
                // 激活目标标签页
                newActiveTab.classList.add('active');
                newActiveTab.style.color = '#25d366';
                newActiveTab.style.borderBottom = '2px solid #25d366';
                newActivePane.classList.add('show', 'active');
            }
            
            // Modal content regenerated successfully
        } catch (error) {
            console.error('Failed to regenerate modal content:', error);
        }
    }

    /**
     * 加载表单值
     */
    loadFormValues() {
        if (!this.config) return;
        
        this.formElements.forEach((element, configKey) => {
            const value = this.config.get(configKey);
            if (value !== undefined && value !== null) {
                if (element.type === 'checkbox') {
                    element.checked = Boolean(value);
                } else {
                    element.value = value;
                }
            }
        });
    }

    /**
     * 更新UI
     */
    updateUI() {
        this.loadFormValues();
    }

    /**
     * 保存配置
     */
    async saveConfig() {
        try {
            if (this.config) {
                await this.config.save();
                this.showToast(this.locale.getText('configSaved'), 'success');
            }
        } catch (error) {
            console.error('Failed to save config:', error);
            this.showToast(this.locale.getText('configSaveFailed'), 'error');
        }
    }

    /**
     * 导出配置
     */
    exportConfig() {
        try {
            const config = this.config.exportAll();
            const dataStr = JSON.stringify(config, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            
            const downloadLink = document.createElement('a');
            downloadLink.href = URL.createObjectURL(dataBlob);
            downloadLink.download = `whatsup-config-${new Date().toISOString().slice(0, 10)}.json`;
            downloadLink.click();
            
            this.showToast(this.locale.getText('configExported'), 'success');
        } catch (error) {
            console.error('Failed to export config:', error);
            this.showToast(this.locale.getText('configExportFailed'), 'error');
        }
    }

    /**
     * 导入配置
     */
    importConfig(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const config = JSON.parse(e.target.result);
                await this.config.importAll(config);
                this.loadFormValues();
                this.showToast(this.locale.getText('configImported'), 'success');
            } catch (error) {
                console.error('Failed to import config:', error);
                this.showToast(this.locale.getText('configImportFailed'), 'error');
            }
        };
        reader.readAsText(file);
    }

    /**
     * 显示模态框
     */
    showModal() {
        if (!this.modal) return;
        
        this.modal.style.display = 'block';
        this.modal.classList.add('show');
        document.body.classList.add('modal-open');
        this.isVisible = true;
        
        // 加载最新值
        this.loadFormValues();
    }

    /**
     * 隐藏模态框
     */
    hideModal() {
        if (!this.modal) return;
        
        this.modal.style.display = 'none';
        this.modal.classList.remove('show');
        document.body.classList.remove('modal-open');
        this.isVisible = false;
    }

    /**
     * 显示提示消息
     * @param {string} message - 消息内容
     * @param {string} type - 消息类型 (success/error/warning/info)
     */
    showToast(message, type = 'info') {
        // Toast message: [${type.toUpperCase()}] ${message}
        
        // 简单的提示实现
        if (typeof alert !== 'undefined') {
            alert(message);
        }
    }

    /**
     * 销毁UI
     */
    destroy() {
        if (this.modal) {
            this.modal.remove();
            this.modal = null;
        }
        
        this.formElements.clear();
        this.isVisible = false;
    }
}
