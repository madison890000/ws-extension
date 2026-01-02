/**
 * 群组单链接 - UI界面
 */

class GroupSingleLinkUI {
    constructor(core) {
        this.core = core;
        this.currentLink = null;
        this.selectedGroups = new Set();
    }

    /**
     * 获取基础URL（用于拼接单链接）
     */
    getBaseUrl() {
        // 优先使用 API_CONFIG
        if (window.API_CONFIG && window.API_CONFIG.baseURL) {
            return window.API_CONFIG.baseURL;
        }
        
        // 降级：使用当前页面的协议和域名
        return `${window.location.protocol}//${window.location.host}`;
    }

    /**
     * 拼接完整的单链接URL
     */
    buildSingleLinkUrl(linkId) {
        const baseUrl = this.getBaseUrl();
        return `${baseUrl}/join/${linkId}`;
    }

    /**
     * 显示主界面
     */
    async show() {
        try {
            const getText = window.getGroupSingleLinkText;

            // ======================================================
            // 等待桥接客户端就绪
            // ======================================================
            if (window.WPPBridgeClient && !window.WPPBridgeClient.isReady) {
                console.log('[UI] ⏳ 等待桥接客户端就绪...');
                try {
                    await new Promise((resolve, reject) => {
                        const timeout = setTimeout(() => {
                            console.warn('[UI] ⚠️ 等待桥接超时，继续显示界面');
                            resolve();
                        }, 3000); // 3秒超时
                        
                        document.addEventListener('wppBridgeClientReady', () => {
                            clearTimeout(timeout);
                            console.log('[UI] ✅ 桥接客户端已就绪');
                            resolve();
                        }, { once: true });
                    });
                } catch (e) {
                    console.warn('[UI] ⚠️ 等待桥接失败:', e);
                }
            }

            // ======================================================
            // 强制重新加载用户信息（确保使用最新数据）
            // ======================================================
            console.log('[UI] 📱 显示界面前，重新加载用户信息...');
            await this.core.loadUserInfo();
            
            // 获取最新的用户信息
            const userInfo = this.core.currentUser;
            console.log('[UI] 👤 当前用户信息:', {
                user_id: userInfo?.user_id,
                cellphone: userInfo?.cellphone,
                name: userInfo?.name,
                isTemporary: userInfo?.isTemporary,
                source: userInfo?.source
            });
            
            const isTemporary = userInfo?.isTemporary;
            const dataSource = userInfo?.source;

            // 根据数据来源显示不同的提示（仅错误状态）
            let warningBanner = '';
            
            if (isTemporary) {
                // 临时用户 - 严重警告
                warningBanner = `
                    <div class="alert alert-danger">
                        <div>
                            <strong>${getText('errorLabel')}</strong> ${getText('warningTemporaryUser')}<br>
                            <small>${getText('warningTemporaryUserDetails')}</small>
                        </div>
                    </div>
                `;
            }
            // 正常状态不显示"已连接"提示

            const html = `
                <div class="group-single-link-container">
                    <div class="gsl-header">
                        <h2>
                            <i class="material-icons">link</i>
                            ${getText('moduleTitle')}
                        </h2>
                        <p class="gsl-description">${getText('moduleDescription')}</p>
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 20px;">
                            ${userInfo ? `
                                <div class="gsl-user-info">
                                    <span class="gsl-user-name">${this.escapeHtml(userInfo.name || 'User')}</span>
                                    <span class="gsl-user-separator">•</span>
                                    <span class="gsl-user-phone">${this.escapeHtml(userInfo.cellphone || userInfo.user_id)}</span>
                                </div>
                            ` : '<div></div>'}
                            <button class="btn btn-primary gsl-create-btn" id="gsl-create-btn">
                                <span>${getText('btnCreate')}</span>
                            </button>
                        </div>
                    </div>

                    ${warningBanner}

                    <div class="gsl-content">
                        <div class="gsl-loading" id="gsl-loading">
                            <div class="spinner-border"></div>
                            <p>${getText('msgLoadingGroups')}</p>
                        </div>

                        <div class="gsl-links-list" id="gsl-links-list">
                            <!-- Links will be rendered here -->
                        </div>

                        <div class="gsl-empty" id="gsl-empty" style="display: none;">
                            <i class="material-icons">link_off</i>
                            <p>${getText('msgNoLinks')}</p>
                        </div>

                        <div class="gsl-create-form-container" id="gsl-create-form-container" style="display: none;">
                            <!-- Create form will be rendered here -->
                        </div>
                    </div>
                </div>
            `;

            // 使用原生弹窗显示
            this.showNativeModal(html);
        } catch (error) {
            console.error('❌ Failed to show UI:', error);
            this.showError(error.message);
        }
    }

    /**
     * 绑定主界面事件
     */
    bindMainEvents() {
        // 创建按钮
        document.getElementById('gsl-create-btn')?.addEventListener('click', () => {
            this.showCreateDialog();
        });
    }

    /**
     * 加载用户的所有链接
     */
    async loadLinks() {
        const loadingEl = document.getElementById('gsl-loading');
        const listEl = document.getElementById('gsl-links-list');
        const emptyEl = document.getElementById('gsl-empty');
        
        // 移除旧的离线模式提示（如果有）
        const oldOfflineBanner = document.querySelector('.gsl-offline-banner');
        if (oldOfflineBanner) {
            oldOfflineBanner.remove();
        }

        try {
            loadingEl.style.display = 'block';
            listEl.style.display = 'none';
            emptyEl.style.display = 'none';

            const links = await this.core.getUserLinks();

            loadingEl.style.display = 'none';

            if (links && links.length > 0) {
                listEl.innerHTML = this.renderLinksList(links);
                listEl.style.display = 'block';
                this.bindLinksListEvents();
                
                // 检查是否是从缓存加载的（离线模式）
                if (this.core.isOfflineMode) {
                    this.showOfflineBanner();
                }
            } else {
                emptyEl.style.display = 'block';
            }
        } catch (error) {
            console.error('❌ Failed to load links:', error);
            loadingEl.style.display = 'none';
            
            // 确保错误信息是字符串
            const errorMessage = error?.message || error?.toString() || '加载链接失败.';
            this.showError(errorMessage);
        }
    }
    
    /**
     * 显示离线模式横幅
     */
    showOfflineBanner() {
        const content = document.querySelector('.gsl-content');
        if (!content) return;
        
        const banner = document.createElement('div');
        banner.className = 'alert alert-warning gsl-offline-banner';
        banner.style.marginBottom = '20px';
        banner.innerHTML = `
            <div class="d-flex align-items-center">
                <i class="material-icons" style="margin-right: 10px;">cloud_off</i>
                <div>
                    <strong>离线模式</strong><br>
                    <small>无法连接到服务器，正在显示本地缓存的数据。某些功能可能不可用。</small>
                </div>
            </div>
        `;
        
        content.insertBefore(banner, content.firstChild);
    }

    /**
     * 渲染链接列表
     */
    renderLinksList(links) {
        const getText = window.getGroupSingleLinkText;

        return `
            <div class="table-responsive">
                <table class="table table-hover gsl-table">
                    <thead>
                        <tr>
                            <th>${getText('colTitle')}</th>
                            <th>${getText('colLink')}</th>
                            <th>${getText('colGroups')}</th>
                            <th>${getText('colClicks')}</th>
                            <th>${getText('colJoins')}</th>
                            <th>${getText('colStatus')}</th>
                            <th>${getText('colActions')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${links.map(link => this.renderLinkRow(link)).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    /**
     * 渲染单个链接行
     */
    renderLinkRow(link) {
        const getText = window.getGroupSingleLinkText;
        const statusText = link.is_active ? getText('statusActive') : getText('statusInactive');
        const statusClass = link.is_active ? 'badge-success' : 'badge-secondary';
        // 使用数据库id而不是link_id
        const linkDbId = link.id || link.link_id;
        
        // 前端拼接完整URL
        const fullUrl = this.buildSingleLinkUrl(link.link_id);

        return `
            <tr data-link-id="${link.link_id}" data-link-db-id="${linkDbId}">
                <td>
                    <strong>${this.escapeHtml(link.title)}</strong>
                    ${link.description ? `<br><small class="text-muted">${this.escapeHtml(link.description)}</small>` : ''}
                </td>
                <td>
                    <input type="text" class="form-control form-control-sm gsl-link-input" 
                           value="${fullUrl}" 
                           readonly
                           data-link-url="${fullUrl}"
                           title="${getText('tipCopyLink')}"
                           style="cursor: pointer; max-width: 300px;">
                </td>
                <td>
                    <span class="badge badge-info">${link.total_groups || 0}</span>
                </td>
                <td>${link.total_clicks || 0}</td>
                <td>${link.total_joins || 0}</td>
                <td><span class="badge ${statusClass}">${statusText}</span></td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-primary gsl-edit-btn" 
                                data-link-id="${linkDbId}"
                                title="${getText('tipEditLink')}"
                                style="padding: 6px; width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; font-size: 16px;">
                            ✏️
                        </button>
                        <button class="btn btn-info gsl-stats-btn" 
                                data-link-id="${link.link_id}"
                                title="${getText('tipViewStats')}"
                                style="padding: 6px; width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; font-size: 16px;">
                            📊
                        </button>
                        <button class="btn btn-danger gsl-delete-btn" 
                                data-link-id="${link.link_id}"
                                title="${getText('tipDeleteLink')}"
                                style="padding: 6px; width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; font-size: 16px;">
                            🗑️
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }

    /**
     * 绑定链接列表事件
     */
    bindLinksListEvents() {
        // 点击链接输入框复制
        document.querySelectorAll('.gsl-link-input').forEach(input => {
            input.addEventListener('click', async (e) => {
                const url = e.currentTarget.dataset.linkUrl;
                // 选中文本
                e.currentTarget.select();
                // 复制到剪贴板
                await this.copyLink(url);
            });
        });

        // 编辑链接
        document.querySelectorAll('.gsl-edit-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const linkDbId = e.currentTarget.dataset.linkId;
                // 从列表中查找对应的链接数据
                const row = e.currentTarget.closest('tr');
                const linkId = row.dataset.linkId; // link_id用于获取详情
                await this.showEditDialog(linkDbId, linkId);
            });
        });

        // 查看统计
        document.querySelectorAll('.gsl-stats-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const linkId = e.currentTarget.dataset.linkId;
                await this.showStatistics(linkId);
            });
        });

        // 删除链接
        document.querySelectorAll('.gsl-delete-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const linkId = e.currentTarget.dataset.linkId;
                await this.deleteLink(linkId);
            });
        });
    }

    /**
     * 显示创建表单（在主界面内部）
     */
    async showCreateDialog() {
        const getText = window.getGroupSingleLinkText;

        // 隐藏链接列表和空状态
        document.getElementById('gsl-links-list').style.display = 'none';
        document.getElementById('gsl-empty').style.display = 'none';
        document.getElementById('gsl-loading').style.display = 'none';

        // 渲染创建表单
        const container = document.getElementById('gsl-create-form-container');
        container.innerHTML = `
            <div class="gsl-create-form">
                <div class="row" style="margin-bottom: 10px;">
                    <div class="col-md-6">
                        <div class="form-group row align-items-center" style="margin-bottom: 0;">
                            <label class="col-md-4 col-form-label">${getText('labelTitle')} *</label>
                            <div class="col-md-8">
                                <input type="text" class="form-control" id="gsl-title" required 
                                       placeholder="输入链接标题">
                            </div>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="form-group row align-items-center" style="margin-bottom: 0;">
                            <label class="col-md-4 col-form-label">${getText('labelDescription')}</label>
                            <div class="col-md-8">
                                <input type="text" class="form-control" id="gsl-description" 
                                       placeholder="输入链接描述（可选）">
                            </div>
                        </div>
                    </div>
                </div>

                <div class="row" style="margin-bottom: 10px;">
                    <div class="col-md-6">
                        <div class="form-group row" style="margin-bottom: 0;">
                            <label class="col-md-4 col-form-label" style="padding-top: 8px;">${getText('labelStrategy')}</label>
                            <div class="col-md-8">
                                <select class="form-control" id="gsl-strategy">
                                    <option value="least_members">${getText('strategyLeastMembers')}</option>
                                    <option value="round_robin">${getText('strategyRoundRobin')}</option>
                                    <option value="random">${getText('strategyRandom')}</option>
                                </select>
                                <small class="form-text text-muted" style="margin-top: 2px;">${getText('tipDistributionStrategy')}</small>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="form-group row align-items-center" style="margin-bottom: 0;">
                            <label class="col-md-4 col-form-label">${getText('labelMaxMembers')}</label>
                            <div class="col-md-8">
                                <input type="number" class="form-control" id="gsl-max-members" 
                                       value="256" min="10" max="1024">
                            </div>
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <label class="mb-0">${getText('labelGroups')} *</label>
                        <button type="button" class="btn btn-primary" id="gsl-load-groups-btn">
                            <span>${getText('btnRefresh')}</span>
                        </button>
                    </div>
                    <div id="gsl-groups-container" class="gsl-groups-container">
                        <p class="text-muted text-center py-4 mb-0">
                            <i class="material-icons" style="font-size: 48px; opacity: 0.3;">group</i><br>
                            点击上方按钮加载您的 WhatsApp 群组
                        </p>
                    </div>
                </div>

                <div class="gsl-create-form-actions">
                    <button type="button" class="btn btn-lg btn-secondary" id="gsl-cancel-create-btn">
                        <span>${getText('btnCancel')}</span>
                    </button>
                    <button type="button" class="btn btn-lg btn-primary" id="gsl-save-create-btn">
                        <span>${getText('btnSave')}</span>
                    </button>
                </div>
            </div>
        `;

        // 显示表单容器
        container.style.display = 'block';

        // 绑定事件
        document.getElementById('gsl-cancel-create-btn')?.addEventListener('click', () => {
            this.hideCreateForm();
        });

        document.getElementById('gsl-load-groups-btn')?.addEventListener('click', () => {
            this.loadWhatsAppGroups();
        });

        document.getElementById('gsl-save-create-btn')?.addEventListener('click', async () => {
            await this.handleCreateLinkSubmit();
        });
    }

    /**
     * 隐藏创建表单，返回链接列表
     */
    hideCreateForm() {
        document.getElementById('gsl-create-form-container').style.display = 'none';
        this.loadLinks();
    }

    /**
     * 处理创建链接提交
     */
    async handleCreateLinkSubmit() {
        const getText = window.getGroupSingleLinkText;
        const saveBtn = document.getElementById('gsl-save-create-btn');
        
        try {
            // 禁用按钮，显示加载状态
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> 保存中...';

            const result = await this.validateAndCreateLink();
            
            if (result) {
                this.showSuccess(getText('msgCreateSuccess'));
                this.hideCreateForm();
            }
        } catch (error) {
            const errorMessage = error?.message || error?.toString() || '创建失败';
            this.showError(errorMessage);
        } finally {
            // 恢复按钮状态
            saveBtn.disabled = false;
            saveBtn.innerHTML = `<span>${getText('btnSave')}</span>`;
        }
    }

    /**
     * 加载WhatsApp群组
     */
    async loadWhatsAppGroups() {
        try {
            const container = document.getElementById('gsl-groups-container');
            container.innerHTML = '<div class="spinner-border"></div>';

            const groups = await this.core.getWhatsAppGroups();

            if (groups.length === 0) {
                container.innerHTML = `<p class="text-muted">${window.getGroupSingleLinkText('msgNoGroups')}</p>`;
                return;
            }

            container.innerHTML = this.renderGroupsSelection(groups);
            this.bindGroupSelectionEvents();
        } catch (error) {
            console.error('❌ Failed to load groups:', error);
            const errorMessage = error?.message || error?.toString() || '加载群组失败';
            this.showError(errorMessage);
        }
    }

    /**
     * 渲染群组选择列表
     */
    renderGroupsSelection(groups) {
        const getText = window.getGroupSingleLinkText;

        return `
            <div class="gsl-groups-list">
                ${groups.map((group, index) => `
                    <div class="gsl-group-item">
                        <div class="custom-control custom-checkbox">
                            <input type="checkbox" class="custom-control-input gsl-group-checkbox" 
                                   id="group-${index}" 
                                   data-group-id="${group.group_id}"
                                   data-group-name="${this.escapeHtml(group.group_name)}"
                                   data-invite-link="${group.invite_link || ''}"
                                   data-current-members="${group.current_members}"
                                   data-max-members="${group.max_members}">
                            <label class="custom-control-label" for="group-${index}">
                                <strong>${this.escapeHtml(group.group_name)}</strong>
                                <br>
                                <small class="text-muted">
                                    ${getText('labelCurrentMembers')}: ${group.current_members}/${group.max_members}
                                    ${group.invite_link ? '✓' : '(无邀请链接)'}
                                </small>
                            </label>
                        </div>
                        <input type="number" class="form-control form-control-sm gsl-group-priority" 
                               placeholder="${getText('labelPriority')}" 
                               value="${groups.length - index}"
                               min="0"
                               title="${getText('tipGroupPriority')}"
                               disabled>
                    </div>
                `).join('')}
            </div>
        `;
    }

    /**
     * 绑定群组选择事件
     */
    bindGroupSelectionEvents() {
        document.querySelectorAll('.gsl-group-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const priority = e.target.closest('.gsl-group-item').querySelector('.gsl-group-priority');
                priority.disabled = !e.target.checked;
            });
        });
    }

    /**
     * 验证并创建链接
     */
    async validateAndCreateLink() {
        const getText = window.getGroupSingleLinkText;

        const title = document.getElementById('gsl-title')?.value.trim();
        const description = document.getElementById('gsl-description')?.value.trim();
        const strategy = document.getElementById('gsl-strategy')?.value;
        const maxMembers = parseInt(document.getElementById('gsl-max-members')?.value) || 256;

        if (!title) {
            this.showError(getText('errorTitleRequired') || '请输入标题');
            document.getElementById('gsl-title')?.focus();
            return false;
        }

        // 收集选中的群组
        const selectedGroups = [];
        document.querySelectorAll('.gsl-group-checkbox:checked').forEach(checkbox => {
            const item = checkbox.closest('.gsl-group-item');
            const priority = parseInt(item.querySelector('.gsl-group-priority').value) || 0;

            selectedGroups.push({
                group_id: checkbox.dataset.groupId,
                group_name: checkbox.dataset.groupName,
                invite_link: checkbox.dataset.inviteLink,
                current_members: parseInt(checkbox.dataset.currentMembers) || 0,
                max_members: parseInt(checkbox.dataset.maxMembers) || maxMembers,
                priority
            });
        });

        if (selectedGroups.length === 0) {
            this.showError(getText('msgSelectGroups') || '请至少选择一个群组');
            return false;
        }

        // 创建链接
        const linkData = {
            title,
            description,
            distribution_strategy: strategy,
            max_members_per_group: maxMembers,
            groups: selectedGroups
        };

        await this.core.createLink(linkData);
        return true;
    }

    /**
     * 显示编辑对话框（显示编辑表单在主界面内）
     */
    async showEditDialog(linkDbId, linkId) {
        const getText = window.getGroupSingleLinkText;

        try {
            // 加载链接详情（使用link_id获取完整信息包括群组）
            const linkData = await this.core.getLinkDetails(linkId);
            
            if (!linkData) {
                this.showError('无法加载链接数据');
                return;
            }
            
            // 确保有数据库id
            if (!linkData.id) {
                linkData.id = linkDbId;
            }

            // 隐藏链接列表和空状态
            document.getElementById('gsl-links-list').style.display = 'none';
            document.getElementById('gsl-empty').style.display = 'none';
            document.getElementById('gsl-loading').style.display = 'none';

            // 渲染编辑表单（类似创建表单）
            const container = document.getElementById('gsl-create-form-container');
            container.innerHTML = `
                <div class="gsl-create-form">
                    <h4 style="margin-bottom: 15px;">编辑单链接: ${this.escapeHtml(linkData.title)}</h4>
                    
                    <div class="row" style="margin-bottom: 10px;">
                        <div class="col-md-6">
                            <div class="form-group row align-items-center" style="margin-bottom: 0;">
                                <label class="col-md-4 col-form-label">${getText('labelTitle')} *</label>
                                <div class="col-md-8">
                                    <input type="text" class="form-control" id="gsl-edit-title" required 
                                           value="${this.escapeHtml(linkData.title)}">
                                </div>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <div class="form-group row align-items-center" style="margin-bottom: 0;">
                                <label class="col-md-4 col-form-label">${getText('labelDescription')}</label>
                                <div class="col-md-8">
                                    <input type="text" class="form-control" id="gsl-edit-description" 
                                           value="${this.escapeHtml(linkData.description || '')}">
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="row" style="margin-bottom: 10px;">
                        <div class="col-md-6">
                            <div class="form-group row align-items-center" style="margin-bottom: 0;">
                                <label class="col-md-4 col-form-label">${getText('labelStrategy')}</label>
                                <div class="col-md-8">
                                    <select class="form-control" id="gsl-edit-strategy">
                                        <option value="least_members" ${linkData.distribution_strategy === 'least_members' ? 'selected' : ''}>${getText('strategyLeastMembers')}</option>
                                        <option value="round_robin" ${linkData.distribution_strategy === 'round_robin' ? 'selected' : ''}>${getText('strategyRoundRobin')}</option>
                                        <option value="random" ${linkData.distribution_strategy === 'random' ? 'selected' : ''}>${getText('strategyRandom')}</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <div class="form-group row align-items-center" style="margin-bottom: 0;">
                                <label class="col-md-4 col-form-label">${getText('labelMaxMembers')}</label>
                                <div class="col-md-8">
                                    <input type="number" class="form-control" id="gsl-edit-max-members" 
                                           value="${linkData.max_members_per_group || 256}" min="10" max="1024">
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="row" style="margin-bottom: 10px;">
                        <div class="col-md-6">
                            <div class="form-group row align-items-center" style="margin-bottom: 0;">
                                <label class="col-md-4 col-form-label">${getText('labelStatus')}</label>
                                <div class="col-md-8">
                                    <select class="form-control" id="gsl-edit-status">
                                        <option value="1" ${linkData.is_active ? 'selected' : ''}>${getText('statusActive')}</option>
                                        <option value="0" ${!linkData.is_active ? 'selected' : ''}>${getText('statusInactive')}</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="form-group">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <label class="mb-0">${getText('labelGroups')} *</label>
                            <button type="button" class="btn btn-primary" id="gsl-edit-load-groups-btn">
                                <span>${getText('btnRefresh')}</span>
                            </button>
                        </div>
                        <div class="alert alert-info" style="padding: 8px 12px; margin-bottom: 10px; font-size: 13px;">
                            💡 提示：取消勾选群组将从链接中移除该群组；勾选新群组可添加到链接中
                        </div>
                        <div id="gsl-edit-groups-container" class="gsl-groups-container">
                            <p class="text-muted text-center py-4 mb-0">正在加载关联的群组...</p>
                        </div>
                    </div>

                    <div class="gsl-create-form-actions">
                        <button type="button" class="btn btn-lg btn-secondary" id="gsl-cancel-edit-btn">
                            <span>${getText('btnCancel')}</span>
                        </button>
                        <button type="button" class="btn btn-lg btn-primary" id="gsl-save-edit-btn">
                            <span>${getText('btnSave')}</span>
                        </button>
                    </div>
                </div>
            `;

            // 显示表单容器
            container.style.display = 'block';

            // 加载当前关联的群组
            this.loadEditGroups(linkData);

            // 绑定事件
            document.getElementById('gsl-cancel-edit-btn')?.addEventListener('click', () => {
                this.hideEditForm();
            });

            document.getElementById('gsl-edit-load-groups-btn')?.addEventListener('click', () => {
                this.loadEditGroupsFromWhatsApp(linkData);
            });

            // 保存linkId和linkDbId供后续使用
            const linkDbId = linkData.id;
            const linkIdForDetails = linkData.link_id;
            
            document.getElementById('gsl-save-edit-btn')?.addEventListener('click', async () => {
                await this.handleEditLinkSubmit(linkDbId, linkIdForDetails);
            });
        } catch (error) {
            console.error('❌ Failed to show edit dialog:', error);
            this.showError(error.message);
        }
    }

    /**
     * 加载编辑时的群组列表（显示当前已关联的群组）
     */
    async loadEditGroups(linkData) {
        const container = document.getElementById('gsl-edit-groups-container');
        const getText = window.getGroupSingleLinkText;
        
        if (!linkData.groups || linkData.groups.length === 0) {
            container.innerHTML = `<p class="text-muted">${getText('msgNoGroups')}</p>`;
            return;
        }

        // 确保每个群组都有 isSelected 属性（编辑模式下，已关联的群组默认选中）
        const groupsWithSelection = linkData.groups.map(group => ({
            ...group,
            isSelected: true  // 已关联的群组默认选中
        }));

        container.innerHTML = this.renderGroupsSelectionForEdit(groupsWithSelection);
        this.bindGroupSelectionEvents();
    }

    /**
     * 从 WhatsApp 重新加载群组（用于编辑时添加新群组）
     */
    async loadEditGroupsFromWhatsApp(linkData) {
        try {
            const container = document.getElementById('gsl-edit-groups-container');
            container.innerHTML = '<div class="spinner-border"></div>';

            const groups = await this.core.getWhatsAppGroups();

            if (groups.length === 0) {
                container.innerHTML = `<p class="text-muted">${window.getGroupSingleLinkText('msgNoGroups')}</p>`;
                return;
            }

            // 合并现有群组和所有可用群组
            const existingGroupIds = new Set(linkData.groups.map(g => g.group_id));
            const allGroups = groups.map(g => {
                const existing = linkData.groups.find(eg => eg.group_id === g.group_id);
                return {
                    ...g,
                    isSelected: !!existing,
                    priority: existing?.priority || 0
                };
            });

            container.innerHTML = this.renderGroupsSelectionForEdit(allGroups);
            this.bindGroupSelectionEvents();
        } catch (error) {
            console.error('❌ Failed to load groups:', error);
            const errorMessage = error?.message || error?.toString() || '加载群组失败';
            this.showError(errorMessage);
        }
    }

    /**
     * 渲染编辑时的群组选择列表
     */
    renderGroupsSelectionForEdit(groups) {
        const getText = window.getGroupSingleLinkText;

        return `
            <div class="gsl-groups-list">
                ${groups.map((group, index) => `
                    <div class="gsl-group-item">
                        <div class="custom-control custom-checkbox">
                            <input type="checkbox" class="custom-control-input gsl-group-checkbox" 
                                   id="edit-group-${index}" 
                                   data-group-id="${group.group_id}"
                                   data-group-name="${this.escapeHtml(group.group_name)}"
                                   data-invite-link="${group.invite_link || ''}"
                                   data-current-members="${group.current_members || 0}"
                                   data-max-members="${group.max_members || 256}"
                                   ${group.isSelected ? 'checked' : ''}>
                            <label class="custom-control-label" for="edit-group-${index}">
                                <strong>${this.escapeHtml(group.group_name)}</strong>
                                <br>
                                <small class="text-muted">
                                    ${getText('labelCurrentMembers')}: ${group.current_members || 0}/${group.max_members || 256}
                                    ${group.invite_link ? '✓' : '(无邀请链接)'}
                                </small>
                            </label>
                        </div>
                        <input type="number" class="form-control form-control-sm gsl-group-priority" 
                               placeholder="${getText('labelPriority')}" 
                               value="${group.priority || index}"
                               min="0"
                               title="${getText('tipGroupPriority')}"
                               ${!group.isSelected ? 'disabled' : ''}>
                    </div>
                `).join('')}
            </div>
        `;
    }

    /**
     * 隐藏编辑表单
     */
    hideEditForm() {
        document.getElementById('gsl-create-form-container').style.display = 'none';
        this.loadLinks();
    }

    /**
     * 处理编辑提交
     * @param {number} linkDbId - 数据库id
     * @param {string} linkIdForDetails - link_id用于获取详情
     */
    async handleEditLinkSubmit(linkDbId, linkIdForDetails) {
        const getText = window.getGroupSingleLinkText;
        const saveBtn = document.getElementById('gsl-save-edit-btn');
        
        try {
            // 禁用按钮，显示加载状态
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> 保存中...';

            const title = document.getElementById('gsl-edit-title')?.value.trim();
            const description = document.getElementById('gsl-edit-description')?.value.trim();
            const strategy = document.getElementById('gsl-edit-strategy')?.value;
            const maxMembers = parseInt(document.getElementById('gsl-edit-max-members')?.value) || 256;
            const is_active = document.getElementById('gsl-edit-status')?.value === '1';

            if (!title) {
                this.showError(getText('errorTitleRequired') || '请输入标题');
                document.getElementById('gsl-edit-title')?.focus();
                return;
            }

            // 收集选中的群组
            const selectedGroups = [];
            document.querySelectorAll('.gsl-group-checkbox:checked').forEach(checkbox => {
                const item = checkbox.closest('.gsl-group-item');
                const priority = parseInt(item.querySelector('.gsl-group-priority').value) || 0;

                selectedGroups.push({
                    group_id: checkbox.dataset.groupId,
                    group_name: checkbox.dataset.groupName,
                    invite_link: checkbox.dataset.inviteLink,
                    current_members: parseInt(checkbox.dataset.currentMembers) || 0,
                    max_members: parseInt(checkbox.dataset.maxMembers) || maxMembers,
                    priority
                });
            });

            if (selectedGroups.length === 0) {
                this.showError(getText('msgSelectGroups') || '请至少选择一个群组');
                return;
            }

            // 更新链接（使用数据库id）
            const updateData = {
                title,
                description,
                distribution_strategy: strategy,
                max_members_per_group: maxMembers,
                is_active,
                groups: selectedGroups
            };

            await this.core.updateLink(linkDbId, updateData);
            this.showSuccess(getText('msgUpdateSuccess') || '更新成功');
            this.hideEditForm();
        } catch (error) {
            const errorMessage = error?.message || error?.toString() || '更新失败';
            this.showError(errorMessage);
        } finally {
            // 恢复按钮状态
            saveBtn.disabled = false;
            saveBtn.innerHTML = `<span>${getText('btnSave')}</span>`;
        }
    }

    /**
     * 显示统计信息
     */
    async showStatistics(linkId) {
        try {
            const stats = await this.core.getStatistics(linkId);

            // 构建统计信息文本
            const message = `
📊 链接统计信息
━━━━━━━━━━━━━━━━━━━━

📈 总体数据
  • 总点击次数: ${stats.link.total_clicks}
  • 总加入人数: ${stats.link.total_joins}
  • 总群组数: ${stats.groups.total_groups}

👥 群组状态
  • 活跃群组: ${stats.groups.active_groups}
  • 已满群组: ${stats.groups.full_groups}
  • 总成员数: ${stats.groups.total_members}
            `.trim();

            alert(message);
        } catch (error) {
            console.error('❌ Failed to load statistics:', error);
            this.showError(error.message);
        }
    }

    /**
     * 删除链接
     */
    async deleteLink(linkId) {
        // 使用原生确认对话框
        if (confirm('确定要删除这个单链接吗？\n\n此操作无法撤销！')) {
            try {
                await this.core.deleteLink(linkId);
                this.showSuccess('删除成功');
                await this.loadLinks();
            } catch (error) {
                this.showError(error.message);
            }
        }
    }

    /**
     * 复制链接
     */
    async copyLink(url) {
        const getText = window.getGroupSingleLinkText;

        try {
            const success = await this.core.copyLinkToClipboard(url);
            if (success) {
                this.showSuccess(getText('msgCopySuccess'));
            } else {
                this.showError(getText('msgCopyFailed'));
            }
        } catch (error) {
            this.showError(error.message);
        }
    }

    // ========== 原生弹窗方法 ==========

    /**
     * 显示原生模态框
     */
    showNativeModal(html) {
        // 移除已存在的弹窗
        this.closeNativeModal();
        
        // 创建遮罩层
        const overlay = document.createElement('div');
        overlay.id = 'gsl-native-modal-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.6);
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            backdrop-filter: blur(4px);
            animation: gslFadeIn 0.3s ease;
        `;
        
        // 创建弹窗容器
        const modal = document.createElement('div');
        modal.id = 'gsl-native-modal';
        modal.style.cssText = `
            background: white;
            border-radius: 16px;
            width: 90%;
            max-width: 1200px;
            max-height: 90vh;
            overflow: hidden;
            box-shadow: 0 25px 80px rgba(0, 0, 0, 0.3);
            position: relative;
            animation: gslSlideIn 0.3s ease;
            display: flex;
            flex-direction: column;
        `;
        
        // 创建关闭按钮
        const closeBtn = document.createElement('button');
        closeBtn.id = 'gsl-modal-close-btn';
        closeBtn.innerHTML = '×';
        closeBtn.style.cssText = `
            position: absolute;
            top: 15px;
            right: 15px;
            width: 42px;
            height: 42px;
            border: 2px solid rgba(255, 255, 255, 0.3);
            background: rgba(255, 255, 255, 0.15);
            border-radius: 50%;
            font-size: 26px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            z-index: 10;
            transition: all 0.3s ease;
            line-height: 1;
        `;
        closeBtn.onmouseover = () => {
            closeBtn.style.background = 'rgba(255, 255, 255, 0.35)';
            closeBtn.style.transform = 'rotate(90deg) scale(1.1)';
            closeBtn.style.borderColor = 'rgba(255, 255, 255, 0.5)';
        };
        closeBtn.onmouseout = () => {
            closeBtn.style.background = 'rgba(255, 255, 255, 0.15)';
            closeBtn.style.transform = 'none';
            closeBtn.style.borderColor = 'rgba(255, 255, 255, 0.3)';
        };
        closeBtn.onclick = () => this.closeNativeModal();
        
        // 创建内容容器（可滚动）
        const contentWrapper = document.createElement('div');
        contentWrapper.style.cssText = `
            overflow-y: auto;
            flex: 1;
        `;
        contentWrapper.innerHTML = html;
        
        modal.appendChild(closeBtn);
        modal.appendChild(contentWrapper);
        overlay.appendChild(modal);
        
        // 添加动画样式
        const style = document.createElement('style');
        style.id = 'gsl-modal-animations';
        style.textContent = `
            @keyframes gslFadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            @keyframes gslSlideIn {
                from { 
                    opacity: 0; 
                    transform: translateY(-30px) scale(0.95); 
                }
                to { 
                    opacity: 1; 
                    transform: translateY(0) scale(1); 
                }
            }
            @keyframes gslFadeOut {
                from { opacity: 1; }
                to { opacity: 0; }
            }
            @keyframes gslSlideOut {
                from { 
                    opacity: 1; 
                    transform: translateY(0) scale(1); 
                }
                to { 
                    opacity: 0; 
                    transform: translateY(-30px) scale(0.95); 
                }
            }
        `;
        document.head.appendChild(style);
        document.body.appendChild(overlay);
        
        // ESC 键关闭
        this._escKeyHandler = (e) => {
            if (e.key === 'Escape') {
                this.closeNativeModal();
            }
        };
        document.addEventListener('keydown', this._escKeyHandler);
        
        // 初始化事件和加载数据
        setTimeout(() => {
            this.bindMainEvents();
            this.loadLinks();
        }, 50);
    }

    /**
     * 关闭原生模态框
     */
    closeNativeModal() {
        const overlay = document.getElementById('gsl-native-modal-overlay');
        const modal = document.getElementById('gsl-native-modal');
        const style = document.getElementById('gsl-modal-animations');
        
        if (overlay && modal) {
            // 添加关闭动画
            overlay.style.animation = 'gslFadeOut 0.2s ease forwards';
            modal.style.animation = 'gslSlideOut 0.2s ease forwards';
            
            setTimeout(() => {
                overlay.remove();
                if (style) style.remove();
            }, 200);
        }
        
        // 移除 ESC 键监听
        if (this._escKeyHandler) {
            document.removeEventListener('keydown', this._escKeyHandler);
            this._escKeyHandler = null;
        }
    }

    // ========== 工具方法 ==========

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showSuccess(message) {
        if (typeof toastr !== 'undefined') {
            toastr.success(message);
        } else {
            console.log('✅ Success:', message);
        }
    }

    showError(message) {
        // 确保消息是字符串
        const errorMsg = typeof message === 'string' ? message : (message?.toString() || '发生错误');
        
        if (typeof toastr !== 'undefined') {
            toastr.error(errorMsg);
        } else {
            console.error('❌ Error:', errorMsg);
            alert(errorMsg);
        }
    }

    showInfo(message) {
        if (typeof toastr !== 'undefined') {
            toastr.info(message);
        } else {
            console.log('ℹ️ Info:', message);
        }
    }
}

// 暴露到全局
window.GroupSingleLinkUI = GroupSingleLinkUI;

