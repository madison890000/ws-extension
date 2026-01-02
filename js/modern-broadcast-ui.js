/**
 * 现代化消息群发UI
 * 重新设计的稳定、响应式界面
 */

(function modernBroadcastUI() {
    console.log('🎨 [现代化群发UI] 开始加载现代化界面...');
    
    /**
     * 现代化对话框HTML模板
     */
    function getModernDialogHTML() {
        return `
<div class="modern-broadcast-dialog">
    <div class="modern-broadcast-container">
        <!-- 头部标题区 -->
        <div class="modern-header">
            <div class="header-icon">
                <i class="mdi mdi-send-circle"></i>
            </div>
            <div class="header-content">
                <h4 class="header-title">消息群发</h4>
                <p class="header-subtitle">批量发送消息到联系人或群组</p>
            </div>
        </div>

        <!-- 主要内容区 -->
        <div class="modern-content">
            <!-- 定时发送设置 -->
            <div class="modern-section">
                <div class="section-header">
                    <i class="mdi mdi-clock-outline"></i>
                    <span>定时发送</span>
                </div>
                <div class="section-content">
                    <div class="modern-checkbox">
                        <input type="checkbox" id="modernScheduleEnabled" class="modern-checkbox-input">
                        <label for="modernScheduleEnabled" class="modern-checkbox-label">
                            启用定时发送
                        </label>
                    </div>
                    <div id="modernScheduleContainer" class="schedule-container" style="display: none;">
                        <div class="schedule-inputs">
                            <div class="input-group">
                                <label>发送日期</label>
                                <input type="date" id="modernScheduleDate" class="modern-input">
                            </div>
                            <div class="input-group">
                                <label>发送时间</label>
                                <input type="time" id="modernScheduleTime" class="modern-input">
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 消息内容 -->
            <div class="modern-section">
                <div class="section-header">
                    <i class="mdi mdi-message-text"></i>
                    <span>消息内容</span>
                </div>
                <div class="section-content">
                    <!-- 模板管理 -->
                    <div class="template-controls">
                        <div class="template-row">
                            <select id="modernTemplateSelect" class="modern-select">
                                <option value="">选择模板</option>
                            </select>
                            <input type="text" id="modernTemplateName" class="modern-input" placeholder="模板名称">
                            <button type="button" id="modernSaveTemplate" class="modern-btn modern-btn-success">保存</button>
                            <button type="button" id="modernDeleteTemplate" class="modern-btn modern-btn-danger">删除</button>
                        </div>
                    </div>
                    
                    <!-- 消息文本 -->
                    <div class="message-input-container">
                        <textarea id="modernMessageText" class="modern-textarea" rows="4" 
                            placeholder="输入要发送的消息内容..."></textarea>
                        <div class="variable-tags">
                            <span class="variable-tag" data-variable="%nc">
                                <i class="mdi mdi-account"></i> 联系人姓名
                            </span>
                            <span class="variable-tag" data-variable="%nr">
                                <i class="mdi mdi-account-details"></i> 真实姓名
                            </span>
                            <span class="variable-tag" data-variable="%sa">
                                <i class="mdi mdi-hand-wave"></i> 问候语
                            </span>
                        </div>
                    </div>

                    <!-- 媒体上传 -->
                    <div class="media-upload-container">
                        <div id="modernDropzone" class="modern-dropzone">
                            <div class="dropzone-content">
                                <i class="mdi mdi-cloud-upload dropzone-icon"></i>
                                <p class="dropzone-text">拖放文件到这里或点击上传</p>
                                <p class="dropzone-hint">支持图片、视频、音频、文档</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 接收者选择 -->
            <div class="modern-section">
                <div class="section-header">
                    <i class="mdi mdi-account-group"></i>
                    <span>接收者</span>
                </div>
                <div class="section-content">
                    <!-- 联系人组管理 -->
                    <div class="contact-group-controls">
                        <div class="contact-group-row">
                            <select id="modernContactGroupSelect" class="modern-select">
                                <option value="">选择联系人组</option>
                            </select>
                            <input type="text" id="modernContactGroupName" class="modern-input" placeholder="联系人组名称">
                            <button type="button" id="modernSaveContactGroup" class="modern-btn modern-btn-success">保存</button>
                            <button type="button" id="modernDeleteContactGroup" class="modern-btn modern-btn-danger">删除</button>
                        </div>
                    </div>

                    <!-- 接收者类型选择 -->
                    <div class="recipient-type-tabs">
                        <div class="tab-buttons">
                            <button type="button" class="tab-button active" data-type="contacts">
                                <i class="mdi mdi-account-multiple"></i>
                                联系人
                            </button>
                            <button type="button" class="tab-button" data-type="groups">
                                <i class="mdi mdi-account-group"></i>
                                群组
                            </button>
                            <button type="button" class="tab-button" data-type="excel">
                                <i class="mdi mdi-file-excel"></i>
                                Excel文件
                            </button>
                        </div>
                        
                        <div class="tab-content">
                            <div id="modernContactsTab" class="tab-panel active">
                                <select id="modernContacts" class="modern-multiselect" multiple>
                                    <option value="">选择联系人...</option>
                                </select>
                            </div>
                            
                            <div id="modernGroupsTab" class="tab-panel">
                                <select id="modernGroups" class="modern-multiselect" multiple>
                                    <option value="">选择群组...</option>
                                </select>
                            </div>
                            
                            <div id="modernExcelTab" class="tab-panel">
                                <div class="excel-upload">
                                    <input type="file" id="modernExcelFile" accept=".xlsx,.xls,.csv" class="modern-file-input">
                                    <label for="modernExcelFile" class="modern-file-label">
                                        <i class="mdi mdi-file-excel"></i>
                                        选择Excel文件
                                    </label>
                                    <p class="file-hint">支持 .xlsx, .xls, .csv 格式</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 发送进度 -->
            <div id="modernProgressSection" class="modern-section" style="display: none;">
                <div class="section-header">
                    <i class="mdi mdi-progress-clock"></i>
                    <span>发送进度</span>
                </div>
                <div class="section-content">
                    <div class="progress-container">
                        <div class="progress-bar">
                            <div id="modernProgressBar" class="progress-fill"></div>
                        </div>
                        <div class="progress-text">
                            <span id="modernProgressText">准备发送...</span>
                            <span id="modernProgressPercent">0%</span>
                        </div>
                    </div>
                    <div class="progress-controls">
                        <button type="button" id="modernPauseBtn" class="modern-btn modern-btn-warning">
                            <i class="mdi mdi-pause"></i> 暂停
                        </button>
                        <button type="button" id="modernStopBtn" class="modern-btn modern-btn-danger">
                            <i class="mdi mdi-stop"></i> 停止
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- 底部操作区 -->
        <div class="modern-footer">
            <button type="button" id="modernCancelBtn" class="modern-btn modern-btn-secondary">
                <i class="mdi mdi-close"></i> 取消
            </button>
            <button type="button" id="modernSendBtn" class="modern-btn modern-btn-primary">
                <i class="mdi mdi-send"></i> 发送消息
            </button>
        </div>
    </div>
</div>`;
    }

    /**
     * 现代化CSS样式
     */
    function addModernStyles() {
        const style = document.createElement('style');
        style.id = 'modern-broadcast-styles';
        style.textContent = `
/* 现代化消息群发UI样式 */
.modern-broadcast-dialog {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background: #ffffff;
    border-radius: 12px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
    overflow: hidden;
    max-width: 900px;
    width: 100%;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
}

.modern-broadcast-container {
    display: flex;
    flex-direction: column;
    height: 100%;
}

/* 头部样式 */
.modern-header {
    background: #f8f9fa;
    color: #495057;
    padding: 20px 24px;
    display: flex;
    align-items: center;
    gap: 16px;
    border-bottom: 1px solid #dee2e6;
}

.header-icon {
    font-size: 32px;
    opacity: 0.9;
}

.header-content {
    flex: 1;
}

.header-title {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
}

.header-subtitle {
    margin: 4px 0 0 0;
    font-size: 14px;
    opacity: 0.8;
}

/* 内容区域 */
.modern-content {
    flex: 1;
    padding: 24px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 24px;
}

/* 区块样式 */
.modern-section {
    background: #f8f9fa;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid #e9ecef;
}

.section-header {
    background: #ffffff;
    padding: 16px 20px;
    border-bottom: 1px solid #e9ecef;
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
    color: #495057;
}

.section-header i {
    color: #6c757d;
}

.section-content {
    padding: 20px;
}

/* 表单控件 */
.modern-input, .modern-select, .modern-textarea {
    width: 100%;
    padding: 12px 16px;
    border: 2px solid #e9ecef;
    border-radius: 8px;
    font-size: 14px;
    transition: all 0.2s ease;
    background: #ffffff;
}

.modern-input:focus, .modern-select:focus, .modern-textarea:focus {
    outline: none;
    border-color: #007bff;
    box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.1);
}

.modern-textarea {
    resize: vertical;
    min-height: 100px;
}

/* 按钮样式 */
.modern-btn {
    padding: 10px 20px;
    border: none;
    border-radius: 6px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    text-decoration: none;
}

.modern-btn-primary {
    background: #007bff;
    color: white;
}

.modern-btn-primary:hover {
    background: #0056b3;
    transform: translateY(-1px);
}

.modern-btn-success {
    background: #28a745;
    color: white;
}

.modern-btn-success:hover {
    background: #218838;
}

.modern-btn-danger {
    background: #dc3545;
    color: white;
}

.modern-btn-danger:hover {
    background: #c82333;
}

.modern-btn-warning {
    background: #ffc107;
    color: #212529;
}

.modern-btn-warning:hover {
    background: #e0a800;
}

.modern-btn-secondary {
    background: #6c757d;
    color: white;
}

.modern-btn-secondary:hover {
    background: #5a6268;
}

/* 复选框样式 */
.modern-checkbox {
    display: flex;
    align-items: center;
    gap: 12px;
}

.modern-checkbox-input {
    width: 18px;
    height: 18px;
    accent-color: #007bff;
}

.modern-checkbox-label {
    font-weight: 500;
    cursor: pointer;
    margin: 0;
}

/* 定时发送容器 */
.schedule-container {
    margin-top: 16px;
    padding-top: 16px;
    border-top: 1px solid #e9ecef;
}

.schedule-inputs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
}

.input-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.input-group label {
    font-size: 13px;
    font-weight: 500;
    color: #6c757d;
}

/* 模板控件 */
.template-controls, .contact-group-controls {
    margin-bottom: 20px;
}

.template-row, .contact-group-row {
    display: grid;
    grid-template-columns: 2fr 2fr 1fr 1fr;
    gap: 12px;
    align-items: end;
}

/* 消息输入容器 */
.message-input-container {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.variable-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.variable-tag {
    background: #e3f2fd;
    color: #1976d2;
    padding: 6px 12px;
    border-radius: 16px;
    font-size: 12px;
    cursor: pointer;
    transition: all 0.2s ease;
    display: flex;
    align-items: center;
    gap: 4px;
}

.variable-tag:hover {
    background: #bbdefb;
    transform: translateY(-1px);
}

/* 媒体上传 */
.media-upload-container {
    margin-top: 16px;
}

.modern-dropzone {
    border: 2px dashed #667eea;
    border-radius: 8px;
    padding: 40px 20px;
    text-align: center;
    background: #f8f9ff;
    transition: all 0.2s ease;
    cursor: pointer;
}

.modern-dropzone:hover {
    border-color: #5a6fd8;
    background: #f0f4ff;
}

.dropzone-icon {
    font-size: 48px;
    color: #667eea;
    margin-bottom: 12px;
}

.dropzone-text {
    font-size: 16px;
    font-weight: 500;
    color: #495057;
    margin: 0 0 4px 0;
}

.dropzone-hint {
    font-size: 13px;
    color: #6c757d;
    margin: 0;
}

/* 标签页 */
.recipient-type-tabs {
    margin-top: 16px;
}

.tab-buttons {
    display: flex;
    background: #e9ecef;
    border-radius: 8px;
    padding: 4px;
    margin-bottom: 16px;
}

.tab-button {
    flex: 1;
    padding: 12px 16px;
    border: none;
    background: transparent;
    border-radius: 6px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
}

.tab-button.active {
    background: #667eea;
    color: white;
}

.tab-button:not(.active):hover {
    background: #dee2e6;
}

.tab-panel {
    display: none;
}

.tab-panel.active {
    display: block;
}

.modern-multiselect {
    min-height: 120px;
}

/* Excel上传 */
.excel-upload {
    text-align: center;
    padding: 20px;
}

.modern-file-input {
    display: none;
}

.modern-file-label {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 12px 24px;
    background: #28a745;
    color: white;
    border-radius: 6px;
    cursor: pointer;
    font-weight: 500;
    transition: all 0.2s ease;
}

.modern-file-label:hover {
    background: #218838;
    transform: translateY(-1px);
}

.file-hint {
    margin-top: 8px;
    font-size: 13px;
    color: #6c757d;
}

/* 进度条 */
.progress-container {
    margin-bottom: 16px;
}

.progress-bar {
    width: 100%;
    height: 8px;
    background: #e9ecef;
    border-radius: 4px;
    overflow: hidden;
    margin-bottom: 8px;
}

.progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #667eea, #764ba2);
    width: 0%;
    transition: width 0.3s ease;
}

.progress-text {
    display: flex;
    justify-content: space-between;
    font-size: 14px;
    color: #6c757d;
}

.progress-controls {
    display: flex;
    gap: 12px;
}

/* 底部操作区 */
.modern-footer {
    padding: 20px 24px;
    border-top: 1px solid #e9ecef;
    background: #f8f9fa;
    display: flex;
    justify-content: flex-end;
    gap: 12px;
}

/* 响应式设计 */
@media (max-width: 768px) {
    .modern-broadcast-dialog {
        margin: 10px;
        max-height: calc(100vh - 20px);
    }
    
    .template-row, .contact-group-row {
        grid-template-columns: 1fr;
        gap: 8px;
    }
    
    .schedule-inputs {
        grid-template-columns: 1fr;
    }
    
    .tab-buttons {
        flex-direction: column;
    }
    
    .modern-footer {
        flex-direction: column-reverse;
    }
}

/* 动画效果 */
@keyframes slideIn {
    from {
        opacity: 0;
        transform: translateY(20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.modern-broadcast-dialog {
    animation: slideIn 0.3s ease-out;
}
`;
        
        document.head.appendChild(style);
        console.log('🎨 [现代化群发UI] CSS样式已添加');
    }

    /**
     * 替换原有的buildDialogHTML方法
     */
    function enhanceMessageBroadcastUI() {
        if (window.MessageBroadcastUI) {
            // 保存原始方法
            const originalBuildDialogHTML = window.MessageBroadcastUI.buildDialogHTML;
            
            // 替换为现代化版本
            window.MessageBroadcastUI.buildDialogHTML = function() {
                console.log('🎨 [现代化群发UI] 使用现代化对话框HTML');
                return getModernDialogHTML();
            };
            
            // 增强show方法以应用现代化样式
            const originalShow = window.MessageBroadcastUI.show;
            window.MessageBroadcastUI.show = function() {
                console.log('🎨 [现代化群发UI] 显示现代化对话框');
                
                // 调用原始show方法
                const result = originalShow.call(this);
                
                // 应用现代化样式和事件绑定
                setTimeout(() => {
                    setupModernEventHandlers();
                    setupModernFunctionality();
                }, 200);
                
                return result;
            };
            
            console.log('✅ [现代化群发UI] MessageBroadcastUI已增强');
        }
    }

    /**
     * 设置现代化事件处理器
     */
    function setupModernEventHandlers() {
        // 定时发送切换
        const scheduleCheckbox = document.getElementById('modernScheduleEnabled');
        const scheduleContainer = document.getElementById('modernScheduleContainer');
        
        if (scheduleCheckbox && scheduleContainer) {
            scheduleCheckbox.addEventListener('change', function() {
                scheduleContainer.style.display = this.checked ? 'block' : 'none';
            });
        }

        // 标签页切换
        const tabButtons = document.querySelectorAll('.tab-button');
        const tabPanels = document.querySelectorAll('.tab-panel');
        
        tabButtons.forEach(button => {
            button.addEventListener('click', function() {
                const targetType = this.dataset.type;
                
                // 更新按钮状态
                tabButtons.forEach(btn => btn.classList.remove('active'));
                this.classList.add('active');
                
                // 更新面板显示
                tabPanels.forEach(panel => panel.classList.remove('active'));
                const targetPanel = document.getElementById(`modern${targetType.charAt(0).toUpperCase() + targetType.slice(1)}Tab`);
                if (targetPanel) {
                    targetPanel.classList.add('active');
                }
            });
        });

        // 变量标签点击
        const variableTags = document.querySelectorAll('.variable-tag');
        const messageTextarea = document.getElementById('modernMessageText');
        
        variableTags.forEach(tag => {
            tag.addEventListener('click', function() {
                const variable = this.dataset.variable;
                if (messageTextarea && variable) {
                    const cursorPos = messageTextarea.selectionStart;
                    const textBefore = messageTextarea.value.substring(0, cursorPos);
                    const textAfter = messageTextarea.value.substring(cursorPos);
                    messageTextarea.value = textBefore + variable + textAfter;
                    messageTextarea.focus();
                    messageTextarea.setSelectionRange(cursorPos + variable.length, cursorPos + variable.length);
                }
            });
        });

        console.log('🎨 [现代化群发UI] 事件处理器已设置');
    }

    /**
     * 设置现代化功能
     */
    function setupModernFunctionality() {
        // 映射新旧ID，确保原有功能正常工作
        const idMappings = {
            'modernScheduleEnabled': 'msgBroadcastScheduleEnabled',
            'modernScheduleDate': 'msgBroadcastScheduleDate',
            'modernScheduleTime': 'msgBroadcastScheduleTime',
            'modernTemplateSelect': 'msgBroadcastTemplateSelect',
            'modernTemplateName': 'msgBroadcastTemplateName',
            'modernMessageText': 'msgBroadcastText',
            'modernContactGroupSelect': 'msgBroadcastContactGroupSelect',
            'modernContactGroupName': 'msgBroadcastContactGroupName',
            'modernContacts': 'msgBroadcastContacts',
            'modernGroups': 'msgBroadcastGroups'
        };

        // 同步新旧元素的值
        Object.entries(idMappings).forEach(([modernId, oldId]) => {
            const modernElement = document.getElementById(modernId);
            const oldElement = document.getElementById(oldId);
            
            if (modernElement && oldElement) {
                // 同步值变化
                modernElement.addEventListener('input', function() {
                    oldElement.value = this.value;
                    oldElement.dispatchEvent(new Event('input', { bubbles: true }));
                });
                
                modernElement.addEventListener('change', function() {
                    oldElement.value = this.value;
                    oldElement.dispatchEvent(new Event('change', { bubbles: true }));
                });
            }
        });

        console.log('🎨 [现代化群发UI] 功能映射已设置');
    }

    /**
     * 手动应用现代化UI
     */
    window.applyModernBroadcastUI = function() {
        console.log('🔧 [手动应用] 应用现代化消息群发UI');
        addModernStyles();
        enhanceMessageBroadcastUI();
    };

    /**
     * 初始化现代化UI
     */
    function init() {
        // 添加现代化样式
        addModernStyles();
        
        // 等待MessageBroadcastUI加载后增强
        setTimeout(() => {
            enhanceMessageBroadcastUI();
        }, 1000);
        
        setTimeout(() => {
            enhanceMessageBroadcastUI();
        }, 3000);
        
        console.log('✅ [现代化群发UI] 初始化完成');
    }

    // 立即初始化
    init();
    
    console.log('✅ [现代化群发UI] 现代化消息群发UI已加载');
    console.log('💡 [使用说明] 手动应用: window.applyModernBroadcastUI()');
})();
