/**
 * 早期UI拦截 - 在方法调用前就替换
 */

(function earlyUIIntercept() {
    console.log('🔧 [早期拦截] 开始早期UI拦截...');
    
    /**
     * 修复后的HTML模板
     */
    function getFixedHTML() {
        const getText = window.getMessageBroadcastText || function(key) { return key; };
        
        return `
<div id="msgBroadcastDialog" class="msg-broadcast-container early-fixed">
    <div class="card mb-2">
        <div class="card-body" style="padding: 20px;">

            <!-- 定时发送 -->
            <div class="form-group mb-3">
                <div class="custom-control custom-checkbox">
                    <input type="checkbox" class="custom-control-input" id="msgBroadcastScheduleEnabled">
                    <label class="custom-control-label" for="msgBroadcastScheduleEnabled">
                        <i class="mdi mdi-clock-outline"></i> <strong>${getText('enableScheduledSend')}</strong>
                    </label>
                </div>
            </div>
            
            <!-- 定时发送时间选择 -->
            <div id="msgBroadcastScheduleContainer" class="mb-3" style="display: none;">
                <div class="ef-row">
                    <div class="ef-col-label">
                        <label class="ef-label">
                            <i class="mdi mdi-calendar-clock"></i> ${getText('sendTime')}
                        </label>
                    </div>
                    <div class="ef-col-input">
                        <div class="ef-time-group">
                            <input type="date" id="msgBroadcastScheduleDate" class="form-control ef-input">
                            <input type="time" id="msgBroadcastScheduleTime" class="form-control ef-input" 
                                placeholder="${getText('sendTime')}">
                        </div>
                    </div>
                </div>
            </div>

            <!-- 模板管理工具栏 -->
            <div class="template-toolbar mb-3">
                <div class="ef-row">
                    <div class="ef-col-label">
                        <label class="ef-label">
                            <i class="mdi mdi-folder"></i> ${getText('selectTemplate')}
                        </label>
                    </div>
                    <div class="ef-col-select">
                        <select id="msgBroadcastTemplateSelect" class="form-control ef-select">
                            <option value="">${getText('selectTemplatePlaceholder')}</option>
                        </select>
                    </div>
                    <div class="ef-col-label">
                        <label class="ef-label">
                            <i class="mdi mdi-tag"></i> ${getText('templateName')}
                        </label>
                    </div>
                    <div class="ef-col-input">
                        <input type="text" id="msgBroadcastTemplateName" class="form-control ef-input" 
                            placeholder="${getText('templateNamePlaceholder')}">
                    </div>
                    <div class="ef-col-buttons">
                        <div class="btn-group ef-btn-group" role="group">
                            <button type="button" id="msgBroadcastSaveTemplate" class="btn btn-success btn-sm ef-btn" 
                                title="${getText('saveTemplateTip')}">
                                ${getText('save')}
                            </button>
                            <button type="button" id="msgBroadcastDeleteTemplate" class="btn btn-danger btn-sm ef-btn" 
                                title="${getText('deleteTemplateTip')}">
                                ${getText('delete')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- 文本消息输入 -->
            <div class="form-group mb-3" id="textMessage">
                <div class="ef-row">
                    <div class="ef-col-label">
                        <label class="ef-label">
                            <i class="mdi mdi-message-text"></i> ${getText('messageText')}
                        </label>
                    </div>
                    <div class="ef-col-full">
                        <textarea id="msgBroadcastText" class="form-control ef-textarea" rows="4" 
                            placeholder="${getText('messagePlaceholder')}"></textarea>
                        <small class="form-text text-muted mt-2">
                            <strong>${getText('variablesInsert')}</strong>
                            <span class="badge badge-soft-info mr-1 insert-variable-btn ef-badge" data-variable="%nc" style="cursor: pointer;">
                                <i class="mdi mdi-account"></i> ${getText('contactName')}
                            </span>
                            <span class="badge badge-soft-info mr-1 insert-variable-btn ef-badge" data-variable="%nr" style="cursor: pointer;">
                                <i class="mdi mdi-account-details"></i> ${getText('realName')}
                            </span>
                            <span class="badge badge-soft-info mr-1 insert-variable-btn ef-badge" data-variable="%sa" style="cursor: pointer;">
                                <i class="mdi mdi-hand-wave"></i> ${getText('greeting')}
                            </span>
                        </small>
                    </div>
                </div>
            </div>

            <!-- 多媒体上传 -->
            <div class="form-group mb-3" id="mediaMessage">
                <div class="ef-row">
                    <div class="ef-col-label">
                        <label class="ef-label">
                            <i class="mdi mdi-file-image"></i> ${getText('addMedia')}
                        </label>
                    </div>
                    <div class="ef-col-full">
                        <div id="msgBroadcastDropzone" class="dropzone ef-dropzone">
                            <div class="dz-message ef-dz-message">
                                <i class="text-primary mdi mdi-cloud-upload ef-upload-icon"></i>
                                <span class="ml-2">拖放文件到这里或点击上传</span>
                                <small class="text-muted d-block mt-1">支持图片、视频、音频、文档（可选）</small>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <hr class="my-3">

            <!-- 联系人群组管理工具栏 -->
            <div class="contact-group-toolbar mb-3">
                <div class="ef-row">
                    <div class="ef-col-label">
                        <label class="ef-label">
                            <i class="mdi mdi-folder"></i> ${getText('selectContactGroup')}
                        </label>
                    </div>
                    <div class="ef-col-select">
                        <select id="msgBroadcastContactGroupSelect" class="form-control ef-select">
                            <option value="">${getText('selectContactGroupPlaceholder')}</option>
                        </select>
                    </div>
                    <div class="ef-col-label">
                        <label class="ef-label">
                            <i class="mdi mdi-tag"></i> ${getText('contactGroupName')}
                        </label>
                    </div>
                    <div class="ef-col-input">
                        <input type="text" id="msgBroadcastContactGroupName" class="form-control ef-input" 
                            placeholder="${getText('contactGroupNamePlaceholder')}">
                    </div>
                    <div class="ef-col-buttons">
                        <div class="btn-group ef-btn-group" role="group">
                            <button type="button" id="msgBroadcastSaveContactGroup" class="btn btn-success btn-sm ef-btn" 
                                title="${getText('saveContactGroupTip')}">
                                ${getText('save')}
                            </button>
                            <button type="button" id="msgBroadcastDeleteContactGroup" class="btn btn-danger btn-sm ef-btn" 
                                title="${getText('deleteContactGroupTip')}">
                                ${getText('delete')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- 选择类型 -->
            <div class="form-group mb-2">
                <div class="ef-radio-group">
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
            <div id="recipientSelectContainer" class="mb-3">
                <div id="recipientSelectContacts" class="recipient-select-panel">
                    <select id="msgBroadcastContacts" class="selectize-contacts ef-selectize" multiple>
                        <option value="">${getText('selectRecipients')}</option>
                    </select>
                </div>

                <div id="recipientSelectGroups" class="recipient-select-panel" style="display:none;">
                    <select id="msgBroadcastGroups" class="selectize-groups ef-selectize" multiple>
                        <option value="">${getText('selectRecipients')}</option>
                    </select>
                </div>

                <div id="recipientSelectExcel" class="recipient-select-panel" style="display:none;">
                    <div class="excel-upload-area ef-excel-area">
                        <input type="file" id="msgBroadcastExcelFile" accept=".xlsx,.xls,.csv" style="display: none;">
                        <div class="excel-drop-zone ef-excel-zone" onclick="document.getElementById('msgBroadcastExcelFile').click();">
                            <i class="mdi mdi-file-excel text-success ef-excel-icon"></i>
                            <p class="mb-1">点击选择Excel文件</p>
                            <small class="text-muted">支持 .xlsx, .xls, .csv 格式</small>
                        </div>
                        <div id="excelFileInfo" class="mt-2" style="display: none;"></div>
                    </div>
                </div>
            </div>

        </div>
    </div>
</div>

<style>
/* 早期修复CSS */
.early-fixed {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.ef-row {
    display: flex !important;
    flex-wrap: wrap !important;
    align-items: center !important;
    margin-bottom: 12px !important;
    gap: 12px !important;
}

.ef-col-label {
    flex: 0 0 140px !important;
    min-width: 140px !important;
}

.ef-col-select {
    flex: 0 0 180px !important;
    min-width: 180px !important;
}

.ef-col-input {
    flex: 1 !important;
    min-width: 150px !important;
}

.ef-col-buttons {
    flex: 0 0 auto !important;
}

.ef-col-full {
    flex: 1 !important;
    width: 100% !important;
}

.ef-label {
    font-weight: 500 !important;
    color: #495057 !important;
    margin-bottom: 0 !important;
    white-space: nowrap !important;
    display: block !important;
}

.ef-input, .ef-select, .ef-textarea {
    width: 100% !important;
    padding: 8px 12px !important;
    border: 1px solid #ced4da !important;
    border-radius: 4px !important;
    font-size: 14px !important;
}

.ef-input:focus, .ef-select:focus, .ef-textarea:focus {
    border-color: #007bff !important;
    box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25) !important;
    outline: none !important;
}

.ef-textarea {
    resize: vertical !important;
    min-height: 80px !important;
}

.ef-btn-group {
    display: flex !important;
    gap: 4px !important;
}

.ef-btn {
    padding: 6px 12px !important;
    font-size: 12px !important;
    border-radius: 4px !important;
    white-space: nowrap !important;
}

.ef-dropzone {
    border: 2px dashed #007bff !important;
    border-radius: 6px !important;
    padding: 20px !important;
    text-align: center !important;
    background: #f8f9fa !important;
    cursor: pointer !important;
    min-height: 80px !important;
}

.ef-dropzone:hover {
    border-color: #0056b3 !important;
    background: #e9ecef !important;
}

.ef-dz-message {
    margin: 0 !important;
}

.ef-upload-icon {
    font-size: 24px !important;
    margin-bottom: 8px !important;
}

.ef-badge {
    margin: 2px 4px !important;
    padding: 4px 8px !important;
    cursor: pointer !important;
    border-radius: 12px !important;
    transition: all 0.2s ease !important;
}

.ef-badge:hover {
    transform: translateY(-1px) !important;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1) !important;
}

.ef-radio-group {
    display: flex !important;
    flex-wrap: wrap !important;
    gap: 16px !important;
}

.ef-selectize {
    min-height: 100px !important;
}

.ef-excel-area {
    padding: 16px !important;
}

.ef-excel-zone {
    border: 2px dashed #28a745 !important;
    border-radius: 6px !important;
    padding: 20px !important;
    text-align: center !important;
    background: #f8fff9 !important;
    cursor: pointer !important;
    transition: all 0.2s ease !important;
}

.ef-excel-zone:hover {
    border-color: #1e7e34 !important;
    background: #e6ffed !important;
}

.ef-excel-icon {
    font-size: 32px !important;
    margin-bottom: 8px !important;
}

.ef-time-group {
    display: flex !important;
    gap: 8px !important;
}

.ef-time-group input {
    flex: 1 !important;
}

/* 响应式设计 */
@media (max-width: 768px) {
    .ef-row {
        flex-direction: column !important;
        align-items: stretch !important;
    }
    
    .ef-col-label,
    .ef-col-select,
    .ef-col-input,
    .ef-col-buttons {
        flex: none !important;
        width: 100% !important;
        min-width: auto !important;
    }
    
    .ef-btn-group {
        flex-direction: column !important;
    }
    
    .ef-radio-group {
        flex-direction: column !important;
    }
}
</style>`;
    }
    
    /**
     * 早期拦截并替换方法
     */
    function interceptEarly() {
        // 检查是否已经存在MessageBroadcastUI
        if (window.MessageBroadcastUI) {
            console.log('🔧 [早期拦截] MessageBroadcastUI已存在，立即替换');
            replaceMethod();
            return true;
        }
        
        // 如果不存在，监听其创建
        console.log('🔧 [早期拦截] MessageBroadcastUI不存在，开始监听...');
        
        // 使用Object.defineProperty监听window对象
        let _MessageBroadcastUI = null;
        Object.defineProperty(window, 'MessageBroadcastUI', {
            get: function() {
                return _MessageBroadcastUI;
            },
            set: function(value) {
                console.log('🔧 [早期拦截] 检测到MessageBroadcastUI被设置');
                _MessageBroadcastUI = value;
                
                // 立即替换方法
                if (value && value.buildDialogHTML) {
                    setTimeout(() => {
                        replaceMethod();
                    }, 0);
                }
            },
            configurable: true
        });
        
        return false;
    }
    
    /**
     * 替换方法
     */
    function replaceMethod() {
        if (window.MessageBroadcastUI && window.MessageBroadcastUI.buildDialogHTML) {
            console.log('🔧 [早期拦截] 替换buildDialogHTML方法');
            
            // 保存原始方法
            const originalBuildDialogHTML = window.MessageBroadcastUI.buildDialogHTML;
            
            // 替换为修复版本
            window.MessageBroadcastUI.buildDialogHTML = function() {
                console.log('🔧 [早期拦截] 使用修复后的HTML模板');
                return getFixedHTML();
            };
            
            console.log('✅ [早期拦截] buildDialogHTML已替换');
        } else {
            console.log('❌ [早期拦截] MessageBroadcastUI或buildDialogHTML不存在');
        }
    }
    
    /**
     * 手动应用修复
     */
    window.applyEarlyUIFix = function() {
        console.log('🔧 [手动修复] 应用早期UI修复');
        replaceMethod();
    };
    
    // 立即执行拦截
    interceptEarly();
    
    console.log('✅ [早期拦截] 早期UI拦截已设置');
    console.log('💡 [使用说明] 手动修复: window.applyEarlyUIFix()');
})();
