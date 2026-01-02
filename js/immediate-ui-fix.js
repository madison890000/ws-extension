/**
 * 立即UI修复 - 简单直接的方法替换
 */

console.log('🔧 [立即修复] 开始简单UI修复...');

// 立即执行修复
(function immediateUIFix() {
    
    /**
     * 简单的修复版HTML
     */
    function getSimpleFixedHTML() {
        const getText = window.getMessageBroadcastText || function(key) { return key; };
        
        return `
<div id="msgBroadcastDialog" class="msg-broadcast-container simple-fixed">
    <div class="card mb-2">
        <div class="card-body" style="padding: 20px;">

            <!-- 定时发送 -->
            <div class="form-group mb-3">
                <div class="custom-control custom-checkbox">
                    <input type="checkbox" class="custom-control-input" id="msgBroadcastScheduleEnabled">
                    <label class="custom-control-label" for="msgBroadcastScheduleEnabled">
                        <i class="mdi mdi-clock-outline"></i> <strong>启用定时发送</strong>
                    </label>
                </div>
            </div>
            
            <!-- 定时发送时间 -->
            <div id="msgBroadcastScheduleContainer" class="mb-3" style="display: none;">
                <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">
                    <label style="min-width: 80px; font-weight: 500;">发送时间:</label>
                    <input type="date" id="msgBroadcastScheduleDate" class="form-control" style="width: 150px;">
                    <input type="time" id="msgBroadcastScheduleTime" class="form-control" style="width: 120px;">
                </div>
            </div>

            <!-- 模板管理 -->
            <div class="mb-3">
                <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin-bottom: 12px;">
                    <label style="min-width: 80px; font-weight: 500;">选择模板:</label>
                    <select id="msgBroadcastTemplateSelect" class="form-control" style="width: 200px;">
                        <option value="">-- 选择模板 --</option>
                    </select>
                    <label style="min-width: 80px; font-weight: 500;">模板名称:</label>
                    <input type="text" id="msgBroadcastTemplateName" class="form-control" style="width: 150px;" placeholder="输入模板名称">
                    <button type="button" id="msgBroadcastSaveTemplate" class="btn btn-success btn-sm">保存</button>
                    <button type="button" id="msgBroadcastDeleteTemplate" class="btn btn-danger btn-sm">删除</button>
                </div>
            </div>
            
            <!-- 消息文本 -->
            <div class="form-group mb-3">
                <div style="display: flex; gap: 12px; align-items: flex-start; flex-wrap: wrap;">
                    <label style="min-width: 80px; font-weight: 500; padding-top: 8px;">消息文本:</label>
                    <div style="flex: 1; min-width: 300px;">
                        <textarea id="msgBroadcastText" class="form-control" rows="4" placeholder="输入要发送的消息内容..."></textarea>
                        <small class="form-text text-muted mt-2">
                            <strong>变量插入:</strong>
                            <span class="badge badge-info mr-1 insert-variable-btn" data-variable="%nc" style="cursor: pointer;">联系人姓名</span>
                            <span class="badge badge-info mr-1 insert-variable-btn" data-variable="%nr" style="cursor: pointer;">真实姓名</span>
                            <span class="badge badge-info mr-1 insert-variable-btn" data-variable="%sa" style="cursor: pointer;">问候语</span>
                        </small>
                    </div>
                </div>
            </div>

            <!-- 媒体上传 -->
            <div class="form-group mb-3">
                <div style="display: flex; gap: 12px; align-items: flex-start; flex-wrap: wrap;">
                    <label style="min-width: 80px; font-weight: 500; padding-top: 8px;">添加媒体:</label>
                    <div style="flex: 1; min-width: 300px;">
                        <div id="msgBroadcastDropzone" class="dropzone" style="border: 2px dashed #007bff; border-radius: 6px; padding: 20px; text-align: center; background: #f8f9fa; cursor: pointer;">
                            <div class="dz-message">
                                <i class="text-primary mdi mdi-cloud-upload" style="font-size: 24px;"></i>
                                <span class="ml-2">拖放文件到这里或点击上传</span>
                                <small class="text-muted d-block mt-1">支持图片、视频、音频、文档</small>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <hr style="margin: 20px 0;">

            <!-- 联系人组管理 -->
            <div class="mb-3">
                <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin-bottom: 12px;">
                    <label style="min-width: 80px; font-weight: 500;">联系人组:</label>
                    <select id="msgBroadcastContactGroupSelect" class="form-control" style="width: 200px;">
                        <option value="">-- 选择联系人组 --</option>
                    </select>
                    <label style="min-width: 80px; font-weight: 500;">组名称:</label>
                    <input type="text" id="msgBroadcastContactGroupName" class="form-control" style="width: 150px;" placeholder="输入组名称">
                    <button type="button" id="msgBroadcastSaveContactGroup" class="btn btn-success btn-sm">保存</button>
                    <button type="button" id="msgBroadcastDeleteContactGroup" class="btn btn-danger btn-sm">删除</button>
                </div>
            </div>
            
            <!-- 接收者类型 -->
            <div class="form-group mb-2">
                <div style="display: flex; gap: 20px; flex-wrap: wrap;">
                    <div class="custom-control custom-radio">
                        <input type="radio" id="recipientTypeContacts" name="recipientType" class="custom-control-input" value="contacts" checked>
                        <label class="custom-control-label" for="recipientTypeContacts">联系人</label>
                    </div>
                    <div class="custom-control custom-radio">
                        <input type="radio" id="recipientTypeGroups" name="recipientType" class="custom-control-input" value="groups">
                        <label class="custom-control-label" for="recipientTypeGroups">群组</label>
                    </div>
                    <div class="custom-control custom-radio">
                        <input type="radio" id="recipientTypeExcel" name="recipientType" class="custom-control-input" value="excel">
                        <label class="custom-control-label" for="recipientTypeExcel">Excel文件</label>
                    </div>
                </div>
            </div>

            <!-- 联系人选择器 -->
            <div id="recipientSelectContainer" class="mb-3">
                <div id="recipientSelectContacts" class="recipient-select-panel">
                    <select id="msgBroadcastContacts" class="selectize-contacts" multiple style="min-height: 100px;">
                        <option value="">选择联系人...</option>
                    </select>
                </div>

                <div id="recipientSelectGroups" class="recipient-select-panel" style="display:none;">
                    <select id="msgBroadcastGroups" class="selectize-groups" multiple style="min-height: 100px;">
                        <option value="">选择群组...</option>
                    </select>
                </div>

                <div id="recipientSelectExcel" class="recipient-select-panel" style="display:none;">
                    <div style="padding: 20px; border: 2px dashed #28a745; border-radius: 6px; text-align: center; background: #f8fff9; cursor: pointer;" onclick="document.getElementById('msgBroadcastExcelFile').click();">
                        <input type="file" id="msgBroadcastExcelFile" accept=".xlsx,.xls,.csv" style="display: none;">
                        <i class="mdi mdi-file-excel text-success" style="font-size: 32px;"></i>
                        <p class="mb-1">点击选择Excel文件</p>
                        <small class="text-muted">支持 .xlsx, .xls, .csv 格式</small>
                    </div>
                </div>
            </div>

        </div>
    </div>
</div>

<style>
.simple-fixed .form-control {
    padding: 8px 12px;
    border: 1px solid #ced4da;
    border-radius: 4px;
    font-size: 14px;
}

.simple-fixed .form-control:focus {
    border-color: #007bff;
    box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25);
}

.simple-fixed .btn {
    padding: 6px 12px;
    font-size: 12px;
    border-radius: 4px;
}

.simple-fixed .badge {
    padding: 4px 8px;
    cursor: pointer;
    border-radius: 12px;
    margin: 2px;
}

.simple-fixed .badge:hover {
    transform: translateY(-1px);
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.simple-fixed .dropzone:hover {
    border-color: #0056b3;
    background: #e9ecef;
}

@media (max-width: 768px) {
    .simple-fixed div[style*="display: flex"] {
        flex-direction: column !important;
        align-items: stretch !important;
    }
    
    .simple-fixed div[style*="display: flex"] > * {
        width: 100% !important;
        min-width: auto !important;
        margin-bottom: 8px;
    }
}
</style>`;
    }
    
    /**
     * 立即替换方法
     */
    function replaceMethodsNow() {
        console.log('🔧 [立即修复] 开始替换方法...');
        
        if (window.MessageBroadcastUI) {
            console.log('🔧 [立即修复] 找到MessageBroadcastUI，立即替换');
            
            // 替换buildDialogHTML
            window.MessageBroadcastUI.buildDialogHTML = function() {
                console.log('🔧 [立即修复] 使用修复后的HTML');
                return getSimpleFixedHTML();
            };
            
            // 替换show方法
            const originalShow = window.MessageBroadcastUI.show;
            window.MessageBroadcastUI.show = function() {
                console.log('🔧 [立即修复] 使用修复后的show方法');
                
                const result = originalShow.call(this);
                
                // 立即绑定事件
                setTimeout(() => {
                    bindSimpleEvents();
                }, 200);
                
                return result;
            };
            
            console.log('✅ [立即修复] 方法替换完成');
            return true;
        } else {
            console.log('❌ [立即修复] MessageBroadcastUI未找到');
            return false;
        }
    }
    
    /**
     * 绑定简单事件
     */
    function bindSimpleEvents() {
        console.log('🔧 [立即修复] 绑定事件...');
        
        // 定时发送切换
        const scheduleCheckbox = document.getElementById('msgBroadcastScheduleEnabled');
        const scheduleContainer = document.getElementById('msgBroadcastScheduleContainer');
        
        if (scheduleCheckbox && scheduleContainer) {
            scheduleCheckbox.addEventListener('change', function() {
                scheduleContainer.style.display = this.checked ? 'block' : 'none';
            });
        }
        
        // 变量插入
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
        
        // 接收者类型切换
        const recipientRadios = document.querySelectorAll('input[name="recipientType"]');
        recipientRadios.forEach(radio => {
            radio.addEventListener('change', function() {
                const panels = document.querySelectorAll('.recipient-select-panel');
                panels.forEach(panel => panel.style.display = 'none');
                
                const targetPanel = document.getElementById(`recipientSelect${this.value.charAt(0).toUpperCase() + this.value.slice(1)}`);
                if (targetPanel) {
                    targetPanel.style.display = 'block';
                }
            });
        });
        
        console.log('✅ [立即修复] 事件绑定完成');
    }
    
    // 立即执行
    if (replaceMethodsNow()) {
        console.log('✅ [立即修复] 修复完成，现在可以测试了');
    } else {
        console.log('⏳ [立即修复] MessageBroadcastUI未就绪，等待加载...');
        
        // 等待加载
        let attempts = 0;
        const checkInterval = setInterval(() => {
            attempts++;
            if (window.MessageBroadcastUI) {
                console.log('🔧 [立即修复] MessageBroadcastUI已加载，开始修复');
                replaceMethodsNow();
                clearInterval(checkInterval);
            } else if (attempts > 20) {
                console.log('❌ [立即修复] 等待超时');
                clearInterval(checkInterval);
            }
        }, 500);
    }
    
})();

// 导出手动修复函数
window.applyImmediateUIFix = function() {
    console.log('🔧 [手动修复] 立即应用UI修复');
    
    if (window.MessageBroadcastUI) {
        window.MessageBroadcastUI.buildDialogHTML = function() {
            return getSimpleFixedHTML();
        };
        console.log('✅ [手动修复] buildDialogHTML已替换');
    } else {
        console.log('❌ [手动修复] MessageBroadcastUI未找到');
    }
};

console.log('✅ [立即修复] 立即UI修复脚本已加载');
console.log('💡 [使用说明] 手动修复: window.applyImmediateUIFix()');
