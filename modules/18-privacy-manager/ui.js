/**
 * Privacy UI Components
 * 隐私功能UI组件
 */

class PrivacyUI {
    constructor(locales) {
        this.locales = locales;
        this.isInitialized = false;
        this.notificationContainer = null;
    }

    /**
     * 初始化UI组件
     */
    async init() {
        if (this.isInitialized) {
            return;
        }

        try {
            this.createNotificationContainer();
            this.injectStyles();
            this.isInitialized = true;
            console.log('✅ Privacy UI initialized');
        } catch (error) {
            console.error('❌ Failed to initialize Privacy UI:', error);
            throw error;
        }
    }

    /**
     * 创建通知容器
     */
    createNotificationContainer() {
        // 移除现有容器
        const existingContainer = document.getElementById('whatsup-privacy-notifications');
        if (existingContainer) {
            existingContainer.remove();
        }

        // 创建新容器
        this.notificationContainer = document.createElement('div');
        this.notificationContainer.id = 'whatsup-privacy-notifications';
        this.notificationContainer.className = 'privacy-notifications-container';
        
        document.body.appendChild(this.notificationContainer);
    }

    /**
     * 注入样式
     */
    injectStyles() {
        const existingStyles = document.getElementById('whatsup-privacy-ui-styles');
        if (existingStyles) {
            existingStyles.remove();
        }

        const styleElement = document.createElement('style');
        styleElement.id = 'whatsup-privacy-ui-styles';
        styleElement.textContent = this.getUIStyles();
        document.head.appendChild(styleElement);
    }

    /**
     * 获取UI样式
     */
    getUIStyles() {
        return `
            /* Privacy Modal Styles */
            .privacy-modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: 999999;
                opacity: 0;
                visibility: hidden;
                transition: opacity 0.3s ease, visibility 0.3s ease;
            }

            .privacy-modal.show {
                opacity: 1;
                visibility: visible;
            }

            .privacy-modal-overlay {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.7);
                backdrop-filter: blur(4px);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
            }

            .privacy-modal-content {
                background: #fff;
                border-radius: 12px;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                max-width: 600px;
                width: 100%;
                max-height: 80vh;
                display: flex;
                flex-direction: column;
                transform: translateY(30px);
                transition: transform 0.3s ease;
            }

            .privacy-modal.show .privacy-modal-content {
                transform: translateY(0);
            }

            .privacy-modal-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 20px 24px;
                border-bottom: 1px solid #e5e5e5;
                flex-shrink: 0;
            }

            .privacy-modal-title {
                margin: 0;
                font-size: 20px;
                font-weight: 600;
                color: #333;
                display: flex;
                align-items: center;
                gap: 10px;
            }

            .privacy-icon {
                font-size: 24px;
            }

            .privacy-modal-close {
                background: none;
                border: none;
                font-size: 24px;
                cursor: pointer;
                color: #666;
                width: 32px;
                height: 32px;
                display: flex;
                align-items: center;
                justify-content: center;
                border-radius: 6px;
                transition: background-color 0.2s ease;
            }

            .privacy-modal-close:hover {
                background-color: #f5f5f5;
                color: #333;
            }

            .privacy-modal-body {
                flex: 1;
                overflow: hidden;
                display: flex;
                flex-direction: column;
            }

            .privacy-tabs {
                display: flex;
                border-bottom: 1px solid #e5e5e5;
                background: #f8f9fa;
                flex-shrink: 0;
            }

            .privacy-tab {
                flex: 1;
                padding: 12px 16px;
                background: none;
                border: none;
                cursor: pointer;
                font-size: 14px;
                font-weight: 500;
                color: #666;
                transition: all 0.2s ease;
                position: relative;
            }

            .privacy-tab:hover {
                background-color: rgba(0, 0, 0, 0.05);
                color: #333;
            }

            .privacy-tab.active {
                color: #00a884;
                background-color: #fff;
            }

            .privacy-tab.active::after {
                content: '';
                position: absolute;
                bottom: 0;
                left: 0;
                right: 0;
                height: 2px;
                background-color: #00a884;
            }

            .privacy-tab-content {
                flex: 1;
                overflow-y: auto;
                position: relative;
            }

            .privacy-panel {
                display: none;
                padding: 24px;
                animation: fadeIn 0.3s ease;
            }

            .privacy-panel.active {
                display: block;
            }

            @keyframes fadeIn {
                from { opacity: 0; transform: translateY(10px); }
                to { opacity: 1; transform: translateY(0); }
            }

            .privacy-panel h3 {
                margin: 0 0 8px 0;
                font-size: 18px;
                font-weight: 600;
                color: #333;
            }

            .privacy-description {
                margin: 0 0 24px 0;
                color: #666;
                font-size: 14px;
                line-height: 1.5;
            }

            .privacy-options {
                display: flex;
                flex-direction: column;
                gap: 16px;
            }

            .privacy-option {
                display: flex;
                align-items: flex-start;
                gap: 12px;
                padding: 16px;
                background: #f8f9fa;
                border-radius: 8px;
                transition: background-color 0.2s ease;
            }

            .privacy-option:hover {
                background: #f0f1f3;
            }

            .privacy-switch {
                position: relative;
                display: inline-block;
                width: 44px;
                height: 24px;
                flex-shrink: 0;
                margin-top: 2px;
            }

            .privacy-switch input {
                opacity: 0;
                width: 0;
                height: 0;
            }

            .privacy-slider {
                position: absolute;
                cursor: pointer;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background-color: #ccc;
                transition: 0.3s;
                border-radius: 24px;
            }

            .privacy-slider:before {
                position: absolute;
                content: "";
                height: 18px;
                width: 18px;
                left: 3px;
                bottom: 3px;
                background-color: white;
                transition: 0.3s;
                border-radius: 50%;
                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
            }

            input:checked + .privacy-slider {
                background-color: #00a884;
            }

            input:checked + .privacy-slider:before {
                transform: translateX(20px);
            }

            .privacy-option-info {
                flex: 1;
            }

            .privacy-option-title {
                display: block;
                font-weight: 500;
                color: #333;
                margin-bottom: 4px;
                font-size: 14px;
            }

            .privacy-option-desc {
                display: block;
                color: #666;
                font-size: 13px;
                line-height: 1.4;
            }

            .privacy-modal-footer {
                display: flex;
                align-items: center;
                justify-content: flex-end;
                gap: 12px;
                padding: 20px 24px;
                border-top: 1px solid #e5e5e5;
                flex-shrink: 0;
            }

            .privacy-btn {
                padding: 10px 20px;
                border-radius: 6px;
                font-size: 14px;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s ease;
                border: none;
                outline: none;
            }

            .privacy-btn-primary {
                background-color: #00a884;
                color: white;
            }

            .privacy-btn-primary:hover {
                background-color: #008f72;
                transform: translateY(-1px);
                box-shadow: 0 4px 12px rgba(0, 168, 132, 0.3);
            }

            .privacy-btn-secondary {
                background-color: #f5f5f5;
                color: #666;
                border: 1px solid #ddd;
            }

            .privacy-btn-secondary:hover {
                background-color: #e9e9e9;
                color: #333;
                border-color: #ccc;
            }

            /* Notification Styles */
            .privacy-notifications-container {
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 1000000;
                pointer-events: none;
            }

            .privacy-notification {
                background: #fff;
                border-radius: 8px;
                box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
                margin-bottom: 12px;
                padding: 16px 20px;
                max-width: 350px;
                pointer-events: auto;
                transform: translateX(400px);
                opacity: 0;
                transition: all 0.3s ease;
                border-left: 4px solid #00a884;
            }

            .privacy-notification.show {
                transform: translateX(0);
                opacity: 1;
            }

            .privacy-notification.success {
                border-left-color: #00a884;
            }

            .privacy-notification.error {
                border-left-color: #f44336;
            }

            .privacy-notification.warning {
                border-left-color: #ff9800;
            }

            .privacy-notification-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-bottom: 4px;
            }

            .privacy-notification-title {
                font-weight: 600;
                color: #333;
                font-size: 14px;
            }

            .privacy-notification-close {
                background: none;
                border: none;
                font-size: 16px;
                cursor: pointer;
                color: #999;
                padding: 0;
                width: 20px;
                height: 20px;
                display: flex;
                align-items: center;
                justify-content: center;
            }

            .privacy-notification-close:hover {
                color: #666;
            }

            .privacy-notification-message {
                color: #666;
                font-size: 13px;
                line-height: 1.4;
            }

            /* Dark Mode Support */
            @media (prefers-color-scheme: dark) {
                .privacy-modal-content {
                    background: #2f2f2f;
                    color: #fff;
                }

                .privacy-modal-title {
                    color: #fff;
                }

                .privacy-modal-close {
                    color: #ccc;
                }

                .privacy-modal-close:hover {
                    background-color: #444;
                    color: #fff;
                }

                .privacy-tabs {
                    background: #383838;
                    border-bottom-color: #444;
                }

                .privacy-tab {
                    color: #ccc;
                }

                .privacy-tab:hover {
                    background-color: rgba(255, 255, 255, 0.1);
                    color: #fff;
                }

                .privacy-tab.active {
                    background-color: #2f2f2f;
                    color: #00a884;
                }

                .privacy-panel h3 {
                    color: #fff;
                }

                .privacy-description {
                    color: #ccc;
                }

                .privacy-option {
                    background: #383838;
                }

                .privacy-option:hover {
                    background: #444;
                }

                .privacy-option-title {
                    color: #fff;
                }

                .privacy-option-desc {
                    color: #ccc;
                }

                .privacy-btn-secondary {
                    background-color: #444;
                    color: #ccc;
                    border-color: #555;
                }

                .privacy-btn-secondary:hover {
                    background-color: #555;
                    color: #fff;
                    border-color: #666;
                }

                .privacy-notification {
                    background: #2f2f2f;
                    color: #fff;
                }

                .privacy-notification-title {
                    color: #fff;
                }

                .privacy-notification-message {
                    color: #ccc;
                }
            }

            /* Responsive Design */
            @media (max-width: 640px) {
                .privacy-modal-overlay {
                    padding: 10px;
                }

                .privacy-modal-content {
                    max-height: 90vh;
                }

                .privacy-modal-header {
                    padding: 16px 20px;
                }

                .privacy-modal-title {
                    font-size: 18px;
                }

                .privacy-panel {
                    padding: 20px;
                }

                .privacy-option {
                    padding: 12px;
                }

                .privacy-modal-footer {
                    padding: 16px 20px;
                }

                .privacy-notifications-container {
                    top: 10px;
                    right: 10px;
                    left: 10px;
                }

                .privacy-notification {
                    max-width: none;
                    transform: translateY(-100px);
                }

                .privacy-notification.show {
                    transform: translateY(0);
                }
            }

            /* Animation for settings changes */
            .privacy-setting-changed {
                animation: settingPulse 0.6s ease;
            }

            @keyframes settingPulse {
                0% { transform: scale(1); }
                50% { transform: scale(1.02); }
                100% { transform: scale(1); }
            }
        `;
    }

    /**
     * 显示通知
     */
    showNotification(title, message, type = 'success', duration = 4000) {
        if (!this.notificationContainer) {
            this.createNotificationContainer();
        }

        const notification = document.createElement('div');
        notification.className = `privacy-notification ${type}`;
        
        notification.innerHTML = `
            <div class="privacy-notification-header">
                <span class="privacy-notification-title">${title}</span>
                <button class="privacy-notification-close">&times;</button>
            </div>
            <div class="privacy-notification-message">${message}</div>
        `;

        // 关闭按钮事件
        const closeBtn = notification.querySelector('.privacy-notification-close');
        closeBtn.addEventListener('click', () => {
            this.hideNotification(notification);
        });

        // 添加到容器
        this.notificationContainer.appendChild(notification);

        // 显示动画
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);

        // 自动隐藏
        if (duration > 0) {
            setTimeout(() => {
                this.hideNotification(notification);
            }, duration);
        }

        return notification;
    }

    /**
     * 隐藏通知
     */
    hideNotification(notification) {
        notification.classList.remove('show');
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }

    /**
     * 显示确认对话框
     */
    showConfirm(title, message, confirmText = null, cancelText = null) {
        return new Promise((resolve) => {
            const t = (key) => this.locales.t(key);
            
            const confirmBtn = confirmText || t('common.confirm');
            const cancelBtn = cancelText || t('common.cancel');

            // 创建确认对话框
            const modal = document.createElement('div');
            modal.className = 'privacy-modal';
            modal.innerHTML = `
                <div class="privacy-modal-overlay">
                    <div class="privacy-modal-content" style="max-width: 400px;">
                        <div class="privacy-modal-header">
                            <h2 class="privacy-modal-title">${title}</h2>
                        </div>
                        <div class="privacy-modal-body" style="padding: 24px;">
                            <p style="margin: 0; color: #666; line-height: 1.5;">${message}</p>
                        </div>
                        <div class="privacy-modal-footer">
                            <button class="privacy-btn privacy-btn-secondary privacy-cancel-btn">${cancelBtn}</button>
                            <button class="privacy-btn privacy-btn-primary privacy-confirm-btn">${confirmBtn}</button>
                        </div>
                    </div>
                </div>
            `;

            // 事件处理
            const confirmButton = modal.querySelector('.privacy-confirm-btn');
            const cancelButton = modal.querySelector('.privacy-cancel-btn');
            const overlay = modal.querySelector('.privacy-modal-overlay');

            const cleanup = () => {
                modal.classList.remove('show');
                setTimeout(() => {
                    if (modal.parentNode) {
                        modal.parentNode.removeChild(modal);
                    }
                }, 300);
            };

            confirmButton.addEventListener('click', () => {
                cleanup();
                resolve(true);
            });

            cancelButton.addEventListener('click', () => {
                cleanup();
                resolve(false);
            });

            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    cleanup();
                    resolve(false);
                }
            });

            // ESC键关闭
            const escHandler = (e) => {
                if (e.key === 'Escape') {
                    document.removeEventListener('keydown', escHandler);
                    cleanup();
                    resolve(false);
                }
            };
            document.addEventListener('keydown', escHandler);

            // 显示对话框
            document.body.appendChild(modal);
            setTimeout(() => {
                modal.classList.add('show');
            }, 10);
        });
    }

    /**
     * 显示加载指示器
     */
    showLoading(message = 'Loading...') {
        const loader = document.createElement('div');
        loader.id = 'privacy-loader';
        loader.innerHTML = `
            <div class="privacy-modal-overlay">
                <div style="
                    background: #fff;
                    border-radius: 8px;
                    padding: 30px;
                    text-align: center;
                    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
                ">
                    <div style="
                        width: 40px;
                        height: 40px;
                        border: 4px solid #f3f3f3;
                        border-top: 4px solid #00a884;
                        border-radius: 50%;
                        animation: spin 1s linear infinite;
                        margin: 0 auto 15px auto;
                    "></div>
                    <div style="color: #666; font-size: 14px;">${message}</div>
                </div>
            </div>
            <style>
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            </style>
        `;
        
        loader.className = 'privacy-modal show';
        document.body.appendChild(loader);
        
        return loader;
    }

    /**
     * 隐藏加载指示器
     */
    hideLoading() {
        const loader = document.getElementById('privacy-loader');
        if (loader) {
            loader.classList.remove('show');
            setTimeout(() => {
                if (loader.parentNode) {
                    loader.parentNode.removeChild(loader);
                }
            }, 300);
        }
    }

    /**
     * 添加设置变更动画
     */
    animateSettingChange(element) {
        if (element) {
            element.classList.add('privacy-setting-changed');
            setTimeout(() => {
                element.classList.remove('privacy-setting-changed');
            }, 600);
        }
    }

    /**
     * 创建工具提示
     */
    createTooltip(element, text) {
        let tooltip = null;

        const showTooltip = (e) => {
            tooltip = document.createElement('div');
            tooltip.className = 'privacy-tooltip';
            tooltip.textContent = text;
            tooltip.style.cssText = `
                position: fixed;
                background: #333;
                color: #fff;
                padding: 6px 10px;
                border-radius: 4px;
                font-size: 12px;
                z-index: 1000001;
                pointer-events: none;
                white-space: nowrap;
                transform: translateX(-50%);
                top: ${e.target.getBoundingClientRect().top - 35}px;
                left: ${e.target.getBoundingClientRect().left + e.target.offsetWidth / 2}px;
                opacity: 0;
                transition: opacity 0.2s ease;
            `;
            
            document.body.appendChild(tooltip);
            setTimeout(() => {
                if (tooltip) tooltip.style.opacity = '1';
            }, 10);
        };

        const hideTooltip = () => {
            if (tooltip) {
                tooltip.style.opacity = '0';
                setTimeout(() => {
                    if (tooltip && tooltip.parentNode) {
                        tooltip.parentNode.removeChild(tooltip);
                    }
                    tooltip = null;
                }, 200);
            }
        };

        element.addEventListener('mouseenter', showTooltip);
        element.addEventListener('mouseleave', hideTooltip);
        
        return { showTooltip, hideTooltip };
    }

    /**
     * 销毁UI组件
     */
    destroy() {
        // 移除通知容器
        if (this.notificationContainer) {
            this.notificationContainer.remove();
            this.notificationContainer = null;
        }

        // 移除样式
        const styleElement = document.getElementById('whatsup-privacy-ui-styles');
        if (styleElement) {
            styleElement.remove();
        }

        // 移除加载指示器
        this.hideLoading();

        this.isInitialized = false;
    }
}

// 暴露到全局作用域
window.PrivacyUI = PrivacyUI;
