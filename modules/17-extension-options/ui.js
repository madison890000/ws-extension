/**
 * 扩展选项UI管理器 - 复刻 WhatsAppNew Options UI
 * Extension Options UI Manager - WhatsAppNew Options UI Clone
 * 
 * 一比一复刻 WhatsAppNew 的 Options 弹窗界面
 */

export class ExtensionOptionsUI {
    constructor(config, locale, extensionOptions = null) {
        this.config = config;
        this.locale = locale;
        this.extensionOptions = extensionOptions; // 引用主模块实例
        this.modal = null;
        this.isVisible = false;
        this.formElements = new Map();
    }
    
    /**
     * 设置主模块引用
     * @param {Object} extensionOptions - ExtensionOptions 实例
     */
    setExtensionOptions(extensionOptions) {
        this.extensionOptions = extensionOptions;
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
        // 移除已存在的模态框
        const existingModal = document.getElementById('whatsupOptionsModal');
        if (existingModal) {
            existingModal.remove();
        }

        const modalHTML = this.getModalHTML();
        const modalElement = document.createElement('div');
        modalElement.innerHTML = modalHTML;
        this.modal = modalElement.firstElementChild;
        document.body.appendChild(this.modal);
        this.initFormElements();
    }

    /**
     * 获取模态框HTML - 复刻 WhatsAppNew 风格
     * @returns {string} HTML字符串
     */
    getModalHTML() {
        return `
        <div id="whatsupOptionsModal" class="whatsup-options-modal">
            <div class="options-dialog">
                <!-- 标题栏 -->
                <div class="options-header">
                    <div class="options-header-left">
                        <svg class="options-header-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z"/>
                        </svg>
                        <h2 class="options-header-title">${this.locale.getText('opcoes12')}</h2>
                    </div>
                    <div class="options-header-right">
                        <button class="options-pin-btn" title="Pin">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M16,12V4H17V2H7V4H8V12L6,14V16H11.2V22H12.8V16H18V14L16,12Z"/>
                            </svg>
                        </button>
                        <button class="options-close-btn" title="Close">&times;</button>
                    </div>
                </div>
                
                <!-- 选项列表 -->
                <div class="options-content">
                    ${this.getOptionsListHTML()}
                </div>
                
                <!-- 底部操作栏 -->
                <div class="options-footer">
                    <div class="options-footer-right">
                        <button class="options-btn options-btn-save">${this.locale.getText('salvar')}</button>
                        <button class="options-btn options-btn-close">${this.locale.getText('fechar')}</button>
                    </div>
                </div>
            </div>
        </div>
        `;
    }

    /**
     * 获取选项列表HTML - 复刻 WhatsAppNew 的所有选项分组
     * @returns {string} HTML字符串
     */
    getOptionsListHTML() {
        const options = [
            // Display 显示
            {
                group: 'displayGroup',
                items: [
                    { key: 'display.fullScreenMode', text: 'fullScreenMode', hasNew: false }
                ]
            },
            // Messages 消息
            {
                group: 'messagesGroup',
                items: [
                    { key: 'messages.restoreDeletedMessages', text: 'restoreDeletedMessages', hasNew: true }
                ]
            },
            // Conversations 对话
            {
                group: 'conversationsGroup',
                items: [
                    { key: 'conversations.keepUnreadOnTop', text: 'keepUnreadOnTop', hasNew: true }
                ]
            },
            // Status 状态
            {
                group: 'statusGroup',
                items: [
                    { key: 'status.downloadByClick', text: 'downloadStatusByClick', hasNew: false }
                ]
            },
            // Delete messages 删除消息
            {
                group: 'deleteMessagesGroup',
                items: [
                    { key: 'deleteMessages.unlimitedDelete', text: 'allowDeleteAnytime', hasNew: true }
                ]
            },
            // Name in messages 消息中的姓名
            {
                group: 'nameInMessagesGroup',
                items: [
                    { key: 'nameInMessages.addNameAtBeginning', text: 'sendWithName', hasNew: true }
                ]
            },
            // Calls 通话
            {
                group: 'callsGroup',
                items: [
                    { key: 'calls.autoRejectCalls', text: 'autoRejectCalls', hasNew: true }
                ]
            },
            // Pinned conversations 固定对话
            {
                group: 'pinnedConversationsGroup',
                items: [
                    { key: 'pinnedConversations.unlimitedPins', text: 'pinUnlimited', hasNew: false }
                ]
            },
            // File size 文件大小
            {
                group: 'fileSizeGroup',
                items: [
                    { key: 'fileSize.increaseVideoLimit', text: 'increaseVideoLimit', hasNew: true }
                ]
            },
            // Message sharing 消息分享
            {
                group: 'messageSharingGroup',
                items: [
                    { key: 'messageSharing.increaseSharingLimit', text: 'increaseSharingLimit', hasNew: false }
                ]
            },
            // Chats 聊天
            {
                group: 'chatsGroup',
                items: [
                    { key: 'chats.disableChatFilters', text: 'disableChatFilters', hasNew: true }
                ]
            },
            // Link preview 链接预览
            {
                group: 'linkPreviewGroup',
                items: [
                    { key: 'linkPreview.enableLargePreview', text: 'enableLargePreview', hasNew: true }
                ]
            },
            // Quick messages 快捷消息
            {
                group: 'quickMessagesGroup',
                items: [
                    { key: 'quickMessages.keepAlwaysOpen', text: 'keepQuickMessagesOpen', hasNew: true }
                ]
            },
            // Shipping notifications 推送通知
            {
                group: 'shippingNotificationsGroup',
                items: [
                    { key: 'shippingNotifications.disableAutoPush', text: 'disableAutoPush', hasNew: true }
                ]
            },
            // Notifications 通知
            {
                group: 'notificationsGroup',
                items: [
                    { key: 'notifications.contactOnlineOffline', text: 'contactOnlineNotify', hasNew: false },
                    { key: 'notifications.specificContactNotify', text: 'specificContactNotify', hasNew: false },
                    { key: 'notifications.playSound', text: 'playNotificationSound', hasNew: false }
                ]
            }
        ];

        return options.map(group => this.renderOptionGroup(group)).join('');
    }

    /**
     * 渲染选项分组
     * @param {Object} group - 分组配置
     * @returns {string} HTML字符串
     */
    renderOptionGroup(group) {
        const groupTitle = this.locale.getText(group.group);
        const itemsHTML = group.items.map(item => this.renderOptionItem(item)).join('');
        
        return `
            <div class="option-group">
                <div class="option-group-header">${groupTitle}</div>
                ${itemsHTML}
            </div>
        `;
    }

    /**
     * 渲染单个选项项 - 开关在左侧，参考消息群发风格
     * @param {Object} item - 选项配置
     * @returns {string} HTML字符串
     */
    renderOptionItem(item) {
        const text = this.locale.getText(item.text);
        const newBadge = item.hasNew ? `<span class="badge-new">${this.locale.getText('newBadge')}</span>` : '';
        const inputId = item.key.replace(/\./g, '-');
        
        // 特定联系人通知需要额外的联系人选择器（作为独立的一行）
        const isSpecificContactNotify = item.key === 'notifications.specificContactNotify';
        
        // 消息名字功能需要额外的自定义名字输入框
        const isNameInMessages = item.key === 'nameInMessages.addNameAtBeginning';
        
        // 主选项行（保持原样式）
        const mainOptionHTML = `
            <div class="option-item" data-key="${item.key}">
                <label class="toggle-switch" for="${inputId}">
                    <input type="checkbox" id="${inputId}" data-config="${item.key}">
                </label>
                <div class="option-item-left">
                    <span class="option-item-text">${text}${newBadge}</span>
                </div>
            </div>
        `;
        
        // 如果是特定联系人通知，添加联系人选择器（作为独立的一行）
        if (isSpecificContactNotify) {
            return mainOptionHTML + this.renderContactSelector();
        }
        
        // 如果是消息名字功能，添加自定义名字输入框（作为独立的一行）
        if (isNameInMessages) {
            return mainOptionHTML + this.renderCustomNameInput();
        }
        
        return mainOptionHTML;
    }

    /**
     * 渲染自定义名字输入框（作为独立的一行，参考原版WhatsAppNew设计）
     * @returns {string} HTML字符串
     */
    renderCustomNameInput() {
        const placeholderText = this.locale.getText('place_holder_digite_nome') || 'Digite o nome aqui';
        const hintText = this.locale.getText('customNameHint') || '留空将使用系统用户名';
        
        return `
            <div class="custom-name-input-container" id="custom-name-input-container" style="
                padding: 10px 20px;
                margin: 5px 0;
                border: 1px solid #e0e0e0;
                border-radius: 8px;
                background-color: #f9f9f9;
                margin-left: 50px;
                display: none;
            ">
                <input 
                    type="text" 
                    id="custom-name-input" 
                    placeholder="${placeholderText}"
                    style="
                        width: 100%;
                        padding: 8px 12px;
                        border: 1px solid #ddd;
                        border-radius: 4px;
                        font-size: 14px;
                        background-color: white;
                        box-sizing: border-box;
                    "
                    data-config="customName"
                />
                <small style="
                    color: #666;
                    font-size: 12px;
                    margin-top: 5px;
                    display: block;
                ">
                    ${hintText}
                </small>
            </div>
        `;
    }

    /**
     * 渲染联系人选择器（作为独立的一行，使用 Selectize）
     * @returns {string} HTML字符串
     */
    renderContactSelector() {
        const selectText = this.locale.getText('selectContacts') || 'Select...';
        const cleanText = this.locale.getText('clean') || 'Clean';
        
        return `
            <div class="contact-selector-row" id="specific-contact-selector" style="display: none;">
                <div class="contact-selector-content">
                    <select id="specific-contacts-select" class="selectize-contacts" multiple placeholder="${selectText}">
                        <option value="">${this.locale.getText('loadingContacts') || 'Loading contacts...'}</option>
                    </select>
                    <button class="btn-clean-contacts" id="clean-contacts-btn">
                        <span class="btn-icon">🗑️</span>
                        ${cleanText}
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * 初始化表单元素
     */
    initFormElements() {
        if (!this.modal) return;
        
        const elements = this.modal.querySelectorAll('[data-config]');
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

        console.log('[ExtensionOptionsUI] bindEvents called, formElements size:', this.formElements.size);

        // 关闭按钮
        const closeBtn = this.modal.querySelector('.options-close-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.hideModal();
            });
        }

        // CLOSE 按钮
        const closeBtnFooter = this.modal.querySelector('.options-btn-close');
        if (closeBtnFooter) {
            closeBtnFooter.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.hideModal();
            });
        }

        // SAVE 按钮
        const saveBtn = this.modal.querySelector('.options-btn-save');
        if (saveBtn) {
            saveBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.saveConfig();
            });
        }

        // 点击背景关闭
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.hideModal();
            }
        });

        // ESC 键关闭
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isVisible) {
                this.hideModal();
            }
        });

        // 直接绑定所有 checkbox 的 change 事件
        const allCheckboxes = this.modal.querySelectorAll('input[type="checkbox"][data-config]');
        console.log('[ExtensionOptionsUI] Found checkboxes:', allCheckboxes.length);
        
        allCheckboxes.forEach(checkbox => {
            const configKey = checkbox.dataset.config;
            console.log('[ExtensionOptionsUI] Binding checkbox:', configKey);
            
            checkbox.addEventListener('change', (e) => {
                e.stopPropagation();
                console.log('[ExtensionOptionsUI] Checkbox changed:', configKey, checkbox.checked);
                
                // 更新开关的视觉状态
                const toggleSwitch = checkbox.closest('.toggle-switch');
                if (toggleSwitch) {
                    if (checkbox.checked) {
                        toggleSwitch.classList.add('active');
                    } else {
                        toggleSwitch.classList.remove('active');
                    }
                }
                
                if (this.config) {
                    this.config.set(configKey, checkbox.checked);
                }
                
                // 特殊处理：消息名字功能的输入框显示/隐藏
                if (configKey === 'nameInMessages.addNameAtBeginning') {
                    const customNameContainer = this.modal.querySelector('#custom-name-input-container');
                    if (customNameContainer) {
                        if (checkbox.checked) {
                            customNameContainer.style.display = 'block';
                            // 如果勾选了，加载保存的自定义名字
                            const customNameInput = customNameContainer.querySelector('#custom-name-input');
                            if (customNameInput) {
                                const savedCustomName = localStorage.getItem('showNameInMessage_customName') || '';
                                customNameInput.value = savedCustomName;
                            }
                        } else {
                            customNameContainer.style.display = 'none';
                        }
                    }
                }
            });
        });

        // 选项项点击事件（点击整行切换开关）
        const optionItems = this.modal.querySelectorAll('.option-item');
        optionItems.forEach(item => {
            item.addEventListener('click', (e) => {
                // 如果点击的是 checkbox 或 toggle-switch，不处理（label 会自动触发）
                if (e.target.tagName === 'INPUT' || e.target.classList.contains('toggle-switch')) {
                    return;
                }
                
                // 如果点击的是联系人选择器区域，不处理
                if (e.target.closest('.contact-selector-wrapper')) {
                    return;
                }
                
                // 如果点击的是自定义名字输入框区域，不处理
                if (e.target.closest('.custom-name-input-container')) {
                    return;
                }
                
                const checkbox = item.querySelector('input[type="checkbox"]');
                if (checkbox) {
                    checkbox.checked = !checkbox.checked;
                    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
                }
            });
        });

        // 特定联系人通知的开关事件
        const specificContactCheckbox = this.modal.querySelector('#notifications-specificContactNotify');
        if (specificContactCheckbox) {
            specificContactCheckbox.addEventListener('change', (e) => {
                const contactSelector = this.modal.querySelector('#specific-contact-selector');
                if (contactSelector) {
                    contactSelector.style.display = e.target.checked ? 'block' : 'none';
                    
                    // 如果开启，加载联系人列表
                    if (e.target.checked) {
                        this.loadContactsForSelector();
                    }
                }
            });
        }

        // 清空联系人按钮（使用 Selectize API）
        const cleanContactsBtn = this.modal.querySelector('#clean-contacts-btn');
        if (cleanContactsBtn) {
            cleanContactsBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                
                // 使用 Selectize API 清空
                const $select = jQuery('#specific-contacts-select');
                if ($select.length > 0 && $select[0].selectize) {
                    $select[0].selectize.clear();
                    this.saveSpecificContactsFromSelectize([]);
                    console.log('[ExtensionOptionsUI] 已清空所有选中的联系人');
                }
            });
        }
    }

    /**
     * 加载表单值
     */
    loadFormValues() {
        if (!this.config || !this.modal) return;
        
        console.log('[ExtensionOptionsUI] loadFormValues called');
        
        // 直接查询所有 checkbox 并设置值
        const allCheckboxes = this.modal.querySelectorAll('input[type="checkbox"][data-config]');
        allCheckboxes.forEach(checkbox => {
            const configKey = checkbox.dataset.config;
            const value = this.config.get(configKey);
            console.log('[ExtensionOptionsUI] Loading value for', configKey, ':', value);
            
            const isChecked = value !== undefined && value !== null ? Boolean(value) : false;
            checkbox.checked = isChecked;
            
            // 更新开关的视觉状态
            const toggleSwitch = checkbox.closest('.toggle-switch');
            if (toggleSwitch) {
                if (isChecked) {
                    toggleSwitch.classList.add('active');
                } else {
                    toggleSwitch.classList.remove('active');
                }
            }

            // 特定联系人通知：如果已启用，显示联系人选择器
            if (configKey === 'notifications.specificContactNotify' && isChecked) {
                const contactSelector = this.modal.querySelector('#specific-contact-selector');
                if (contactSelector) {
                    contactSelector.style.display = 'block';
                    this.loadContactsForSelector();
                }
            }
            
            // 消息名字功能：控制输入框显示状态并加载自定义名字
            if (configKey === 'nameInMessages.addNameAtBeginning') {
                const customNameContainer = this.modal.querySelector('#custom-name-input-container');
                if (customNameContainer) {
                    if (isChecked) {
                        customNameContainer.style.display = 'block';
                        // 加载保存的自定义名字
                        const customNameInput = customNameContainer.querySelector('#custom-name-input');
                        if (customNameInput) {
                            const savedCustomName = localStorage.getItem('showNameInMessage_customName') || '';
                            customNameInput.value = savedCustomName;
                            console.log('[ExtensionOptionsUI] Loaded custom name:', savedCustomName);
                        }
                    } else {
                        customNameContainer.style.display = 'none';
                    }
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
            console.log('[ExtensionOptionsUI] saveConfig called');
            
            // 直接从 DOM 收集所有 checkbox 的值
            const allCheckboxes = this.modal.querySelectorAll('input[type="checkbox"][data-config]');
            allCheckboxes.forEach(checkbox => {
                const configKey = checkbox.dataset.config;
                console.log('[ExtensionOptionsUI] Saving:', configKey, '=', checkbox.checked);
                this.config.set(configKey, checkbox.checked);
            });

            // 保存自定义名字输入框的值
            const customNameInput = this.modal.querySelector('#custom-name-input');
            if (customNameInput) {
                const customName = customNameInput.value.trim();
                console.log('[ExtensionOptionsUI] Saving custom name:', customName);
                // 保存到localStorage，与injected-features.js中的逻辑保持一致
                if (customName) {
                    localStorage.setItem('showNameInMessage_customName', customName);
                } else {
                    localStorage.removeItem('showNameInMessage_customName');
                }
            }

            await this.config.save();
            console.log('[ExtensionOptionsUI] Config saved successfully');
            
            // 应用设置到页面
            await this.applySettingsToPage();
            
            this.showToast(this.locale.getText('configSaved'), 'success');
            
            // 延迟关闭弹窗
            setTimeout(() => {
                this.hideModal();
            }, 1000);
        } catch (error) {
            console.error('Failed to save config:', error);
            this.showToast(this.locale.getText('configSaveFailed'), 'error');
        }
    }
    
    /**
     * 应用设置到页面
     */
    async applySettingsToPage() {
        console.log('[ExtensionOptionsUI] Applying settings to page...');
        
        // 方法1: 通过主模块实例应用设置
        if (this.extensionOptions && typeof this.extensionOptions.applyCurrentSettings === 'function') {
            await this.extensionOptions.applyCurrentSettings();
            console.log('[ExtensionOptionsUI] Settings applied via extensionOptions');
            return;
        }
        
        // 方法2: 通过全局实例应用设置
        if (window.whatsUpExtension && typeof window.whatsUpExtension.applyCurrentSettings === 'function') {
            await window.whatsUpExtension.applyCurrentSettings();
            console.log('[ExtensionOptionsUI] Settings applied via window.whatsUpExtension');
            return;
        }
        
        // 方法3: 直接发送事件到页面上下文
        console.log('[ExtensionOptionsUI] Applying settings via events...');
        this.dispatchSettingsEvents();
    }
    
    /**
     * 发送设置变更事件到页面上下文
     */
    dispatchSettingsEvents() {
        const settingsMap = {
            'display.fullScreenMode': 'fullScreenMode',
            'messages.restoreDeletedMessages': 'restoreDeletedMessages',
            'conversations.keepUnreadOnTop': 'keepUnreadOnTop',
            'status.downloadByClick': 'statusDownload',
            'deleteMessages.unlimitedDelete': 'unlimitedDelete',
            'nameInMessages.addNameAtBeginning': 'showNameInMessage',
            'calls.autoRejectCalls': 'autoRejectCalls',
            'pinnedConversations.unlimitedPins': 'pinUnlimitedConversations',
            'fileSize.increaseVideoLimit': 'increaseFileLimit',
            'messageSharing.increaseSharingLimit': 'increaseSharingLimit',
            'chats.disableChatFilters': 'disableChatFilters',
            'linkPreview.enableLargePreview': 'enableLargePreview',
            'quickMessages.keepAlwaysOpen': 'keepQuickMessagesOpen',
            'shippingNotifications.disableAutoPush': 'disableAutoPush',
            'notifications.contactOnlineOffline': 'contactOnlineNotify'
        };
        
        Object.entries(settingsMap).forEach(([configKey, eventKey]) => {
            const value = this.config.get(configKey);
            if (value !== undefined && value !== null) {
                // 同时设置 localStorage 以便页面上下文读取
                if (value) {
                    localStorage.setItem(eventKey, 'true');
                } else {
                    localStorage.removeItem(eventKey);
                }
                
                // 发送事件
                window.dispatchEvent(new CustomEvent('WUPE_SETTING_CHANGE', {
                    detail: { key: eventKey, value: value }
                }));
                console.log(`[ExtensionOptionsUI] Dispatched: ${eventKey} = ${value}`);
            }
        });
    }

    /**
     * 加载联系人列表到选择器（使用 Selectize，参考消息群发）
     */
    async loadContactsForSelector() {
        // 检查 jQuery 和 Selectize 是否可用
        if (typeof jQuery === 'undefined' || !jQuery.fn.selectize) {
            console.warn('[ExtensionOptionsUI] Selectize 不可用');
            return;
        }

        const $select = jQuery('#specific-contacts-select');
        if ($select.length === 0) {
            console.warn('[ExtensionOptionsUI] 找不到联系人选择器');
            return;
        }

        try {
            console.log('[ExtensionOptionsUI] 🚀 开始加载联系人列表...');
            
            let contacts = [];
            
            // 方法1: 使用 ContactExportFix（最安全）
            if (window.ContactExportFix && typeof window.ContactExportFix.safeGetAllContacts === 'function') {
                console.log('[ExtensionOptionsUI] 📋 使用 ContactExportFix 获取联系人');
                contacts = await window.ContactExportFix.safeGetAllContacts();
            }
            // 方法2: 使用 WPPBridgeClient
            else if (window.WPPBridgeClient && typeof window.WPPBridgeClient.getAllContacts === 'function') {
                console.log('[ExtensionOptionsUI] 📋 使用 WPPBridgeClient 获取联系人');
                
                // 等待桥接就绪
                if (!window.WPPBridgeClient.isReady) {
                    console.log('[ExtensionOptionsUI] ⏳ 等待桥接客户端就绪...');
                    const maxWaitTime = 3000;
                    const startTime = Date.now();
                    while (!window.WPPBridgeClient.isReady && (Date.now() - startTime < maxWaitTime)) {
                        await new Promise(resolve => setTimeout(resolve, 100));
                    }
                }
                
                contacts = await window.WPPBridgeClient.getAllContacts();
            }
            // 方法3: 使用 Store.Contact
            else if (window.Store && window.Store.Contact) {
                console.log('[ExtensionOptionsUI] 📋 使用 Store.Contact 获取联系人');
                const contactModels = window.Store.Contact.getModelsArray ? 
                    window.Store.Contact.getModelsArray() : 
                    (window.Store.Contact.models || []);
                
                contacts = contactModels
                    .filter(c => c.isUser && !c.isMe && c.id)
                    .map(c => ({
                        id: c.id._serialized || c.id,
                        name: c.name || c.pushname || c.verifiedName || c.id.user
                    }));
            }

            if (!contacts || contacts.length === 0) {
                console.warn('[ExtensionOptionsUI] 未找到联系人');
                contacts = [{
                    id: '',
                    name: '没有找到联系人，请刷新页面重试'
                }];
            }

            // 格式化联系人数据
            const formattedContacts = contacts.map(c => ({
                value: c.id || c.value || '',
                text: c.name || c.text || c.id || 'Unknown'
            }));

            // 排序联系人
            formattedContacts.sort((a, b) => a.text.localeCompare(b.text));

            // 加载已保存的选择
            const savedContacts = this.loadSpecificContacts();

            // 销毁旧的 Selectize 实例
            if ($select[0].selectize) {
                $select[0].selectize.destroy();
            }

            // 初始化 Selectize
            $select.selectize({
                plugins: ['remove_button'],
                delimiter: ',',
                persist: false,
                options: formattedContacts,
                items: savedContacts, // 预选已保存的联系人
                labelField: 'text',
                valueField: 'value',
                searchField: 'text',
                maxItems: null,
                placeholder: '搜索联系人... (共 ' + formattedContacts.length + ' 个)',
                render: {
                    option: function(item, escape) {
                        return '<div class="option-item">' +
                               '<i class="mdi mdi-account" style="color:#3051d3;margin-right:8px;"></i> ' +
                               '<span class="option-text">' + escape(item.text) + '</span>' +
                               '</div>';
                    },
                    item: function(item, escape) {
                        return '<div class="item">' +
                               '<i class="mdi mdi-account" style="margin-right:4px;"></i>' +
                               escape(item.text) +
                               '</div>';
                    }
                },
                onFocus: function() {
                    this.open();
                },
                onChange: (values) => {
                    // 自动保存选择
                    this.saveSpecificContactsFromSelectize(values);
                },
                openOnFocus: true,
                hideSelected: false,
                duplicates: false
            });

            console.log(`[ExtensionOptionsUI] ✅ 成功加载 ${formattedContacts.length} 个联系人`);
        } catch (error) {
            console.error('[ExtensionOptionsUI] 加载联系人失败:', error);
        }
    }

    /**
     * 保存选中的特定联系人（从 Selectize）
     */
    saveSpecificContactsFromSelectize(values) {
        const selectedContacts = values || [];
        
        // 保存到 localStorage
        localStorage.setItem('specificContactsForNotify', JSON.stringify(selectedContacts));
        
        // 保存到配置
        if (this.config) {
            this.config.set('notifications.specificContactsList', selectedContacts);
        }

        console.log('[ExtensionOptionsUI] 已保存特定联系人:', selectedContacts);
    }

    /**
     * 保存选中的特定联系人（兼容旧方法）
     */
    saveSpecificContacts() {
        const $select = jQuery('#specific-contacts-select');
        if ($select.length > 0 && $select[0].selectize) {
            const values = $select[0].selectize.getValue();
            this.saveSpecificContactsFromSelectize(Array.isArray(values) ? values : [values]);
        }
    }

    /**
     * 加载已保存的特定联系人
     */
    loadSpecificContacts() {
        try {
            const saved = localStorage.getItem('specificContactsForNotify');
            if (saved) {
                return JSON.parse(saved);
            }
        } catch (error) {
            console.error('[ExtensionOptionsUI] 加载特定联系人失败:', error);
        }
        return [];
    }

    /**
     * 显示模态框
     */
    showModal() {
        console.log('[ExtensionOptionsUI] showModal called, modal:', this.modal);
        
        if (!this.modal) {
            console.error('[ExtensionOptionsUI] Modal element not found, creating...');
            this.createModal();
            this.bindEvents();
        }
        
        if (!this.modal) {
            console.error('[ExtensionOptionsUI] Failed to create modal');
            return;
        }
        
        console.log('[ExtensionOptionsUI] Adding show class to modal');
        this.modal.classList.add('show');
        document.body.style.overflow = 'hidden';
        this.isVisible = true;
        this.loadFormValues();
        console.log('[ExtensionOptionsUI] Modal should be visible now');
    }

    /**
     * 隐藏模态框
     */
    hideModal() {
        if (!this.modal) return;
        
        this.modal.classList.remove('show');
        document.body.style.overflow = '';
        this.isVisible = false;
    }

    /**
     * 显示提示消息
     * @param {string} message - 消息内容
     * @param {string} type - 消息类型 (success/error)
     */
    showToast(message, type = 'info') {
        // 移除已存在的 toast
        const existingToast = document.querySelector('.whatsup-toast');
        if (existingToast) {
            existingToast.remove();
        }

        const toast = document.createElement('div');
        toast.className = `whatsup-toast ${type}`;
        toast.textContent = message;
        document.body.appendChild(toast);

        // 3秒后自动移除
        setTimeout(() => {
            toast.remove();
        }, 3000);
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
