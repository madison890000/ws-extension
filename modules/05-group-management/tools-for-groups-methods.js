/**
 * WhatsUp+ Tools for Groups Module - Methods Extension
 * 群组工具模块方法扩展
 */

// 扩展 ToolsForGroups 类的方法
if (typeof ToolsForGroups !== 'undefined') {
    
    /**
     * 初始化模态框
     */
    ToolsForGroups.prototype.initializeModal = function() {
        try {
            console.log('🔧 Initializing modal interface...');
            
            // 注意：自定义模态框不需要调用 resizeTo，大小由 CSS 控制
            // 如果是 Alertify 对话框，才调用 resizeTo
            if (this.currentModal && typeof this.currentModal.resizeTo === 'function') {
                this.currentModal.resizeTo(564, 431);
            }
            
            // 加载保存的设置
            this.loadSavedSettings();
            
            // 初始化标签页事件
            this.initializeTabEvents();
            
            // 初始化滑块控件
            this.initializeSliders();
            
            // 初始化信息按钮事件
            this.initializeInfoButtons();
            
            // 初始化群组选择器
            this.initializeGroupSelectors();
            
            console.log('✅ Modal interface initialized');
            
        } catch (error) {
            console.error('❌ Failed to initialize modal:', error);
        }
    };

    /**
     * 加载保存的设置
     */
    ToolsForGroups.prototype.loadSavedSettings = function() {
        // 辅助函数：安全设置 checkbox
        const setCheckbox = (id, storageKey) => {
            const el = document.getElementById(id);
            if (el) {
                el.checked = localStorage.getItem(storageKey) === 'true';
            }
        };
        
        // 辅助函数：安全设置 input value
        const setInputValue = (id, storageKey, defaultValue) => {
            const el = document.getElementById(id);
            if (el) {
                el.value = localStorage.getItem(storageKey) || defaultValue;
            }
        };
        
        // 群组选项设置
        setCheckbox('settings-check291', 'apagaexcluido');
        setCheckbox('settings-check292', 'apagaeusai');
        setCheckbox('settings-check293', 'entralinksgrupos');
        
        // 群组命令设置
        setCheckbox('settings-check1', 'permitiradmins');
        setCheckbox('settings-check2', 'apagarcomando');
        
        // 命令文本
        setInputValue('comandoban', 'comandoban', 'ban');
        setInputValue('comandoadm', 'comandoadm', 'adm');
        setInputValue('comandodeadm', 'comandodeadm', 'deadm');
        setInputValue('comandoinfo', 'comandoinfo', 'infog');
        setInputValue('comandotagall', 'comandotagall', 'tagall');
    };

    /**
     * 初始化标签页事件
     */
    ToolsForGroups.prototype.initializeTabEvents = function() {
        const self = this;
        
        // 辅助函数：安全添加事件监听器
        const addTabClickListener = (id, callback) => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('click', callback);
            } else {
                console.warn(`[ToolsForGroups] ⚠️ Tab 元素未找到: ${id}`);
            }
        };
        
        // 辅助函数：安全调用 resizeTo（仅 Alertify 对话框支持）
        const safeResizeTo = (width, height) => {
            if (self.currentModal && typeof self.currentModal.resizeTo === 'function') {
                self.currentModal.resizeTo(width, height);
            }
        };
        
        // 辅助函数：安全设置标签
        const safeSetLabels = (labels) => {
            if (self.currentModal && typeof self.currentModal.set === 'function') {
                self.currentModal.set({labels: labels});
            }
        };
        
        // 群组选项标签页
        addTabClickListener('opcoesdegrupotab', () => {
            safeResizeTo(564, 431);
            safeSetLabels({ok: '保存', cancel: '关闭'});
        });
        
        // 群组命令标签页
        addTabClickListener('comandosgrupostab', () => {
            safeResizeTo(564, 669);
            safeSetLabels({ok: '保存', cancel: '关闭'});
        });
        
        // 自动加入标签页
        addTabClickListener('entralinkstab', () => {
            safeResizeTo(564, 571);
            safeSetLabels({ok: '加入', cancel: '关闭'});
        });
        
        // 克隆群组标签页
        addTabClickListener('clonargrupotab', () => {
            safeResizeTo(564, 642);
            safeSetLabels({ok: '克隆', cancel: '关闭'});
        });
        
        // 编辑群组标签页
        addTabClickListener('editargrupotab', () => {
            safeResizeTo(564, 685);
            safeSetLabels({ok: '编辑', cancel: '关闭'});
            self.initializeEditGroupTab();
        });
        
        // 销毁群组标签页
        addTabClickListener('destruirgrupotab', () => {
            safeResizeTo(573, 500);
            safeSetLabels({ok: '销毁', cancel: '关闭'});
            self.initializeDestroyGroupTab();
        });
    };

    /**
     * 初始化滑块控件
     */
    ToolsForGroups.prototype.initializeSliders = function() {
        // 检查是否有 ionRangeSlider 库
        if (typeof $ !== 'undefined' && $.fn.ionRangeSlider) {
            // 自动加入时间间隔滑块
            $("#range_05").ionRangeSlider({
                skin: "round",
                type: "double",
                grid: true,
                min: 1,
                max: 240,
                from: 25,
                to: 120,
                hide_min_max: true,
                postfix: " 秒"
            });
            
            // 克隆数量滑块
            $("#range_clone").ionRangeSlider({
                skin: "round",
                grid: true,
                min: 1,
                max: 100,
                from: 1,
                postfix: " 个克隆"
            });
            
            // 克隆时间间隔滑块
            $("#range_clona_tempo").ionRangeSlider({
                skin: "round",
                type: "double",
                grid: true,
                min: 1,
                max: 240,
                from: 25,
                to: 120,
                hide_min_max: true,
                postfix: " 秒"
            });
            
            // 编辑时间间隔滑块
            $("#range_edita_tempo").ionRangeSlider({
                skin: "round",
                type: "double",
                grid: true,
                min: 1,
                max: 240,
                from: 25,
                to: 120,
                hide_min_max: true,
                postfix: " 秒"
            });
        }
    };

    /**
     * 初始化信息按钮事件
     */
    ToolsForGroups.prototype.initializeInfoButtons = function() {
        const self = this;
        
        // 命令信息按钮
        document.getElementById('infoban').addEventListener('click', () => self.showCommandInfo('ban'));
        document.getElementById('infoadm').addEventListener('click', () => self.showCommandInfo('adm'));
        document.getElementById('infodeadm').addEventListener('click', () => self.showCommandInfo('deadm'));
        document.getElementById('infog').addEventListener('click', () => self.showCommandInfo('infog'));
        document.getElementById('infotagall').addEventListener('click', () => self.showCommandInfo('tagall'));
        
        // 其他信息按钮
        document.getElementById('infoclonargrupo').addEventListener('click', () => self.showCloneInfo());
        document.getElementById('infoeditagrupo').addEventListener('click', () => self.showEditInfo());
        document.getElementById('infodestroigrupo').addEventListener('click', () => self.showDestroyInfo());
    };

    /**
     * 显示命令使用信息
     */
    ToolsForGroups.prototype.showCommandInfo = function(command) {
        const commandImages = {
            'ban': ['ban1.png', 'ban2.png'],
            'adm': ['adm1.png', 'adm2.png'],
            'deadm': ['deadm1.png', 'deadm2.png'],
            'infog': ['infog1.png', 'infog2.png'],
            'tagall': ['tagall1.png', 'tagall2.png']
        };
        
        const images = commandImages[command];
        if (!images) return;
        
        const imageHtml = images.map(img => 
            `<img class="card-img-top img-fluid" src="chrome-extension://${chrome.runtime.id}/img/${img}" alt="Command usage">`
        ).join('<br>');
        
        Swal.fire({
            title: '命令使用方法',
            html: imageHtml,
            icon: 'info',
            confirmButtonColor: '#3051d3'
        });
    };

    /**
     * 显示克隆信息
     */
    ToolsForGroups.prototype.showCloneInfo = function() {
        Swal.fire({
            title: '群组克隆信息',
            text: '将创建与原群组相同标题、描述和图片的新群组',
            icon: 'info',
            confirmButtonColor: '#3051d3'
        });
    };

    /**
     * 显示编辑信息
     */
    ToolsForGroups.prototype.showEditInfo = function() {
        Swal.fire({
            title: '群组编辑信息',
            text: '可以批量编辑多个群组的标题、描述、图片和权限设置',
            icon: 'info',
            confirmButtonColor: '#3051d3'
        });
    };

    /**
     * 显示销毁信息
     */
    ToolsForGroups.prototype.showDestroyInfo = function() {
        Swal.fire({
            title: '群组销毁信息',
            text: '将踢出所有成员并删除群组。建议每天最多销毁3个群组。',
            icon: 'warning',
            confirmButtonColor: '#3051d3'
        });
    };

    /**
     * 初始化群组选择器
     */
    ToolsForGroups.prototype.initializeGroupSelectors = function() {
        // 这里将在用户点击相应标签页时动态初始化
        console.log('📝 Group selectors will be initialized on tab activation');
    };

    /**
     * 初始化编辑群组标签页
     */
    ToolsForGroups.prototype.initializeEditGroupTab = function() {
        try {
            console.log('🔧 Initializing edit group tab...');
            
            // 清理现有选择器
            if (this.selectizers.editGroups) {
                this.selectizers.editGroups.destroy();
                this.selectizers.editGroups = null;
            }
            
            if (this.selectizers.adminContacts) {
                this.selectizers.adminContacts.destroy();
                this.selectizers.adminContacts = null;
            }
            
            // 清空选择器（使用正确的ID）
            const editGroupEl = document.getElementById('selectizeeditagrupos');
            const adminEl = document.getElementById('selectadmin');
            if (editGroupEl) editGroupEl.innerHTML = `<option value="">${this.locales.get('selectGroupToEdit')}...</option>`;
            if (adminEl) adminEl.innerHTML = `<option value="">${this.locales.get('selectContacts')}</option>`;
            
            // 隐藏编辑选项
            if (typeof this.hideEditOptions === 'function') {
                this.hideEditOptions();
            }
            
            // 重新初始化选择器（使用异步方法）
            this.initializeSelectizeAsync();
            
            // 设置编辑选项事件
            if (typeof this.setupEditOptionEvents === 'function') {
                this.setupEditOptionEvents();
            }
            
        } catch (error) {
            console.error('❌ Failed to initialize edit group tab:', error);
        }
    };

    /**
     * 初始化销毁群组标签页
     */
    ToolsForGroups.prototype.initializeDestroyGroupTab = function() {
        try {
            console.log('🔧 Initializing destroy group tab...');
            
            // 清理现有选择器
            if (this.selectizers.destroyGroups) {
                this.selectizers.destroyGroups.destroy();
                this.selectizers.destroyGroups = null;
            }
            
            // 清空选择器（添加空检查）
            const destroyEl = document.getElementById('selectGC');
            if (destroyEl) destroyEl.innerHTML = `<option value="">${this.locales.get('selectGroupToDestroy')}...</option>`;
            
            // 隐藏内容区域（检查元素是否存在）
            const corpoEl = document.getElementById('corpoautoexclui');
            if (corpoEl) corpoEl.style.display = 'none';
            
            // 重新初始化选择器（使用异步方法）
            this.initializeSelectizeAsync();
            
        } catch (error) {
            console.error('❌ Failed to initialize destroy group tab:', error);
        }
    };

    /**
     * 加载用户管理的群组
     */
    ToolsForGroups.prototype.loadUserAdminGroups = function(type) {
        if (typeof WUPE === 'undefined' || !WUPE.wa) {
            console.error('❌ WUPE API not available');
            return;
        }
        
        try {
            const groups = [];
            const allGroups = WUPE.wa.allGroups();
            const currentUser = WUPE.wa.getMaybeMeUser();
            
            if (!currentUser) {
                console.error('❌ Current user not available');
                return;
            }
            
            // 筛选用户管理的群组
            allGroups.forEach(group => {
                if (group.participants) {
                    group.participants.forEach(participant => {
                        if (participant.id._serialized === currentUser._serialized && participant.isAdmin) {
                            groups.push({
                                id: group.id._serialized,
                                name: group.subject || '未命名群组'
                            });
                        }
                    });
                }
            });
            
            // 更新选择器
            if (type === 'edit') {
                this.populateEditGroupSelector(groups);
            } else if (type === 'destroy') {
                this.populateDestroyGroupSelector(groups);
            }
            
        } catch (error) {
            console.error('❌ Failed to load admin groups:', error);
        }
    };

    /**
     * 填充编辑群组选择器
     */
    ToolsForGroups.prototype.populateEditGroupSelector = function(groups) {
        const select = document.getElementById('selecteditagrupos');
        
        // 添加群组选项
        groups.forEach(group => {
            const option = document.createElement('option');
            option.value = group.id;
            option.textContent = group.name;
            select.appendChild(option);
        });
        
        // 初始化 Selectize
        if (typeof $ !== 'undefined' && $.fn.selectize && groups.length > 0) {
            setTimeout(() => {
                this.selectizers.editGroups = $('#selecteditagrupos').selectize({
                    onChange: (values) => {
                        if (values && values.length > 0) {
                            document.getElementById('contatosselect').style.display = 'block';
                        } else {
                            document.getElementById('contatosselect').style.display = 'none';
                        }
                    },
                    plugins: ['remove_button', 'restore_on_backspace']
                })[0].selectize;
                
                // 加载联系人
                this.loadContacts();
            }, 500);
        }
    };

    /**
     * 填充销毁群组选择器
     */
    ToolsForGroups.prototype.populateDestroyGroupSelector = function(groups) {
        const select = document.getElementById('selectGC');
        
        // 添加群组选项
        groups.forEach(group => {
            const option = document.createElement('option');
            option.value = group.id;
            option.textContent = group.name;
            select.appendChild(option);
        });
        
        // 初始化 Selectize
        if (typeof $ !== 'undefined' && $.fn.selectize && groups.length > 0) {
            setTimeout(() => {
                document.getElementById('corpoautoexclui').style.display = 'block';
                
                this.selectizers.destroyGroups = $('#selectGC').selectize({
                    plugins: ['remove_button', 'restore_on_backspace']
                })[0].selectize;
            }, 500);
        }
    };

    /**
     * 加载联系人
     */
    ToolsForGroups.prototype.loadContacts = function() {
        if (typeof WUPE === 'undefined' || !WUPE.wa) return;
        
        try {
            const contacts = WUPE.wa.allContacts();
            const select = document.getElementById('selectadmin');
            
            // 清空现有选项
            select.innerHTML = `<option value="">${this.locales.get('selectContacts')}</option>`;
            
            // 添加联系人选项
            contacts.forEach(contact => {
                if (contact.isMyContact) {
                    const option = document.createElement('option');
                    option.value = contact.id._serialized;
                    option.textContent = contact.name || contact.pushname || contact.id.user;
                    select.appendChild(option);
                }
            });
            
            // 初始化 Selectize
            if (typeof $ !== 'undefined' && $.fn.selectize) {
                setTimeout(() => {
                    this.selectizers.adminContacts = $('#selectadmin').selectize({
                        plugins: ['remove_button', 'restore_on_backspace'],
                        delimiter: ',',
                        create: function(input) {
                            return {
                                value: input,
                                text: input
                            };
                        }
                    })[0].selectize;
                }, 500);
            }
            
        } catch (error) {
            console.error('❌ Failed to load contacts:', error);
        }
    };

    /**
     * 隐藏编辑选项
     */
    ToolsForGroups.prototype.hideEditOptions = function() {
        // 隐藏所有编辑相关的输入框（使用.edit-option-content类）
        const editOptionContents = document.querySelectorAll('.edit-option-content');
        editOptionContents.forEach(el => {
            if (el) el.style.display = 'none';
        });
        
        // 取消所有复选框（安全检查）
        const checkboxIds = [
            'settings-titulo', 'settings-descricao', 'settings-imagem', 'settings-admin',
            'settings-somentaadmedita', 'settings-somentaadmfala', 'settings-todosfala'
        ];
        checkboxIds.forEach(id => {
            const checkbox = document.getElementById(id);
            if (checkbox) checkbox.checked = false;
        });
    };

    /**
     * 设置编辑选项事件
     */
    ToolsForGroups.prototype.setupEditOptionEvents = function() {
        // 辅助函数：安全获取开关的内容区域
        const getContentDiv = (switchId) => {
            const switchEl = document.getElementById(switchId);
            if (!switchEl) return null;
            // 查找父级.edit-option-switch中的.edit-option-content
            const switchContainer = switchEl.closest('.edit-option-switch');
            if (switchContainer) {
                return switchContainer.querySelector('.edit-option-content');
            }
            return null;
        };
        
        // 标题编辑
        const tituloSwitch = document.getElementById('settings-titulo');
        if (tituloSwitch) {
            tituloSwitch.addEventListener('change', (e) => {
                const content = getContentDiv('settings-titulo');
                if (content) content.style.display = e.target.checked ? 'block' : 'none';
            });
        }
        
        // 描述编辑
        const descricaoSwitch = document.getElementById('settings-descricao');
        if (descricaoSwitch) {
            descricaoSwitch.addEventListener('change', (e) => {
                const content = getContentDiv('settings-descricao');
                if (content) content.style.display = e.target.checked ? 'block' : 'none';
            });
        }
        
        // 图片编辑
        const imagemSwitch = document.getElementById('settings-imagem');
        if (imagemSwitch) {
            imagemSwitch.addEventListener('change', (e) => {
                const content = getContentDiv('settings-imagem');
                if (content) content.style.display = e.target.checked ? 'block' : 'none';
            });
        }
        
        // 添加联系人
        const adminSwitch = document.getElementById('settings-admin');
        if (adminSwitch) {
            adminSwitch.addEventListener('change', (e) => {
                const content = getContentDiv('settings-admin');
                if (content) content.style.display = e.target.checked ? 'block' : 'none';
            });
        }
        
        // 权限设置互斥
        const somentaadmfalaSwitch = document.getElementById('settings-somentaadmfala');
        const todosfalaSwitch = document.getElementById('settings-todosfala');
        
        if (somentaadmfalaSwitch) {
            somentaadmfalaSwitch.addEventListener('change', (e) => {
                if (e.target.checked && todosfalaSwitch) {
                    todosfalaSwitch.checked = false;
                }
            });
        }
        
        if (todosfalaSwitch) {
            todosfalaSwitch.addEventListener('change', (e) => {
                if (e.target.checked && somentaadmfalaSwitch) {
                    somentaadmfalaSwitch.checked = false;
                }
            });
        }
    };

    /**
     * 处理模态框确认
     */
    ToolsForGroups.prototype.handleModalConfirm = function() {
        const activeTab = document.querySelector('.nav-pills .active');
        if (!activeTab) return;
        
        const activeTabId = activeTab.id;
        
        switch (activeTabId) {
            case 'opcoesdegrupotab':
                // 只在群组选项标签页时才调用保存，并检查是否正在保存
                if (!this.isSaving) {
                    this.saveGroupOptions();
                }
                break;
            case 'comandosgrupostab':
                this.saveGroupCommands();
                break;
            case 'entralinkstab':
                this.startJoiningGroups();
                break;
            case 'clonargrupotab':
                this.startCloningGroups();
                break;
            case 'editargrupotab':
                this.startEditingGroups();
                break;
            case 'destruirgrupotab':
                this.startDestroyingGroups();
                break;
        }
    };

    /**
     * 处理模态框取消
     */
    ToolsForGroups.prototype.handleModalCancel = function() {
        console.log('🔄 Cleaning up Tools for Groups modal...');
        
        // 停止所有进行中的操作
        this.stopAllOperations();
        
        // 清理选择器
        this.cleanupSelectizers();
        
        // 重置状态
        this.resetOperationStates();
        
        console.log('✅ Tools for Groups modal cleaned up');
    };

    // 继续在下一个文件中实现剩余的方法...
}
