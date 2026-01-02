/**
 * Privacy Modal Component
 * 隐私设置模态框组件
 */

class PrivacyModal {
    constructor(core, storage, locales, ui) {
        this.core = core;
        this.storage = storage;
        this.locales = locales;
        this.ui = ui;
        
        this.modalId = 'privacy-modal';
        this.isInitialized = false;
        this.modalElement = null;
    }

    /**
     * 初始化模态框
     */
    async init() {
        if (this.isInitialized) {
            return;
        }

        try {
            await this.createModal();
            this.bindEvents();
            this.isInitialized = true;
            console.log('✅ Privacy Modal initialized');
        } catch (error) {
            console.error('❌ Failed to initialize Privacy Modal:', error);
            throw error;
        }
    }

    /**
     * 创建模态框HTML
     */
    async createModal() {
        // 检查是否已存在
        const existingModal = document.getElementById(this.modalId);
        if (existingModal) {
            existingModal.remove();
        }

        const modalHTML = await this.generateModalHTML();
        
        // 创建模态框元素
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = modalHTML;
        this.modalElement = modalContainer.firstElementChild;
        
        // 添加到页面
        document.body.appendChild(this.modalElement);
    }

    /**
     * 生成模态框HTML
     */
    async generateModalHTML() {
        const t = (key) => this.locales.t(key);
        
        return `
            <div id="${this.modalId}" class="privacy-modal" style="display: none;">
                <div class="privacy-modal-overlay">
                    <div class="privacy-modal-content">
                        <div class="privacy-modal-header">
                            <h2 class="privacy-modal-title">
                                <i class="privacy-icon">🛡️</i>
                                ${t('privacy.title')}
                            </h2>
                            <button class="privacy-modal-close" aria-label="${t('common.close')}">&times;</button>
                        </div>
                        
                        <div class="privacy-modal-body">
                            <div class="privacy-tabs">
                                <button class="privacy-tab active" data-tab="blur">${t('privacy.tabs.blur')}</button>
                                <button class="privacy-tab" data-tab="stealth">${t('privacy.tabs.stealth')}</button>
                                <button class="privacy-tab" data-tab="notifications">${t('privacy.tabs.notifications')}</button>
                            </div>
                            
                            <div class="privacy-tab-content">
                                <!-- 隐私遮盖选项 -->
                                <div class="privacy-panel active" data-panel="blur">
                                    <h3>${t('privacy.blur.title')}</h3>
                                    <p class="privacy-description">${t('privacy.blur.description')}</p>
                                    
                                    <div class="privacy-options">
                                        <div class="privacy-option">
                                            <label class="privacy-switch">
                                                <input type="checkbox" id="blur-recent-messages" data-setting="blurRecentMessages">
                                                <span class="privacy-slider"></span>
                                            </label>
                                            <div class="privacy-option-info">
                                                <span class="privacy-option-title">${t('privacy.blur.recentMessages')}</span>
                                                <span class="privacy-option-desc">${t('privacy.blur.recentMessagesDesc')}</span>
                                            </div>
                                        </div>
                                        
                                        <div class="privacy-option">
                                            <label class="privacy-switch">
                                                <input type="checkbox" id="blur-contact-names" data-setting="blurContactNames">
                                                <span class="privacy-slider"></span>
                                            </label>
                                            <div class="privacy-option-info">
                                                <span class="privacy-option-title">${t('privacy.blur.contactNames')}</span>
                                                <span class="privacy-option-desc">${t('privacy.blur.contactNamesDesc')}</span>
                                            </div>
                                        </div>
                                        
                                        <div class="privacy-option">
                                            <label class="privacy-switch">
                                                <input type="checkbox" id="blur-contact-photos" data-setting="blurContactPhotos">
                                                <span class="privacy-slider"></span>
                                            </label>
                                            <div class="privacy-option-info">
                                                <span class="privacy-option-title">${t('privacy.blur.contactPhotos')}</span>
                                                <span class="privacy-option-desc">${t('privacy.blur.contactPhotosDesc')}</span>
                                            </div>
                                        </div>
                                        
                                        <div class="privacy-option">
                                            <label class="privacy-switch">
                                                <input type="checkbox" id="blur-messages" data-setting="blurMessages">
                                                <span class="privacy-slider"></span>
                                            </label>
                                            <div class="privacy-option-info">
                                                <span class="privacy-option-title">${t('privacy.blur.messages')}</span>
                                                <span class="privacy-option-desc">${t('privacy.blur.messagesDesc')}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                
                                <!-- 隐身功能选项 -->
                                <div class="privacy-panel" data-panel="stealth">
                                    <h3>${t('privacy.stealth.title')}</h3>
                                    <p class="privacy-description">${t('privacy.stealth.description')}</p>
                                    
                                    <div class="privacy-options">
                                        <div class="privacy-option">
                                            <label class="privacy-switch">
                                                <input type="checkbox" id="hide-online-status" data-setting="hideOnlineStatus">
                                                <span class="privacy-slider"></span>
                                            </label>
                                            <div class="privacy-option-info">
                                                <span class="privacy-option-title">${t('privacy.stealth.hideOnline')}</span>
                                                <span class="privacy-option-desc">${t('privacy.stealth.hideOnlineDesc')}</span>
                                            </div>
                                        </div>
                                        
                                        <div class="privacy-option">
                                            <label class="privacy-switch">
                                                <input type="checkbox" id="hide-typing-status" data-setting="hideTypingStatus">
                                                <span class="privacy-slider"></span>
                                            </label>
                                            <div class="privacy-option-info">
                                                <span class="privacy-option-title">${t('privacy.stealth.hideTyping')}</span>
                                                <span class="privacy-option-desc">${t('privacy.stealth.hideTypingDesc')}</span>
                                            </div>
                                        </div>
                                        
                                        <div class="privacy-option">
                                            <label class="privacy-switch">
                                                <input type="checkbox" id="hide-audio-listening" data-setting="hideAudioListening">
                                                <span class="privacy-slider"></span>
                                            </label>
                                            <div class="privacy-option-info">
                                                <span class="privacy-option-title">${t('privacy.stealth.hideAudio')}</span>
                                                <span class="privacy-option-desc">${t('privacy.stealth.hideAudioDesc')}</span>
                                            </div>
                                        </div>
                                        
                                        <div class="privacy-option">
                                            <label class="privacy-switch">
                                                <input type="checkbox" id="disable-read-receipts" data-setting="disableReadReceipts">
                                                <span class="privacy-slider"></span>
                                            </label>
                                            <div class="privacy-option-info">
                                                <span class="privacy-option-title">${t('privacy.stealth.disableReadReceipts')}</span>
                                                <span class="privacy-option-desc">${t('privacy.stealth.disableReadReceiptsDesc')}</span>
                                            </div>
                                        </div>
                                        
                                        <div class="privacy-option">
                                            <label class="privacy-switch">
                                                <input type="checkbox" id="disable-status-viewed" data-setting="disableStatusViewed">
                                                <span class="privacy-slider"></span>
                                            </label>
                                            <div class="privacy-option-info">
                                                <span class="privacy-option-title">${t('privacy.stealth.disableStatusViewed')}</span>
                                                <span class="privacy-option-desc">${t('privacy.stealth.disableStatusViewedDesc')}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                
                                <!-- 通知选项 -->
                                <div class="privacy-panel" data-panel="notifications">
                                    <h3>${t('privacy.notifications.title')}</h3>
                                    <p class="privacy-description">${t('privacy.notifications.description')}</p>
                                    
                                    <div class="privacy-options">
                                        <div class="privacy-option">
                                            <label class="privacy-switch">
                                                <input type="checkbox" id="contact-online-notify" data-setting="contactOnlineNotify">
                                                <span class="privacy-slider"></span>
                                            </label>
                                            <div class="privacy-option-info">
                                                <span class="privacy-option-title">${t('privacy.notifications.contactOnline')}</span>
                                                <span class="privacy-option-desc">${t('privacy.notifications.contactOnlineDesc')}</span>
                                            </div>
                                        </div>
                                        
                                        <div class="privacy-option">
                                            <label class="privacy-switch">
                                                <input type="checkbox" id="specific-contact-notify" data-setting="specificContactNotify">
                                                <span class="privacy-slider"></span>
                                            </label>
                                            <div class="privacy-option-info">
                                                <span class="privacy-option-title">${t('privacy.notifications.specificContact')}</span>
                                                <span class="privacy-option-desc">${t('privacy.notifications.specificContactDesc')}</span>
                                            </div>
                                        </div>
                                        
                                        <div class="privacy-option">
                                            <label class="privacy-switch">
                                                <input type="checkbox" id="auto-reject-calls" data-setting="autoRejectCalls">
                                                <span class="privacy-slider"></span>
                                            </label>
                                            <div class="privacy-option-info">
                                                <span class="privacy-option-title">${t('privacy.notifications.autoRejectCalls')}</span>
                                                <span class="privacy-option-desc">${t('privacy.notifications.autoRejectCallsDesc')}</span>
                                            </div>
                                        </div>
                                        
                                        <div class="privacy-option">
                                            <label class="privacy-switch">
                                                <input type="checkbox" id="notification-sound" data-setting="notificationSound">
                                                <span class="privacy-slider"></span>
                                            </label>
                                            <div class="privacy-option-info">
                                                <span class="privacy-option-title">${t('privacy.notifications.sound')}</span>
                                                <span class="privacy-option-desc">${t('privacy.notifications.soundDesc')}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="privacy-modal-footer">
                            <button class="privacy-btn privacy-btn-secondary" id="privacy-reset-btn">
                                ${t('common.reset')}
                            </button>
                            <button class="privacy-btn privacy-btn-primary" id="privacy-save-btn">
                                ${t('common.save')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        if (!this.modalElement) return;

        // 关闭按钮
        const closeBtn = this.modalElement.querySelector('.privacy-modal-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.hide());
        }

        // 点击遮罩关闭
        const overlay = this.modalElement.querySelector('.privacy-modal-overlay');
        if (overlay) {
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    this.hide();
                }
            });
        }

        // Tab切换
        const tabs = this.modalElement.querySelectorAll('.privacy-tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });

        // 设置开关
        const switches = this.modalElement.querySelectorAll('input[data-setting]');
        switches.forEach(switchEl => {
            switchEl.addEventListener('change', (e) => {
                this.handleSettingChange(e.target.dataset.setting, e.target.checked);
            });
        });

        // 保存按钮
        const saveBtn = this.modalElement.querySelector('#privacy-save-btn');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => this.saveSettings());
        }

        // 重置按钮
        const resetBtn = this.modalElement.querySelector('#privacy-reset-btn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => this.resetSettings());
        }

        // ESC键关闭
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.modalElement.style.display !== 'none') {
                this.hide();
            }
        });
    }

    /**
     * 显示模态框
     */
    async show() {
        if (!this.isInitialized || !this.modalElement) {
            console.warn('Privacy Modal not initialized');
            return;
        }

        // 加载当前设置
        await this.loadCurrentSettings();
        
        // 显示模态框
        this.modalElement.style.display = 'block';
        
        // 添加显示动画
        setTimeout(() => {
            this.modalElement.classList.add('show');
        }, 10);

        // 触发显示事件
        document.dispatchEvent(new CustomEvent('privacyModalShown'));
    }

    /**
     * 隐藏模态框
     */
    hide() {
        if (!this.modalElement) return;

        this.modalElement.classList.remove('show');
        
        setTimeout(() => {
            this.modalElement.style.display = 'none';
        }, 300);

        // 触发隐藏事件
        document.dispatchEvent(new CustomEvent('privacyModalHidden'));
    }

    /**
     * 切换标签页
     */
    switchTab(tabName) {
        // 更新标签按钮状态
        const tabs = this.modalElement.querySelectorAll('.privacy-tab');
        tabs.forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tab === tabName);
        });

        // 更新面板显示
        const panels = this.modalElement.querySelectorAll('.privacy-panel');
        panels.forEach(panel => {
            panel.classList.toggle('active', panel.dataset.panel === tabName);
        });
    }

    /**
     * 处理设置变更
     */
    async handleSettingChange(setting, value) {
        try {
            await this.storage.set(setting, value);
            await this.core.applySetting(setting, value);
        } catch (error) {
            console.error('Failed to update setting:', setting, error);
        }
    }

    /**
     * 加载当前设置
     */
    async loadCurrentSettings() {
        try {
            const settings = await this.storage.getAll();
            
            // 更新UI状态
            Object.entries(settings).forEach(([key, value]) => {
                const input = this.modalElement.querySelector(`[data-setting="${key}"]`);
                if (input && input.type === 'checkbox') {
                    input.checked = value;
                }
            });
        } catch (error) {
            console.error('Failed to load settings:', error);
        }
    }

    /**
     * 保存设置
     */
    async saveSettings() {
        try {
            const settings = {};
            const inputs = this.modalElement.querySelectorAll('[data-setting]');
            
            inputs.forEach(input => {
                if (input.type === 'checkbox') {
                    settings[input.dataset.setting] = input.checked;
                }
            });

            await this.storage.setMultiple(settings);
            await this.core.applySettings();
            
            this.hide();
            
            // 显示成功消息
            this.ui.showNotification(
                this.locales.t('common.success'),
                this.locales.t('privacy.saveSuccess')
            );
        } catch (error) {
            console.error('Failed to save settings:', error);
            this.ui.showNotification(
                this.locales.t('common.error'),
                this.locales.t('privacy.saveError')
            );
        }
    }

    /**
     * 重置设置
     */
    async resetSettings() {
        try {
            const confirmed = await this.ui.showConfirm(
                this.locales.t('privacy.resetConfirm'),
                this.locales.t('privacy.resetConfirmDesc')
            );

            if (!confirmed) return;

            await this.storage.clear();
            await this.core.resetAllEffects();
            await this.loadCurrentSettings();
            
            this.ui.showNotification(
                this.locales.t('common.success'),
                this.locales.t('privacy.resetSuccess')
            );
        } catch (error) {
            console.error('Failed to reset settings:', error);
            this.ui.showNotification(
                this.locales.t('common.error'),
                this.locales.t('privacy.resetError')
            );
        }
    }

    /**
     * 销毁模态框
     */
    destroy() {
        if (this.modalElement) {
            this.modalElement.remove();
            this.modalElement = null;
        }
        
        this.isInitialized = false;
    }
}

// 暴露到全局作用域
window.PrivacyModal = PrivacyModal;
