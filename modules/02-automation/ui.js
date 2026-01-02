/**
 * 自动化模块UI组件
 * Automation Module UI Components
 */

window.AutomationUI = {
    // UI状态
    state: {
        isInitialized: false,
        currentModal: null,
        selectedContacts: [],
        selectedGroups: [],
        messageText: '',
        mediaFile: null,
        minDelay: 3,
        maxDelay: 6
    },

    /**
     * 初始化UI组件
     */
    async init() {
        if (this.state.isInitialized) {
            console.log('AutomationUI already initialized');
            return;
        }

        try {
            
            // 检查依赖
            if (!window.AutomationLocales) {
                throw new Error('AutomationLocales not available');
            }

            if (!window.AutomationCore) {
                throw new Error('AutomationCore not available');
            }

            this.state.isInitialized = true;
        } catch (error) {
            console.error('❌ Failed to initialize AutomationUI:', error);
            throw error;
        }
    },

    /**
     * 显示自动消息发送界面
     */
    async showAutomaticMessageDialog() {
        try {
            // 检查是否正在发送
            if (window.AutomationCore.state.isSending) {
                this._showAlert('warning', window.AutomationLocales.get('msgauto22'));
                return;
            }

            // 创建模态框内容
            const modalContent = this._createMessageDialog();
            
            // 显示模态框
            this.state.currentModal = alertify.confirm(
                modalContent,
                // 确认回调
                () => this._handleSendMessage(),
                // 取消回调
                () => this._handleCancelMessage()
            )
            .set('title', window.AutomationLocales.get('msgauto'))
            .set('modal', true)
            .set('maximizable', false)
            .set('resizable', false)
            .set('transition', 'fade')
            .set({
                labels: {
                    ok: window.AutomationLocales.get('enviar'),
                    cancel: window.AutomationLocales.get('cancelar')
                }
            });

            // 绑定事件
            setTimeout(() => this._bindModalEvents(), 100);

        } catch (error) {
            console.error('Error showing automatic message dialog:', error);
            this._showAlert('error', 'Failed to open message dialog');
        }
    },

    /**
     * 创建消息对话框内容
     */
    _createMessageDialog() {
        const locales = window.AutomationLocales;
        
        return `
            <div class="msgauto-modal">
                <div class="msgauto-modal-body">
                    <div class="msgauto-form-group">
                        <label>${locales.get('msgauto1')}</label>
                        <textarea 
                            id="msgauto-textarea" 
                            class="msgauto-textarea form-control" 
                            placeholder="${locales.get('msgauto2')}"
                            rows="4"
                        ></textarea>
                    </div>

                    <div class="msgauto-form-group">
                        <label>选择接收者</label>
                        <select id="msgauto-recipient-type" class="msgauto-select form-control">
                            <option value="">${locales.get('msgauto3')}</option>
                            <option value="contacts">${locales.get('msgauto5')}</option>
                            <option value="groups">${locales.get('msgauto6')}</option>
                            <option value="all-contacts">${locales.get('msgauto7')}</option>
                            <option value="all-groups">${locales.get('msgauto8')}</option>
                            <option value="all">${locales.get('msgauto9')}</option>
                            <option value="file">从文件导入 (Excel/CSV)</option>
                        </select>
                    </div>

                    <div id="msgauto-contact-selector" class="msgauto-form-group" style="display: none;">
                        <label>选择联系人/群组</label>
                        <div class="msgauto-contact-list" id="msgauto-contact-list">
                            <div class="text-center p-3">
                                <div class="msgauto-spinner"></div>
                                <div class="mt-2">加载联系人中...</div>
                            </div>
                        </div>
                    </div>

                    <div id="msgauto-file-upload" class="msgauto-form-group" style="display: none;">
                        <label>上传联系人文件</label>
                        <div class="msgauto-file-upload" onclick="document.getElementById('msgauto-file-input').click()">
                            <div class="msgauto-file-icon">📄</div>
                            <div class="msgauto-file-text">点击选择Excel或CSV文件</div>
                            <input type="file" id="msgauto-file-input" accept=".xlsx,.xls,.csv" style="display: none;">
                        </div>
                        <div id="msgauto-file-info" class="mt-2" style="display: none;"></div>
                    </div>

                    <div class="msgauto-form-group">
                        <label>媒体文件 (可选)</label>
                        <div class="msgauto-file-upload" onclick="document.getElementById('msgauto-media-input').click()">
                            <div class="msgauto-file-icon">🎬</div>
                            <div class="msgauto-file-text">点击选择图片、视频、音频或文档</div>
                            <input type="file" id="msgauto-media-input" accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt" style="display: none;">
                        </div>
                        <div id="msgauto-media-info" class="mt-2" style="display: none;"></div>
                    </div>

                    <div class="msgauto-form-group">
                        <label>${locales.get('titleespera')}</label>
                        <div class="msgauto-time-controls">
                            <span class="msgauto-time-label">最小</span>
                            <input type="number" id="msgauto-min-delay" class="msgauto-time-input" value="3" min="1" max="30">
                            <span class="msgauto-time-label">${locales.get('segundos')}</span>
                            <span class="msgauto-time-label">最大</span>
                            <input type="number" id="msgauto-max-delay" class="msgauto-time-input" value="6" min="1" max="60">
                            <span class="msgauto-time-label">${locales.get('segundos')}</span>
                            <button type="button" class="btn btn-sm btn-outline-info" onclick="AutomationUI._showDelayInfo()">
                                <i class="mdi mdi-help-circle"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * 绑定模态框事件
     */
    _bindModalEvents() {
        // 接收者类型变化
        $('#msgauto-recipient-type').on('change', (e) => {
            this._handleRecipientTypeChange(e.target.value);
        });

        // 联系人文件上传
        $('#msgauto-file-input').on('change', (e) => {
            this._handleContactFileUpload(e.target.files[0]);
        });

        // 媒体文件上传
        $('#msgauto-media-input').on('change', (e) => {
            this._handleMediaFileUpload(e.target.files[0]);
        });

        // 延时输入验证
        $('#msgauto-min-delay, #msgauto-max-delay').on('change', () => {
            this._validateDelayInputs();
        });

        // 消息文本变化
        $('#msgauto-textarea').on('input', (e) => {
            this.state.messageText = e.target.value;
        });
    },

    /**
     * 处理接收者类型变化
     */
    async _handleRecipientTypeChange(type) {
        const contactSelector = $('#msgauto-contact-selector');
        const fileUpload = $('#msgauto-file-upload');
        
        // 隐藏所有选择器
        contactSelector.hide();
        fileUpload.hide();
        
        switch (type) {
            case 'contacts':
                contactSelector.show();
                await this._loadContactList(false);
                break;
            case 'groups':
                contactSelector.show();
                await this._loadContactList(true);
                break;
            case 'all':
                contactSelector.show();
                await this._loadContactList('all');
                break;
            case 'file':
                fileUpload.show();
                break;
            case 'all-contacts':
            case 'all-groups':
                // 这些选项不需要额外的选择器
                break;
        }
    },

    /**
     * 加载联系人列表
     */
    async _loadContactList(type) {
        const listContainer = $('#msgauto-contact-list');
        
        try {
            listContainer.html(`
                <div class="text-center p-3">
                    <div class="msgauto-spinner"></div>
                    <div class="mt-2">加载联系人中...</div>
                </div>
            `);

            let contacts = [];
            
            if (type === false) { // 仅联系人
                contacts = await window.AutomationCore.getAllContacts();
            } else if (type === true) { // 仅群组
                contacts = await window.AutomationCore.getAllGroups();
            } else if (type === 'all') { // 所有
                contacts = await window.AutomationCore.getAllContactsAndGroups();
            }

            if (contacts.length === 0) {
                listContainer.html(`
                    <div class="text-center p-3 text-muted">
                        <div>没有找到联系人</div>
                    </div>
                `);
                return;
            }

            // 渲染联系人列表
            const contactsHtml = contacts.map(contact => `
                <div class="msgauto-contact-item" data-contact-id="${contact.id}">
                    <input type="checkbox" class="msgauto-contact-checkbox" data-contact='${JSON.stringify(contact)}'>
                    <div class="msgauto-contact-avatar">
                        ${contact.avatar ? 
                            `<img src="${contact.avatar}" alt="" style="width: 100%; height: 100%; border-radius: 50%;">` :
                            contact.name.charAt(0).toUpperCase()
                        }
                    </div>
                    <div class="msgauto-contact-info">
                        <div class="msgauto-contact-name">${this._escapeHtml(contact.name)}</div>
                        <div class="msgauto-contact-number">
                            ${contact.isGroup ? 
                                `群组 • ${contact.participantsCount || 0} 成员` :
                                contact.id.replace('@c.us', '')
                            }
                        </div>
                    </div>
                </div>
            `).join('');

            listContainer.html(`
                <div class="mb-2">
                    <button type="button" class="btn btn-sm btn-outline-primary" onclick="AutomationUI._selectAllContacts()">全选</button>
                    <button type="button" class="btn btn-sm btn-outline-secondary ml-1" onclick="AutomationUI._deselectAllContacts()">取消全选</button>
                </div>
                <div class="msgauto-contact-selector">
                    ${contactsHtml}
                </div>
            `);

            // 绑定联系人选择事件
            $('.msgauto-contact-checkbox').on('change', (e) => {
                const contact = JSON.parse(e.target.dataset.contact);
                if (e.target.checked) {
                    this.state.selectedContacts.push(contact);
                } else {
                    this.state.selectedContacts = this.state.selectedContacts.filter(c => c.id !== contact.id);
                }
            });

        } catch (error) {
            console.error('Error loading contact list:', error);
            listContainer.html(`
                <div class="text-center p-3 text-danger">
                    <div>加载联系人失败</div>
                    <div class="small">${error.message}</div>
                </div>
            `);
        }
    },

    /**
     * 全选联系人
     */
    _selectAllContacts() {
        $('.msgauto-contact-checkbox').prop('checked', true).trigger('change');
    },

    /**
     * 取消全选联系人
     */
    _deselectAllContacts() {
        $('.msgauto-contact-checkbox').prop('checked', false).trigger('change');
        this.state.selectedContacts = [];
    },

    /**
     * 处理联系人文件上传
     */
    async _handleContactFileUpload(file) {
        if (!file) return;

        try {
            const fileInfo = $('#msgauto-file-info');
            fileInfo.show().html(`
                <div class="alert alert-info">
                    <div class="msgauto-spinner d-inline-block mr-2"></div>
                    正在解析文件: ${file.name}
                </div>
            `);

            const contacts = await window.AutomationCore.parseContactsFromFile(file);
            
            if (contacts.length === 0) {
                fileInfo.html(`
                    <div class="alert alert-warning">
                        文件中没有找到有效的联系人数据
                    </div>
                `);
                return;
            }

            this.state.selectedContacts = contacts;
            fileInfo.html(`
                <div class="alert alert-success">
                    成功导入 ${contacts.length} 个联系人
                </div>
            `);

        } catch (error) {
            console.error('Error parsing contact file:', error);
            $('#msgauto-file-info').show().html(`
                <div class="alert alert-danger">
                    文件解析失败: ${error.message}
                </div>
            `);
        }
    },

    /**
     * 处理媒体文件上传
     */
    _handleMediaFileUpload(file) {
        if (!file) {
            this.state.mediaFile = null;
            $('#msgauto-media-info').hide();
            return;
        }

        // 检查文件大小 (最大100MB)
        const maxSize = 100 * 1024 * 1024;
        if (file.size > maxSize) {
            this._showAlert('error', '文件大小不能超过100MB');
            return;
        }

        // 读取文件
        const reader = new FileReader();
        reader.onload = (e) => {
            this.state.mediaFile = {
                name: file.name,
                type: file.type,
                size: file.size,
                data: e.target.result
            };

            $('#msgauto-media-info').show().html(`
                <div class="alert alert-info">
                    <strong>已选择:</strong> ${file.name} (${this._formatFileSize(file.size)})
                </div>
            `);
        };

        reader.readAsDataURL(file);
    },

    /**
     * 验证延时输入
     */
    _validateDelayInputs() {
        const minDelay = parseInt($('#msgauto-min-delay').val()) || 1;
        const maxDelay = parseInt($('#msgauto-max-delay').val()) || 1;

        if (minDelay > maxDelay) {
            $('#msgauto-max-delay').val(minDelay + 1);
        }

        this.state.minDelay = Math.max(1, minDelay);
        this.state.maxDelay = Math.max(this.state.minDelay + 1, maxDelay);
    },

    /**
     * 显示延时信息
     */
    _showDelayInfo() {
        const locales = window.AutomationLocales;
        Swal.fire({
            title: locales.get('infomsgautotitle'),
            text: locales.get('infomsgautomsg1'),
            icon: 'info',
            confirmButtonColor: '#3051d3'
        });
    },

    /**
     * 处理发送消息
     */
    async _handleSendMessage() {
        try {
            // 验证输入
            const validation = this._validateInputs();
            if (!validation.valid) {
                this._showAlert('warning', validation.message);
                return false; // 阻止关闭模态框
            }

            // 获取联系人列表
            const contacts = await this._getSelectedContacts();
            if (contacts.length === 0) {
                this._showAlert('warning', window.AutomationLocales.get('msgauto18'));
                return false;
            }

            // 开始发送
            this._showProgressDialog();
            
            await window.AutomationCore.startBulkSending({
                contacts: contacts,
                message: this.state.messageText,
                mediaFile: this.state.mediaFile,
                minDelay: this.state.minDelay,
                maxDelay: this.state.maxDelay,
                onProgress: (progress) => this._updateProgress(progress),
                onStatus: (status) => this._updateStatus(status),
                onComplete: (result) => this._handleSendComplete(result)
            });

            return true;

        } catch (error) {
            console.error('Error sending message:', error);
            this._showAlert('error', 'Failed to send message: ' + error.message);
            return false;
        }
    },

    /**
     * 处理取消消息
     */
    _handleCancelMessage() {
        this._resetState();
    },

    /**
     * 验证输入
     */
    _validateInputs() {
        const messageText = $('#msgauto-textarea').val().trim();
        const recipientType = $('#msgauto-recipient-type').val();

        // 检查消息内容
        if (!messageText && !this.state.mediaFile) {
            return {
                valid: false,
                message: window.AutomationLocales.get('msgauto21')
            };
        }

        // 检查接收者选择
        if (!recipientType) {
            return {
                valid: false,
                message: '请选择接收者类型'
            };
        }

        this.state.messageText = messageText;
        return { valid: true };
    },

    /**
     * 获取选中的联系人
     */
    async _getSelectedContacts() {
        const recipientType = $('#msgauto-recipient-type').val();
        
        switch (recipientType) {
            case 'contacts':
            case 'groups':
            case 'all':
                return this.state.selectedContacts;
                
            case 'all-contacts':
                return await window.AutomationCore.getAllContacts();
                
            case 'all-groups':
                return await window.AutomationCore.getAllGroups();
                
            case 'file':
                return this.state.selectedContacts;
                
            default:
                return [];
        }
    },

    /**
     * 显示进度对话框
     */
    _showProgressDialog() {
        const locales = window.AutomationLocales;
        
        const progressContent = `
            <div class="msgauto-progress-container">
                <div class="msgauto-progress-header">
                    <img src="chrome-extension://${chrome.runtime.id}/img/logo-label.png" alt="WhatsUp+">
                </div>
                
                <div class="msgauto-progress-bar">
                    <div class="msgauto-progress-fill" id="msgauto-progress-fill" style="width: 0%;"></div>
                </div>
                
                <div class="msgauto-progress-counter" id="msgauto-progress-counter">0 / 0</div>
                
                <div class="msgauto-status" id="msgauto-status">
                    <div class="msgauto-spinner"></div>
                    <div class="msgauto-status-text">${locales.get('msgauto12')}</div>
                </div>
                
                <div class="msgauto-progress-text" id="msgauto-progress-text">准备发送...</div>
                
                <div class="msgauto-controls">
                    <button type="button" id="msgauto-pause-btn" class="msgauto-btn warning">
                        <i class="mdi mdi-pause"></i> ${locales.get('pausarenvio')}
                    </button>
                    <button type="button" id="msgauto-resume-btn" class="msgauto-btn success" style="display: none;">
                        <i class="mdi mdi-play"></i> ${locales.get('retomarenvio')}
                    </button>
                    <button type="button" id="msgauto-stop-btn" class="msgauto-btn danger">
                        <i class="mdi mdi-stop"></i> ${locales.get('msgauto13')}
                    </button>
                </div>
            </div>
        `;

        this.state.currentModal = alertify.alert(progressContent)
            .set('title', locales.get('msgauto12'))
            .set('modal', true)
            .set('maximizable', false)
            .set('resizable', false)
            .set('closable', false)
            .set('transition', 'fade');

        // 绑定控制按钮事件
        setTimeout(() => {
            $('#msgauto-pause-btn').on('click', () => this._pauseSending());
            $('#msgauto-resume-btn').on('click', () => this._resumeSending());
            $('#msgauto-stop-btn').on('click', () => this._stopSending());
        }, 100);
    },

    /**
     * 更新发送进度
     */
    _updateProgress(progress) {
        $('#msgauto-progress-fill').css('width', progress.percentage + '%');
        $('#msgauto-progress-counter').text(`${progress.current} / ${progress.total}`);
    },

    /**
     * 更新发送状态
     */
    _updateStatus(status) {
        const statusElement = $('#msgauto-status');
        const textElement = $('#msgauto-progress-text');
        
        switch (status.status) {
            case 'sending':
                statusElement.removeClass('paused error success').addClass('sending');
                textElement.text(`正在发送到: ${status.currentContact.name}`);
                break;
                
            case 'success':
                textElement.text(status.message);
                break;
                
            case 'error':
                statusElement.removeClass('sending paused success').addClass('error');
                textElement.text(status.message);
                break;
                
            case 'paused':
                statusElement.removeClass('sending error success').addClass('paused');
                textElement.text('发送已暂停');
                $('#msgauto-pause-btn').hide();
                $('#msgauto-resume-btn').show();
                break;
                
            case 'resumed':
                statusElement.removeClass('paused error success').addClass('sending');
                textElement.text('发送已恢复');
                $('#msgauto-pause-btn').show();
                $('#msgauto-resume-btn').hide();
                break;
                
            case 'stopped':
                statusElement.removeClass('sending paused success').addClass('error');
                textElement.text('发送已停止');
                break;
        }
    },

    /**
     * 处理发送完成
     */
    _handleSendComplete(result) {
        const locales = window.AutomationLocales;
        
        // 更新状态
        $('#msgauto-status').removeClass('sending paused error').addClass('success');
        $('#msgauto-progress-text').text(locales.get('msgauto15'));
        
        // 隐藏控制按钮
        $('.msgauto-controls').hide();
        
        // 显示结果
        setTimeout(() => {
            Swal.fire({
                title: '发送完成',
                html: `
                    <div class="text-center">
                        <div class="mb-2">总计: ${result.total}</div>
                        <div class="mb-2 text-success">成功: ${result.success}</div>
                        <div class="mb-2 text-danger">失败: ${result.failed}</div>
                    </div>
                `,
                icon: 'success',
                confirmButtonColor: '#3051d3'
            }).then(() => {
                if (this.state.currentModal) {
                    this.state.currentModal.close();
                }
            });
        }, 2000);
    },

    /**
     * 暂停发送
     */
    _pauseSending() {
        window.AutomationCore.pauseSending();
    },

    /**
     * 恢复发送
     */
    _resumeSending() {
        window.AutomationCore.resumeSending();
    },

    /**
     * 停止发送
     */
    _stopSending() {
        Swal.fire({
            title: '确认停止',
            text: '确定要停止发送吗？',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: '停止',
            cancelButtonText: '取消',
            confirmButtonColor: '#dc3545'
        }).then((result) => {
            if (result.isConfirmed) {
                window.AutomationCore.stopSending();
                if (this.state.currentModal) {
                    this.state.currentModal.close();
                }
            }
        });
    },

    /**
     * 重置状态
     */
    _resetState() {
        this.state.selectedContacts = [];
        this.state.selectedGroups = [];
        this.state.messageText = '';
        this.state.mediaFile = null;
        this.state.minDelay = 3;
        this.state.maxDelay = 6;
    },

    /**
     * 显示提示消息
     */
    _showAlert(type, message) {
        if (window.toastr) {
            window.toastr[type](message);
        } else {
            alert(message);
        }
    },

    /**
     * 转义HTML
     */
    _escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    /**
     * 格式化文件大小
     */
    _formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
};
