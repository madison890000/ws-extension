/**
 * 01-message-broadcast - 消息群发模块
 * 用户界面
 */

(function(window) {
    'use strict';

    window.MessageBroadcastUI = {
        // UI状态
        dialog: null,
        dropzone: null,
        selectedContacts: [],
        selectedFile: null,
        isInitialized: false,  // 防止重复初始化
        contactsCache: null,   // 缓存联系人数据
        groupsCache: null,     // 缓存群组数据

        /**
         * 初始化UI
         */
        init: function() {
            this.bindEvents();
        },

        /**
         * 绑定事件
         */
        bindEvents: function() {
            // 监听核心模块事件
            window.addEventListener('messageBroadcast:sendingStarted', (e) => this.onSendingStarted(e.detail));
            window.addEventListener('messageBroadcast:progressUpdated', (e) => this.onProgressUpdated(e.detail));
            window.addEventListener('messageBroadcast:sendingCompleted', (e) => this.onSendingCompleted(e.detail));
            window.addEventListener('messageBroadcast:sendingPaused', () => this.onSendingPaused());
            window.addEventListener('messageBroadcast:sendingResumed', () => this.onSendingResumed());
            window.addEventListener('messageBroadcast:sendingStopped', () => this.onSendingStopped());
            window.addEventListener('messageBroadcast:messageSending', (e) => this.onMessageSending(e.detail));
        },

        /**
         * 🎨 应用当前主题样式
         * 检测当前是深色还是浅色主题，并应用相应的样式
         */
        applyThemeStyles: function() {
            const modalOverlay = document.getElementById('msgBroadcastModalOverlay');
            if (!modalOverlay) return;

            // 检测是否为深色主题
            // WhatsApp Web 使用 body.dark 类来标识深色主题
            const isDarkTheme = document.body.classList.contains('dark');

            console.log('[MessageBroadcast] 🎨 当前主题:', isDarkTheme ? '深色' : '浅色');

            // 获取 footer 和 header 元素
            const footer = modalOverlay.querySelector('.msg-broadcast-modal-footer');
            const header = modalOverlay.querySelector('.msg-broadcast-modal-header');
            const modal = modalOverlay.querySelector('.msg-broadcast-modal');

            if (isDarkTheme) {
                // 深色主题 - 添加 dark 类和内联样式
                modalOverlay.classList.add('dark');
                
                // 直接设置内联样式确保生效
                if (footer) {
                    footer.style.background = '#2a2f39';
                    footer.style.borderTopColor = '#3d4450';
                }
                if (header) {
                    header.style.background = '#2a2f39';
                    header.style.borderBottomColor = '#3d4450';
                }
                if (modal) {
                    modal.style.background = '#1e2329';
                }
            } else {
                // 浅色主题 - 移除 dark 类和内联样式
                modalOverlay.classList.remove('dark');
                
                // 移除内联样式，恢复默认
                if (footer) {
                    footer.style.background = '';
                    footer.style.borderTopColor = '';
                }
                if (header) {
                    header.style.background = '';
                    header.style.borderBottomColor = '';
                }
                if (modal) {
                    modal.style.background = '';
                }
            }
        },

        /**
         * 🎨 开始监听主题变化
         * 使用 MutationObserver 监听 body 的 class 变化
         */
        startThemeObserver: function() {
            // 如果已经有观察器，先停止
            this.stopThemeObserver();

            // 创建 MutationObserver 监听 body 的 class 变化
            this.themeObserver = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                        console.log('[MessageBroadcast] 🎨 检测到主题变化');
                        this.applyThemeStyles();
                    }
                });
            });

            // 开始观察 body 的 class 属性变化
            this.themeObserver.observe(document.body, {
                attributes: true,
                attributeFilter: ['class']
            });

            console.log('[MessageBroadcast] 🎨 主题监听器已启动');
        },

        /**
         * 🎨 停止监听主题变化
         */
        stopThemeObserver: function() {
            if (this.themeObserver) {
                this.themeObserver.disconnect();
                this.themeObserver = null;
                console.log('[MessageBroadcast] 🎨 主题监听器已停止');
            }
        },

        /**
         * 显示发送对话框 - 使用自定义模态框
         */
        show: function() {
            // 🔧 检查是否有正在进行的发送任务
            if (MessageBroadcastCore && MessageBroadcastCore.isSending) {
                console.log('[MessageBroadcast] 🔄 检测到正在进行的发送任务，恢复进度显示');
                this.showSendingProgressOnly();
                return;
            }

            // 🔧 先清理之前的状态，确保每次打开都是干净的
            this.cleanup();

            const html = this.buildDialogHTML();

            // 创建自定义模态框
            const modalOverlay = document.createElement('div');
            modalOverlay.id = 'msgBroadcastModalOverlay';
            modalOverlay.className = 'msg-broadcast-modal-overlay';
            modalOverlay.innerHTML = html;

            // 添加到页面
            document.body.appendChild(modalOverlay);

            // 保存引用
            this.dialog = modalOverlay;

            // 🎨 应用当前主题样式并启动主题监听
            this.applyThemeStyles();
            this.startThemeObserver();

            // 等待DOM渲染后初始化
            setTimeout(async () => {
                console.log('[MessageBroadcast] ========================================');
                console.log('[MessageBroadcast] 🔧 对话框DOM初始化开始');
                console.log('[MessageBroadcast] ========================================');

                // 🔧 先绑定事件（确保按钮可点击）
                this.bindUIEvents();

                // 绑定模态框事件
                this.bindModalEvents();

                // 然后初始化组件（异步操作，失败不影响按钮）
                await this.initializeComponents();

                // 🔧 注意：这里不需要调用resetFormData()，因为每次打开都是重新创建HTML，表单本身就是空的
                // resetFormData() 只在 hideSendingProgress() 中调用，用于从进度页面返回编辑界面时清空表单

                // 延迟诊断按钮状态（等待所有初始化完成）
                setTimeout(() => {
                    this.diagnoseButtonStatus();
                }, 500);
            }, 100);
        },

        /**
         * 绑定模态框事件
         */
        bindModalEvents: function() {
            console.log('[MessageBroadcast] 🔗 开始绑定模态框事件...');
            
            // 关闭按钮 - 只关闭弹窗，任务继续在后台发送
            const closeBtn = document.getElementById('msgBroadcastCloseBtn');
            if (closeBtn) {
                closeBtn.addEventListener('click', () => {
                    // 检查是否正在发送
                    if (MessageBroadcastCore && MessageBroadcastCore.isSending) {
                        // 正在发送，直接关闭弹窗，任务继续后台执行
                        this.closeDialogOnly();
                    } else {
                        // 未在发送，直接关闭
                        this.cleanup();
                    }
                });
                console.log('[MessageBroadcast]   ✅ 关闭按钮事件已绑定');
            }

            // 取消按钮
            const cancelBtn = document.getElementById('msgBroadcastCancelBtn');
            if (cancelBtn) {
                cancelBtn.addEventListener('click', () => {
                    this.cleanup();
                });
                console.log('[MessageBroadcast]   ✅ 取消按钮事件已绑定');
            }

            // 发送按钮
            const sendBtn = document.getElementById('msgBroadcastSendBtn');
            if (sendBtn) {
                sendBtn.addEventListener('click', async () => {
                    await this.handleSend();
                });
                console.log('[MessageBroadcast]   ✅ 发送按钮事件已绑定');
            }

            // 查看上次发送记录按钮
            const viewResultsBtn = document.getElementById('msgBroadcastViewLastResults');
            if (viewResultsBtn) {
                viewResultsBtn.addEventListener('click', () => {
                    this.showLastSendResults();
                });
                console.log('[MessageBroadcast]   ✅ 查看记录按钮事件已绑定');
            }
            
            console.log('[MessageBroadcast] 🔗 模态框事件绑定完成');
        },
        
        /**
         * 重置表单数据
         */
        resetFormData: function() {
            console.log('[MessageBroadcast] 🔄 重置表单数据...');
            
            // 重置消息文本
            const messageTextarea = document.getElementById('msgBroadcastText');
            if (messageTextarea) messageTextarea.value = '';
            
            // 重置模板选择器 - 使用jQuery方式访问selectize
            try {
                const $templateSelect = $('#msgBroadcastTemplateSelect');
                if ($templateSelect.length > 0 && $templateSelect[0].selectize) {
                    $templateSelect[0].selectize.clear();
                }
            } catch (e) {
                console.warn('[MessageBroadcast] 重置模板选择器失败:', e);
            }
            
            // 重置模板名称
            const templateNameInput = document.getElementById('msgBroadcastTemplateName');
            if (templateNameInput) templateNameInput.value = '';
            
            // 重置联系人群组选择器 - 使用jQuery方式访问selectize
            try {
                const $contactGroupSelect = $('#msgBroadcastContactGroupSelect');
                if ($contactGroupSelect.length > 0 && $contactGroupSelect[0].selectize) {
                    $contactGroupSelect[0].selectize.clear();
                }
            } catch (e) {
                console.warn('[MessageBroadcast] 重置联系人群组选择器失败:', e);
            }
            
            // 重置群组名称
            const groupNameInput = document.getElementById('msgBroadcastContactGroupName');
            if (groupNameInput) groupNameInput.value = '';
            
            // 重置联系人选择器 - 使用jQuery方式访问selectize
            try {
                const $contactsSelect = $('#msgBroadcastContacts');
                if ($contactsSelect.length > 0 && $contactsSelect[0].selectize) {
                    $contactsSelect[0].selectize.clear();
                }
            } catch (e) {
                console.warn('[MessageBroadcast] 重置联系人选择器失败:', e);
            }
            
            // 重置群组选择器 - 使用jQuery方式访问selectize
            try {
                const $groupsSelect = $('#msgBroadcastGroups');
                if ($groupsSelect.length > 0 && $groupsSelect[0].selectize) {
                    $groupsSelect[0].selectize.clear();
                }
            } catch (e) {
                console.warn('[MessageBroadcast] 重置群组选择器失败:', e);
            }
            
            // 重置定时发送
            const scheduleCheckbox = document.getElementById('msgBroadcastScheduleEnabled');
            if (scheduleCheckbox) scheduleCheckbox.checked = false;
            
            const scheduleDatetimeInput = document.getElementById('msgBroadcastScheduleDatetime');
            if (scheduleDatetimeInput) scheduleDatetimeInput.value = '';
            
            // 隐藏时间输入框
            const scheduleInputsRow = document.getElementById('msgBroadcastScheduleInputs');
            if (scheduleInputsRow) scheduleInputsRow.classList.remove('show');
            
            // 重置收件人类型到联系人
            const contactsRadio = document.querySelector('input[name="recipientType"][value="contacts"]');
            if (contactsRadio) {
                contactsRadio.checked = true;
                // 🔧 不触发change事件，避免触发reloadContactsSelector导致错误
                // 直接手动更新UI显示
                $('#recipientSelectContacts').show();
                $('#recipientSelectGroups').hide();
                $('#recipientSelectExcel').hide();
                $('#recipientSelectPaste').hide();
                $('#recipientSelectGroupMembers').hide();
            }
            
            // 重置粘贴电话号码
            const pasteNumbersTextarea = document.getElementById('msgBroadcastPasteNumbers');
            if (pasteNumbersTextarea) pasteNumbersTextarea.value = '';
            const pasteCountSpan = document.getElementById('msgBroadcastPasteCount');
            if (pasteCountSpan) pasteCountSpan.textContent = '0';
            // 重置自动添加国家代码复选框
            const autoCountryCodeCheckbox = document.getElementById('msgBroadcastAutoCountryCode');
            if (autoCountryCodeCheckbox) autoCountryCodeCheckbox.checked = false;
            
            // 清空Dropzone文件
            if (this.dropzone) {
                try {
                    this.dropzone.removeAllFiles(true);
                } catch (e) {
                    console.warn('[MessageBroadcast] 清空Dropzone失败:', e);
                }
            }
            
            // 清空内部状态
            this.selectedContacts = [];
            this.selectedFile = null;
            this.excelData = null;
            
            console.log('[MessageBroadcast] ✅ 表单数据已重置');
        },

        /**
         * 构建对话框HTML - 使用新的 WA Sender 风格模板
         */
        buildDialogHTML: function() {
            console.log('[MessageBroadcast] ========================================');
            console.log('[MessageBroadcast] 🔧 buildDialogHTML 被调用 - 使用 WA Sender 风格 UI');
            console.log('[MessageBroadcast] ========================================');
            
            const getText = getMessageBroadcastText;
            
            // 使用新的模板生成器
            if (typeof window.buildMessageBroadcastTemplate === 'function') {
                console.log('[MessageBroadcast] ✅ 使用 buildMessageBroadcastTemplate 生成 UI');
                return window.buildMessageBroadcastTemplate(getText);
            }
            
            // 如果新模板不可用，使用备用模板
            console.warn('[MessageBroadcast] ⚠️ buildMessageBroadcastTemplate 不可用，使用备用模板');

            return `
<style>
/* 🎨 自定义模态框样式 - 完全独立，不依赖任何第三方库 */
.msg-broadcast-modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 999999;
    padding: 20px;
    animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
}

.msg-broadcast-modal {
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
    width: 100%;
    max-width: 900px;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    animation: slideUp 0.3s ease;
}

@keyframes slideUp {
    from {
        opacity: 0;
        transform: translateY(30px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.msg-broadcast-modal-header {
    padding: 20px 24px;
    border-bottom: 1px solid #e9ecef;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
}

.msg-broadcast-modal-title {
    font-size: 18px;
    font-weight: 600;
    color: #2c3e50;
    display: flex;
    align-items: center;
    gap: 10px;
}

.msg-broadcast-modal-title i {
    color: #007bff;
    font-size: 24px;
}

.msg-broadcast-modal-title .btn-view-results {
    font-size: 11px;
    padding: 5px 12px;
    border-radius: 16px;
    border: 1.5px solid #6c757d;
    background: transparent;
    color: #6c757d;
    cursor: pointer;
    transition: all 0.2s ease;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-left: 10px;
}

.msg-broadcast-modal-title .btn-view-results:hover {
    background: #6c757d;
    color: #fff;
    transform: translateY(-1px);
    box-shadow: 0 2px 6px rgba(108, 117, 125, 0.3);
}

.msg-broadcast-modal-title .btn-view-results i {
    font-size: 14px;
    color: inherit;
}

.msg-broadcast-modal-close {
    background: none;
    border: none;
    font-size: 24px;
    color: #6c757d;
    cursor: pointer;
    padding: 0;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px;
    transition: all 0.2s ease;
}

.msg-broadcast-modal-close:hover {
    background: #f8f9fa;
    color: #dc3545;
}

.msg-broadcast-modal-body {
    padding: 24px;
    overflow-y: auto;
    flex: 1;
}

.msg-broadcast-modal-footer {
    padding: 16px 24px;
    border-top: 1px solid #e9ecef;
    display: flex;
    gap: 12px;
    justify-content: flex-end;
    flex-shrink: 0;
}

/* 🎨 内容区域样式 */
.msg-broadcast-modern-ui {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
    font-size: 14px;
    line-height: 1.6;
    color: #2c3e50;
}

.msg-broadcast-modern-ui * {
    box-sizing: border-box;
}

/* 🎯 表单字段容器 - 垂直布局 */
.msg-broadcast-modern-ui .field-container {
    margin-bottom: 20px;
}

.msg-broadcast-modern-ui .field-label {
    font-weight: 600;
    color: #495057;
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
    font-size: 13px;
}

.msg-broadcast-modern-ui .field-label i {
    font-size: 16px;
    color: #007bff;
}

/* 输入框容器 */
.msg-broadcast-modern-ui .field-input {
    width: 100%;
}

/* 多输入框横向排列 */
.msg-broadcast-modern-ui .field-input-group {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
}

.msg-broadcast-modern-ui .field-input-group > * {
    flex: 1;
    min-width: 150px;
}

/* 卡片容器 */
.msg-broadcast-modern-ui .card {
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
    border: 1px solid #e9ecef;
    margin-bottom: 16px;
    transition: all 0.3s ease;
}

.msg-broadcast-modern-ui .card:hover {
    box-shadow: 0 4px 12px rgba(0,0,0,0.12);
}

.msg-broadcast-modern-ui .card-body {
    padding: 20px;
}

/* 分组卡片 */
.msg-broadcast-modern-ui .section-card {
    background: linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%);
    border-radius: 8px;
    padding: 12px 14px;
    margin-bottom: 12px;
    border: 1px solid #e9ecef;
}

.msg-broadcast-modern-ui .section-title {
    font-size: 13px;
    font-weight: 600;
    color: #495057;
    margin-bottom: 8px;
    display: flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    overflow: visible;
    line-height: 1.4;
}

.msg-broadcast-modern-ui .section-title i {
    color: #007bff;
    font-size: 18px;
}

/* 表单控件 */
.msg-broadcast-modern-ui .form-control,
.msg-broadcast-modern-ui .selectize-input {
    padding: 8px 12px;
    border: 1px solid #ced4da;
    border-radius: 6px;
    font-size: 14px;
    transition: all 0.2s ease;
    background: #fff;
    line-height: 1.5;
}

/* select下拉框专用样式 - 确保文字完整显示 */
.msg-broadcast-modern-ui select.form-control {
    padding: 8px 12px;
    height: 38px;
    line-height: 1.2;
    appearance: auto;
    -webkit-appearance: auto;
    text-overflow: ellipsis;
    overflow: hidden;
}

/* template-row内的select样式 */
.msg-broadcast-modern-ui .template-row select.form-control {
    flex: 1;
    min-width: 180px;
    max-width: 250px;
}

.msg-broadcast-modern-ui .form-control:focus,
.msg-broadcast-modern-ui .selectize-input.focus {
    border-color: #007bff;
    box-shadow: 0 0 0 2px rgba(0, 123, 255, 0.1);
    outline: none;
}

.msg-broadcast-modern-ui textarea.form-control {
    resize: vertical;
    min-height: 100px;
}

/* 按钮样式 */
.msg-broadcast-modern-ui .btn,
.msg-broadcast-modal-footer .btn {
    padding: 10px 20px;
    font-size: 13px;
    font-weight: 500;
    border-radius: 8px;
    border: none;
    cursor: pointer;
    transition: all 0.2s ease;
    display: inline-flex;
    align-items: center;
    gap: 6px;
}

.msg-broadcast-modern-ui .btn:hover,
.msg-broadcast-modal-footer .btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.msg-broadcast-modern-ui .btn-primary,
.msg-broadcast-modal-footer .btn-primary {
    background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
    color: white;
}

.msg-broadcast-modern-ui .btn-secondary,
.msg-broadcast-modal-footer .btn-secondary {
    background: linear-gradient(135deg, #6c757d 0%, #545b62 100%);
    color: white;
}

.msg-broadcast-modern-ui .btn-success {
    background: linear-gradient(135deg, #28a745 0%, #1e7e34 100%);
    color: white;
}

.msg-broadcast-modern-ui .btn-danger {
    background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);
    color: white;
}

.msg-broadcast-modern-ui .btn-warning {
    background: linear-gradient(135deg, #ffc107 0%, #e0a800 100%);
    color: #212529;
}

.msg-broadcast-modern-ui .btn-sm {
    padding: 6px 14px;
    font-size: 12px;
}

/* 标签样式 */
.msg-broadcast-modern-ui .badge {
    padding: 6px 12px;
    cursor: pointer;
    border-radius: 20px;
    margin: 3px;
    font-size: 12px;
    font-weight: 500;
    transition: all 0.2s ease;
    display: inline-flex;
    align-items: center;
    gap: 4px;
}

.msg-broadcast-modern-ui .badge:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(0,0,0,0.2);
}

.msg-broadcast-modern-ui .badge-info {
    background: linear-gradient(135deg, #17a2b8 0%, #117a8b 100%);
    color: white;
}

/* Dropzone样式 */
.msg-broadcast-modern-ui .dropzone {
    border: 3px dashed #007bff;
    border-radius: 12px;
    padding: 40px 20px;
    text-align: center;
    background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
    cursor: pointer;
    transition: all 0.3s ease;
    min-height: 140px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
}

.msg-broadcast-modern-ui .dropzone:hover {
    border-color: #0056b3;
    background: linear-gradient(135deg, #e9ecef 0%, #dee2e6 100%);
    transform: translateY(-4px);
    box-shadow: 0 8px 16px rgba(0,123,255,0.2);
}

.msg-broadcast-modern-ui .dropzone .dz-message {
    margin: 0;
}

.msg-broadcast-modern-ui .dropzone .mdi {
    font-size: 48px;
    color: #007bff;
    margin-bottom: 12px;
}

/* 复选框和单选框 */
.msg-broadcast-modern-ui .custom-control-label {
    font-weight: 500;
    color: #495057;
    cursor: pointer;
    user-select: none;
}

.msg-broadcast-modern-ui .custom-control-input:checked ~ .custom-control-label::before {
    background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
    border-color: #007bff;
}

/* 进度条 */
.msg-broadcast-modern-ui .progress {
    height: 28px;
    border-radius: 14px;
    background: #e9ecef;
    overflow: hidden;
    box-shadow: inset 0 2px 4px rgba(0,0,0,0.1);
}

.msg-broadcast-modern-ui .progress-bar {
    background: linear-gradient(90deg, #007bff 0%, #0056b3 100%);
    font-weight: 600;
    font-size: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: width 0.4s ease;
}

/* 分隔线 */
.msg-broadcast-modern-ui hr {
    border: none;
    height: 2px;
    background: linear-gradient(90deg, transparent 0%, #e9ecef 50%, transparent 100%);
    margin: 24px 0;
}

/* Selectize 优化 */
.msg-broadcast-modern-ui .selectize-control {
    position: relative;
}

/* Selectize 输入框样式 */
.msg-broadcast-modern-ui .selectize-input {
    min-height: 45px;
    padding: 8px 12px !important;
    border: 2px solid #e9ecef !important;
    border-radius: 8px !important;
    background: #fff !important;
    box-shadow: none !important;
    overflow-y: auto;
    max-height: 200px;
}

.msg-broadcast-modern-ui .selectize-input.focus {
    border-color: #007bff !important;
    box-shadow: 0 0 0 4px rgba(0, 123, 255, 0.1) !important;
}

.msg-broadcast-modern-ui .selectize-input.dropdown-active {
    border-radius: 8px 8px 0 0 !important;
}

/* Selectize 下拉菜单样式 */
.msg-broadcast-modern-ui .selectize-dropdown {
    border: 2px solid #007bff !important;
    border-top: none !important;
    border-radius: 0 0 8px 8px !important;
    box-shadow: 0 8px 16px rgba(0,0,0,0.15) !important;
    max-height: 300px;
    margin-top: -2px;
    background: #fff;
}

.msg-broadcast-modern-ui .selectize-dropdown .option {
    padding: 10px 14px;
    transition: all 0.2s ease;
    cursor: pointer;
}

.msg-broadcast-modern-ui .selectize-dropdown .option:hover,
.msg-broadcast-modern-ui .selectize-dropdown .option.active {
    background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
    color: white;
}

.msg-broadcast-modern-ui .selectize-dropdown .option .option-item {
    display: flex;
    align-items: center;
    gap: 8px;
}

.msg-broadcast-modern-ui .selectize-dropdown .option .option-item i {
    font-size: 18px;
}

/* Selectize 已选项标签样式 */
.msg-broadcast-modern-ui .selectize-input .item {
    background: linear-gradient(135deg, #007bff 0%, #0056b3 100%) !important;
    color: white !important;
    border: none !important;
    border-radius: 6px;
    padding: 5px 10px;
    margin: 3px 3px 3px 0;
    font-size: 13px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
}

.msg-broadcast-modern-ui .selectize-input .item .remove {
    color: white;
    border-left: 1px solid rgba(255,255,255,0.3);
    padding-left: 6px;
    margin-left: 4px;
    text-decoration: none;
    font-size: 16px;
    font-weight: bold;
}

.msg-broadcast-modern-ui .selectize-input .item .remove:hover {
    color: #ffcccc;
}

/* Selectize 占位符样式 */
.msg-broadcast-modern-ui .selectize-input.has-items .selectize-input::placeholder,
.msg-broadcast-modern-ui .selectize-input input::placeholder {
    color: #6c757d;
    opacity: 0.7;
}

/* 容器样式 */
.msg-broadcast-modern-ui .recipient-select-panel {
    margin-bottom: 12px;
}

/* Excel导入头部样式 */
.msg-broadcast-modern-ui .excel-import-header {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    padding: 10px 12px;
    background: linear-gradient(135deg, #f0fff4 0%, #ffffff 100%);
    border: 1px dashed #28a745;
    border-radius: 8px;
}

.msg-broadcast-modern-ui .excel-import-header .btn-outline-success {
    border-width: 2px;
    font-weight: 500;
}

.msg-broadcast-modern-ui .excel-import-header .btn-outline-success:hover {
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(40, 167, 69, 0.3);
}

/* 定时发送容器样式 - 参考设计图 */
.msg-broadcast-modern-ui .schedule-container {
    margin-bottom: 16px;
}

/* 定时发送头部行 - 复选框和文字 */
.msg-broadcast-modern-ui .schedule-header-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 0;
    line-height: 1.2;
}

.msg-broadcast-modern-ui .schedule-header-row .custom-control {
    margin-bottom: 0;
    padding-left: 0;
}

.msg-broadcast-modern-ui .schedule-header-row .custom-control-label {
    font-size: 13px;
    font-weight: 500;
    color: #333;
    line-height: 1.2;
    padding-left: 24px;
}

.msg-broadcast-modern-ui .schedule-header-row .custom-control-label::before,
.msg-broadcast-modern-ui .schedule-header-row .custom-control-label::after {
    top: 0;
    left: 0;
}

/* 日期时间输入行 - 默认隐藏 */
.msg-broadcast-modern-ui .schedule-inputs-row {
    display: none;
    gap: 10px;
    padding: 8px 0;
    align-items: center;
}

.msg-broadcast-modern-ui .schedule-inputs-row.show {
    display: flex;
}

.msg-broadcast-modern-ui .schedule-inputs-row .form-control {
    flex: 1;
    padding: 8px 12px;
    font-size: 13px;
    line-height: 1.2;
    border: 1px solid #ddd;
    border-radius: 4px;
}

.msg-broadcast-modern-ui .schedule-inputs-row .form-control:focus {
    border-color: #2196F3;
    box-shadow: 0 0 0 2px rgba(33, 150, 243, 0.1);
}

/* 旧的schedule-row样式保留兼容 */
.msg-broadcast-modern-ui .schedule-row {
    display: flex;
    align-items: center;
    gap: 20px;
    padding: 16px;
    background: linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%);
    border-radius: 10px;
    border: 1px solid #e9ecef;
}

.msg-broadcast-modern-ui .schedule-row .custom-control {
    flex-shrink: 0;
    margin-bottom: 0;
}

.msg-broadcast-modern-ui .schedule-row .schedule-inputs {
    display: flex;
    gap: 12px;
    flex: 1;
    min-width: 0;
}

.msg-broadcast-modern-ui .schedule-row .schedule-inputs .form-control {
    flex: 1;
    min-width: 120px;
}

/* 模板管理行样式 */
.msg-broadcast-modern-ui .template-row {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
}

.msg-broadcast-modern-ui .template-row select {
    flex: 1;
    min-width: 200px;
}

.msg-broadcast-modern-ui .template-row input[type="text"] {
    flex: 1;
    min-width: 200px;
}

.msg-broadcast-modern-ui .template-row .btn {
    flex-shrink: 0;
}

/* 发送间隔行样式 - 一行显示 */
.msg-broadcast-modern-ui .delay-row {
    display: flex;
    align-items: center;
    gap: 16px;
}

.msg-broadcast-modern-ui .delay-label {
    font-weight: 500;
    color: #495057;
    display: flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    flex-shrink: 0;
    font-size: 13px;
}

.msg-broadcast-modern-ui .delay-label i {
    color: #007bff;
}

/* 滑块容器 */
.msg-broadcast-modern-ui .delay-slider-wrapper {
    flex: 1;
    min-width: 300px;
}

/* 确保ionRangeSlider正常显示 */
.msg-broadcast-modern-ui .delay-slider-wrapper .irs {
    width: 100% !important;
}

.msg-broadcast-modern-ui .irs--flat {
    height: 50px;
}

.msg-broadcast-modern-ui .irs--flat .irs-line {
    height: 8px;
    top: 28px;
}

.msg-broadcast-modern-ui .irs--flat .irs-bar {
    height: 8px;
    top: 28px;
}

.msg-broadcast-modern-ui .irs--flat .irs-handle {
    top: 22px;
}

.msg-broadcast-modern-ui .irs--flat .irs-min,
.msg-broadcast-modern-ui .irs--flat .irs-max {
    top: 45px;
}

/* 响应式：小屏幕时垂直排列 */
@media (max-width: 768px) {
    .msg-broadcast-modern-ui .schedule-inputs-row {
        flex-direction: column;
        gap: 8px;
    }
    
    .msg-broadcast-modern-ui .schedule-inputs-row .form-control {
        width: 100%;
    }

    .msg-broadcast-modern-ui .schedule-row {
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
    }

    .msg-broadcast-modern-ui .schedule-row .schedule-inputs {
        width: 100%;
    }

    .msg-broadcast-modern-ui .template-row {
        flex-direction: column;
    }

    .msg-broadcast-modern-ui .template-row select,
    .msg-broadcast-modern-ui .template-row input[type="text"],
    .msg-broadcast-modern-ui .template-row .btn {
        width: 100%;
        min-width: 100%;
    }
}

/* 按钮组 */
.msg-broadcast-modern-ui .button-group {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 12px;
}

.msg-broadcast-modern-ui .button-group .btn {
    flex: 0 0 auto;
}

/* 延迟滑块区域 */
.msg-broadcast-modern-ui .delay-slider-container {
    background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
    padding: 20px;
    border-radius: 10px;
    border: 1px solid #dee2e6;
}

.msg-broadcast-modern-ui .delay-slider-container label {
    font-weight: 600;
    color: #495057;
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
}

.msg-broadcast-modern-ui .delay-slider-container label i {
    font-size: 18px;
    color: #007bff;
}

/* 响应式设计 */
@media (max-width: 768px) {
    .msg-broadcast-modal {
        max-width: 95%;
        max-height: 95vh;
    }

    .msg-broadcast-modal-header {
        padding: 16px 20px;
    }

    .msg-broadcast-modal-title {
        font-size: 16px;
    }

    .msg-broadcast-modal-body {
        padding: 20px;
    }

    .msg-broadcast-modal-footer {
        padding: 12px 20px;
        flex-direction: column-reverse;
    }

    .msg-broadcast-modal-footer .btn {
        width: 100%;
        justify-content: center;
    }

    .msg-broadcast-modern-ui .section-card {
        padding: 12px;
    }

    .msg-broadcast-modern-ui .field-input-group > * {
        min-width: 100%;
    }

    .msg-broadcast-modern-ui .button-group {
        flex-direction: column;
    }

    .msg-broadcast-modern-ui .button-group .btn {
        width: 100%;
        justify-content: center;
    }
}

@media (max-width: 480px) {
    .msg-broadcast-modal-overlay {
        padding: 10px;
    }

    .msg-broadcast-modal {
        max-width: 100%;
        max-height: 98vh;
    }

    .msg-broadcast-modal-header {
        padding: 12px 16px;
    }

    .msg-broadcast-modal-body {
        padding: 16px;
    }

    .msg-broadcast-modern-ui .section-card {
        padding: 10px;
    }
}

/* 动画效果 */
@keyframes fadeInUp {
    from {
        opacity: 0;
        transform: translateY(20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.msg-broadcast-modern-ui .card {
    animation: fadeInUp 0.4s ease-out;
}

/* 滚动条美化 */
.msg-broadcast-modern-ui ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
}

.msg-broadcast-modern-ui ::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 4px;
}

.msg-broadcast-modern-ui ::-webkit-scrollbar-thumb {
    background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
    border-radius: 4px;
}

.msg-broadcast-modern-ui ::-webkit-scrollbar-thumb:hover {
    background: linear-gradient(135deg, #0056b3 0%, #004085 100%);
}
</style>

<!-- 🔧 覆盖 Alertify.js 的默认高度限制 -->
<style>
/* 移除 Alertify 对话框的高度限制 */
.alertify .ajs-dialog {
    max-height: none !important;
    height: auto !important;
}

.alertify .ajs-body {
    max-height: none !important;
    height: auto !important;
}

.alertify .ajs-content {
    max-height: none !important;
    height: auto !important;
    overflow: visible !important;
}

/* 确保对话框可以自适应内容高度 */
.alertify.ajs-maximizable .ajs-dialog,
.alertify.ajs-resizable .ajs-dialog {
    max-height: 90vh !important;
}

.alertify.ajs-maximizable .ajs-body,
.alertify.ajs-resizable .ajs-body {
    max-height: calc(90vh - 120px) !important;
    overflow-y: auto !important;
}
</style>

<!-- 自定义模态框结构 -->
<div class="msg-broadcast-modal">
    <!-- 模态框头部 -->
    <div class="msg-broadcast-modal-header">
        <div class="msg-broadcast-modal-title">
            <i class="mdi mdi-send-circle"></i>
            ${getMessageBroadcastText('moduleTitle')}
            <button type="button" class="btn-view-results" id="msgBroadcastViewLastResults" title="${getText('viewLastResults')}">
                <i class="mdi mdi-history"></i> ${getText('viewLastResults')}
            </button>
        </div>
        <button type="button" class="msg-broadcast-modal-close" id="msgBroadcastCloseBtn">
            <i class="mdi mdi-close"></i>
        </button>
    </div>

    <!-- 模态框主体 -->
    <div class="msg-broadcast-modal-body">
        <div id="msgBroadcastDialog" class="msg-broadcast-modern-ui">
            <!-- 定时发送 - 参考设计图样式 -->
            <div class="schedule-container">
                <!-- 第一行：复选框 + 启用定时发送文字 -->
                <div class="schedule-header-row">
                    <div class="custom-control custom-checkbox">
                        <input type="checkbox" class="custom-control-input" id="msgBroadcastScheduleEnabled">
                        <label class="custom-control-label" for="msgBroadcastScheduleEnabled">
                            <i class="mdi mdi-clock-outline"></i> ${getMessageBroadcastText('enableScheduledSend')}
                        </label>
                    </div>
                </div>
                <!-- 第二行：日期时间输入框（合并为一个控件，默认隐藏） -->
                <div class="schedule-inputs-row" id="msgBroadcastScheduleInputs">
                    <input type="datetime-local" id="msgBroadcastScheduleDatetime" class="form-control">
                </div>
            </div>

            <!-- 模板管理 -->
            <div class="section-card">
                <div class="section-title">
                    <i class="mdi mdi-content-save"></i> ${getMessageBroadcastText('selectTemplate')}
                </div>

                <div class="template-row">
                    <select id="msgBroadcastTemplateSelect" class="form-control">
                        <option value="">${getMessageBroadcastText('selectTemplatePlaceholder')}</option>
                    </select>
                    <input type="text" id="msgBroadcastTemplateName" class="form-control"
                        placeholder="${getMessageBroadcastText('templateNamePlaceholder')}">
                    <button type="button" id="msgBroadcastSaveTemplate" class="btn btn-success btn-sm" title="${getMessageBroadcastText('saveTemplateTip')}">
                        <i class="mdi mdi-content-save"></i> ${getMessageBroadcastText('save')}
                    </button>
                    <button type="button" id="msgBroadcastDeleteTemplate" class="btn btn-danger btn-sm" title="${getMessageBroadcastText('deleteTemplateTip')}">
                        <i class="mdi mdi-delete"></i> ${getMessageBroadcastText('delete')}
                    </button>
                </div>
            </div>
            
            <!-- 文本消息输入 -->
            <div class="field-container" id="textMessage">
                <label class="field-label">
                    <i class="mdi mdi-message-text"></i> ${getText('messageText')}
                </label>
                <textarea id="msgBroadcastText" class="form-control" rows="4"
                    placeholder="${getText('messagePlaceholder')}"></textarea>
                <small class="form-text text-muted mt-2">
                    <strong>${getMessageBroadcastText('variablesInsert')}</strong>
                    <span class="badge badge-info mr-1 insert-variable-btn" data-variable="%nc">
                        <i class="mdi mdi-account"></i> ${getText('contactName')}
                    </span>
                    <span class="badge badge-info mr-1 insert-variable-btn" data-variable="%nr">
                        <i class="mdi mdi-account-details"></i> ${getText('realName')}
                    </span>
                    <span class="badge badge-info mr-1 insert-variable-btn" data-variable="%sa">
                        <i class="mdi mdi-hand-wave"></i> ${getText('greeting')}
                    </span>
                </small>
            </div>

            <!-- 多媒体上传 -->
            <div class="field-container" id="mediaMessage">
                <label class="field-label">
                    <i class="mdi mdi-file-image"></i> ${getText('addMedia')}
                </label>
                <div id="msgBroadcastDropzone" class="dropzone">
                    <div class="dz-message">
                        <i class="text-primary mdi mdi-cloud-upload"></i>
                        <span class="ml-2">拖放文件到这里或点击上传</span>
                        <small class="text-muted d-block mt-1">支持图片、视频、音频、文档（可选）</small>
                    </div>
                </div>
            </div>

            <hr class="my-3">

            <!-- 联系人群组管理 -->
            <div class="section-card">
                <div class="section-title">
                    <i class="mdi mdi-account-group"></i> ${getMessageBroadcastText('selectContactGroup')}
                </div>

                <div class="template-row">
                    <select id="msgBroadcastContactGroupSelect" class="form-control">
                        <option value="">${getMessageBroadcastText('selectContactGroupPlaceholder')}</option>
                    </select>
                    <input type="text" id="msgBroadcastContactGroupName" class="form-control"
                        placeholder="${getMessageBroadcastText('contactGroupNamePlaceholder')}">
                    <button type="button" id="msgBroadcastSaveContactGroup" class="btn btn-success btn-sm" title="${getMessageBroadcastText('saveContactGroupTip')}">
                        <i class="mdi mdi-content-save"></i> ${getMessageBroadcastText('save')}
                    </button>
                    <button type="button" id="msgBroadcastDeleteContactGroup" class="btn btn-danger btn-sm" title="${getMessageBroadcastText('deleteContactGroupTip')}">
                        <i class="mdi mdi-delete"></i> ${getMessageBroadcastText('delete')}
                    </button>
                </div>
            </div>
            
            <!-- 选择类型 -->
            <div class="form-group mb-2">
                <div class="custom-control custom-radio custom-control-inline">
                    <input type="radio" id="recipientTypeContacts" name="recipientType" 
                        class="custom-control-input" value="contacts" checked>
                    <label class="custom-control-label" for="recipientTypeContacts">
                        ${getText('contacts')}
                    </label>
                </div>
                <div class="custom-control custom-radio custom-control-inline">
                    <input type="radio" id="recipientTypeGroups" name="recipientType" 
                        class="custom-control-input" value="groups">
                    <label class="custom-control-label" for="recipientTypeGroups">
                        ${getText('groups')}
                    </label>
                </div>
                <div class="custom-control custom-radio custom-control-inline">
                    <input type="radio" id="recipientTypeExcel" name="recipientType" 
                        class="custom-control-input" value="excel">
                    <label class="custom-control-label" for="recipientTypeExcel">
                        ${getText('excelFile')}
                    </label>
                </div>
            </div>

            <!-- 联系人/群组选择器 -->
            <div id="recipientSelectContainer" class="mb-3">
                <div id="recipientSelectContacts" class="recipient-select-panel">
                    <select id="msgBroadcastContacts" class="selectize-contacts" multiple>
                        <option value="">${getText('selectRecipients')}</option>
                    </select>
                </div>

                <div id="recipientSelectGroups" class="recipient-select-panel" style="display:none;">
                    <select id="msgBroadcastGroups" class="selectize-groups" multiple>
                        <option value="">${getText('selectRecipients')}</option>
                    </select>
                </div>

                <div id="recipientSelectExcel" class="recipient-select-panel" style="display:none;">
                    <div class="excel-import-header mb-2">
                        <button type="button" id="msgBroadcastDownloadTemplate" class="btn btn-sm btn-outline-success">
                            <i class="mdi mdi-download"></i> ${getText('downloadTemplate')}
                        </button>
                        <small class="text-muted ml-2">${getText('excelFormatHint')}</small>
                    </div>
                    <input type="file" id="msgBroadcastExcelFile" class="form-control"
                        accept=".xlsx,.xls,.csv">
                    <div id="msgBroadcastExcelPreview" class="mt-3"></div>
                </div>
            </div>

            <hr class="my-3">

            <!-- 发送设置 -->
            <div class="section-card">
                <div class="section-title">
                    <i class="mdi mdi-cog"></i> 发送设置
                </div>
                <div class="delay-row">
                    <label class="delay-label">
                        <i class="mdi mdi-timer-sand"></i> ${getText('delayBetweenMessages')}
                    </label>
                    <div class="delay-slider-wrapper">
                        <input type="text" id="msgBroadcastDelaySlider" value="">
                    </div>
                </div>
            </div>

        </div>
        
        <!-- 发送进度区（初始隐藏）- 放在msgBroadcastDialog外部 -->
        <div id="msgBroadcastProgress" class="card" style="display:none;">
            <div class="card-body">
                <!-- 进度条 -->
                <div class="progress mb-3" style="height: 20px; border-radius: 10px;">
                    <div id="msgBroadcastProgressBar" class="progress-bar progress-bar-striped progress-bar-animated bg-primary"
                        role="progressbar" style="width: 0%">0%</div>
                </div>
                
                <!-- 状态显示 -->
                <div class="text-center mb-3">
                    <h4 id="msgBroadcastStatusText" class="text-primary mb-2" style="font-weight: 600;">发送中...</h4>
                    <p class="mb-0" style="font-size: 16px;">
                        发送到: (<strong id="msgBroadcastCurrent">0</strong> / <strong id="msgBroadcastTotal">0</strong>)
                    </p>
                </div>
                
                <!-- 当前发送的收件人信息 -->
                <div id="msgBroadcastCurrentRecipient" class="card mb-3" style="background: #f8f9fa; border-radius: 10px;">
                    <div class="card-body py-2 px-3" style="display: flex; align-items: center; gap: 12px;">
                        <div style="width: 45px; height: 45px; border-radius: 50%; background: #e9ecef; display: flex; align-items: center; justify-content: center;">
                            <i class="mdi mdi-account" style="font-size: 24px; color: #6c757d;"></i>
                        </div>
                        <div style="flex: 1;">
                            <div id="msgBroadcastRecipientName" style="font-weight: 600; font-size: 15px;">--</div>
                            <div id="msgBroadcastRecipientMessage" style="font-size: 13px; color: #6c757d; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 300px;">--</div>
                        </div>
                    </div>
                </div>
                
                <!-- 统计信息 -->
                <div class="row text-center mb-3">
                    <div class="col-4">
                        <p class="mb-0 text-success" style="font-size: 20px; font-weight: 600;"><strong id="msgBroadcastSuccess">0</strong></p>
                        <small class="text-muted">成功</small>
                    </div>
                    <div class="col-4">
                        <p class="mb-0 text-danger" style="font-size: 20px; font-weight: 600;"><strong id="msgBroadcastFailed">0</strong></p>
                        <small class="text-muted">失败</small>
                    </div>
                    <div class="col-4">
                        <p class="mb-0 text-info" style="font-size: 20px; font-weight: 600;"><strong id="msgBroadcastRemaining">0</strong></p>
                        <small class="text-muted">剩余</small>
                    </div>
                </div>
                
                <!-- 控制按钮 -->
                <div class="text-center">
                    <button id="msgBroadcastPause" class="btn btn-success" style="min-width: 120px; margin-right: 10px;">
                        <i class="mdi mdi-pause-circle"></i> 暂停发送
                    </button>
                    <button id="msgBroadcastStop" class="btn btn-danger" style="min-width: 120px;">
                        <i class="mdi mdi-close-circle"></i> 停止发送
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- 模态框底部 -->
    <div class="msg-broadcast-modal-footer">
        <button type="button" class="btn btn-secondary" id="msgBroadcastCancelBtn">
            <i class="mdi mdi-close"></i> ${getMessageBroadcastText('cancel')}
        </button>
        <button type="button" class="btn btn-primary" id="msgBroadcastSendBtn">
            <i class="mdi mdi-send"></i> ${getMessageBroadcastText('send')}
        </button>
    </div>
</div>
            `.trim();
        },



        /**
         * 安全获取属性值，避免触发getter递归
         * @param {Object} obj - 目标对象
         * @param {string} prop - 属性名
         * @param {*} defaultValue - 默认值
         * @returns {*} 属性值或默认值
         */
        safeGetProperty: function(obj, prop, defaultValue = '') {
            try {
                if (!obj || typeof obj !== 'object') return defaultValue;
                
                // 检查属性是否存在（包括原型链）
                if (prop in obj) {
                    try {
                        const value = obj[prop];
                        return (value !== undefined && value !== null && value !== '') ? value : defaultValue;
                    } catch (getterError) {
                        // 如果getter抛出错误，尝试使用hasOwnProperty
                        if (obj.hasOwnProperty(prop)) {
                            try {
                                const value = obj[prop];
                                return (value !== undefined && value !== null && value !== '') ? value : defaultValue;
                            } catch (e) {
                                return defaultValue;
                            }
                        }
                        return defaultValue;
                    }
                }
                
                return defaultValue;
            } catch (e) {
                console.warn('[MessageBroadcast] safeGetProperty error:', e.message);
                return defaultValue;
            }
        },

        /**
         * 获取联系人显示名称 - 如果名称是Unknown则显示电话号码
         * @param {string} name - 联系人名称
         * @param {string} chatId - 联系人ID (格式如: 8613800138000@c.us)
         * @returns {string} 显示名称
         */
        getDisplayName: function(name, chatId) {
            if (name && name !== 'Unknown') {
                return name;
            }
            // 从chatId中提取电话号码
            if (chatId) {
                const phoneNumber = chatId.replace(/@c\.us$/, '').replace(/@s\.whatsapp\.net$/, '');
                if (phoneNumber && /^\d+$/.test(phoneNumber)) {
                    return phoneNumber;
                }
            }
            return name || 'Unknown';
        },

        /**
         * 获取唯一的联系人列表（去重）- 使用WA-JS安全方法
         * @returns {Promise<Array>} 去重后的联系人数组
         */
        getUniqueContacts: async function() {
            console.log('[MessageBroadcast] ========================================');
            console.log('[MessageBroadcast] 🚀 开始获取联系人列表');
            console.log('[MessageBroadcast] ========================================');

            // 🛡️ 上下文隔离：检测是否已经在执行中
            if (window._messageBroadcastGetContactsInProgress) {
                console.warn('[MessageBroadcast] getUniqueContacts 已在执行中，跳过重复调用');
                return this.contactsCache ? this.contactsCache.data : [];
            }

            // 如果有缓存且在5秒内，直接返回缓存
            if (this.contactsCache && (Date.now() - this.contactsCache.timestamp < 5000)) {
                console.log('[MessageBroadcast] ✅ 使用缓存的联系人数据，共', this.contactsCache.data.length, '个联系人');
                return this.contactsCache.data;
            }

            console.log('[MessageBroadcast] 🔄 缓存过期或不存在，重新获取联系人');

            // 设置执行标志
            window._messageBroadcastGetContactsInProgress = true;

            try {
                const nameMap = new Map(); // 按名称去重（主要）

                // 🔥 方案1: 优先使用 ContactExportFix 安全方法（参考联系人导出模块）
                if (window.ContactExportFix && typeof window.ContactExportFix.safeGetAllContacts === 'function') {
                    console.log('[MessageBroadcast] 🚀 使用 ContactExportFix 安全方法');
                    try {
                        const contacts = await window.ContactExportFix.safeGetAllContacts();

                        if (contacts && contacts.length > 0) {
                            console.log(`[MessageBroadcast] ✅ 安全方法成功获取 ${contacts.length} 个联系人`);

                            contacts.forEach((c, idx) => {
                                try {
                                    const contactId = c.id || '';
                                    const contactName = c.name || 'Unknown';
                                    const displayName = this.getDisplayName(contactName, contactId);

                                    if (contactId && !nameMap.has(displayName)) {
                                        nameMap.set(displayName, {
                                            value: contactId,
                                            text: displayName
                                        });
                                    }
                                } catch (e) {
                                    console.warn('[MessageBroadcast] 处理联系人时出错:', e.message);
                                }
                            });

                            console.log('[MessageBroadcast] ✅ ContactExportFix 联系人处理完成:', nameMap.size);
                        }
                    } catch (error) {
                        console.warn('[MessageBroadcast] ContactExportFix 获取联系人失败，尝试降级方案:', error);
                    }
                }

                // 🔥 方案2: 使用 WPPBridgeClient（降级方案）
                if (nameMap.size === 0 && window.WPPBridgeClient) {
                    console.log('[MessageBroadcast] 🚀 使用 WPPBridgeClient 方法');

                    try {
                        // 🔧 修复：正确等待桥接就绪
                        if (!window.WPPBridgeClient.isReady) {
                            console.log('[MessageBroadcast] ⏳ 等待桥接客户端就绪...');

                            // 等待最多3秒
                            const maxWaitTime = 5000;
                            const startTime = Date.now();

                            while (!window.WPPBridgeClient.isReady && (Date.now() - startTime < maxWaitTime)) {
                                await new Promise(resolve => setTimeout(resolve, 100));
                            }

                            if (!window.WPPBridgeClient.isReady) {
                                throw new Error('桥接客户端等待超时');
                            }
                        }

                        console.log('[MessageBroadcast] 🚀 调用 WPPBridgeClient.getAllContacts()...');

                        // 通过桥接客户端获取联系人
                        const contacts = await window.WPPBridgeClient.getAllContacts();

                        if (!Array.isArray(contacts)) {
                            throw new Error('获取到的联系人数据格式不正确');
                        }

                        console.log('[MessageBroadcast] 🔍 从 WPPBridgeClient 获取到', contacts.length, '个联系人');

                        let processedCount = 0;
                        let lidConvertedCount = 0;

                        contacts.forEach((c, idx) => {
                            try {
                                if (!c || !c.id) return;

                                // 安全获取ID
                                let chatId = this.safeGetProperty(c, 'id', '');
                                if (typeof chatId === 'object') {
                                    chatId = this.safeGetProperty(chatId, '_serialized', '') ||
                                           this.safeGetProperty(chatId, 'user', '') ||
                                           String(chatId);
                                }
                                chatId = String(chatId);

                                // 跳过群组
                                if (chatId.includes('@g.us')) return;

                                // 🔥 跳过 LID 格式的联系人（不转换，直接忽略）
                                if (chatId.includes('@lid')) {
                                    if (lidConvertedCount < 3) {
                                        console.log(`[MessageBroadcast] ⏭️ 跳过 LID 格式联系人:`, {
                                            原始ID: chatId,
                                            名称: this.safeGetProperty(c, 'name', '') || this.safeGetProperty(c, 'pushname', '')
                                        });
                                    }
                                    lidConvertedCount++;
                                    return;
                                }

                                // 安全获取联系人名称 - 添加详细调试
                                const nameFromName = this.safeGetProperty(c, 'name', '');
                                const nameFromPushname = this.safeGetProperty(c, 'pushname', '');
                                const nameFromFormattedName = this.safeGetProperty(c, 'formattedName', '');
                                const nameFromDisplayName = this.safeGetProperty(c, 'displayName', '');

                                const name = nameFromName ||
                                           nameFromPushname ||
                                           nameFromFormattedName ||
                                           nameFromDisplayName ||
                                           'Unknown';

                                // 调试前5个联系人
                                if (processedCount < 5) {
                                    console.log(`[MessageBroadcast] ✅ WA-JS联系人 ${processedCount + 1}:`, {
                                        ID: chatId,
                                        最终名称: name,
                                        'c.name': nameFromName,
                                        'c.pushname': nameFromPushname,
                                        'c.formattedName': nameFromFormattedName,
                                        'c.displayName': nameFromDisplayName,
                                        '原始对象keys': Object.keys(c).slice(0, 10)
                                    });
                                }

                                // 按名称去重 - 如果是Unknown则显示电话号码
                                const displayName = this.getDisplayName(name, chatId);
                                if (!nameMap.has(displayName)) {
                                    nameMap.set(displayName, {
                                        value: chatId,
                                        text: displayName
                                    });
                                    processedCount++;
                                }
                            } catch (e) {
                                console.warn('[MessageBroadcast] 处理WA-JS联系人时出错:', e.message);
                            }
                        });

                        console.log('[MessageBroadcast] ✅ WPPBridgeClient 联系人处理完成:', {
                            总联系人数: contacts.length,
                            处理的联系人数: processedCount,
                            跳过的LID数: lidConvertedCount,
                            去重后联系人数: nameMap.size
                        });

                    } catch (error) {
                        console.error('[MessageBroadcast] WPPBridgeClient 获取联系人失败:', error);
                    }
                }

                // 🔥 方案3: 使用原生 WA-JS（如果前面都失败）
                if (nameMap.size === 0 && window.WPP && window.WPP.contact) {
                    try {
                        console.log('[MessageBroadcast] 🔍 使用原生 WA-JS 获取联系人');

                        // 使用WA-JS的安全方法获取联系人
                        let contacts = [];
                        if (typeof window.WPP.contact.list === 'function') {
                            contacts = window.WPP.contact.list();
                        } else if (typeof window.WPP.contact.getAll === 'function') {
                            contacts = window.WPP.contact.getAll();
                        }

                        console.log('[MessageBroadcast] 🔍 从原生 WA-JS 获取到', contacts.length, '个联系人');

                        let processedCount = 0;
                        let lidConvertedCount = 0;

                        contacts.forEach((c, idx) => {
                            try {
                                if (!c || !c.id) return;

                                // 安全获取ID
                                let chatId = this.safeGetProperty(c, 'id', '');
                                if (typeof chatId === 'object') {
                                    chatId = this.safeGetProperty(chatId, '_serialized', '') ||
                                           this.safeGetProperty(chatId, 'user', '') ||
                                           String(chatId);
                                }
                                chatId = String(chatId);

                                // 跳过群组
                                if (chatId.includes('@g.us')) return;

                                // 🔥 跳过 LID 格式的联系人（不转换，直接忽略）
                                if (chatId.includes('@lid')) {
                                    if (lidConvertedCount < 3) {
                                        console.log(`[MessageBroadcast] ⏭️ 跳过 LID 格式联系人:`, {
                                            原始ID: chatId,
                                            名称: this.safeGetProperty(c, 'name', '') || this.safeGetProperty(c, 'pushname', '')
                                        });
                                    }
                                    lidConvertedCount++;
                                    return;
                                }

                                // 安全获取联系人名称 - 添加详细调试
                                const nameFromName = this.safeGetProperty(c, 'name', '');
                                const nameFromPushname = this.safeGetProperty(c, 'pushname', '');
                                const nameFromFormattedName = this.safeGetProperty(c, 'formattedName', '');
                                const nameFromDisplayName = this.safeGetProperty(c, 'displayName', '');

                                const name = nameFromName ||
                                           nameFromPushname ||
                                           nameFromFormattedName ||
                                           nameFromDisplayName ||
                                           'Unknown';

                                // 调试前5个联系人
                                if (processedCount < 5) {
                                    console.log(`[MessageBroadcast] ✅ WA-JS联系人 ${processedCount + 1}:`, {
                                        ID: chatId,
                                        最终名称: name,
                                        'c.name': nameFromName,
                                        'c.pushname': nameFromPushname,
                                        'c.formattedName': nameFromFormattedName,
                                        'c.displayName': nameFromDisplayName,
                                        '原始对象keys': Object.keys(c).slice(0, 10)
                                    });
                                }

                                // 按名称去重 - 如果是Unknown则显示电话号码
                                const displayName = this.getDisplayName(name, chatId);
                                if (!nameMap.has(displayName)) {
                                    nameMap.set(displayName, {
                                        value: chatId,
                                        text: displayName
                                    });
                                    processedCount++;
                                }
                            } catch (e) {
                                console.warn('[MessageBroadcast] 处理WA-JS联系人时出错:', e.message);
                            }
                        });

                        console.log('[MessageBroadcast] ✅ 原生 WA-JS 处理完成:', {
                            总联系人数: contacts.length,
                            处理的联系人数: processedCount,
                            跳过的LID数: lidConvertedCount,
                            去重后联系人数: nameMap.size
                        });

                    } catch (error) {
                        console.error('[MessageBroadcast] 原生 WA-JS 获取联系人失败:', error);
                    }
                }

                // 🔧 备用方法1: 从 Store.Chat 获取（如果WA-JS失败）
                if (nameMap.size === 0 && window.Store && window.Store.Chat) {
                    try {
                        const chats = window.Store.Chat.getModelsArray?.() ||
                                     Object.values(window.Store.Chat._models || {});

                        console.log('[MessageBroadcast] 🔍 从 Store.Chat 获取到', chats.length, '个聊天');

                        let processedCount = 0;
                        let lidConvertedCount = 0;

                        chats.forEach((c, idx) => {
                            try {
                                if (!c || !c.id) return;
                                
                                // 安全判断是否为群组
                                const chatId = this.safeGetProperty(c.id, '_serialized', '') || this.safeGetProperty(c, 'id', '');
                                const isGroupChat = String(chatId).includes('@g.us');
                                
                                if (isGroupChat) return;

                                let finalChatId = chatId;
                                if (typeof finalChatId === 'object') {
                                    finalChatId = this.safeGetProperty(finalChatId, '_serialized', '') || String(finalChatId);
                                }
                                finalChatId = String(finalChatId);

                                // 跳过 LID 格式的联系人
                                if (finalChatId.includes('@lid')) {
                                    if (lidConvertedCount < 3) {
                                        console.log(`[MessageBroadcast] ⏭️ 跳过 LID 格式联系人:`, {
                                            原始ID: finalChatId,
                                            名称: this.safeGetProperty(c, 'name', '') || this.safeGetProperty(c, 'formattedTitle', '')
                                        });
                                    }
                                    lidConvertedCount++;
                                    return;
                                }

                                // 安全获取联系人名称 - 与wupe-api.js保持一致
                                const name = this.safeGetProperty(c, 'name', '') || 
                                           this.safeGetProperty(c, 'pushname', '') || 
                                           this.safeGetProperty(c, 'formattedName', '') || 
                                           this.safeGetProperty(c, 'formattedTitle', '') || 
                                           'Unknown';

                                // 按名称去重 - 如果是Unknown则显示电话号码
                                const displayName = this.getDisplayName(name, finalChatId);
                                if (!nameMap.has(displayName)) {
                                    nameMap.set(displayName, {
                                        value: finalChatId,
                                        text: displayName
                                    });
                                    processedCount++;
                                }
                            } catch (e) {
                                console.warn('[MessageBroadcast] 处理Store.Chat联系人时出错:', e.message);
                            }
                        });

                        console.log('[MessageBroadcast] ✅ Store.Chat 处理完成:', {
                            总聊天数: chats.length,
                            处理的联系人数: processedCount,
                            跳过的LID数: lidConvertedCount,
                            去重后联系人数: nameMap.size
                        });

                    } catch (error) {
                        console.error('[MessageBroadcast] 从Store.Chat获取联系人失败:', error);
                    }
                }
                
                // 🔧 备用方法2: 从 WUPE 获取（如果前面都失败）
                if (nameMap.size === 0 && window.WUPE && window.WUPE.wa && typeof window.WUPE.wa.allContacts === 'function') {
                    try {
                        const allContacts = window.WUPE.wa.allContacts();
                        console.log('[MessageBroadcast] 🔍 从 WUPE 获取到', allContacts.length, '个联系人');

                        let processedCount = 0;
                        let lidConvertedCount = 0;

                        allContacts.forEach(c => {
                            try {
                                if (!c || !c.id) return;
                                
                                let chatId = this.safeGetProperty(c, 'id', '');
                                if (typeof chatId === 'object') {
                                    chatId = this.safeGetProperty(chatId, '_serialized', '') || 
                                           this.safeGetProperty(chatId, 'user', '') || 
                                           String(chatId);
                                }
                                chatId = String(chatId);

                                // 跳过群组
                                if (chatId.includes('@g.us')) return;

                                // 转换 LID 格式到 @c.us
                                if (chatId.includes('@lid')) {
                                    chatId = this.convertLidToCus(chatId);
                                    lidConvertedCount++;
                                }

                                // 安全获取WUPE联系人名称 - 与wupe-api.js保持一致
                                const nameFromName = this.safeGetProperty(c, 'name', '');
                                const nameFromPushname = this.safeGetProperty(c, 'pushname', '');
                                const nameFromFormattedName = this.safeGetProperty(c, 'formattedName', '');
                                
                                const name = nameFromName || 
                                           nameFromPushname || 
                                           nameFromFormattedName || 
                                           'Unknown';

                                // 调试前5个联系人
                                if (processedCount < 5) {
                                    console.log(`[MessageBroadcast] ✅ WUPE联系人 ${processedCount + 1}:`, {
                                        ID: chatId,
                                        最终名称: name,
                                        'c.name': nameFromName,
                                        'c.pushname': nameFromPushname,
                                        'c.formattedName': nameFromFormattedName,
                                        '原始对象keys': Object.keys(c).slice(0, 10),
                                        '原始对象': c
                                    });
                                }

                                // 如果是Unknown则显示电话号码
                                const displayName = this.getDisplayName(name, chatId);
                                if (!nameMap.has(displayName)) {
                                    nameMap.set(displayName, {
                                        value: chatId,
                                        text: displayName
                                    });
                                    processedCount++;
                                }
                            } catch (e) {
                                console.warn('[MessageBroadcast] 处理WUPE联系人时出错:', e.message);
                            }
                        });

                        console.log('[MessageBroadcast] ✅ WUPE 处理完成:', {
                            总联系人数: allContacts.length,
                            处理的联系人数: processedCount,
                            LID转换数: lidConvertedCount,
                            去重后联系人数: nameMap.size
                        });

                    } catch (error) {
                        console.error('[MessageBroadcast] 从WUPE获取联系人失败:', error);
                    }
                }
                
                const contacts = Array.from(nameMap.values());
                
                // 缓存结果
                this.contactsCache = {
                    data: contacts,
                    timestamp: Date.now()
                };
                
                return contacts;
                
            } finally {
                // 🛡️ 清理执行标志
                window._messageBroadcastGetContactsInProgress = false;
            }
        },
        
        /**
         * 获取唯一的群组列表（去重）- 使用WA-JS安全方法
         * @returns {Promise<Array>} 去重后的群组数组
         */
        getUniqueGroups: async function() {
            console.log('[MessageBroadcast] ========================================');
            console.log('[MessageBroadcast] 🚀 开始获取群组列表');
            console.log('[MessageBroadcast] ========================================');

            // 🛡️ 上下文隔离：检测是否已经在执行中
            if (window._messageBroadcastGetGroupsInProgress) {
                console.warn('[MessageBroadcast] getUniqueGroups 已在执行中，跳过重复调用');
                return this.groupsCache ? this.groupsCache.data : [];
            }

            // ✅ 只使用有数据的缓存
            if (this.groupsCache && this.groupsCache.data && this.groupsCache.data.length > 0) {
                const cacheAge = Date.now() - this.groupsCache.timestamp;
                if (cacheAge < 5000) {
                    return this.groupsCache.data;
                }
            }

            console.log('[MessageBroadcast] 🔄 缓存过期或不存在，重新获取群组');

            // 设置执行标志
            window._messageBroadcastGetGroupsInProgress = true;

            try {
                const groupsMap = new Map();

                // 🔥 方案1: 优先使用 ContactExportFix 安全方法（参考联系人导出模块）
                if (window.ContactExportFix && typeof window.ContactExportFix.safeGetAllGroups === 'function') {
                    console.log('[MessageBroadcast] 🚀 使用 ContactExportFix 安全方法');
                    try {
                        const groups = await window.ContactExportFix.safeGetAllGroups();

                        if (groups && groups.length > 0) {
                            console.log(`[MessageBroadcast] ✅ 安全方法成功获取 ${groups.length} 个群组`);

                            groups.forEach((g, idx) => {
                                try {
                                    const groupId = g.group_id || g.id || '';
                                    const groupName = g.name || g.subject || 'Unknown Group';

                                    if (groupId && !groupsMap.has(groupId)) {
                                        groupsMap.set(groupId, {
                                            value: groupId,
                                            text: groupName
                                        });
                                    }
                                } catch (e) {
                                    console.warn('[MessageBroadcast] 处理群组时出错:', e.message);
                                }
                            });

                            console.log('[MessageBroadcast] ✅ ContactExportFix 群组处理完成:', groupsMap.size);
                        }
                    } catch (error) {
                        console.warn('[MessageBroadcast] ContactExportFix 获取群组失败，尝试降级方案:', error);
                    }
                }

                // 🔥 方案2: 使用 WPPBridgeClient（降级方案）
                if (groupsMap.size === 0 && window.WPPBridgeClient) {
                    console.log('[MessageBroadcast] 🚀 使用 WPPBridgeClient 方法');

                    try {
                        // 🔧 修复：正确等待桥接就绪
                        if (!window.WPPBridgeClient.isReady) {
                            console.log('[MessageBroadcast] ⏳ 等待桥接客户端就绪...');

                            // 等待最多3秒
                            const maxWaitTime = 5000;
                            const startTime = Date.now();

                            while (!window.WPPBridgeClient.isReady && (Date.now() - startTime < maxWaitTime)) {
                                await new Promise(resolve => setTimeout(resolve, 100));
                            }

                            if (!window.WPPBridgeClient.isReady) {
                                throw new Error('桥接客户端等待超时');
                            }
                        }

                        console.log('[MessageBroadcast] 🚀 调用 WPPBridgeClient.getAllGroups()...');

                        // 通过桥接客户端获取群组
                        const groups = await window.WPPBridgeClient.getAllGroups();

                        if (!Array.isArray(groups)) {
                            throw new Error('获取到的群组数据格式不正确');
                        }


                        let processedCount = 0;

                        groups.forEach((g, idx) => {
                            try {
                                if (!g) return;

                                // 安全获取ID - 支持多种格式
                                let chatId = '';
                                if (g.id) {
                                    if (typeof g.id === 'string') {
                                        chatId = g.id;
                                    } else if (typeof g.id === 'object') {
                                        chatId = g.id._serialized || g.id.user || String(g.id);
                                    }
                                } else if (g.group_id) {
                                    chatId = String(g.group_id);
                                }
                                
                                chatId = String(chatId);

                                // 确保是群组 - 如果没有 @g.us 后缀，尝试添加
                                if (!chatId) return;
                                if (!chatId.includes('@g.us') && !chatId.includes('@c.us')) {
                                    // 可能是纯数字ID，添加群组后缀
                                    chatId = chatId + '@g.us';
                                }
                                if (!chatId.includes('@g.us')) return;

                                // 安全获取群组名称 - 参考导出群组的成功实现
                                const nameFromName = this.safeGetProperty(g, 'name', '');
                                const nameFromSubject = this.safeGetProperty(g, 'subject', '');
                                const nameFromFormattedTitle = this.safeGetProperty(g, 'formattedTitle', '');

                                // 与导出群组保持一致的优先级：name > subject > 'Unknown Group'
                                const name = nameFromName || nameFromSubject || nameFromFormattedTitle || 'Unknown Group';

                                // 调试前5个群组
                                if (processedCount < 5) {
                                    console.log(`[MessageBroadcast] ✅ WPPBridgeClient群组 ${processedCount + 1}:`, {
                                        ID: chatId,
                                        最终名称: name,
                                        'g.name': nameFromName,
                                        'g.subject': nameFromSubject,
                                        'g.formattedTitle': nameFromFormattedTitle,
                                        '原始对象keys': Object.keys(g).slice(0, 10),
                                        '原始对象': g
                                    });
                                }

                                if (!groupsMap.has(chatId)) {
                                    groupsMap.set(chatId, {
                                        value: chatId,
                                        text: name,
                                        canSend: g.canSend
                                    });
                                    processedCount++;
                                }
                            } catch (e) {
                                console.warn('[MessageBroadcast] 处理WPPBridgeClient群组时出错:', e.message);
                            }
                        });

                        console.log('[MessageBroadcast] ✅ WPPBridgeClient 群组处理完成:', {
                            总群组数: groups.length,
                            处理的群组数: processedCount,
                            去重后群组数: groupsMap.size
                        });

                    } catch (error) {
                        console.error('[MessageBroadcast] WPPBridgeClient 获取群组失败:', error);
                    }
                } else if (groupsMap.size === 0) {
                    console.log('[MessageBroadcast] ⚠️ WPPBridgeClient 不可用，尝试其他方法');
                }
                
                // 🔧 备用方法1: 从 Store.Chat 获取（如果WA-JS失败）
                if (groupsMap.size === 0 && window.Store && window.Store.Chat) {
                    try {
                        const chats = window.Store.Chat.getModelsArray?.() || 
                                     Object.values(window.Store.Chat._models || {});
                        
                        console.log('[MessageBroadcast] 🔍 从 Store.Chat 获取到', chats.length, '个聊天');
                        
                        let processedCount = 0;
                        
                        chats.forEach(c => {
                            try {
                                if (!c || !c.id) return;
                                
                                // 安全的群组判断 - 避免访问危险属性
                                let chatId = this.safeGetProperty(c.id, '_serialized', '') || this.safeGetProperty(c, 'id', '');
                                if (typeof chatId === 'object') {
                                    chatId = this.safeGetProperty(chatId, '_serialized', '') || String(chatId);
                                }
                                chatId = String(chatId);
                                
                                // 主要通过ID判断群组
                                let isGroupChat = chatId.includes('@g.us');
                                
                                // 安全检查其他属性（使用安全访问）
                                if (!isGroupChat) {
                                    // 检查kind属性
                                    const kind = this.safeGetProperty(c, 'kind', null);
                                    if (kind === 'group') isGroupChat = true;
                                    
                                    // 检查id.server属性
                                    if (c.id && this.safeGetProperty(c.id, 'server', '') === 'g.us') {
                                        isGroupChat = true;
                                    }
                                }
                                
                                if (isGroupChat && !groupsMap.has(chatId)) {
                                    // 安全获取群组名称
                                    const name = this.safeGetProperty(c, 'name', '') || 
                                               this.safeGetProperty(c, 'formattedTitle', '') || 
                                               this.safeGetProperty(c, 'subject', '') || 
                                               chatId;
                                    
                                    groupsMap.set(chatId, {
                                        value: chatId,
                                        text: name,
                                        canSend: c.canSend
                                    });
                                    processedCount++;
                                }
                            } catch (e) {
                                console.warn('[MessageBroadcast] 处理Store.Chat群组时出错:', e.message);
                            }
                        });
                        
                        console.log('[MessageBroadcast] ✅ Store.Chat 群组处理完成:', {
                            总聊天数: chats.length,
                            处理的群组数: processedCount,
                            去重后群组数: groupsMap.size
                        });
                        
                    } catch (error) {
                        console.error('[MessageBroadcast] 从Store.Chat获取群组失败:', error);
                    }
                }
                
                // 🔧 备用方法2: 从 WUPE 获取（如果前面都失败）
                if (groupsMap.size === 0 && window.WUPE && window.WUPE.wa && typeof window.WUPE.wa.allGroups === 'function') {
                    try {
                        const allGroups = window.WUPE.wa.allGroups();
                        console.log('[MessageBroadcast] 🔍 从 WUPE 获取到', allGroups.length, '个群组');
                        
                        let processedCount = 0;
                        
                        allGroups.forEach(g => {
                            try {
                                if (!g || !g.id) return;
                                
                                let chatId = this.safeGetProperty(g, 'id', '');
                                if (typeof chatId === 'object') {
                                    chatId = this.safeGetProperty(chatId, '_serialized', '') || String(chatId);
                                }
                                chatId = String(chatId);
                                
                                if (chatId.includes('@g.us') && !groupsMap.has(chatId)) {
                                    // 安全获取群组名称
                                    const name = this.safeGetProperty(g, 'name', '') || 
                                               this.safeGetProperty(g, 'subject', '') || 
                                               chatId;
                                    
                                    groupsMap.set(chatId, {
                                        value: chatId,
                                        text: name,
                                        canSend: g.canSend
                                    });
                                    processedCount++;
                                }
                            } catch (e) {
                                console.warn('[MessageBroadcast] 处理WUPE群组时出错:', e.message);
                            }
                        });
                        
                        console.log('[MessageBroadcast] ✅ WUPE 群组处理完成:', {
                            总群组数: allGroups.length,
                            处理的群组数: processedCount,
                            去重后群组数: groupsMap.size
                        });
                        
                    } catch (error) {
                        console.error('[MessageBroadcast] 从WUPE获取群组失败:', error);
                    }
                }
                
                const groups = Array.from(groupsMap.values());
                
                
                console.log('[MessageBroadcast] 📊 本次获取结果:', groups.length, '个群组');
    
                // ✅ 添加重试逻辑
                if (groups.length === 0 && retryCount < maxRetries) {
                    const retryDelay = Math.pow(2, retryCount) * 500;
                    console.warn(`[MessageBroadcast] ⚠️ 群组获取失败，将在 ${retryDelay}ms 后重试...`);
                    
                    window._messageBroadcastGetGroupsInProgress = false;
                    
                    await new Promise(resolve => setTimeout(resolve, retryDelay));
                    return this.getUniqueGroups(retryCount + 1, maxRetries);
                }
                
                // ✅ 只在有数据时缓存
                if (groups.length > 0) {
                    this.groupsCache = { data: groups, timestamp: Date.now() };
                } else {
                    this.groupsCache = null;
                    console.error('[MessageBroadcast] ❌ 所有重试均失败，未获取到群组数据');
                }
                
                return groups;
                
            } finally {
                // 🛡️ 清理执行标志
                window._messageBroadcastGetGroupsInProgress = false;
            }
        },

        /**
         * 初始化组件
         */
        async initializeComponents() {
            // 防止重复初始化
            if (this.isInitialized) {
                console.log('[MessageBroadcast] ⚠️ 组件已初始化，跳过');
                return;
            }

            console.log('[MessageBroadcast] 🚀 开始初始化组件...');
            this.isInitialized = true;

            try {
                this.initializeDropzone();

                // 🔧 先加载模板和联系人群组（快速操作，不依赖异步）
                this.loadTemplates();
                this.loadContactGroups();
                this.loadContactListSelector(); // 加载联系人列表选择器（新模板）
                
                // 加载当前用户信息
                this.loadCurrentUserInfo();
                
                // 加载已保存消息（新模板用，从数据库获取）
                this.renderSavedMessages().catch(err => {
                    console.error('[MessageBroadcast] 加载已保存消息失败:', err);
                });
                
                // 初始化收件人面板状态 - WA Sender 风格：只显示联系人面板
                $('.msg-broadcast-input-panel').hide();
                $('#recipientSelectContacts').show();

                // 设置默认日期和时间
                this.setDefaultScheduleTime();

                // 🔧 修复：清除旧的执行标志和缓存，确保能正常加载
                console.log('[MessageBroadcast] 🧹 清理旧的执行标志和缓存...');
                window._messageBroadcastGetContactsInProgress = false;
                window._messageBroadcastGetGroupsInProgress = false;
                this.contactsCache = null;
                this.groupsCache = null;

                // 🔧 优化：显示加载状态并初始化选择器
                console.log('[MessageBroadcast] 📋 开始初始化联系人和群组选择器...');
                
                // 🔧 修复：在select元素前面添加加载提示，而不是替换整个容器
                const $contactsPanel = $('#recipientSelectContacts');
                const $contactsSelect = $('#msgBroadcastContacts');
                if ($contactsSelect.length > 0) {
                    // 隐藏select，显示加载提示
                    $contactsSelect.hide();
                    if ($contactsPanel.find('.msg-broadcast-loading').length === 0) {
                        $contactsPanel.prepend('<div class="msg-broadcast-loading"><i class="mdi mdi-loading mdi-spin"></i> 正在加载联系人和群组...</div>');
                    }
                }
                
                // 先获取联系人（会初始化selectize并显示select）
                console.log('[MessageBroadcast] 📋 步骤1: 获取联系人...');
                await this.initializeContactsSelect();
                
                // 移除加载提示
                $contactsPanel.find('.msg-broadcast-loading').remove();
                
                // 再获取群组
                console.log('[MessageBroadcast] 📋 步骤2: 获取群组...');
                await this.initializeGroupsSelect();

                // 初始化消息间隔滑块
                this.initializeDelaySlider();
                
                // 初始化用户信息显示
                this.initializeUserInfo();

                console.log('[MessageBroadcast] ✅ 组件初始化完成');

            } catch (error) {
                console.error('[MessageBroadcast] ❌ 初始化组件失败:', error);
                // 🔧 即使初始化失败，也不影响按钮功能
            }
        },

        /**
         * 初始化Dropzone
         */
        initializeDropzone: function() {
            if (typeof Dropzone === 'undefined') {
                console.warn('[MessageBroadcast] Dropzone not available');
                return;
            }

            const dropzoneElement = document.getElementById('msgBroadcastDropzone');
            if (!dropzoneElement) return;

            this.dropzone = new Dropzone(dropzoneElement, {
                url: '#',
                autoQueue: false,
                maxFiles: 1,
                acceptedFiles: 'image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx',
                addRemoveLinks: true,
                dictRemoveFile: 'Remove',
                dictCancelUpload: 'Cancel'
            });

            this.dropzone.on('addedfile', (file) => {
                this.selectedFile = file;
            });

            this.dropzone.on('removedfile', () => {
                this.selectedFile = null;
            });
        },

        /**
         * 初始化用户信息显示
         */
        initializeUserInfo: function() {
            try {
                // 尝试获取当前用户信息
                let userName = 'User';
                let userPhone = '';
                
                // 从 WPP 或 WUPE 获取用户信息
                if (window.WPP && window.WPP.conn) {
                    const me = window.WPP.conn.getMe && window.WPP.conn.getMe();
                    if (me) {
                        userName = me.pushname || me.name || 'User';
                        userPhone = me.wid ? me.wid.user : '';
                    }
                } else if (window.WUPE && window.WUPE.getMe) {
                    const me = window.WUPE.getMe();
                    if (me) {
                        userName = me.pushname || me.name || 'User';
                        userPhone = me.id ? me.id.split('@')[0] : '';
                    }
                }
                
                // 更新 UI
                const $userName = $('#msgBroadcastUserName');
                const $userPhone = $('#msgBroadcastUserPhone');
                
                if ($userName.length) {
                    $userName.text(userName);
                }
                if ($userPhone.length && userPhone) {
                    $userPhone.text('+' + userPhone);
                }
            } catch (error) {
                console.warn('[MessageBroadcast] 获取用户信息失败:', error);
            }
        },

        /**
         * 初始化消息间隔滑块（双滑块样式）
         */
        initializeDelaySlider: function() {
            if (typeof jQuery === 'undefined' || !jQuery.fn.ionRangeSlider) {
                console.warn('[MessageBroadcast] ionRangeSlider not available');
                return;
            }

            const $slider = jQuery('#msgBroadcastDelaySlider');
            if ($slider.length === 0) return;

            // 如果已经初始化过，跳过
            if ($slider.data('ionRangeSlider')) {
                console.log('[MessageBroadcast] 滑块已初始化，跳过');
                return;
            }

            console.log('[MessageBroadcast] 初始化消息间隔滑块...');
            
            // 从本地存储读取上次保存的值
            let savedRange = { from: 3, to: 10 };
            try {
                const saved = localStorage.getItem('msgBroadcastDelayRange');
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (parsed.from >= 1 && parsed.from <= 60 && parsed.to >= 1 && parsed.to <= 60) {
                        savedRange = parsed;
                        console.log('[MessageBroadcast] 读取已保存的间隔值:', savedRange);
                    }
                }
            } catch (e) {
                console.warn('[MessageBroadcast] 读取保存的间隔值失败:', e);
            }
            
            $slider.ionRangeSlider({
                skin: "round",
                type: "double",
                grid: true,
                min: 1,
                max: 60,
                from: savedRange.from,
                to: savedRange.to,
                hide_min_max: true,
                postfix: " 秒"
            });
            
            console.log('[MessageBroadcast] ✅ 消息间隔滑块初始化完成');
        },

        /**
         * 获取消息间隔范围值
         * @returns {{from: number, to: number}} 滑块的最小和最大值
         */
        getDelayRange: function() {
            const $slider = jQuery('#msgBroadcastDelaySlider');
            if ($slider.length === 0) {
                return { from: 3, to: 10 };
            }
            
            const sliderData = $slider.data('ionRangeSlider');
            if (sliderData) {
                return {
                    from: sliderData.result.from,
                    to: sliderData.result.to
                };
            }
            
            // 默认值
            return { from: 3, to: 10 };
        },

        /**
         * 保存消息间隔滑块的值到本地存储
         */
        saveDelayRange: function() {
            const range = this.getDelayRange();
            try {
                localStorage.setItem('msgBroadcastDelayRange', JSON.stringify(range));
                console.log('[MessageBroadcast] 已保存消息间隔值:', range);
            } catch (e) {
                console.warn('[MessageBroadcast] 保存消息间隔值失败:', e);
            }
        },

        /**
         * 获取随机延迟时间（在滑块范围内）
         * @returns {number} 随机延迟秒数
         */
        getRandomDelay: function() {
            const range = this.getDelayRange();
            return Math.floor(Math.random() * (range.to - range.from + 1)) + range.from;
        },

        /**
         * 初始化联系人选择器
         */
        initializeContactsSelect: async function() {
            if (typeof jQuery === 'undefined' || !jQuery.fn.selectize) {
                console.warn('[MessageBroadcast] Selectize not available');
                return;
            }

            const $select = $('#msgBroadcastContacts');
            if ($select.length === 0) return;

            // 🔧 优化：先获取联系人，再获取群组，合并显示
            console.log('[MessageBroadcast] 📋 获取联系人...');
            // let contacts = await this.getUniqueContacts();
            
            // console.log('[MessageBroadcast] 📋 获取群组...');
            // let groups = await this.getUniqueGroups();
            let [contacts, groups] = await Promise.all([
                this.getUniqueContacts(),
                this.getUniqueGroups()
            ]);
            
            // 为联系人和群组添加类型标识
            contacts = contacts.map(c => ({
                ...c,
                type: 'contact',
                icon: 'mdi-account'
            }));

            console.log("groups:",groups)
            
            groups = groups.filter(g => g.canSend).map(g => ({
                ...g,
                type: 'group',
                icon: 'mdi-account-group'
            }));
            
            // 合并联系人和群组
            let allOptions = [...contacts, ...groups];
            
            console.log('[MessageBroadcast] 📋 合并结果:', {
                联系人数: contacts.length,
                群组数: groups.length,
                总数: allOptions.length
            });

            if (allOptions.length === 0) {
                console.warn('[MessageBroadcast] 没有找到联系人或群组');
                allOptions.push({
                    value: '',
                    text: '没有找到联系人或群组，请刷新页面重试',
                    type: 'empty',
                    icon: 'mdi-alert'
                });
            }

            // 销毁旧的实例（如果存在）
            if ($select[0].selectize) {
                $select[0].selectize.destroy();
            }

            $select.selectize({
                plugins: ['remove_button'],
                delimiter: ',',
                persist: false,
                options: allOptions,
                optgroups: [
                    { value: 'contact', label: '👤 联系人 (' + contacts.length + ')' },
                    { value: 'group', label: '👥 群组 (' + groups.length + ')' }
                ],
                optgroupField: 'type',
                labelField: 'text',
                valueField: 'value',
                searchField: 'text',
                maxItems: null,
                placeholder: '搜索联系人或群组... (共 ' + allOptions.length + ' 个)',
                render: {
                    option: function(item, escape) {
                        const icon = item.type === 'group' ? 'mdi-account-group' : 'mdi-account';
                        const color = item.type === 'group' ? '#25D366' : '#3051d3';
                        return '<div class="option-item custom-option-item">' +
                               '<i class="mdi ' + icon + '" style="color:' + color + ';margin-right:8px;"></i> ' +
                               '<span class="option-text">' + escape(item.text) + '</span>' +
                               '</div>';
                    },
                    item: function(item, escape) {
                        const icon = item.type === 'group' ? 'mdi-account-group' : 'mdi-account';
                        return '<div class="item">' +
                               '<i class="mdi ' + icon + '" style="margin-right:4px;"></i>' +
                               escape(item.text) +
                               '</div>';
                    },
                    optgroup_header: function(data, escape) {
                        return '<div class="optgroup-header">' + escape(data.label) + '</div>';
                    }
                },
                onFocus: function() {
                    this.open();
                },
                onChange: function(values) {
                    if (values && values.length > 0) {
                        console.log('[MessageBroadcast] 📋 选择的收件人:', values.length, '个');
                    }
                    // 更新保存列表按钮显示状态
                    if (window.MessageBroadcastUI && typeof window.MessageBroadcastUI.updateSaveListButtonVisibility === 'function') {
                        window.MessageBroadcastUI.updateSaveListButtonVisibility();
                    }
                },
                openOnFocus: true,
                hideSelected: false,
                duplicates: false,
                maxOptions: 10000 // 🔧 修复显示限制：增加最大渲染选项数（默认是1000），防止联系人过多时群组被截断
            });
            
            console.log('[MessageBroadcast] ✅ 联系人和群组选择器初始化完成');
        },

        /**
         * 初始化群组选择器
         */
        initializeGroupsSelect: async function() {
            if (typeof jQuery === 'undefined' || !jQuery.fn.selectize) {
                console.warn('[MessageBroadcast] Selectize not available');
                return;
            }

            const $select = $('#msgBroadcastGroups');
            if ($select.length === 0) return;

            // 🔧 修复：正确等待异步函数
            let groups = await this.getUniqueGroups();

            groups = groups.filter(g => g.canSend);
            
            console.log('[MessageBroadcast] 📋 initializeGroupsSelect 获取到', groups.length, '个群组');

            if (groups.length === 0) {
                console.warn('[MessageBroadcast] 没有找到群组');
                groups.push({
                    value: '',
                    text: '没有找到群组，请刷新页面重试'
                });
            }

            // 销毁旧的实例（如果存在）
            if ($select[0].selectize) {
                $select[0].selectize.destroy();
            }

            $select.selectize({
                plugins: ['remove_button'],
                delimiter: ',',
                persist: false,
                options: groups,
                labelField: 'text',
                valueField: 'value',
                searchField: 'text',
                maxItems: null,
                placeholder: `点击搜索群组... (共 ${groups.length} 个群组)`,
                render: {
                    option: function(item, escape) {
                        return '<div class="option-item custom-option-item">' +
                               '<i class="mdi mdi-account-group"></i> ' +
                               '<span class="option-text">' + escape(item.text) + '</span>' +
                               '</div>';
                    }
                },
                onFocus: function() {
                    this.open();
                },
                onChange: function(values) {
                    // 🔍 调试：记录选择的群组
                    if (values && values.length > 0) {
                        console.log('[MessageBroadcast] 📋 选择的群组 ID:', values);

                        // 获取 Selectize 实例
                        const selectize = this;

                        // 打印每个选中项的详细信息
                        values.forEach((value, index) => {
                            const option = selectize.options[value];
                            console.log(`[MessageBroadcast] 📋 群组 ${index + 1}:`, {
                                value: value,
                                text: option ? option.text : '未知',
                                原始数据: option
                            });
                        });
                    }
                },
                openOnFocus: true,
                hideSelected: false,
                duplicates: false  // 禁止重复选项
            });
        },

        /**
         * 加载消息模板
         */
        loadTemplates: function() {
            try {
                const templates = MessageBroadcastStorage.getTemplates();
                const $select = $('#msgBroadcastTemplateSelect');
                
                // 清空现有选项（保留默认选项）
                $select.find('option:not(:first)').remove();
                
                // 添加模板选项
                templates.forEach(template => {
                    $select.append(`<option value="${template.id}">${template.name}</option>`);
                });
                
                console.log('[MessageBroadcast] 已加载 ' + templates.length + ' 个模板');
            } catch (error) {
                console.error('[MessageBroadcast] 加载模板失败:', error);
            }
        },
        
        /**
         * 加载联系人群组
         */
        loadContactGroups: function() {
            try {
                const contactGroups = MessageBroadcastStorage.getContactsLists();
                const $select = $('#msgBroadcastContactGroupSelect');
                
                // 清空现有选项（保留默认选项）
                $select.find('option:not(:first)').remove();
                
                // 添加群组选项
                contactGroups.forEach(group => {
                    const count = group.contacts ? group.contacts.length : 0;
                    const countText = getMessageBroadcastText('contactsCount', { count: count });
                    $select.append(`<option value="${group.id}">${group.name} (${countText})</option>`);
                });
                
                console.log('[MessageBroadcast] 已加载 ' + contactGroups.length + ' 个联系人群组');
            } catch (error) {
                console.error('[MessageBroadcast] 加载联系人群组失败:', error);
            }
        },
        
        /**
         * 设置默认定时发送时间（当前时间+5分钟）
         */
        setDefaultScheduleTime: function() {
            try {
                const now = new Date();
                now.setMinutes(now.getMinutes() + 5); // 默认5分钟后
                
                // datetime-local 格式：YYYY-MM-DDTHH:MM
                const year = now.getFullYear();
                const month = String(now.getMonth() + 1).padStart(2, '0');
                const day = String(now.getDate()).padStart(2, '0');
                const hours = String(now.getHours()).padStart(2, '0');
                const minutes = String(now.getMinutes()).padStart(2, '0');
                const datetimeStr = `${year}-${month}-${day}T${hours}:${minutes}`;
                
                $('#msgBroadcastScheduleDatetime').val(datetimeStr);
            } catch (error) {
                console.error('[MessageBroadcast] 设置默认时间失败:', error);
            }
        },

        /**
         * 绑定UI事件
         */
        bindUIEvents: function() {
            console.log('[MessageBroadcast] ========================================');
            console.log('[MessageBroadcast] 🔧 开始绑定UI事件');
            console.log('[MessageBroadcast] ========================================');
            
            const self = this;
            console.log('[MessageBroadcast] 📊 self对象:', self);
            
            // 检查按钮元素是否存在（兼容新旧模板）
            console.log('[MessageBroadcast] 📝 步骤1: 检查保存按钮元素是否存在');
            const $saveTemplateBtn = $('#msgBroadcastSaveTemplate');
            const $saveContactGroupBtn = $('#msgBroadcastSaveContactGroup');
            const $saveMessageBtn = $('#msgBroadcastSaveMessage'); // 新模板的保存消息按钮
            
            console.log('[MessageBroadcast]   - 旧模板保存按钮存在:', $saveTemplateBtn.length > 0);
            console.log('[MessageBroadcast]   - 旧联系人群组保存按钮存在:', $saveContactGroupBtn.length > 0);
            console.log('[MessageBroadcast]   - 新模板保存消息按钮存在:', $saveMessageBtn.length > 0);
            
            // 新模板不需要这些旧按钮，只在旧模板时才报错
            const isNewTemplate = $saveMessageBtn.length > 0;
            if (!isNewTemplate) {
                if ($saveTemplateBtn.length === 0) {
                    console.warn('[MessageBroadcast] ⚠️ 找不到模板保存按钮 #msgBroadcastSaveTemplate（可能使用新模板）');
                }
                if ($saveContactGroupBtn.length === 0) {
                    console.warn('[MessageBroadcast] ⚠️ 找不到联系人群组保存按钮 #msgBroadcastSaveContactGroup（可能使用新模板）');
                }
            }
            
            // Tab页切换事件（先解绑再绑定，防止重复）
            $('#messageTypeTabs a[data-toggle="tab"]').off('click').on('click', function(e) {
                e.preventDefault();
                const targetTab = $(this).attr('href');
                
                // 移除所有active类
                $('#messageTypeTabs .nav-link').removeClass('active');
                $('.tab-pane').removeClass('show active');
                
                // 添加active类到当前Tab
                $(this).addClass('active');
                $(targetTab).addClass('show active');
            });
            
            // 变量插入按钮（仅在文本Tab中）（先解绑再绑定，防止重复）
            $('.insert-variable-btn').off('click').on('click', function() {
                const variable = $(this).data('variable');
                self.insertVariable(variable);
            });
            
            // ========== 模板管理事件 ==========
            
            // 模板选择（先解绑再绑定，防止重复）
            $('#msgBroadcastTemplateSelect').off('change').on('change', function() {
                console.log('[MessageBroadcast] 📋 模板选择事件触发，值:', $(this).val());
                self.loadTemplateContent($(this).val());
            });
            
            // 保存模板（先解绑再绑定，防止重复）
            $('#msgBroadcastSaveTemplate').off('click').on('click', function() {
                console.log('[MessageBroadcast] 💾 保存模板按钮点击');
                console.log('[MessageBroadcast] 📊 按钮元素:', this);
                console.log('[MessageBroadcast] 📊 jQuery对象:', $(this));
                console.log('[MessageBroadcast] 📊 self对象:', self);
                
                try {
                    self.saveTemplate();
                    console.log('[MessageBroadcast] ✅ saveTemplate() 调用完成');
                } catch (error) {
                    console.error('[MessageBroadcast] ❌ saveTemplate() 调用失败:', error);
                }
            });
            
            // 删除模板（先解绑再绑定，防止重复）
            $('#msgBroadcastDeleteTemplate').off('click').on('click', function() {
                console.log('[MessageBroadcast] 🗑️ 删除模板按钮点击');
                self.deleteTemplate();
            });
            
            // ========== 联系人群组管理事件 ==========
            
            // 联系人群组选择（先解绑再绑定，防止重复）
            $('#msgBroadcastContactGroupSelect').off('change').on('change', function() {
                console.log('[MessageBroadcast] 📋 联系人群组选择事件触发，值:', $(this).val());
                self.loadContactGroupContacts($(this).val());
            });
            
            // 保存联系人群组（先解绑再绑定，防止重复）
            $('#msgBroadcastSaveContactGroup').off('click').on('click', function() {
                console.log('[MessageBroadcast] 💾 保存联系人群组按钮点击');
                console.log('[MessageBroadcast] 📊 按钮元素:', this);
                console.log('[MessageBroadcast] 📊 jQuery对象:', $(this));
                console.log('[MessageBroadcast] 📊 self对象:', self);
                
                try {
                    self.saveContactGroup();
                    console.log('[MessageBroadcast] ✅ saveContactGroup() 调用完成');
                } catch (error) {
                    console.error('[MessageBroadcast] ❌ saveContactGroup() 调用失败:', error);
                }
            });
            
            // 删除联系人群组（先解绑再绑定，防止重复）
            $('#msgBroadcastDeleteContactGroup').off('click').on('click', function() {
                console.log('[MessageBroadcast] 🗑️ 删除联系人群组按钮点击');
                self.deleteContactGroup();
            });

            // ========== 联系人列表事件（新模板 - 展开/折叠样式）==========
            
            // 已保存联系人列表展开/折叠
            $('#msgBroadcastSavedContactsToggle').off('click').on('click', function() {
                const $header = $(this);
                const $content = $('#msgBroadcastSavedContactsContent');
                
                $header.toggleClass('expanded');
                $content.toggleClass('show');
            });
            
            // 已保存联系人列表项点击 - 应用列表或删除
            $(document).off('click', '.msg-broadcast-saved-contact-item').on('click', '.msg-broadcast-saved-contact-item', async function(e) {
                if ($(e.target).hasClass('delete-btn') || $(e.target).closest('.delete-btn').length) {
                    // 点击删除按钮
                    const listId = $(this).data('id');
                    self.deleteContactList(listId);
                } else {
                    // 点击列表项 - 应用列表
                    const listId = $(this).data('id');
                    const $item = $(this);
                    
                    // 添加加载状态
                    $item.addClass('loading');
                    $item.find('.mdi-account-group-outline').removeClass('mdi-account-group-outline').addClass('mdi-loading mdi-spin');
                    
                    try {
                        await self.loadContactList(listId);
                    } finally {
                        // 移除加载状态
                        $item.removeClass('loading');
                        $item.find('.mdi-loading').removeClass('mdi-loading mdi-spin').addClass('mdi-account-group-outline');
                    }
                }
            });
            
            // 保存列表按钮
            $('#msgBroadcastSaveListBtn').off('click').on('click', function() {
                self.saveContactListPrompt();
            });
            
            // 清空列表按钮
            $('#msgBroadcastClearListBtn').off('click').on('click', function() {
                self.clearContactSelection();
            });

            // ========== 定时发送事件 ==========
            
            // 定时发送复选框切换 - 控制时间输入框显示/隐藏（旧模板）
            $('#msgBroadcastScheduleEnabled').off('change').on('change', function() {
                const $inputsRow = $('#msgBroadcastScheduleInputs');
                if ($(this).is(':checked')) {
                    $inputsRow.addClass('show');
                    // 设置默认时间为当前时间+5分钟
                    self.setDefaultScheduleTime();
                } else {
                    $inputsRow.removeClass('show');
                }
            });
            
            // 定时发送开关切换 - 已合并到通用 toggle-switch 事件处理中
            
            // ========== 已保存消息事件（新模板）==========
            
            // 已保存消息展开/折叠
            $('#msgBroadcastSavedMessagesToggle').off('click').on('click', function() {
                const $header = $(this);
                const $content = $('#msgBroadcastSavedMessagesContent');
                
                $header.toggleClass('expanded');
                $content.toggleClass('show');
            });
            
            // 保存消息按钮（新模板）
            $('#msgBroadcastSaveMessage').off('click').on('click', function() {
                self.saveMessagePrompt();
            });
            
            // 已保存消息项点击 - 应用消息（支持附件）
            $(document).off('click', '.msg-broadcast-saved-item').on('click', '.msg-broadcast-saved-item', function(e) {
                if ($(e.target).hasClass('delete-btn') || $(e.target).closest('.delete-btn').length) {
                    // 点击删除按钮
                    const id = $(this).data('id');
                    self.deleteSavedMessage(id);
                } else {
                    // 点击消息项 - 应用消息（包括附件）
                    const msgId = $(this).data('id');
                    self.applySavedMessage(msgId);
                }
            });
            
            // 变量插入按钮（新模板）
            $('.msg-broadcast-insert-btn').off('click').on('click', function() {
                const variable = $(this).data('variable');
                if (variable) {
                    self.insertVariable(variable);
                }
            });
            
            // 创建消息变体按钮
            $('#msgBroadcastCreateVariations').off('click').on('click', function() {
                self.showCreateVariationsDialog();
            });
            
            // 表情按钮（新模板）
            $('#msgBroadcastEmojiBtn').off('click').on('click', function(e) {
                e.stopPropagation();
                self.showEmojiPicker(this);
            });
            
            // 选项开关切换（新模板）
            $('.toggle-switch').off('click').on('click', function() {
                const $toggle = $(this);
                const isEnabled = $toggle.data('enabled') === true || $toggle.data('enabled') === 'true';
                const newState = !isEnabled;
                
                $toggle.data('enabled', newState);
                $toggle.toggleClass('active', newState);
                
                // 特殊处理：定时发送开关
                if ($toggle.attr('id') === 'msgBroadcastScheduleToggle') {
                    const $datetimeContainer = $('#msgBroadcastScheduleDatetimeContainer');
                    if (newState) {
                        $datetimeContainer.addClass('show');
                        self.setDefaultScheduleTime();
                    } else {
                        $datetimeContainer.removeClass('show');
                    }
                }
                
                // 特殊处理：媒体上传区域
                if ($toggle.attr('id') === 'msgBroadcastAddMediaToggle') {
                    $('#msgBroadcastMediaSection').toggle(newState);
                }
                
                // 特殊处理：聊天机器人流程选择器
                if ($toggle.attr('id') === 'msgBroadcastSendFunnelToggle') {
                    $('#msgBroadcastFunnelSection').toggle(newState);
                    if (newState) {
                        self.loadChatbotFlows();
                    }
                }
            });
            
            // 聊天机器人流程选择器事件
            $('#msgBroadcastFunnelSelect').off('change').on('change', function() {
                self.onFunnelSelectChange($(this).val());
            });
            
            // 刷新流程列表按钮
            $('#msgBroadcastFunnelRefresh').off('click').on('click', function() {
                self.loadChatbotFlows(true);
            });

            // ========== 其他事件 ==========
            
            // 收件人类型切换 - WA Sender 风格内嵌式面板
            $('input[name="recipientType"]').off('change').on('change', async function() {
                const type = $(this).val();

                if (typeof self.resetRecipientSelectizeState === 'function') {
                    self.resetRecipientSelectizeState();
                }
                
                // 隐藏所有内嵌输入面板
                $('.msg-broadcast-input-panel').hide();
                
                // 根据类型显示对应的面板
                const panelMap = {
                    'contacts': 'recipientSelectContacts',
                    'paste': 'recipientSelectPaste',
                    'excel': 'recipientSelectExcel',
                    'groupMembers': 'recipientSelectGroupMembers',
                    'allContacts': 'recipientSelectAllContacts',
                    'allGroups': 'recipientSelectAllGroups'
                };
                
                const panelId = panelMap[type];
                if (panelId) {
                    $(`#${panelId}`).show();
                }
                
                if (typeof self.resetRecipientSelectizeState === 'function') {
                    self.resetRecipientSelectizeState(type);
                }
                
                // 所有联系人/所有群组：初始化排除选择器
                if (type === 'allContacts') {
                    await self.initExcludeContactsSelector();
                    return;
                }
                
                if (type === 'allGroups') {
                    await self.initExcludeGroupsSelector();
                    return;
                }
                
                // 所有群组和联系人：不需要额外输入
                if (type === 'all') {
                    return;
                }
                
                // Excel文件模式：不需要加载任何联系人数据
                if (type === 'excel' || type === 'paste') {
                    return;
                }
                
                // 联系人/群组模式：按需刷新数据
                if (type === 'contacts' || type === 'groupMembers') {
                    if (typeof window.refreshWUPEContacts === 'function') {
                        try {
                            await window.refreshWUPEContacts();
                            
                            if (type === 'contacts') {
                                self.reloadContactsSelector();
                            } else if (type === 'groupMembers') {
                                // 不重建/不清空数据，只刷新 Selectize 显示与定位
                                self.resetRecipientSelectizeState?.('groupMembers');
                            }
                        } catch (error) {
                            console.error('[MessageBroadcast] 刷新数据失败:', error);
                        }
                    }
                }
            });

            // Excel文件选择 - 更新文件名显示
            $('#msgBroadcastExcelFile').off('change').on('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    $('#msgBroadcastExcelFileName').val(file.name);
                    this.handleExcelFile(file);
                }
            });
            
            // 粘贴号码计数
            $('#msgBroadcastPasteNumbers').off('input').on('input', function() {
                const text = $(this).val().trim();
                const lines = text ? text.split('\n').filter(line => line.trim()).length : 0;
                $('#msgBroadcastPasteCount').text(lines);
            });

            // 下载Excel模板按钮 (支持两个按钮ID)
            $('#msgBroadcastDownloadTemplate, #downloadExcelTemplateBtn').off('click').on('click', () => {
                this.downloadExcelTemplate();
            });

            // 暂停/继续按钮（先解绑再绑定，防止重复）
            $('#msgBroadcastPause').off('click').on('click', function() {
                const isPaused = $(this).data('paused');
                if (isPaused) {
                    // 当前是暂停状态，点击继续发送
                    MessageBroadcastCore.resumeSending();
                } else {
                    // 当前是发送状态，点击暂停
                    MessageBroadcastCore.pauseSending();
                }
            });

            // 停止按钮（先解绑再绑定，防止重复）
            $('#msgBroadcastStop').off('click').on('click', () => {
                // 如果发送已完成，关闭弹窗并清空表单
                if (!MessageBroadcastCore.isSending) {
                    this.cleanup(); // 完全清理，包括清空表单
                    return;
                }
                
                Swal.fire({
                    title: '确认停止',
                    text: '确定要停止发送吗？剩余的消息将不会发送。',
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonColor: '#dc3545',
                    cancelButtonColor: '#6c757d',
                    confirmButtonText: '停止发送',
                    cancelButtonText: '取消'
                }).then((result) => {
                    if (result.isConfirmed) {
                        MessageBroadcastCore.stopSending();
                    }
                });
            });
            
            // 步骤2: 验证事件绑定（安全检查元素是否存在）
            console.log('[MessageBroadcast] 📝 步骤2: 验证事件绑定');
            if ($saveTemplateBtn.length > 0) {
                console.log('[MessageBroadcast]   - 模板保存按钮绑定数:', $._data($saveTemplateBtn[0], 'events')?.click?.length || 0);
            }
            if ($saveContactGroupBtn.length > 0) {
                console.log('[MessageBroadcast]   - 联系人群组保存按钮绑定数:', $._data($saveContactGroupBtn[0], 'events')?.click?.length || 0);
            }
            if ($saveMessageBtn.length > 0) {
                console.log('[MessageBroadcast]   - 新模板保存消息按钮绑定数:', $._data($saveMessageBtn[0], 'events')?.click?.length || 0);
            }
            
            console.log('[MessageBroadcast] ========================================');
            console.log('[MessageBroadcast] ✅ UI事件绑定完成');
            console.log('[MessageBroadcast] ========================================');
        },
        
        /**
         * 重新加载联系人选择器
         */
        reloadContactsSelector: function() {
            const $select = $('#msgBroadcastContacts');
            if ($select.length === 0 || !$select[0].selectize) return;

            const selectize = $select[0].selectize;

            try {
                // 不重建/不清空数据，只刷新显示与定位
                selectize.refreshState?.();
                selectize.refreshOptions?.(false);

                if (selectize.isOpen) {
                    selectize.positionDropdown?.();
                }
            } catch (e) {
            }
        },
        
        /**
         * 重新加载群组选择器
         */
        reloadGroupsSelector: async function() {
            const $select = $('#msgBroadcastGroups');
            if ($select.length === 0 || !$select[0].selectize) {
                console.warn('[MessageBroadcast] 群组选择器不存在或未初始化');
                return;
            }
            
            // 清空现有选项
            const selectize = $select[0].selectize;
            selectize.clearOptions();
            
            // 清除缓存，强制重新获取
            this.groupsCache = null;
            
            // 使用统一的获取函数
            const groups = await this.getUniqueGroups();
            groups = groups.filter(g => g.canSend);
            console.log('[MessageBroadcast] 📋 reloadGroupsSelector 获取到', groups.length, '个群组');
            
            // 添加新选项
            groups.forEach(group => {
                selectize.addOption(group);
            });
            
            // 更新 placeholder
            selectize.settings.placeholder = `点击搜索群组... (共 ${groups.length} 个群组)`;
            selectize.updatePlaceholder();
            
            selectize.refreshOptions(false);
        },

        /**
         * 初始化排除联系人选择器
         */
        initExcludeContactsSelector: async function() {
            const $select = $('#msgBroadcastExcludeContacts');
            if ($select.length === 0) return;
            
            // 如果已经初始化，只刷新数据
            if ($select[0].selectize) {
                const selectize = $select[0].selectize;
                selectize.clearOptions();
                
                const contacts = await this.getUniqueContacts();
                contacts.forEach(contact => {
                    selectize.addOption(contact);
                });
                selectize.refreshOptions(false);
                return;
            }
            
            // 首次初始化
            const contacts = await this.getUniqueContacts();
            
            $select.selectize({
                plugins: ['remove_button'],
                options: contacts,
                valueField: 'value',
                labelField: 'text',
                searchField: ['text', 'value'],
                maxItems: null,
                placeholder: '选择要排除的联系人...',
                render: {
                    option: function(item, escape) {
                        return `<div class="option">${escape(item.text)}</div>`;
                    },
                    item: function(item, escape) {
                        return `<div class="item">${escape(item.text)}</div>`;
                    }
                }
            });
            
            console.log('[MessageBroadcast] ✅ 排除联系人选择器初始化完成，共', contacts.length, '个联系人');
        },

        /**
         * 初始化排除群组选择器
         */
        initExcludeGroupsSelector: async function() {
            const $select = $('#msgBroadcastExcludeGroups');
            if ($select.length === 0) return;
            
            // 如果已经初始化，只刷新数据
            if ($select[0].selectize) {
                const selectize = $select[0].selectize;
                selectize.clearOptions();
                
                let groups = await this.getUniqueGroups();
                groups = groups.filter(g => g.canSend);
                groups.forEach(group => {
                    selectize.addOption(group);
                });
                selectize.refreshOptions(false);
                return;
            }
            
            // 首次初始化
            let groups = await this.getUniqueGroups();
            groups = groups.filter(g => g.canSend);
            $select.selectize({
                plugins: ['remove_button'],
                options: groups,
                valueField: 'value',
                labelField: 'text',
                searchField: ['text', 'value'],
                maxItems: null,
                placeholder: '选择要排除的群组...',
                render: {
                    option: function(item, escape) {
                        return `<div class="option">${escape(item.text)}</div>`;
                    },
                    item: function(item, escape) {
                        return `<div class="item">${escape(item.text)}</div>`;
                    }
                }
            });
            
            console.log('[MessageBroadcast] ✅ 排除群组选择器初始化完成，共', groups.length, '个群组');
        },

        /**
         * 插入变量到文本框
         * @param {string} variable - 变量名
         */
        insertVariable: function(variable) {
            const textarea = document.getElementById('msgBroadcastText');
            if (!textarea) return;

            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const text = textarea.value;

            textarea.value = text.substring(0, start) + variable + text.substring(end);
            textarea.selectionStart = textarea.selectionEnd = start + variable.length;
            textarea.focus();
        },
        
        /**
         * 显示表情选择器
         * @param {HTMLElement} triggerBtn - 触发按钮元素
         */
        showEmojiPicker: function(triggerBtn) {
            const self = this;
            
            // 如果已存在表情选择器，先移除
            const existingPicker = document.getElementById('msgBroadcastEmojiPicker');
            if (existingPicker) {
                existingPicker.remove();
                return; // 点击按钮切换显示/隐藏
            }
            
            // 常用表情列表
            const emojis = [
                // 笑脸
                '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '😊',
                '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙', '🥲', '😋',
                '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐',
                // 手势
                '👍', '👎', '👌', '✌️', '🤞', '🤟', '🤘', '🤙', '👋', '🤚',
                '🖐️', '✋', '🖖', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '💪',
                // 心形
                '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔',
                '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '♥️',
                // 庆祝
                '🎉', '🎊', '🎈', '🎁', '🎀', '🏆', '🥇', '🥈', '🥉', '🏅',
                // 其他常用
                '✅', '❌', '⭐', '🌟', '💯', '🔥', '💥', '✨', '🎯', '💡',
                '📌', '📍', '🔔', '🔕', '💬', '💭', '🗨️', '📢', '📣', '🔊'
            ];
            
            // 创建表情选择器
            const picker = document.createElement('div');
            picker.id = 'msgBroadcastEmojiPicker';
            picker.className = 'msg-broadcast-emoji-picker';
            picker.innerHTML = `
                <div class="emoji-picker-header">
                    <span>选择表情</span>
                    <button type="button" class="emoji-picker-close">&times;</button>
                </div>
                <div class="emoji-picker-grid">
                    ${emojis.map(emoji => `<span class="emoji-item" data-emoji="${emoji}">${emoji}</span>`).join('')}
                </div>
            `;
            
            // 添加样式
            if (!document.getElementById('msgBroadcastEmojiPickerStyles')) {
                const style = document.createElement('style');
                style.id = 'msgBroadcastEmojiPickerStyles';
                style.textContent = `
                    .msg-broadcast-emoji-picker {
                        position: absolute;
                        top: 100%;
                        left: 0;
                        width: 320px;
                        max-height: 280px;
                        background: #fff;
                        border: 1px solid #e0e0e0;
                        border-radius: 12px;
                        box-shadow: 0 4px 20px rgba(0,0,0,0.15);
                        z-index: 10000;
                        overflow: hidden;
                        margin-top: 8px;
                    }
                    .emoji-picker-header {
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        padding: 10px 14px;
                        background: #f5f5f5;
                        border-bottom: 1px solid #e0e0e0;
                        font-weight: 500;
                        font-size: 13px;
                        color: #333;
                    }
                    .emoji-picker-close {
                        background: none;
                        border: none;
                        font-size: 20px;
                        cursor: pointer;
                        color: #666;
                        padding: 0;
                        line-height: 1;
                    }
                    .emoji-picker-close:hover {
                        color: #333;
                    }
                    .emoji-picker-grid {
                        display: grid;
                        grid-template-columns: repeat(10, 1fr);
                        gap: 2px;
                        padding: 10px;
                        max-height: 220px;
                        overflow-y: auto;
                    }
                    .emoji-item {
                        font-size: 22px;
                        padding: 6px;
                        cursor: pointer;
                        text-align: center;
                        border-radius: 6px;
                        transition: background 0.15s;
                    }
                    .emoji-item:hover {
                        background: #e8f4fd;
                    }
                `;
                document.head.appendChild(style);
            }
            
            // 定位到按钮附近
            const btnRect = triggerBtn.getBoundingClientRect();
            const textarea = document.getElementById('msgBroadcastText');
            const textareaWrapper = textarea ? textarea.closest('.msg-broadcast-textarea-wrapper') : null;
            
            if (textareaWrapper) {
                textareaWrapper.style.position = 'relative';
                textareaWrapper.appendChild(picker);
            } else {
                document.body.appendChild(picker);
                picker.style.position = 'fixed';
                picker.style.left = btnRect.left + 'px';
                picker.style.top = (btnRect.top - picker.offsetHeight - 8) + 'px';
            }
            
            // 绑定表情点击事件
            picker.querySelectorAll('.emoji-item').forEach(item => {
                item.addEventListener('click', function() {
                    const emoji = this.dataset.emoji;
                    self.insertVariable(emoji);
                    picker.remove();
                });
            });
            
            // 关闭按钮
            picker.querySelector('.emoji-picker-close').addEventListener('click', () => {
                picker.remove();
            });
            
            // 点击外部关闭
            setTimeout(() => {
                const closeOnClickOutside = (e) => {
                    if (!picker.contains(e.target) && e.target !== triggerBtn && !triggerBtn.contains(e.target)) {
                        picker.remove();
                        document.removeEventListener('click', closeOnClickOutside);
                    }
                };
                document.addEventListener('click', closeOnClickOutside);
            }, 100);
        },
        
        /**
         * 显示创建消息变体对话框
         * 参考 WhatsAppNew 的设计风格 - 简洁直观的弹窗
         * Spintax 语法: {选项1|选项2|选项3}
         */
        showCreateVariationsDialog: function() {
            const self = this;
            const textarea = document.getElementById('msgBroadcastText');
            const currentText = textarea ? textarea.value : '';
            
            // 检查是否已经包含变体语法
            const hasVariants = /{[^{}]+\|[^{}]+}/.test(currentText);
            
            // 如果已有变体语法，提示用户
            if (hasVariants && currentText.trim()) {
                const totalCount = self.calculateVariationCount(currentText);
                toastr.info(`当前消息已包含变体语法，共 ${totalCount} 种组合`);
                return;
            }
            
            // 使用 toastr 显示加载提示（不用弹窗，避免 z-index 问题）
            toastr.info('正在生成消息变体...', '', { timeOut: 1500 });
            
            // 短暂延迟后生成变体并填充到输入框
            setTimeout(() => {
                let resultText;
                
                if (!currentText.trim()) {
                    // 没有消息内容，插入示例模板
                    resultText = '{你好|嗨|哈喽} %nc，最近{怎么样|还好吗|忙吗}？';
                } else {
                    // 有消息内容，自动添加变体语法
                    resultText = self.autoGenerateVariants(currentText);
                }
                
                // 直接保存到输入框
                if (textarea) {
                    textarea.value = resultText;
                    textarea.focus();
                }
                
                // 显示成功提示
                const totalCount = self.calculateVariationCount(resultText);
                toastr.success(`已生成消息变体，共 ${totalCount} 种组合`);
            }, 500);
        },
        
        /**
         * 自动为文本生成变体语法
         * @param {string} text - 原始文本
         * @returns {string} 带变体语法的文本
         */
        autoGenerateVariants: function(text) {
            // 常用问候语替换
            const greetings = {
                '你好': '{你好|嗨|哈喽|您好}',
                '嗨': '{嗨|你好|哈喽}',
                '哈喽': '{哈喽|你好|嗨}',
                'hi': '{hi|hello|hey}',
                'hello': '{hello|hi|hey}',
                'Hey': '{Hey|Hi|Hello}'
            };
            
            // 常用结尾替换
            const endings = {
                '？': '{？|?|~}',
                '！': '{！|!|~}',
                '。': '{。|~|}'
            };
            
            // 常用词汇替换
            const commonWords = {
                '怎么样': '{怎么样|还好吗|忙吗|咋样}',
                '最近': '{最近|近来|这段时间}',
                '谢谢': '{谢谢|感谢|多谢}',
                '好的': '{好的|好|OK|没问题}'
            };
            
            let result = text;
            
            // 应用问候语替换
            for (const [word, replacement] of Object.entries(greetings)) {
                if (result.includes(word) && !result.includes('{' + word)) {
                    result = result.replace(new RegExp(word, 'g'), replacement);
                    break; // 只替换一个问候语
                }
            }
            
            // 应用常用词汇替换
            for (const [word, replacement] of Object.entries(commonWords)) {
                if (result.includes(word) && !result.includes('{' + word)) {
                    result = result.replace(word, replacement);
                }
            }
            
            // 如果没有任何变体被添加，添加一个简单的前缀变体
            if (!/{[^{}]+\|[^{}]+}/.test(result)) {
                result = '{' + result.charAt(0) + '|' + result.charAt(0) + ' }' + result.substring(1);
                // 或者添加一个更有意义的变体
                result = '{|嗯，}' + text;
            }
            
            return result;
        },
        
        
        /**
         * 计算消息变体的可能数量
         * @param {string} text - 包含 Spintax 语法的文本
         * @returns {number} 可能的变体数量
         */
        calculateVariationCount: function(text) {
            const matches = text.match(/{[^{}]+}/g) || [];
            let count = 1;
            for (const match of matches) {
                const options = match.slice(1, -1).split('|').length;
                count *= options;
            }
            return count;
        },
        
        /**
         * 预览消息变体效果
         * 参考 WhatsAppNew 的设计风格
         */
        previewMessageVariations: function() {
            const self = this;
            const textarea = document.getElementById('msgBroadcastText');
            const text = textarea ? textarea.value : '';
            
            if (!text.trim()) {
                toastr.warning('请先输入消息内容');
                return;
            }
            
            // 检查是否包含变体语法
            if (!/{[^{}]+\|[^{}]+}/.test(text)) {
                toastr.info('当前消息不包含变体语法，将按原样发送');
                return;
            }
            
            // 生成多个变体预览
            const variations = [];
            const maxPreviews = 8;
            
            for (let i = 0; i < maxPreviews; i++) {
                variations.push(self.processSpintax(text));
            }
            
            // 去重
            const uniqueVariations = [...new Set(variations)];
            const totalCount = self.calculateVariationCount(text);
            
            Swal.fire({
                html: `
                    <div class="msg-variant-preview-new">
                        <div class="preview-header">
                            <div class="preview-title"><i class="mdi mdi-eye"></i> 变体预览</div>
                            <div class="preview-count-badge">共 <strong>${totalCount.toLocaleString()}</strong> 种可能</div>
                        </div>
                        
                        <div class="preview-original">
                            <div class="preview-original-label">原始消息:</div>
                            <div class="preview-original-text">${text}</div>
                        </div>
                        
                        <div class="preview-list-container">
                            <div class="preview-list-label">随机生成的变体示例:</div>
                            <div class="preview-list">
                                ${uniqueVariations.map((v, i) => `
                                    <div class="preview-item">
                                        <span class="preview-bullet">•</span>
                                        <span class="preview-text">${v}</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                        
                        <div class="preview-footer">
                            <i class="mdi mdi-information-outline"></i>
                            每次发送时会随机选择一个变体，确保消息多样性
                        </div>
                    </div>
                    <style>
                        .msg-variant-preview-new { text-align: left; }
                        .preview-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px solid #e5e7eb; }
                        .preview-title { font-size: 18px; font-weight: 600; color: #1f2937; display: flex; align-items: center; gap: 8px; }
                        .preview-title i { color: #25D366; }
                        .preview-count-badge { background: linear-gradient(135deg, #25D366, #128C7E); color: white; padding: 6px 12px; border-radius: 20px; font-size: 13px; }
                        .preview-original { background: #f8fafc; border-radius: 8px; padding: 12px; margin-bottom: 15px; border-left: 3px solid #25D366; }
                        .preview-original-label { color: #6b7280; font-size: 12px; margin-bottom: 5px; }
                        .preview-original-text { font-family: monospace; font-size: 13px; color: #374151; word-break: break-word; }
                        .preview-list-container { margin-bottom: 15px; }
                        .preview-list-label { color: #6b7280; font-size: 12px; margin-bottom: 8px; }
                        .preview-list { max-height: 200px; overflow-y: auto; background: #fafafa; border-radius: 8px; padding: 10px; }
                        .preview-item { display: flex; align-items: flex-start; padding: 8px 10px; background: white; border-radius: 6px; margin-bottom: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.05); }
                        .preview-item:last-child { margin-bottom: 0; }
                        .preview-bullet { color: #25D366; font-weight: bold; margin-right: 10px; font-size: 16px; }
                        .preview-text { flex: 1; word-break: break-word; color: #374151; font-size: 13px; line-height: 1.5; }
                        .preview-footer { text-align: center; color: #9ca3af; font-size: 12px; padding-top: 10px; border-top: 1px dashed #e5e7eb; display: flex; align-items: center; justify-content: center; gap: 5px; }
                        .swal2-popup { border-radius: 16px !important; }
                        .swal2-close { color: #9ca3af !important; }
                    </style>
                `,
                showCloseButton: true,
                showConfirmButton: true,
                confirmButtonText: '确定',
                confirmButtonColor: '#25D366',
                width: 520,
                padding: '20px'
            });
        },
        
        /**
         * 处理 Spintax 语法，随机选择变体
         * @param {string} text - 包含 Spintax 语法的文本
         * @returns {string} 处理后的文本
         */
        processSpintax: function(text) {
            const regex = /{([^{}]+)}/g;
            return text.replace(regex, (match, group) => {
                const options = group.split('|');
                const randomIndex = Math.floor(Math.random() * options.length);
                return options[randomIndex];
            });
        },
        
        /**
         * 加载聊天机器人流程列表
         * @param {boolean} forceRefresh - 是否强制刷新
         */
        loadChatbotFlows: async function(forceRefresh = false) {
            const $select = $('#msgBroadcastFunnelSelect');
            const $nodeCount = $('#msgBroadcastFunnelNodeCount');
            const $status = $('#msgBroadcastFunnelStatus');
            
            if ($select.length === 0) return;
            
            // 显示加载状态
            $select.html('<option value="">-- 加载中... --</option>');
            $status.text('正在加载...').removeClass('active');
            
            try {
                // 检查 chatbotFlowStorage 是否可用
                if (!window.chatbotFlowStorage) {
                    console.warn('[MessageBroadcast] chatbotFlowStorage 不可用');
                    $select.html('<option value="">-- 流程模块未加载 --</option>');
                    $status.text('请先打开聊天机器人流程模块');
                    return;
                }
                
                // 加载流程数据
                const result = await window.chatbotFlowStorage.loadFlow();
                
                if (result.success && result.data && result.data.drawflow) {
                    const flowData = result.data;
                    const nodes = flowData.drawflow?.drawflow?.Home?.data || {};
                    const nodeCount = Object.keys(nodes).length;
                    
                    // 检查是否有有效的流程（至少有开始节点）
                    const hasStartNode = Object.values(nodes).some(n => n.name === 'start');
                    
                    if (nodeCount > 0 && hasStartNode) {
                        // 存储流程数据供发送时使用
                        this.selectedFlowData = flowData;
                        
                        // 更新选择器
                        $select.html(`
                            <option value="">-- 请选择流程 --</option>
                            <option value="current" data-nodes="${nodeCount}">当前保存的流程 (${nodeCount} 个节点)</option>
                        `);
                        
                        $nodeCount.text(nodeCount);
                        $status.text('流程已加载').addClass('active');
                        
                        console.log('[MessageBroadcast] ✅ 聊天机器人流程已加载，节点数:', nodeCount);
                    } else {
                        $select.html('<option value="">-- 没有可用的流程 --</option>');
                        $nodeCount.text('0');
                        $status.text('请先在聊天机器人流程模块中创建流程');
                        this.selectedFlowData = null;
                    }
                } else {
                    $select.html('<option value="">-- 没有保存的流程 --</option>');
                    $nodeCount.text('0');
                    $status.text('请先创建并保存流程');
                    this.selectedFlowData = null;
                }
                
            } catch (error) {
                console.error('[MessageBroadcast] 加载流程失败:', error);
                $select.html('<option value="">-- 加载失败 --</option>');
                $status.text('加载失败: ' + error.message);
                this.selectedFlowData = null;
            }
        },
        
        /**
         * 流程选择变化处理
         * @param {string} value - 选择的值
         */
        onFunnelSelectChange: function(value) {
            const $status = $('#msgBroadcastFunnelStatus');
            
            if (value === 'current' && this.selectedFlowData) {
                $status.text('已选择流程，发送时将激活').addClass('active');
            } else {
                $status.text('未选择流程').removeClass('active');
            }
        },
        
        /**
         * 检查是否启用了聊天机器人流程发送
         * @returns {boolean}
         */
        isFunnelEnabled: function() {
            const $toggle = $('#msgBroadcastSendFunnelToggle');
            const isEnabled = $toggle.data('enabled') === true || $toggle.data('enabled') === 'true';
            const selectedFlow = $('#msgBroadcastFunnelSelect').val();
            
            return isEnabled && selectedFlow === 'current' && this.selectedFlowData;
        },
        
        /**
         * 检查是否启用了@所有群成员功能
         * @returns {boolean}
         */
        isMentionAllEnabled: function() {
            const $toggle = $('#msgBroadcastMentionAllToggle');
            return $toggle.data('enabled') === true || $toggle.data('enabled') === 'true';
        },
        
        /**
         * 为联系人激活聊天机器人流程
         * @param {string} chatId - 联系人ID
         */
        activateFunnelForContact: function(chatId) {
            if (!this.selectedFlowData || !window.chatbotFlowCore) {
                console.warn('[MessageBroadcast] 无法激活流程：数据或核心模块不可用');
                return false;
            }
            
            try {
                // 确保流程核心已加载数据
                if (!window.chatbotFlowCore.flowData) {
                    window.chatbotFlowCore.flowData = this.selectedFlowData;
                    window.chatbotFlowCore.isActive = true;
                }
                
                // 为该联系人创建初始状态，使其进入流程
                const startNode = window.chatbotFlowCore.findStartNode();
                if (startNode) {
                    window.chatbotFlowCore.userStates.set(chatId, {
                        currentNode: startNode,
                        data: {},
                        history: [],
                        activatedBy: 'message-broadcast',
                        activatedAt: Date.now()
                    });
                    
                    console.log('[MessageBroadcast] ✅ 已为联系人激活流程:', chatId);
                    return true;
                }
                
                return false;
            } catch (error) {
                console.error('[MessageBroadcast] 激活流程失败:', error);
                return false;
            }
        },
        
        /**
         * 保存消息提示框（新模板用）
         * 使用自定义弹窗，避免 Swal 在扩展上下文中的问题
         */
        saveMessagePrompt: function() {
            const self = this;
            const content = $('#msgBroadcastText').val() || '';
            const hasFile = !!this.selectedFile;
            
            // 检查是否有内容可保存（文本或文件）
            if (!content.trim() && !hasFile) {
                toastr.warning('请先输入消息内容或上传附件');
                return;
            }
            
            // 显示附件信息
            let fileInfo = '';
            if (hasFile) {
                fileInfo = `<div class="msg-broadcast-save-file-info">
                    <i class="mdi mdi-attachment"></i>
                    <span>附件: ${this.selectedFile.name}</span>
                </div>`;
            }
            
            // 创建自定义输入弹窗
            const modalHtml = `
                <div class="msg-broadcast-input-modal-overlay" id="msgBroadcastSaveModal">
                    <div class="msg-broadcast-input-modal">
                        <div class="msg-broadcast-input-modal-header">
                            <span>保存消息</span>
                            <button type="button" class="msg-broadcast-input-modal-close" id="msgBroadcastSaveModalClose">&times;</button>
                        </div>
                        <div class="msg-broadcast-input-modal-body">
                            <label>请输入消息名称</label>
                            <input type="text" id="msgBroadcastSaveNameInput" placeholder="例如：问候语" maxlength="50">
                            ${fileInfo}
                        </div>
                        <div class="msg-broadcast-input-modal-footer">
                            <button type="button" class="msg-broadcast-input-modal-btn cancel" id="msgBroadcastSaveModalCancel">取消</button>
                            <button type="button" class="msg-broadcast-input-modal-btn confirm" id="msgBroadcastSaveModalConfirm">保存</button>
                        </div>
                    </div>
                </div>
            `;
            
            // 添加到页面
            $('body').append(modalHtml);
            
            // 聚焦输入框
            setTimeout(() => {
                $('#msgBroadcastSaveNameInput').focus();
            }, 100);
            
            // 绑定事件
            $('#msgBroadcastSaveModalConfirm').on('click', async function() {
                const name = $('#msgBroadcastSaveNameInput').val().trim();
                if (!name) {
                    toastr.warning('请输入消息名称');
                    return;
                }
                await self.saveSavedMessage(name, content, self.selectedFile);
                $('#msgBroadcastSaveModal').remove();
            });
            
            $('#msgBroadcastSaveModalCancel, #msgBroadcastSaveModalClose').on('click', function() {
                $('#msgBroadcastSaveModal').remove();
            });
            
            // 点击遮罩关闭
            $('#msgBroadcastSaveModal').on('click', function(e) {
                if (e.target === this) {
                    $(this).remove();
                }
            });
            
            // 回车确认
            $('#msgBroadcastSaveNameInput').on('keypress', function(e) {
                if (e.which === 13) {
                    $('#msgBroadcastSaveModalConfirm').click();
                }
            });
        },
        
        /**
         * 将文件转换为 Base64
         */
        fileToBase64: function(file) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
        },
        
        /**
         * 将 Base64 转换回文件
         */
        base64ToFile: function(base64, filename, mimeType) {
            const arr = base64.split(',');
            const bstr = atob(arr[1]);
            let n = bstr.length;
            const u8arr = new Uint8Array(n);
            while (n--) {
                u8arr[n] = bstr.charCodeAt(n);
            }
            return new File([u8arr], filename, { type: mimeType });
        },
        
        /**
         * 获取当前用户ID
         */
        getCurrentUserId: function() {
            // 从全局变量获取 WhatsApp 号码
            if (typeof mEandMe !== 'undefined' && mEandMe !== null && mEandMe.user && mEandMe.user !== '0000000000') {
                return mEandMe.user;
            }
            // 备用：使用设备ID
            let deviceId = localStorage.getItem('device_id');
            if (!deviceId) {
                deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                localStorage.setItem('device_id', deviceId);
            }
            return deviceId;
        },
        
        /**
         * 加载当前用户信息并显示在底部
         */
        loadCurrentUserInfo: function() {
            try {
                let userName = '用户';
                let userPhone = '';
                
                // 从全局变量获取用户信息
                if (typeof mEandMe !== 'undefined' && mEandMe !== null) {
                    // 获取手机号
                    if (mEandMe.user && mEandMe.user !== '0000000000') {
                        userPhone = '+' + mEandMe.user;
                    }
                    // 获取用户名（pushname）
                    if (mEandMe.pushname) {
                        userName = mEandMe.pushname;
                    }
                }
                
                // 更新 UI
                const $userName = $('#msgBroadcastUserName');
                const $userPhone = $('#msgBroadcastUserPhone');
                
                if ($userName.length > 0) {
                    $userName.text(userName);
                }
                if ($userPhone.length > 0) {
                    $userPhone.text(userPhone);
                }
                
                console.log('[MessageBroadcast] 用户信息已加载:', userName, userPhone);
            } catch (error) {
                console.error('[MessageBroadcast] 加载用户信息失败:', error);
            }
        },
        
        /**
         * 保存消息到数据库（支持附件）
         */
        saveSavedMessage: async function(name, content, file) {
            try {
                const userId = this.getCurrentUserId();
                if (!userId) {
                    toastr.error('无法获取用户ID');
                    return;
                }
                
                const messageData = {
                    user_id: userId,
                    name: name,
                    content: content || ''
                };
                
                // 如果有附件，转换为 Base64 保存
                if (file) {
                    try {
                        const base64 = await this.fileToBase64(file);
                        messageData.file_name = file.name;
                        messageData.file_type = file.type;
                        messageData.file_size = file.size;
                        messageData.file_data = base64;
                        console.log('[MessageBroadcast] 附件已转换为 Base64，大小:', (base64.length / 1024).toFixed(2), 'KB');
                    } catch (fileError) {
                        console.error('[MessageBroadcast] 转换附件失败:', fileError);
                        toastr.warning('附件保存失败，仅保存文本内容');
                    }
                }
                
                // 尝试调用 API 保存
                let apiSuccess = false;
                try {
                    const apiUrl = window.API_CONFIG?.endpoints?.savedMessages?.create() || 
                        `${window.API_CONFIG?.baseURL || 'https://test-whatsapp.traneasy.com.cn'}/saved-messages`;
                    
                    const response = await fetch(apiUrl, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(messageData)
                    });
                    
                    const result = await response.json();
                    
                    if (result.success) {
                        await this.renderSavedMessages();
                        const fileNote = file ? ' (含附件)' : '';
                        toastr.success('消息已保存: ' + name + fileNote);
                        apiSuccess = true;
                        
                        // 🔧 通知快捷消息面板刷新
                        window.dispatchEvent(new CustomEvent('messageBroadcast:savedMessagesUpdated'));
                    } else {
                        console.warn('[MessageBroadcast] API返回失败，回退到本地存储:', result.message);
                    }
                } catch (apiError) {
                    console.warn('[MessageBroadcast] API保存失败，回退到本地存储:', apiError.message);
                }
                
                // API 成功则返回
                if (apiSuccess) return;
                
                // API 失败时回退到 localStorage
                const localMessage = {
                    id: 'msg_' + Date.now(),
                    name: name,
                    content: content,
                    createdAt: new Date().toISOString()
                };
                
                if (messageData.file_data) {
                    localMessage.file = {
                        name: messageData.file_name,
                        type: messageData.file_type,
                        size: messageData.file_size,
                        data: messageData.file_data
                    };
                }
                
                const messages = this.getLocalSavedMessages();
                messages.push(localMessage);
                localStorage.setItem('msgBroadcastSavedMessages', JSON.stringify(messages));
                
                await this.renderSavedMessages();
                const fileNote = file ? ' (含附件)' : '';
                toastr.success('消息已保存(本地): ' + name + fileNote);
                
                // 🔧 通知快捷消息面板刷新
                window.dispatchEvent(new CustomEvent('messageBroadcast:savedMessagesUpdated'));
            } catch (error) {
                console.error('[MessageBroadcast] 保存消息失败:', error);
                toastr.error('保存失败: ' + error.message);
            }
        },
        
        /**
         * 删除已保存消息（使用自定义确认弹窗）
         */
        deleteSavedMessage: function(id) {
            const self = this;
            
            // 创建自定义确认弹窗
            const modalHtml = `
                <div class="msg-broadcast-input-modal-overlay" id="msgBroadcastDeleteModal">
                    <div class="msg-broadcast-input-modal">
                        <div class="msg-broadcast-input-modal-header">
                            <span>确认删除</span>
                            <button type="button" class="msg-broadcast-input-modal-close" id="msgBroadcastDeleteModalClose">&times;</button>
                        </div>
                        <div class="msg-broadcast-input-modal-body">
                            <p style="margin:0;color:#666;">确定要删除这条消息吗？</p>
                        </div>
                        <div class="msg-broadcast-input-modal-footer">
                            <button type="button" class="msg-broadcast-input-modal-btn cancel" id="msgBroadcastDeleteModalCancel">取消</button>
                            <button type="button" class="msg-broadcast-input-modal-btn confirm" style="background:#dc3545;" id="msgBroadcastDeleteModalConfirm">删除</button>
                        </div>
                    </div>
                </div>
            `;
            
            $('body').append(modalHtml);
            
            $('#msgBroadcastDeleteModalConfirm').on('click', async function() {
                try {
                    // 检查是否是本地消息（id 以 'msg_' 开头）
                    const isLocalMessage = String(id).startsWith('msg_');
                    
                    if (isLocalMessage) {
                        // 从本地存储删除
                        let messages = self.getLocalSavedMessages();
                        messages = messages.filter(m => m.id !== id);
                        localStorage.setItem('msgBroadcastSavedMessages', JSON.stringify(messages));
                        await self.renderSavedMessages();
                        toastr.success('消息已删除');
                        
                        // 🔧 通知快捷消息面板刷新
                        window.dispatchEvent(new CustomEvent('messageBroadcast:savedMessagesUpdated'));
                    } else {
                        // 尝试从 API 删除
                        const userId = self.getCurrentUserId();
                        const apiUrl = window.API_CONFIG?.endpoints?.savedMessages?.delete(id, userId) || 
                            `${window.API_CONFIG?.baseURL || 'https://test-whatsapp.traneasy.com.cn'}/saved-messages/${id}?user_id=${userId}`;
                        
                        const response = await fetch(apiUrl, {
                            method: 'DELETE',
                            headers: {
                                'Content-Type': 'application/json'
                            }
                        });
                        
                        const result = await response.json();
                        
                        if (result.success) {
                            await self.renderSavedMessages();
                            toastr.success('消息已删除');
                            
                            // 🔧 通知快捷消息面板刷新
                            window.dispatchEvent(new CustomEvent('messageBroadcast:savedMessagesUpdated'));
                        } else {
                            throw new Error(result.message || '删除失败');
                        }
                    }
                } catch (error) {
                    console.error('[MessageBroadcast] 删除消息失败:', error);
                    toastr.error('删除失败: ' + error.message);
                }
                $('#msgBroadcastDeleteModal').remove();
            });
            
            $('#msgBroadcastDeleteModalCancel, #msgBroadcastDeleteModalClose').on('click', function() {
                $('#msgBroadcastDeleteModal').remove();
            });
            
            $('#msgBroadcastDeleteModal').on('click', function(e) {
                if (e.target === this) {
                    $(this).remove();
                }
            });
        },
        
        /**
         * 获取本地存储的消息列表
         */
        getLocalSavedMessages: function() {
            try {
                const data = localStorage.getItem('msgBroadcastSavedMessages');
                return data ? JSON.parse(data) : [];
            } catch (error) {
                console.error('[MessageBroadcast] 获取本地消息失败:', error);
                return [];
            }
        },
        
        /**
         * 获取已保存消息列表（优先从数据库，失败则从本地）
         */
        getSavedMessages: async function() {
            try {
                const userId = this.getCurrentUserId();
                if (!userId) {
                    console.warn('[MessageBroadcast] 无法获取用户ID，使用本地存储');
                    return this.getLocalSavedMessages();
                }
                
                const apiUrl = window.API_CONFIG?.endpoints?.savedMessages?.list(userId) || 
                    `${window.API_CONFIG?.baseURL || 'https://test-whatsapp.traneasy.com.cn'}/saved-messages?user_id=${userId}`;
                
                const response = await fetch(apiUrl, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json'
                    }
                });
                
                const result = await response.json();
                
                if (result.success && result.data) {
                    // 合并 API 数据和本地数据
                    const apiMessages = result.data.map(msg => ({
                        ...msg,
                        source: 'api'
                    }));
                    const localMessages = this.getLocalSavedMessages().map(msg => ({
                        ...msg,
                        source: 'local'
                    }));
                    return [...apiMessages, ...localMessages];
                }
            } catch (error) {
                console.warn('[MessageBroadcast] API获取失败，使用本地存储:', error.message);
            }
            
            // API 失败时返回本地数据
            return this.getLocalSavedMessages();
        },
        
        /**
         * 渲染已保存消息列表（从数据库获取）
         */
        renderSavedMessages: async function() {
            const $list = $('#msgBroadcastSavedList');
            const $count = $('#msgBroadcastSavedCount');
            
            if ($list.length === 0) return;
            
            // 显示加载状态
            $list.html('<div style="color:#666;font-size:12px;padding:8px;">加载中...</div>');
            
            const messages = await this.getSavedMessages();
            
            // 更新数量徽章
            if ($count.length > 0) {
                $count.text(messages.length);
            }
            
            // 渲染消息列表
            if (messages.length === 0) {
                $list.html('<div style="color:#666;font-size:12px;padding:8px;">暂无已保存消息</div>');
            } else {
                let html = '';
                messages.forEach(msg => {
                    // 检查是否有附件（API返回 has_file 或 file_name）
                    const hasFile = msg.has_file || msg.file_name;
                    const fileIcon = hasFile ? '<i class="mdi mdi-attachment" title="含附件"></i>' : '';
                    
                    html += `
                        <div class="msg-broadcast-saved-item" data-id="${msg.id}" data-content="${encodeURIComponent(msg.content || '')}">
                            <i class="mdi mdi-message-text"></i>
                            <span class="msg-name">${msg.name}</span>
                            ${fileIcon}
                            <i class="mdi mdi-delete delete-btn" title="删除"></i>
                        </div>
                    `;
                });
                $list.html(html);
            }
        },
        
        /**
         * 应用已保存的消息（包括附件，支持本地和API两种来源）
         */
        applySavedMessage: async function(msgId) {
            try {
                let msg = null;
                
                // 检查是否是本地消息（id 以 'msg_' 开头）
                const isLocalMessage = String(msgId).startsWith('msg_');
                
                if (isLocalMessage) {
                    // 从本地存储获取
                    const localMessages = this.getLocalSavedMessages();
                    msg = localMessages.find(m => m.id === msgId);
                    if (msg && msg.file) {
                        // 转换本地格式为统一格式
                        msg.file_data = msg.file.data;
                        msg.file_name = msg.file.name;
                        msg.file_type = msg.file.type;
                    }
                } else {
                    // 从 API 获取
                    try {
                        const userId = this.getCurrentUserId();
                        const apiUrl = window.API_CONFIG?.endpoints?.savedMessages?.get(msgId, userId) || 
                            `${window.API_CONFIG?.baseURL || 'https://test-whatsapp.traneasy.com.cn'}/saved-messages/${msgId}?user_id=${userId}`;
                        
                        const response = await fetch(apiUrl, {
                            method: 'GET',
                            headers: {
                                'Content-Type': 'application/json'
                            }
                        });
                        
                        const result = await response.json();
                        
                        if (result.success && result.data) {
                            msg = result.data;
                        }
                    } catch (apiError) {
                        console.warn('[MessageBroadcast] API获取消息失败:', apiError.message);
                    }
                }
                
                if (!msg) {
                    toastr.error('消息不存在');
                    return;
                }
            
            // 应用文本内容
            if (msg.content) {
                $('#msgBroadcastText').val(msg.content);
            }
            
            // 应用附件（API返回 file_data 而不是 file.data）
            if (msg.file_data) {
                try {
                    // 将 Base64 转换回文件
                    const file = this.base64ToFile(msg.file_data, msg.file_name, msg.file_type);
                    this.selectedFile = file;
                    
                    // 开启媒体上传开关
                    const $mediaToggle = $('#msgBroadcastAddMediaToggle');
                    if ($mediaToggle.length > 0 && $mediaToggle.data('enabled') !== true) {
                        $mediaToggle.data('enabled', true);
                        $mediaToggle.addClass('active');
                        $('#msgBroadcastMediaSection').show();
                    }
                    
                    // 更新 Dropzone 显示
                    if (this.dropzone) {
                        this.dropzone.removeAllFiles(true);
                        // 模拟添加文件到 Dropzone
                        const mockFile = { name: file.name, size: file.size, type: file.type };
                        this.dropzone.emit('addedfile', mockFile);
                        
                        // 如果是图片，显示预览
                        if (msg.file_type && msg.file_type.startsWith('image/')) {
                            this.dropzone.emit('thumbnail', mockFile, msg.file_data);
                        }
                        
                        this.dropzone.emit('complete', mockFile);
                        this.dropzone.files.push(mockFile);
                    }
                    
                    toastr.success('消息和附件已应用');
                } catch (error) {
                    console.error('[MessageBroadcast] 恢复附件失败:', error);
                    toastr.warning('文本已应用，但附件恢复失败');
                }
            } else {
                toastr.success('消息已应用');
            }
            } catch (error) {
                console.error('[MessageBroadcast] 应用消息失败:', error);
                toastr.error('应用消息失败');
            }
        },
        
        /**
         * 加载模板内容
         * @param {string} templateId - 模板ID
         */
        loadTemplateContent: function(templateId) {
            if (!templateId) return;
            
            try {
                const templates = MessageBroadcastStorage.getTemplates();
                const template = templates.find(t => t.id === templateId);
                
                if (template) {
                    $('#msgBroadcastText').val(template.content || '');
                    toastr.success('模板已加载: ' + template.name);
                } else {
                    toastr.error('模板不存在');
                }
            } catch (error) {
                console.error('[MessageBroadcast] 加载模板内容失败:', error);
                toastr.error('加载模板失败');
            }
        },
        
        /**
         * 保存模板
         */
        saveTemplate: function() {
            console.log('[MessageBroadcast] ========================================');
            console.log('[MessageBroadcast] 🚀 开始保存模板流程（直接输入框版本）');
            console.log('[MessageBroadcast] ========================================');
            
            // 步骤1: 获取消息文本
            console.log('[MessageBroadcast] 📝 步骤1: 获取消息文本');
            const $textarea = $('#msgBroadcastText');
            console.log('[MessageBroadcast]   - textarea元素存在:', $textarea.length > 0);
            
            if ($textarea.length === 0) {
                console.error('[MessageBroadcast] ❌ 错误: 找不到消息文本框 #msgBroadcastText');
                toastr.error('找不到消息文本框');
                return;
            }
            
            const message = $textarea.val();
            const trimmedMessage = message ? message.trim() : '';
            console.log('[MessageBroadcast]   - 消息内容:', trimmedMessage);
            console.log('[MessageBroadcast]   - 消息长度:', trimmedMessage.length);
            
            // 步骤2: 验证消息内容
            console.log('[MessageBroadcast] 📝 步骤2: 验证消息内容');
            if (!trimmedMessage) {
                console.warn('[MessageBroadcast] ⚠️ 验证失败: 消息内容为空');
                toastr.warning('请输入消息内容');
                return;
            }
            console.log('[MessageBroadcast] ✅ 验证通过: 消息内容有效');
            
            // 步骤3: 获取模板名称（从输入框）
            console.log('[MessageBroadcast] 📝 步骤3: 获取模板名称');
            const $templateNameInput = $('#msgBroadcastTemplateName');
            console.log('[MessageBroadcast]   - 模板名称输入框存在:', $templateNameInput.length > 0);
            
            if ($templateNameInput.length === 0) {
                console.error('[MessageBroadcast] ❌ 错误: 找不到模板名称输入框 #msgBroadcastTemplateName');
                toastr.error('找不到模板名称输入框');
                return;
            }
            
            const templateName = $templateNameInput.val();
            const trimmedTemplateName = templateName ? templateName.trim() : '';
            console.log('[MessageBroadcast]   - 模板名称:', trimmedTemplateName);
            console.log('[MessageBroadcast]   - 模板名称长度:', trimmedTemplateName.length);
            
            // 步骤4: 验证模板名称
            console.log('[MessageBroadcast] 📝 步骤4: 验证模板名称');
            if (!trimmedTemplateName) {
                console.warn('[MessageBroadcast] ⚠️ 验证失败: 模板名称为空');
                toastr.warning('请输入模板名称');
                // 高亮输入框
                $templateNameInput.focus();
                $templateNameInput.addClass('is-invalid');
                setTimeout(() => $templateNameInput.removeClass('is-invalid'), 2000);
                return;
            }
            console.log('[MessageBroadcast] ✅ 验证通过: 模板名称有效');
            
            // 步骤5: 检查存储模块
            console.log('[MessageBroadcast] 📝 步骤5: 检查存储模块');
            if (typeof MessageBroadcastStorage === 'undefined') {
                console.error('[MessageBroadcast] ❌ 错误: MessageBroadcastStorage未加载');
                toastr.error('存储模块未加载');
                return;
            }
            
            // 步骤6: 构建模板对象
            console.log('[MessageBroadcast] 📝 步骤6: 构建模板对象');
            const template = {
                name: trimmedTemplateName,
                content: trimmedMessage,
                timestamp: Date.now()
            };
            console.log('[MessageBroadcast]   - 模板对象:', template);
            
            // 步骤7: 保存到存储
            console.log('[MessageBroadcast] 📝 步骤7: 保存到存储');
            try {
                const savedTemplate = MessageBroadcastStorage.saveTemplate(template);
                console.log('[MessageBroadcast]   - 保存结果:', savedTemplate);
                
                if (savedTemplate) {
                    console.log('[MessageBroadcast] ✅ 模板保存成功，ID:', savedTemplate.id);
                    
                    // 步骤8: 重新加载模板列表
                    console.log('[MessageBroadcast] 📝 步骤8: 重新加载模板列表');
                    this.loadTemplates();
                    
                    // 步骤9: 清空输入框
                    console.log('[MessageBroadcast] 📝 步骤9: 清空模板名称输入框');
                    $templateNameInput.val('');
                    
                    // 步骤10: 显示成功消息
                    console.log('[MessageBroadcast] 📝 步骤10: 显示成功提示');
                    toastr.success(getMessageBroadcastText('templateSaved') + trimmedTemplateName);
                    
                    console.log('[MessageBroadcast] ========================================');
                    console.log('[MessageBroadcast] ✅ 模板保存流程完成');
                    console.log('[MessageBroadcast] ========================================');
                } else {
                    console.error('[MessageBroadcast] ❌ 保存失败: saveTemplate返回null');
                    toastr.error(getMessageBroadcastText('templateSaveFailed'));
                }
            } catch (error) {
                console.error('[MessageBroadcast] ❌ 保存异常:', error);
                console.error('[MessageBroadcast]   - 错误消息:', error.message);
                console.error('[MessageBroadcast]   - 错误堆栈:', error.stack);
                toastr.error(getMessageBroadcastText('templateSaveFailed') + ': ' + error.message);
            }
        },
        
        /**
         * 删除模板
         */
        deleteTemplate: function() {
            const templateId = $('#msgBroadcastTemplateSelect').val();
            
            if (!templateId) {
                toastr.warning('请先选择要删除的模板');
                return;
            }
            
            Swal.fire({
                title: '确认删除',
                text: '确定要删除这个模板吗？',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: '删除',
                cancelButtonText: '取消',
                confirmButtonColor: '#d33'
            }).then((result) => {
                if (result.isConfirmed) {
                    MessageBroadcastStorage.deleteTemplate(templateId);
                    this.loadTemplates();
                    $('#msgBroadcastTemplateSelect').val('');
                    toastr.success('模板已删除');
                }
            });
        },
        
        /**
         * 加载联系人群组的联系人
         * @param {string} groupId - 群组ID
         */
        loadContactGroupContacts: async function(groupId) {
            if (!groupId) return;
            
            try {
                const contactGroups = MessageBroadcastStorage.getContactsLists();
                const group = contactGroups.find(g => g.id === groupId);
                
                if (group && group.contacts) {
                    // 获取当前选择的收件人类型
                    const recipientType = $('input[name="recipientType"]:checked').val();
                    
                    if (recipientType === 'contacts') {
                        // 加载到联系人选择器
                        const $select = $('#msgBroadcastContacts');
                        if ($select.length > 0 && $select[0].selectize) {
                            const selectize = $select[0].selectize;
                            selectize.clear();
                            
                            // 🔧 修复：确保联系人选项已加载
                            const existingOptions = Object.keys(selectize.options);
                            if (existingOptions.length === 0) {
                                console.log('[MessageBroadcast] ⚠️ selectize选项为空，先加载联系人数据...');
                                const contacts = await this.getUniqueContacts();
                                contacts.forEach(contact => {
                                    selectize.addOption(contact);
                                });
                                selectize.refreshOptions(false);
                            }
                            
                            let addedCount = 0;
                            group.contacts.forEach(contactId => {
                                if (selectize.options[contactId]) {
                                    selectize.addItem(contactId, true);
                                    addedCount++;
                                }
                            });
                            
                            const countText = getMessageBroadcastText('contactsCount', { count: addedCount });
                            if (addedCount < group.contacts.length) {
                                toastr.warning(`已加载联系人群组: ${group.name} (${addedCount}/${group.contacts.length}个)`);
                            } else {
                                toastr.success('已加载联系人群组: ' + group.name + ' (' + countText + ')');
                            }
                        }
                    } else if (recipientType === 'groups') {
                        // 加载到群组选择器
                        const $select = $('#msgBroadcastGroups');
                        if ($select.length > 0 && $select[0].selectize) {
                            const selectize = $select[0].selectize;
                            selectize.clear();
                            
                            // 🔧 修复：确保群组选项已加载
                            const existingOptions = Object.keys(selectize.options);
                            if (existingOptions.length === 0) {
                                console.log('[MessageBroadcast] ⚠️ 群组selectize选项为空，先加载群组数据...');
                                let groups = await this.getUniqueGroups();
                                groups = groups.filter(g => g.canSend);
                                groups.forEach(grp => {
                                    selectize.addOption(grp);
                                });
                                selectize.refreshOptions(false);
                            }
                            
                            let addedCount = 0;
                            group.contacts.forEach(contactId => {
                                if (selectize.options[contactId]) {
                                    selectize.addItem(contactId, true);
                                    addedCount++;
                                }
                            });
                            
                            const countText = getMessageBroadcastText('contactsCount', { count: addedCount });
                            if (addedCount < group.contacts.length) {
                                toastr.warning(`已加载群组: ${group.name} (${addedCount}/${group.contacts.length}个)`);
                            } else {
                                toastr.success('已加载群组: ' + group.name + ' (' + countText + ')');
                            }
                        }
                    }
                } else {
                    toastr.error('联系人群组不存在');
                }
            } catch (error) {
                console.error('[MessageBroadcast] 加载联系人群组失败:', error);
                toastr.error('加载联系人群组失败');
            }
        },
        
        /**
         * 保存联系人群组
         */
        saveContactGroup: function() {
            console.log('[MessageBroadcast] ========================================');
            console.log('[MessageBroadcast] 🚀 开始保存联系人群组流程（直接输入框版本）');
            console.log('[MessageBroadcast] ========================================');
            
            // 步骤1: 获取收件人类型
            console.log('[MessageBroadcast] 📝 步骤1: 获取收件人类型');
            const $recipientTypeRadio = $('input[name="recipientType"]:checked');
            console.log('[MessageBroadcast]   - 选中的radio元素数量:', $recipientTypeRadio.length);
            
            if ($recipientTypeRadio.length === 0) {
                console.error('[MessageBroadcast] ❌ 错误: 未找到选中的收件人类型');
                toastr.error('无法确定收件人类型');
                return;
            }
            
            const recipientType = $recipientTypeRadio.val();
            console.log('[MessageBroadcast]   - 收件人类型:', recipientType);
            
            // 步骤2: 根据类型获取选中的联系人
            console.log('[MessageBroadcast] 📝 步骤2: 获取选中的联系人');
            let selectedContacts = [];
            
            if (recipientType === 'contacts') {
                console.log('[MessageBroadcast]   - 从联系人选择器获取');
                const $contactsSelect = $('#msgBroadcastContacts');
                console.log('[MessageBroadcast]   - 联系人选择器存在:', $contactsSelect.length > 0);
                
                if ($contactsSelect.length > 0) {
                    selectedContacts = $contactsSelect.val() || [];
                    console.log('[MessageBroadcast]   - 选中的联系人数量:', selectedContacts.length);
                } else {
                    console.error('[MessageBroadcast] ❌ 错误: 找不到联系人选择器 #msgBroadcastContacts');
                }
            } else if (recipientType === 'groups') {
                console.log('[MessageBroadcast]   - 从群组选择器获取');
                const $groupsSelect = $('#msgBroadcastGroups');
                console.log('[MessageBroadcast]   - 群组选择器存在:', $groupsSelect.length > 0);
                
                if ($groupsSelect.length > 0) {
                    selectedContacts = $groupsSelect.val() || [];
                    console.log('[MessageBroadcast]   - 选中的群组数量:', selectedContacts.length);
                } else {
                    console.error('[MessageBroadcast] ❌ 错误: 找不到群组选择器 #msgBroadcastGroups');
                }
            } else {
                console.warn('[MessageBroadcast] ⚠️ 无效的收件人类型:', recipientType);
                toastr.warning('请切换到联系人或群组模式');
                return;
            }
            
            // 步骤3: 验证选中的联系人
            console.log('[MessageBroadcast] 📝 步骤3: 验证选中的联系人');
            console.log('[MessageBroadcast]   - 选中数量:', selectedContacts.length);
            
            if (selectedContacts.length === 0) {
                console.warn('[MessageBroadcast] ⚠️ 验证失败: 未选择任何联系人或群组');
                toastr.warning('请先选择联系人或群组');
                return;
            }
            console.log('[MessageBroadcast] ✅ 验证通过: 已选择', selectedContacts.length, '个联系人/群组');
            
            // 步骤4: 获取群组名称（从输入框）
            console.log('[MessageBroadcast] 📝 步骤4: 获取群组名称');
            const $groupNameInput = $('#msgBroadcastContactGroupName');
            console.log('[MessageBroadcast]   - 群组名称输入框存在:', $groupNameInput.length > 0);
            
            if ($groupNameInput.length === 0) {
                console.error('[MessageBroadcast] ❌ 错误: 找不到群组名称输入框 #msgBroadcastContactGroupName');
                toastr.error('找不到群组名称输入框');
                return;
            }
            
            const groupName = $groupNameInput.val();
            const trimmedGroupName = groupName ? groupName.trim() : '';
            console.log('[MessageBroadcast]   - 群组名称:', trimmedGroupName);
            console.log('[MessageBroadcast]   - 群组名称长度:', trimmedGroupName.length);
            
            // 步骤5: 验证群组名称
            console.log('[MessageBroadcast] 📝 步骤5: 验证群组名称');
            if (!trimmedGroupName) {
                console.warn('[MessageBroadcast] ⚠️ 验证失败: 群组名称为空');
                toastr.warning('请输入群组名称');
                // 高亮输入框
                $groupNameInput.focus();
                $groupNameInput.addClass('is-invalid');
                setTimeout(() => $groupNameInput.removeClass('is-invalid'), 2000);
                return;
            }
            console.log('[MessageBroadcast] ✅ 验证通过: 群组名称有效');
            
            // 步骤6: 检查存储模块
            console.log('[MessageBroadcast] 📝 步骤6: 检查存储模块');
            if (typeof MessageBroadcastStorage === 'undefined') {
                console.error('[MessageBroadcast] ❌ 错误: MessageBroadcastStorage未加载');
                toastr.error('存储模块未加载');
                return;
            }
            
            // 步骤7: 保存到存储
            console.log('[MessageBroadcast] 📝 步骤7: 保存到存储');
            try {
                const savedList = MessageBroadcastStorage.saveContactsList(trimmedGroupName, selectedContacts);
                console.log('[MessageBroadcast]   - 保存结果:', savedList);
                
                if (savedList) {
                    console.log('[MessageBroadcast] ✅ 联系人群组保存成功，ID:', savedList.id);
                    
                    // 步骤8: 重新加载联系人群组列表
                    console.log('[MessageBroadcast] 📝 步骤8: 重新加载联系人群组列表');
                    this.loadContactGroups();
                    
                    // 步骤9: 清空输入框
                    console.log('[MessageBroadcast] 📝 步骤9: 清空群组名称输入框');
                    $groupNameInput.val('');
                    
                    // 步骤10: 显示成功消息
                    console.log('[MessageBroadcast] 📝 步骤10: 显示成功提示');
                    const successMsg = '联系人群组已保存: ' + trimmedGroupName + ' (' + selectedContacts.length + '个)';
                    toastr.success(successMsg);
                    
                    console.log('[MessageBroadcast] ========================================');
                    console.log('[MessageBroadcast] ✅ 联系人群组保存流程完成');
                    console.log('[MessageBroadcast] ========================================');
                } else {
                    console.error('[MessageBroadcast] ❌ 保存失败: saveContactsList返回null');
                    toastr.error('保存联系人群组失败');
                }
            } catch (error) {
                console.error('[MessageBroadcast] ❌ 保存异常:', error);
                console.error('[MessageBroadcast]   - 错误消息:', error.message);
                console.error('[MessageBroadcast]   - 错误堆栈:', error.stack);
                toastr.error('保存联系人群组时发生错误: ' + error.message);
            }
        },
        
        /**
         * 删除联系人群组
         */
        deleteContactGroup: function() {
            const groupId = $('#msgBroadcastContactGroupSelect').val();
            
            if (!groupId) {
                toastr.warning('请先选择要删除的联系人群组');
                return;
            }
            
            Swal.fire({
                title: '确认删除',
                text: '确定要删除这个联系人群组吗？',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: '删除',
                cancelButtonText: '取消',
                confirmButtonColor: '#d33'
            }).then((result) => {
                if (result.isConfirmed) {
                    MessageBroadcastStorage.deleteContactsList(groupId);
                    this.loadContactGroups();
                    $('#msgBroadcastContactGroupSelect').val('');
                    toastr.success('联系人群组已删除');
                }
            });
        },

        /**
         * 渲染已保存的联系人列表（展开/折叠样式）
         */
        loadContactListSelector: function() {
            try {
                const contactLists = MessageBroadcastStorage.getContactsLists();
                const $list = $('#msgBroadcastSavedContactsList');
                const $count = $('#msgBroadcastSavedContactsCount');
                
                if ($list.length === 0) return;
                
                // 更新数量
                if ($count.length > 0) {
                    $count.text(contactLists.length);
                }
                
                // 清空现有列表
                $list.empty();
                
                if (contactLists.length === 0) {
                    $list.html('<div class="msg-broadcast-empty-tip">暂无已保存的列表</div>');
                    return;
                }
                
                // 渲染列表项
                contactLists.forEach(list => {
                    const count = list.contacts ? list.contacts.length : 0;
                    const itemHtml = `
                        <div class="msg-broadcast-saved-contact-item" data-id="${list.id}">
                            <i class="mdi mdi-account-group-outline"></i>
                            <span class="list-name">${list.name}</span>
                            <span class="contact-count">(${count})</span>
                            <i class="mdi mdi-delete delete-btn" title="删除"></i>
                        </div>
                    `;
                    $list.append(itemHtml);
                });
                
                console.log('[MessageBroadcast] 已渲染 ' + contactLists.length + ' 个联系人列表');
            } catch (error) {
                console.error('[MessageBroadcast] 渲染联系人列表失败:', error);
            }
        },
        
        /**
         * 加载选中的联系人列表到选择器
         */
        loadContactList: async function(listId) {
            try {
                const contactLists = MessageBroadcastStorage.getContactsLists();
                const list = contactLists.find(l => l.id === listId);
                
                if (!list || !list.contacts) {
                    toastr.warning('未找到该联系人列表');
                    return;
                }
                
                const $contactsSelect = $('#msgBroadcastContacts');
                if ($contactsSelect.length === 0 || !$contactsSelect[0].selectize) {
                    toastr.error('联系人选择器未初始化');
                    return;
                }
                
                const selectize = $contactsSelect[0].selectize;
                
                // 清空当前选择
                selectize.clear();
                
                // 🔧 修复：确保联系人选项已加载
                // 检查selectize中是否有选项，如果没有则先加载联系人数据
                const existingOptions = Object.keys(selectize.options);
                console.log('[MessageBroadcast] 📋 当前selectize选项数量:', existingOptions.length);
                
                if (existingOptions.length === 0) {
                    console.log('[MessageBroadcast] ⚠️ selectize选项为空，先加载联系人数据...');
                    // 获取联系人数据
                    const contacts = await this.getUniqueContacts();
                    console.log('[MessageBroadcast] 📋 获取到联系人数量:', contacts.length);
                    
                    // 添加到selectize选项
                    contacts.forEach(contact => {
                        selectize.addOption(contact);
                    });
                    selectize.refreshOptions(false);
                    console.log('[MessageBroadcast] ✅ 联系人选项已加载');
                }
                
                // 统计成功添加的联系人数量
                let addedCount = 0;
                let notFoundCount = 0;
                const notFoundIds = [];
                
                // 添加列表中的联系人
                list.contacts.forEach(contactId => {
                    // 🔧 检查联系人是否在选项中
                    if (selectize.options[contactId]) {
                        selectize.addItem(contactId, true);
                        addedCount++;
                    } else {
                        notFoundCount++;
                        if (notFoundIds.length < 5) {
                            notFoundIds.push(contactId);
                        }
                        console.warn('[MessageBroadcast] ⚠️ 联系人不在选项中:', contactId);
                    }
                });
                
                // 显示加载结果
                if (notFoundCount > 0) {
                    console.log('[MessageBroadcast] ⚠️ 未找到的联系人ID:', notFoundIds);
                    toastr.warning(`已加载列表: ${list.name} (${addedCount}/${list.contacts.length}个，${notFoundCount}个联系人未找到)`);
                } else {
                    toastr.success(`已加载列表: ${list.name} (${list.contacts.length}个)`);
                }
                
                // 更新保存按钮显示状态
                this.updateSaveListButtonVisibility();
                
            } catch (error) {
                console.error('[MessageBroadcast] 加载联系人列表失败:', error);
                toastr.error('加载联系人列表失败');
            }
        },
        
        /**
         * 删除联系人列表
         */
        deleteContactList: function(listId) {
            if (!listId) {
                toastr.warning('请先选择要删除的列表');
                return;
            }
            
            const contactLists = MessageBroadcastStorage.getContactsLists();
            const list = contactLists.find(l => l.id === listId);
            const listName = list ? list.name : '未知列表';
            
            Swal.fire({
                title: '确认删除',
                text: `确定要删除列表 "${listName}" 吗？`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: '删除',
                cancelButtonText: '取消',
                confirmButtonColor: '#d33'
            }).then((result) => {
                if (result.isConfirmed) {
                    MessageBroadcastStorage.deleteContactsList(listId);
                    this.loadContactListSelector();
                    toastr.success('列表已删除');
                }
            });
        },
        
        /**
         * 保存联系人列表（弹窗输入名称）
         * 使用自定义弹窗，与保存消息风格一致
         */
        saveContactListPrompt: function() {
            const self = this;
            const $contactsSelect = $('#msgBroadcastContacts');
            if ($contactsSelect.length === 0 || !$contactsSelect[0].selectize) {
                toastr.error('联系人选择器未初始化');
                return;
            }
            
            const selectedContacts = $contactsSelect.val() || [];
            
            if (selectedContacts.length === 0) {
                toastr.warning('请先选择联系人或群组');
                return;
            }
            
            // 创建自定义输入弹窗
            const modalHtml = `
                <div class="msg-broadcast-input-modal-overlay" id="msgBroadcastSaveListModal">
                    <div class="msg-broadcast-input-modal">
                        <div class="msg-broadcast-input-modal-header">
                            <span>保存联系人列表</span>
                            <button type="button" class="msg-broadcast-input-modal-close" id="msgBroadcastSaveListModalClose">&times;</button>
                        </div>
                        <div class="msg-broadcast-input-modal-body">
                            <label>请输入列表名称</label>
                            <input type="text" id="msgBroadcastSaveListNameInput" placeholder="例如：重要客户、VIP群组" maxlength="50">
                            <div class="msg-broadcast-save-list-info">
                                <i class="mdi mdi-account-group"></i>
                                <span>已选择 ${selectedContacts.length} 个联系人/群组</span>
                            </div>
                        </div>
                        <div class="msg-broadcast-input-modal-footer">
                            <button type="button" class="msg-broadcast-input-modal-btn cancel" id="msgBroadcastSaveListModalCancel">取消</button>
                            <button type="button" class="msg-broadcast-input-modal-btn confirm" id="msgBroadcastSaveListModalConfirm">保存</button>
                        </div>
                    </div>
                </div>
            `;
            
            // 添加到页面
            $('body').append(modalHtml);
            
            // 聚焦输入框
            setTimeout(() => {
                $('#msgBroadcastSaveListNameInput').focus();
            }, 100);
            
            // 绑定事件
            $('#msgBroadcastSaveListModalConfirm').on('click', function() {
                const listName = $('#msgBroadcastSaveListNameInput').val().trim();
                if (!listName) {
                    toastr.warning('请输入列表名称');
                    return;
                }
                
                const savedList = MessageBroadcastStorage.saveContactsList(listName, selectedContacts);
                
                if (savedList) {
                    self.loadContactListSelector();
                    toastr.success(`列表已保存: ${listName} (${selectedContacts.length}个)`);
                } else {
                    toastr.error('保存列表失败');
                }
                
                $('#msgBroadcastSaveListModal').remove();
            });
            
            $('#msgBroadcastSaveListModalCancel, #msgBroadcastSaveListModalClose').on('click', function() {
                $('#msgBroadcastSaveListModal').remove();
            });
            
            // 点击遮罩关闭
            $('#msgBroadcastSaveListModal').on('click', function(e) {
                if (e.target === this) {
                    $(this).remove();
                }
            });
            
            // 回车确认
            $('#msgBroadcastSaveListNameInput').on('keypress', function(e) {
                if (e.which === 13) {
                    $('#msgBroadcastSaveListModalConfirm').click();
                }
            });
        },
        
        /**
         * 清空联系人选择
         */
        clearContactSelection: function() {
            const $contactsSelect = $('#msgBroadcastContacts');
            if ($contactsSelect.length === 0 || !$contactsSelect[0].selectize) {
                return;
            }
            
            $contactsSelect[0].selectize.clear();
            this.updateSaveListButtonVisibility();
            toastr.info('已清空选择');
        },
        
        /**
         * 更新保存列表按钮的显示状态
         * 选择 >= 2 个时显示保存按钮
         */
        updateSaveListButtonVisibility: function() {
            const $contactsSelect = $('#msgBroadcastContacts');
            const $saveListRow = $('#msgBroadcastSaveListRow');
            
            if ($contactsSelect.length === 0 || $saveListRow.length === 0) return;
            
            const selectedCount = ($contactsSelect.val() || []).length;
            
            if (selectedCount >= 2) {
                $saveListRow.show();
            } else {
                $saveListRow.hide();
            }
        },

        /**
         * 显示上次发送记录 - 使用自定义模态框
         */
        showLastSendResults: function() {
            const results = MessageBroadcastCore.getLastSendResults();
            
            // 移除已存在的记录弹窗
            const existingModal = document.getElementById('msgBroadcastResultsModal');
            if (existingModal) {
                existingModal.remove();
            }

            // 构建内容
            let contentHTML = '';
            
            if (!results || !results.results || results.results.length === 0) {
                contentHTML = `
                    <div style="text-align: center; padding: 40px 20px;">
                        <i class="mdi mdi-information-outline" style="font-size: 48px; color: #6c757d;"></i>
                        <p style="margin-top: 16px; color: #6c757d; font-size: 14px;">${getMessageBroadcastText('noLastResults')}</p>
                    </div>
                `;
            } else {
                // 格式化时间
                const sendTime = new Date(results.timestamp).toLocaleString('zh-CN', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit'
                });

                // 构建表格行
                let rowsHTML = '';
                results.results.forEach((item, index) => {
                    const isSuccess = item.status === 'success';
                    const statusBg = isSuccess ? '#d4edda' : '#f8d7da';
                    const statusColor = isSuccess ? '#155724' : '#721c24';
                    const statusText = isSuccess ? getMessageBroadcastText('statusSuccess') : getMessageBroadcastText('statusFailed');
                    const statusIcon = isSuccess ? '✓' : '✗';
                    const rowBg = index % 2 === 0 ? '#ffffff' : '#f8f9fa';
                    
                    rowsHTML += `
                        <tr style="background: ${rowBg};">
                            <td style="padding: 10px 12px; border-bottom: 1px solid #e9ecef;">${item.name || '-'}</td>
                            <td style="padding: 10px 12px; border-bottom: 1px solid #e9ecef; font-family: monospace;">${item.number || '-'}</td>
                            <td style="padding: 10px 12px; border-bottom: 1px solid #e9ecef; text-align: center;">
                                <span style="display: inline-block; padding: 4px 10px; border-radius: 12px; background: ${statusBg}; color: ${statusColor}; font-weight: 600; font-size: 12px;">
                                    ${statusIcon} ${statusText}
                                </span>
                                ${item.error ? `<div style="margin-top: 4px; font-size: 11px; color: #6c757d;">${item.error}</div>` : ''}
                            </td>
                        </tr>
                    `;
                });

                contentHTML = `
                    <!-- 统计信息卡片 -->
                    <div style="display: flex; gap: 12px; margin-bottom: 16px;">
                        <div style="flex: 1; padding: 12px 16px; background: linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%); border-radius: 10px; border-left: 4px solid #28a745;">
                            <div style="font-size: 12px; color: #2e7d32; margin-bottom: 4px;">发送成功</div>
                            <div style="font-size: 24px; font-weight: bold; color: #28a745;">${results.successCount}</div>
                        </div>
                        <div style="flex: 1; padding: 12px 16px; background: linear-gradient(135deg, #ffebee 0%, #ffcdd2 100%); border-radius: 10px; border-left: 4px solid #dc3545;">
                            <div style="font-size: 12px; color: #c62828; margin-bottom: 4px;">发送失败</div>
                            <div style="font-size: 24px; font-weight: bold; color: #dc3545;">${results.failedCount}</div>
                        </div>
                    </div>
                    
                    <!-- 发送时间 -->
                    <div style="margin-bottom: 12px; padding: 8px 12px; background: #f8f9fa; border-radius: 6px; font-size: 13px; color: #6c757d;">
                        <i class="mdi mdi-clock-outline"></i> ${getMessageBroadcastText('sendTime')}: <strong style="color: #495057;">${sendTime}</strong>
                    </div>
                    
                    <!-- 表格 -->
                    <div style="max-height: 280px; overflow-y: auto; border-radius: 8px; border: 1px solid #e9ecef;">
                        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                            <thead>
                                <tr style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; position: sticky; top: 0;">
                                    <th style="padding: 10px 12px; text-align: left; font-weight: 500;">${getMessageBroadcastText('contactName')}</th>
                                    <th style="padding: 10px 12px; text-align: left; font-weight: 500;">${getMessageBroadcastText('phoneNumber')}</th>
                                    <th style="padding: 10px 12px; text-align: center; font-weight: 500;">${getMessageBroadcastText('sendStatus')}</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHTML}</tbody>
                        </table>
                    </div>
                `;
            }

            // 创建自定义模态框
            const modalHTML = `
                <div id="msgBroadcastResultsModal" style="
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.6);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 99999999;
                    animation: fadeIn 0.2s ease;
                ">
                    <div style="
                        background: #fff;
                        border-radius: 12px;
                        width: 90%;
                        max-width: 550px;
                        max-height: 80vh;
                        display: flex;
                        flex-direction: column;
                        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                        animation: slideUp 0.3s ease;
                    ">
                        <!-- 头部 -->
                        <div style="
                            padding: 16px 20px;
                            border-bottom: 1px solid #e9ecef;
                            display: flex;
                            align-items: center;
                            justify-content: space-between;
                        ">
                            <div style="display: flex; align-items: center; gap: 10px; font-size: 16px; font-weight: 600; color: #2c3e50;">
                                <i class="mdi mdi-history" style="color: #667eea; font-size: 22px;"></i>
                                ${getMessageBroadcastText('lastSendResults')}
                            </div>
                            <button id="msgBroadcastResultsClose" style="
                                background: none;
                                border: none;
                                font-size: 20px;
                                color: #6c757d;
                                cursor: pointer;
                                padding: 4px 8px;
                                border-radius: 4px;
                                transition: all 0.2s;
                            " onmouseover="this.style.background='#f1f3f4'" onmouseout="this.style.background='none'">
                                <i class="mdi mdi-close"></i>
                            </button>
                        </div>
                        
                        <!-- 内容 -->
                        <div style="padding: 20px; overflow-y: auto; flex: 1;">
                            ${contentHTML}
                        </div>
                        
                        <!-- 底部按钮 -->
                        <div style="
                            padding: 12px 20px;
                            border-top: 1px solid #e9ecef;
                            display: flex;
                            justify-content: flex-end;
                            gap: 10px;
                        ">
                            ${results && results.results && results.results.length > 0 ? `
                                <button id="msgBroadcastResultsClear" style="
                                    padding: 8px 16px;
                                    border: 1px solid #dc3545;
                                    background: transparent;
                                    color: #dc3545;
                                    border-radius: 6px;
                                    cursor: pointer;
                                    font-size: 13px;
                                    transition: all 0.2s;
                                " onmouseover="this.style.background='#dc3545';this.style.color='#fff'" onmouseout="this.style.background='transparent';this.style.color='#dc3545'">
                                    <i class="mdi mdi-delete"></i> 清除记录
                                </button>
                            ` : ''}
                            <button id="msgBroadcastResultsOk" style="
                                padding: 8px 20px;
                                border: none;
                                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                                color: #fff;
                                border-radius: 6px;
                                cursor: pointer;
                                font-size: 13px;
                                font-weight: 500;
                                transition: all 0.2s;
                            " onmouseover="this.style.transform='translateY(-1px)';this.style.boxShadow='0 4px 12px rgba(102,126,234,0.4)'" onmouseout="this.style.transform='none';this.style.boxShadow='none'">
                                确定
                            </button>
                        </div>
                    </div>
                </div>
            `;

            // 插入到页面
            document.body.insertAdjacentHTML('beforeend', modalHTML);

            // 绑定事件
            const modal = document.getElementById('msgBroadcastResultsModal');
            const closeBtn = document.getElementById('msgBroadcastResultsClose');
            const okBtn = document.getElementById('msgBroadcastResultsOk');
            const clearBtn = document.getElementById('msgBroadcastResultsClear');

            const closeModal = () => {
                if (modal) modal.remove();
            };

            if (closeBtn) closeBtn.addEventListener('click', closeModal);
            if (okBtn) okBtn.addEventListener('click', closeModal);
            if (clearBtn) {
                clearBtn.addEventListener('click', () => {
                    MessageBroadcastCore.clearLastSendResults();
                    toastr.success('发送记录已清除');
                    closeModal();
                });
            }

            // 点击背景关闭
            modal.addEventListener('click', (e) => {
                if (e.target === modal) closeModal();
            });
        },

        /**
         * 下载Excel导入模板
         */
        downloadExcelTemplate: function() {
            try {
                if (typeof XLSX === 'undefined') {
                    toastr.error('XLSX library not loaded');
                    return;
                }

                // 创建模板数据
                const templateData = [
                    ['NUMBER', 'NAME'],  // 表头
                    ['8613800138000', '张三'],  // 示例数据1
                    ['8613900139000', '李四'],  // 示例数据2
                    ['5511999998888', 'Maria'],  // 示例数据3（国际号码）
                ];

                // 创建工作簿
                const wb = XLSX.utils.book_new();
                const ws = XLSX.utils.aoa_to_sheet(templateData);

                // 设置列宽
                ws['!cols'] = [
                    { wch: 20 },  // NUMBER列宽度
                    { wch: 15 }   // NAME列宽度
                ];

                // 添加工作表到工作簿
                XLSX.utils.book_append_sheet(wb, ws, 'Contacts');

                // 下载文件
                XLSX.writeFile(wb, 'contacts_template.xlsx');

                toastr.success(getMessageBroadcastText('downloadTemplate') + ' ✓');
            } catch (error) {
                console.error('[MessageBroadcast] Download template error:', error);
                toastr.error('Failed to download template');
            }
        },

        /**
         * 处理Excel文件
         * @param {File} file - Excel文件
         */
        handleExcelFile: async function(file) {
            if (!file) return;

            try {
                if (typeof XLSX === 'undefined') {
                    toastr.error('XLSX library not loaded');
                    return;
                }

                const reader = new FileReader();
                reader.onload = (e) => {
                    try {
                        const data = new Uint8Array(e.target.result);
                        const workbook = XLSX.read(data, { type: 'array' });
                        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

                        this.displayExcelPreview(jsonData);
                    } catch (error) {
                        console.error('[MessageBroadcast] Excel parse error:', error);
                        toastr.error('Failed to parse Excel file');
                    }
                };
                reader.readAsArrayBuffer(file);
            } catch (error) {
                console.error('[MessageBroadcast] Excel file error:', error);
                toastr.error('Failed to read Excel file');
            }
        },

        /**
         * 显示Excel预览
         * @param {Array} data - Excel数据
         */
        displayExcelPreview: function(data) {
            if (!data || data.length === 0) return;

            const headers = data[0];
            const dataRows = data.slice(1);
            const totalRows = dataRows.length;
            const preview = document.getElementById('msgBroadcastExcelPreview');
            if (!preview) return;

            // 只显示统计信息，不显示表格预览
            let html = `
                <div class="alert alert-success mb-0" style="padding: 0.75rem;">
                    <div class="d-flex align-items-center justify-content-between">
                        <div>
                            <i class="mdi mdi-check-circle" style="font-size: 1.2rem;"></i> 
                            <strong>${getMessageBroadcastText('excelImportSuccess')}</strong>
                        </div>
                    </div>
                    <div class="mt-2">
                        <span class="badge badge-primary mr-2" style="font-size: 0.95rem; padding: 0.5rem 1rem;">
                            <i class="mdi mdi-account-multiple"></i> ${getMessageBroadcastText('totalContactsCount', { count: totalRows })}
                        </span>
                        <span class="badge badge-info" style="font-size: 0.95rem; padding: 0.5rem 1rem;">
                            <i class="mdi mdi-table-column"></i> ${getMessageBroadcastText('columnsData', { count: headers.length })}
                        </span>
                    </div>
                </div>
            `;

            preview.innerHTML = html;

            // 保存Excel数据
            this.excelData = {
                headers: headers,
                rows: dataRows
            };
        },

        /**
         * 处理发送
         */
        handleSend: async function() {
            try {
                // 收集配置
                const config = await this.collectConfig();
                if (!config) return false;

                // 保存消息间隔滑块的值到本地存储
                this.saveDelayRange();

                // 检查是否为定时发送
                if (config.scheduled && config.scheduledTime) {
                    // 保存定时发送任务
                    await this.scheduleMessage(config);
                    
                    // 显示成功消息
                    const timeStr = config.scheduledTime.toLocaleString('zh-CN', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit'
                    });
                    
                    // 先关闭弹窗
                    this.cleanup();
                    
                    // 然后显示成功消息
                    Swal.fire({
                        icon: 'success',
                        title: '定时发送已设置',
                        html: `
                            <div style="text-align: left; padding: 1rem;">
                                <p><strong>发送时间:</strong> ${timeStr}</p>
                                <p><strong>收件人数量:</strong> ${config.recipients.length} 个</p>
                                <p class="text-muted" style="font-size: 0.9rem; margin-top: 1rem;">
                                    <i class="mdi mdi-information"></i> 
                                    请保持WhatsApp Web打开，消息将在指定时间自动发送。
                                </p>
                            </div>
                        `,
                        confirmButtonText: '确定'
                    });
                    
                    return true;
                } else {
                    // 立即发送 - 显示进度界面
                    this.showSendingProgress(config);
                    
                    const success = await MessageBroadcastCore.startSending(config);
                    
                    // 不再自动关闭弹窗，由进度界面控制
                    return success;
                }
            } catch (error) {
                console.error('[MessageBroadcast] Handle send error:', error);
                toastr.error('Failed to start sending');
                return false;
            }
        },
        
        /**
         * 安排定时发送
         * @param {Object} config - 发送配置
         */
        scheduleMessage: async function(config) {
            try {
                const scheduledTime = config.scheduledTime;
                const delay = scheduledTime.getTime() - Date.now();
                
                console.log('[MessageBroadcast] 设置定时发送:');
                console.log('  - 当前时间:', new Date().toLocaleString());
                console.log('  - 发送时间:', scheduledTime.toLocaleString());
                console.log('  - 延迟时间:', (delay / 1000 / 60).toFixed(1), '分钟');
                
                // 保存定时任务到storage（用于页面刷新后恢复）
                const schedule = {
                    id: 'schedule_' + Date.now(),
                    config: config,
                    scheduledTime: scheduledTime.getTime(),
                    status: 'pending',
                    createdAt: Date.now()
                };
                
                // 保存到localStorage
                const schedules = JSON.parse(localStorage.getItem('msgBroadcast_schedules') || '[]');
                schedules.push(schedule);
                localStorage.setItem('msgBroadcast_schedules', JSON.stringify(schedules));
                
                // 设置定时器
                setTimeout(async () => {
                    console.log('[MessageBroadcast] 执行定时发送...');
                    
                    try {
                        // 执行发送
                        await MessageBroadcastCore.startSending(config);
                        
                        // 更新状态为已发送
                        this.updateScheduleStatus(schedule.id, 'sent');
                        
                        // 显示通知
                        toastr.success('定时消息已发送');
                    } catch (error) {
                        console.error('[MessageBroadcast] 定时发送失败:', error);
                        this.updateScheduleStatus(schedule.id, 'failed');
                        toastr.error('定时发送失败');
                    }
                }, delay);
                
                console.log('[MessageBroadcast] 定时发送已设置，任务ID:', schedule.id);
                
            } catch (error) {
                console.error('[MessageBroadcast] 设置定时发送失败:', error);
                throw error;
            }
        },
        
        /**
         * 更新定时任务状态
         * @param {string} scheduleId - 任务ID
         * @param {string} status - 状态
         */
        updateScheduleStatus: function(scheduleId, status) {
            try {
                const schedules = JSON.parse(localStorage.getItem('msgBroadcast_schedules') || '[]');
                const index = schedules.findIndex(s => s.id === scheduleId);
                
                if (index !== -1) {
                    schedules[index].status = status;
                    schedules[index].updatedAt = Date.now();
                    localStorage.setItem('msgBroadcast_schedules', JSON.stringify(schedules));
                }
            } catch (error) {
                console.error('[MessageBroadcast] 更新定时任务状态失败:', error);
            }
        },

        /**
         * 收集发送配置
         * @returns {Object|null} 配置对象
         */
        collectConfig: async function() {
            // 获取消息内容（文本和多媒体可同时发送）
            const message = $('#msgBroadcastText').val().trim();
            const hasFile = !!this.selectedFile;
            
            const recipientType = $('input[name="recipientType"]:checked').val();
            
            // 从滑块获取延迟范围
            const delayRange = this.getDelayRange();
            const baseDelay = delayRange.from;  // 使用最小值作为基础延迟
            const randomize = true;  // 双滑块本身就是随机范围

            // 检查定时发送 - 兼容新旧模板
            // 新模板使用 toggle-switch，旧模板使用 checkbox
            const $scheduleToggle = $('#msgBroadcastScheduleToggle');
            const $scheduleCheckbox = $('#msgBroadcastScheduleEnabled');
            let scheduleEnabled = false;
            
            if ($scheduleToggle.length > 0) {
                // 新模板：检查 toggle-switch 的 data-enabled 属性
                scheduleEnabled = $scheduleToggle.data('enabled') === true || $scheduleToggle.data('enabled') === 'true';
            } else if ($scheduleCheckbox.length > 0) {
                // 旧模板：检查 checkbox
                scheduleEnabled = $scheduleCheckbox.is(':checked');
            }
            
            let scheduledTime = null;
            
            if (scheduleEnabled) {
                const scheduleDatetime = $('#msgBroadcastScheduleDatetime').val();
                
                if (!scheduleDatetime) {
                    toastr.warning('请设置发送日期和时间');
                    return null;
                }
                
                // datetime-local 格式直接转换
                scheduledTime = new Date(scheduleDatetime);
                
                // 验证时间是否在未来
                if (scheduledTime <= new Date()) {
                    toastr.warning('定时发送时间必须晚于当前时间');
                    return null;
                }
                
                console.log('[MessageBroadcast] ⏰ 定时发送已启用');
                console.log('[MessageBroadcast]   - 发送时间:', scheduledTime.toLocaleString());
            }

            // 收集收件人
            let recipients = [];

            if (recipientType === 'contacts') {
                // 🔧 使用 Selectize API 获取选中的值
                const $select = $('#msgBroadcastContacts');
                const selectize = $select[0].selectize;

                if (!selectize) {
                    toastr.warning('联系人选择器未初始化');
                    return null;
                }

                const contactIds = selectize.getValue();

                console.log('[MessageBroadcast] 🔍 获取选中的联系人 ID:', contactIds);

                if (!contactIds || contactIds.length === 0) {
                    toastr.warning(getMessageBroadcastText('pleaseSelectRecipients'));
                    return null;
                }

                // 从 Selectize 的 options 中获取完整数据
                recipients = contactIds.map((id, index) => {
                    const option = selectize.options[id];

                    console.log(`[MessageBroadcast] 📋 收件人 ${index + 1}:`, {
                        id: id,
                        name: option ? option.text : WUPE.chat.getName(id),
                        option数据: option
                    });

                    return {
                        id: id,  // 直接使用 ID（已经是正确的格式）
                        name: option ? option.text : WUPE.chat.getName(id),
                        type: 'contact'
                    };
                });

            } else if (recipientType === 'groups') {
                // 🔧 使用 Selectize API 获取选中的值
                const $select = $('#msgBroadcastGroups');
                const selectize = $select[0].selectize;

                if (!selectize) {
                    toastr.warning('群组选择器未初始化');
                    return null;
                }

                const groupIds = selectize.getValue();

                console.log('[MessageBroadcast] 🔍 获取选中的群组 ID:', groupIds);

                if (!groupIds || groupIds.length === 0) {
                    toastr.warning(getMessageBroadcastText('pleaseSelectRecipients'));
                    return null;
                }

                // 从 Selectize 的 options 中获取完整数据
                recipients = groupIds.map((id, index) => {
                    const option = selectize.options[id];

                    console.log(`[MessageBroadcast] 📋 群组 ${index + 1}:`, {
                        id: id,
                        name: option ? option.text : WUPE.chat.getName(id),
                        option数据: option
                    });

                    return {
                        id: id,  // 直接使用 ID（已经是正确的格式）
                        name: option ? option.text : WUPE.chat.getName(id),
                        type: 'group'
                    };
                });

            } else if (recipientType === 'excel') {
                if (!this.excelData) {
                    toastr.warning('Please import an Excel file');
                    return null;
                }
                // 从Excel生成收件人列表
                recipients = await this.processExcelRecipients();
                if (!recipients || recipients.length === 0) {
                    toastr.warning('No valid recipients in Excel file');
                    return null;
                }
            } else if (recipientType === 'paste') {
                // 粘贴电话号码模式
                const pasteText = $('#msgBroadcastPasteNumbers').val().trim();
                if (!pasteText) {
                    toastr.warning('请粘贴电话号码');
                    return null;
                }
                
                const lines = pasteText.split('\n').filter(line => line.trim());
                if (lines.length === 0) {
                    toastr.warning('未找到有效的电话号码');
                    return null;
                }
                
                // 检查是否需要添加国家代码
                const addCountryCode = $('#msgBroadcastAddCountryCode').is(':checked');
                const defaultCountryCode = '86'; // 默认中国区号
                
                recipients = lines.map(line => {
                    let phone = line.trim().replace(/[\s\-\(\)]/g, '');
                    
                    // 如果需要添加国家代码且号码不以+开头
                    if (addCountryCode && !phone.startsWith('+') && !phone.startsWith(defaultCountryCode)) {
                        phone = defaultCountryCode + phone;
                    }
                    
                    // 移除+号（如果有）
                    phone = phone.replace(/^\+/, '');
                    
                    // 添加@c.us后缀
                    if (!phone.includes('@')) {
                        phone = phone + '@c.us';
                    }
                    
                    return {
                        id: phone,
                        name: phone.replace('@c.us', ''),
                        type: 'contact'
                    };
                });
                
                console.log('[MessageBroadcast] 📋 粘贴号码收件人:', recipients.length, '个');
                
            } else if (recipientType === 'groupMembers') {
                // 私发给群组所有成员
                const $select = $('#msgBroadcastGroups');
                const selectize = $select[0] && $select[0].selectize;
                
                if (!selectize) {
                    toastr.warning('群组选择器未初始化');
                    return null;
                }
                
                const groupIds = selectize.getValue();
                if (!groupIds || groupIds.length === 0) {
                    toastr.warning('请选择要私发的群组');
                    return null;
                }
                
                console.log('[MessageBroadcast] 🔍 获取群组成员，群组数:', groupIds.length);
                
                // 获取所有选中群组的成员
                const allMembers = new Map(); // 使用Map去重
                
                // 获取当前用户ID用于排除自己
                let myUserId = '';
                try {
                    if (window.WPPBridgeClient && typeof window.WPPBridgeClient.getMyUserId === 'function') {
                        const meInfo = await window.WPPBridgeClient.getMyUserId();
                        myUserId = meInfo?.user || '';
                        console.log('[MessageBroadcast] 当前用户ID:', myUserId);
                    }
                } catch (e) {
                    console.warn('[MessageBroadcast] 获取当前用户ID失败:', e);
                }
                
                for (const groupId of groupIds) {
                    try {
                        console.log('[MessageBroadcast] 📋 获取群组成员:', groupId);
                        
                        let participants = [];
                        
                        // 使用 WPPBridgeClient.getGroupParticipants 获取群组成员
                        if (window.WPPBridgeClient && typeof window.WPPBridgeClient.getGroupParticipants === 'function') {
                            try {
                                const result = await window.WPPBridgeClient.getGroupParticipants(groupId);
                                console.log('[MessageBroadcast] WPPBridgeClient.getGroupParticipants 结果:', result);
                                
                                if (result && result.participants) {
                                    participants = result.participants;
                                } else if (Array.isArray(result)) {
                                    participants = result;
                                }
                                
                                console.log('[MessageBroadcast] ✅ 获取成功，成员数:', participants?.length);
                            } catch (e) {
                                console.error('[MessageBroadcast] WPPBridgeClient.getGroupParticipants 失败:', e);
                            }
                        }
                        
                        if (participants && participants.length > 0) {
                            participants.forEach(p => {
                                // WPPBridgeClient.getGroupParticipants 返回格式:
                                // { id: string, name: string, number: string, isAdmin: bool, isSuperAdmin: bool }
                                let memberId = '';
                                let memberName = '';
                                
                                // 获取成员ID - 优先使用 number 字段（已转换的电话号码）
                                if (p.number) {
                                    // number 是纯数字，需要加上 @c.us
                                    memberId = p.number.includes('@') ? p.number : p.number + '@c.us';
                                } else if (p.id && typeof p.id === 'string') {
                                    // id 可能是 @lid 或 @c.us 格式
                                    if (p.id.includes('@lid')) {
                                        // LID 格式，跳过（无法发送消息）
                                        console.log('[MessageBroadcast] ⏭️ 跳过 LID 格式:', p.id);
                                        return;
                                    }
                                    memberId = p.id;
                                } else if (p.id && p.id._serialized) {
                                    memberId = p.id._serialized;
                                } else if (p.id && p.id.user) {
                                    memberId = p.id.user + '@c.us';
                                } else if (typeof p === 'string') {
                                    memberId = p.includes('@') ? p : p + '@c.us';
                                }
                                
                                // 获取成员名称
                                memberName = p.name || p.pushname || p.verifiedName || 
                                           (p.contact && p.contact.name) || 
                                           p.number ||
                                           (p.id && p.id.user) || 
                                           memberId.replace('@c.us', '');
                                
                                // 排除自己（比较user部分）
                                const memberUser = memberId.replace('@c.us', '').replace('@lid', '');
                                const isMe = myUserId && memberUser === myUserId;
                                
                                // 只添加联系人（@c.us），排除自己
                                if (memberId && memberId.includes('@c.us') && !isMe) {
                                    allMembers.set(memberId, {
                                        id: memberId,
                                        name: memberName,
                                        type: 'contact'
                                    });
                                    console.log('[MessageBroadcast] ➕ 添加成员:', memberName, memberId);
                                } else if (isMe) {
                                    console.log('[MessageBroadcast] ⏭️ 跳过自己:', memberName, memberId);
                                } else {
                                    console.log('[MessageBroadcast] ⏭️ 跳过无效成员:', p, 'memberId:', memberId);
                                }
                            });
                        }
                        
                        console.log('[MessageBroadcast] 📊 当前已收集成员数:', allMembers.size);
                        
                    } catch (error) {
                        console.error('[MessageBroadcast] 获取群组成员失败:', groupId, error);
                    }
                }
                
                recipients = Array.from(allMembers.values());
                
                if (recipients.length === 0) {
                    toastr.warning('未能获取群组成员，请确保您是群组成员');
                    return null;
                }
                
                console.log('[MessageBroadcast] 📋 群组成员收件人:', recipients.length, '个（已去重）');
                
            } else if (recipientType === 'allContacts') {
                // 所有联系人
                console.log('[MessageBroadcast] 🔍 获取所有联系人...');
                
                try {
                    let contacts = [];
                    
                    // 优先使用 ContactExportFix
                    if (window.ContactExportFix && typeof window.ContactExportFix.safeGetAllContacts === 'function') {
                        contacts = await window.ContactExportFix.safeGetAllContacts();
                    } else if (window.WPPBridgeClient && typeof window.WPPBridgeClient.getAllContacts === 'function') {
                        contacts = await window.WPPBridgeClient.getAllContacts();
                    } else if (window.WUPE && window.WUPE.wa && typeof window.WUPE.wa.allContacts === 'function') {
                        contacts = window.WUPE.wa.allContacts();
                    }
                    
                    // 获取要排除的联系人
                    const $excludeSelect = $('#msgBroadcastExcludeContacts');
                    let excludeIds = [];
                    if ($excludeSelect.length > 0 && $excludeSelect[0].selectize) {
                        excludeIds = $excludeSelect[0].selectize.getValue() || [];
                        console.log('[MessageBroadcast] 📋 排除联系人:', excludeIds.length, '个');
                    }
                    
                    if (contacts && contacts.length > 0) {
                        recipients = contacts.map(c => {
                            // 确保 id 是字符串
                            let contactId = c.id?._serialized || (typeof c.id === 'string' ? c.id : null) || c._serialized || '';
                            if (typeof contactId !== 'string') {
                                contactId = String(contactId || '');
                            }
                            return {
                                id: contactId,
                                name: c.name || c.pushname || c.formattedName || contactId.replace('@c.us', ''),
                                type: 'contact'
                            };
                        }).filter(r => {
                            // 过滤有效联系人
                            if (!r.id || typeof r.id !== 'string' || !r.id.includes('@c.us')) {
                                return false;
                            }
                            // 排除选中的联系人
                            if (excludeIds.length > 0 && excludeIds.includes(r.id)) {
                                console.log('[MessageBroadcast] ⏭️ 排除联系人:', r.name, r.id);
                                return false;
                            }
                            return true;
                        });
                    }
                    
                    if (recipients.length === 0) {
                        toastr.warning('未能获取联系人列表');
                        return null;
                    }
                    
                    console.log('[MessageBroadcast] 📋 所有联系人:', recipients.length, '个（已排除', excludeIds.length, '个）');
                    
                } catch (error) {
                    console.error('[MessageBroadcast] 获取所有联系人失败:', error);
                    toastr.error('获取联系人失败');
                    return null;
                }
                
            } else if (recipientType === 'allGroups') {
                // 所有群组
                console.log('[MessageBroadcast] 🔍 获取所有群组...');
                
                try {
                    let groups = [];
                    
                    // 优先使用 ContactExportFix
                    if (window.ContactExportFix && typeof window.ContactExportFix.safeGetAllGroups === 'function') {
                        groups = await window.ContactExportFix.safeGetAllGroups();
                    } else if (window.WPPBridgeClient && typeof window.WPPBridgeClient.getAllGroups === 'function') {
                        groups = await window.WPPBridgeClient.getAllGroups();
                    } else if (window.WUPE && window.WUPE.wa && typeof window.WUPE.wa.allGroups === 'function') {
                        groups = window.WUPE.wa.allGroups();
                    }
                    
                    // 获取要排除的群组
                    const $excludeSelect = $('#msgBroadcastExcludeGroups');
                    let excludeIds = [];
                    if ($excludeSelect.length > 0 && $excludeSelect[0].selectize) {
                        excludeIds = $excludeSelect[0].selectize.getValue() || [];
                        console.log('[MessageBroadcast] 📋 排除群组:', excludeIds.length, '个');
                    }
                    if (groups && groups.length > 0) {
                        recipients = groups.map(g => {
                            // 确保 id 是字符串
                            let groupId = g.group_id || g.id?._serialized || (typeof g.id === 'string' ? g.id : null) || g._serialized || '';
                            if (typeof groupId !== 'string') {
                                groupId = String(groupId || '');
                            }
                            return {
                                id: groupId,
                                name: g.name || g.subject || groupId.replace('@g.us', ''),
                                type: 'group',
                                canSend: g.canSend
                            };
                        }).filter(r => {
                            // 过滤有效群组
                            if (!r.id || typeof r.id !== 'string' || !r.id.includes('@g.us')) {
                                return false;
                            }
                            // 排除选中的群组
                            if (excludeIds.length > 0 && excludeIds.includes(r.id)) {
                                console.log('[MessageBroadcast] ⏭️ 排除群组:', r.name, r.id);
                                return false;
                            }
                            // 排除不可发送的消息的群组(含所有社群)
                            if (!r.canSend) {
                                return false;
                            }
                            return true;
                        });
                    }
                    
                    if (recipients.length === 0) {
                        toastr.warning('未能获取群组列表');
                        return null;
                    }
                    
                    console.log('[MessageBroadcast] 📋 所有群组:', recipients.length, '个（已排除', excludeIds.length, '个）');
                    
                } catch (error) {
                    console.error('[MessageBroadcast] 获取所有群组失败:', error);
                    toastr.error('获取群组失败');
                    return null;
                }
                
            } else if (recipientType === 'all') {
                // 所有群组和联系人
                console.log('[MessageBroadcast] 🔍 获取所有联系人和群组...');
                
                try {
                    let contacts = [];
                    let groups = [];
                    
                    // 获取联系人
                    if (window.ContactExportFix && typeof window.ContactExportFix.safeGetAllContacts === 'function') {
                        contacts = await window.ContactExportFix.safeGetAllContacts();
                    } else if (window.WPPBridgeClient && typeof window.WPPBridgeClient.getAllContacts === 'function') {
                        contacts = await window.WPPBridgeClient.getAllContacts();
                    } else if (window.WUPE && window.WUPE.wa && typeof window.WUPE.wa.allContacts === 'function') {
                        contacts = window.WUPE.wa.allContacts();
                    }
                    
                    // 获取群组
                    if (window.ContactExportFix && typeof window.ContactExportFix.safeGetAllGroups === 'function') {
                        groups = await window.ContactExportFix.safeGetAllGroups();
                    } else if (window.WPPBridgeClient && typeof window.WPPBridgeClient.getAllGroups === 'function') {
                        groups = await window.WPPBridgeClient.getAllGroups();
                    } else if (window.WUPE && window.WUPE.wa && typeof window.WUPE.wa.allGroups === 'function') {
                        groups = window.WUPE.wa.allGroups();
                    }
                    
                    // 合并联系人
                    if (contacts && contacts.length > 0) {
                        const contactRecipients = contacts.map(c => {
                            // 确保 id 是字符串
                            let contactId = c.id?._serialized || c.id;
                            if (typeof contactId === 'object' && contactId !== null) {
                                contactId = contactId._serialized || contactId.user + '@c.us' || String(contactId);
                            }
                            return {
                                id: String(contactId || c || ''),
                                name: c.name || c.pushname || c.formattedName || String(contactId || '').replace('@c.us', ''),
                                type: 'contact'
                            };
                        }).filter(r => r.id && typeof r.id === 'string' && r.id.includes('@c.us'));
                        recipients.push(...contactRecipients);
                    }
                    
                    // 合并群组 (仅包含可发送的群组 用canSend实现)
                    if (groups && groups.length > 0) {
                        const groupRecipients = groups.map(g => {
                            // 确保 id 是字符串
                            let groupId = g.id?._serialized || g.id;
                            if (typeof groupId === 'object' && groupId !== null) {
                                groupId = groupId._serialized || groupId.user + '@g.us' || String(groupId);
                            }
                            return {
                                id: String(groupId || g || ''),
                                name: g.name || g.subject || String(groupId || '').replace('@g.us', ''),
                                type: 'group',
                                canSend: g.canSend
                            };
                        }).filter(r => r.id && typeof r.id === 'string' && r.id.includes('@g.us') && r.canSend);
                        recipients.push(...groupRecipients);
                    }
                    
                    if (recipients.length === 0) {
                        toastr.warning('未能获取联系人和群组');
                        return null;
                    }
                    
                    console.log('[MessageBroadcast] 📋 所有联系人和群组:', recipients.length, '个');
                    
                } catch (error) {
                    console.error('[MessageBroadcast] 获取所有联系人和群组失败:', error);
                    toastr.error('获取数据失败');
                    return null;
                }
            }

            // 检查消息或文件（至少需要有一个）
            if (!message && !hasFile) {
                toastr.warning('请输入消息文本或上传多媒体文件');
                return null;
            }

            // 检查是否启用聊天机器人流程
            const funnelEnabled = this.isFunnelEnabled();
            
            // 检查是否启用@所有群成员
            const mentionAllEnabled = this.isMentionAllEnabled();
            
            // 构建配置
            const config = {
                message: message,
                recipients: recipients,
                baseDelay: baseDelay,           // 基础延迟（秒）
                maxDelay: delayRange.to,        // 最大延迟（秒）
                randomize: randomize,           // 是否随机化延迟
                delayRange: delayRange,         // 完整延迟范围
                file: this.selectedFile ? this.selectedFile : null,
                fileType: this.selectedFile ? this.getFileType(this.selectedFile) : null,
                linkPreview: true,
                sendMethod: recipientType === 'contacts' ? 'selecionados' :
                           recipientType === 'groups' ? 'participantes' :
                           recipientType === 'excel' ? 'excel' :
                           recipientType === 'paste' ? 'paste' :
                           recipientType === 'groupMembers' ? 'group_members' :
                           recipientType === 'allContacts' ? 'all_contacts' :
                           recipientType === 'allGroups' ? 'all_groups' :
                           recipientType === 'all' ? 'all' : 'bulk_send',  // ✅ 根据类型设置发送方式
                scheduled: scheduleEnabled,     // 是否为定时发送
                scheduledTime: scheduledTime,   // 定时发送时间
                funnelEnabled: funnelEnabled,   // 是否启用聊天机器人流程
                funnelData: funnelEnabled ? this.selectedFlowData : null,  // 流程数据
                mentionAll: mentionAllEnabled   // 是否@所有群成员
            };

            return config;
        },

        /**
         * 处理Excel收件人
         * @returns {Array} 收件人列表
         */
        processExcelRecipients: function() {
            try {
                // 使用已经存储的excelData
                if (!this.excelData || !this.excelData.rows || this.excelData.rows.length === 0) {
                    console.error('[MessageBroadcast] excelData 为空');
                    return [];
                }
                
                const headers = this.excelData.headers;
                const rows = this.excelData.rows;
                
                // 检测电话号码列索引
                const phoneColumnIndex = this.detectPhoneColumnIndex(headers);
                if (phoneColumnIndex === -1) {
                    console.error('[MessageBroadcast] 未找到电话号码列');
                    toastr.error('Excel文件中未找到电话号码列（phone/number/whatsapp等）');
                    return [];
                }
                
                // 检测姓名列索引（可选）
                const nameColumnIndex = headers.findIndex(h => 
                    h && ['name', 'Name', 'NAME', '姓名', '名字'].includes(h.toString().trim())
                );
                
                // 提取收件人
                const recipients = [];
                rows.forEach((row, index) => {
                    const phone = row[phoneColumnIndex];
                    if (phone) {
                        // 格式化电话号码（去除空格、破折号等）
                        let formattedPhone = phone.toString().replace(/[\s\-\(\)]/g, '');
                        
                        // 如果没有@后缀，添加@c.us
                        if (!formattedPhone.includes('@')) {
                            formattedPhone = formattedPhone + '@c.us';
                        }
                        
                        const name = nameColumnIndex !== -1 ? row[nameColumnIndex] : formattedPhone;
                        
                        recipients.push({
                            id: formattedPhone,
                            name: name || formattedPhone,
                            type: 'contact',
                            excelData: this.createExcelDataObject(row, headers)
                        });
                    }
                });
                
                return recipients;
                
            } catch (error) {
                console.error('[MessageBroadcast] Excel收件人处理失败:', error);
                toastr.error('Excel数据处理失败: ' + error.message);
                return [];
            }
        },
        
        /**
         * 创建Excel数据对象（用于变量替换）
         * @param {Array} row - 数据行
         * @param {Array} headers - 表头
         * @returns {Object} 数据对象
         */
        createExcelDataObject: function(row, headers) {
            const dataObj = {};
            headers.forEach((header, index) => {
                if (header && row[index]) {
                    dataObj[header] = row[index];
                }
            });
            return dataObj;
        },
        
        /**
         * 检测电话号码列索引（基于表头数组）
         * @param {Array} headers - 表头数组
         * @returns {number} 列索引，-1表示未找到
         */
        detectPhoneColumnIndex: function(headers) {
            if (!headers || headers.length === 0) return -1;
            
            // 常见的电话号码列名
            const phoneKeywords = ['phone', 'PHONE', 'telefone', 'number', 'NUMBER', 'numero', 'mobile', 'celular', 'whatsapp', 'WHATSAPP', '电话', '手机'];
            
            for (let i = 0; i < headers.length; i++) {
                const header = headers[i];
                if (!header) continue;
                
                const headerStr = header.toString().toLowerCase().trim();
                
                // 精确匹配
                if (phoneKeywords.some(keyword => headerStr === keyword.toLowerCase())) {
                    return i;
                }
                
                // 包含匹配
                if (phoneKeywords.some(keyword => headerStr.includes(keyword.toLowerCase()))) {
                    return i;
                }
            }
            
            return -1;
        },


        /**
         * 获取文件类型
         * @param {File} file - 文件对象
         * @returns {string} 文件类型
         */
        getFileType: function(file) {
            const type = file.type.split('/')[0];
            if (['image', 'video', 'audio'].includes(type)) {
                return type;
            }
            return 'document';
        },

        /**
         * 仅显示发送进度界面（用于恢复正在进行的任务）
         */
        showSendingProgressOnly: function() {
            // 先清理可能存在的旧弹窗
            const existingModal = document.getElementById('msgBroadcastModalOverlay');
            if (existingModal) {
                existingModal.remove();
            }

            const html = this.buildDialogHTML();

            // 创建自定义模态框
            const modalOverlay = document.createElement('div');
            modalOverlay.id = 'msgBroadcastModalOverlay';
            modalOverlay.className = 'msg-broadcast-modal-overlay';
            modalOverlay.innerHTML = html;

            // 添加到页面
            document.body.appendChild(modalOverlay);

            // 保存引用
            this.dialog = modalOverlay;

            // 🎨 应用当前主题样式并启动主题监听
            this.applyThemeStyles();
            this.startThemeObserver();

            // 等待DOM渲染后初始化
            setTimeout(() => {
                // 绑定模态框事件
                this.bindModalEvents();

                // 绑定进度界面的按钮事件
                this.bindUIEvents();

                // 隐藏编辑区域，显示进度区域
                $('#msgBroadcastDialog').hide();
                $('.msg-broadcast-modal-footer').hide();
                $('#msgBroadcastProgress').show();

                // 从Core获取当前进度数据并更新UI
                const core = MessageBroadcastCore;
                const total = core.totalRecipients || 0;
                const current = core.currentIndex || 0;
                const success = core.successCount || 0;
                const failed = core.failedCount || 0;
                const progress = total > 0 ? Math.round((current / total) * 100) : 0;
                const isPaused = core.isPaused || false;

                // 更新进度数据
                $('#msgBroadcastTotal').text(total);
                $('#msgBroadcastCurrent').text(current);
                $('#msgBroadcastSuccess').text(success);
                $('#msgBroadcastFailed').text(failed);
                $('#msgBroadcastRemaining').text(total - current);
                $('#msgBroadcastProgressBar').css('width', progress + '%').text(progress + '%');

                // 重置停止按钮状态
                $('#msgBroadcastStop')
                    .html('<i class="mdi mdi-close-circle"></i> 停止')
                    .removeClass('btn-success')
                    .addClass('btn-danger msg-broadcast-btn-danger')
                    .show();

                // 更新状态文本和暂停按钮
                if (isPaused) {
                    $('#msgBroadcastStatusText').text('暂停').removeClass('text-primary').addClass('text-warning');
                    $('#msgBroadcastPause')
                        .html('<i class="mdi mdi-play-circle"></i> 继续')
                        .removeClass('btn-primary msg-broadcast-btn-primary')
                        .addClass('btn-warning')
                        .data('paused', true)
                        .show();
                } else {
                    $('#msgBroadcastStatusText').text('发送中...').removeClass('text-warning').addClass('text-primary');
                    $('#msgBroadcastPause')
                        .html('<i class="mdi mdi-pause-circle"></i> 暂停')
                        .removeClass('btn-warning')
                        .addClass('btn-primary msg-broadcast-btn-primary')
                        .data('paused', false)
                        .show();
                }

                // 显示当前收件人信息
                if (core.currentRecipients && core.currentRecipients[current]) {
                    const recipient = core.currentRecipients[current];
                    $('#msgBroadcastRecipientName').text(recipient.name || recipient.id);
                } else {
                    $('#msgBroadcastRecipientName').text('发送中...');
                }

                // 显示消息内容
                if (core.currentConfig && core.currentConfig.message) {
                    const msg = core.currentConfig.message;
                    $('#msgBroadcastRecipientMessage').text(msg.substring(0, 50) + (msg.length > 50 ? '...' : ''));
                }

                console.log('[MessageBroadcast] ✅ 已恢复发送进度显示:', { total, current, success, failed, progress, isPaused });
            }, 100);
        },

        /**
         * 显示发送进度界面
         */
        showSendingProgress: function(config) {
            // 隐藏编辑区域
            $('#msgBroadcastDialog').hide();
            
            // 隐藏底部按钮
            $('.msg-broadcast-modal-footer').hide();
            
            // 显示进度区域
            $('#msgBroadcastProgress').show();
            
            // 初始化进度数据
            $('#msgBroadcastTotal').text(config.recipients.length);
            $('#msgBroadcastCurrent').text('0');
            $('#msgBroadcastSuccess').text('0');
            $('#msgBroadcastFailed').text('0');
            $('#msgBroadcastRemaining').text(config.recipients.length);
            $('#msgBroadcastProgressBar').css('width', '0%').text('0%');
            $('#msgBroadcastStatusText').text('发送中...').removeClass('text-warning').addClass('text-primary');
            $('#msgBroadcastRecipientName').text('准备发送...');
            $('#msgBroadcastRecipientMessage').text(config.message ? config.message.substring(0, 50) + (config.message.length > 50 ? '...' : '') : '(无文本消息)');
            
            // 重置暂停按钮状态并显示
            $('#msgBroadcastPause')
                .html('<i class="mdi mdi-pause-circle"></i> 暂停')
                .removeClass('btn-warning btn-success')
                .addClass('btn-primary msg-broadcast-btn-primary')
                .data('paused', false)
                .show();
            
            // 重置停止按钮状态
            $('#msgBroadcastStop')
                .html('<i class="mdi mdi-close-circle"></i> 停止')
                .removeClass('btn-success')
                .addClass('btn-danger msg-broadcast-btn-danger')
                .show();
            
            // 保存配置供后续使用
            this._currentSendConfig = config;
        },

        /**
         * 隐藏发送进度界面，恢复编辑界面
         * @param {boolean} clearForm - 是否清空表单数据，默认为 false（保留原有数据）
         */
        hideSendingProgress: function(clearForm = false) {
            // 隐藏进度区域
            $('#msgBroadcastProgress').hide();
            
            // 显示编辑区域
            $('#msgBroadcastDialog').show();
            
            // 显示底部按钮
            $('.msg-broadcast-modal-footer').show();
            
            // 🔧 只有在明确要求清空时才清空表单数据
            if (clearForm) {
                this.resetFormData();
            }
            
            // 🔧 无论是否清空表单，都需要重新初始化滑块（修复样式问题）
            this.reinitializeDelaySlider();
            
            // 🔧 刷新 selectize 选择器的显示（修复样式问题）
            this.refreshSelectizeDisplay();
        },
        
        /**
         * 刷新 selectize 选择器的显示
         */
        refreshSelectizeDisplay: function() {
            try {
                // 刷新联系人选择器
                const $contactsSelect = $('#msgBroadcastContacts');
                if ($contactsSelect.length > 0 && $contactsSelect[0].selectize) {
                    $contactsSelect[0].selectize.refreshOptions(false);
                }
                
                // 刷新群组选择器
                const $groupsSelect = $('#msgBroadcastGroups');
                if ($groupsSelect.length > 0 && $groupsSelect[0].selectize) {
                    $groupsSelect[0].selectize.refreshOptions(false);
                }
            } catch (error) {
                console.warn('[MessageBroadcast] 刷新选择器显示失败:', error);
            }
        },

        resetRecipientSelectizeState: function(activeType) {
            try {
                const getInstance = (selector) => {
                    const $el = $(selector);
                    return $el.length > 0 ? $el[0].selectize : null;
                };

                const closeOne = (selector) => {
                    const instance = getInstance(selector);
                    if (!instance) return;
                    instance.close?.();
                    instance.blur?.();
                    instance.refreshState?.();
                };

                ['#msgBroadcastContacts', '#msgBroadcastGroups', '#msgBroadcastExcludeContacts', '#msgBroadcastExcludeGroups'].forEach(closeOne);

                const selectorByType = {
                    contacts: ['#msgBroadcastContacts'],
                    groupMembers: ['#msgBroadcastGroups'],
                    allContacts: ['#msgBroadcastExcludeContacts'],
                    allGroups: ['#msgBroadcastExcludeGroups']
                };

                const toRefresh = selectorByType[activeType] || [];
                if (toRefresh.length === 0) return;

                const refresh = () => {
                    toRefresh.forEach((selector) => {
                        const instance = getInstance(selector);
                        if (!instance) return;
                        instance.refreshState?.();
                        instance.refreshOptions?.(false);
                        if (instance.isOpen) {
                            instance.positionDropdown?.();
                        }
                    });
                };

                if (typeof requestAnimationFrame === 'function') {
                    requestAnimationFrame(refresh);
                } else {
                    setTimeout(refresh, 0);
                }
            } catch (e) {
            }
        },
        
        /**
         * 重新初始化消息间隔滑块（强制重新创建）
         */
        reinitializeDelaySlider: function() {
            if (typeof jQuery === 'undefined' || !jQuery.fn.ionRangeSlider) {
                console.warn('[MessageBroadcast] ionRangeSlider not available');
                return;
            }

            const $slider = jQuery('#msgBroadcastDelaySlider');
            if ($slider.length === 0) return;

            // 如果已经初始化过，先销毁
            const existingSlider = $slider.data('ionRangeSlider');
            if (existingSlider) {
                existingSlider.destroy();
            }

            console.log('[MessageBroadcast] 重新初始化消息间隔滑块...');
            
            $slider.ionRangeSlider({
                skin: "round",
                type: "double",
                grid: true,
                min: 1,
                max: 60,
                from: 3,
                to: 10,
                hide_min_max: true,
                postfix: " 秒"
            });
            
            console.log('[MessageBroadcast] ✅ 消息间隔滑块重新初始化完成');
        },

        /**
         * 发送开始回调
         */
        onSendingStarted: function(data) {
            $('#msgBroadcastTotal').text(data.totalRecipients);
            $('#msgBroadcastRemaining').text(data.totalRecipients);
        },

        /**
         * 进度更新回调
         */
        onProgressUpdated: function(data) {
            $('#msgBroadcastProgressBar')
                .css('width', data.progress + '%')
                .text(data.progress + '%');
            
            $('#msgBroadcastCurrent').text(data.current);
            $('#msgBroadcastSuccess').text(data.success);
            $('#msgBroadcastFailed').text(data.failed);
            $('#msgBroadcastRemaining').text(data.total - data.current);
        },

        /**
         * 消息发送回调 - 更新当前收件人信息
         */
        onMessageSending: function(data) {
            if (data && data.recipient) {
                $('#msgBroadcastRecipientName').text(data.recipient.name || data.recipient.id);
                if (data.message) {
                    const shortMsg = data.message.substring(0, 50) + (data.message.length > 50 ? '...' : '');
                    $('#msgBroadcastRecipientMessage').text(shortMsg);
                }
            }
        },

        /**
         * 发送完成回调
         */
        onSendingCompleted: function(data) {
            // 更新状态文本
            $('#msgBroadcastStatusText').text('发送完成！').removeClass('text-primary text-warning').addClass('text-success');
            
            // 隐藏暂停按钮
            $('#msgBroadcastPause').hide();
            
            // 更新停止按钮为完成按钮
            $('#msgBroadcastStop')
                .html('<i class="mdi mdi-check-circle"></i> 完成')
                .removeClass('btn-danger msg-broadcast-btn-danger')
                .addClass('btn-success msg-broadcast-btn-success');
            
            // 注意：toastr提示已在core.js的completeSending中显示，这里不再重复
        },

        /**
         * 发送暂停回调
         */
        onSendingPaused: function() {
            $('#msgBroadcastStatusText').text('暂停').removeClass('text-primary').addClass('text-warning');
            $('#msgBroadcastPause')
                .html('<i class="mdi mdi-play-circle"></i> 继续发送')
                .data('paused', true);
        },

        /**
         * 发送恢复回调
         */
        onSendingResumed: function() {
            $('#msgBroadcastStatusText').text('发送中...').removeClass('text-warning').addClass('text-primary');
            $('#msgBroadcastPause')
                .html('<i class="mdi mdi-pause-circle"></i> 暂停发送')
                .data('paused', false);
        },

        /**
         * 发送停止回调
         */
        onSendingStopped: function() {
            // 恢复编辑界面
            this.hideSendingProgress();
        },

        /**
         * 加载模板列表
         * 🔧 添加防抖机制，防止循环调用
         */
        loadTemplates: function() {
            // 🔧 防抖：如果正在加载，直接返回
            if (this._isLoadingTemplates) {
                return;
            }
            
            this._isLoadingTemplates = true;
            
            try {
                const templates = MessageBroadcastStorage.getTemplates();
                const $select = $('#msgBroadcastTemplateSelect');
                
                if ($select.length === 0) {
                    this._isLoadingTemplates = false;
                    return;
                }
                
                // 清空现有选项（保留第一个默认选项）
                $select.find('option:not(:first)').remove();
                
                // 添加模板选项（严格过滤）
                let validCount = 0;
                let invalidCount = 0;
                
                templates.forEach(template => {
                    // 🔧 严格过滤：
                    // 1. 模板对象必须存在
                    // 2. 必须有 id 和 name
                    // 3. name 不能是占位符文本
                    // 4. 内容不能为空
                    if (template && 
                        template.id && 
                        template.name && 
                        typeof template.name === 'string' &&
                        template.name.trim() !== '' &&
                        template.name !== '-- 选择模板 --' &&
                        !template.name.includes('选择模板') &&
                        template.content && 
                        template.content.trim() !== '') {
                        
                        $select.append(new Option(template.name, template.id));
                        validCount++;
                    } else {
                        invalidCount++;
                        // 🔧 只在第一次加载时警告，避免刷屏
                        if (!this._hasWarnedInvalidTemplates) {
                            console.warn('[MessageBroadcast] 发现无效模板，已自动过滤');
                            this._hasWarnedInvalidTemplates = true;
                        }
                    }
                });
                
                // 🔧 只在有效模板数量变化时才输出日志
                if (this._lastValidCount !== validCount) {
                    console.log(`[MessageBroadcast] 已加载 ${validCount} 个有效模板` + 
                               (invalidCount > 0 ? `（过滤了 ${invalidCount} 个无效模板）` : ''));
                    this._lastValidCount = validCount;
                }
                
            } catch (error) {
                console.error('[MessageBroadcast] 加载模板列表失败:', error);
            } finally {
                // 🔧 延迟重置标志，防止重复调用
                setTimeout(() => {
                    this._isLoadingTemplates = false;
                }, 100);
            }
        },
        
        /**
         * 加载联系人群组列表
         * 🔧 添加防抖机制，防止循环调用
         */
        loadContactGroups: function() {
            // 🔧 防抖：如果正在加载，直接返回
            if (this._isLoadingContactGroups) {
                return;
            }
            
            this._isLoadingContactGroups = true;
            
            try {
                const contactGroups = MessageBroadcastStorage.getContactsLists();
                const $select = $('#msgBroadcastContactGroupSelect');
                
                if ($select.length === 0) {
                    this._isLoadingContactGroups = false;
                    return;
                }
                
                // 清空现有选项（保留第一个默认选项）
                $select.find('option:not(:first)').remove();
                
                // 添加联系人群组选项（严格过滤）
                let validCount = 0;
                let invalidCount = 0;
                
                contactGroups.forEach(group => {
                    // 🔧 严格过滤
                    if (group && 
                        group.id && 
                        group.name && 
                        typeof group.name === 'string' &&
                        group.name.trim() !== '' &&
                        group.name !== '-- 选择联系人群组 --' &&
                        !group.name.includes('选择联系人') &&
                        Array.isArray(group.contacts)) {
                        
                        const contactCount = group.contacts.length;
                        const label = `${group.name} (${contactCount}个)`;
                        $select.append(new Option(label, group.id));
                        validCount++;
                    } else {
                        invalidCount++;
                        // 🔧 只在第一次警告
                        if (!this._hasWarnedInvalidGroups) {
                            console.warn('[MessageBroadcast] 发现无效联系人群组，已自动过滤');
                            this._hasWarnedInvalidGroups = true;
                        }
                    }
                });
                
                // 🔧 只在数量变化时输出日志
                if (this._lastGroupCount !== validCount) {
                    console.log(`[MessageBroadcast] 已加载 ${validCount} 个有效联系人群组` +
                               (invalidCount > 0 ? `（过滤了 ${invalidCount} 个无效群组）` : ''));
                    this._lastGroupCount = validCount;
                }
                
            } catch (error) {
                console.error('[MessageBroadcast] 加载联系人群组列表失败:', error);
            } finally {
                // 🔧 延迟重置标志
                setTimeout(() => {
                    this._isLoadingContactGroups = false;
                }, 100);
            }
        },

        /**
         * 诊断按钮状态（用于调试）- 兼容新旧模板
         */
        diagnoseButtonStatus: function() {
            console.log('[MessageBroadcast] ========================================');
            console.log('[MessageBroadcast] 🔍 开始诊断按钮状态');
            console.log('[MessageBroadcast] ========================================');
            
            // 辅助函数：诊断单个按钮
            const diagnoseButton = (selector, name) => {
                console.log(`[MessageBroadcast] 📝 ${name}诊断:`);
                const $btn = $(selector);
                if ($btn.length > 0) {
                    const btn = $btn[0];
                    console.log('[MessageBroadcast]   ✅ 元素存在');
                    console.log('[MessageBroadcast]   - ID:', btn.id);
                    console.log('[MessageBroadcast]   - 可见性:', $btn.is(':visible'));
                    
                    // 检查jQuery事件绑定
                    const jqEvents = $._data(btn, 'events');
                    const jqClickCount = jqEvents?.click?.length || 0;
                    
                    // 检查原生事件监听器（通过getEventListeners，仅Chrome DevTools可用）
                    // 这里我们通过测试点击来验证
                    console.log('[MessageBroadcast]   - jQuery click事件数:', jqClickCount);
                    console.log('[MessageBroadcast]   - 注: 发送/取消按钮使用原生addEventListener绑定');
                    return true;
                } else {
                    console.log(`[MessageBroadcast]   ⚠️ 元素不存在 (${selector})`);
                    return false;
                }
            };
            
            // 检测使用的是新模板还是旧模板
            const $saveMessageBtn = $('#msgBroadcastSaveMessage');
            const isNewTemplate = $saveMessageBtn.length > 0;
            
            if (isNewTemplate) {
                console.log('[MessageBroadcast] 📋 检测到新模板 (WA Sender 风格)');
                diagnoseButton('#msgBroadcastSaveMessage', '保存消息按钮');
                diagnoseButton('#msgBroadcastSendBtn', '发送按钮');
                diagnoseButton('#msgBroadcastCancelBtn', '取消按钮');
                diagnoseButton('#msgBroadcastScheduleToggle', '定时发送开关');
            } else {
                console.log('[MessageBroadcast] 📋 检测到旧模板');
                diagnoseButton('#msgBroadcastSaveTemplate', '模板保存按钮');
                diagnoseButton('#msgBroadcastSaveContactGroup', '联系人群组保存按钮');
            }
            
            console.log('[MessageBroadcast] ========================================');
            console.log('[MessageBroadcast] ✅ 按钮状态诊断完成');
            console.log('[MessageBroadcast] ========================================');
        },
        
        /**
         * 仅关闭弹窗，不停止发送任务（后台继续发送）
         */
        closeDialogOnly: function() {
            // 只销毁dropzone UI组件
            if (this.dropzone) {
                this.dropzone.destroy();
                this.dropzone = null;
            }
            
            // 移除自定义模态框
            const modalOverlay = document.getElementById('msgBroadcastModalOverlay');
            if (modalOverlay) {
                modalOverlay.remove();
            }

            this.dialog = null;
            
            // 🔧 重置初始化标志，确保下次打开时能正常加载组件
            this.isInitialized = false;
            this.contactsCache = null;
            this.groupsCache = null;
            
            console.log('[MessageBroadcast] 弹窗已关闭，发送任务继续在后台执行');
        },

        /**
         * 清理资源
         */
        cleanup: function() {
            // 🎨 停止主题监听器
            this.stopThemeObserver();

            if (this.dropzone) {
                this.dropzone.destroy();
                this.dropzone = null;
            }
            this.selectedContacts = [];
            this.selectedFile = null;
            this.excelData = null;
            this.isInitialized = false;  // 重置初始化标志
            this.contactsCache = null;   // 清理缓存
            this.groupsCache = null;     // 清理缓存

            // 移除自定义模态框
            const modalOverlay = document.getElementById('msgBroadcastModalOverlay');
            if (modalOverlay) {
                modalOverlay.remove();
            }

            this.dialog = null;
        }
    };


})(window);

