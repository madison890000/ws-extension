/**
 * 直接UI修复 - 强制替换消息群发UI
 * 确保使用修复后的界面
 */

(function directUIFix() {
    console.log('🔧 [直接UI修复] 开始强制修复消息群发UI...');
    
    /**
     * 强制替换MessageBroadcastUI的buildDialogHTML方法
     */
    function forceReplaceDialogHTML() {
        if (window.MessageBroadcastUI) {
            console.log('🔧 [直接UI修复] 找到MessageBroadcastUI，强制替换buildDialogHTML');
            
            // 保存原始方法
            const originalBuildDialogHTML = window.MessageBroadcastUI.buildDialogHTML;
            
            // 强制替换为修复版本
            window.MessageBroadcastUI.buildDialogHTML = function() {
                console.log('🔧 [直接UI修复] 使用修复后的buildDialogHTML');
                return getFixedDialogHTML();
            };
            
            console.log('✅ [直接UI修复] buildDialogHTML已替换');
            return true;
        }
        return false;
    }
    
    /**
     * 获取修复后的对话框HTML
     */
    function getFixedDialogHTML() {
        const getText = window.getMessageBroadcastText || function(key) { return key; };
        
        return `
<div id="msgBroadcastDialog" class="msg-broadcast-container fixed-ui">
    <!-- 修复后的主卡片 -->
    <div class="card mb-2 fixed-card">
        <div class="card-body fixed-card-body">

            <!-- 启用定时发送 -->
            <div class="form-group mb-3 fixed-form-group">
                <div class="custom-control custom-checkbox">
                    <input type="checkbox" class="custom-control-input" id="msgBroadcastScheduleEnabled">
                    <label class="custom-control-label" for="msgBroadcastScheduleEnabled">
                        <i class="mdi mdi-clock-outline"></i> <strong>${getText('enableScheduledSend')}</strong>
                    </label>
                </div>
            </div>
            
            <!-- 定时发送时间选择 -->
            <div id="msgBroadcastScheduleContainer" class="mb-3 fixed-schedule" style="display: none;">
                <div class="fixed-row">
                    <div class="fixed-col-label">
                        <label class="fixed-label">
                            <i class="mdi mdi-calendar-clock"></i> ${getText('sendTime')}
                        </label>
                    </div>
                    <div class="fixed-col-input">
                        <div class="fixed-time-inputs">
                            <input type="date" id="msgBroadcastScheduleDate" class="form-control fixed-input">
                            <input type="time" id="msgBroadcastScheduleTime" class="form-control fixed-input" 
                                placeholder="${getText('sendTime')}">
                        </div>
                    </div>
                </div>
            </div>

            <!-- 模板管理工具栏 -->
            <div class="template-toolbar mb-3 fixed-toolbar">
                <div class="fixed-row">
                    <div class="fixed-col-label">
                        <label class="fixed-label">
                            <i class="mdi mdi-folder"></i> ${getText('selectTemplate')}
                        </label>
                    </div>
                    <div class="fixed-col-select">
                        <select id="msgBroadcastTemplateSelect" class="form-control fixed-select">
                            <option value="">${getText('selectTemplatePlaceholder')}</option>
                        </select>
                    </div>
                    <div class="fixed-col-label">
                        <label class="fixed-label">
                            <i class="mdi mdi-tag"></i> ${getText('templateName')}
                        </label>
                    </div>
                    <div class="fixed-col-input">
                        <input type="text" id="msgBroadcastTemplateName" class="form-control fixed-input" 
                            placeholder="${getText('templateNamePlaceholder')}">
                    </div>
                    <div class="fixed-col-buttons">
                        <div class="btn-group fixed-btn-group" role="group">
                            <button type="button" id="msgBroadcastSaveTemplate" class="btn btn-success btn-sm fixed-btn" 
                                title="${getText('saveTemplateTip')}">
                                ${getText('save')}
                            </button>
                            <button type="button" id="msgBroadcastDeleteTemplate" class="btn btn-danger btn-sm fixed-btn" 
                                title="${getText('deleteTemplateTip')}">
                                ${getText('delete')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- 文本消息输入 -->
            <div class="form-group mb-3 fixed-form-group" id="textMessage">
                <div class="fixed-row">
                    <div class="fixed-col-label">
                        <label class="fixed-label">
                            <i class="mdi mdi-message-text"></i> ${getText('messageText')}
                        </label>
                    </div>
                    <div class="fixed-col-full">
                        <textarea id="msgBroadcastText" class="form-control fixed-textarea" rows="4" 
                            placeholder="${getText('messagePlaceholder')}"></textarea>
                        <small class="form-text text-muted mt-2 fixed-help">
                            <strong>${getText('variablesInsert')}</strong>
                            <span class="badge badge-soft-info mr-1 insert-variable-btn fixed-badge" data-variable="%nc" style="cursor: pointer;">
                                <i class="mdi mdi-account"></i> ${getText('contactName')}
                            </span>
                            <span class="badge badge-soft-info mr-1 insert-variable-btn fixed-badge" data-variable="%nr" style="cursor: pointer;">
                                <i class="mdi mdi-account-details"></i> ${getText('realName')}
                            </span>
                            <span class="badge badge-soft-info mr-1 insert-variable-btn fixed-badge" data-variable="%sa" style="cursor: pointer;">
                                <i class="mdi mdi-hand-wave"></i> ${getText('greeting')}
                            </span>
                        </small>
                    </div>
                </div>
            </div>

            <!-- 多媒体上传 -->
            <div class="form-group mb-3 fixed-form-group" id="mediaMessage">
                <div class="fixed-row">
                    <div class="fixed-col-label">
                        <label class="fixed-label">
                            <i class="mdi mdi-file-image"></i> ${getText('addMedia')}
                        </label>
                    </div>
                    <div class="fixed-col-full">
                        <div id="msgBroadcastDropzone" class="dropzone fixed-dropzone">
                            <div class="dz-message fixed-dz-message">
                                <i class="text-primary mdi mdi-cloud-upload fixed-upload-icon"></i>
                                <span class="ml-2 fixed-upload-text">拖放文件到这里或点击上传</span>
                                <small class="text-muted d-block mt-1 fixed-upload-hint">支持图片、视频、音频、文档（可选）</small>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <hr class="my-3 fixed-divider">

            <!-- 联系人群组管理工具栏 -->
            <div class="contact-group-toolbar mb-3 fixed-toolbar">
                <div class="fixed-row">
                    <div class="fixed-col-label">
                        <label class="fixed-label">
                            <i class="mdi mdi-folder"></i> ${getText('selectContactGroup')}
                        </label>
                    </div>
                    <div class="fixed-col-select">
                        <select id="msgBroadcastContactGroupSelect" class="form-control fixed-select">
                            <option value="">${getText('selectContactGroupPlaceholder')}</option>
                        </select>
                    </div>
                    <div class="fixed-col-label">
                        <label class="fixed-label">
                            <i class="mdi mdi-tag"></i> ${getText('contactGroupName')}
                        </label>
                    </div>
                    <div class="fixed-col-input">
                        <input type="text" id="msgBroadcastContactGroupName" class="form-control fixed-input" 
                            placeholder="${getText('contactGroupNamePlaceholder')}">
                    </div>
                    <div class="fixed-col-buttons">
                        <div class="btn-group fixed-btn-group" role="group">
                            <button type="button" id="msgBroadcastSaveContactGroup" class="btn btn-success btn-sm fixed-btn" 
                                title="${getText('saveContactGroupTip')}">
                                ${getText('save')}
                            </button>
                            <button type="button" id="msgBroadcastDeleteContactGroup" class="btn btn-danger btn-sm fixed-btn" 
                                title="${getText('deleteContactGroupTip')}">
                                ${getText('delete')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- 选择类型 -->
            <div class="form-group mb-2 fixed-form-group">
                <div class="fixed-radio-group">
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
            </div>

            <!-- 联系人/群组选择器 -->
            <div id="recipientSelectContainer" class="mb-3 fixed-select-container">
                <div id="recipientSelectContacts" class="recipient-select-panel fixed-select-panel">
                    <select id="msgBroadcastContacts" class="selectize-contacts fixed-selectize" multiple>
                        <option value="">${getText('selectRecipients')}</option>
                    </select>
                </div>

                <div id="recipientSelectGroups" class="recipient-select-panel fixed-select-panel" style="display:none;">
                    <select id="msgBroadcastGroups" class="selectize-groups fixed-selectize" multiple>
                        <option value="">${getText('selectRecipients')}</option>
                    </select>
                </div>

                <div id="recipientSelectExcel" class="recipient-select-panel fixed-select-panel" style="display:none;">
                    <div class="excel-upload-area fixed-excel-area">
                        <input type="file" id="msgBroadcastExcelFile" accept=".xlsx,.xls,.csv" style="display: none;">
                        <div class="excel-drop-zone fixed-excel-zone" onclick="document.getElementById('msgBroadcastExcelFile').click();">
                            <i class="mdi mdi-file-excel text-success fixed-excel-icon"></i>
                            <p class="mb-1 fixed-excel-text">点击选择Excel文件</p>
                            <small class="text-muted fixed-excel-hint">支持 .xlsx, .xls, .csv 格式</small>
                        </div>
                        <div id="excelFileInfo" class="mt-2 fixed-excel-info" style="display: none;"></div>
                    </div>
                </div>
            </div>

        </div>
    </div>
</div>

<style>
/* 修复后的CSS样式 */
.fixed-ui {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.fixed-card {
    border: 1px solid #dee2e6 !important;
    border-radius: 8px !important;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1) !important;
}

.fixed-card-body {
    padding: 20px !important;
}

.fixed-row {
    display: flex !important;
    flex-wrap: wrap !important;
    align-items: center !important;
    margin-bottom: 12px !important;
    gap: 12px !important;
}

.fixed-col-label {
    flex: 0 0 150px !important;
    min-width: 150px !important;
}

.fixed-col-select {
    flex: 0 0 200px !important;
    min-width: 200px !important;
}

.fixed-col-input {
    flex: 1 !important;
    min-width: 150px !important;
}

.fixed-col-buttons {
    flex: 0 0 auto !important;
}

.fixed-col-full {
    flex: 1 !important;
    width: 100% !important;
}

.fixed-label {
    font-weight: 500 !important;
    color: #495057 !important;
    margin-bottom: 0 !important;
    white-space: nowrap !important;
}

.fixed-input, .fixed-select, .fixed-textarea {
    width: 100% !important;
    padding: 8px 12px !important;
    border: 1px solid #ced4da !important;
    border-radius: 4px !important;
    font-size: 14px !important;
}

.fixed-input:focus, .fixed-select:focus, .fixed-textarea:focus {
    border-color: #007bff !important;
    box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25) !important;
}

.fixed-textarea {
    resize: vertical !important;
    min-height: 80px !important;
}

.fixed-btn-group {
    display: flex !important;
    gap: 4px !important;
}

.fixed-btn {
    padding: 6px 12px !important;
    font-size: 12px !important;
    border-radius: 4px !important;
    white-space: nowrap !important;
}

.fixed-dropzone {
    border: 2px dashed #007bff !important;
    border-radius: 6px !important;
    padding: 20px !important;
    text-align: center !important;
    background: #f8f9fa !important;
    cursor: pointer !important;
}

.fixed-dropzone:hover {
    border-color: #0056b3 !important;
    background: #e9ecef !important;
}

.fixed-dz-message {
    margin: 0 !important;
}

.fixed-upload-icon {
    font-size: 24px !important;
    margin-bottom: 8px !important;
}

.fixed-upload-text {
    font-size: 14px !important;
    font-weight: 500 !important;
}

.fixed-upload-hint {
    font-size: 12px !important;
}

.fixed-badge {
    margin: 2px 4px !important;
    padding: 4px 8px !important;
    cursor: pointer !important;
    border-radius: 12px !important;
    transition: all 0.2s ease !important;
}

.fixed-badge:hover {
    transform: translateY(-1px) !important;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1) !important;
}

.fixed-divider {
    border-top: 1px solid #dee2e6 !important;
    margin: 16px 0 !important;
}

.fixed-radio-group {
    display: flex !important;
    flex-wrap: wrap !important;
    gap: 16px !important;
}

.fixed-selectize {
    min-height: 100px !important;
}

.fixed-excel-area {
    padding: 16px !important;
}

.fixed-excel-zone {
    border: 2px dashed #28a745 !important;
    border-radius: 6px !important;
    padding: 20px !important;
    text-align: center !important;
    background: #f8fff9 !important;
    cursor: pointer !important;
    transition: all 0.2s ease !important;
}

.fixed-excel-zone:hover {
    border-color: #1e7e34 !important;
    background: #e6ffed !important;
}

.fixed-excel-icon {
    font-size: 32px !important;
    margin-bottom: 8px !important;
}

.fixed-excel-text {
    font-size: 14px !important;
    font-weight: 500 !important;
    margin: 0 !important;
}

.fixed-excel-hint {
    font-size: 12px !important;
}

.fixed-time-inputs {
    display: flex !important;
    gap: 8px !important;
}

.fixed-time-inputs input {
    flex: 1 !important;
}

/* 响应式设计 */
@media (max-width: 768px) {
    .fixed-row {
        flex-direction: column !important;
        align-items: stretch !important;
    }
    
    .fixed-col-label,
    .fixed-col-select,
    .fixed-col-input,
    .fixed-col-buttons {
        flex: none !important;
        width: 100% !important;
        min-width: auto !important;
    }
    
    .fixed-btn-group {
        flex-direction: column !important;
    }
    
    .fixed-radio-group {
        flex-direction: column !important;
    }
}
</style>`;
    }
    
    /**
     * 强制替换show方法
     */
    function forceReplaceShowMethod() {
        if (window.MessageBroadcastUI && window.MessageBroadcastUI.show) {
            console.log('🔧 [直接UI修复] 强制替换show方法');
            
            const originalShow = window.MessageBroadcastUI.show;
            
            window.MessageBroadcastUI.show = function() {
                console.log('🔧 [直接UI修复] 使用修复后的show方法');
                
                // 先确保buildDialogHTML已被替换
                forceReplaceDialogHTML();
                
                // 调用原始show方法
                const result = originalShow.call(this);
                
                // 延迟应用额外修复
                setTimeout(() => {
                    applyAdditionalFixes();
                }, 300);
                
                return result;
            };
            
            console.log('✅ [直接UI修复] show方法已替换');
        }
    }
    
    /**
     * 应用额外修复
     */
    function applyAdditionalFixes() {
        console.log('🔧 [直接UI修复] 应用额外修复');
        
        // 确保对话框尺寸正确
        const dialog = document.querySelector('.ajs-dialog:has(.msg-broadcast-container)');
        if (dialog) {
            dialog.style.cssText = `
                width: 90vw !important;
                max-width: 1200px !important;
                height: 85vh !important;
                max-height: 900px !important;
                top: 7.5vh !important;
                left: 5vw !important;
            `;
            
            const content = dialog.querySelector('.ajs-content');
            if (content) {
                content.style.cssText = `
                    height: calc(85vh - 120px) !important;
                    overflow-y: auto !important;
                    padding: 0 !important;
                `;
            }
        }
        
        // 绑定变量插入事件
        const variableBtns = document.querySelectorAll('.insert-variable-btn');
        const textarea = document.getElementById('msgBroadcastText');
        
        variableBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                const variable = this.dataset.variable;
                if (textarea && variable) {
                    const cursorPos = textarea.selectionStart;
                    const textBefore = textarea.value.substring(0, cursorPos);
                    const textAfter = textarea.value.substring(cursorPos);
                    textarea.value = textBefore + variable + textAfter;
                    textarea.focus();
                    textarea.setSelectionRange(cursorPos + variable.length, cursorPos + variable.length);
                }
            });
        });
        
        console.log('✅ [直接UI修复] 额外修复已应用');
    }
    
    /**
     * 监听MessageBroadcastUI加载
     */
    function watchForMessageBroadcastUI() {
        const checkInterval = setInterval(() => {
            if (window.MessageBroadcastUI) {
                console.log('🔧 [直接UI修复] 检测到MessageBroadcastUI，开始替换');
                
                forceReplaceDialogHTML();
                forceReplaceShowMethod();
                
                clearInterval(checkInterval);
            }
        }, 500);
        
        // 10秒后停止检查
        setTimeout(() => {
            clearInterval(checkInterval);
        }, 10000);
    }
    
    /**
     * 手动应用修复
     */
    window.applyDirectUIFix = function() {
        console.log('🔧 [手动修复] 应用直接UI修复');
        forceReplaceDialogHTML();
        forceReplaceShowMethod();
        
        // 如果对话框已打开，立即应用修复
        const existingDialog = document.querySelector('.msg-broadcast-container');
        if (existingDialog) {
            console.log('🔧 [手动修复] 发现已打开的对话框，应用修复');
            applyAdditionalFixes();
        }
    };
    
    /**
     * 初始化
     */
    function init() {
        // 立即尝试替换
        if (window.MessageBroadcastUI) {
            forceReplaceDialogHTML();
            forceReplaceShowMethod();
        } else {
            // 监听加载
            watchForMessageBroadcastUI();
        }
        
        console.log('✅ [直接UI修复] 初始化完成');
    }
    
    // 立即初始化
    init();
    
    console.log('✅ [直接UI修复] 直接UI修复脚本已加载');
    console.log('💡 [使用说明] 手动应用: window.applyDirectUIFix()');
})();
