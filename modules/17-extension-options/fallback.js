/**
 * 扩展选项模块 - 简化备用版本
 * Extension Options Module - Simplified Fallback Version
 * 
 * 用于在主模块加载失败时提供基本功能
 */

class SimplifiedExtensionOptions {
    constructor() {
        this.isInitialized = false;
        this.modal = null;
    }

    /**
     * 初始化简化版本
     */
    async init() {
        try {
            // Initializing simplified extension options...
            
            // 创建简单的配置界面
            this.createSimpleModal();
            
            this.isInitialized = true;
            // Simplified extension options initialized
        } catch (error) {
            console.error('❌ Failed to initialize simplified extension options:', error);
            throw error;
        }
    }

    /**
     * 创建简单的模态框
     */
    createSimpleModal() {
        // 检查是否已存在
        if (document.getElementById('simpleExtensionOptionsModal')) {
            return;
        }

        const modalHTML = `
        <div class="modal fade" id="simpleExtensionOptionsModal" tabindex="-1" aria-hidden="true">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header bg-primary text-white">
                        <h5 class="modal-title">
                            <i class="mdi mdi-cogs"></i> 扩展选项设置
                        </h5>
                        <button type="button" class="close text-white" data-bs-dismiss="modal" data-dismiss="modal" aria-label="Close" style="border: none; background: none; font-size: 1.5rem; line-height: 1; opacity: 0.8; padding: 0; margin: 0;">
                            <span aria-hidden="true">&times;</span>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="alert alert-info">
                            <h6><i class="mdi mdi-information"></i> 简化模式</h6>
                            <p>扩展选项模块正在简化模式下运行。部分功能可能不可用。</p>
                        </div>
                        
                        <div class="row">
                            <div class="col-md-6">
                                <div class="card">
                                    <div class="card-header">
                                        <h6><i class="mdi mdi-shield-check"></i> 隐私设置</h6>
                                    </div>
                                    <div class="card-body">
                                        <div class="form-check form-switch">
                                            <input class="form-check-input" type="checkbox" id="hideOnlineStatus">
                                            <label class="form-check-label" for="hideOnlineStatus">
                                                隐藏在线状态
                                            </label>
                                        </div>
                                        <div class="form-check form-switch">
                                            <input class="form-check-input" type="checkbox" id="disableReadReceipts">
                                            <label class="form-check-label" for="disableReadReceipts">
                                                禁用已读回执
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="col-md-6">
                                <div class="card">
                                    <div class="card-header">
                                        <h6><i class="mdi mdi-palette"></i> 主题设置</h6>
                                    </div>
                                    <div class="card-body">
                                        <div class="form-group">
                                            <label for="themeSelect">选择主题</label>
                                            <select class="form-select" id="themeSelect">
                                                <option value="light">浅色主题</option>
                                                <option value="dark">深色主题</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="mt-3">
                            <div class="alert alert-warning">
                                <h6><i class="mdi mdi-alert"></i> 注意</h6>
                                <p>要使用完整功能，请：</p>
                                <ol>
                                    <li>刷新页面</li>
                                    <li>检查扩展权限</li>
                                    <li>确保所有资源文件正确加载</li>
                                </ol>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">关闭</button>
                        <button type="button" class="btn btn-primary" id="saveSimpleConfig">保存设置</button>
                    </div>
                </div>
            </div>
        </div>`;

        // 添加到页面
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        this.modal = document.getElementById('simpleExtensionOptionsModal');

        // 绑定事件
        this.bindEvents();
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        if (!this.modal) return;

        // 保存按钮
        const saveBtn = this.modal.querySelector('#saveSimpleConfig');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => this.saveSimpleConfig());
        }

        // 主题选择
        const themeSelect = this.modal.querySelector('#themeSelect');
        if (themeSelect) {
            themeSelect.addEventListener('change', (e) => {
                this.applyTheme(e.target.value);
            });
        }

        // 关闭按钮（右上角X按钮）
        const closeBtn = this.modal.querySelector('.close');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.hideConfigModal();
            });
            
            // 添加悬停效果
            closeBtn.addEventListener('mouseenter', () => {
                closeBtn.style.opacity = '1';
            });
            closeBtn.addEventListener('mouseleave', () => {
                closeBtn.style.opacity = '0.8';
            });
        }

        // 加载保存的设置
        this.loadSimpleConfig();
    }

    /**
     * 显示配置模态框
     */
    showConfigModal() {
        if (!this.modal) {
            this.createSimpleModal();
        }

        // 尝试使用Bootstrap显示模态框
        if (typeof bootstrap !== 'undefined') {
            const modal = new bootstrap.Modal(this.modal);
            modal.show();
        } else {
            // 原生方式显示
            this.modal.style.display = 'block';
            this.modal.classList.add('show');
            document.body.classList.add('modal-open');
            
            // 添加背景遮罩
            const backdrop = document.createElement('div');
            backdrop.className = 'modal-backdrop fade show';
            backdrop.id = 'simpleModalBackdrop';
            document.body.appendChild(backdrop);
            
            // 点击背景关闭
            backdrop.addEventListener('click', () => this.hideConfigModal());
        }
    }

    /**
     * 隐藏配置模态框
     */
    hideConfigModal() {
        if (!this.modal) return;

        // 原生方式隐藏
        this.modal.style.display = 'none';
        this.modal.classList.remove('show');
        document.body.classList.remove('modal-open');
        
        // 移除背景遮罩
        const backdrop = document.getElementById('simpleModalBackdrop');
        if (backdrop) {
            backdrop.remove();
        }
    }

    /**
     * 保存简单配置
     */
    saveSimpleConfig() {
        try {
            const config = {
                hideOnlineStatus: document.getElementById('hideOnlineStatus')?.checked || false,
                disableReadReceipts: document.getElementById('disableReadReceipts')?.checked || false,
                theme: document.getElementById('themeSelect')?.value || 'light'
            };

            // 保存到localStorage
            localStorage.setItem('whatsup_simple_config', JSON.stringify(config));

            // 应用设置
            this.applySimpleConfig(config);

            // 显示成功消息
            this.showMessage('设置已保存！', 'success');

        } catch (error) {
            console.error('Failed to save simple config:', error);
            this.showMessage('保存失败：' + error.message, 'error');
        }
    }

    /**
     * 加载简单配置
     */
    loadSimpleConfig() {
        try {
            const saved = localStorage.getItem('whatsup_simple_config');
            if (saved) {
                const config = JSON.parse(saved);
                
                // 更新表单
                const hideOnlineStatus = document.getElementById('hideOnlineStatus');
                const disableReadReceipts = document.getElementById('disableReadReceipts');
                const themeSelect = document.getElementById('themeSelect');
                
                if (hideOnlineStatus) hideOnlineStatus.checked = config.hideOnlineStatus;
                if (disableReadReceipts) disableReadReceipts.checked = config.disableReadReceipts;
                if (themeSelect) themeSelect.value = config.theme;
                
                // 应用设置
                this.applySimpleConfig(config);
            }
        } catch (error) {
            console.error('Failed to load simple config:', error);
        }
    }

    /**
     * 应用简单配置
     */
    applySimpleConfig(config) {
        try {
            // 应用主题
            this.applyTheme(config.theme);
            
            // 这里可以添加其他设置的应用逻辑
            // Applied simple config
        } catch (error) {
            console.error('Failed to apply simple config:', error);
        }
    }

    /**
     * 应用主题
     */
    applyTheme(theme) {
        try {
            document.body.classList.remove('whatsup-light', 'whatsup-dark');
            document.body.classList.add(`whatsup-${theme}`);
            
            if (theme === 'dark') {
                document.body.style.filter = 'invert(1) hue-rotate(180deg)';
                // 反转图片和视频
                const media = document.querySelectorAll('img, video, canvas');
                media.forEach(el => {
                    el.style.filter = 'invert(1) hue-rotate(180deg)';
                });
            } else {
                document.body.style.filter = '';
                const media = document.querySelectorAll('img, video, canvas');
                media.forEach(el => {
                    el.style.filter = '';
                });
            }
        } catch (error) {
            console.error('Failed to apply theme:', error);
        }
    }

    /**
     * 显示消息
     */
    showMessage(message, type = 'info') {
        // 创建临时消息元素
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type === 'success' ? 'success' : 'danger'} alert-dismissible fade show`;
        alertDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 9999;
            min-width: 300px;
        `;
        alertDiv.innerHTML = `
            ${message}
            <button type="button" class="btn-close" onclick="this.parentElement.remove()"></button>
        `;
        
        document.body.appendChild(alertDiv);
        
        // 3秒后自动移除
        setTimeout(() => {
            if (alertDiv.parentElement) {
                alertDiv.remove();
            }
        }, 3000);
    }

    /**
     * 销毁
     */
    destroy() {
        if (this.modal) {
            this.modal.remove();
            this.modal = null;
        }
        this.isInitialized = false;
    }
}

// 创建并导出实例
const simplifiedExtensionOptions = new SimplifiedExtensionOptions();

export default simplifiedExtensionOptions;
