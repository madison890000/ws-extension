/**
 * 现代化弹窗UI - 完全独立的消息群发界面
 * 使用原生弹窗，摒弃旧的UI设计
 */

window.ModernPopupUI = {
    isOpen: false,
    overlay: null,
    popup: null,

    /**
     * 显示现代化弹窗
     */
    show: function() {
        console.log('🚀 [ModernPopup] 启动现代化弹窗UI');
        
        if (this.isOpen) {
            console.log('⚠️ [ModernPopup] 弹窗已打开');
            return;
        }

        try {
            this.createPopup();
            this.bindEvents();
            this.isOpen = true;
            console.log('✅ [ModernPopup] 弹窗创建成功');
        } catch (error) {
            console.error('❌ [ModernPopup] 弹窗创建失败:', error);
        }
    },

    /**
     * 创建弹窗
     */
    createPopup: function() {
        console.log('🎨 [ModernPopup] 创建弹窗界面');

        // 创建遮罩层
        this.overlay = document.createElement('div');
        this.overlay.className = 'modern-popup-overlay';
        
        // 创建弹窗容器
        this.popup = document.createElement('div');
        this.popup.className = 'modern-popup-container';
        
        // 设置HTML内容
        this.popup.innerHTML = this.getPopupHTML();
        
        // 添加样式
        this.addStyles();
        
        // 添加到页面
        this.overlay.appendChild(this.popup);
        document.body.appendChild(this.overlay);
        
        // 显示动画
        setTimeout(() => {
            this.overlay.classList.add('show');
        }, 10);
    },

    /**
     * 获取弹窗HTML
     */
    getPopupHTML: function() {
        return `
            <!-- 弹窗头部 -->
            <div class="popup-header">
                <div class="popup-title">
                    <i class="mdi mdi-send-circle"></i>
                    <span>消息群发</span>
                </div>
                <button class="popup-close" onclick="window.ModernPopupUI.close()">
                    <i class="mdi mdi-close"></i>
                </button>
            </div>

            <!-- 弹窗内容 -->
            <div class="popup-content">
                <!-- 定时发送 -->
                <div class="section">
                    <div class="section-header">
                        <i class="mdi mdi-clock-outline"></i>
                        <span>定时发送</span>
                    </div>
                    <div class="form-group">
                        <label class="checkbox-container">
                            <input type="checkbox" id="enableSchedule">
                            <span class="checkmark"></span>
                            启用定时发送
                        </label>
                    </div>
                    <div id="scheduleSettings" class="schedule-settings" style="display: none;">
                        <div class="input-row">
                            <div class="input-group">
                                <label>日期</label>
                                <input type="date" id="scheduleDate" class="modern-input">
                            </div>
                            <div class="input-group">
                                <label>时间</label>
                                <input type="time" id="scheduleTime" class="modern-input">
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 消息内容 -->
                <div class="section">
                    <div class="section-header">
                        <i class="mdi mdi-message-text-outline"></i>
                        <span>消息内容</span>
                    </div>
                    <div class="form-group">
                        <label>消息文本</label>
                        <textarea id="messageText" class="modern-textarea" placeholder="输入要发送的消息内容..." rows="4"></textarea>
                        <div class="variable-tags">
                            <span class="variable-tag" data-var="%nc">
                                <i class="mdi mdi-account"></i>联系人姓名
                            </span>
                            <span class="variable-tag" data-var="%nr">
                                <i class="mdi mdi-account-details"></i>真实姓名
                            </span>
                            <span class="variable-tag" data-var="%sa">
                                <i class="mdi mdi-hand-wave"></i>问候语
                            </span>
                        </div>
                    </div>
                    <div class="form-group">
                        <label>添加媒体文件</label>
                        <div class="upload-area" id="uploadArea">
                            <div class="upload-content">
                                <i class="mdi mdi-cloud-upload upload-icon"></i>
                                <p>拖放文件到这里或点击选择</p>
                                <small>支持图片、视频、音频、文档</small>
                            </div>
                            <input type="file" id="mediaFile" style="display: none;" accept="image/*,video/*,audio/*,.pdf,.doc,.docx">
                        </div>
                    </div>
                </div>

                <!-- 接收者选择 -->
                <div class="section">
                    <div class="section-header">
                        <i class="mdi mdi-account-multiple-outline"></i>
                        <span>选择接收者</span>
                    </div>
                    <div class="form-group">
                        <div class="radio-group">
                            <label class="radio-container">
                                <input type="radio" name="recipientType" value="contacts" checked>
                                <span class="radio-checkmark"></span>
                                联系人
                            </label>
                            <label class="radio-container">
                                <input type="radio" name="recipientType" value="groups">
                                <span class="radio-checkmark"></span>
                                群组
                            </label>
                            <label class="radio-container">
                                <input type="radio" name="recipientType" value="excel">
                                <span class="radio-checkmark"></span>
                                Excel文件
                            </label>
                        </div>
                    </div>
                    <div class="form-group">
                        <div id="contactsPanel" class="recipient-panel">
                            <select id="contactsList" class="modern-select" multiple>
                                <option value="">正在加载联系人...</option>
                            </select>
                        </div>
                        <div id="groupsPanel" class="recipient-panel" style="display: none;">
                            <select id="groupsList" class="modern-select" multiple>
                                <option value="">正在加载群组...</option>
                            </select>
                        </div>
                        <div id="excelPanel" class="recipient-panel" style="display: none;">
                            <div class="upload-area excel-upload">
                                <div class="upload-content">
                                    <i class="mdi mdi-file-excel upload-icon" style="color: #28a745;"></i>
                                    <p>选择Excel文件</p>
                                    <small>支持 .xlsx, .xls, .csv 格式</small>
                                </div>
                                <input type="file" id="excelFile" style="display: none;" accept=".xlsx,.xls,.csv">
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 发送设置 -->
                <div class="section">
                    <div class="section-header">
                        <i class="mdi mdi-cog-outline"></i>
                        <span>发送设置</span>
                    </div>
                    <div class="form-group">
                        <label>发送间隔（秒）</label>
                        <div class="slider-container">
                            <input type="range" id="delaySlider" min="1" max="30" value="3" class="modern-slider">
                            <span class="slider-value">3秒</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 弹窗底部 -->
            <div class="popup-footer">
                <button class="btn btn-secondary" onclick="window.ModernPopupUI.close()">
                    <i class="mdi mdi-close"></i>
                    取消
                </button>
                <button class="btn btn-primary" onclick="window.ModernPopupUI.startSending()">
                    <i class="mdi mdi-send"></i>
                    开始发送
                </button>
            </div>
        `;
    },

    /**
     * 添加样式
     */
    addStyles: function() {
        if (document.getElementById('modern-popup-styles')) return;

        const style = document.createElement('style');
        style.id = 'modern-popup-styles';
        style.textContent = `
            /* 现代化弹窗样式 */
            .modern-popup-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                backdrop-filter: blur(4px);
                z-index: 10000;
                display: flex;
                justify-content: center;
                align-items: center;
                opacity: 0;
                transition: opacity 0.3s ease;
            }

            .modern-popup-overlay.show {
                opacity: 1;
            }

            .modern-popup-container {
                background: white;
                border-radius: 12px;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                width: 90%;
                max-width: 800px;
                max-height: 90vh;
                overflow: hidden;
                transform: scale(0.9);
                transition: transform 0.3s ease;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            }

            .modern-popup-overlay.show .modern-popup-container {
                transform: scale(1);
            }

            /* 弹窗头部 */
            .popup-header {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                padding: 20px;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }

            .popup-title {
                display: flex;
                align-items: center;
                gap: 10px;
                font-size: 18px;
                font-weight: 600;
            }

            .popup-close {
                background: rgba(255, 255, 255, 0.2);
                border: none;
                color: white;
                width: 32px;
                height: 32px;
                border-radius: 50%;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: background 0.2s ease;
            }

            .popup-close:hover {
                background: rgba(255, 255, 255, 0.3);
            }

            /* 弹窗内容 */
            .popup-content {
                padding: 0;
                max-height: 60vh;
                overflow-y: auto;
            }

            .popup-content::-webkit-scrollbar {
                width: 6px;
            }

            .popup-content::-webkit-scrollbar-track {
                background: #f1f1f1;
            }

            .popup-content::-webkit-scrollbar-thumb {
                background: #c1c1c1;
                border-radius: 3px;
            }

            /* 区域样式 */
            .section {
                border-bottom: 1px solid #e9ecef;
                padding: 20px;
            }

            .section:last-child {
                border-bottom: none;
            }

            .section-header {
                display: flex;
                align-items: center;
                gap: 8px;
                font-size: 16px;
                font-weight: 600;
                color: #2c3e50;
                margin-bottom: 16px;
            }

            /* 表单组 */
            .form-group {
                margin-bottom: 16px;
            }

            .form-group:last-child {
                margin-bottom: 0;
            }

            .form-group label {
                display: block;
                font-weight: 500;
                color: #495057;
                margin-bottom: 6px;
                font-size: 14px;
            }

            /* 输入控件 */
            .modern-input, .modern-textarea, .modern-select {
                width: 100%;
                padding: 12px;
                border: 1px solid #ced4da;
                border-radius: 8px;
                font-size: 14px;
                transition: all 0.2s ease;
                font-family: inherit;
            }

            .modern-input:focus, .modern-textarea:focus, .modern-select:focus {
                outline: none;
                border-color: #667eea;
                box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
            }

            .modern-textarea {
                resize: vertical;
                min-height: 100px;
            }

            .modern-select {
                min-height: 120px;
            }

            /* 输入行 */
            .input-row {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 12px;
            }

            .input-group {
                display: flex;
                flex-direction: column;
            }

            /* 复选框样式 */
            .checkbox-container {
                display: flex;
                align-items: center;
                cursor: pointer;
                font-size: 14px;
                user-select: none;
            }

            .checkbox-container input {
                display: none;
            }

            .checkmark {
                width: 20px;
                height: 20px;
                border: 2px solid #ced4da;
                border-radius: 4px;
                margin-right: 10px;
                position: relative;
                transition: all 0.2s ease;
            }

            .checkbox-container input:checked + .checkmark {
                background: #667eea;
                border-color: #667eea;
            }

            .checkbox-container input:checked + .checkmark:after {
                content: '';
                position: absolute;
                left: 6px;
                top: 2px;
                width: 6px;
                height: 10px;
                border: solid white;
                border-width: 0 2px 2px 0;
                transform: rotate(45deg);
            }

            /* 单选框样式 */
            .radio-group {
                display: flex;
                gap: 20px;
                flex-wrap: wrap;
            }

            .radio-container {
                display: flex;
                align-items: center;
                cursor: pointer;
                font-size: 14px;
                user-select: none;
            }

            .radio-container input {
                display: none;
            }

            .radio-checkmark {
                width: 20px;
                height: 20px;
                border: 2px solid #ced4da;
                border-radius: 50%;
                margin-right: 8px;
                position: relative;
                transition: all 0.2s ease;
            }

            .radio-container input:checked + .radio-checkmark {
                border-color: #667eea;
            }

            .radio-container input:checked + .radio-checkmark:after {
                content: '';
                position: absolute;
                top: 4px;
                left: 4px;
                width: 8px;
                height: 8px;
                border-radius: 50%;
                background: #667eea;
            }

            /* 上传区域 */
            .upload-area {
                border: 2px dashed #ced4da;
                border-radius: 8px;
                padding: 30px;
                text-align: center;
                cursor: pointer;
                transition: all 0.2s ease;
                background: #f8f9fa;
            }

            .upload-area:hover {
                border-color: #667eea;
                background: #f0f2ff;
            }

            .upload-content {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 8px;
            }

            .upload-icon {
                font-size: 32px;
                color: #667eea;
            }

            .upload-area p {
                margin: 0;
                font-weight: 500;
                color: #495057;
            }

            .upload-area small {
                color: #6c757d;
                font-size: 12px;
            }

            /* 变量标签 */
            .variable-tags {
                margin-top: 8px;
                display: flex;
                gap: 8px;
                flex-wrap: wrap;
            }

            .variable-tag {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 6px 12px;
                background: #667eea;
                color: white;
                border-radius: 20px;
                font-size: 12px;
                cursor: pointer;
                transition: all 0.2s ease;
                user-select: none;
            }

            .variable-tag:hover {
                background: #5a6fd8;
                transform: translateY(-1px);
                box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
            }

            /* 滑块样式 */
            .slider-container {
                display: flex;
                align-items: center;
                gap: 12px;
            }

            .modern-slider {
                flex: 1;
                height: 6px;
                border-radius: 3px;
                background: #e9ecef;
                outline: none;
                -webkit-appearance: none;
            }

            .modern-slider::-webkit-slider-thumb {
                -webkit-appearance: none;
                width: 20px;
                height: 20px;
                border-radius: 50%;
                background: #667eea;
                cursor: pointer;
                box-shadow: 0 2px 4px rgba(0,0,0,0.2);
            }

            .slider-value {
                font-weight: 500;
                color: #667eea;
                min-width: 40px;
                text-align: center;
            }

            /* 弹窗底部 */
            .popup-footer {
                padding: 20px;
                background: #f8f9fa;
                display: flex;
                justify-content: flex-end;
                gap: 12px;
                border-top: 1px solid #e9ecef;
            }

            .btn {
                padding: 10px 20px;
                border: none;
                border-radius: 6px;
                font-size: 14px;
                font-weight: 500;
                cursor: pointer;
                display: flex;
                align-items: center;
                gap: 6px;
                transition: all 0.2s ease;
            }

            .btn-secondary {
                background: #6c757d;
                color: white;
            }

            .btn-secondary:hover {
                background: #5a6268;
                transform: translateY(-1px);
            }

            .btn-primary {
                background: #667eea;
                color: white;
            }

            .btn-primary:hover {
                background: #5a6fd8;
                transform: translateY(-1px);
                box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
            }

            /* 响应式设计 */
            @media (max-width: 768px) {
                .modern-popup-container {
                    width: 95%;
                    margin: 10px;
                }

                .input-row {
                    grid-template-columns: 1fr;
                }

                .radio-group {
                    flex-direction: column;
                    gap: 12px;
                }

                .popup-footer {
                    flex-direction: column;
                }

                .btn {
                    justify-content: center;
                }
            }

            /* 动画效果 */
            .section {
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
        `;
        
        document.head.appendChild(style);
    },

    /**
     * 绑定事件
     */
    bindEvents: function() {
        console.log('🔗 [ModernPopup] 绑定事件');

        // 定时发送切换
        const scheduleCheckbox = document.getElementById('enableSchedule');
        const scheduleSettings = document.getElementById('scheduleSettings');
        
        if (scheduleCheckbox && scheduleSettings) {
            scheduleCheckbox.addEventListener('change', function() {
                scheduleSettings.style.display = this.checked ? 'block' : 'none';
            });
        }

        // 变量插入
        const variableTags = document.querySelectorAll('.variable-tag');
        const messageText = document.getElementById('messageText');
        
        variableTags.forEach(tag => {
            tag.addEventListener('click', function() {
                const variable = this.dataset.var;
                if (messageText && variable) {
                    const cursorPos = messageText.selectionStart;
                    const textBefore = messageText.value.substring(0, cursorPos);
                    const textAfter = messageText.value.substring(cursorPos);
                    messageText.value = textBefore + variable + textAfter;
                    messageText.focus();
                    messageText.setSelectionRange(cursorPos + variable.length, cursorPos + variable.length);
                }
            });
        });

        // 接收者类型切换
        const recipientRadios = document.querySelectorAll('input[name="recipientType"]');
        recipientRadios.forEach(radio => {
            radio.addEventListener('change', function() {
                const panels = ['contactsPanel', 'groupsPanel', 'excelPanel'];
                panels.forEach(panelId => {
                    const panel = document.getElementById(panelId);
                    if (panel) panel.style.display = 'none';
                });
                
                const targetPanel = document.getElementById(this.value + 'Panel');
                if (targetPanel) {
                    targetPanel.style.display = 'block';
                }
            });
        });

        // 文件上传
        const uploadArea = document.getElementById('uploadArea');
        const mediaFile = document.getElementById('mediaFile');
        
        if (uploadArea && mediaFile) {
            uploadArea.addEventListener('click', () => mediaFile.click());
        }

        // Excel文件上传
        const excelUpload = document.querySelector('.excel-upload');
        const excelFile = document.getElementById('excelFile');
        
        if (excelUpload && excelFile) {
            excelUpload.addEventListener('click', () => excelFile.click());
        }

        // 滑块值更新
        const delaySlider = document.getElementById('delaySlider');
        const sliderValue = document.querySelector('.slider-value');
        
        if (delaySlider && sliderValue) {
            delaySlider.addEventListener('input', function() {
                sliderValue.textContent = this.value + '秒';
            });
        }

        // 点击遮罩关闭
        this.overlay.addEventListener('click', (e) => {
            if (e.target === this.overlay) {
                this.close();
            }
        });

        // ESC键关闭
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen) {
                this.close();
            }
        });
    },

    /**
     * 关闭弹窗
     */
    close: function() {
        console.log('❌ [ModernPopup] 关闭弹窗');
        
        if (!this.isOpen) return;

        this.overlay.classList.remove('show');
        
        setTimeout(() => {
            if (this.overlay && this.overlay.parentNode) {
                this.overlay.parentNode.removeChild(this.overlay);
            }
            this.overlay = null;
            this.popup = null;
            this.isOpen = false;
        }, 300);
    },

    /**
     * 开始发送
     */
    startSending: function() {
        console.log('📤 [ModernPopup] 开始发送消息');
        
        // 获取表单数据
        const messageText = document.getElementById('messageText').value;
        const recipientType = document.querySelector('input[name="recipientType"]:checked').value;
        
        if (!messageText.trim()) {
            alert('请输入消息内容');
            return;
        }

        // 这里可以添加实际的发送逻辑
        alert('发送功能开发中...\n\n消息内容: ' + messageText + '\n接收者类型: ' + recipientType);
    }
};

// 确保ModernPopupUI被正确暴露到全局作用域
console.log('✅ [ModernPopup] 现代化弹窗UI已加载');
console.log('🔍 [ModernPopup] window.ModernPopupUI存在:', !!window.ModernPopupUI);
console.log('🔍 [ModernPopup] window.ModernPopupUI.show存在:', !!(window.ModernPopupUI && window.ModernPopupUI.show));

// 验证对象完整性
if (window.ModernPopupUI && typeof window.ModernPopupUI.show === 'function') {
    console.log('✅ [ModernPopup] ModernPopupUI对象完整，可以使用');
} else {
    console.error('❌ [ModernPopup] ModernPopupUI对象不完整');
}
