/**
 * 全新的消息群发UI - 彻底解决错位问题
 * 使用现代化的CSS Grid和Flexbox布局
 */

window.MessageBroadcastUINew = {
    dialog: null,
    dropzone: null,
    selectedContacts: [],
    selectedFile: null,
    isInitialized: false,

    /**
     * 显示发送对话框
     */
    show: function() {
        console.log('[MessageBroadcastNew] ========================================');
        console.log('[MessageBroadcastNew] 🚀 启动全新UI界面');
        console.log('[MessageBroadcastNew] ========================================');
        
        // 清理之前的状态
        this.cleanup();
        
        const html = this.buildDialogHTML();

        this.dialog = alertify.confirm(html,
            // OK callback
            async () => {
                await this.handleSend();
            },
            // Cancel callback
            () => {
                this.cleanup();
            }
        )
        .set('title', '<i class="mdi mdi-send-circle mr-2"></i>' + getMessageBroadcastText('moduleTitle'))
        .set('modal', false)
        .set('maximizable', true)
        .set('resizable', true)
        .set('transition', 'fade')
        .resizeTo('85%', '80%')
        .set('labels', {
            ok: getMessageBroadcastText('send'),
            cancel: getMessageBroadcastText('cancel')
        });

        // 等待DOM渲染后初始化
        setTimeout(() => {
            console.log('[MessageBroadcastNew] 🔧 开始初始化新UI组件');
            this.initializeNewUI();
        }, 200);
    },

    /**
     * 构建全新的对话框HTML
     */
    buildDialogHTML: function() {
        console.log('[MessageBroadcastNew] 🎨 构建全新UI HTML');
        
        const getText = getMessageBroadcastText;

        return `
<div id="msgBroadcastDialogNew" class="new-broadcast-ui">
    <!-- 全局样式 -->
    <style>
        .new-broadcast-ui {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            font-size: 14px;
            line-height: 1.5;
            color: #333;
            max-width: 100%;
            overflow-x: hidden;
        }

        .new-broadcast-ui * {
            box-sizing: border-box;
        }

        /* 主容器 */
        .nb-container {
            padding: 20px;
            background: #fff;
            border-radius: 8px;
        }

        /* 表单组 */
        .nb-form-group {
            margin-bottom: 24px;
            width: 100%;
        }

        .nb-form-group:last-child {
            margin-bottom: 0;
        }

        /* 标题 */
        .nb-section-title {
            font-size: 16px;
            font-weight: 600;
            color: #2c3e50;
            margin-bottom: 12px;
            padding-bottom: 8px;
            border-bottom: 2px solid #e9ecef;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        /* 表单行 */
        .nb-form-row {
            display: grid;
            grid-template-columns: 120px 1fr;
            gap: 16px;
            align-items: start;
            margin-bottom: 16px;
            width: 100%;
        }

        .nb-form-row.nb-full-width {
            grid-template-columns: 1fr;
        }

        .nb-form-row.nb-multi-col {
            grid-template-columns: 120px 200px 120px 1fr auto;
            gap: 12px;
            align-items: center;
        }

        /* 标签 */
        .nb-label {
            font-weight: 500;
            color: #495057;
            display: flex;
            align-items: center;
            gap: 6px;
            white-space: nowrap;
            padding-top: 8px;
        }

        /* 输入控件 */
        .nb-input, .nb-select, .nb-textarea {
            width: 100%;
            padding: 10px 12px;
            border: 1px solid #ced4da;
            border-radius: 6px;
            font-size: 14px;
            transition: all 0.2s ease;
            background: #fff;
        }

        .nb-input:focus, .nb-select:focus, .nb-textarea:focus {
            outline: none;
            border-color: #007bff;
            box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.1);
        }

        .nb-textarea {
            resize: vertical;
            min-height: 100px;
            font-family: inherit;
        }

        /* 按钮 */
        .nb-btn {
            padding: 8px 16px;
            border: none;
            border-radius: 6px;
            font-size: 13px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.2s ease;
            white-space: nowrap;
            display: inline-flex;
            align-items: center;
            gap: 6px;
        }

        .nb-btn-primary {
            background: #007bff;
            color: white;
        }

        .nb-btn-primary:hover {
            background: #0056b3;
            transform: translateY(-1px);
        }

        .nb-btn-success {
            background: #28a745;
            color: white;
        }

        .nb-btn-success:hover {
            background: #1e7e34;
            transform: translateY(-1px);
        }

        .nb-btn-danger {
            background: #dc3545;
            color: white;
        }

        .nb-btn-danger:hover {
            background: #c82333;
            transform: translateY(-1px);
        }

        /* 按钮组 */
        .nb-btn-group {
            display: flex;
            gap: 8px;
            flex-wrap: wrap;
        }

        /* 复选框和单选框 */
        .nb-checkbox, .nb-radio-group {
            margin-bottom: 16px;
        }

        .nb-radio-group {
            display: flex;
            gap: 20px;
            flex-wrap: wrap;
        }

        /* 文件上传区 */
        .nb-dropzone {
            border: 2px dashed #007bff;
            border-radius: 8px;
            padding: 30px;
            text-align: center;
            background: #f8f9fa;
            cursor: pointer;
            transition: all 0.2s ease;
            min-height: 120px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
        }

        .nb-dropzone:hover {
            border-color: #0056b3;
            background: #e9ecef;
            transform: translateY(-2px);
        }

        .nb-dropzone-icon {
            font-size: 32px;
            color: #007bff;
            margin-bottom: 8px;
        }

        .nb-dropzone-text {
            font-size: 16px;
            font-weight: 500;
            color: #495057;
            margin-bottom: 4px;
        }

        .nb-dropzone-hint {
            font-size: 12px;
            color: #6c757d;
        }

        /* 变量标签 */
        .nb-variables {
            margin-top: 12px;
        }

        .nb-variable-tag {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 6px 12px;
            background: #007bff;
            color: white;
            border-radius: 20px;
            font-size: 12px;
            cursor: pointer;
            margin: 2px 4px;
            transition: all 0.2s ease;
        }

        .nb-variable-tag:hover {
            background: #0056b3;
            transform: translateY(-1px);
            box-shadow: 0 2px 8px rgba(0, 123, 255, 0.3);
        }

        /* 分隔线 */
        .nb-divider {
            height: 1px;
            background: #e9ecef;
            margin: 24px 0;
            border: none;
        }

        /* 进度区域 */
        .nb-progress-section {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            margin-top: 20px;
            display: none;
        }

        /* 响应式设计 */
        @media (max-width: 768px) {
            .nb-form-row {
                grid-template-columns: 1fr;
                gap: 8px;
            }

            .nb-form-row.nb-multi-col {
                grid-template-columns: 1fr;
                gap: 12px;
            }

            .nb-label {
                padding-top: 0;
                margin-bottom: 4px;
            }

            .nb-btn-group {
                justify-content: stretch;
            }

            .nb-btn {
                flex: 1;
                justify-content: center;
            }

            .nb-radio-group {
                flex-direction: column;
                gap: 12px;
            }

            .nb-container {
                padding: 16px;
            }
        }

        /* 动画效果 */
        .nb-form-group {
            animation: fadeInUp 0.3s ease-out;
        }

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
    </style>

    <div class="nb-container">
        <!-- 定时发送设置 -->
        <div class="nb-form-group">
            <div class="nb-section-title">
                <i class="mdi mdi-clock-outline"></i>
                定时发送设置
            </div>
            
            <div class="nb-checkbox">
                <label class="custom-control custom-checkbox">
                    <input type="checkbox" class="custom-control-input" id="nbScheduleEnabled">
                    <span class="custom-control-label">启用定时发送</span>
                </label>
            </div>

            <div id="nbScheduleContainer" class="nb-form-row" style="display: none;">
                <div class="nb-label">
                    <i class="mdi mdi-calendar-clock"></i>
                    发送时间
                </div>
                <div style="display: flex; gap: 12px;">
                    <input type="date" id="nbScheduleDate" class="nb-input" style="flex: 1;">
                    <input type="time" id="nbScheduleTime" class="nb-input" style="flex: 1;">
                </div>
            </div>
        </div>

        <!-- 模板管理 -->
        <div class="nb-form-group">
            <div class="nb-section-title">
                <i class="mdi mdi-folder-outline"></i>
                模板管理
            </div>

            <div class="nb-form-row nb-multi-col">
                <div class="nb-label">选择模板</div>
                <select id="nbTemplateSelect" class="nb-select">
                    <option value="">-- 选择模板 --</option>
                </select>
                <div class="nb-label">模板名称</div>
                <input type="text" id="nbTemplateName" class="nb-input" placeholder="输入模板名称">
                <div class="nb-btn-group">
                    <button type="button" id="nbSaveTemplate" class="nb-btn nb-btn-success">
                        <i class="mdi mdi-content-save"></i>保存
                    </button>
                    <button type="button" id="nbDeleteTemplate" class="nb-btn nb-btn-danger">
                        <i class="mdi mdi-delete"></i>删除
                    </button>
                </div>
            </div>
        </div>

        <!-- 消息内容 -->
        <div class="nb-form-group">
            <div class="nb-section-title">
                <i class="mdi mdi-message-text-outline"></i>
                消息内容
            </div>

            <div class="nb-form-row">
                <div class="nb-label">消息文本</div>
                <div>
                    <textarea id="nbMessageText" class="nb-textarea" placeholder="输入要发送的消息内容..."></textarea>
                    <div class="nb-variables">
                        <strong style="color: #495057; font-size: 13px;">快速插入变量：</strong>
                        <span class="nb-variable-tag" data-variable="%nc">
                            <i class="mdi mdi-account"></i>联系人姓名
                        </span>
                        <span class="nb-variable-tag" data-variable="%nr">
                            <i class="mdi mdi-account-details"></i>真实姓名
                        </span>
                        <span class="nb-variable-tag" data-variable="%sa">
                            <i class="mdi mdi-hand-wave"></i>问候语
                        </span>
                    </div>
                </div>
            </div>

            <div class="nb-form-row">
                <div class="nb-label">添加媒体</div>
                <div class="nb-dropzone" id="nbDropzone">
                    <div class="nb-dropzone-icon">
                        <i class="mdi mdi-cloud-upload"></i>
                    </div>
                    <div class="nb-dropzone-text">拖放文件到这里或点击上传</div>
                    <div class="nb-dropzone-hint">支持图片、视频、音频、文档</div>
                </div>
            </div>
        </div>

        <hr class="nb-divider">

        <!-- 联系人管理 -->
        <div class="nb-form-group">
            <div class="nb-section-title">
                <i class="mdi mdi-account-group-outline"></i>
                联系人管理
            </div>

            <div class="nb-form-row nb-multi-col">
                <div class="nb-label">联系人组</div>
                <select id="nbContactGroupSelect" class="nb-select">
                    <option value="">-- 选择联系人组 --</option>
                </select>
                <div class="nb-label">组名称</div>
                <input type="text" id="nbContactGroupName" class="nb-input" placeholder="输入组名称">
                <div class="nb-btn-group">
                    <button type="button" id="nbSaveContactGroup" class="nb-btn nb-btn-success">
                        <i class="mdi mdi-content-save"></i>保存
                    </button>
                    <button type="button" id="nbDeleteContactGroup" class="nb-btn nb-btn-danger">
                        <i class="mdi mdi-delete"></i>删除
                    </button>
                </div>
            </div>
        </div>

        <!-- 接收者选择 -->
        <div class="nb-form-group">
            <div class="nb-section-title">
                <i class="mdi mdi-account-multiple-outline"></i>
                选择接收者
            </div>

            <div class="nb-radio-group">
                <label class="custom-control custom-radio">
                    <input type="radio" name="nbRecipientType" class="custom-control-input" value="contacts" checked>
                    <span class="custom-control-label">联系人</span>
                </label>
                <label class="custom-control custom-radio">
                    <input type="radio" name="nbRecipientType" class="custom-control-input" value="groups">
                    <span class="custom-control-label">群组</span>
                </label>
                <label class="custom-control custom-radio">
                    <input type="radio" name="nbRecipientType" class="custom-control-input" value="excel">
                    <span class="custom-control-label">Excel文件</span>
                </label>
            </div>

            <div id="nbRecipientContainer">
                <div id="nbContactsPanel" class="nb-form-row nb-full-width">
                    <select id="nbContacts" class="nb-select" multiple style="min-height: 120px;">
                        <option value="">选择联系人...</option>
                    </select>
                </div>

                <div id="nbGroupsPanel" class="nb-form-row nb-full-width" style="display: none;">
                    <select id="nbGroups" class="nb-select" multiple style="min-height: 120px;">
                        <option value="">选择群组...</option>
                    </select>
                </div>

                <div id="nbExcelPanel" class="nb-form-row nb-full-width" style="display: none;">
                    <div class="nb-dropzone" style="border-color: #28a745; background: #f8fff9;">
                        <input type="file" id="nbExcelFile" accept=".xlsx,.xls,.csv" style="display: none;">
                        <div class="nb-dropzone-icon" style="color: #28a745;">
                            <i class="mdi mdi-file-excel"></i>
                        </div>
                        <div class="nb-dropzone-text">点击选择Excel文件</div>
                        <div class="nb-dropzone-hint">支持 .xlsx, .xls, .csv 格式</div>
                    </div>
                </div>
            </div>
        </div>

        <!-- 发送设置 -->
        <div class="nb-form-group">
            <div class="nb-section-title">
                <i class="mdi mdi-cog-outline"></i>
                发送设置
            </div>

            <div class="nb-form-row">
                <div class="nb-label">发送间隔</div>
                <div>
                    <input type="text" id="nbDelaySlider" class="nb-input" placeholder="消息发送间隔设置">
                    <small style="color: #6c757d; font-size: 12px; margin-top: 4px; display: block;">
                        设置消息之间的发送间隔时间
                    </small>
                </div>
            </div>
        </div>

        <!-- 发送进度（初始隐藏） -->
        <div id="nbProgressSection" class="nb-progress-section">
            <div class="nb-section-title">
                <i class="mdi mdi-progress-clock"></i>
                发送进度
            </div>
            
            <div class="progress mb-3" style="height: 25px; background: #e9ecef; border-radius: 12px; overflow: hidden;">
                <div id="nbProgressBar" class="progress-bar progress-bar-striped progress-bar-animated" 
                    style="background: linear-gradient(45deg, #007bff, #0056b3); width: 0%; transition: width 0.3s ease;">
                    <span style="font-weight: 500;">0%</span>
                </div>
            </div>
            
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 16px; text-align: center;">
                <div>
                    <div style="font-size: 20px; font-weight: 600; color: #007bff;">
                        <span id="nbCurrent">0</span> / <span id="nbTotal">0</span>
                    </div>
                    <div style="font-size: 12px; color: #6c757d;">已发送</div>
                </div>
                <div>
                    <div style="font-size: 20px; font-weight: 600; color: #28a745;" id="nbSuccess">0</div>
                    <div style="font-size: 12px; color: #6c757d;">成功</div>
                </div>
                <div>
                    <div style="font-size: 20px; font-weight: 600; color: #dc3545;" id="nbFailed">0</div>
                    <div style="font-size: 12px; color: #6c757d;">失败</div>
                </div>
            </div>
            
            <div style="text-align: center; margin-top: 20px;">
                <button id="nbPause" class="nb-btn" style="background: #ffc107; color: #212529;">
                    <i class="mdi mdi-pause"></i>暂停
                </button>
                <button id="nbStop" class="nb-btn nb-btn-danger" style="margin-left: 8px;">
                    <i class="mdi mdi-stop"></i>停止
                </button>
            </div>
        </div>
    </div>
</div>`;
    },

    /**
     * 初始化新UI
     */
    initializeNewUI: function() {
        console.log('[MessageBroadcastNew] 🔧 初始化新UI组件');
        
        this.bindNewEvents();
        this.initializeNewComponents();
    },

    /**
     * 绑定新UI事件
     */
    bindNewEvents: function() {
        console.log('[MessageBroadcastNew] 🔗 绑定新UI事件');
        
        // 定时发送切换
        const scheduleCheckbox = document.getElementById('nbScheduleEnabled');
        const scheduleContainer = document.getElementById('nbScheduleContainer');
        
        if (scheduleCheckbox && scheduleContainer) {
            scheduleCheckbox.addEventListener('change', function() {
                scheduleContainer.style.display = this.checked ? 'grid' : 'none';
            });
        }

        // 变量插入
        const variableTags = document.querySelectorAll('.nb-variable-tag');
        const textarea = document.getElementById('nbMessageText');
        
        variableTags.forEach(tag => {
            tag.addEventListener('click', function() {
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
        const recipientRadios = document.querySelectorAll('input[name="nbRecipientType"]');
        recipientRadios.forEach(radio => {
            radio.addEventListener('change', function() {
                const panels = ['nbContactsPanel', 'nbGroupsPanel', 'nbExcelPanel'];
                panels.forEach(panelId => {
                    const panel = document.getElementById(panelId);
                    if (panel) panel.style.display = 'none';
                });
                
                const targetPanel = document.getElementById(`nb${this.value.charAt(0).toUpperCase() + this.value.slice(1)}Panel`);
                if (targetPanel) {
                    targetPanel.style.display = 'grid';
                }
            });
        });

        // Excel文件选择
        const excelPanel = document.getElementById('nbExcelPanel');
        const excelInput = document.getElementById('nbExcelFile');
        
        if (excelPanel && excelInput) {
            excelPanel.addEventListener('click', () => {
                excelInput.click();
            });
        }

        console.log('[MessageBroadcastNew] ✅ 新UI事件绑定完成');
    },

    /**
     * 初始化新UI组件
     */
    initializeNewComponents: function() {
        console.log('[MessageBroadcastNew] 🔧 初始化新UI组件');
        
        // 这里可以添加组件初始化逻辑
        // 例如：selectize、dropzone等
        
        console.log('[MessageBroadcastNew] ✅ 新UI组件初始化完成');
    },

    /**
     * 处理发送
     */
    handleSend: async function() {
        console.log('[MessageBroadcastNew] 📤 处理发送请求');
        // 这里可以复用原有的发送逻辑
    },

    /**
     * 清理资源
     */
    cleanup: function() {
        this.dialog = null;
        this.dropzone = null;
        this.selectedContacts = [];
        this.selectedFile = null;
        this.isInitialized = false;
    }
};

console.log('✅ [MessageBroadcastNew] 全新UI模块已加载');
