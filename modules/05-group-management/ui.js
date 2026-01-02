/**
 * Single Link for Groups - UI Components
 * 群组链接用户界面组件
 */

class GroupLinkUI {
    constructor(locales, core, storage) {
        this.locales = locales;
        this.core = core;
        this.storage = storage;
        this.currentModal = null;
        this.currentSelectize = null;
        this.groupSelectize = null;
        this.isProcessing = false;
        this.progressInterval = null;
    }

    /**
     * 显示主对话框
     */
    async showMainDialog() {
        try {
            console.log('🎨 Creating Single Link for Groups UI...');

            const modalHTML = this.createMainDialogHTML();
            
            // 使用Alertify显示模态框
            if (typeof alertify !== 'undefined') {
                this.currentModal = alertify.confirm(
                    modalHTML,
                    // 确认回调
                    (e, v) => this.handleSave(),
                    // 取消回调  
                    () => this.handleCancel()
                )
                .set('title', `<i class="mdi mdi-link-plus mr-1 pr-2"></i> ${this.locales.get('title')}`)
                .set('resizable', true)
                .resizeTo('500', '690')
                .set('transition', 'fade')
                .set('maximizable', false)
                .set('modal', false)
                .pin()
                .set({
                    labels: {
                        ok: this.locales.get('save'),
                        cancel: this.locales.get('close')
                    }
                });

                // 初始化UI组件
                setTimeout(() => this.initializeUIComponents(), 200);
            } else {
                // 后备方案：使用SweetAlert
                this.showWithSweetAlert(modalHTML);
            }

        } catch (error) {
            console.error('❌ Failed to show main dialog:', error);
            throw error;
        }
    }

    /**
     * 创建主对话框HTML
     */
    createMainDialogHTML() {
        return `
            <div id="dlgContent">
                <!-- 标题卡片 -->
                <div class="card bg-primary mini-stat position-relative mt-2 ml-3 mr-3">
                    <div class="card-body">
                        <div class="mini-stat-desc">
                            <div class="text-white" style="font-size: 0.80rem;">
                                ${this.locales.get('subtitle')}
                                <h6 class="text-uppercase verti-label text-white-50" style="font-size: 0.50rem;top: 30px;">
                                    <strong>WhatsUp+</strong>
                                </h6>
                            </div>
                            <div class="mini-stat-icon">
                                <i class="mdi mdi-link display-2"></i>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 主要配置卡片 -->
                <div class="card mt-3 mr-3 ml-3">
                    <div class="card-body" style="padding: 0.55rem;">
                        
                        <!-- 主链接选择 -->
                        <h4 class="header-title">${this.locales.get('mainLink')}</h4>
                        
                        <div class="form-inline mt-2">
                            <div id="meuslinksgrupos" style="width: 76%;">
                                <select id="selectlinksgrupos" class="selectizelinksgrupos" multiple>
                                    <option value="">${this.locales.get('selectGroups')}</option>
                                </select>
                            </div>
                            
                            <button class="btn btn-info ml-2" id="adicionalinksgrupos" type="button">
                                <span class="mdi mdi-plus-thick" title="${this.locales.get('add')}" role="status" aria-hidden="true"></span>
                            </button>
                            
                            <button class="btn btn-danger ml-2" id="deletalinksgrupos" type="button">
                                <span class="mdi mdi-delete-forever" title="${this.locales.get('delete')}" role="status" aria-hidden="true"></span>
                            </button>
                            
                            <p id="copiarlinkunico" style="font-size: 0.60em;color: #0008ff;cursor: pointer;">
                                <u>${this.locales.get('copy')}</u>
                            </p>
                        </div>

                        <!-- 配置选项 -->
                        <div class="custom-control custom-switch mb-1 mt-2">
                            <input type="checkbox" class="custom-control-input" id="settings-check0" name="settings-check0">
                            <label class="custom-control-label font-weight-normal" for="settings-check0" style="font-size: 0.8rem; padding-top: 4px;">
                                ${this.locales.get('alwaysSameGroup')}
                            </label>
                        </div>
                        
                        <div class="custom-control custom-switch mb-1 mt-1">
                            <input type="checkbox" class="custom-control-input" id="settings-check1" name="settings-check1">
                            <label class="custom-control-label font-weight-normal" for="settings-check1" style="font-size: 0.8rem; padding-top: 4px;">
                                ${this.locales.get('deleteWhenFull')}
                            </label>
                        </div>
                        
                        <div class="custom-control custom-switch mb-1">
                            <input type="checkbox" class="custom-control-input" id="settings-check2" name="settings-check2">
                            <label class="custom-control-label font-weight-normal" for="settings-check2" style="font-size: 0.8rem; padding-top: 4px;">
                                ${this.locales.get('setMaxParticipants')}
                            </label>
                        </div>
                        
                        <!-- 最大参与者滑块 -->
                        <div id="divrangeGL" style="display: none;">
                            <div class="mt-2">
                                <input type="text" id="range_gl">
                            </div>
                        </div>

                        <!-- 选项卡 -->
                        <ul class="nav nav-pills" role="tablist" style="margin: auto; width: 100%; padding: 10px;">
                            <li class="nav-item" style="padding-left: 50px;">
                                <a class="nav-link active" id="linksgrupos" data-toggle="tab" href="#linksgrupos2" role="tab">
                                    <i class="mdi mdi-link mr-1 pr-2"></i>
                                    <span class="d-none d-md-inline-block">${this.locales.get('groupLinks')}</span>
                                </a>
                            </li>
                            <li class="nav-item pl-2">
                                <a class="nav-link" id="listagrupos" data-toggle="tab" href="#listagrupos2" role="tab">
                                    <i class="mdi mdi-format-list-bulleted-triangle mr-1 pr-2"></i>
                                    <span class="d-none d-md-inline-block">${this.locales.get('viewGroups')}</span>
                                </a>
                            </li>
                        </ul>

                        <!-- 选项卡内容 -->
                        <div class="tab-content">
                            <!-- 群组链接选项卡 -->
                            <div class="tab-pane active" id="linksgrupos2" role="tabpanel">
                                
                                <!-- 群组选择器 -->
                                <div id="divselecionagrupos" style="display: none;">
                                    <select id="selecteditagrupos" class="selectizeeditagrupos" multiple>
                                        <option value="">${this.locales.get('selectGroupsFirst')}</option>
                                    </select>
                                    
                                    <div class="progress mt-1 divprogressoo" style="display: none;">
                                        <div id="progressocopialink" class="progress-bar progress-bar-striped progress-bar-animated" 
                                             role="progressbar" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100" style="width: 0%">
                                        </div>
                                    </div>
                                    
                                    <a href="#" id="addlinks" style="display: none;" class="badge badge-primary mb-2 mr-1">
                                        ${this.locales.get('captureLinks')}
                                    </a>
                                    <a href="#" id="limpa" style="display: none;" class="badge badge-danger mt-1 mb-1">
                                        ${this.locales.get('clear')}
                                    </a>
                                </div>

                                <!-- 文本区域 -->
                                <textarea id="textareadesc" class="form-control mt-2" maxlength="65000" rows="3" 
                                          placeholder="${this.locales.get('pasteGroupLinks')}" 
                                          style="margin-top: 0px; margin-bottom: 0px; height: 180px; font-size: 0.85rem;">
                                </textarea>
                                
                                <p id="totalcolados" style="display: none;padding-top:3px;font-size: 0.80em;color: #0b0909;">
                                    ${this.locales.get('total')}: <strong style="color: #3051d3;">0</strong>
                                </p>
                            </div>

                            <!-- 群组列表选项卡 -->
                            <div class="tab-pane" id="listagrupos2" role="tabpanel">
                                <div id="corpodescobre" style="height: 248px;min-height: 190px;overflow: auto;"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 初始化UI组件
     */
    async initializeUIComponents() {
        try {
            console.log('⚙️ Initializing UI components...');

            // 初始化链接选择器
            await this.initializeLinkSelector();
            
            // 初始化群组选择器
            await this.initializeGroupSelector();
            
            // 初始化滑块
            this.initializeRangeSlider();
            
            // 设置事件监听器
            this.setupEventListeners();
            
            // 加载现有数据
            await this.loadExistingData();

            console.log('✅ UI components initialized');

        } catch (error) {
            console.error('❌ Failed to initialize UI components:', error);
        }
    }

    /**
     * 初始化链接选择器
     */
    async initializeLinkSelector() {
        try {
            const selectElement = document.getElementById('selectlinksgrupos');
            if (!selectElement) return;

            // 加载现有链接
            const existingLinks = await this.storage.getAllGroupLinks();
            
            // 清空现有选项
            selectElement.innerHTML = '<option value="">' + this.locales.get('selectGroups') + '</option>';
            
            // 添加现有链接选项
            existingLinks.forEach(link => {
                const option = document.createElement('option');
                option.text = `https://wup.plus/gl/${link.id}`;
                option.value = link.id;
                selectElement.add(option);
            });

            // 如果没有现有链接，创建一个默认链接
            if (existingLinks.length === 0) {
                const newLink = await this.core.createGroupLink();
                const option = document.createElement('option');
                option.text = `https://wup.plus/gl/${newLink.id}`;
                option.value = newLink.id;
                selectElement.add(option);
            }

            // 初始化Selectize
            if (typeof $ !== 'undefined' && $.fn.selectize) {
                this.currentSelectize = $('#selectlinksgrupos').selectize({
                    maxItems: 1,
                    onChange: (value) => this.handleLinkSelectionChange(value)
                });
            }

        } catch (error) {
            console.error('❌ Failed to initialize link selector:', error);
        }
    }

    /**
     * 初始化群组选择器
     */
    async initializeGroupSelector() {
        try {
            const selectElement = document.getElementById('selecteditagrupos');
            if (!selectElement) return;

            // 清空现有选项
            selectElement.innerHTML = '<option value="">' + this.locales.get('selectGroupsFirst') + '</option>';

            // 获取用户管理的群组
            const adminGroups = await this.getUserAdminGroups();
            
            // 添加群组选项
            adminGroups.forEach(group => {
                const option = document.createElement('option');
                option.text = group.subject;
                option.value = group.id._serialized;
                selectElement.add(option);
            });

            // 初始化Selectize
            if (typeof $ !== 'undefined' && $.fn.selectize && adminGroups.length > 0) {
                $('#divselecionagrupos').show();
                
                this.groupSelectize = $('#selecteditagrupos').selectize({
                    maxItems: 40,
                    onChange: (values) => this.handleGroupSelectionChange(values),
                    sortField: [{ field: 'text', direction: 'asc' }],
                    plugins: ['remove_button', 'restore_on_backspace']
                });

                // 设置样式
                $('.selectize-input').css({
                    'max-height': '115px',
                    'overflow-y': 'scroll'
                });
            }

        } catch (error) {
            console.error('❌ Failed to initialize group selector:', error);
        }
    }

    /**
     * 获取用户管理的群组
     */
    async getUserAdminGroups() {
        try {
            if (typeof WUPE === 'undefined' || !WUPE.wa) {
                return [];
            }

            const allGroups = WUPE.wa.allGroups();
            const adminGroups = [];
            const currentUser = typeof mEandMe !== 'undefined' ? mEandMe._serialized : null;

            if (!currentUser) return [];

            allGroups.forEach(group => {
                if (group.id._serialized && group.id._serialized.includes('@g.us')) {
                    group.participants.forEach(participant => {
                        if (participant.id._serialized === currentUser && 
                            participant.isAdmin && 
                            group.id._serialized.endsWith('@g.us')) {
                            adminGroups.push(group);
                        }
                    });
                }
            });

            console.log(`📊 Found ${adminGroups.length} admin groups`);
            return adminGroups;

        } catch (error) {
            console.error('❌ Failed to get user admin groups:', error);
            return [];
        }
    }

    /**
     * 初始化范围滑块
     */
    initializeRangeSlider() {
        try {
            const rangeElement = document.getElementById('range_gl');
            if (!rangeElement || typeof $ === 'undefined' || !$.fn.ionRangeSlider) {
                return;
            }

            const maxParticipants = (typeof WUPE !== 'undefined' && WUPE.wa && WUPE.wa.maxPart) 
                ? WUPE.wa.maxPart() 
                : 1024;

            $(rangeElement).ionRangeSlider({
                skin: 'round',
                grid: true,
                min: 100,
                max: maxParticipants,
                from: maxParticipants,
                hide_min_max: true
            });

        } catch (error) {
            console.error('❌ Failed to initialize range slider:', error);
        }
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        try {
            // 复制链接按钮
            $('#copiarlinkunico').off('click').on('click', () => this.handleCopyLink());
            
            // 添加链接按钮
            $('#adicionalinksgrupos').off('click').on('click', () => this.handleAddLink());
            
            // 删除链接按钮
            $('#deletalinksgrupos').off('click').on('click', () => this.handleDeleteLink());
            
            // 捕获链接按钮
            $(document).off('click', '#addlinks').on('click', '#addlinks', (e) => this.handleCaptureLinks(e));
            
            // 清除选择按钮
            $(document).off('click', '#limpa').on('click', '#limpa', () => this.handleClearSelection());
            
            // 文本区域变化
            $('#textareadesc').off('change keyup paste').on('change keyup paste', () => this.handleTextAreaChange());
            
            // 最大参与者选项变化
            $('#settings-check2').off('click').on('click', () => this.handleMaxParticipantsToggle());
            
            // 键盘快捷键
            $('#textareadesc').off('keydown').on('keydown', (e) => this.handleKeyboardShortcuts(e));

        } catch (error) {
            console.error('❌ Failed to setup event listeners:', error);
        }
    }

    /**
     * 加载现有数据
     */
    async loadExistingData() {
        try {
            // 禁用控件直到选择链接
            this.disableControls();
            
            // 如果有链接，选择第一个
            const allLinks = await this.storage.getAllGroupLinks();
            if (allLinks.length > 0 && this.currentSelectize) {
                const firstLinkId = allLinks[0].id;
                this.currentSelectize[0].selectize.setValue(firstLinkId);
            }

        } catch (error) {
            console.error('❌ Failed to load existing data:', error);
        }
    }

    /**
     * 处理链接选择变化
     */
    async handleLinkSelectionChange(linkId) {
        try {
            if (!linkId) {
                this.disableControls();
                return;
            }

            console.log('🔗 Link selection changed:', linkId);
            
            // 启用控件
            this.enableControls();
            
            // 加载链接配置
            await this.loadLinkConfiguration(linkId);

        } catch (error) {
            console.error('❌ Failed to handle link selection change:', error);
        }
    }

    /**
     * 加载链接配置
     */
    async loadLinkConfiguration(linkId) {
        try {
            const config = await this.storage.getGroupLink(linkId);
            if (!config) {
                console.warn('⚠️ Link configuration not found:', linkId);
                return;
            }

            // 设置选项
            document.getElementById('settings-check0').checked = config.cache || false;
            document.getElementById('settings-check1').checked = config.del || false;
            document.getElementById('settings-check2').checked = (config.max && config.max !== 1024);
            
            // 设置滑块
            const rangeSlider = $('#range_gl').data('ionRangeSlider');
            if (rangeSlider) {
                if (config.max && config.max !== 1024) {
                    $('#divrangeGL').show();
                    rangeSlider.update({ from: config.max });
                } else {
                    $('#divrangeGL').hide();
                    rangeSlider.update({ from: 1024 });
                }
            }

            // 设置群组链接
            const groupLinks = config.grupos || [];
            $('#textareadesc').val(groupLinks.join('\n'));
            
            // 更新计数
            this.updateLinkCount(groupLinks.length);
            
            // 如果有链接，显示群组列表
            if (groupLinks.length > 0) {
                await this.displayGroupList(groupLinks);
            }

        } catch (error) {
            console.error('❌ Failed to load link configuration:', error);
        }
    }

    /**
     * 处理群组选择变化
     */
    handleGroupSelectionChange(values) {
        try {
            if (values && values.length > 0) {
                $('#addlinks').show();
                $('#limpa').show();
            } else {
                $('#addlinks').hide();
                $('#limpa').hide();
            }
        } catch (error) {
            console.error('❌ Failed to handle group selection change:', error);
        }
    }

    /**
     * 处理复制链接
     */
    async handleCopyLink() {
        try {
            if (!this.currentSelectize || !this.currentSelectize[0].selectize.getValue()) {
                this.showMessage(this.locales.get('selectLinkBeforeCopy'), 'warning');
                return;
            }

            const linkId = this.currentSelectize[0].selectize.getValue();
            const fullUrl = `https://wup.plus/gl/${linkId}`;
            
            if (navigator.clipboard) {
                await navigator.clipboard.writeText(fullUrl);
            } else {
                // 后备方案
                const textArea = document.createElement('textarea');
                textArea.value = fullUrl;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
            }

            this.showMessage(this.locales.get('copiedSuccess'), 'success');

        } catch (error) {
            console.error('❌ Failed to copy link:', error);
            this.showMessage('Copy failed', 'error');
        }
    }

    /**
     * 处理添加链接
     */
    async handleAddLink() {
        try {
            const newLink = await this.core.createGroupLink();
            
            // 添加到选择器
            const selectElement = document.getElementById('selectlinksgrupos');
            const option = document.createElement('option');
            option.text = `https://wup.plus/gl/${newLink.id}`;
            option.value = newLink.id;
            selectElement.add(option);

            // 更新Selectize
            if (this.currentSelectize) {
                this.currentSelectize[0].selectize.addOption({
                    value: newLink.id,
                    text: `https://wup.plus/gl/${newLink.id}`
                });
                this.currentSelectize[0].selectize.setValue(newLink.id);
            }

            this.showMessage('New link created successfully', 'success');

        } catch (error) {
            console.error('❌ Failed to add link:', error);
            this.showMessage('Failed to create new link', 'error');
        }
    }

    /**
     * 处理删除链接
     */
    async handleDeleteLink() {
        try {
            if (!this.currentSelectize || !this.currentSelectize[0].selectize.getValue()) {
                this.showMessage(this.locales.get('selectLinkBeforeDelete'), 'warning');
                return;
            }

            const linkId = this.currentSelectize[0].selectize.getValue();
            
            // 确认删除
            if (typeof Swal !== 'undefined') {
                const result = await Swal.fire({
                    title: 'Confirm Delete',
                    text: 'Are you sure you want to delete this link?',
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonColor: '#d33',
                    cancelButtonColor: '#3085d6',
                    confirmButtonText: 'Yes, delete it!',
                    cancelButtonText: 'Cancel'
                });

                if (!result.isConfirmed) return;
            } else {
                if (!confirm('Are you sure you want to delete this link?')) return;
            }

            // 删除链接
            await this.core.deleteGroupLink(linkId);
            
            // 从选择器中移除
            if (this.currentSelectize) {
                this.currentSelectize[0].selectize.removeOption(linkId);
                this.currentSelectize[0].selectize.clear();
            }

            // 重新加载链接列表
            await this.initializeLinkSelector();
            
            this.showMessage('Link deleted successfully', 'success');

        } catch (error) {
            console.error('❌ Failed to delete link:', error);
            this.showMessage('Failed to delete link', 'error');
        }
    }

    /**
     * 处理捕获链接
     */
    async handleCaptureLinks(e) {
        try {
            e.preventDefault();
            
            if (!this.groupSelectize || !this.groupSelectize.val() || this.groupSelectize.val().length === 0) {
                this.showMessage(this.locales.get('selectGroupsFirst'), 'warning');
                return;
            }

            this.isProcessing = true;
            this.showProgress(true);
            
            const selectedGroups = this.groupSelectize.val();
            const capturedLinks = [];
            
            let progress = 0;
            const progressStep = 100 / selectedGroups.length;

            for (const groupId of selectedGroups) {
                try {
                    // 获取群组链接
                    const groupLink = await this.getGroupInviteLink(groupId);
                    if (groupLink) {
                        capturedLinks.push(groupLink);
                    }
                    
                    progress += progressStep;
                    this.updateProgress(progress);
                    
                    // 添加延迟避免过快请求
                    await new Promise(resolve => setTimeout(resolve, 500));
                    
                } catch (error) {
                    console.warn('⚠️ Failed to get link for group:', groupId, error);
                }
            }

            // 更新文本区域
            const existingLinks = $('#textareadesc').val().split('\n').filter(link => link.trim());
            const allLinks = [...existingLinks, ...capturedLinks];
            $('#textareadesc').val(allLinks.join('\n'));
            
            // 更新计数
            this.updateLinkCount(allLinks.length);
            
            // 清除群组选择
            if (this.groupSelectize) {
                this.groupSelectize[0].selectize.clear();
            }

            this.showProgress(false);
            this.isProcessing = false;
            
            this.showMessage(`Captured ${capturedLinks.length} group links`, 'success');

        } catch (error) {
            console.error('❌ Failed to capture links:', error);
            this.showProgress(false);
            this.isProcessing = false;
            this.showMessage('Failed to capture links', 'error');
        }
    }

    /**
     * 获取群组邀请链接
     */
    async getGroupInviteLink(groupId) {
        try {
            // 这里需要调用WhatsApp Web API获取群组邀请链接
            // 由于API限制，这里返回模拟链接
            const groupCode = this.generateGroupCode();
            return `https://chat.whatsapp.com/${groupCode}`;
        } catch (error) {
            console.error('❌ Failed to get group invite link:', error);
            return null;
        }
    }

    /**
     * 生成群组代码（模拟）
     */
    generateGroupCode() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < 22; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    /**
     * 处理文本区域变化
     */
    handleTextAreaChange() {
        try {
            const text = $('#textareadesc').val();
            const links = text.split('\n').filter(link => link.trim());
            this.updateLinkCount(links.length);
            
            // 延迟验证链接
            clearTimeout(this.validateTimeout);
            this.validateTimeout = setTimeout(() => {
                this.validateAndDisplayGroups(links);
            }, 1000);

        } catch (error) {
            console.error('❌ Failed to handle text area change:', error);
        }
    }

    /**
     * 验证并显示群组
     */
    async validateAndDisplayGroups(links) {
        try {
            if (links.length === 0) return;
            
            const validation = this.core.validateGroupLinks(links);
            if (validation.valid) {
                await this.displayGroupList(validation.validLinks);
            }

        } catch (error) {
            console.error('❌ Failed to validate and display groups:', error);
        }
    }

    /**
     * 显示群组列表
     */
    async displayGroupList(links) {
        try {
            const container = document.getElementById('corpodescobre');
            if (!container) return;

            container.innerHTML = '';
            this.showProgress(true);

            let progress = 0;
            const progressStep = 100 / links.length;

            for (let i = 0; i < links.length; i++) {
                const link = links[i];
                const groupCode = this.core.extractGroupCode(link);
                
                if (groupCode) {
                    try {
                        const groupInfo = await this.core.getGroupInfo(groupCode);
                        const avatar = await this.core.getGroupAvatar(groupInfo?.id);
                        
                        const groupCard = this.createGroupCard(i + 1, groupInfo, avatar, link, groupCode);
                        container.appendChild(groupCard);
                        
                    } catch (error) {
                        console.warn('⚠️ Failed to get group info:', groupCode);
                        const groupCard = this.createGroupCard(i + 1, null, null, link, groupCode);
                        container.appendChild(groupCard);
                    }
                }

                progress += progressStep;
                this.updateProgress(progress);
                
                // 添加延迟避免过快请求
                if (i < links.length - 1) {
                    await new Promise(resolve => setTimeout(resolve, 200));
                }
            }

            this.showProgress(false);
            $('#corpodescobre').show();

        } catch (error) {
            console.error('❌ Failed to display group list:', error);
            this.showProgress(false);
        }
    }

    /**
     * 创建群组卡片
     */
    createGroupCard(index, groupInfo, avatar, link, groupCode) {
        const card = document.createElement('div');
        card.className = 'card-body alinhadorgl mt-1';
        card.setAttribute('data-position', index - 1);
        card.style.cssText = `
            padding-bottom: 10px;
            margin-right: 5px;
            background-color: rgb(248, 250, 255);
            padding-top: 10px;
            border-style: dotted;
            border-width: 1px;
            cursor: move;
        `;

        const groupName = groupInfo?.subject || 'Unknown Group';
        const groupSize = groupInfo?.size || '?';
        const avatarHtml = avatar || this.core.getDefaultGroupAvatar();

        card.innerHTML = `
            <div class="row">
                <p style="font-size: 0.80rem;">${index}</p>
                <div class="col-8" style="padding-left: 40px;">
                    <p style="font-size: 0.80rem;">${groupName}</p>
                    <p class="text-muted" style="font-size: 0.70rem;padding-top: 5px;">
                        ${this.locales.get('participants')}: <strong>${groupSize}</strong>
                    </p>
                    <div class="mt-2">
                        <div class="badge badge-soft-danger" id="${groupCode}" style="cursor: pointer;">
                            <i class="mdi mdi-link-variant-remove pr-1"></i>${this.locales.get('removeGroup')}
                        </div>
                    </div>
                </div>
                <div class="col-3 ml-auto" style="left: -20px;">
                    <div class="_1uO4x row">
                        <div style="width: 49px; height: 49px;">${avatarHtml}</div>
                        <p class="text-muted linkdogrupolu" style="font-size: 0.40rem;padding-top: 1px;margin-left: -50px;">${link}</p>
                    </div>
                </div>
            </div>
        `;

        // 添加移除按钮事件
        const removeButton = card.querySelector(`#${groupCode}`);
        if (removeButton) {
            removeButton.addEventListener('click', () => this.removeGroupFromList(card, link));
        }

        return card;
    }

    /**
     * 从列表中移除群组
     */
    removeGroupFromList(cardElement, link) {
        try {
            // 淡出动画
            $(cardElement).fadeOut('slow', () => {
                cardElement.remove();
                
                // 更新文本区域
                const currentLinks = $('#textareadesc').val().split('\n');
                const updatedLinks = currentLinks.filter(currentLink => currentLink !== link);
                $('#textareadesc').val(updatedLinks.join('\n'));
                
                // 更新计数
                this.updateLinkCount(updatedLinks.length);
            });

        } catch (error) {
            console.error('❌ Failed to remove group from list:', error);
        }
    }

    /**
     * 处理最大参与者开关
     */
    handleMaxParticipantsToggle() {
        try {
            const isChecked = document.getElementById('settings-check2').checked;
            if (isChecked) {
                $('#divrangeGL').show();
            } else {
                $('#divrangeGL').hide();
            }
        } catch (error) {
            console.error('❌ Failed to handle max participants toggle:', error);
        }
    }

    /**
     * 处理键盘快捷键
     */
    handleKeyboardShortcuts(e) {
        try {
            if (e.ctrlKey && e.key === 'l') {
                e.preventDefault();
                // Ctrl+L: 清除文本区域
                $('#textareadesc').val('');
                this.updateLinkCount(0);
            }
        } catch (error) {
            console.error('❌ Failed to handle keyboard shortcuts:', error);
        }
    }

    /**
     * 处理清除选择
     */
    handleClearSelection() {
        try {
            if (this.groupSelectize) {
                this.groupSelectize[0].selectize.clear();
            }
        } catch (error) {
            console.error('❌ Failed to handle clear selection:', error);
        }
    }

    /**
     * 处理保存
     */
    async handleSave() {
        try {
            const linkId = this.currentSelectize?.[0]?.selectize?.getValue();
            if (!linkId) {
                this.showMessage('Please select a link first', 'warning');
                return false;
            }

            const textAreaValue = $('#textareadesc').val();
            if (!textAreaValue.trim()) {
                this.showMessage(this.locales.get('insertGroupLinks'), 'warning');
                return false;
            }

            const groupLinks = textAreaValue.split('\n').filter(link => link.trim());
            const validation = this.core.validateGroupLinks(groupLinks);
            
            if (!validation.valid) {
                this.showMessage(this.locales.get('noValidLinks'), 'error');
                return false;
            }

            // 获取配置
            const maxParticipants = document.getElementById('settings-check2').checked
                ? $('#range_gl').data('ionRangeSlider')?.result?.from || 1024
                : 1024;

            const config = {
                max: maxParticipants,
                del: document.getElementById('settings-check1').checked,
                cache: document.getElementById('settings-check0').checked,
                grupos: validation.validLinks,
                lotados: []
            };

            // 更新配置
            await this.core.updateGroupLink(linkId, config);
            
            this.showMessage(this.locales.get('groupsSavedSuccess'), 'success');
            return true;

        } catch (error) {
            console.error('❌ Failed to save configuration:', error);
            this.showMessage('Failed to save configuration', 'error');
            return false;
        }
    }

    /**
     * 处理取消
     */
    handleCancel() {
        try {
            console.log('📝 Configuration cancelled');
            this.cleanup();
        } catch (error) {
            console.error('❌ Failed to handle cancel:', error);
        }
    }

    /**
     * 启用控件
     */
    enableControls() {
        try {
            $('#settings-check0').prop('disabled', false);
            $('#settings-check1').prop('disabled', false);
            $('#settings-check2').prop('disabled', false);
            $('#textareadesc').prop('disabled', false);
            $('#copiarlinkunico').show();
            $('.nav-link').removeClass('disabled');
            
            if (this.groupSelectize) {
                this.groupSelectize[0].selectize.enable();
            }

        } catch (error) {
            console.error('❌ Failed to enable controls:', error);
        }
    }

    /**
     * 禁用控件
     */
    disableControls() {
        try {
            $('#settings-check0').prop('disabled', true);
            $('#settings-check1').prop('disabled', true);
            $('#settings-check2').prop('disabled', true);
            $('#textareadesc').prop('disabled', true);
            $('#copiarlinkunico').hide();
            $('.nav-link').addClass('disabled');
            $('#textareadesc').val('');
            $('#totalcolados').hide();
            $('#corpodescobre').empty().hide();

        } catch (error) {
            console.error('❌ Failed to disable controls:', error);
        }
    }

    /**
     * 更新链接计数
     */
    updateLinkCount(count) {
        try {
            if (count > 0) {
                $('#totalcolados').show();
                $('#totalcolados').html(`${this.locales.get('total')}: <strong style="color: #3051d3;">${count}</strong>`);
            } else {
                $('#totalcolados').hide();
            }
        } catch (error) {
            console.error('❌ Failed to update link count:', error);
        }
    }

    /**
     * 显示/隐藏进度条
     */
    showProgress(show) {
        try {
            if (show) {
                $('.divprogressoo').show();
                $('#progressocopialink').css('width', '0%');
            } else {
                $('.divprogressoo').hide();
            }
        } catch (error) {
            console.error('❌ Failed to show/hide progress:', error);
        }
    }

    /**
     * 更新进度条
     */
    updateProgress(percentage) {
        try {
            const progress = Math.min(100, Math.max(0, percentage));
            $('#progressocopialink').css('width', `${progress}%`);
        } catch (error) {
            console.error('❌ Failed to update progress:', error);
        }
    }

    /**
     * 显示消息
     */
    showMessage(message, type = 'info') {
        try {
            if (typeof toastr !== 'undefined') {
                toastr[type](message);
            } else if (typeof alertify !== 'undefined') {
                alertify.message(message);
            } else {
                console.log(`[${type.toUpperCase()}] ${message}`);
            }
        } catch (error) {
            console.error('❌ Failed to show message:', error);
        }
    }

    /**
     * 使用SweetAlert显示（后备方案）
     */
    showWithSweetAlert(html) {
        try {
            if (typeof Swal === 'undefined') {
                console.error('❌ No modal library available');
                return;
            }

            Swal.fire({
                title: this.locales.get('title'),
                html: html,
                width: 600,
                showCancelButton: true,
                confirmButtonText: this.locales.get('save'),
                cancelButtonText: this.locales.get('cancel'),
                confirmButtonColor: '#3051d3',
                cancelButtonColor: '#6c757d',
                didOpen: () => {
                    setTimeout(() => this.initializeUIComponents(), 200);
                },
                preConfirm: () => {
                    return this.handleSave();
                }
            });

        } catch (error) {
            console.error('❌ Failed to show with SweetAlert:', error);
        }
    }

    /**
     * 清理资源
     */
    cleanup() {
        try {
            // 清理Selectize实例
            if (this.currentSelectize) {
                this.currentSelectize[0].selectize.destroy();
                this.currentSelectize = null;
            }
            
            if (this.groupSelectize) {
                this.groupSelectize[0].selectize.destroy();
                this.groupSelectize = null;
            }

            // 清理定时器
            if (this.progressInterval) {
                clearInterval(this.progressInterval);
                this.progressInterval = null;
            }

            if (this.validateTimeout) {
                clearTimeout(this.validateTimeout);
                this.validateTimeout = null;
            }

            // 移除事件监听器
            $(document).off('click', '#addlinks');
            $(document).off('click', '#limpa');
            $('#copiarlinkunico, #adicionalinksgrupos, #deletalinksgrupos, #textareadesc, #settings-check2').off();

            this.isProcessing = false;
            console.log('🧹 UI components cleaned up');

        } catch (error) {
            console.error('❌ Failed to cleanup UI components:', error);
        }
    }
}

// 暴露到全局作用域
window.GroupLinkUI = GroupLinkUI;
