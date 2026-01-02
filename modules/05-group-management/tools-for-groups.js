/**
 * WhatsUp+ Tools for Groups Module
 * 群组工具模块 - 一比一复刻原版功能
 * 
 * 功能包括：
 * 1. 群组选项配置
 * 2. 群组命令系统 (ban, adm, deadm, info, tagall)
 * 3. 自动加入群组链接
 * 4. 群组克隆
 * 5. 批量编辑群组
 * 6. 群组销毁
 */

class ToolsForGroups {
    constructor() {
        this.isInitialized = false;
        this.currentModal = null;
        this.isProcessing = false;
        this.progressTimer = null;
        
        // 初始化本地化
        this.locales = new GroupLinkLocales();
        console.log('[ToolsForGroups] 当前语言:', this.locales.getCurrentLanguage());
        
        // 存储各种选择器实例
        this.selectizers = {
            editGroups: null,
            adminContacts: null,
            destroyGroups: null
        };
        
        // 操作状态
        this.operations = {
            joiningGroups: false,
            cloningGroups: false,
            editingGroups: false
        };
        
        // 群组选项的原始设置（用于重置）
        this.originalGroupOptions = {
            apagaexcluido: false,
            apagaeusai: false,
            entralinksgrupos: false
        };
        
        // 设置是否有未保存的更改
        this.hasUnsavedChanges = false;
        
        // 防止重复保存的标志
        this.isSaving = false;
        
        // 群组数据缓存
        this.groupsCache = null;
    }

    /**
     * 安全获取属性值，避免触发getter递归
     * @param {Object} obj - 目标对象
     * @param {string} prop - 属性名
     * @param {*} defaultValue - 默认值
     * @returns {*} 属性值或默认值
     */
    safeGetProperty(obj, prop, defaultValue = '') {
        try {
            if (!obj || typeof obj !== 'object') return defaultValue;
            
            if (prop in obj) {
                try {
                    const value = obj[prop];
                    return (value !== undefined && value !== null && value !== '') ? value : defaultValue;
                } catch (getterError) {
                    if (obj.hasOwnProperty(prop)) {
                        try {
                            const value = obj[prop];
                            return (value !== undefined && value !== null && value !== '') ? value : defaultValue;
                        } catch (e) {
                            return defaultValue;
                        }
                    }
                    return defaultValue;
                }
            }
            
            return defaultValue;
        } catch (e) {
            console.warn('[ToolsForGroups] safeGetProperty error:', e.message);
            return defaultValue;
        }
    }

    /**
     * 初始化模块
     */
    async init() {
        try {
            console.log('🔧 Initializing Tools for Groups module...');
            
            // 检查依赖
            if (!this.checkDependencies()) {
                throw new Error('Required dependencies not available');
            }
            
            // 初始化存储设置
            await this.initializeStorage();
            
            // 绑定事件监听器
            this.bindEventListeners();
            
            this.isInitialized = true;
            console.log('✅ Tools for Groups module initialized successfully');
            
        } catch (error) {
            console.error('❌ Failed to initialize Tools for Groups module:', error);
            throw error;
        }
    }

    /**
     * 检查必要的依赖
     */
    checkDependencies() {
        const dependencies = [
            { name: 'alertify', obj: window.alertify },
            { name: 'Swal', obj: window.Swal },
            { name: 'toastr', obj: window.toastr },
            { name: 'WUPE', obj: window.WUPE }
        ];

        for (const dep of dependencies) {
            if (typeof dep.obj === 'undefined') {
                console.error(`❌ Dependency missing: ${dep.name}`);
                return false;
            }
        }
        
        return true;
    }

    /**
     * 初始化存储设置
     */
    async initializeStorage() {
        const defaultSettings = {
            // 群组命令设置
            'permitiradmins': false,
            'apagarcomando': false,
            'comandoban': 'ban',
            'comandoadm': 'adm', 
            'comandodeadm': 'deadm',
            'comandoinfo': 'infog',
            'comandotagall': 'tagall',
            
            // 群组选项设置
            'apagaexcluido': false,
            'apagaeusai': false,
            'entralinksgrupos': false
        };

        for (const [key, defaultValue] of Object.entries(defaultSettings)) {
            if (!localStorage.getItem(key)) {
                localStorage.setItem(key, defaultValue);
            }
        }
    }

    /**
     * 绑定事件监听器
     */
    bindEventListeners() {
        // 停止操作的事件监听器
        document.addEventListener('click', (e) => {
            if (e.target.id === 'parar-entrada') {
                this.stopJoiningGroups();
            } else if (e.target.id === 'parar-clonagem') {
                this.stopCloningGroups();
            } else if (e.target.id === 'parar-edicao') {
                this.stopEditingGroups();
            }
        });
    }

    /**
     * 显示群组工具主界面
     */
    show() {
        if (!this.isInitialized) {
            console.error('❌ Tools for Groups module not initialized');
            return;
        }

        // 检查许可证
        if (!this.checkLicense()) {
            this.showLicenseError();
            return;
        }

        this.showMainModal();
    }

    /**
     * 检查许可证权限
     */
    checkLicense() {
        // 检查许可证变量
        if (typeof window.Z === 'undefined' || window.Z.length !== 24) {
            return false;
        }
        if (typeof window.ia === 'undefined' || (window.ia !== 7 && window.ia !== 8)) {
            return false;
        }
        return true;
    }

    /**
     * 显示许可证错误
     */
    showLicenseError() {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: '需要专业版许可证',
                text: 'Tools for Groups 功能需要专业版许可证才能使用',
                icon: 'warning',
                confirmButtonText: '了解更多',
                confirmButtonColor: '#3051d3'
            });
        } else {
            alert('Tools for Groups 功能需要专业版许可证才能使用');
        }
    }

    /**
     * 显示主模态框 - 使用自定义模态框样式（参考消息群发模块）
     */
    showMainModal() {
        // 先清理之前的模态框
        this.cleanup();
        
        const html = this.buildModalHTML();

        // 创建自定义模态框
        const modalOverlay = document.createElement('div');
        modalOverlay.id = 'toolsForGroupsModalOverlay';
        modalOverlay.className = 'tools-for-groups-modal-overlay';
        modalOverlay.innerHTML = html;

        // 添加到页面
        document.body.appendChild(modalOverlay);

        // 保存引用
        this.currentModal = modalOverlay;

        // 等待DOM渲染后初始化
        setTimeout(() => {
            console.log('[ToolsForGroups] ========================================');
            console.log('[ToolsForGroups] 🔧 对话框DOM初始化开始');
            console.log('[ToolsForGroups] ========================================');

            // 绑定模态框事件
            this.bindModalEvents();

            // 初始化Tab切换
            this.initializeTabs();
            
            // 加载保存的设置
            this.loadSettings();
            
            // 延迟初始化滑块和选择器（确保DOM完全渲染）
            setTimeout(() => {
                this.initializeRangeSliders();
                this.initializeSelectize();
                this.bindButtonEvents();
                console.log('[ToolsForGroups] 🔄 延迟初始化完成');
            }, 200);

            console.log('[ToolsForGroups] ✅ 对话框初始化完成');
        }, 150);
    }

    /**
     * 绑定模态框事件
     */
    bindModalEvents() {
        console.log('[ToolsForGroups] 🔗 绑定模态框事件...');
        
        // 关闭按钮 - 使用事件委托确保可靠性
        const modalOverlay = document.getElementById('toolsForGroupsModalOverlay');
        if (modalOverlay) {
            // 使用事件委托处理关闭按钮点击
            modalOverlay.addEventListener('click', (e) => {
                // 检查是否点击了关闭按钮或其子元素
                const closeBtn = e.target.closest('#toolsForGroupsCloseBtn');
                if (closeBtn) {
                    console.log('[ToolsForGroups] ❌ 关闭按钮被点击');
                    e.preventDefault();
                    e.stopPropagation();
                    this.cleanup();
                    return;
                }
            });
            
            console.log('[ToolsForGroups] ✅ 模态框事件绑定成功');
        } else {
            console.error('[ToolsForGroups] ❌ 模态框遮罩层未找到');
        }
    }

    /**
     * 构建模态框HTML - 包含样式和结构
     */
    buildModalHTML() {
        return `
${this.getModalStyles()}

<!-- 自定义模态框结构 -->
<div class="tools-for-groups-modal">
    <!-- 模态框头部 -->
    <div class="tools-for-groups-modal-header">
        <div class="tools-for-groups-modal-title">
            <i class="mdi mdi-tools"></i>
            Tools for Groups
        </div>
        <button type="button" class="tools-for-groups-modal-close" id="toolsForGroupsCloseBtn">
            <i class="mdi mdi-close"></i>
        </button>
    </div>

    <!-- 模态框主体 -->
    <div class="tools-for-groups-modal-body">
        <div id="toolsForGroupsDialog" class="tools-for-groups-modern-ui">
            ${this.createMainModalContent()}
        </div>
    </div>
</div>`;
    }

    /**
     * 获取模态框样式
     */
    getModalStyles() {
        return `
<style>
/* 🎨 群组工具自定义模态框样式 - 参考消息群发模块 */
.tools-for-groups-modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 99999;
    padding: 20px;
    animation: tfgFadeIn 0.3s ease;
}

@keyframes tfgFadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
}

.tools-for-groups-modal {
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
    width: 100%;
    max-width: 700px;
    max-height: 85vh;
    display: flex;
    flex-direction: column;
    animation: tfgSlideUp 0.3s ease;
}

@keyframes tfgSlideUp {
    from {
        opacity: 0;
        transform: translateY(30px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.tools-for-groups-modal-header {
    padding: 20px 24px;
    border-bottom: 1px solid #e9ecef;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-radius: 12px 12px 0 0;
}

.tools-for-groups-modal-title {
    font-size: 18px;
    font-weight: 600;
    color: #fff;
    display: flex;
    align-items: center;
    gap: 10px;
}

.tools-for-groups-modal-title i {
    font-size: 24px;
}

.tools-for-groups-modal-close {
    background: rgba(255, 255, 255, 0.2);
    border: none;
    font-size: 20px;
    color: #fff;
    cursor: pointer;
    padding: 0;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px;
    transition: all 0.2s ease;
}

.tools-for-groups-modal-close:hover {
    background: rgba(255, 255, 255, 0.3);
    transform: rotate(90deg);
}

.tools-for-groups-modal-body {
    padding: 0;
    overflow-y: auto;
    flex: 1;
    max-height: calc(85vh - 80px);
}

/* 🎨 内容区域样式 */
.tools-for-groups-modern-ui {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
    font-size: 14px;
    line-height: 1.6;
    color: #2c3e50;
}

.tools-for-groups-modern-ui * {
    box-sizing: border-box;
}

/* 标签页导航样式 */
.tools-for-groups-modern-ui .nav-pills-compact {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 16px 20px;
    background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
    border-bottom: 1px solid #dee2e6;
    margin: 0;
}

.tools-for-groups-modern-ui .nav-pills-compact .nav-item {
    list-style: none;
}

.tools-for-groups-modern-ui .nav-pills-compact .nav-link {
    padding: 8px 14px;
    font-size: 13px;
    font-weight: 500;
    color: #495057;
    background: #fff;
    border: 1px solid #dee2e6;
    border-radius: 20px;
    text-decoration: none;
    display: flex;
    align-items: center;
    gap: 6px;
    transition: all 0.2s ease;
    cursor: pointer;
}

.tools-for-groups-modern-ui .nav-pills-compact .nav-link:hover {
    background: #e9ecef;
    border-color: #adb5bd;
    transform: translateY(-1px);
}

.tools-for-groups-modern-ui .nav-pills-compact .nav-link.active {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: #fff;
    border-color: transparent;
    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.tools-for-groups-modern-ui .nav-pills-compact .nav-link i {
    font-size: 16px;
}

/* 标签页内容区域 */
.tools-for-groups-modern-ui .tab-content {
    padding: 20px;
    min-height: auto; /* 自适应高度 */
    max-height: calc(85vh - 150px);
    overflow-y: auto;
    overflow-x: visible; /* 允许selectize下拉菜单溢出 */
}

.tools-for-groups-modern-ui .tab-pane {
    display: none;
    animation: tfgFadeInUp 0.3s ease;
}

.tools-for-groups-modern-ui .tab-pane.active {
    display: block;
    min-height: auto; /* 自适应高度，不强制最小高度 */
}

@keyframes tfgFadeInUp {
    from {
        opacity: 0;
        transform: translateY(10px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

/* 卡片样式 */
.tools-for-groups-modern-ui .section-card {
    background: linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%);
    border-radius: 10px;
    padding: 16px;
    margin-bottom: 16px;
    border: 1px solid #e9ecef;
    transition: all 0.3s ease;
}

.tools-for-groups-modern-ui .section-card:hover {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.tools-for-groups-modern-ui .section-title {
    font-size: 14px;
    font-weight: 600;
    color: #495057;
    margin-bottom: 12px;
    display: flex;
    align-items: center;
    gap: 8px;
}

.tools-for-groups-modern-ui .section-title i {
    color: #667eea;
    font-size: 18px;
}

/* 表单控件样式 */
.tools-for-groups-modern-ui .form-control {
    padding: 10px 14px;
    border: 2px solid #e9ecef;
    border-radius: 8px;
    font-size: 14px;
    transition: all 0.2s ease;
    background: #fff;
    width: 100%;
}

.tools-for-groups-modern-ui .form-control:focus {
    border-color: #667eea;
    box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.15);
    outline: none;
}

.tools-for-groups-modern-ui textarea.form-control {
    resize: vertical;
    min-height: 100px;
}

/* 开关样式 */
.tools-for-groups-modern-ui .custom-control {
    margin-bottom: 12px;
}

.tools-for-groups-modern-ui .custom-switch {
    padding-left: 50px;
    min-height: 28px;
}

.tools-for-groups-modern-ui .custom-switch .custom-control-label {
    cursor: pointer;
    font-weight: 500;
    color: #495057;
    line-height: 1.6;
}

.tools-for-groups-modern-ui .custom-switch .custom-control-label::before {
    width: 40px;
    height: 22px;
    border-radius: 11px;
    left: -50px;
    top: 2px;
    background: #dee2e6;
    border: none;
}

.tools-for-groups-modern-ui .custom-switch .custom-control-label::after {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    left: -48px;
    top: 4px;
    background: #fff;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.tools-for-groups-modern-ui .custom-switch .custom-control-input:checked ~ .custom-control-label::before {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.tools-for-groups-modern-ui .custom-switch .custom-control-input:checked ~ .custom-control-label::after {
    transform: translateX(18px);
}

/* 按钮样式 */
.tools-for-groups-modern-ui .btn {
    padding: 10px 20px;
    font-size: 14px;
    font-weight: 500;
    border-radius: 8px;
    border: none;
    cursor: pointer;
    transition: all 0.2s ease;
    display: inline-flex;
    align-items: center;
    gap: 8px;
}

.tools-for-groups-modern-ui .btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.tools-for-groups-modern-ui .btn-primary {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
}

.tools-for-groups-modern-ui .btn-secondary {
    background: linear-gradient(135deg, #6c757d 0%, #545b62 100%);
    color: white;
}

.tools-for-groups-modern-ui .btn-success {
    background: linear-gradient(135deg, #28a745 0%, #1e7e34 100%);
    color: white;
}

.tools-for-groups-modern-ui .btn-danger {
    background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);
    color: white;
}

.tools-for-groups-modern-ui .btn-sm {
    padding: 8px 16px;
    font-size: 13px;
}

/* 按钮组 */
.tools-for-groups-modern-ui .button-group {
    display: flex;
    gap: 12px;
    justify-content: center;
    margin-top: 20px;
}

/* 输入组样式 */
.tools-for-groups-modern-ui .input-group {
    display: flex;
    align-items: stretch;
    margin-bottom: 12px;
}

.tools-for-groups-modern-ui .input-group .input-group-prepend {
    display: flex;
}

.tools-for-groups-modern-ui .input-group .input-group-text {
    padding: 10px 14px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: #fff;
    border: none;
    border-radius: 8px 0 0 8px;
    font-size: 13px;
    font-weight: 500;
    min-width: 100px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.tools-for-groups-modern-ui .input-group .form-control {
    border-radius: 0;
    border-left: none;
}

.tools-for-groups-modern-ui .input-group .input-group-append {
    display: flex;
}

.tools-for-groups-modern-ui .input-group .input-group-append .btn {
    border-radius: 0 8px 8px 0;
    padding: 10px 12px;
}

/* 进度条样式 */
.tools-for-groups-modern-ui .progress {
    height: 24px;
    border-radius: 12px;
    background: #e9ecef;
    overflow: hidden;
    box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.1);
}

.tools-for-groups-modern-ui .progress-bar {
    background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
    font-weight: 600;
    font-size: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: width 0.4s ease;
}

/* 警告提示样式 */
.tools-for-groups-modern-ui .alert {
    padding: 12px 16px;
    border-radius: 8px;
    margin-bottom: 16px;
    display: flex;
    align-items: center;
    gap: 10px;
}

.tools-for-groups-modern-ui .alert-warning {
    background: linear-gradient(135deg, #fff3cd 0%, #ffeeba 100%);
    border: 1px solid #ffc107;
    color: #856404;
}

.tools-for-groups-modern-ui .alert-danger {
    background: linear-gradient(135deg, #f8d7da 0%, #f5c6cb 100%);
    border: 1px solid #dc3545;
    color: #721c24;
}

.tools-for-groups-modern-ui .alert-info {
    background: linear-gradient(135deg, #d1ecf1 0%, #bee5eb 100%);
    border: 1px solid #17a2b8;
    color: #0c5460;
}

/* Selectize 样式优化 */
.tools-for-groups-modern-ui .selectize-input {
    min-height: 45px;
    padding: 8px 12px !important;
    border: 2px solid #e9ecef !important;
    border-radius: 8px !important;
    background: #fff !important;
    box-shadow: none !important;
}

.tools-for-groups-modern-ui .selectize-input.focus {
    border-color: #667eea !important;
    box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.15) !important;
}

.tools-for-groups-modern-ui .selectize-dropdown {
    border: 2px solid #667eea !important;
    border-top: none !important;
    border-radius: 0 0 8px 8px !important;
    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.15) !important;
}

.tools-for-groups-modern-ui .selectize-dropdown .option {
    padding: 10px 14px;
    transition: all 0.2s ease;
}

.tools-for-groups-modern-ui .selectize-dropdown .option:hover,
.tools-for-groups-modern-ui .selectize-dropdown .option.active {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
}

.tools-for-groups-modern-ui .selectize-input .item {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
    color: white !important;
    border: none !important;
    border-radius: 6px;
    padding: 5px 10px;
    margin: 3px;
    font-size: 13px;
}

.tools-for-groups-modern-ui .selectize-input .item .remove {
    color: white;
    border-left: 1px solid rgba(255, 255, 255, 0.3);
    padding-left: 6px;
    margin-left: 4px;
}

/* 编辑选项内容区域 */
.tools-for-groups-modern-ui .edit-option-content {
    margin-top: 10px;
    padding: 12px;
    background: #f8f9fa;
    border-radius: 8px;
    border: 1px solid #e9ecef;
}

/* 分隔线 */
.tools-for-groups-modern-ui hr {
    border: none;
    height: 2px;
    background: linear-gradient(90deg, transparent 0%, #e9ecef 50%, transparent 100%);
    margin: 20px 0;
}

/* 加载动画 */
.tools-for-groups-modern-ui .spinner-border {
    width: 2.5rem;
    height: 2.5rem;
    border-width: 3px;
    color: #667eea;
}

/* ionRangeSlider 样式优化 */
.tools-for-groups-modern-ui .irs {
    font-family: inherit;
}

.tools-for-groups-modern-ui .irs--round {
    height: 50px;
}

.tools-for-groups-modern-ui .irs--round .irs-line {
    height: 8px;
    top: 28px;
    background: #e9ecef;
    border-radius: 4px;
}

.tools-for-groups-modern-ui .irs--round .irs-bar {
    height: 8px;
    top: 28px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-radius: 4px;
}

.tools-for-groups-modern-ui .irs--round .irs-handle {
    top: 22px;
    width: 20px;
    height: 20px;
    border: 3px solid #667eea;
    background: #fff;
    border-radius: 50%;
    box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
    cursor: pointer;
}

.tools-for-groups-modern-ui .irs--round .irs-handle:hover {
    background: #667eea;
}

.tools-for-groups-modern-ui .irs--round .irs-from,
.tools-for-groups-modern-ui .irs--round .irs-to,
.tools-for-groups-modern-ui .irs--round .irs-single {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: #fff;
    font-size: 12px;
    padding: 3px 8px;
    border-radius: 4px;
}

.tools-for-groups-modern-ui .irs--round .irs-min,
.tools-for-groups-modern-ui .irs--round .irs-max {
    color: #6c757d;
    font-size: 11px;
    background: transparent;
}

.tools-for-groups-modern-ui .irs--round .irs-grid-text {
    color: #6c757d;
    font-size: 10px;
}

.tools-for-groups-modern-ui .irs--round .irs-grid-pol {
    background: #dee2e6;
}

/* 响应式设计 */
@media (max-width: 768px) {
    .tools-for-groups-modal {
        max-width: 95%;
        max-height: 95vh;
    }

    .tools-for-groups-modal-header {
        padding: 16px 20px;
    }

    .tools-for-groups-modal-title {
        font-size: 16px;
    }

    .tools-for-groups-modern-ui .nav-pills-compact {
        padding: 12px 16px;
    }

    .tools-for-groups-modern-ui .nav-pills-compact .nav-link {
        padding: 6px 10px;
        font-size: 12px;
    }

    .tools-for-groups-modern-ui .tab-content {
        padding: 16px;
    }

    .tools-for-groups-modern-ui .button-group {
        flex-direction: column;
    }

    .tools-for-groups-modern-ui .button-group .btn {
        width: 100%;
        justify-content: center;
    }
}

@media (max-width: 480px) {
    .tools-for-groups-modal-overlay {
        padding: 10px;
    }

    .tools-for-groups-modal {
        max-width: 100%;
        max-height: 98vh;
    }

    .tools-for-groups-modal-header {
        padding: 12px 16px;
    }

    .tools-for-groups-modern-ui .nav-pills-compact .nav-link span {
        display: none;
    }

    .tools-for-groups-modern-ui .nav-pills-compact .nav-link i {
        margin: 0;
    }
}

/* 滚动条美化 */
.tools-for-groups-modal-body::-webkit-scrollbar {
    width: 8px;
}

.tools-for-groups-modal-body::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 4px;
}

.tools-for-groups-modal-body::-webkit-scrollbar-thumb {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-radius: 4px;
}

.tools-for-groups-modal-body::-webkit-scrollbar-thumb:hover {
    background: linear-gradient(135deg, #5a6fd6 0%, #6a4190 100%);
}

/* 确保 SweetAlert2 弹窗显示在群组工具弹窗之上 */
.swal2-container {
    z-index: 9999999 !important;
}
</style>`;
    }

    /**
     * 初始化Tab切换功能
     */
    initializeTabs() {
        console.log('[ToolsForGroups] 🔧 初始化Tab切换...');
        
        // 在模态框内查找tab链接
        const modalContainer = document.getElementById('toolsForGroupsDialog');
        if (!modalContainer) {
            console.warn('[ToolsForGroups] ⚠️ 模态框容器未找到');
            return;
        }
        
        const tabLinks = modalContainer.querySelectorAll('[data-toggle="tab"]');
        
        if (tabLinks.length === 0) {
            console.warn('[ToolsForGroups] ⚠️ 未找到Tab链接');
            return;
        }
        
        // 为每个tab添加点击事件
        tabLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                
                const targetId = link.getAttribute('href').substring(1);
                
                // 移除所有active类（仅在模态框内）
                modalContainer.querySelectorAll('[data-toggle="tab"]').forEach(l => {
                    l.classList.remove('active');
                });
                modalContainer.querySelectorAll('.tab-pane').forEach(pane => {
                    pane.classList.remove('active', 'show');
                });
                
                // 添加active类到当前tab
                link.classList.add('active');
                const targetPane = modalContainer.querySelector(`#${targetId}`);
                if (targetPane) {
                    targetPane.classList.add('active', 'show');
                    
                    // 滚动到顶部
                    const scrollContainer = targetPane.querySelector('#corpoautoedit, #corpoautoclona, #corpoautoentra, #corpoautodestroi');
                    if (scrollContainer) {
                        scrollContainer.scrollTop = 0;
                    }
                    targetPane.scrollTop = 0;
                    
                    console.log(`[ToolsForGroups] ✅ 切换到Tab: ${targetId}`);
                } else {
                    console.error(`[ToolsForGroups] ❌ Tab内容未找到: ${targetId}`);
                }
            });
        });
        
        console.log(`[ToolsForGroups] ✅ 初始化了 ${tabLinks.length} 个Tab`);
    }



    /**
     * 创建主模态框内容 - 新版简洁结构
     */
    createMainModalContent() {
        return `
            <!-- 标签页导航 -->
            <ul class="nav nav-pills nav-pills-compact" role="tablist">
                <li class="nav-item">
                    <a class="nav-link active" id="opcoesdegrupotab" data-toggle="tab" href="#opcoesdegrupo" role="tab">
                        <i class="mdi mdi-cog"></i>
                        <span>${this.locales.get('tabGroupOptions')}</span>
                    </a>
                </li>
                <li class="nav-item">
                    <a class="nav-link" id="comandosgrupostab" data-toggle="tab" href="#comandosgrupos" role="tab">
                        <i class="mdi mdi-account-group"></i>
                        <span>${this.locales.get('tabGroupCommands')}</span>
                    </a>
                </li>
                <li class="nav-item">
                    <a class="nav-link" id="entralinkstab" data-toggle="tab" href="#entralinks" role="tab">
                        <i class="mdi mdi-location-enter"></i>
                        <span>${this.locales.get('tabAutoJoin')}</span>
                    </a>
                </li>
                <li class="nav-item">
                    <a class="nav-link" id="clonargrupotab" data-toggle="tab" href="#clonargrupo" role="tab">
                        <i class="mdi mdi-content-copy"></i>
                        <span>${this.locales.get('tabCloneGroup')}</span>
                    </a>
                </li>
                <li class="nav-item">
                    <a class="nav-link" id="editargrupotab" data-toggle="tab" href="#editargrupo" role="tab">
                        <i class="mdi mdi-pencil"></i>
                        <span>${this.locales.get('tabEditGroup')}</span>
                    </a>
                </li>
                <li class="nav-item">
                    <a class="nav-link" id="destruirgrupotab" data-toggle="tab" href="#destruirgrupo" role="tab">
                        <i class="mdi mdi-delete"></i>
                        <span>${this.locales.get('tabDestroyGroup')}</span>
                    </a>
                </li>
            </ul>

            <!-- 标签页内容 -->
            <div class="tab-content">
                ${this.createGroupOptionsTab()}
                ${this.createGroupCommandsTab()}
                ${this.createAutoJoinTab()}
                ${this.createCloneGroupTab()}
                ${this.createEditGroupTab()}
                ${this.createDestroyGroupTab()}
            </div>`;
    }

    /**
     * 创建群组选项标签页
     */
    createGroupOptionsTab() {
        return `
        <div class="tab-pane active" id="opcoesdegrupo" role="tabpanel">
            <div class="section-card">
                <div class="section-title">
                    <i class="mdi mdi-cog-outline"></i>
                    ${this.locales.get('tabGroupOptions')}
                </div>
                
                <div class="custom-control custom-switch">
                    <input type="checkbox" class="custom-control-input" id="settings-check291" name="settings-check291">
                    <label class="custom-control-label" for="settings-check291">
                        ${this.locales.get('autoDeleteKicked')}
                    </label>
                </div>
                
                <div class="custom-control custom-switch">
                    <input type="checkbox" class="custom-control-input" id="settings-check292" name="settings-check292">
                    <label class="custom-control-label" for="settings-check292">
                        ${this.locales.get('autoDeleteLeave')}
                    </label>
                </div>
                
                <div class="custom-control custom-switch">
                    <input type="checkbox" class="custom-control-input" id="settings-check293" name="settings-check293">
                    <label class="custom-control-label" for="settings-check293">
                        ${this.locales.get('autoJoinLinks')}
                    </label>
                </div>
            </div>
            
            <!-- 操作按钮组 -->
            <div class="button-group">
                <button class="btn btn-primary" id="saveGroupOptions">
                    <i class="mdi mdi-content-save"></i>
                    ${this.locales.get('saveSettings')}
                </button>
                <button class="btn btn-secondary" id="resetGroupOptions">
                    <i class="mdi mdi-refresh"></i>
                    ${this.locales.get('reset')}
                </button>
            </div>
            
            <!-- 未保存提示 -->
            <div class="alert alert-warning" id="unsavedChangesAlert" style="display: none;">
                <i class="mdi mdi-alert"></i>
                ${this.locales.get('unsavedChanges')}
            </div>
        </div>`;
    }

    /**
     * 创建群组命令标签页
     */
    createGroupCommandsTab() {
        return `
        <div class="tab-pane" id="comandosgrupos" role="tabpanel">
            <div class="section-card">
                <div class="section-title">
                    <i class="mdi mdi-shield-account"></i>
                    ${this.locales.get('tabGroupCommands')}
                </div>
                
                <div class="custom-control custom-switch">
                    <input type="checkbox" class="custom-control-input" id="settings-check1" name="settings-check1">
                    <label class="custom-control-label" for="settings-check1">
                        ${this.locales.get('allowOtherAdmins')}
                    </label>
                </div>
                
                <div class="custom-control custom-switch">
                    <input type="checkbox" class="custom-control-input" id="settings-check2" name="settings-check2">
                    <label class="custom-control-label" for="settings-check2">
                        ${this.locales.get('deleteCommandMessages')}
                    </label>
                </div>
            </div>
            
            <div class="section-card">
                <div class="section-title">
                    <i class="mdi mdi-console"></i>
                    命令配置
                </div>
                
                <div class="input-group">
                    <div class="input-group-prepend">
                        <span class="input-group-text">${this.locales.get('banCommand')}</span>
                    </div>
                    <input type="text" class="form-control" value="ban" id="comandoban" placeholder="ban">
                    <div class="input-group-append">
                        <button type="button" class="btn btn-primary" id="infoban">
                            <i class="mdi mdi-information-outline"></i>
                        </button>
                    </div>
                </div>
                
                <div class="input-group">
                    <div class="input-group-prepend">
                        <span class="input-group-text">${this.locales.get('promoteCommand')}</span>
                    </div>
                    <input type="text" class="form-control" value="adm" id="comandoadm" placeholder="adm">
                    <div class="input-group-append">
                        <button type="button" class="btn btn-primary" id="infoadm">
                            <i class="mdi mdi-information-outline"></i>
                        </button>
                    </div>
                </div>
                
                <div class="input-group">
                    <div class="input-group-prepend">
                        <span class="input-group-text">${this.locales.get('demoteCommand')}</span>
                    </div>
                    <input type="text" class="form-control" value="deadm" id="comandodeadm" placeholder="deadm">
                    <div class="input-group-append">
                        <button type="button" class="btn btn-primary" id="infodeadm">
                            <i class="mdi mdi-information-outline"></i>
                        </button>
                    </div>
                </div>
                
                <div class="input-group">
                    <div class="input-group-prepend">
                        <span class="input-group-text">${this.locales.get('groupInfoCommand')}</span>
                    </div>
                    <input type="text" class="form-control" value="infog" id="comandoinfo" placeholder="infog">
                    <div class="input-group-append">
                        <button type="button" class="btn btn-primary" id="infog">
                            <i class="mdi mdi-information-outline"></i>
                        </button>
                    </div>
                </div>
                
                <div class="input-group">
                    <div class="input-group-prepend">
                        <span class="input-group-text">${this.locales.get('tagAllCommand')}</span>
                    </div>
                    <input type="text" class="form-control" value="tagall" id="comandotagall" placeholder="tagall">
                    <div class="input-group-append">
                        <button type="button" class="btn btn-primary" id="infotagall">
                            <i class="mdi mdi-information-outline"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>`;
    }

    /**
     * 创建自动加入标签页
     */
    createAutoJoinTab() {
        return `
        <div class="tab-pane" id="entralinks" role="tabpanel">
            <div id="corpoautoentra">
                <div class="section-card">
                    <div class="section-title">
                        <i class="mdi mdi-link-variant"></i>
                        ${this.locales.get('groupLinksList')}
                    </div>
                    <textarea id="textarea23" class="form-control" rows="5" 
                              placeholder="https://chat.whatsapp.com/HbHRIZWkYOK8yMwURf5vaz&#10;https://chat.whatsapp.com/GhmWyAm6hMeFWx2MtZbB"></textarea>
                </div>
                
                <div class="section-card">
                    <div class="section-title">
                        <i class="mdi mdi-timer-sand"></i>
                        ${this.locales.get('joinInterval')}
                        <button type="button" class="btn btn-sm btn-link" id="infoentragrupos" style="padding: 0; margin-left: 8px;">
                            <i class="mdi mdi-information-outline"></i>
                        </button>
                    </div>
                    <input type="text" id="range_05" value="" style="width: 100%;">
                </div>
                
                <div class="button-group">
                    <button type="button" id="start-join-groups" class="btn btn-primary">
                        <i class="mdi mdi-location-enter"></i>
                        ${this.locales.get('startJoining')}
                    </button>
                </div>
            </div>
            
            <div id="entrando" style="display: none">
                <div class="section-card" style="text-align: center;">
                    <div class="section-title" style="justify-content: center;">
                        <i class="mdi mdi-loading mdi-spin"></i>
                        正在加入群组...
                    </div>
                    
                    <div class="progress" style="margin: 20px 0;">
                        <div class="progress-bar progress-bar-striped progress-bar-animated" role="progressbar" 
                             id="myBar" style="width: 0%;" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100"></div>
                    </div>
                    
                    <div class="spinner-border" role="status" style="margin: 20px 0;">
                        <span class="sr-only">Loading...</span>
                    </div>
                    
                    <div id="entrou" style="margin: 16px 0; font-size: 14px; color: #495057;"></div>
                    
                    <button type="button" id="parar-entrada" class="btn btn-danger">
                        <i class="mdi mdi-stop"></i>
                        停止加入
                    </button>
                </div>
            </div>
        </div>`;
    }

    /**
     * 创建克隆群组标签页
     */
    createCloneGroupTab() {
        return `
        <div class="tab-pane" id="clonargrupo" role="tabpanel">
            <div id="corpoautoclona">
                <div class="alert alert-info">
                    <i class="mdi mdi-information"></i>
                    ${this.locales.get('cloneDescription')}
                    <button type="button" class="btn btn-sm btn-link" id="infoclonargrupo" style="padding: 0; margin-left: 8px;">
                        <i class="mdi mdi-help-circle-outline"></i>
                    </button>
                </div>
                
                <div class="section-card">
                    <div class="section-title">
                        <i class="mdi mdi-link"></i>
                        ${this.locales.get('groupLink')}
                    </div>
                    <input type="text" class="form-control" id="link-clonar" 
                           placeholder="https://chat.whatsapp.com/HbHRIZWkYOK8yMwURf5vaz">
                </div>
                
                <div class="section-card">
                    <div class="section-title">
                        <i class="mdi mdi-numeric"></i>
                        ${this.locales.get('cloneCount')}
                    </div>
                    <input type="text" id="range_clone" value="" style="width: 100%;">
                </div>
                
                <div class="section-card">
                    <div class="section-title">
                        <i class="mdi mdi-timer-sand"></i>
                        ${this.locales.get('cloneInterval')}
                        <button type="button" class="btn btn-sm btn-link" id="infoclonatempo" style="padding: 0; margin-left: 8px;">
                            <i class="mdi mdi-information-outline"></i>
                        </button>
                    </div>
                    <input type="text" id="range_clona_tempo" value="" style="width: 100%;">
                </div>
                
                <div class="button-group">
                    <button type="button" id="start-clone-group" class="btn btn-primary">
                        <i class="mdi mdi-content-copy"></i>
                        ${this.locales.get('startCloning')}
                    </button>
                </div>
            </div>
            
            <div id="clonando" style="display: none">
                <div class="section-card" style="text-align: center;">
                    <div class="section-title" style="justify-content: center;">
                        <i class="mdi mdi-loading mdi-spin"></i>
                        ${this.locales.get('cloningGroups')}
                    </div>
                    
                    <div class="progress" style="margin: 20px 0;">
                        <div class="progress-bar progress-bar-striped progress-bar-animated" role="progressbar" 
                             id="myB4r" style="width: 0%;" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100"></div>
                    </div>
                    
                    <div class="spinner-border" role="status" style="margin: 20px 0;">
                        <span class="sr-only">Loading...</span>
                    </div>
                    
                    <div id="cloneStatus" style="margin: 16px 0; font-size: 14px; color: #495057;"></div>
                    
                    <button type="button" id="parar-clonagem" class="btn btn-danger">
                        <i class="mdi mdi-stop"></i>
                        ${this.locales.get('stopCloning')}
                    </button>
                </div>
            </div>
        </div>`;
    }

    /**
     * 创建编辑群组标签页
     */
    createEditGroupTab() {
        return `
        <div class="tab-pane" id="editargrupo" role="tabpanel">
            <div id="corpoautoedit">
                <div class="section-card">
                    <div class="section-title">
                        <i class="mdi mdi-select-group"></i>
                        ${this.locales.get('selectGroupToEdit')}
                        <button type="button" class="btn btn-sm btn-link" id="infoeditagrupo" style="padding: 0; margin-left: 8px;">
                            <i class="mdi mdi-information-outline"></i>
                        </button>
                    </div>
                    <select class="selectize-edit-groups" id="selectizeeditagrupos" multiple>
                        <option value="">${this.locales.get('selectGroupToEdit')}...</option>
                    </select>
                </div>

                <hr>

                <!-- 编辑选项 -->
                <div class="section-card">
                    <div class="section-title">
                        <i class="mdi mdi-pencil-box-multiple"></i>
                        编辑选项
                    </div>
                    
                    <div class="custom-control custom-switch edit-option-switch">
                        <input type="checkbox" id="settings-titulo" class="custom-control-input">
                        <label class="custom-control-label" for="settings-titulo">${this.locales.get('editName')}</label>
                        <div class="edit-option-content" style="display: none;">
                            <input class="form-control" type="text" id="edittitulogrupo" maxlength="32" placeholder="${this.locales.get('newGroupName')}">
                        </div>
                    </div>

                    <div class="custom-control custom-switch edit-option-switch">
                        <input type="checkbox" id="settings-descricao" class="custom-control-input">
                        <label class="custom-control-label" for="settings-descricao">${this.locales.get('editDescription')}</label>
                        <div class="edit-option-content" style="display: none;">
                            <textarea id="textareadesc" class="form-control" maxlength="512" rows="3" 
                                      placeholder="${this.locales.get('newGroupDescription')}"></textarea>
                        </div>
                    </div>

                    <div class="custom-control custom-switch edit-option-switch">
                        <input type="checkbox" id="settings-imagem" class="custom-control-input">
                        <label class="custom-control-label" for="settings-imagem">${this.locales.get('editImage')}</label>
                        <div class="edit-option-content" style="display: none;">
                            <input type="file" class="form-control" id="imagemeditagrupo" accept="image/*">
                        </div>
                    </div>

                    <div class="custom-control custom-switch edit-option-switch">
                        <input type="checkbox" id="settings-admin" class="custom-control-input">
                        <label class="custom-control-label" for="settings-admin">${this.locales.get('addContacts')}</label>
                        <div class="edit-option-content" style="display: none;">
                            <div class="alert alert-warning" style="margin-bottom: 12px;">
                                <i class="mdi mdi-alert"></i>
                                ${this.locales.get('warningBanRisk')}
                            </div>
                            <select id="selectadmin" class="selectadmin" multiple>
                                <option value="">${this.locales.get('selectContacts')}</option>
                            </select>
                            <div class="custom-control custom-checkbox" style="margin-top: 12px;">
                                <input class="custom-control-input" type="checkbox" id="defaultCheck2">
                                <label class="custom-control-label" for="defaultCheck2">
                                    ${this.locales.get('setAsAdmin')}
                                </label>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="section-card">
                    <div class="section-title">
                        <i class="mdi mdi-shield-lock"></i>
                        权限设置
                    </div>
                    
                    <div class="custom-control custom-switch">
                        <input type="checkbox" id="settings-somentaadmedita" class="custom-control-input">
                        <label class="custom-control-label" for="settings-somentaadmedita">${this.locales.get('onlyAdminsEdit')}</label>
                    </div>

                    <div class="custom-control custom-switch">
                        <input type="checkbox" id="settings-somentaadmfala" class="custom-control-input">
                        <label class="custom-control-label" for="settings-somentaadmfala">${this.locales.get('onlyAdminsSend')}</label>
                    </div>

                    <div class="custom-control custom-switch">
                        <input type="checkbox" id="settings-todosfala" class="custom-control-input">
                        <label class="custom-control-label" for="settings-todosfala">${this.locales.get('everyoneSend')}</label>
                    </div>
                </div>

                <div class="section-card">
                    <div class="section-title">
                        <i class="mdi mdi-timer-sand"></i>
                        ${this.locales.get('editInterval')}
                        <button type="button" class="btn btn-sm btn-link" id="infoeditgrupo" style="padding: 0; margin-left: 8px;">
                            <i class="mdi mdi-information-outline"></i>
                        </button>
                    </div>
                    <input type="text" id="range_edita_tempo" value="" style="width: 100%;">
                </div>
                
                <div class="button-group">
                    <button type="button" id="start-edit-groups" class="btn btn-primary">
                        <i class="mdi mdi-pencil"></i>
                        ${this.locales.get('startEditing')}
                    </button>
                </div>
            </div>

            <div id="editando" style="display: none">
                <div class="section-card" style="text-align: center;">
                    <div class="section-title" style="justify-content: center;">
                        <i class="mdi mdi-loading mdi-spin"></i>
                        ${this.locales.get('editingGroups')}
                    </div>
                    
                    <div class="progress" style="margin: 20px 0;">
                        <div class="progress-bar progress-bar-striped progress-bar-animated" role="progressbar" 
                             id="myB4r22" style="width: 0%;" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100"></div>
                    </div>
                    
                    <div class="spinner-border" role="status" style="margin: 20px 0;">
                        <span class="sr-only">Loading...</span>
                    </div>
                    
                    <div id="editStatus" style="margin: 16px 0; font-size: 14px; color: #495057;"></div>
                    
                    <button type="button" id="parar-edicao" class="btn btn-danger">
                        <i class="mdi mdi-stop"></i>
                        ${this.locales.get('stopEditing')}
                    </button>
                </div>
            </div>
        </div>`;
    }

    /**
     * 创建销毁群组标签页
     */
    createDestroyGroupTab() {
        return `
        <div class="tab-pane" id="destruirgrupo" role="tabpanel">
            <div class="alert alert-danger">
                <i class="mdi mdi-alert-octagon"></i>
                <strong>⚠️ ${this.locales.get('warning')}</strong>: ${this.locales.get('destroyWarning')}
            </div>
            
            <div class="section-card">
                <div class="section-title">
                    <i class="mdi mdi-delete-forever"></i>
                    ${this.locales.get('selectGroupToDestroy')}
                    <button type="button" class="btn btn-sm btn-link" id="infodestroigrupo" style="padding: 0; margin-left: 8px;">
                        <i class="mdi mdi-information-outline"></i>
                    </button>
                </div>
                <select class="selectize-destroy-groups" id="selectGC" multiple>
                    <option value="">${this.locales.get('selectGroupToDestroy')}...</option>
                </select>
            </div>
            
            <div class="button-group">
                <button type="button" id="start-destroy-groups" class="btn btn-danger">
                    <i class="mdi mdi-delete"></i>
                    ${this.locales.get('startDestroying')}
                </button>
            </div>
        </div>`;
    }

    /**
     * 初始化模态框（保留此方法以兼容其他调用）
     */
    initializeModal() {
        console.log('[ToolsForGroups] 🔧 initializeModal 被调用（已在showMainModal中处理）');
        // 注意：实际初始化已在 showMainModal 中按正确顺序执行
        // 此方法保留以兼容可能的外部调用
    }

    /**
     * 加载保存的设置
     */
    loadSettings() {
        const groupOptionSettings = [
            { id: 'settings-check291', key: 'apagaexcluido' },
            { id: 'settings-check292', key: 'apagaeusai' },
            { id: 'settings-check293', key: 'entralinksgrupos' }
        ];

        const otherSettings = [
            { id: 'settings-check1', key: 'permitiradmins' },
            { id: 'settings-check2', key: 'apagarcomando' }
        ];

        // 加载群组选项设置并保存原始值
        groupOptionSettings.forEach(({ id, key }) => {
            const element = document.getElementById(id);
            if (element) {
                const savedValue = localStorage.getItem(key) === 'true';
                element.checked = savedValue;
                // 保存原始设置用于重置
                this.originalGroupOptions[key] = savedValue;
                
                // 添加变化监听器
                element.addEventListener('change', () => {
                    this.onGroupOptionChanged();
                });
            }
        });

        // 加载其他设置
        otherSettings.forEach(({ id, key }) => {
            const element = document.getElementById(id);
            if (element) {
                element.checked = localStorage.getItem(key) === 'true';
                element.addEventListener('change', () => {
                    localStorage.setItem(key, element.checked);
                });
            }
        });

        // 加载命令设置
        const commands = ['ban', 'adm', 'deadm', 'info', 'tagall'];
        commands.forEach(cmd => {
            const element = document.getElementById(`comando${cmd}`);
            if (element) {
                const saved = localStorage.getItem(`comando${cmd}`);
                if (saved) element.value = saved;
                element.addEventListener('change', () => {
                    localStorage.setItem(`comando${cmd}`, element.value);
                });
            }
        });
        
        // 重置未保存标志
        this.hasUnsavedChanges = false;
        this.updateUnsavedAlert();
        this.updateSaveButtonState();
    }

    /**
     * 群组选项发生变化时调用
     */
    onGroupOptionChanged() {
        console.log('[ToolsForGroups] 🔄 检测到群组选项变化...');
        
        // 检查当前值是否与原始值不同
        const currentValues = {
            apagaexcluido: document.getElementById('settings-check291')?.checked || false,
            apagaeusai: document.getElementById('settings-check292')?.checked || false,
            entralinksgrupos: document.getElementById('settings-check293')?.checked || false
        };

        console.log('[ToolsForGroups] 📊 当前值:', currentValues);
        console.log('[ToolsForGroups] 📊 原始值:', this.originalGroupOptions);

        // 比较当前值和原始值
        this.hasUnsavedChanges = 
            currentValues.apagaexcluido !== this.originalGroupOptions.apagaexcluido ||
            currentValues.apagaeusai !== this.originalGroupOptions.apagaeusai ||
            currentValues.entralinksgrupos !== this.originalGroupOptions.entralinksgrupos;

        console.log(`[ToolsForGroups] 📝 未保存更改状态: ${this.hasUnsavedChanges}`);

        this.updateUnsavedAlert();
        this.updateSaveButtonState();
    }

    /**
     * 更新未保存提示的显示状态
     */
    updateUnsavedAlert() {
        const alertElement = document.getElementById('unsavedChangesAlert');
        if (alertElement) {
            alertElement.style.display = this.hasUnsavedChanges ? 'block' : 'none';
        }
    }

    /**
     * 更新保存按钮状态
     */
    updateSaveButtonState() {
        const saveButton = document.getElementById('saveGroupOptions');
        if (saveButton) {
            console.log(`[ToolsForGroups] 🔄 更新保存按钮状态: hasUnsavedChanges=${this.hasUnsavedChanges}`);
            
            if (this.hasUnsavedChanges) {
                saveButton.classList.remove('btn-secondary');
                saveButton.classList.add('btn-primary');
                saveButton.disabled = false;
                console.log('[ToolsForGroups] ✅ 保存按钮已启用');
            } else {
                saveButton.classList.remove('btn-primary');
                saveButton.classList.add('btn-secondary');
                saveButton.disabled = true;
                console.log('[ToolsForGroups] ⚪ 保存按钮已禁用');
            }
        } else {
            console.warn('[ToolsForGroups] ⚠️ 保存按钮元素未找到，无法更新状态');
        }
    }

    /**
     * 保存群组选项设置
     */
    saveGroupOptions() {
        // 防止重复调用
        if (this.isSaving) {
            console.log('⚠️ Save operation already in progress, skipping...');
            return;
        }
        
        this.isSaving = true;
        
        try {
            console.log('💾 Saving group options...');

            const groupOptionSettings = [
                { id: 'settings-check291', key: 'apagaexcluido' },
                { id: 'settings-check292', key: 'apagaeusai' },
                { id: 'settings-check293', key: 'entralinksgrupos' }
            ];

            // 保存所有设置
            groupOptionSettings.forEach(({ id, key }) => {
                const element = document.getElementById(id);
                if (element) {
                    const value = element.checked;
                    localStorage.setItem(key, value);
                    // 更新原始值
                    this.originalGroupOptions[key] = value;
                }
            });

            // 重置未保存标志
            this.hasUnsavedChanges = false;
            this.updateUnsavedAlert();
            this.updateSaveButtonState();

            // 显示成功提示
            if (typeof toastr !== 'undefined') {
                toastr.success('群组选项设置已保存', '保存成功');
            } else if (typeof alertify !== 'undefined') {
                alertify.success('群组选项设置已保存');
            }

            console.log('✅ Group options saved successfully');
        } catch (error) {
            console.error('❌ Failed to save group options:', error);
            
            // 显示错误提示
            if (typeof toastr !== 'undefined') {
                toastr.error('保存群组选项失败', '错误');
            } else if (typeof alertify !== 'undefined') {
                alertify.error('保存群组选项失败');
            }
        } finally {
            // 重置保存状态 - 500ms后允许再次保存
            setTimeout(() => {
                this.isSaving = false;
            }, 500);
        }
    }

    /**
     * 强制启用保存按钮（调试用）
     */
    forceEnableSaveButton() {
        console.log('[ToolsForGroups] 🔧 强制启用保存按钮...');
        
        const saveButton = document.getElementById('saveGroupOptions');
        if (saveButton) {
            // 强制启用
            saveButton.disabled = false;
            saveButton.classList.remove('btn-secondary');
            saveButton.classList.add('btn-primary');
            
            // 设置未保存状态
            this.hasUnsavedChanges = true;
            this.updateUnsavedAlert();
            
            console.log('[ToolsForGroups] ✅ 保存按钮已强制启用');
            return true;
        } else {
            console.error('[ToolsForGroups] ❌ 保存按钮未找到');
            return false;
        }
    }

    /**
     * 重置群组选项到上次保存的状态
     */
    resetGroupOptions() {
        try {
            console.log('🔄 Resetting group options...');

            const groupOptionSettings = [
                { id: 'settings-check291', key: 'apagaexcluido' },
                { id: 'settings-check292', key: 'apagaeusai' },
                { id: 'settings-check293', key: 'entralinksgrupos' }
            ];

            // 恢复到原始值
            groupOptionSettings.forEach(({ id, key }) => {
                const element = document.getElementById(id);
                if (element) {
                    element.checked = this.originalGroupOptions[key];
                }
            });

            // 重置未保存标志
            this.hasUnsavedChanges = false;
            this.updateUnsavedAlert();
            this.updateSaveButtonState();

            // 显示提示
            if (typeof toastr !== 'undefined') {
                toastr.info('群组选项已重置', '重置');
            } else if (typeof alertify !== 'undefined') {
                alertify.message('群组选项已重置');
            }

            console.log('✅ Group options reset successfully');
        } catch (error) {
            console.error('❌ Failed to reset group options:', error);
        }
    }

    /**
     * 初始化范围滑块
     */
    initializeRangeSliders() {
        console.log('[ToolsForGroups] 🎚️ 开始初始化范围滑块...');
        
        // 检查Ion.RangeSlider是否可用
        if (typeof jQuery === 'undefined') {
            console.warn('[ToolsForGroups] ⚠️ jQuery 不可用');
            return;
        }
        
        if (typeof jQuery.fn.ionRangeSlider === 'undefined') {
            console.warn('[ToolsForGroups] ⚠️ Ion.RangeSlider 不可用');
            return;
        }

        // 在模态框容器内查找元素
        const modalContainer = document.getElementById('toolsForGroupsDialog');
        if (!modalContainer) {
            console.warn('[ToolsForGroups] ⚠️ 模态框容器未找到，延迟重试...');
            setTimeout(() => this.initializeRangeSliders(), 200);
            return;
        }

        // 自动加入间隔 - 双滑块模式（最小值和最大值）
        const joinInterval = jQuery('#range_05', modalContainer);
        console.log('[ToolsForGroups] 🔍 range_05 元素:', joinInterval.length > 0 ? '找到' : '未找到');
        if (joinInterval.length && !joinInterval.data('ionRangeSlider')) {
            joinInterval.ionRangeSlider({
                type: 'double',
                skin: 'round',
                min: 10,
                max: 120,
                from: 25,
                to: 60,
                prefix: '',
                postfix: ' 秒',
                grid: true
            });
            console.log('[ToolsForGroups] ✅ 加入间隔滑块初始化成功');
        }

        // 克隆数量
        const cloneCount = jQuery('#range_clone', modalContainer);
        console.log('[ToolsForGroups] 🔍 range_clone 元素:', cloneCount.length > 0 ? '找到' : '未找到');
        if (cloneCount.length && !cloneCount.data('ionRangeSlider')) {
            cloneCount.ionRangeSlider({
                skin: 'round',
                min: 1,
                max: 10,
                from: 1,
                grid: true
            });
            console.log('[ToolsForGroups] ✅ 克隆数量滑块初始化成功');
        }

        // 克隆间隔 - 双滑块模式（最小值和最大值）
        const cloneInterval = jQuery('#range_clona_tempo', modalContainer);
        console.log('[ToolsForGroups] 🔍 range_clona_tempo 元素:', cloneInterval.length > 0 ? '找到' : '未找到');
        if (cloneInterval.length && !cloneInterval.data('ionRangeSlider')) {
            cloneInterval.ionRangeSlider({
                type: 'double',
                skin: 'round',
                min: 10,
                max: 120,
                from: 10,
                to: 60,
                prefix: '',
                postfix: ' 秒',
                grid: true
            });
            console.log('[ToolsForGroups] ✅ 克隆间隔滑块初始化成功');
        }

        // 编辑间隔 - 双滑块模式（最小值和最大值）
        const editInterval = jQuery('#range_edita_tempo', modalContainer);
        console.log('[ToolsForGroups] 🔍 range_edita_tempo 元素:', editInterval.length > 0 ? '找到' : '未找到');
        if (editInterval.length && !editInterval.data('ionRangeSlider')) {
            editInterval.ionRangeSlider({
                type: 'double',
                skin: 'round',
                min: 5,
                max: 60,
                from: 5,
                to: 15,
                prefix: '',
                postfix: ' 秒',
                grid: true
            });
            console.log('[ToolsForGroups] ✅ 编辑间隔滑块初始化成功');
        }
        
        console.log('[ToolsForGroups] 🎚️ 范围滑块初始化完成');
    }

    /**
     * 初始化Selectize组件（带重试机制）
     */
    initializeSelectize() {
        // 检查Selectize是否可用
        if (typeof jQuery === 'undefined' || typeof jQuery.fn.selectize === 'undefined') {
            console.warn('⚠️ Selectize not available');
            return;
        }

        console.log('🔧 初始化Selectize组件...');
        
        // 直接使用异步初始化方法
        this.initializeSelectizeAsync();
    }
    
    /**
     * 异步初始化方法（使用WPPBridgeClient获取群组）
     */
    async initializeSelectizeAsync() {
        console.log('[ToolsForGroups] 🚀 开始异步初始化选择器...');
        
        try {
            // 🔥 异步获取群组数据（使用WPPBridgeClient）
            const groups = await this.getGroupsDataAsync();
            console.log(`[ToolsForGroups] 📊 异步获取到 ${groups.length} 个群组`);
            
            // 初始化编辑群组选择器
            this.initializeEditGroupsSelectize(groups);
            
            // 初始化销毁群组选择器
            this.initializeDestroyGroupsSelectize(groups);
            
            // 初始化管理员选择器（异步方法）
            await this.initializeAdminSelectize();
            
            console.log('✅ Selectize组件异步初始化完成');
            
        } catch (error) {
            console.error('[ToolsForGroups] ❌ 异步初始化失败:', error);
            // 回退到同步方法
            this.initializeSelectizeInternal();
        }
    }
    
    /**
     * 初始化编辑群组选择器 (Selectize版本 - 与消息群发一致)
     */
    initializeEditGroupsSelectize(groups) {
        // 在模态框容器内查找元素
        const modalContainer = document.getElementById('toolsForGroupsDialog');
        const $editGroupSelect = modalContainer ? jQuery('#selectizeeditagrupos', modalContainer) : jQuery('#selectizeeditagrupos');
        if ($editGroupSelect.length === 0) {
            console.warn('[ToolsForGroups] ⚠️ 编辑群组选择器元素不存在');
            return;
        }
        
        console.log('📝 初始化编辑群组选择器（Selectize）...');
        
        let groupOptions = groups;
        if (!groupOptions || groupOptions.length === 0) {
            groupOptions = [{ value: '', text: '⚠️ 没有找到群组，请刷新页面重试' }];
        }
        
        // 销毁旧的实例（如果存在）
        if ($editGroupSelect[0].selectize) {
            console.log('📝 销毁旧的编辑群组选择器实例...');
            $editGroupSelect[0].selectize.destroy();
            this.selectizers.editGroups = null;
        }
        
        // 如果已经初始化过，跳过
        if (this.selectizers.editGroups) {
            console.log('📝 编辑群组选择器已初始化，跳过');
            return;
        }
        
        // 使用与消息群发相同的Selectize配置
        $editGroupSelect.selectize({
            plugins: ['remove_button'],
            delimiter: ',',
            persist: false,
            options: groupOptions,
            labelField: 'text',
            valueField: 'value',
            searchField: 'text',
            maxItems: 40, // 最多选择40个群组编辑
            placeholder: `点击搜索群组... (共 ${groupOptions.length} 个群组)`,
            render: {
                option: function(item, escape) {
                    return '<div class="option-item" style="padding: 8px 12px;">' +
                           '<i class="mdi mdi-account-group" style="margin-right: 8px; color: #666;"></i>' +
                           '<span class="option-text">' + escape(item.text) + '</span>' +
                           '</div>';
                },
                item: function(item, escape) {
                    return '<div class="item" style="background: #e8f4fc; border-color: #b8daef;">' +
                           '<i class="mdi mdi-account-group" style="margin-right: 4px;"></i>' +
                           escape(item.text) +
                           '</div>';
                }
            },
            onFocus: function() {
                this.open();
            },
            openOnFocus: true,
            hideSelected: true,
            duplicates: false,
            dropdownParent: 'body' // 防止下拉框被遮挡
        });
        
        // 保存实例引用
        this.selectizers.editGroups = $editGroupSelect[0].selectize;
        
        // 添加自定义样式
        setTimeout(() => {
            const $wrapper = $editGroupSelect.next('.selectize-control');
            if ($wrapper.length) {
                $wrapper.find('.selectize-input').css({
                    'min-height': '38px',
                    'max-height': '120px',
                    'overflow-y': 'auto'
                });
                $wrapper.find('.selectize-dropdown').css({
                    'max-height': '200px'
                });
            }
        }, 100);
        
        console.log(`✅ 编辑群组选择器已初始化，包含 ${groupOptions.length} 个群组`);
    }
    
    /**
     * 初始化销毁群组选择器 (Selectize版本 - 与消息群发一致)
     */
    initializeDestroyGroupsSelectize(groups) {
        // 在模态框容器内查找元素
        const modalContainer = document.getElementById('toolsForGroupsDialog');
        const $destroySelect = modalContainer ? jQuery('#selectGC', modalContainer) : jQuery('#selectGC');
        if ($destroySelect.length === 0) {
            console.warn('[ToolsForGroups] ⚠️ 销毁群组选择器元素不存在');
            return;
        }
        
        console.log('📝 初始化销毁群组选择器（Selectize）...');
        
        let groupOptions = groups;
        if (!groupOptions || groupOptions.length === 0) {
            groupOptions = [{ value: '', text: '⚠️ 没有找到群组，请刷新页面重试' }];
        }
        
        // 销毁旧的实例（如果存在）
        if ($destroySelect[0].selectize) {
            console.log('📝 销毁旧的销毁群组选择器实例...');
            $destroySelect[0].selectize.destroy();
            this.selectizers.destroyGroups = null;
        }
        
        // 如果已经初始化过，跳过
        if (this.selectizers.destroyGroups) {
            console.log('📝 销毁群组选择器已初始化，跳过');
            return;
        }
        
        // 使用与消息群发相同的Selectize配置
        $destroySelect.selectize({
            plugins: ['remove_button'],
            delimiter: ',',
            persist: false,
            options: groupOptions,
            labelField: 'text',
            valueField: 'value',
            searchField: 'text',
            maxItems: 10, // 最多选择10个群组销毁
            placeholder: `点击搜索群组... (共 ${groupOptions.length} 个群组)`,
            render: {
                option: function(item, escape) {
                    return '<div class="option-item" style="padding: 8px 12px;">' +
                           '<i class="mdi mdi-account-group" style="margin-right: 8px; color: #666;"></i>' +
                           '<span class="option-text">' + escape(item.text) + '</span>' +
                           '</div>';
                },
                item: function(item, escape) {
                    return '<div class="item" style="background: #fee; border-color: #fcc;">' +
                           '<i class="mdi mdi-account-group" style="margin-right: 4px;"></i>' +
                           escape(item.text) +
                           '</div>';
                }
            },
            onFocus: function() {
                this.open();
            },
            openOnFocus: true,
            hideSelected: true,
            duplicates: false,
            dropdownParent: 'body' // 防止下拉框被遮挡
        });
        
        // 保存实例引用
        this.selectizers.destroyGroups = $destroySelect[0].selectize;
        
        // 添加自定义样式
        setTimeout(() => {
            const $wrapper = $destroySelect.next('.selectize-control');
            if ($wrapper.length) {
                $wrapper.find('.selectize-input').css({
                    'min-height': '38px',
                    'max-height': '120px',
                    'overflow-y': 'auto'
                });
                $wrapper.find('.selectize-dropdown').css({
                    'max-height': '200px'
                });
            }
        }, 100);
        
        console.log(`✅ 销毁群组选择器已初始化，包含 ${groupOptions.length} 个群组`);
    }
    
    /**
     * 初始化管理员选择器（异步版本）
     */
    async initializeAdminSelectize() {
        // 在模态框容器内查找元素
        const modalContainer = document.getElementById('toolsForGroupsDialog');
        const adminSelect = modalContainer ? jQuery('#selectadmin', modalContainer) : jQuery('#selectadmin');
        if (adminSelect.length && !this.selectizers.adminContacts) {
            console.log('📝 初始化管理员选择器...');
            
            // 异步获取联系人
            let contacts = await this.getContactsData();
            if (contacts.length === 0) {
                contacts = [{ value: '', text: '⚠️ 没有找到联系人，请刷新页面重试' }];
            }
            
            console.log(`📊 [ToolsForGroups] 获取到 ${contacts.length} 个联系人`);
            
            this.selectizers.adminContacts = adminSelect.selectize({
                maxItems: 20,
                maxOptions: 1000,
                placeholder: `选择要添加为管理员的联系人... (共 ${contacts.length} 个联系人)`,
                plugins: ['remove_button'],
                options: contacts,
                labelField: 'text',
                valueField: 'value',
                searchField: 'text',
                dropdownParent: 'body',
                onInitialize: function() {
                    console.log('✅ 管理员选择器已初始化，包含', contacts.length, '个联系人');
                },
                render: {
                    option: function(item, escape) {
                        return '<div class="option-item" style="padding: 8px 12px;">' +
                               '<i class="mdi mdi-account-circle" style="margin-right: 8px;"></i>' +
                               '<span class="option-text">' + escape(item.text) + '</span>' +
                               '</div>';
                    }
                }
            })[0].selectize;
        }
    }
    
    /**
     * 内部初始化方法（同步版本 - 作为备用）
     */
    initializeSelectizeInternal() {
        console.log('[ToolsForGroups] 使用同步方法初始化选择器（备用）');
        
        // 获取群组数据
        let groups = this.getGroupsData();
        
        // 编辑群组选择器
        this.initializeEditGroupsSelectize(groups);

        // 管理员选择器（异步方法，但在同步上下文中调用）
        this.initializeAdminSelectize().catch(err => {
            console.error('[ToolsForGroups] 管理员选择器初始化失败:', err);
        });

        // 销毁群组选择器
        this.initializeDestroyGroupsSelectize(groups);
        
        console.log('✅ Selectize组件初始化完成（同步）');
    }
    
    /**
     * 获取联系人数据（参考消息群发模块的实现）
     * 使用 ContactExportFix 和 WPPBridgeClient 获取联系人
     * @returns {Promise<Array>} 联系人数组
     */
    async getContactsData() {
        console.log('[ToolsForGroups] 🔍 开始获取联系人数据...');
        
        const nameMap = new Map(); // 按名称去重
        
        // 安全获取属性的辅助函数
        const safeGetProperty = (obj, prop, defaultValue = '') => {
            try {
                if (!obj) return defaultValue;
                const value = obj[prop];
                if (value === undefined || value === null) return defaultValue;
                return value;
            } catch (e) {
                return defaultValue;
            }
        };
        
        // 处理联系人的通用函数
        const processContact = (c, source) => {
            try {
                if (!c || !c.id) return;
                
                // 获取联系人ID
                let chatId = safeGetProperty(c, 'id', '');
                if (typeof chatId === 'object') {
                    chatId = safeGetProperty(chatId, '_serialized', '') || 
                             safeGetProperty(chatId, 'user', '') || 
                             String(chatId);
                }
                chatId = String(chatId);
                
                // 跳过群组
                if (chatId.includes('@g.us')) return;
                
                // 跳过 @lid 格式（参考消息群发模块）
                if (chatId.includes('@lid')) return;
                
                const name = safeGetProperty(c, 'name', '') || 
                             safeGetProperty(c, 'pushname', '') || 
                             safeGetProperty(c, 'formattedName', '') || 
                             safeGetProperty(c, 'displayName', '') ||
                             safeGetProperty(c, 'number', '') || 
                             chatId;
                
                // 按名称去重
                if (!nameMap.has(name)) {
                    nameMap.set(name, {
                        value: chatId,
                        text: name,
                        _source: source
                    });
                }
            } catch (e) {
                // 忽略单个联系人的错误
            }
        };
        
        // 🔥 方法1: 优先使用 ContactExportFix 安全方法（参考消息群发模块）
        if (window.ContactExportFix && typeof window.ContactExportFix.safeGetAllContacts === 'function') {
            try {
                console.log('[ToolsForGroups] 🔄 方法1: ContactExportFix.safeGetAllContacts()...');
                const contacts = await window.ContactExportFix.safeGetAllContacts();
                
                if (contacts && contacts.length > 0) {
                    console.log(`[ToolsForGroups]   ✅ ContactExportFix 返回 ${contacts.length} 个联系人`);
                    contacts.forEach(c => processContact(c, 'ContactExportFix'));
                }
            } catch (error) {
                console.warn('[ToolsForGroups]   - ContactExportFix 方法失败:', error.message);
            }
        }
        
        // 🔥 方法2: 使用 WPPBridgeClient（降级方案）
        if (nameMap.size === 0 && window.WPPBridgeClient) {
            try {
                console.log('[ToolsForGroups] 🔄 方法2: WPPBridgeClient.getAllContacts()...');
                
                // 等待桥接就绪
                if (!window.WPPBridgeClient.isReady) {
                    console.log('[ToolsForGroups]   ⏳ 等待桥接客户端就绪...');
                    const maxWaitTime = 3000;
                    const startTime = Date.now();
                    
                    while (!window.WPPBridgeClient.isReady && (Date.now() - startTime < maxWaitTime)) {
                        await new Promise(resolve => setTimeout(resolve, 100));
                    }
                    
                    if (!window.WPPBridgeClient.isReady) {
                        throw new Error('桥接客户端等待超时');
                    }
                }
                
                const contacts = await window.WPPBridgeClient.getAllContacts();
                
                if (Array.isArray(contacts) && contacts.length > 0) {
                    console.log(`[ToolsForGroups]   ✅ WPPBridgeClient 返回 ${contacts.length} 个联系人`);
                    contacts.forEach(c => processContact(c, 'WPPBridgeClient'));
                }
            } catch (error) {
                console.warn('[ToolsForGroups]   - WPPBridgeClient 方法失败:', error.message);
            }
        }
        
        // 🔥 方法3: 使用原生 WA-JS（如果前面都失败）
        if (nameMap.size === 0 && typeof WPP !== 'undefined' && WPP.contact) {
            try {
                console.log('[ToolsForGroups] 🔄 方法3: WPP.contact.list()...');
                
                let contacts = [];
                if (typeof WPP.contact.list === 'function') {
                    contacts = WPP.contact.list();
                } else if (typeof WPP.contact.getAll === 'function') {
                    contacts = WPP.contact.getAll();
                }
                
                if (contacts && contacts.length > 0) {
                    console.log(`[ToolsForGroups]   ✅ WPP.contact 返回 ${contacts.length} 个联系人`);
                    contacts.forEach(c => processContact(c, 'WPP'));
                }
            } catch (error) {
                console.warn('[ToolsForGroups]   - WPP.contact 方法失败:', error.message);
            }
        }
        
        // 🔥 方法4: 从 Store.Chat 获取（如果前面都失败）
        if (nameMap.size === 0 && window.Store && window.Store.Chat) {
            try {
                console.log('[ToolsForGroups] 🔄 方法4: Store.Chat...');
                const chats = window.Store.Chat.getModelsArray?.() ||
                             Object.values(window.Store.Chat._models || {});
                
                if (chats && chats.length > 0) {
                    console.log(`[ToolsForGroups]   ✅ Store.Chat 返回 ${chats.length} 个聊天`);
                    chats.forEach(c => {
                        const chatId = safeGetProperty(c.id, '_serialized', '') || safeGetProperty(c, 'id', '');
                        if (!String(chatId).includes('@g.us')) {
                            processContact({
                                id: chatId,
                                name: safeGetProperty(c, 'name', '') || 
                                      safeGetProperty(c, 'formattedTitle', ''),
                                pushname: safeGetProperty(c, 'pushname', '')
                            }, 'Store.Chat');
                        }
                    });
                }
            } catch (error) {
                console.warn('[ToolsForGroups]   - Store.Chat 方法失败:', error.message);
            }
        }
        
        const contacts = Array.from(nameMap.values());
        
        // 统计
        let cusCount = 0, lidCount = 0;
        nameMap.forEach(v => {
            if (v.value.includes('@c.us')) cusCount++;
            else if (v.value.includes('@lid')) lidCount++;
        });
        
        console.log(`[ToolsForGroups] ✅ 最终获取 ${contacts.length} 个联系人`);
        console.log(`[ToolsForGroups] 📊 ID格式: @c.us=${cusCount}, @lid=${lidCount}`);
        
        if (contacts.length === 0) {
            console.warn('[ToolsForGroups] ⚠️ 未找到任何联系人！');
            console.warn('[ToolsForGroups] 可能的原因:');
            console.warn('[ToolsForGroups]   1. ContactExportFix 未初始化');
            console.warn('[ToolsForGroups]   2. WPPBridgeClient 未初始化');
            console.warn('[ToolsForGroups]   3. WhatsApp 未完全加载');
        }
        
        return contacts;
    }
    
    /**
     * 获取群组数据（同步版本 - 备用）
     * @returns {Array} 群组数组
     */
    getGroupsData() {
        // 如果有缓存，返回缓存
        if (this.groupsCache && (Date.now() - this.groupsCache.timestamp < 5000)) {
            return this.groupsCache.data;
        }
        
        console.log('[ToolsForGroups] 🔍 同步获取群组数据...');
        const groupsMap = new Map();
        
        // 尝试从 WUPE 获取
        if (window.WUPE && window.WUPE.wa && typeof window.WUPE.wa.allGroups === 'function') {
            try {
                const allGroups = window.WUPE.wa.allGroups();
                allGroups.forEach((g) => {
                    if (!g || !g.id) return;
                    let chatId = g.id;
                    if (typeof chatId === 'object') chatId = chatId._serialized || chatId;
                    chatId = String(chatId);
                    if (chatId.includes('@g.us') && !groupsMap.has(chatId)) {
                        groupsMap.set(chatId, { value: chatId, text: g.name || g.subject || chatId });
                    }
                });
            } catch (e) { console.warn('[ToolsForGroups] WUPE获取群组失败:', e); }
        }
        
        return Array.from(groupsMap.values());
    }
    
    /**
     * 获取群组数据（异步版本 - 使用WPPBridgeClient，参考消息群发模块）
     * @returns {Promise<Array>} 群组数组
     */
    async getGroupsDataAsync() {
        console.log('[ToolsForGroups] ========================================');
        console.log('[ToolsForGroups] 🚀 开始获取群组列表（异步）');
        console.log('[ToolsForGroups] ========================================');
        
        // 🛡️ 上下文隔离：检测是否已经在执行中
        if (window._toolsForGroupsGetGroupsInProgress) {
            console.warn('[ToolsForGroups] getGroupsDataAsync 已在执行中，跳过重复调用');
            return this.groupsCache ? this.groupsCache.data : [];
        }
        
        // 如果有缓存且在5秒内，直接返回缓存
        if (this.groupsCache && (Date.now() - this.groupsCache.timestamp < 5000)) {
            console.log('[ToolsForGroups] ✅ 使用缓存的群组数据，共', this.groupsCache.data.length, '个群组');
            return this.groupsCache.data;
        }
        
        // 设置执行标志
        window._toolsForGroupsGetGroupsInProgress = true;
        
        try {
            const groupsMap = new Map();
            
            // 🔥 方法1: 使用 WPPBridgeClient（参考消息群发模块）
            console.log('[ToolsForGroups] 📊 检测桥接客户端可用性:');
            console.log('[ToolsForGroups]   - window.WPPBridgeClient 存在:', !!window.WPPBridgeClient);
            console.log('[ToolsForGroups]   - window.WPPBridgeClient.isReady:', window.WPPBridgeClient?.isReady);
            
            if (window.WPPBridgeClient) {
                try {
                    // 等待桥接客户端就绪
                    if (!window.WPPBridgeClient.isReady) {
                        console.log('[ToolsForGroups] ⏳ 等待桥接客户端就绪...');
                        await new Promise((resolve, reject) => {
                            const timeout = setTimeout(() => {
                                reject(new Error('桥接客户端就绪超时'));
                            }, 5000);
                            
                            const checkReady = () => {
                                if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                                    clearTimeout(timeout);
                                    resolve();
                                } else {
                                    setTimeout(checkReady, 100);
                                }
                            };
                            
                            document.addEventListener('wppBridgeClientReady', () => {
                                clearTimeout(timeout);
                                resolve();
                            }, { once: true });
                            
                            checkReady();
                        });
                    }
                    
                    console.log('[ToolsForGroups] 🚀 使用 WPPBridgeClient.getAllGroups() 获取群组...');
                    const groups = await window.WPPBridgeClient.getAllGroups();
                    
                    if (Array.isArray(groups) && groups.length > 0) {
                        console.log('[ToolsForGroups] ✅ WPPBridgeClient.getAllGroups() 返回:', groups.length, '个群组');
                        
                        groups.forEach((g, idx) => {
                            try {
                                if (!g || !g.id) return;
                                
                                // 🔧 修复：优先使用 group_id 字段（已经是完整的 @g.us 格式）
                                let chatId = '';
                                
                                // 方法1: 使用 group_id（wpp-bridge 返回的完整ID）
                                if (g.group_id && typeof g.group_id === 'string') {
                                    chatId = g.group_id;
                                }
                                // 方法2: 使用 id._serialized
                                else if (g.id && typeof g.id === 'object' && g.id._serialized) {
                                    chatId = g.id._serialized;
                                }
                                // 方法3: 使用 id 字符串
                                else if (typeof g.id === 'string') {
                                    chatId = g.id;
                                }
                                // 方法4: 从 id 对象构建
                                else if (g.id && g.id.user && g.id.server) {
                                    chatId = `${g.id.user}@${g.id.server}`;
                                }
                                
                                chatId = String(chatId);
                                
                                // 🔧 修复：如果 chatId 不包含 @g.us，尝试补全
                                if (chatId && !chatId.includes('@')) {
                                    chatId = `${chatId}@g.us`;
                                }
                                
                                if (!chatId || !chatId.includes('@g.us')) {
                                    console.warn(`[ToolsForGroups] ⚠️ 跳过无效群组ID: ${chatId}`);
                                    return;
                                }

                                const nameFromName = this.safeGetProperty(g, 'name', '');
                                const nameFromSubject = this.safeGetProperty(g, 'subject', '');
                                const name = nameFromName || nameFromSubject || 'Unknown Group';

                                if (idx < 3) {
                                    console.log(`[ToolsForGroups] ✅ 群组 ${idx + 1}: ${name} (${chatId})`);
                                }

                                if (!groupsMap.has(chatId)) {
                                    groupsMap.set(chatId, { value: chatId, text: name });
                                }
                            } catch (e) {
                                console.warn('[ToolsForGroups] 处理群组时出错:', e.message);
                            }
                        });
                        
                        console.log('[ToolsForGroups] ✅ WPPBridgeClient 群组处理完成，共', groupsMap.size, '个');
                    }
                } catch (error) {
                    console.warn('[ToolsForGroups] WPPBridgeClient 获取群组失败:', error);
                }
            }
            
            // 🔧 方法2: 从 Store.Chat 获取（如果WPPBridgeClient失败）
            if (groupsMap.size === 0 && window.Store && window.Store.Chat) {
                try {
                    const chats = window.Store.Chat.getModelsArray?.() || 
                                 Object.values(window.Store.Chat._models || {});
                    
                    console.log('[ToolsForGroups] 🔍 从 Store.Chat 获取到', chats.length, '个聊天');
                    
                    chats.forEach(c => {
                        try {
                            if (!c || !c.id) return;
                            
                            let chatId = this.safeGetProperty(c.id, '_serialized', '') || this.safeGetProperty(c, 'id', '');
                            if (typeof chatId === 'object') chatId = this.safeGetProperty(chatId, '_serialized', '') || String(chatId);
                            chatId = String(chatId);
                            
                            if (chatId.includes('@g.us') && !groupsMap.has(chatId)) {
                                const name = this.safeGetProperty(c, 'name', '') || 
                                           this.safeGetProperty(c, 'formattedTitle', '') || 
                                           this.safeGetProperty(c, 'subject', '') || chatId;
                                groupsMap.set(chatId, { value: chatId, text: name });
                            }
                        } catch (e) { }
                    });
                    
                    console.log('[ToolsForGroups] ✅ Store.Chat 群组处理完成，共', groupsMap.size, '个');
                } catch (error) {
                    console.warn('[ToolsForGroups] 从Store.Chat获取群组失败:', error);
                }
            }
            
            // 🔧 方法3: 从 WUPE 获取（最后的备用方案）
            if (groupsMap.size === 0 && window.WUPE && window.WUPE.wa && typeof window.WUPE.wa.allGroups === 'function') {
                try {
                    const allGroups = window.WUPE.wa.allGroups();
                    console.log('[ToolsForGroups] 🔍 从 WUPE 获取到', allGroups.length, '个群组');
                    
                    allGroups.forEach(g => {
                        try {
                            if (!g || !g.id) return;
                            let chatId = this.safeGetProperty(g, 'id', '');
                            if (typeof chatId === 'object') chatId = this.safeGetProperty(chatId, '_serialized', '') || String(chatId);
                            chatId = String(chatId);
                            
                            if (chatId.includes('@g.us') && !groupsMap.has(chatId)) {
                                const name = this.safeGetProperty(g, 'name', '') || 
                                           this.safeGetProperty(g, 'subject', '') || chatId;
                                groupsMap.set(chatId, { value: chatId, text: name });
                            }
                        } catch (e) { }
                    });
                    
                    console.log('[ToolsForGroups] ✅ WUPE 群组处理完成，共', groupsMap.size, '个');
                } catch (error) {
                    console.warn('[ToolsForGroups] 从WUPE获取群组失败:', error);
                }
            }
            
            const groups = Array.from(groupsMap.values());
            
            // 缓存结果
            this.groupsCache = { data: groups, timestamp: Date.now() };
            
            if (groups.length === 0) {
                console.warn('[ToolsForGroups] ⚠️ 未找到任何群组！');
            } else {
                console.log('[ToolsForGroups] ✅ 最终获取到', groups.length, '个群组');
            }
            
            return groups;
            
        } finally {
            window._toolsForGroupsGetGroupsInProgress = false;
        }
    }

    /**
     * 加载群组到选择器（使用 WUPE 桥接 - 兼容备用方法）
     */
    async loadGroupsForSelect(selectize, retryCount = 0) {
        if (!selectize) {
            console.error('❌ loadGroupsForSelect: selectize is null');
            return;
        }

        try {
            console.log('🔄 开始加载群组到选择器...（尝试 ' + (retryCount + 1) + '/3）');
            selectize.clearOptions();
            
            // ✅ 正确方法: 使用 WUPE 桥接对象
            await this.loadGroupsFromWUPE(selectize);
            
        } catch (error) {
            console.error('❌ Failed to load groups:', error);
            
            // 重试
            if (retryCount < 2) {
                console.warn('⚠️ 1秒后重试...');
                setTimeout(() => {
                    this.loadGroupsForSelect(selectize, retryCount + 1);
                }, 1000);
            }
        }
    }
    
    /**
     * 从 WUPE 加载群组（备用方法）
     */
    async loadGroupsFromWUPE(selectize) {
        try {
            if (typeof WUPE === 'undefined' || !WUPE.wa || typeof WUPE.wa.allGroups !== 'function') {
                console.error('❌ WUPE.wa.allGroups 不可用');
                selectize.addOption({
                    value: '',
                    text: '⚠️ 未找到群组，请刷新页面重试'
                });
                return;
            }
            
            console.log('🔄 使用 WUPE.wa.allGroups() 加载群组...');
            const groups = WUPE.wa.allGroups();
            console.log(`📊 WUPE 找到 ${groups.length} 个群组`);
            
            let addedCount = 0;
            groups.forEach(group => {
                try {
                    let groupId = group.id;
                    if (typeof groupId === 'object') {
                        groupId = groupId._serialized || groupId;
                    }
                    groupId = String(groupId);
                    
                    const groupName = group.name || group.subject || groupId;
                    
                    selectize.addOption({
                        value: groupId,
                        text: groupName
                    });
                    
                    addedCount++;
                } catch (e) {
                    console.warn('⚠️ 添加群组选项失败:', e);
                }
            });
            
            selectize.refreshOptions(false);
            console.log(`✅ WUPE方法成功添加 ${addedCount} 个群组到选择器`);
            
            if (addedCount === 0) {
                selectize.addOption({
                    value: '',
                    text: '⚠️ 未找到群组，请刷新页面重试'
                });
            }
        } catch (error) {
            console.error('❌ WUPE 加载群组失败:', error);
            selectize.addOption({
                value: '',
                text: '⚠️ 加载群组失败，请刷新页面重试'
            });
        }
    }

    /**
     * 加载联系人到选择器（使用多种方法）
     */
    async loadContactsForSelect(selectize) {
        if (!selectize) {
            console.error('❌ loadContactsForSelect: selectize is null');
            return;
        }

        try {
            console.log('🔄 开始加载联系人到选择器...');
            selectize.clearOptions();
            
            // 使用 getContactsData 获取联系人（异步方法）
            const contacts = await this.getContactsData();
            console.log(`📊 获取到 ${contacts.length} 个联系人`);
            
            let addedCount = 0;
            contacts.forEach(contact => {
                try {
                    selectize.addOption({
                        value: contact.value,
                        text: contact.text
                    });
                    addedCount++;
                } catch (e) {
                    console.warn('⚠️ 添加联系人选项失败:', e);
                }
            });
            
            selectize.refreshOptions(false);
            console.log(`✅ 成功添加 ${addedCount} 个联系人到选择器`);
            
            if (addedCount === 0) {
                selectize.addOption({
                    value: '',
                    text: '⚠️ 未找到联系人，请刷新页面重试'
                });
            }
        } catch (error) {
            console.error('❌ Failed to load contacts:', error);
            selectize.addOption({
                value: '',
                text: '⚠️ 加载联系人失败，请刷新页面重试'
            });
        }
    }

    /**
     * 绑定按钮事件
     */
    bindButtonEvents() {
        // 群组选项：保存按钮
        const saveGroupOptionsBtn = document.getElementById('saveGroupOptions');
        if (saveGroupOptionsBtn) {
            console.log('[ToolsForGroups] 🔧 绑定保存按钮事件...');
            
            // 移除可能存在的旧事件监听器
            if (this.saveGroupOptionsHandler) {
                saveGroupOptionsBtn.removeEventListener('click', this.saveGroupOptionsHandler);
            }
            
            // 创建绑定的事件处理器
            this.saveGroupOptionsHandler = (e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('[ToolsForGroups] 🖱️ 保存按钮被点击');
                this.saveGroupOptions();
            };
            
            // 绑定新的事件监听器
            saveGroupOptionsBtn.addEventListener('click', this.saveGroupOptionsHandler);
            
            // 🔧 修复：确保按钮初始状态正确
            // 如果有未保存的更改，立即启用按钮
            if (this.hasUnsavedChanges) {
                saveGroupOptionsBtn.disabled = false;
                saveGroupOptionsBtn.classList.remove('btn-secondary');
                saveGroupOptionsBtn.classList.add('btn-primary');
            }
            
            console.log('[ToolsForGroups] ✅ 保存按钮事件绑定成功');
        } else {
            console.warn('[ToolsForGroups] ⚠️ 保存按钮元素未找到');
        }

        // 群组选项：重置按钮
        const resetGroupOptionsBtn = document.getElementById('resetGroupOptions');
        if (resetGroupOptionsBtn) {
            resetGroupOptionsBtn.addEventListener('click', () => this.resetGroupOptions());
        }

        // 自动加入开始按钮
        const startJoinBtn = document.getElementById('start-join-groups');
        if (startJoinBtn) {
            startJoinBtn.addEventListener('click', () => this.startJoiningGroups());
        }

        // 克隆开始按钮
        const startCloneBtn = document.getElementById('start-clone-group');
        if (startCloneBtn) {
            startCloneBtn.addEventListener('click', () => this.startCloningGroups());
        }

        // 编辑开始按钮
        const startEditBtn = document.getElementById('start-edit-groups');
        if (startEditBtn) {
            startEditBtn.addEventListener('click', () => this.startEditingGroups());
        }

        // 销毁开始按钮
        const startDestroyBtn = document.getElementById('start-destroy-groups');
        if (startDestroyBtn) {
            startDestroyBtn.addEventListener('click', () => this.startDestroyingGroups());
        }

        // 编辑选项的显示/隐藏
        this.bindEditOptionsToggle();

        // 信息按钮
        this.bindInfoButtons();
    }

    /**
     * 绑定编辑选项的显示/隐藏
     */
    bindEditOptionsToggle() {
        console.log('🔧 [ToolsForGroups] 绑定编辑选项切换事件...');
        
        const editOptions = [
            'settings-titulo',
            'settings-descricao',
            'settings-imagem',
            'settings-admin'
        ];

        editOptions.forEach(checkId => {
            const checkbox = document.getElementById(checkId);
            if (checkbox) {
                console.log(`  - 找到开关: ${checkId}`);
                
                checkbox.addEventListener('change', () => {
                    // 查找最近的 custom-switch 容器
                    const container = checkbox.closest('.edit-option-switch');
                    if (!container) {
                        console.warn(`⚠️ 未找到容器: ${checkId}`);
                        return;
                    }
                    
                    // 使用新的 class 查找内容区域
                    const contentDiv = container.querySelector('.edit-option-content');
                    if (contentDiv) {
                        contentDiv.style.display = checkbox.checked ? 'block' : 'none';
                        console.log(`  ✅ ${checkId}: ${checkbox.checked ? '显示' : '隐藏'}`);
                    } else {
                        console.warn(`⚠️ 未找到内容区域: ${checkId}`);
                    }
                });
                
                // 初始化状态：确保未选中的选项隐藏
                if (!checkbox.checked) {
                    const container = checkbox.closest('.edit-option-switch');
                    if (container) {
                        const contentDiv = container.querySelector('.edit-option-content');
                        if (contentDiv) {
                            contentDiv.style.display = 'none';
                        }
                    }
                }
            } else {
                console.warn(`⚠️ 未找到开关元素: ${checkId}`);
            }
        });
        
        console.log('✅ [ToolsForGroups] 编辑选项切换事件绑定完成');
    }

    /**
     * 绑定信息按钮
     */
    bindInfoButtons() {
        // 帮助图片配置 - 使用图片展示帮助信息
        const infoImages = {
            'infoban': ['img/ban1.png', 'img/ban2.png'],
            'infoadm': ['img/adm1.png', 'img/adm2.png'],
            'infodeadm': ['img/deadm1.png', 'img/deadm2.png'],
            'infog': ['img/infog1.png', 'img/infog2.png'],
            'infotagall': ['img/tagall1.png', 'img/tagall2.png']
        };
        
        // 文字帮助配置 - 没有图片的使用文字
        const infoTexts = {
            'infoentragrupos': '批量加入群组的时间间隔，建议30秒以上避免被封号',
            'infoclonargrupo': '此功能将创建一个与原群组相同的新群组（标题、描述、图片）',
            'infoclonatempo': '克隆群组的时间间隔，建议60秒以上',
            'infoeditagrupo': '批量编辑群组设置。选择要修改的选项并应用到所有选定的群组',
            'infoeditgrupo': '编辑群组的时间间隔，建议15秒以上',
            'infodestroigrupo': '此功能将永久删除选定的群组。此操作无法撤销！强烈建议每天最多销毁3个群组'
        };

        // 绑定图片帮助按钮 - 使用自定义弹窗
        Object.keys(infoImages).forEach(id => {
            const btn = document.getElementById(id);
            if (btn) {
                // 🔧 先移除之前的事件监听器，防止重复绑定
                const newBtn = btn.cloneNode(true);
                btn.parentNode.replaceChild(newBtn, btn);
                
                newBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    
                    const images = infoImages[id];
                    // 构建图片HTML
                    const imagesHtml = images.map(img => 
                        `<img src="${chrome.runtime.getURL(img)}" style="max-width: 100%; margin: 10px 0; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">`
                    ).join('');
                    
                    // 使用自定义弹窗替代 Swal
                    this.showImagePopup('使用说明', imagesHtml);
                });
            }
        });
        
        // 绑定文字帮助按钮
        Object.keys(infoTexts).forEach(id => {
            const btn = document.getElementById(id);
            if (btn) {
                // 🔧 先移除之前的事件监听器，防止重复绑定
                const newBtn = btn.cloneNode(true);
                btn.parentNode.replaceChild(newBtn, btn);
                
                newBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (typeof Swal !== 'undefined') {
                        Swal.fire({
                            title: '帮助',
                            text: infoTexts[id],
                            icon: 'info',
                            showCloseButton: true,
                            confirmButtonText: '关闭',
                            didOpen: () => {
                                const swalContainer = document.querySelector('.swal2-container');
                                if (swalContainer) {
                                    swalContainer.style.zIndex = '9999999';
                                }
                            }
                        });
                    } else {
                        alert(infoTexts[id]);
                    }
                });
            }
        });
    }



    /**
     * 显示图片弹窗 - 自定义简单弹窗
     */
    showImagePopup(title, imagesHtml) {
        // 移除已存在的弹窗
        const existingPopup = document.getElementById('tfgImagePopup');
        if (existingPopup) {
            existingPopup.remove();
        }
        
        // 创建弹窗
        const popup = document.createElement('div');
        popup.id = 'tfgImagePopup';
        popup.innerHTML = `
            <div style="
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0, 0, 0, 0.7);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 99999999;
                padding: 20px;
            ">
                <div style="
                    background: #fff;
                    border-radius: 12px;
                    max-width: 600px;
                    max-height: 80vh;
                    overflow-y: auto;
                    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
                ">
                    <div style="
                        padding: 16px 20px;
                        border-bottom: 1px solid #e9ecef;
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                    ">
                        <h3 style="margin: 0; font-size: 18px; color: #333;">${title}</h3>
                        <button id="tfgImagePopupClose" style="
                            background: none;
                            border: none;
                            font-size: 24px;
                            color: #666;
                            cursor: pointer;
                            padding: 0;
                            line-height: 1;
                        ">&times;</button>
                    </div>
                    <div style="padding: 20px; text-align: center;">
                        ${imagesHtml}
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(popup);
        
        // 绑定关闭事件
        const closeBtn = document.getElementById('tfgImagePopupClose');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                popup.remove();
            });
        }
        
        // 点击遮罩层关闭
        popup.firstElementChild.addEventListener('click', (e) => {
            if (e.target === popup.firstElementChild) {
                popup.remove();
            }
        });
    }

    /**
     * 清理资源
     */
    cleanup() {
        console.log('[ToolsForGroups] 🧹 开始清理资源...');
        
        // 清理selectize实例
        Object.values(this.selectizers).forEach(selectize => {
            if (selectize && selectize.destroy) {
                try {
                    selectize.destroy();
                } catch (e) {
                    console.warn('[ToolsForGroups] 清理selectize失败:', e);
                }
            }
        });
        
        this.selectizers = {
            editGroups: null,
            adminContacts: null,
            destroyGroups: null
        };
        
        // 停止所有进行中的操作
        this.stopJoiningGroups();
        this.stopCloningGroups();
        this.stopEditingGroups();
        
        // 移除自定义模态框
        const modalOverlay = document.getElementById('toolsForGroupsModalOverlay');
        if (modalOverlay) {
            modalOverlay.remove();
            console.log('[ToolsForGroups] ✅ 模态框已移除');
        }
        
        this.currentModal = null;
        console.log('[ToolsForGroups] ✅ 资源清理完成');
    }

    /**
     * 开始自动加入群组
     */
    async startJoiningGroups() {
        const textarea = document.getElementById('textarea23');
        if (!textarea || !textarea.value.trim()) {
            if (typeof toastr !== 'undefined') {
                toastr.error('请输入群组链接');
            }
            return;
        }

        const links = textarea.value.split('\n').filter(l => l.trim());
        if (links.length === 0) {
            if (typeof toastr !== 'undefined') {
                toastr.error('没有有效的群组链接');
            }
            return;
        }

        this.operations.joiningGroups = true;
        
        // 显示进度界面
        document.getElementById('corpoautoentra').style.display = 'none';
        document.getElementById('entrando').style.display = 'block';

        // 开始加入群组
        await this.processJoinGroups(links);
    }

    /**
     * 处理加入群组
     */
    async processJoinGroups(links) {
        const progressBar = document.getElementById('myBar');
        const statusDiv = document.getElementById('entrou');
        const totalLinks = links.length;
        let processed = 0;

        for (let i = 0; i < totalLinks && this.operations.joiningGroups; i++) {
            const link = links[i].trim();
            
            try {
                statusDiv.textContent = `正在加入群组 ${i + 1}/${totalLinks}...`;
                
                // 提取群组邀请码
                const inviteCode = link.split('/').pop();
                
                // 调用WhatsApp API加入群组
                if (typeof WUPE !== 'undefined' && WUPE.wa) {
                    await WUPE.wa.acceptGroupInvite(inviteCode);
                    console.log(`✅ Joined group: ${inviteCode}`);
                }
                
                processed++;
                const progress = (processed / totalLinks) * 100;
                progressBar.style.width = progress + '%';
                progressBar.setAttribute('aria-valuenow', progress);
                
                // 间隔时间 - 从双滑块获取最小值和最大值，随机选择
                const delay = this.getRandomIntervalFromSlider('range_05', 25, 60);
                console.log(`[ToolsForGroups] ⏱️ 等待 ${delay} 秒后加入下一个群组...`);
                await this.sleep(delay * 1000);
                
            } catch (error) {
                console.error(`❌ Failed to join group ${i + 1}:`, error);
                statusDiv.textContent = `群组 ${i + 1} 加入失败: ${error.message}`;
                await this.sleep(2000);
            }
        }

        // 完成
        if (this.operations.joiningGroups) {
            statusDiv.textContent = `✅ 完成！成功加入 ${processed}/${totalLinks} 个群组`;
            if (typeof toastr !== 'undefined') {
                toastr.success(`成功加入 ${processed}/${totalLinks} 个群组`);
            }
        }

        // 重置状态和恢复UI
        this.operations.joiningGroups = false;
        
        // 恢复界面显示
        const corpoEntra = document.getElementById('corpoautoentra');
        const entrando = document.getElementById('entrando');
        
        if (corpoEntra) corpoEntra.style.display = 'block';
        if (entrando) entrando.style.display = 'none';
        
        // 重置进度条
        if (progressBar) {
            progressBar.style.width = '0%';
            progressBar.setAttribute('aria-valuenow', '0');
        }
        
        console.log('[ToolsForGroups] ✅ UI已恢复到加入表单');
    }

    /**
     * 停止加入群组
     */
    stopJoiningGroups() {
        this.operations.joiningGroups = false;
        document.getElementById('corpoautoentra').style.display = 'block';
        document.getElementById('entrando').style.display = 'none';
        console.log('⏹️ Stopped joining groups');
    }

    /**
     * 开始克隆群组
     */
    async startCloningGroups() {
        console.log('[ToolsForGroups] 🚀 开始克隆群组流程...');
        
        // 1. 验证输入
        const linkInput = document.getElementById('link-clonar');
        if (!linkInput || !linkInput.value.trim()) {
            console.error('[ToolsForGroups] ❌ 群组链接为空');
            if (typeof toastr !== 'undefined') {
                toastr.error('请输入要克隆的群组链接');
            }
            return;
        }

        const link = linkInput.value.trim();
        const count = parseInt(document.getElementById('range_clone')?.value || '1');
        
        console.log('[ToolsForGroups] 📋 克隆参数:');
        console.log('[ToolsForGroups]   - 群组链接:', link);
        console.log('[ToolsForGroups]   - 克隆数量:', count);
        
        // 2. 验证链接格式
        if (!link.includes('chat.whatsapp.com')) {
            console.error('[ToolsForGroups] ❌ 无效的群组链接');
            if (typeof toastr !== 'undefined') {
                toastr.error('请输入有效的WhatsApp群组链接');
            }
            return;
        }
        
        // 3. 检查是否已在克隆中
        if (this.operations.cloningGroups) {
            console.warn('[ToolsForGroups] ⚠️ 已经在克隆群组中');
            if (typeof toastr !== 'undefined') {
                toastr.warning('正在克隆群组，请等待完成');
            }
            return;
        }

        // 4. 切换UI状态
        this.operations.cloningGroups = true;
        
        const corpoDiv = document.getElementById('corpoautoclona');
        const clonandoDiv = document.getElementById('clonando');
        
        if (corpoDiv) corpoDiv.style.display = 'none';
        if (clonandoDiv) clonandoDiv.style.display = 'block';
        
        console.log('[ToolsForGroups] ✅ UI已切换到克隆模式');

        // 5. 执行克隆
        try {
            await this.processCloneGroups(link, count);
        } catch (error) {
            console.error('[ToolsForGroups] ❌ 克隆流程失败:', error);
            this.stopCloningGroups();
        }
    }

    /**
     * 处理克隆群组 - 使用 CloneGroupCore 模块
     */
    async processCloneGroups(originalLink, count) {
        console.log('[ToolsForGroups] 📦 开始处理克隆群组...');
        console.log('[ToolsForGroups]   - 原始链接:', originalLink);
        console.log('[ToolsForGroups]   - 克隆数量:', count);
        
        // 获取DOM元素
        const progressBar = document.getElementById('myB4r');
        const statusDiv = document.getElementById('entrou');
        const cloneStatusDiv = document.getElementById('cloneStatus');
        
        // 验证DOM元素
        if (!progressBar) {
            console.error('[ToolsForGroups] ❌ 进度条元素未找到');
        }
        if (!statusDiv) {
            console.error('[ToolsForGroups] ❌ 状态显示元素未找到');
        }

        try {
            // 检查 CloneGroupCore 是否可用
            if (!window.CloneGroupCore) {
                throw new Error('CloneGroupCore 模块未加载');
            }

            // 获取延迟时间（使用滑块API）
            const timeRange = this.getSliderValue('range_clona_tempo');
            console.log('[ToolsForGroups] ⏱️ 时间范围:', timeRange);

            // 进度回调
            const onProgress = (progress) => {
                console.log('[ToolsForGroups] 📊 进度更新:', progress);
                
                // 更新进度条
                const percent = (progress.current / progress.total) * 100;
                this.updateProgress(progressBar, percent);
                
                // 更新状态显示
                this.updateStatus(statusDiv, progress.message);
                
                // 更新详细状态
                if (cloneStatusDiv) {
                    let statusHtml = `<div style="margin-bottom: 8px;">${progress.message}</div>`;
                    if (progress.step) {
                        statusHtml += `<div style="color: #6c757d; font-size: 12px;">步骤: ${progress.step}</div>`;
                    }
                    cloneStatusDiv.innerHTML = statusHtml;
                }
            };

            // 调用 CloneGroupCore 执行克隆
            this.updateStatus(statusDiv, '🔍 正在获取群组信息...');
            
            const results = await window.CloneGroupCore.cloneGroups(
                originalLink,
                count,
                timeRange,
                onProgress
            );

            // 统计结果
            const cloned = results.filter(r => r.success).length;
            const failed = results.filter(r => !r.success).length;

            console.log('[ToolsForGroups] 🎉 克隆流程完成');
            console.log('[ToolsForGroups]   - 成功:', cloned);
            console.log('[ToolsForGroups]   - 失败:', failed);
            
            if (cloned > 0) {
                this.updateStatus(statusDiv, `✅ 完成！成功克隆 ${cloned}/${count} 个群组`);
                if (typeof toastr !== 'undefined') {
                    toastr.success(`成功克隆 ${cloned} 个群组`);
                }
            } else {
                this.updateStatus(statusDiv, `❌ 克隆失败，所有群组都未能创建`);
                if (typeof toastr !== 'undefined') {
                    toastr.error('克隆群组失败');
                }
            }
            
        } catch (error) {
            console.error('[ToolsForGroups] ❌ 克隆流程异常:', error);
            this.updateStatus(statusDiv, `❌ 克隆失败: ${error.message}`);
            if (typeof toastr !== 'undefined') {
                toastr.error('克隆群组失败: ' + error.message);
            }
        } finally {
            // 重置状态
            this.operations.cloningGroups = false;
            console.log('[ToolsForGroups] 🔄 克隆状态已重置');
            
            // 恢复界面显示
            const corpoClona = document.getElementById('corpoautoclona');
            const clonando = document.getElementById('clonando');
            
            if (corpoClona) corpoClona.style.display = 'block';
            if (clonando) clonando.style.display = 'none';
            
            // 重置进度条
            if (progressBar) {
                progressBar.style.width = '0%';
                progressBar.setAttribute('aria-valuenow', '0');
            }
            
            // 清空详细状态
            if (cloneStatusDiv) {
                cloneStatusDiv.innerHTML = '';
            }
            
            console.log('[ToolsForGroups] ✅ UI已恢复到克隆表单');
        }
    }
    
    /**
     * 更新状态显示
     */
    updateStatus(element, message) {
        if (element) {
            element.textContent = message;
            console.log('[ToolsForGroups] 📝 状态:', message);
        }
    }
    
    /**
     * 更新进度条
     */
    updateProgress(element, percentage) {
        if (element) {
            const percent = Math.min(100, Math.max(0, percentage));
            element.style.width = percent + '%';
            element.setAttribute('aria-valuenow', percent);
        }
    }

    /**
     * 停止克隆群组
     */
    stopCloningGroups() {
        this.operations.cloningGroups = false;
        
        // 调用 CloneGroupCore 停止克隆
        if (window.CloneGroupCore?.stopCloning) {
            window.CloneGroupCore.stopCloning();
        }
        
        document.getElementById('corpoautoclona').style.display = 'block';
        document.getElementById('clonando').style.display = 'none';
        
        // 清空状态显示
        const cloneStatusDiv = document.getElementById('cloneStatus');
        if (cloneStatusDiv) {
            cloneStatusDiv.innerHTML = '';
        }
        
        console.log('⏹️ Stopped cloning groups');
    }

    /**
     * 开始编辑群组
     */
    async startEditingGroups() {
        const selectize = this.selectizers.editGroups;
        if (!selectize || selectize.items.length === 0) {
            if (typeof toastr !== 'undefined') {
                toastr.error('请选择要编辑的群组');
            }
            return;
        }

        this.operations.editingGroups = true;
        
        // 显示进度界面
        document.getElementById('corpoautoedit').style.display = 'none';
        document.getElementById('editando').style.display = 'block';

        const groupIds = selectize.items;
        await this.processEditGroups(groupIds);
    }

    /**
     * 处理编辑群组
     */
    async processEditGroups(groupIds) {
        console.log('[ToolsForGroups] 📝 开始处理编辑群组...');
        console.log('[ToolsForGroups]   - 群组数量:', groupIds.length);
        
        const progressBar = document.getElementById('myB4r22');
        const statusDiv = document.getElementById('entrou');
        const totalGroups = groupIds.length;
        let edited = 0;
        let failed = 0;

        // 获取延迟时间
        const delaySeconds = this.getSliderValue('range_edita_tempo') || 15;
        console.log('[ToolsForGroups]   - 延迟时间:', delaySeconds, '秒');

        for (let i = 0; i < totalGroups && this.operations.editingGroups; i++) {
            const groupId = groupIds[i];
            const currentIndex = i + 1;
            
            try {
                // 获取群组名称
                const groupName = this.getGroupNameFromId(groupId);
                console.log(`[ToolsForGroups] 🔄 编辑群组 ${currentIndex}/${totalGroups}: ${groupName}`);
                
                // 更新状态显示
                if (statusDiv) {
                    statusDiv.textContent = `正在编辑群组 ${currentIndex}/${totalGroups}: ${groupName}`;
                }
                
                // 构建编辑配置
                const editConfig = this.buildEditConfigForGroup(groupId);
                console.log('[ToolsForGroups]   - 编辑配置:', editConfig);
                
                // 应用编辑
                await this.applyGroupEditsAsync(groupId, editConfig);
                
                edited++;
                console.log(`[ToolsForGroups]   ✅ 编辑成功 (${edited}/${totalGroups})`);
                
            } catch (error) {
                console.error(`[ToolsForGroups]   ❌ 编辑群组失败 (${currentIndex}/${totalGroups}):`, error);
                failed++;
                
                if (statusDiv) {
                    statusDiv.textContent = `❌ 第 ${currentIndex} 个群组编辑失败`;
                }
                await this.sleep(2000);
            }
            
            // 更新进度条
            const progress = ((edited + failed) / totalGroups) * 100;
            if (progressBar) {
                progressBar.style.width = progress + '%';
                progressBar.setAttribute('aria-valuenow', progress);
            }
            
            // 延迟（除了最后一个）
            if (currentIndex < totalGroups && this.operations.editingGroups) {
                console.log(`[ToolsForGroups]   ⏳ 等待 ${delaySeconds} 秒...`);
                if (statusDiv) {
                    statusDiv.textContent = `⏳ 等待 ${delaySeconds} 秒后继续...`;
                }
                await this.sleep(delaySeconds * 1000);
            }
        }

        // 完成
        console.log('[ToolsForGroups] 🎉 编辑流程完成');
        console.log('[ToolsForGroups]   - 成功:', edited);
        console.log('[ToolsForGroups]   - 失败:', failed);
        
        if (statusDiv) {
            statusDiv.textContent = `✅ 完成！成功编辑 ${edited}/${totalGroups} 个群组` + (failed > 0 ? ` (失败 ${failed} 个)` : '');
        }
        
        if (typeof toastr !== 'undefined') {
            if (edited > 0) {
                toastr.success(`成功编辑 ${edited} 个群组` + (failed > 0 ? `，失败 ${failed} 个` : ''));
            } else {
                toastr.error('所有群组编辑失败');
            }
        }

        // ✅ 恢复UI状态
        this.operations.editingGroups = false;
        
        // 恢复界面显示
        const corpoEdit = document.getElementById('corpoautoedit');
        const editando = document.getElementById('editando');
        
        if (corpoEdit) corpoEdit.style.display = 'block';
        if (editando) editando.style.display = 'none';
        
        // 重置进度条
        if (progressBar) {
            progressBar.style.width = '0%';
        }
        
        console.log('[ToolsForGroups] ✅ UI已恢复到编辑表单');
    }
    
    /**
     * 获取滑块值 - 支持双滑块模式
     * @param {string} sliderId - 滑块元素ID
     * @param {string|null} property - 指定获取的属性 ('from', 'to', null返回对象)
     * @returns {number|object} 单值或包含from/to的对象
     */
    getSliderValue(sliderId, property = null) {
        try {
            const slider = document.getElementById(sliderId);
            if (!slider) {
                console.warn(`⚠️ Slider not found: ${sliderId}`);
                return property ? 15 : { from: 10, to: 60 }; // 默认值
            }
            
            // 检查是否使用了 ionRangeSlider
            if (typeof jQuery !== 'undefined' && jQuery.fn.ionRangeSlider) {
                const sliderInstance = jQuery(slider).data('ionRangeSlider');
                if (sliderInstance && sliderInstance.result) {
                    // 如果指定了属性，返回单值
                    if (property) {
                        return sliderInstance.result[property] || sliderInstance.result.from || 15;
                    }
                    // 否则返回包含from和to的对象
                    return {
                        from: sliderInstance.result.from || 10,
                        to: sliderInstance.result.to || sliderInstance.result.from || 60
                    };
                }
            }
            
            // 尝试直接获取 value
            const value = parseInt(slider.value) || 15;
            return property ? value : { from: value, to: value };
        } catch (error) {
            console.error('❌ Failed to get slider value:', error);
            return property ? 15 : { from: 10, to: 60 };
        }
    }
    
    /**
     * 从ID获取群组名称
     */
    getGroupNameFromId(groupId) {
        try {
            // 尝试从 selectize 中获取
            if (this.selectizers.editGroups) {
                const option = this.selectizers.editGroups.options[groupId];
                if (option && option.text) {
                    return option.text;
                }
            }
            
            // 尝试从 Store.Chat 获取
            if (window.Store && window.Store.Chat) {
                const chat = window.Store.Chat.get(groupId);
                if (chat) {
                    return chat.name || chat.formattedTitle || chat.subject || groupId;
                }
            }
            
            // 返回 groupId 作为后备
            return groupId;
        } catch (error) {
            console.error('❌ Failed to get group name:', error);
            return groupId;
        }
    }
    
    /**
     * 为群组构建编辑配置
     */
    buildEditConfigForGroup(groupId) {
        console.log('[ToolsForGroups] 🔧 构建编辑配置 for:', groupId);
        const config = { id: groupId };
        
        // 标题
        const tituloChecked = document.getElementById('settings-titulo')?.checked;
        console.log('  - 标题开关:', tituloChecked);
        if (tituloChecked) {
            config.titulo = document.getElementById('edittitulogrupo')?.value?.trim();
            console.log('  - 标题值:', config.titulo);
        }
        
        // 描述
        const descricaoChecked = document.getElementById('settings-descricao')?.checked;
        console.log('  - 描述开关:', descricaoChecked);
        if (descricaoChecked) {
            config.descricao = document.getElementById('textareadesc')?.value?.trim();
            console.log('  - 描述值:', config.descricao);
        }
        
        // 图片
        const imagemChecked = document.getElementById('settings-imagem')?.checked;
        console.log('  - 图片开关:', imagemChecked);
        if (imagemChecked) {
            const fileInput = document.getElementById('imagemeditagrupo');
            if (fileInput && fileInput.files && fileInput.files[0]) {
                config.imageFile = fileInput.files[0];
                console.log('  - 图片文件:', fileInput.files[0].name);
            }
        }
        
        // 权限设置
        if (document.getElementById('settings-somentaadmedita')?.checked) {
            config.soadminedita = 'sim';
            console.log('  - 仅管理员可编辑: 是');
        }
        
        if (document.getElementById('settings-somentaadmfala')?.checked) {
            config.soadminfala = 'sim';
            console.log('  - 仅管理员可发消息: 是');
        }
        
        if (document.getElementById('settings-todosfala')?.checked) {
            config.todosfala = 'sim';
            console.log('  - 所有人可发消息: 是');
        }
        
        // 添加联系人
        if (document.getElementById('settings-admin')?.checked && this.selectizers.adminContacts) {
            const contacts = this.selectizers.adminContacts.getValue();
            if (contacts && contacts.length > 0) {
                config.add = contacts;
                console.log('  - 添加联系人数量:', contacts.length);
                
                if (document.getElementById('defaultCheck2')?.checked) {
                    config.admin = contacts;
                    console.log('  - 设为管理员: 是');
                }
            }
        }
        
        console.log('[ToolsForGroups] ✅ 编辑配置构建完成:', config);
        return config;
    }
    
    /**
     * 异步应用群组编辑
     */
    async applyGroupEditsAsync(groupId, config) {
        console.log('📝 [ToolsForGroups] Applying edits to group:', groupId);
        console.log('📝 [ToolsForGroups] Edit config:', config);
        
        try {
            // 检查 WUPE API 是否可用
            if (typeof WUPE === 'undefined' || !WUPE.group) {
                console.warn('⚠️ [ToolsForGroups] WUPE.group API 不可用，使用模拟模式');
                console.warn('⚠️ [ToolsForGroups] typeof WUPE:', typeof WUPE);
                console.warn('⚠️ [ToolsForGroups] WUPE.group:', typeof WUPE?.group);
                // 模拟操作
                await new Promise(resolve => setTimeout(resolve, 1000));
                return;
            }
            
            // 1. 修改群组标题
            if (config.titulo) {
                console.log('  - 修改标题:', config.titulo);
                console.log('  - WUPE.group.setSubject 可用:', typeof WUPE.group.setSubject === 'function');
                
                if (typeof WUPE.group.setSubject === 'function') {
                    try {
                        await WUPE.group.setSubject(groupId, config.titulo);
                        console.log('  ✅ 标题修改成功');
                    } catch (error) {
                        console.error('  ❌ 标题修改失败:', error);
                        throw error;
                    }
                } else {
                    console.warn('  ⚠️ WUPE.group.setSubject 方法不存在');
                }
            }
            
            // 2. 修改群组描述
            if (config.descricao) {
                console.log('  - 修改描述:', config.descricao);
                if (typeof WUPE.group.setDescription === 'function') {
                    await WUPE.group.setDescription(groupId, config.descricao);
                }
            }
            
            // 3. 修改群组图片
            if (config.imageFile) {
                console.log('  - 修改图片');
                if (typeof WUPE.group.setPicture === 'function') {
                    // 将文件转换为 base64
                    const base64 = await this.fileToBase64(config.imageFile);
                    await WUPE.group.setPicture(groupId, base64);
                }
            }
            
            // 4. 修改群组权限 - 仅管理员可编辑
            if (config.soadminedita === 'sim') {
                console.log('  - 设置仅管理员可编辑');
                if (typeof WUPE.group.setProperty === 'function') {
                    await WUPE.group.setProperty(groupId, 'restrict', true);
                }
            }
            
            // 5. 修改群组权限 - 仅管理员可发消息
            if (config.soadminfala === 'sim') {
                console.log('  - 设置仅管理员可发消息');
                if (typeof WUPE.group.setProperty === 'function') {
                    await WUPE.group.setProperty(groupId, 'announcement', true);
                }
            }
            
            // 6. 修改群组权限 - 所有人可发消息
            if (config.todosfala === 'sim') {
                console.log('  - 设置所有人可发消息');
                if (typeof WUPE.group.setProperty === 'function') {
                    await WUPE.group.setProperty(groupId, 'announcement', false);
                }
            }
            
            // 7. 添加联系人到群组
            if (config.add && config.add.length > 0) {
                console.log('  - 添加联系人:', config.add.length, '人');
                if (typeof WUPE.group.addParticipants === 'function') {
                    await WUPE.group.addParticipants(groupId, config.add);
                }
                
                // 如果需要设为管理员
                if (config.admin && config.admin.length > 0) {
                    console.log('  - 提升为管理员:', config.admin.length, '人');
                    if (typeof WUPE.group.promoteParticipants === 'function') {
                        // 等待一下，确保成员已添加
                        await new Promise(resolve => setTimeout(resolve, 2000));
                        await WUPE.group.promoteParticipants(groupId, config.admin);
                    }
                }
            }
            
            console.log('✅ [ToolsForGroups] 群组编辑完成:', groupId);
            
        } catch (error) {
            console.error('❌ [ToolsForGroups] 应用群组编辑失败:', error);
            throw error;
        }
    }
    
    /**
     * 文件转Base64
     */
    async fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    /**
     * 停止编辑群组
     */
    stopEditingGroups() {
        this.operations.editingGroups = false;
        document.getElementById('corpoautoedit').style.display = 'block';
        document.getElementById('editando').style.display = 'none';
        console.log('⏹️ Stopped editing groups');
    }

    /**
     * 开始销毁群组
     */
    async startDestroyingGroups() {
        // 从Selectize获取选中的群组
        const selectize = this.selectizers.destroyGroups;
        if (!selectize) {
            if (typeof toastr !== 'undefined') {
                toastr.error('选择器未初始化');
            }
            return;
        }
        
        const groupIds = selectize.getValue();
        
        if (!groupIds || groupIds.length === 0) {
            if (typeof toastr !== 'undefined') {
                toastr.error('请选择要销毁的群组');
            }
            return;
        }

        // 确认对话框
        const confirmed = await this.confirmDestroy(groupIds.length);
        if (!confirmed) return;

        await this.processDestroyGroups(groupIds);
    }

    /**
     * 确认销毁 - 使用内联确认提示，避免弹窗被遮挡
     */
    async confirmDestroy(count) {
        return new Promise((resolve) => {
            // 查找销毁群组标签页
            const destroyTab = document.getElementById('destruirgrupo');
            if (!destroyTab) {
                // 降级到原生 confirm
                resolve(confirm(`确定要销毁 ${count} 个群组吗？此操作不可撤销！`));
                return;
            }
            
            // 移除旧的确认提示（如果存在）
            const oldConfirm = destroyTab.querySelector('.destroy-confirm-inline');
            if (oldConfirm) {
                oldConfirm.remove();
            }
            
            // 创建内联确认提示
            const confirmDiv = document.createElement('div');
            confirmDiv.className = 'destroy-confirm-inline';
            confirmDiv.style.cssText = `
                background: linear-gradient(135deg, #fff3cd 0%, #ffeeba 100%);
                border: 2px solid #ffc107;
                border-radius: 8px;
                padding: 16px;
                margin: 16px 0;
                box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            `;
            confirmDiv.innerHTML = `
                <div style="display: flex; align-items: flex-start; gap: 12px;">
                    <div style="font-size: 24px; color: #856404;">⚠️</div>
                    <div style="flex: 1;">
                        <div style="font-weight: bold; color: #856404; font-size: 16px; margin-bottom: 8px;">
                            即将销毁 ${count} 个群组
                        </div>
                        <div style="color: #856404; font-size: 14px; margin-bottom: 12px;">
                            ⚠️ 警告：此操作不可撤销！<br>
                            群组将被永久删除，您将退出这些群组。
                        </div>
                        <div style="display: flex; gap: 12px;">
                            <button type="button" class="btn btn-danger confirm-destroy-btn" style="padding: 8px 20px;">
                                <i class="mdi mdi-delete-forever"></i> 确认销毁
                            </button>
                            <button type="button" class="btn btn-secondary cancel-destroy-btn" style="padding: 8px 20px;">
                                <i class="mdi mdi-close"></i> 取消
                            </button>
                        </div>
                    </div>
                </div>
            `;
            
            // 插入到按钮组之前
            const buttonGroup = destroyTab.querySelector('.button-group');
            if (buttonGroup) {
                buttonGroup.parentNode.insertBefore(confirmDiv, buttonGroup);
            } else {
                destroyTab.appendChild(confirmDiv);
            }
            
            // 滚动到确认提示
            confirmDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
            
            // 绑定按钮事件
            const confirmBtn = confirmDiv.querySelector('.confirm-destroy-btn');
            const cancelBtn = confirmDiv.querySelector('.cancel-destroy-btn');
            
            const cleanup = () => {
                confirmDiv.remove();
            };
            
            confirmBtn.addEventListener('click', () => {
                cleanup();
                resolve(true);
            });
            
            cancelBtn.addEventListener('click', () => {
                cleanup();
                resolve(false);
                if (typeof toastr !== 'undefined') {
                    toastr.info('已取消销毁操作');
                }
            });
        });
    }

    /**
     * 处理销毁群组 - 直接实现，避免动态加载问题
     */
    async processDestroyGroups(groupIds) {
        let destroyed = 0;
        let failed = 0;
        const errors = [];

        try {
            // 显示开始提示
            if (typeof toastr !== 'undefined') {
                toastr.info(`开始销毁 ${groupIds.length} 个群组...`);
            }

            // 检查 API 可用性
            const apiAvailable = {
                'WPP.group.leave': !!(window.WPP?.group?.leave),
                'WPP.chat.delete': !!(window.WPP?.chat?.delete),
                'WUPE.group.leave': !!(window.WUPE?.group?.leave)
            };
            
            console.log('[ToolsForGroups] 📋 API 可用性:', apiAvailable);

            for (let i = 0; i < groupIds.length; i++) {
                const groupId = groupIds[i];
                const progress = `${i + 1}/${groupIds.length}`;
                
                console.log(`[ToolsForGroups] 📋 处理群组 ${progress}: ${groupId}`);
                
                try {
                    const result = await this.destroySingleGroup(groupId);
                    
                    if (result.success) {
                        destroyed++;
                        console.log(`[ToolsForGroups] ✅ 群组销毁成功 ${progress}:`, result);
                        
                        if (typeof toastr !== 'undefined') {
                            toastr.success(`群组销毁成功 ${progress}`);
                        }
                    } else {
                        throw new Error(result.error || '未知错误');
                    }
                    
                } catch (error) {
                    failed++;
                    errors.push({ groupId, error: error.message });
                    
                    console.error(`[ToolsForGroups] ❌ 群组销毁失败 ${progress}:`, error);
                    
                    if (typeof toastr !== 'undefined') {
                        toastr.error(`群组销毁失败 ${progress}: ${error.message}`);
                    }
                }
                
                // 进度间隔，避免操作过快
                if (i < groupIds.length - 1) {
                    console.log(`[ToolsForGroups] ⏳ 等待 3 秒...`);
                    await this.sleep(3000);
                }
            }
            
            // 显示最终结果
            const successRate = groupIds.length > 0 ? (destroyed / groupIds.length * 100).toFixed(1) : 0;
            const message = `销毁完成！成功: ${destroyed}/${groupIds.length}` + 
                          (failed > 0 ? `，失败: ${failed}` : '') +
                          ` (成功率: ${successRate}%)`;
            
            if (typeof toastr !== 'undefined') {
                if (destroyed === groupIds.length) {
                    toastr.success(message);
                } else if (destroyed > 0) {
                    toastr.warning(message);
                } else {
                    toastr.error(message);
                }
            }
            
            // 显示详细错误信息（如果有）
            if (errors.length > 0) {
                console.error('[ToolsForGroups] 销毁错误详情:', errors);
                
                if (typeof Swal !== 'undefined') {
                    const errorDetails = errors.map(err => 
                        `群组 ${err.groupId}: ${err.error}`
                    ).join('\n');
                    
                    Swal.fire({
                        title: '销毁结果详情',
                        text: `成功: ${destroyed}/${groupIds.length}\n失败详情:\n${errorDetails}`,
                        icon: destroyed > 0 ? 'warning' : 'error',
                        confirmButtonText: '确定'
                    });
                }
            }
            
            console.log(`[ToolsForGroups] 销毁操作完成 - 成功: ${destroyed}, 失败: ${failed}`);
            
        } catch (error) {
            console.error('[ToolsForGroups] 销毁群组过程中出错:', error);
            
            if (typeof toastr !== 'undefined') {
                toastr.error(`销毁群组失败: ${error.message}`);
            }
        }
    }

    /**
     * 销毁单个群组 - 使用多种方法确保成功
     */
    async destroySingleGroup(groupId) {
        console.log(`[ToolsForGroups] 🎯 开始销毁群组: ${groupId}`);
        
        // 方法1: 使用 WPPBridgeClient (推荐 - 解决上下文隔离问题)
        try {
            if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                console.log(`[ToolsForGroups] 🚪 尝试方法1: WPPBridgeClient.leaveGroup`);
                
                const bridgeResult = await this.withTimeout(
                    window.WPPBridgeClient.leaveGroup(groupId),
                    15000, // 15秒超时
                    'WPPBridgeClient离开群组超时'
                );
                
                if (bridgeResult && bridgeResult.success) {
                    console.log(`[ToolsForGroups] ✅ 方法1成功:`, bridgeResult);
                    return { success: true, method: 'WPPBridgeClient.leaveGroup', result: bridgeResult };
                } else {
                    throw new Error('WPPBridgeClient返回失败: ' + JSON.stringify(bridgeResult));
                }
            }
        } catch (error) {
            console.warn(`[ToolsForGroups] ⚠️ 方法1失败:`, error.message);
        }

        // 方法2: 使用 WPP.group.leave (直接调用 - 可能在某些环境下可用)
        try {
            if (window.WPP?.group?.leave) {
                console.log(`[ToolsForGroups] 🚪 尝试方法2: WPP.group.leave`);
                
                const leaveResult = await this.withTimeout(
                    window.WPP.group.leave(groupId),
                    10000, // 10秒超时
                    '离开群组超时'
                );
                
                console.log(`[ToolsForGroups] ✅ 方法2成功:`, leaveResult);
                return { success: true, method: 'WPP.group.leave', result: leaveResult };
            }
        } catch (error) {
            console.warn(`[ToolsForGroups] ⚠️ 方法2失败:`, error.message);
        }

        // 方法3: 使用 WUPE API (兼容性备用)
        try {
            if (window.WUPE?.group?.leave) {
                console.log(`[ToolsForGroups] 🔄 尝试方法3: WUPE.group.leave`);
                
                const wupeResult = await this.withTimeout(
                    window.WUPE.group.leave(groupId),
                    10000,
                    'WUPE离开群组超时'
                );
                
                if (wupeResult && wupeResult.success !== false) {
                    console.log(`[ToolsForGroups] ✅ 方法3成功:`, wupeResult);
                    return { success: true, method: 'WUPE.group.leave', result: wupeResult };
                } else {
                    throw new Error('WUPE返回失败结果: ' + JSON.stringify(wupeResult));
                }
            }
        } catch (error) {
            console.warn(`[ToolsForGroups] ⚠️ 方法3失败:`, error.message);
        }

        // 方法4: 使用 WPP.chat.delete (最后备用)
        try {
            if (window.WPP?.chat?.delete) {
                console.log(`[ToolsForGroups] 🗑️ 尝试方法4: WPP.chat.delete`);
                
                const deleteResult = await this.withTimeout(
                    window.WPP.chat.delete(groupId),
                    8000, // 8秒超时
                    '删除对话超时'
                );
                
                console.log(`[ToolsForGroups] ✅ 方法4成功:`, deleteResult);
                return { success: true, method: 'WPP.chat.delete', result: deleteResult };
            }
        } catch (error) {
            console.warn(`[ToolsForGroups] ⚠️ 方法4失败:`, error.message);
        }

        // 所有方法都失败，打印可用API信息
        console.log(`[ToolsForGroups] 📊 API可用性检查:`);
        console.log(`  - WPPBridgeClient: ${!!window.WPPBridgeClient}, isReady: ${window.WPPBridgeClient?.isReady}`);
        console.log(`  - WPP.group.leave: ${!!window.WPP?.group?.leave}`);
        console.log(`  - WUPE.group.leave: ${!!window.WUPE?.group?.leave}`);
        console.log(`  - WPP.chat.delete: ${!!window.WPP?.chat?.delete}`);
        
        const errorMsg = `所有销毁方法都失败了。群组ID: ${groupId}`;
        console.error(`[ToolsForGroups] ❌ ${errorMsg}`);
        return { success: false, error: errorMsg };
    }

    /**
     * 为 Promise 添加超时处理
     */
    async withTimeout(promise, timeout, errorMsg) {
        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error(errorMsg)), timeout);
        });
        
        return Promise.race([promise, timeoutPromise]);
    }

    /**
     * 显示群组单链接功能
     */
    showSingleLink() {
        console.log('[ToolsForGroups] 📋 显示群组单链接功能');
        
        // 检查新的群组单链接模块是否已加载
        if (typeof window.GroupSingleLink !== 'undefined' && window.GroupSingleLink.show) {
            console.log('[ToolsForGroups] ✅ 使用新的群组单链接模块');
            // 调用新模块的界面
            window.GroupSingleLink.show();
            return;
        }
        
        console.log('[ToolsForGroups] ⚠️ 群组单链接模块未加载，显示引导界面');
        
        // 如果新模块未加载，显示引导界面
        if (typeof alertify === 'undefined') {
            console.error('[ToolsForGroups] ❌ Alertify未加载');
            if (typeof toastr !== 'undefined') {
                toastr.error('界面库未加载，请刷新页面');
            }
            return;
        }
        
        // 创建单链接功能的HTML
        const singleLinkHTML = this.createSingleLinkModal();
        
        // 显示模态框
        this.currentModal = alertify.alert()
            .setting({
                title: '群组单链接',
                label: '',
                message: singleLinkHTML,
                transition: 'fade',
                closable: true,
                maximizable: true,
                resizable: true,
                padding: false,
                onshow: () => {
                    console.log('[ToolsForGroups] 单链接模态框已显示');
                    this.hideModalButtons();
                    // 初始化单链接功能
                    setTimeout(() => this.initializeSingleLink(), 100);
                },
                onclose: () => {
                    console.log('[ToolsForGroups] 单链接模态框已关闭');
                    this.currentModal = null;
                }
            })
            .show();
        
        // 设置模态框样式
        const modalElement = this.currentModal.elements.dialog;
        if (modalElement) {
            modalElement.style.maxWidth = '900px';
            modalElement.style.width = '90%';
            modalElement.style.maxHeight = '85vh';
        }
        
        // 设置内容区域样式
        const contentElement = this.currentModal.elements.content;
        if (contentElement) {
            contentElement.style.maxHeight = '75vh';
            contentElement.style.overflowY = 'auto';
        }
    }
    
    /**
     * 创建单链接模态框HTML
     */
    createSingleLinkModal() {
        return `
        <div style="padding: 1.5rem; background: #ffffff; min-height: 400px;">
            <!-- 顶部说明 -->
            <div class="alert alert-info" style="margin-bottom: 1.5rem; padding: 1rem;">
                <div style="display: flex; align-items: center;">
                    <i class="mdi mdi-information-outline" style="font-size: 1.5rem; margin-right: 0.5rem;"></i>
                    <div>
                        <strong style="font-size: 1rem;">群组单链接</strong>
                        <div style="font-size: 0.9rem; margin-top: 0.25rem;">创建一个统一的链接，自动将访客分配到未满的群组</div>
                    </div>
                </div>
            </div>
            
            <!-- 功能说明 -->
            <div style="margin-bottom: 1.5rem;">
                <h5 style="font-size: 1.1rem; font-weight: 600; margin-bottom: 1rem; display: flex; align-items: center;">
                    <i class="mdi mdi-link-plus" style="color: #007bff; margin-right: 0.5rem;"></i>
                    功能说明
                </h5>
                <p style="margin-bottom: 0.75rem; font-size: 0.95rem;">此功能允许你：</p>
                <ul style="margin-bottom: 0; padding-left: 1.5rem; font-size: 0.9rem; line-height: 1.8;">
                    <li>创建一个统一的入口链接</li>
                    <li>管理多个相同主题的WhatsApp群组</li>
                    <li>自动将新成员分配到未满的群组</li>
                    <li>实现智能负载均衡</li>
                </ul>
            </div>
            
            <!-- 功能状态提示 -->
            <div class="alert alert-success" style="margin-bottom: 1.5rem; padding: 1rem;">
                <div style="display: flex; align-items: flex-start;">
                    <i class="mdi mdi-check-circle-outline" style="font-size: 1.3rem; margin-right: 0.5rem; margin-top: 0.1rem;"></i>
                    <div>
                        <strong style="font-size: 0.95rem;">✨ 功能已实现</strong>
                        <div style="font-size: 0.85rem; margin-top: 0.25rem;">此功能需要配合后端API服务使用。请确保已按照安装指南配置好后端服务。</div>
                    </div>
                </div>
            </div>
            
            <!-- 使用场景 -->
            <div style="margin-bottom: 1.5rem;">
                <h6 style="font-size: 1rem; font-weight: 600; margin-bottom: 1rem;">使用场景：</h6>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.75rem;">
                    <div style="padding: 0.75rem; border: 1px solid #dee2e6; border-radius: 0.25rem; background: #f8f9fa;">
                        <div style="font-weight: 600; font-size: 0.9rem; margin-bottom: 0.25rem;">🎯 活动推广</div>
                        <small style="color: #6c757d; font-size: 0.8rem;">创建5个群，只分享1个链接</small>
                    </div>
                    <div style="padding: 0.75rem; border: 1px solid #dee2e6; border-radius: 0.25rem; background: #f8f9fa;">
                        <div style="font-weight: 600; font-size: 0.9rem; margin-bottom: 0.25rem;">💬 客服群组</div>
                        <small style="color: #6c757d; font-size: 0.8rem;">自动分配客户到空闲群组</small>
                    </div>
                    <div style="padding: 0.75rem; border: 1px solid #dee2e6; border-radius: 0.25rem; background: #f8f9fa;">
                        <div style="font-weight: 600; font-size: 0.9rem; margin-bottom: 0.25rem;">👥 社群管理</div>
                        <small style="color: #6c757d; font-size: 0.8rem;">同主题多群智能分配</small>
                    </div>
                </div>
            </div>
            
            <!-- 工作流程 -->
            <div style="margin-bottom: 1.5rem;">
                <h6 style="font-size: 1rem; font-weight: 600; margin-bottom: 1rem;">工作流程：</h6>
                <ol style="margin-bottom: 0; padding-left: 1.5rem; font-size: 0.9rem; line-height: 1.8;">
                    <li>创建多个WhatsApp群组</li>
                    <li>在扩展中选择要管理的群组</li>
                    <li>系统生成一个统一链接</li>
                    <li>分享统一链接给用户</li>
                    <li>用户点击后自动分配到未满的群组</li>
                </ol>
            </div>
            
            <!-- 操作按钮 -->
            <div style="text-align: center; padding-top: 1rem; border-top: 1px solid #dee2e6;">
                <button class="btn btn-primary" id="btn-start-single-link" style="min-width: 140px;">
                    <i class="mdi mdi-rocket-launch" style="margin-right: 0.3rem;"></i> 立即使用
                </button>
                <button class="btn btn-secondary" id="btn-close-single-link" style="min-width: 100px; margin-left: 0.5rem;">
                    <i class="mdi mdi-close" style="margin-right: 0.3rem;"></i> 关闭
                </button>
            </div>
        </div>`;
    }
    
    /**
     * 初始化单链接功能
     */
    initializeSingleLink() {
        console.log('[ToolsForGroups] 初始化单链接功能');
        
        // 绑定"立即使用"按钮事件
        const btnStart = document.getElementById('btn-start-single-link');
        if (btnStart) {
            btnStart.addEventListener('click', async () => {
                console.log('[ToolsForGroups] 尝试启动群组单链接功能');
                
                // 检查新模块是否已加载
                if (typeof window.GroupSingleLink !== 'undefined') {
                    // 关闭当前引导界面
                    this.cleanup();
                    
                    // 打开新功能界面
                    setTimeout(() => {
                        if (window.GroupSingleLink.show) {
                            window.GroupSingleLink.show();
                        }
                    }, 300);
                } else {
                    // 模块未加载，尝试初始化
                    if (typeof toastr !== 'undefined') {
                        toastr.warning('正在初始化群组单链接模块...', '请稍候', {
                            timeOut: 2000
                        });
                    }
                    
                    // 等待2秒后再次检查
                    setTimeout(() => {
                        if (typeof window.GroupSingleLink !== 'undefined' && window.GroupSingleLink.show) {
                            this.cleanup();
                            setTimeout(() => window.GroupSingleLink.show(), 300);
                        } else {
                            if (typeof toastr !== 'undefined') {
                                toastr.error('群组单链接模块未加载。请确保：\n1. 已在 manifest.json 中添加模块脚本\n2. 已重新加载扩展\n3. 已刷新 WhatsApp Web 页面', '模块未加载', {
                                    timeOut: 5000
                                });
                            }
                        }
                    }, 2000);
                }
            });
        }
        
        // 绑定"关闭"按钮事件
        const btnClose = document.getElementById('btn-close-single-link');
        if (btnClose) {
            btnClose.addEventListener('click', () => {
                this.cleanup();
            });
        }
    }

    /**
     * 辅助函数：延迟
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * 🎲 从双滑块获取随机间隔时间
     * @param {string} sliderId - 滑块元素ID
     * @param {number} defaultMin - 默认最小值（秒）
     * @param {number} defaultMax - 默认最大值（秒）
     * @returns {number} 随机间隔时间（秒）
     */
    getRandomIntervalFromSlider(sliderId, defaultMin = 25, defaultMax = 60) {
        try {
            const sliderElement = document.getElementById(sliderId);
            
            if (sliderElement) {
                // 尝试从 ionRangeSlider 获取值
                const sliderData = jQuery(sliderElement).data('ionRangeSlider');
                
                if (sliderData) {
                    const minVal = sliderData.result.from || defaultMin;
                    const maxVal = sliderData.result.to || defaultMax;
                    
                    console.log(`[ToolsForGroups] 📊 滑块范围: ${minVal}秒 - ${maxVal}秒`);
                    
                    // 在范围内随机选择
                    const randomDelay = Math.floor(Math.random() * (maxVal - minVal + 1)) + minVal;
                    return randomDelay;
                }
                
                // 降级：尝试从 data 属性获取
                const fromAttr = sliderElement.getAttribute('data-from');
                const toAttr = sliderElement.getAttribute('data-to');
                
                if (fromAttr && toAttr) {
                    const minVal = parseInt(fromAttr) || defaultMin;
                    const maxVal = parseInt(toAttr) || defaultMax;
                    
                    console.log(`[ToolsForGroups] 📊 从属性获取范围: ${minVal}秒 - ${maxVal}秒`);
                    
                    const randomDelay = Math.floor(Math.random() * (maxVal - minVal + 1)) + minVal;
                    return randomDelay;
                }
            }
            
            // 使用默认值
            console.log(`[ToolsForGroups] ⚠️ 使用默认间隔范围: ${defaultMin}秒 - ${defaultMax}秒`);
            return Math.floor(Math.random() * (defaultMax - defaultMin + 1)) + defaultMin;
            
        } catch (error) {
            console.error('[ToolsForGroups] ❌ 获取滑块值失败:', error);
            return Math.floor(Math.random() * (defaultMax - defaultMin + 1)) + defaultMin;
        }
    }

    /**
     * 获取模块状态
     */
    getStatus() {
        return {
            isInitialized: this.isInitialized,
            isProcessing: this.isProcessing,
            operations: {
                joiningGroups: this.operations.joiningGroups,
                cloningGroups: this.operations.cloningGroups,
                editingGroups: this.operations.editingGroups
            },
            hasModal: !!this.currentModal,
            selectizersCount: Object.values(this.selectizers).filter(s => s !== null).length
        };
    }

    /**
     * 销毁模块
     */
    destroy() {
        console.log('💥 Destroying Tools for Groups instance...');
        
        // 清理资源（包括关闭模态框）
        this.cleanup();
        
        this.isInitialized = false;
        
        console.log('✅ Tools for Groups instance destroyed');
    }
}

// 暴露到全局作用域
window.ToolsForGroups = ToolsForGroups;
