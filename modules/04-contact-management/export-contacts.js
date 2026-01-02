/**
 * WhatsUp+ Contact Export Module
 * 联系人导出功能模块
 * 
 * 提供多种联系人导出选项：
 * - 选定联系人
 * - 群组参与者
 * - 所有联系人
 * - 所有聊天
 * - 未保存的联系人
 * - 标签联系人
 * - 广播列表联系人
 * - ChatBot数据
 */

class ContactExportManager {
    constructor() {
        this.isInitialized = false;
        this.selectizeInstances = {};
        this.groupsCache = null;  // 群组缓存 - 与消息群发功能保持一致
        this.exportTypes = {
            SELECTED_CONTACTS: 'customRadio1',
            GROUP_PARTICIPANTS: 'customRadio6', 
            PAST_GROUP_PARTICIPANTS: 'customRadio90',
            ALL_CONTACTS: 'customRadio3',
            ALL_CHATS: 'customRadio4',
            UNSAVED_CONTACTS: 'customRadio5',
            LABEL_CONTACTS: 'customRadio9',
            BROADCAST_CONTACTS: 'customRadio10',
            CHATBOT_DATA: 'customRadio333',
            CHATBOT_INITIATED: 'customRadio7'
        };
        
        // 多语言支持
        this.locales = {
            en: {
                exportContacts: "Export contacts",
                exportContactsEasily: "Export contacts to excel sheet easily",
                chooseListToExport: " choose which list you want to export.",
                selectedContacts: "Selected contacts",
                groupParticipants: "Group participants", 
                pastGroupParticipants: "Past group participants",
                allContacts: "All contacts",
                allChats: "All chats",
                unsavedContacts: "All unsaved contacts",
                labelContacts: "Export contacts from a tag",
                broadcastContacts: "Export contacts from a broadcast",
                chatbotData: "All data captured by the chatbot",
                chatbotInitiated: "Contacts who started the ChatBot Flow",
                exportAs: "Export as",
                exportButton: "Export",
                close: "Close",
                exporting: "Exporting contacts...",
                exportSuccess: "Contacts were exported successfully!",
                selectContactsFirst: "Select contacts before exporting!",
                noContacts: "No contacts to export",
                deleteAfterExport: "Delete contacts after export",
                exportOnlyCount: "Export only the total count of participants",
                selectExportType: "Please select an export type",
                exportFailed: "Export failed",
                selectGroups: "Please select groups",
                exportNotReady: "Export function is not ready",
                newBadge: "New!",
                loadingContacts: "Loading contacts...",
                noContactsFound: "No contacts found",
                selectContactsPlaceholder: "Select contacts...",
                loadingGroups: "Loading groups...",
                noGroupsFound: "No groups found",
                selectGroupsPlaceholder: "Select groups...",
                failedToLoadContacts: "Failed to load contacts",
                failedToLoadGroups: "Failed to load groups"
            },
            zh_CN: {
                exportContacts: "导出联系人",
                exportContactsEasily: "轻松将联系人导出到 Excel 表格",
                chooseListToExport: "选择您要导出的列表。",
                selectedContacts: "选定的联系人",
                groupParticipants: "群组参与者",
                pastGroupParticipants: "过去的群组参与者",
                allContacts: "所有联系人",
                allChats: "所有聊天",
                unsavedContacts: "所有未保存的联系人",
                labelContacts: "从标签导出联系人",
                broadcastContacts: "从广播导出联系人",
                chatbotData: "聊天机器人捕获的所有数据",
                chatbotInitiated: "启动聊天机器人流程的联系人",
                exportAs: "导出为",
                exportButton: "导出",
                close: "关闭",
                exporting: "正在导出联系人...",
                exportSuccess: "联系人导出成功！",
                selectContactsFirst: "请先选择联系人再导出！",
                noContacts: "没有可导出的联系人",
                deleteAfterExport: "导出后删除联系人",
                exportOnlyCount: "仅导出参与者总数",
                selectExportType: "请选择导出类型",
                exportFailed: "导出失败",
                selectGroups: "请选择群组",
                exportNotReady: "导出功能未就绪",
                newBadge: "新功能！",
                loadingContacts: "加载联系人中...",
                noContactsFound: "未找到联系人",
                selectContactsPlaceholder: "选择联系人...",
                loadingGroups: "加载群组中...",
                noGroupsFound: "未找到群组",
                selectGroupsPlaceholder: "选择群组...",
                failedToLoadContacts: "加载联系人失败",
                failedToLoadGroups: "加载群组失败"
            },
            pt: {
                exportContacts: "Exportar contatos",
                exportContactsEasily: "Exporte contatos para planilha de excel ou csv",
                chooseListToExport: ' de forma simples. Assista o <a href="https://www.youtube.com/watch?v=-4ftqndVris" style="color: #030404;" target="_blank"><strong>video explicativo</strong></a>',
                selectedContacts: "Contatos selecionados",
                groupParticipants: "Participantes do grupo",
                pastGroupParticipants: "Ex-participantes do grupo", 
                allContacts: "Todos os contatos",
                allChats: "Todas as conversas",
                unsavedContacts: "Todos os contatos não salvos",
                labelContacts: "Exportar contatos de uma etiqueta",
                broadcastContacts: "Exportar contatos de uma transmissão",
                chatbotData: "Todos os dados capturados pelo chatbot",
                chatbotInitiated: "Contatos que iniciaram o ChatBot Flow",
                exportAs: "Exportar como",
                exportButton: "Exportar",
                close: "Fechar",
                exporting: "Exportando contatos...",
                exportSuccess: "Os contatos foram exportados com sucesso!",
                selectContactsFirst: "Selecione os contatos antes de exportar!",
                noContacts: "Nenhum contato para exportar",
                deleteAfterExport: "Excluir os contatos após exportar",
                exportOnlyCount: "Exportar apenas a contagem do total de participantes",
                selectExportType: "Selecione um tipo de exportação",
                exportFailed: "Falha na exportação",
                selectGroups: "Selecione os grupos",
                exportNotReady: "Função de exportação não está pronta",
                newBadge: "Novo!",
                loadingContacts: "Carregando contatos...",
                noContactsFound: "Nenhum contato encontrado",
                selectContactsPlaceholder: "Selecionar contatos...",
                loadingGroups: "Carregando grupos...",
                noGroupsFound: "Nenhum grupo encontrado",
                selectGroupsPlaceholder: "Selecionar grupos...",
                failedToLoadContacts: "Falha ao carregar contatos",
                failedToLoadGroups: "Falha ao carregar grupos"
            },
            es: {
                exportContacts: "Exportar contactos",
                exportContactsEasily: "Exporte contactos a la hoja de Excel fácilmente",
                chooseListToExport: " elige qué lista quieres exportar.",
                selectedContacts: "Contactos seleccionados",
                groupParticipants: "Participantes del grupo",
                pastGroupParticipants: "Ex-participantes del grupo",
                allContacts: "Todos los contactos", 
                allChats: "Todas las conversaciones",
                unsavedContacts: "Todos los contactos no guardados",
                labelContacts: "Exportar contactos desde una etiqueta",
                broadcastContacts: "Exportar contactos desde difusión",
                chatbotData: "Todos los datos capturados por el chatbot",
                chatbotInitiated: "Contactos que iniciaron el ChatBot Flow",
                exportAs: "Exportar como",
                exportButton: "Exportar",
                close: "Cerrar",
                exporting: "Exportando contactos...",
                exportSuccess: "¡Los contactos se exportaron con éxito!",
                selectContactsFirst: "¡Seleccione los contactos antes de exportar!",
                noContacts: "Sin contactos para exportar",
                deleteAfterExport: "Eliminar contactos después de exportar",
                exportOnlyCount: "Exportar solo el recuento total de participantes",
                selectExportType: "Seleccione un tipo de exportación",
                exportFailed: "Error al exportar",
                selectGroups: "Seleccione los grupos",
                exportNotReady: "La función de exportación no está lista",
                newBadge: "¡Nuevo!",
                loadingContacts: "Cargando contactos...",
                noContactsFound: "No se encontraron contactos",
                selectContactsPlaceholder: "Seleccionar contactos...",
                loadingGroups: "Cargando grupos...",
                noGroupsFound: "No se encontraron grupos",
                selectGroupsPlaceholder: "Seleccionar grupos...",
                failedToLoadContacts: "Error al cargar contactos",
                failedToLoadGroups: "Error al cargar grupos"
            },
            fr: {
                exportContacts: "Exporter des contacts",
                exportContactsEasily: "Exporter facilement des contacts vers une feuille Excel",
                chooseListToExport: " choisissez la liste que vous souhaitez exporter.",
                selectedContacts: "Contacts sélectionnés",
                groupParticipants: "Participants du groupe",
                pastGroupParticipants: "Anciens participants du groupe",
                allContacts: "Tous les contacts",
                allChats: "Toutes les conversations", 
                unsavedContacts: "Tous les contacts non enregistrés",
                labelContacts: "Exporter des contacts à partir d'un tag",
                broadcastContacts: "Exporter des contacts de diffusion",
                chatbotData: "Toutes les données capturées par le chatbot",
                chatbotInitiated: "Contacts qui ont démarré le ChatBot Flow",
                exportAs: "Exporter comme",
                exportButton: "Exportation",
                close: "Fermer",
                exporting: "Exportation des contacts...",
                exportSuccess: "Les contacts ont été exportés avec succès !",
                selectContactsFirst: "Sélectionnez les contacts avant d'exporter!",
                noContacts: "Aucun contact à exporter",
                deleteAfterExport: "Supprimer les contacts après l'exportation",
                exportOnlyCount: "Exporter uniquement le nombre total de participants",
                selectExportType: "Veuillez sélectionner un type d'exportation",
                exportFailed: "Échec de l'exportation",
                selectGroups: "Veuillez sélectionner des groupes",
                exportNotReady: "La fonction d'exportation n'est pas prête",
                newBadge: "Nouveau!",
                loadingContacts: "Chargement des contacts...",
                noContactsFound: "Aucun contact trouvé",
                selectContactsPlaceholder: "Sélectionner des contacts...",
                loadingGroups: "Chargement des groupes...",
                noGroupsFound: "Aucun groupe trouvé",
                selectGroupsPlaceholder: "Sélectionner des groupes...",
                failedToLoadContacts: "Échec du chargement des contacts",
                failedToLoadGroups: "Échec du chargement des groupes"
            }
        };
        
        this.currentLanguage = this.detectLanguage();
    }
    
    detectLanguage() {
        try {
            // 方式1: 使用全局 getCurrentLanguage 函数（推荐）
            if (typeof window.getCurrentLanguage === 'function') {
                const locale = window.getCurrentLanguage();
                console.log('[ContactExport] 使用全局语言设置:', locale);
                return locale;
            }
            
            // 方式2: 从localStorage获取
            try {
                const savedSettings = localStorage.getItem('whatsup-extension-settings');
                if (savedSettings) {
                    const settings = JSON.parse(savedSettings);
                    if (settings.currentLanguage && settings.currentLanguage !== 'auto') {
                        console.log('[ContactExport] 使用保存的语言设置:', settings.currentLanguage);
                        return settings.currentLanguage;
                    }
                }
            } catch (e) {
                console.warn('[ContactExport] Cannot access localStorage:', e);
            }
            
            // 方式3: 使用 Chrome i18n API
            if (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getUILanguage) {
                const chromeLocale = chrome.i18n.getUILanguage().toLowerCase();
                console.log('[ContactExport] Chrome扩展语言:', chromeLocale);
                // 处理中文变体
                if (chromeLocale.startsWith('zh')) {
                    return 'zh_CN';
                }
                // 提取语言代码（如 'en-US' -> 'en'）
                const langCode = chromeLocale.split(/[-_]/)[0];
                if (['en', 'pt', 'es', 'fr'].includes(langCode)) {
                    return langCode;
                }
            }
            
            // 方式4: 降级到浏览器语言
            const browserLang = navigator.language.toLowerCase();
            console.log('[ContactExport] 浏览器语言:', browserLang);
            if (browserLang.startsWith('zh')) {
                return 'zh_CN';
            }
            const lang = browserLang.split(/[^a-z]/)[0];
            const detectedLang = ['en', 'pt', 'es', 'fr'].includes(lang) ? lang : 'en';
            console.log('[ContactExport] 最终检测语言:', detectedLang);
            return detectedLang;
        } catch (error) {
            console.error('[ContactExport] 语言检测失败:', error);
            return 'en';
        }
    }
    
    getText(key) {
        return this.locales[this.currentLanguage][key] || this.locales.en[key];
    }
    
    /**
     * 初始化导出联系人功能
     */
    initialize() {
        if (this.isInitialized) return;
        
        console.log('🚀 Initializing Contact Export Manager...');
        this.isInitialized = true;
    }
    
    /**
     * 显示导出联系人对话框
     */
    showExportDialog() {
        if (!this.isInitialized) {
            this.initialize();
        }
        
        // 重新检测语言，确保使用最新的语言设置
        this.currentLanguage = this.detectLanguage();
        console.log('[ContactExport] 当前使用语言:', this.currentLanguage);
        
        // 使用自定义模态框替代 alertify
        this.showCustomModal();
    }
    
    /**
     * 显示自定义模态框
     */
    showCustomModal() {
        // 注入样式
        this.injectModalStyles();
        
        // 移除已存在的模态框
        const existingModal = document.getElementById('exportContactsModalOverlay');
        if (existingModal) {
            existingModal.remove();
        }
        
        // 创建模态框HTML
        const modalHTML = this.generateCustomModalHTML();
        
        // 插入到页面
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // 绑定事件
        this.bindModalEvents();
        
        // 初始化对话框内容
        setTimeout(() => {
            this.initializeDialogContent();
        }, 100);
        
        console.log('[ContactExport] ✅ 自定义模态框已显示');
    }
    
    /**
     * 生成自定义模态框HTML
     */
    generateCustomModalHTML() {
        const dialogContent = this.createExportDialogHTML();
        
        return `
            <div id="exportContactsModalOverlay" class="export-modal-overlay">
                <div class="export-modal-container">
                    <div class="export-modal-header">
                        <div class="export-modal-title">
                            <i class="mdi mdi-database-export"></i>
                            <span>${this.getText('exportContacts')}</span>
                        </div>
                        <button class="export-modal-close" id="exportModalCloseBtn">
                            <i class="mdi mdi-close"></i>
                        </button>
                    </div>
                    <div class="export-modal-body">
                        ${dialogContent}
                    </div>
                    <div class="export-modal-footer">
                        <button class="export-modal-btn export-modal-btn-secondary" id="exportModalCancelBtn">
                            <i class="mdi mdi-close"></i>
                            <span>${this.getText('close')}</span>
                        </button>
                        <button class="export-modal-btn export-modal-btn-primary" id="exportModalConfirmBtn">
                            <i class="mdi mdi-export"></i>
                            <span>${this.getText('exportButton')}</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
    
    /**
     * 注入模态框样式
     */
    injectModalStyles() {
        if (document.getElementById('export-contacts-modal-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'export-contacts-modal-styles';
        style.textContent = `
            #exportContactsModalOverlay {
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                width: 100% !important;
                height: 100% !important;
                background: rgba(0, 0, 0, 0.5) !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                z-index: 99999 !important;
                animation: exportModalFadeIn 0.2s ease-out !important;
            }
            
            @keyframes exportModalFadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            
            #exportContactsModalOverlay .export-modal-container {
                background: #ffffff !important;
                border-radius: 16px !important;
                width: 90% !important;
                max-width: 650px !important;
                max-height: 90vh !important;
                min-height: 600px !important;
                display: flex !important;
                flex-direction: column !important;
                box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25) !important;
                animation: exportModalSlideIn 0.3s ease-out !important;
                overflow: hidden !important;
            }
            
            @keyframes exportModalSlideIn {
                from { transform: translateY(-20px); opacity: 0; }
                to { transform: translateY(0); opacity: 1; }
            }
            
            #exportContactsModalOverlay .export-modal-header {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
                padding: 16px 20px !important;
                display: flex !important;
                align-items: center !important;
                justify-content: space-between !important;
                flex-shrink: 0 !important;
            }
            
            #exportContactsModalOverlay .export-modal-title {
                display: flex !important;
                align-items: center !important;
                gap: 10px !important;
                color: #ffffff !important;
                font-size: 16px !important;
                font-weight: 600 !important;
            }
            
            #exportContactsModalOverlay .export-modal-title i {
                font-size: 22px !important;
            }
            
            #exportContactsModalOverlay .export-modal-close {
                background: rgba(255, 255, 255, 0.2) !important;
                border: none !important;
                border-radius: 8px !important;
                width: 32px !important;
                height: 32px !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                cursor: pointer !important;
                transition: all 0.2s !important;
                color: #ffffff !important;
            }
            
            #exportContactsModalOverlay .export-modal-close:hover {
                background: rgba(255, 255, 255, 0.3) !important;
            }
            
            #exportContactsModalOverlay .export-modal-body {
                flex: 1 !important;
                overflow-y: auto !important;
                padding: 20px !important;
            }

            /* 现代化UI容器 */
            .export-modern-ui {
                width: 100%;
            }

            /* 分组卡片样式 */
            .export-section-card {
                background: linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%);
                border-radius: 12px;
                padding: 16px;
                margin-bottom: 16px;
                border: 1px solid #e9ecef;
                box-shadow: 0 2px 4px rgba(0,0,0,0.05);
            }

            .export-section-title {
                font-size: 14px;
                font-weight: 600;
                color: #495057;
                margin-bottom: 16px;
                display: flex;
                align-items: center;
                gap: 8px;
                padding-bottom: 12px;
                border-bottom: 2px solid #e9ecef;
            }

            .export-section-title i {
                color: #667eea;
                font-size: 20px;
            }

            /* 选项列表 */
            .export-options-list {
                display: flex;
                flex-direction: column;
                gap: 0;
            }

            .export-option-item {
                padding: 14px 0;
                border-bottom: 1px solid #f1f5f9;
                transition: all 0.2s ease;
            }

            .export-option-item:last-child {
                border-bottom: none;
            }

            .export-option-item:hover {
                background: rgba(102, 126, 234, 0.05);
                margin: 0 -16px;
                padding: 14px 16px;
                border-radius: 8px;
            }

            /* 单选按钮样式 */
            .export-option-item .custom-control {
                margin-bottom: 0;
            }

            .export-option-item .custom-control-label {
                font-size: 14px;
                color: #334155;
                cursor: pointer;
                display: flex;
                align-items: center;
                gap: 10px;
                padding-left: 8px;
                font-weight: 500;
            }

            .export-option-item .custom-control-label i {
                font-size: 18px;
                color: #667eea;
            }

            .export-option-item .custom-control-input:checked ~ .custom-control-label {
                color: #667eea;
                font-weight: 600;
            }

            .export-option-item .custom-control-input:checked ~ .custom-control-label i {
                color: #667eea;
            }

            /* 新功能徽章 */
            .export-badge-new {
                background: linear-gradient(135deg, #10b981 0%, #059669 100%);
                color: white;
                padding: 3px 8px;
                border-radius: 12px;
                font-size: 11px;
                font-weight: 600;
                margin-left: 8px;
            }

            /* 选择器容器 */
            .export-option-item .form-group {
                margin-top: 12px;
                margin-bottom: 0;
            }

            #exportContactsModalOverlay #contatosselect,
            #exportContactsModalOverlay #grupospartselect {
                margin-top: 12px;
            }

            /* 导出格式选项 */
            .export-format-options {
                display: flex;
                gap: 20px;
                flex-wrap: wrap;
            }

            .export-format-options .custom-control-inline {
                margin-right: 0;
                padding: 12px 20px;
                background: white;
                border: 2px solid #e9ecef;
                border-radius: 10px;
                transition: all 0.2s ease;
                cursor: pointer;
            }

            .export-format-options .custom-control-inline:hover {
                border-color: #667eea;
                background: rgba(102, 126, 234, 0.05);
                transform: translateY(-2px);
                box-shadow: 0 4px 8px rgba(102, 126, 234, 0.15);
            }

            .export-format-options .custom-control-input:checked ~ .custom-control-label {
                color: #667eea;
                font-weight: 600;
            }

            .export-format-options .custom-control-label {
                cursor: pointer;
                display: flex;
                align-items: center;
                gap: 8px;
                margin-bottom: 0;
                font-size: 14px;
                font-weight: 500;
            }

            .export-format-options .custom-control-label i {
                font-size: 18px;
                color: #667eea;
            }

            /* 复选框样式优化 */
            .export-option-item .custom-checkbox .custom-control-label {
                font-size: 13px;
                color: #64748b;
            }
            
            #exportContactsModalOverlay .export-modal-footer {
                padding: 16px 20px !important;
                background: #f8fafc !important;
                border-top: 1px solid #e2e8f0 !important;
                display: flex !important;
                justify-content: flex-end !important;
                gap: 12px !important;
                flex-shrink: 0 !important;
            }
            
            #exportContactsModalOverlay .export-modal-btn {
                display: flex !important;
                align-items: center !important;
                gap: 8px !important;
                padding: 10px 20px !important;
                border-radius: 10px !important;
                font-size: 14px !important;
                font-weight: 600 !important;
                cursor: pointer !important;
                transition: all 0.2s !important;
                border: none !important;
            }
            
            #exportContactsModalOverlay .export-modal-btn-secondary {
                background: #ffffff !important;
                color: #64748b !important;
                border: 1px solid #e2e8f0 !important;
            }
            
            #exportContactsModalOverlay .export-modal-btn-secondary:hover {
                background: #f1f5f9 !important;
                color: #475569 !important;
            }
            
            #exportContactsModalOverlay .export-modal-btn-primary {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
                color: #ffffff !important;
            }
            
            #exportContactsModalOverlay .export-modal-btn-primary:hover {
                transform: translateY(-1px) !important;
                box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4) !important;
            }
            
            /* 隐藏原有的蓝色卡片头部，因为我们已经有了紫色渐变头部 */
            #exportContactsModalOverlay .col-xl-12.mt-2 {
                display: none !important;
            }
            
            /* 优化单选按钮样式 */
            #exportContactsModalOverlay .custom-control-input:checked ~ .custom-control-label::before {
                background-color: #667eea !important;
                border-color: #667eea !important;
            }
            
            /* 优化选择器样式 */
            #exportContactsModalOverlay .selectize-control {
                margin-top: 8px !important;
                margin-bottom: 8px !important;
            }

            #exportContactsModalOverlay .selectize-input {
                border-radius: 8px !important;
                border: 2px solid #e2e8f0 !important;
                padding: 8px 40px 8px 12px !important;
                min-height: 42px !important;
                background: #ffffff !important;
                transition: all 0.2s ease !important;
            }

            #exportContactsModalOverlay .selectize-input.focus {
                border-color: #667eea !important;
                box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1) !important;
            }

            #exportContactsModalOverlay .selectize-input .item {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
                color: white !important;
                border: none !important;
                border-radius: 6px !important;
                padding: 4px 10px !important;
                margin: 2px 4px 2px 0 !important;
                font-size: 13px !important;
                max-width: 200px !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                white-space: nowrap !important;
                display: inline-flex !important;
                align-items: center !important;
            }

            #exportContactsModalOverlay .selectize-input .item [data-value] {
                max-width: 150px !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                white-space: nowrap !important;
            }

            #exportContactsModalOverlay .selectize-input .item .remove {
                flex-shrink: 0 !important;
                margin-left: 6px !important;
                padding-left: 6px !important;
                border-left: 1px solid rgba(255,255,255,0.3) !important;
            }

            #exportContactsModalOverlay .selectize-dropdown {
                border: 2px solid #667eea !important;
                border-top: none !important;
                border-radius: 0 0 8px 8px !important;
                box-shadow: 0 8px 16px rgba(0,0,0,0.15) !important;
                margin-top: -2px !important;
                z-index: 100000 !important;
            }

            #exportContactsModalOverlay .selectize-dropdown .option {
                padding: 10px 14px !important;
                cursor: pointer !important;
                transition: all 0.2s ease !important;
            }

            #exportContactsModalOverlay .selectize-dropdown .option:hover,
            #exportContactsModalOverlay .selectize-dropdown .option.active {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
                color: white !important;
            }
            
            /* 导出格式选择样式 */
            #exportContactsModalOverlay .form-check-inline {
                margin-right: 20px !important;
            }
            
            #exportContactsModalOverlay .form-check-input:checked {
                background-color: #667eea !important;
                border-color: #667eea !important;
            }
            
            /* Badge 样式 */
            #exportContactsModalOverlay .badge-success {
                background: linear-gradient(135deg, #10b981 0%, #059669 100%) !important;
                padding: 4px 8px !important;
                border-radius: 6px !important;
                font-size: 10px !important;
            }
        `;
        document.head.appendChild(style);
    }
    
    /**
     * 绑定模态框事件
     */
    bindModalEvents() {
        const overlay = document.getElementById('exportContactsModalOverlay');
        const closeBtn = document.getElementById('exportModalCloseBtn');
        const cancelBtn = document.getElementById('exportModalCancelBtn');
        const confirmBtn = document.getElementById('exportModalConfirmBtn');
        
        // 关闭按钮
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.closeCustomModal());
        }
        
        // 取消按钮
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => this.closeCustomModal());
        }
        
        // 确认按钮
        if (confirmBtn) {
            confirmBtn.addEventListener('click', () => this.handleExportConfirm());
        }
        
        // 禁止点击遮罩关闭（用户只能通过按钮或ESC键关闭）
        // if (overlay) {
        //     overlay.addEventListener('click', (e) => {
        //         if (e.target === overlay) {
        //             this.closeCustomModal();
        //         }
        //     });
        // }
        
        // ESC 键关闭
        document.addEventListener('keydown', this._escKeyHandler = (e) => {
            if (e.key === 'Escape') {
                this.closeCustomModal();
            }
        });
    }
    
    /**
     * 关闭自定义模态框
     */
    closeCustomModal() {
        const overlay = document.getElementById('exportContactsModalOverlay');
        if (overlay) {
            overlay.style.animation = 'exportModalFadeIn 0.2s ease-out reverse';
            setTimeout(() => {
                overlay.remove();
            }, 200);
        }
        
        // 移除 ESC 键监听
        if (this._escKeyHandler) {
            document.removeEventListener('keydown', this._escKeyHandler);
            this._escKeyHandler = null;
        }
        
        // 调用取消处理
        this.handleExportCancel();
        
        console.log('[ContactExport] ✅ 自定义模态框已关闭');
    }
    
    /**
     * 创建导出对话框HTML（现代化UI）
     */
    createExportDialogHTML() {
        return `
        <div class="export-modern-ui">
            <!-- 导出类型选择 -->
            <div class="export-section-card">
                <div class="export-section-title">
                    <i class="mdi mdi-format-list-bulleted"></i>
                    <span>选择导出类型</span>
                </div>

                <div class="export-options-list">
                    <!-- 选定联系人 -->
                    <div class="export-option-item">
                        <div class="custom-control custom-radio">
                            <input type="radio" id="${this.exportTypes.SELECTED_CONTACTS}" name="customRadio" class="custom-control-input">
                            <label class="custom-control-label" for="${this.exportTypes.SELECTED_CONTACTS}">
                                <i class="mdi mdi-account-multiple"></i>
                                ${this.getText('selectedContacts')}
                            </label>
                        </div>
                        <div class="form-group mb-0" id="contatosselect" style="display:none;">
                            <select id="selectcontatos" class="selectizecontatos" multiple>
                                <option value="">${this.getText('selectContactsPlaceholder')}</option>
                            </select>
                        </div>
                    </div>

                    <!-- 群组参与者 -->
                    <div class="export-option-item">
                        <div class="custom-control custom-radio">
                            <input type="radio" id="${this.exportTypes.GROUP_PARTICIPANTS}" name="customRadio" class="custom-control-input">
                            <label class="custom-control-label" for="${this.exportTypes.GROUP_PARTICIPANTS}">
                                <i class="mdi mdi-account-group"></i>
                                ${this.getText('groupParticipants')}
                            </label>
                        </div>
                        <div class="form-group mb-0" id="grupospartselect" style="display:none;">
                            <select id="selectpartgrupos" class="selectizepartgrupos" multiple>
                                <option value="">${this.getText('selectGroupsPlaceholder')}</option>
                            </select>
                            <div class="custom-control custom-checkbox mt-2">
                                <input class="custom-control-input" type="checkbox" id="defaultCheck2">
                                <label class="custom-control-label" for="defaultCheck2">
                                    ${this.getText('exportOnlyCount')}
                                </label>
                            </div>
                        </div>
                    </div>

                    <!-- 所有联系人 -->
                    <div class="export-option-item">
                        <div class="custom-control custom-radio">
                            <input type="radio" id="${this.exportTypes.ALL_CONTACTS}" name="customRadio" class="custom-control-input">
                            <label class="custom-control-label" for="${this.exportTypes.ALL_CONTACTS}">
                                <i class="mdi mdi-contacts"></i>
                                ${this.getText('allContacts')}
                            </label>
                        </div>
                    </div>

                    <!-- 所有聊天 -->
                    <div class="export-option-item">
                        <div class="custom-control custom-radio">
                            <input type="radio" id="${this.exportTypes.ALL_CHATS}" name="customRadio" class="custom-control-input">
                            <label class="custom-control-label" for="${this.exportTypes.ALL_CHATS}">
                                <i class="mdi mdi-message-text"></i>
                                ${this.getText('allChats')}
                            </label>
                        </div>
                    </div>

                    <!-- 未保存的联系人 -->
                    <div class="export-option-item">
                        <div class="custom-control custom-radio">
                            <input type="radio" id="${this.exportTypes.UNSAVED_CONTACTS}" name="customRadio" class="custom-control-input">
                            <label class="custom-control-label" for="${this.exportTypes.UNSAVED_CONTACTS}">
                                <i class="mdi mdi-account-question"></i>
                                ${this.getText('unsavedContacts')}
                                <span class="export-badge-new">${this.getText('newBadge')}</span>
                            </label>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 导出格式选择 -->
            <div class="export-section-card mt-3">
                <div class="export-section-title">
                    <i class="mdi mdi-file-export"></i>
                    <span>${this.getText('exportAs')}</span>
                </div>

                <div class="export-format-options">
                    <div class="custom-control custom-radio custom-control-inline">
                        <input class="custom-control-input" type="radio" name="inlineRadios" id="inlineRadios1" value="option1" checked>
                        <label class="custom-control-label" for="inlineRadios1">
                            <i class="mdi mdi-file-excel"></i>
                            XLSX Excel
                        </label>
                    </div>
                    <div class="custom-control custom-radio custom-control-inline">
                        <input class="custom-control-input" type="radio" name="inlineRadios" id="inlineRadios2" value="option2">
                        <label class="custom-control-label" for="inlineRadios2">
                            <i class="mdi mdi-file-delimited"></i>
                            CSV
                        </label>
                    </div>
                </div>
            </div>
        </div>
        `;
    }
    
    /**
     * 初始化对话框内容
     */
    initializeDialogContent() {
        // 隐藏所有选择器
        this.hideAllSelectors();
        
        // 初始化联系人选择器
        this.initializeContactSelector();
        
        // 初始化群组选择器
        this.initializeGroupSelector();
        
        // 设置单选按钮事件监听器
        this.setupRadioButtonListeners();
    }
    
    /**
     * 隐藏所有选择器
     */
    hideAllSelectors() {
        const selectors = ['contatosselect', 'grupospartselect'];
        selectors.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.style.display = 'none';
            }
        });
    }
    
    /**
     * 初始化联系人选择器
     */
    async initializeContactSelector() {
        try {
            console.log('[ContactExport] 初始化联系人选择器...');
            
            const selectElement = document.getElementById('selectcontatos');
            if (!selectElement) {
                console.error('[ContactExport] 找不到联系人选择框元素');
                return;
            }
            
            // 清空现有选项
            selectElement.innerHTML = `<option value="">${this.getText('loadingContacts')}</option>`;
            
            // 获取所有联系人 - 使用多种方法尝试
            const contacts = await this.getAllContactsFromWhatsApp();
            
            if (!contacts || contacts.length === 0) {
                console.warn('[ContactExport] 未找到联系人');
                selectElement.innerHTML = `<option value="">${this.getText('noContactsFound')}</option>`;
                return;
            }
            
            console.log(`[ContactExport] 找到 ${contacts.length} 个联系人`);
            
            // 清空并重新填充选项
            selectElement.innerHTML = `<option value="">${this.getText('selectContactsPlaceholder')}</option>`;
            
            // 添加联系人选项
            contacts.forEach(contact => {
                const option = document.createElement('option');
                option.text = contact.name;
                option.value = contact.id;
                selectElement.appendChild(option);
            });
            
            // 销毁旧的 Selectize 实例
            if (this.selectizeInstances.contacts) {
                try {
                    if (this.selectizeInstances.contacts[0] && this.selectizeInstances.contacts[0].selectize) {
                        this.selectizeInstances.contacts[0].selectize.destroy();
                    }
                } catch (e) {
                    console.warn('[ContactExport] 销毁旧 selectize 实例出错:', e);
                }
            }
            
            // 检查 selectize 是否可用
            if (typeof $ === 'undefined' || typeof $.fn.selectize === 'undefined') {
                console.warn('[ContactExport] Selectize 库不可用，使用基础 select');
                return;
            }
            
            // 初始化新的 Selectize
            this.selectizeInstances.contacts = $('#selectcontatos').selectize({
                plugins: ['remove_button', 'restore_on_backspace'],
                maxItems: null,
                closeAfterSelect: false,
                placeholder: this.getText('selectContactsPlaceholder'),
                onError: function(error) {
                    console.warn('[ContactExport] Selectize 错误:', error);
                }
            });
            
            console.log('[ContactExport] ✅ 联系人选择器初始化完成');
            
        } catch (error) {
            console.error('[ContactExport] 初始化联系人选择器失败:', error);
            this.showNotification(this.getText('failedToLoadContacts'), 'error');
        }
    }
    
    /**
     * 获取联系人显示名称 - 如果名称是Unknown则显示电话号码
     */
    getDisplayName(name, contactId) {
        if (name && name !== 'Unknown') {
            return name;
        }
        // 从contactId中提取电话号码
        if (contactId) {
            const phoneNumber = contactId.replace(/@c\.us$/, '').replace(/@s\.whatsapp\.net$/, '');
            if (phoneNumber && /^\d+$/.test(phoneNumber)) {
                return phoneNumber;
            }
        }
        return name || 'Unknown';
    }

    /**
     * 从 WhatsApp Web 获取所有联系人（使用修复后的安全方法）
     */
    async getAllContactsFromWhatsApp() {
        try {
            console.log('[ContactExport] 🔧 使用修复后的安全方法获取联系人...');
            
            // 🔧 优先使用修复工具的安全方法
            if (window.ContactExportFix && typeof window.ContactExportFix.safeGetAllContacts === 'function') {
                console.log('[ContactExport] 🚀 使用 ContactExportFix 安全方法');
                const contacts = await window.ContactExportFix.safeGetAllContacts();
                
                if (contacts && contacts.length > 0) {
                    console.log(`[ContactExport] ✅ 安全方法成功获取 ${contacts.length} 个联系人`);
                    return contacts.map(contact => {
                        const contactId = contact.id || '';
                        const rawName = contact.name || 'Unknown';
                        return {
                            id: contactId,
                            name: this.getDisplayName(rawName, contactId),
                            number: contact.number || contactId
                        };
                    });
                }
            }
            
            // 🔧 降级：使用修复后的 WPP Bridge Client
            if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                console.log('[ContactExport] 🚀 使用修复后的 WPP Bridge Client');
                
                try {
                    const wppContacts = await window.WPPBridgeClient.getAllContacts();
                    if (wppContacts && Array.isArray(wppContacts) && wppContacts.length > 0) {
                        console.log(`[ContactExport] ✅ Bridge Client 成功获取 ${wppContacts.length} 个联系人`);
                        
                        return wppContacts
                            .filter(contact => {
                                const contactId = contact.id || '';
                                return contactId.includes('@c.us');
                            })
                            .map(contact => {
                                const contactId = contact.id || '';
                                const rawName = contact.name || 'Unknown';
                                return {
                                    id: contactId,
                                    name: this.getDisplayName(rawName, contactId),
                                    number: contact.number || contactId
                                };
                            });
                    }
                } catch (bridgeError) {
                    console.warn('[ContactExport] ⚠️ Bridge Client 获取失败:', bridgeError.message);
                }
            }
            
            // 🔧 最后降级：DOM 扫描
            console.log('[ContactExport] 🚀 使用 DOM 扫描（最后降级方案）');
            const contacts = [];
            const contactElements = document.querySelectorAll('[data-testid="cell-frame-container"]');
            
            contactElements.forEach((element, index) => {
                try {
                    const titleElement = element.querySelector('[data-testid="cell-frame-title"]');
                    const groupIcon = element.querySelector('[data-testid="group-icon"]');
                    
                    if (titleElement && !groupIcon) {
                        const name = titleElement.textContent.trim();
                        if (name && name !== 'WhatsApp' && name !== 'Status') {
                            contacts.push({
                                id: `dom_contact_${index}`,
                                name: name,
                                number: name
                            });
                        }
                    }
                } catch (e) {
                    // 忽略单个元素错误
                }
            });
            
            // 去重
            const uniqueContacts = contacts.reduce((acc, contact) => {
                if (!acc.find(c => c.name === contact.name)) {
                    acc.push(contact);
                }
                return acc;
            }, []);
            
            console.log(`[ContactExport] ⚠️ DOM 扫描获取 ${uniqueContacts.length} 个联系人`);
            return uniqueContacts;
            
        } catch (error) {
            console.error('[ContactExport] ❌ 获取联系人失败:', error);
            return [];
        }
    }
    
    /**
     * 初始化群组选择器 - 与消息群发功能保持一致
     */
    async initializeGroupSelector() {
        try {
            console.log('[ContactExport] 初始化群组选择器（与消息群发一致）...');
            
            const selectElement = document.getElementById('selectpartgrupos');
            if (!selectElement) {
                console.error('[ContactExport] 找不到群组选择框元素');
                return;
            }
            
            // 检查 selectize 是否可用
            if (typeof $ === 'undefined' || typeof $.fn.selectize === 'undefined') {
                console.warn('[ContactExport] Selectize 库不可用，使用基础 select');
                // 降级到基础 select
                const groups = await this.getUniqueGroups();
                selectElement.innerHTML = `<option value="">${this.getText('selectGroupsPlaceholder')}</option>`;
                groups.forEach(group => {
                    const option = document.createElement('option');
                    option.text = group.text;
                    option.value = group.value;
                    selectElement.appendChild(option);
                });
                return;
            }
            
            // 销毁旧的 Selectize 实例
            if (this.selectizeInstances.groups) {
                try {
                    if (this.selectizeInstances.groups[0] && this.selectizeInstances.groups[0].selectize) {
                        this.selectizeInstances.groups[0].selectize.destroy();
                    }
                } catch (e) {
                    console.warn('[ContactExport] 销毁旧群组 selectize 实例出错:', e);
                }
            }
            
            // 获取群组数据 - 使用与消息群发相同的方法
            let groups = await this.getUniqueGroups();
            
            console.log('[ContactExport] 📋 获取到', groups.length, '个群组');
            
            if (groups.length === 0) {
                console.warn('[ContactExport] 没有找到群组');
                groups.push({
                    value: '',
                    text: this.getText('noGroupsFound')
                });
            }
            
            // 初始化 Selectize - 与消息群发配置保持一致
            this.selectizeInstances.groups = $('#selectpartgrupos').selectize({
                plugins: ['remove_button'],
                delimiter: ',',
                persist: false,
                options: groups,
                labelField: 'text',
                valueField: 'value',
                searchField: 'text',
                maxItems: null,
                placeholder: `${this.getText('selectGroupsPlaceholder')} (${groups.length})`,
                render: {
                    option: function(item, escape) {
                        return '<div class="option-item">' +
                               '<i class="mdi mdi-account-group"></i> ' +
                               '<span class="option-text">' + escape(item.text) + '</span>' +
                               '</div>';
                    }
                },
                onFocus: function() {
                    this.open();
                },
                onChange: function(values) {
                    if (values && values.length > 0) {
                        console.log('[ContactExport] 📋 选择的群组:', values);
                    }
                },
                openOnFocus: true,
                hideSelected: false,
                duplicates: false
            });
            
            console.log('[ContactExport] ✅ 群组选择器初始化完成');
            
        } catch (error) {
            console.error('[ContactExport] 初始化群组选择器失败:', error);
            this.showNotification(this.getText('failedToLoadGroups'), 'error');
        }
    }
    
    /**
     * 获取唯一的群组列表（去重）- 与消息群发功能保持一致
     * @returns {Promise<Array>} 去重后的群组数组 [{value: id, text: name}, ...]
     */
    async getUniqueGroups() {
        console.log('[ContactExport] ========================================');
        console.log('[ContactExport] 🚀 开始获取群组列表（与消息群发一致）');
        console.log('[ContactExport] ========================================');

        // 如果有缓存且在5秒内，直接返回缓存
        if (this.groupsCache && (Date.now() - this.groupsCache.timestamp < 5000)) {
            console.log('[ContactExport] ✅ 使用缓存的群组数据，共', this.groupsCache.data.length, '个群组');
            return this.groupsCache.data;
        }

        console.log('[ContactExport] 🔄 缓存过期或不存在，重新获取群组');

        try {
            const groupsMap = new Map();

            // 🔥 方案1: 优先使用 ContactExportFix 安全方法
            if (window.ContactExportFix && typeof window.ContactExportFix.safeGetAllGroups === 'function') {
                console.log('[ContactExport] 🚀 使用 ContactExportFix 安全方法');
                try {
                    const groups = await window.ContactExportFix.safeGetAllGroups();

                    if (groups && groups.length > 0) {
                        console.log(`[ContactExport] ✅ 安全方法成功获取 ${groups.length} 个群组`);

                        groups.forEach((g) => {
                            try {
                                const groupId = g.group_id || g.id || '';
                                const groupName = g.name || g.subject || 'Unknown Group';

                                if (groupId && !groupsMap.has(groupId)) {
                                    groupsMap.set(groupId, {
                                        value: groupId,
                                        text: groupName
                                    });
                                }
                            } catch (e) {
                                console.warn('[ContactExport] 处理群组时出错:', e.message);
                            }
                        });

                        console.log('[ContactExport] ✅ ContactExportFix 群组处理完成:', groupsMap.size);
                    }
                } catch (error) {
                    console.warn('[ContactExport] ContactExportFix 获取群组失败，尝试降级方案:', error);
                }
            }

            // 🔥 方案2: 使用 WPPBridgeClient（降级方案）
            if (groupsMap.size === 0 && window.WPPBridgeClient) {
                console.log('[ContactExport] 🚀 使用 WPPBridgeClient 方法');

                try {
                    if (!window.WPPBridgeClient.isReady) {
                        console.log('[ContactExport] ⏳ 等待桥接客户端就绪...');
                        const maxWaitTime = 3000;
                        const startTime = Date.now();

                        while (!window.WPPBridgeClient.isReady && (Date.now() - startTime < maxWaitTime)) {
                            await new Promise(resolve => setTimeout(resolve, 100));
                        }

                        if (!window.WPPBridgeClient.isReady) {
                            throw new Error('桥接客户端等待超时');
                        }
                    }

                    console.log('[ContactExport] 🚀 调用 WPPBridgeClient.getAllGroups()...');
                    const groups = await window.WPPBridgeClient.getAllGroups();

                    if (Array.isArray(groups)) {
                        groups.forEach((g) => {
                            try {
                                if (!g) return;

                                let chatId = '';
                                if (g.id) {
                                    if (typeof g.id === 'string') {
                                        chatId = g.id;
                                    } else if (typeof g.id === 'object') {
                                        chatId = g.id._serialized || g.id.user || String(g.id);
                                    }
                                } else if (g.group_id) {
                                    chatId = String(g.group_id);
                                }
                                
                                chatId = String(chatId);

                                if (!chatId) return;
                                if (!chatId.includes('@g.us') && !chatId.includes('@c.us')) {
                                    chatId = chatId + '@g.us';
                                }
                                if (!chatId.includes('@g.us')) return;

                                const name = g.name || g.subject || g.formattedTitle || 'Unknown Group';

                                if (!groupsMap.has(chatId)) {
                                    groupsMap.set(chatId, {
                                        value: chatId,
                                        text: name
                                    });
                                }
                            } catch (e) {
                                console.warn('[ContactExport] 处理WPPBridgeClient群组时出错:', e.message);
                            }
                        });

                        console.log('[ContactExport] ✅ WPPBridgeClient 群组处理完成:', groupsMap.size);
                    }
                } catch (error) {
                    console.error('[ContactExport] WPPBridgeClient 获取群组失败:', error);
                }
            }

            // 🔥 方案3: 直接从 Store.Chat 获取（最后降级方案）
            if (groupsMap.size === 0 && window.Store && window.Store.Chat) {
                console.log('[ContactExport] 🚀 使用 Store.Chat 直接获取群组');
                try {
                    const chats = window.Store.Chat.getModelsArray();

                    for (const chat of chats) {
                        if (chat.id && chat.id.server === 'g.us' && chat.isGroup) {
                            const chatId = chat.id._serialized || chat.id.toString();
                            const name = chat.name || chat.formattedTitle || 'Unnamed Group';
                            
                            if (!groupsMap.has(chatId)) {
                                groupsMap.set(chatId, {
                                    value: chatId,
                                    text: name
                                });
                            }
                        }
                    }

                    console.log(`[ContactExport] ✅ Store.Chat 成功获取 ${groupsMap.size} 个群组`);
                } catch (storeError) {
                    console.warn('[ContactExport] ⚠️ Store.Chat 获取失败:', storeError.message);
                }
            }

            // 转换为数组并缓存
            const result = Array.from(groupsMap.values());
            
            // 更新缓存
            this.groupsCache = {
                data: result,
                timestamp: Date.now()
            };

            console.log('[ContactExport] ✅ 群组获取完成，共', result.length, '个群组');
            return result;

        } catch (error) {
            console.error('[ContactExport] ❌ 获取群组失败:', error);
            return [];
        }
    }
    
    /**
     * 设置单选按钮事件监听器
     */
    setupRadioButtonListeners() {
        // 监听单选按钮变化
        const radioButtons = document.querySelectorAll('input[name="customRadio"]');
        radioButtons.forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.handleRadioChange(e.target.id);
            });
        });
    }
    
    /**
     * 处理单选按钮变化
     */
    handleRadioChange(selectedId) {
        // 隐藏所有选择器
        this.hideAllSelectors();
        
        // 显示相应的选择器
        switch (selectedId) {
            case this.exportTypes.SELECTED_CONTACTS:
                document.getElementById('contatosselect').style.display = 'block';
                break;
            case this.exportTypes.GROUP_PARTICIPANTS:
                document.getElementById('grupospartselect').style.display = 'block';
                break;
            // 其他选项不需要显示选择器
        }
    }
    
    /**
     * 处理导出确认
     */
    handleExportConfirm() {
        try {
            // 检查选择的导出类型
            const selectedRadio = document.querySelector('input[name="customRadio"]:checked');
            if (!selectedRadio) {
                this.showNotification(this.getText('selectExportType'), 'error');
                return;
            }
            
            const exportType = selectedRadio.id;
            const isExcel = document.getElementById('inlineRadios1').checked;
            
            // 显示加载状态
            this.showLoadingState();
            
            // 根据导出类型执行相应的导出操作
            this.performExport(exportType, isExcel);
            
        } catch (error) {
            console.error('Export error:', error);
            this.showNotification('导出失败: ' + error.message, 'error');
        }
    }
    
    /**
     * 执行导出操作
     */
    async performExport(exportType, isExcel) {
        let contacts = [];
        
        try {
            switch (exportType) {
                case this.exportTypes.SELECTED_CONTACTS:
                    contacts = await this.exportSelectedContacts();
                    break;
                case this.exportTypes.GROUP_PARTICIPANTS:
                    contacts = await this.exportGroupParticipants();
                    break;
                case this.exportTypes.ALL_CONTACTS:
                    contacts = await this.exportAllContacts();
                    break;
                case this.exportTypes.ALL_CHATS:
                    contacts = await this.exportAllChats();
                    break;
                case this.exportTypes.UNSAVED_CONTACTS:
                    contacts = await this.exportUnsavedContacts();
                    break;
                default:
                    throw new Error('Unsupported export type');
            }
            
            if (contacts.length === 0) {
                this.showNotification(this.getText('noContacts'), 'warning');
                return;
            }
            
            // 导出到文件
            await this.exportToFile(contacts, isExcel, this.getFileName(exportType));
            
            // 显示成功消息
            this.showSuccessMessage();
            
        } catch (error) {
            console.error('Export operation failed:', error);
            this.showNotification(this.getText('exportFailed') + ': ' + error.message, 'error');
        }
    }
    
    /**
     * 导出选定的联系人
     */
    async exportSelectedContacts() {
        const contacts = [];
        const selectizeInstance = this.selectizeInstances.contacts;
        
        if (!selectizeInstance || !selectizeInstance[0] || !selectizeInstance[0].selectize) {
            throw new Error(this.getText('selectContactsFirst'));
        }
        
        const selectedValues = selectizeInstance[0].selectize.getValue();
        if (!selectedValues || selectedValues.length === 0) {
            throw new Error(this.getText('selectContactsFirst'));
        }
        
        console.log(`[ContactExport] 导出 ${selectedValues.length} 个选定的联系人`);
        
        // 获取所有联系人数据
        const allContacts = await this.getAllContactsFromWhatsApp();
        
        selectedValues.forEach(contactId => {
            try {
                // 在已获取的联系人列表中查找
                const contact = allContacts.find(c => c.id === contactId);
                
                if (contact) {
                    contacts.push({
                        NAME: this.getDisplayName(contact.name, contactId),
                        NUMBER: contact.number || contactId
                    });
                } else {
                    console.warn('[ContactExport] 未找到联系人:', contactId);
                }
            } catch (error) {
                console.warn('[ContactExport] 获取联系人出错:', contactId, error);
            }
        });
        
        return contacts;
    }
    
    /**
     * 导出群组参与者（直接从群组ID获取成员信息）
     */
    async exportGroupParticipants() {
        const contacts = [];
        const selectizeInstance = this.selectizeInstances.groups;
        const exportOnlyCount = document.getElementById('defaultCheck2') && document.getElementById('defaultCheck2').checked;

        if (!selectizeInstance || !selectizeInstance[0] || !selectizeInstance[0].selectize) {
            throw new Error(this.getText('selectGroups'));
        }

        const selectedValues = selectizeInstance[0].selectize.getValue();
        if (!selectedValues || selectedValues.length === 0) {
            throw new Error(this.getText('selectGroups'));
        }

        console.log(`[ContactExport] 导出 ${selectedValues.length} 个群组的参与者`);

        for (const groupId of selectedValues) {
            try {
                console.log(`[ContactExport] 正在获取群组 ${groupId} 的参与者...`);

                // 直接从群组ID获取参与者信息
                const groupData = await this.getGroupParticipantsById(groupId);

                if (groupData && groupData.participants && groupData.participants.length > 0) {
                    // 兼容不同数据源的字段名：name 或 groupName
                    const groupName = groupData.groupName || groupData.name || groupId;

                    console.log(`[ContactExport] ✅ 群组 "${groupName}" 有 ${groupData.participants.length} 个成员`);

                    if (exportOnlyCount) {
                        contacts.push({
                            GROUP: groupName,
                            USERS: groupData.participants.length
                        });
                    } else {
                        // 使用 for...of 以支持 async/await
                        for (const participant of groupData.participants) {
                            // 🔑 关键：直接使用 participant.number，因为 wpp-bridge.js 已经转换了 LID
                            // participant.number 已经是真实电话号码（由 WAWebApiContact.getPhoneNumber 转换）
                            const phoneNumber = participant.number || '';
                            const participantId = participant.id || '';

                            console.log('[ContactExport] 📊 参与者数据:', {
                                id: participantId,
                                number: phoneNumber,
                                name: participant.name
                            });

                            const rawName = participant.name || participant.pushname || 'Unknown';
                            contacts.push({
                                NAME: this.getDisplayName(rawName, participantId),
                                NUMBER: participantId.replace(/@.*$/, ''), // WhatsApp ID（去掉后缀）
                                PHONE: phoneNumber ? '+' + phoneNumber : '', // ✅ 直接使用已转换的真实电话号码
                                GROUP: groupName,
                                ADMIN: participant.isAdmin || participant.isSuperAdmin ? 'Yes' : 'No'
                            });
                        }
                    }
                } else {
                    console.warn(`[ContactExport] ⚠️ 群组 ${groupId} 没有参与者数据`);
                }

            } catch (error) {
                console.error('[ContactExport] ❌ 获取群组参与者出错:', groupId, error);
                // 继续处理其他群组
            }
        }

        if (contacts.length === 0) {
            throw new Error('未能获取任何群组参与者信息');
        }

        console.log(`[ContactExport] ✅ 总共导出 ${contacts.length} 条记录`);
        return contacts;
    }

    /**
     * 根据群组ID直接获取群组参与者信息
     */
    async getGroupParticipantsById(groupId) {
        try {
            console.log(`[ContactExport] 🔧 获取群组 ${groupId} 的参与者...`);

            // 方法1: 使用 Store.GroupMetadata 直接获取
            if (window.Store && window.Store.GroupMetadata) {
                console.log('[ContactExport] 🚀 使用 Store.GroupMetadata');
                try {
                    // 确保群组元数据已加载
                    const groupMetadata = await window.Store.GroupMetadata.find(groupId);

                    if (groupMetadata && groupMetadata.participants) {
                        const participants = groupMetadata.participants.map(p => ({
                            id: p.id._serialized || p.id.toString(),
                            number: p.id.user || p.id._serialized,
                            name: p.contact ? (p.contact.name || p.contact.pushname) : '',
                            pushname: p.contact ? p.contact.pushname : '',
                            isAdmin: p.isAdmin || false,
                            isSuperAdmin: p.isSuperAdmin || false
                        }));

                        console.log(`[ContactExport] ✅ Store.GroupMetadata 获取到 ${participants.length} 个参与者`);

                        return {
                            id: groupId,
                            name: groupMetadata.subject || 'Unknown Group',
                            participants: participants
                        };
                    }
                } catch (metadataError) {
                    console.warn('[ContactExport] ⚠️ Store.GroupMetadata 失败:', metadataError.message);
                }
            }

            // 方法2: 使用 Store.Chat 获取群组信息
            if (window.Store && window.Store.Chat) {
                console.log('[ContactExport] 🚀 使用 Store.Chat');
                try {
                    const chat = await window.Store.Chat.find(groupId);

                    if (chat && chat.groupMetadata && chat.groupMetadata.participants) {
                        const participants = chat.groupMetadata.participants.map(p => ({
                            id: p.id._serialized || p.id.toString(),
                            number: p.id.user || p.id._serialized,
                            name: p.contact ? (p.contact.name || p.contact.pushname) : '',
                            pushname: p.contact ? p.contact.pushname : '',
                            isAdmin: p.isAdmin || false,
                            isSuperAdmin: p.isSuperAdmin || false
                        }));

                        console.log(`[ContactExport] ✅ Store.Chat 获取到 ${participants.length} 个参与者`);

                        return {
                            id: groupId,
                            name: chat.name || chat.formattedTitle || 'Unknown Group',
                            participants: participants
                        };
                    }
                } catch (chatError) {
                    console.warn('[ContactExport] ⚠️ Store.Chat 失败:', chatError.message);
                }
            }

            // 方法3: 直接使用 WA-JS (WPP) API
            if (window.WPP && window.WPP.group && window.WPP.group.getParticipants) {
                console.log('[ContactExport] 🚀 使用 WA-JS (WPP) API');
                try {
                    // 获取群组参与者
                    const participants = await window.WPP.group.getParticipants(groupId);
                    
                    // 获取群组信息
                    let groupName = 'Unknown Group';
                    try {
                        if (window.WPP.chat && window.WPP.chat.get) {
                            const chat = await window.WPP.chat.get(groupId);
                            groupName = chat?.name || chat?.subject || chat?.formattedTitle || groupId;
                        }
                    } catch (e) {
                        console.warn('[ContactExport] 获取群组名称失败:', e.message);
                    }
                    
                    if (participants && participants.length > 0) {
                        const formattedParticipants = participants.map(p => ({
                            id: p.id?._serialized || p.id?.toString() || '',
                            number: p.id?.user || '',
                            name: p.contact?.name || p.contact?.pushname || p.contact?.verifiedName || '',
                            pushname: p.contact?.pushname || '',
                            isAdmin: p.isAdmin || false,
                            isSuperAdmin: p.isSuperAdmin || false
                        }));
                        
                        console.log(`[ContactExport] ✅ WA-JS 获取到 ${formattedParticipants.length} 个参与者`);
                        
                        return {
                            id: groupId,
                            name: groupName,
                            participants: formattedParticipants
                        };
                    }
                } catch (wppError) {
                    console.warn('[ContactExport] ⚠️ WA-JS 失败:', wppError.message);
                }
            }

            // 方法4: 使用 WPP Bridge Client
            if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                console.log('[ContactExport] 🚀 使用 WPP Bridge Client');
                try {
                    const groupData = await window.WPPBridgeClient.getGroupParticipants(groupId);

                    if (groupData && groupData.participants) {
                        console.log(`[ContactExport] ✅ Bridge Client 获取到 ${groupData.participants.length} 个参与者`);
                        return groupData;
                    }
                } catch (bridgeError) {
                    console.warn('[ContactExport] ⚠️ Bridge Client 失败:', bridgeError.message);
                }
            }

            // 方法5: 使用 WWebJS API
            if (window.WWebJS && window.WWebJS.getChatById) {
                console.log('[ContactExport] 🚀 使用 WWebJS API');
                try {
                    const chat = await window.WWebJS.getChatById(groupId);

                    if (chat && chat.isGroup && chat.participants) {
                        const participants = chat.participants.map(p => ({
                            id: p.id._serialized,
                            number: p.id.user,
                            name: p.name || p.pushname || '',
                            pushname: p.pushname || '',
                            isAdmin: p.isAdmin || false,
                            isSuperAdmin: p.isSuperAdmin || false
                        }));

                        console.log(`[ContactExport] ✅ WWebJS 获取到 ${participants.length} 个参与者`);

                        return {
                            id: groupId,
                            name: chat.name,
                            participants: participants
                        };
                    }
                } catch (wwebjsError) {
                    console.warn('[ContactExport] ⚠️ WWebJS 失败:', wwebjsError.message);
                }
            }

            console.error(`[ContactExport] ❌ 所有方法均失败，无法获取群组 ${groupId} 的参与者`);
            return null;

        } catch (error) {
            console.error(`[ContactExport] ❌ 获取群组参与者失败:`, error);
            return null;
        }
    }
    
    /**
     * 获取联系人的真实电话号码
     * WhatsApp 现在使用 LID (Linked ID) 格式，需要转换为真实电话号码
     * @param {string} participantId - 参与者ID（可能是 LID 或 @c.us 格式）
     * @returns {Promise<string>} 真实电话号码
     */
    async getRealPhoneNumber(participantId) {
        if (!participantId) return '';

        try {
            // 🔑 方法1: 如果是 LID，使用 WAWebApiContact.getPhoneNumber 转换（最可靠）
            if (participantId.includes('@lid')) {
                console.log('[ContactExport] 🔄 检测到 LID，尝试转换:', participantId);
                try {
                    const WAWebApiContact = window.require('WAWebApiContact');
                    const WAWebWidFactory = window.require('WAWebWidFactory');

                    const wid = WAWebWidFactory.createWid(participantId);
                    const phoneNumberObj = WAWebApiContact.getPhoneNumber(wid);

                    if (phoneNumberObj && phoneNumberObj.user) {
                        console.log('[ContactExport] ✅ LID 转换成功:', phoneNumberObj.user);
                        return '+' + phoneNumberObj.user;
                    } else {
                        console.warn('[ContactExport] ⚠️ LID 转换失败，phoneNumber.user 为空');
                    }
                } catch (lidError) {
                    console.warn('[ContactExport] ⚠️ LID 转换异常:', lidError.message);
                }
            }

            // 方法2: 使用 WPP.contact.getPhoneNumber
            if (window.WPP && window.WPP.contact && typeof window.WPP.contact.getPhoneNumber === 'function') {
                try {
                    const phoneWid = await window.WPP.contact.getPhoneNumber(participantId);
                    if (phoneWid) {
                        // phoneWid 可能是对象或字符串
                        const phoneNumber = phoneWid._serialized || phoneWid.user || phoneWid.toString();
                        if (phoneNumber) {
                            // 提取纯数字电话号码
                            const cleanNumber = phoneNumber.replace(/@c\.us|@s\.whatsapp\.net|@lid/gi, '').replace(/\D/g, '');
                            if (cleanNumber && cleanNumber.length > 5) {
                                return '+' + cleanNumber;
                            }
                        }
                    }
                } catch (e) {
                    console.warn('[ContactExport] WPP.contact.getPhoneNumber 失败:', e.message);
                }
            }

            // 方法3: 从 Store.Contact 获取
            if (window.Store && window.Store.Contact) {
                try {
                    const contact = window.Store.Contact.get(participantId);
                    if (contact) {
                        // 尝试获取 phoneNumber 属性
                        if (contact.phoneNumber) {
                            return '+' + contact.phoneNumber.replace(/\D/g, '');
                        }
                        // 尝试从 id.user 获取（如果是 @c.us 格式）
                        if (contact.id && contact.id.user && !participantId.includes('@lid')) {
                            const user = contact.id.user;
                            if (user && user.length > 5 && /^\d+$/.test(user)) {
                                return '+' + user;
                            }
                        }
                    }
                } catch (e) {
                    console.warn('[ContactExport] Store.Contact 获取失败:', e.message);
                }
            }

            // 方法4: 如果是 @c.us 格式，直接提取号码
            if (participantId.includes('@c.us')) {
                const number = participantId.replace('@c.us', '').replace(/\D/g, '');
                if (number && number.length > 5) {
                    return '+' + number;
                }
            }

            // 方法5: 如果 participantId 本身就是纯数字
            const cleanId = participantId.replace(/@.*$/, '').replace(/\D/g, '');
            if (cleanId && cleanId.length > 5 && cleanId.length < 20) {
                // 可能是真实电话号码
                return '+' + cleanId;
            }

            // 无法获取真实电话号码
            return '';

        } catch (error) {
            console.error('[ContactExport] 获取真实电话号码失败:', error);
            return '';
        }
    }
    
    /**
     * 格式化电话号码（简单格式化，用于备用）
     * @param {string} rawNumber - 原始号码
     * @returns {string} 格式化后的号码
     */
    formatPhoneNumber(rawNumber) {
        if (!rawNumber) return '';
        
        // 移除 @c.us 或 @s.whatsapp.net 后缀
        let phone = rawNumber.toString().replace(/@c\.us|@s\.whatsapp\.net|@g\.us|@lid/gi, '');
        
        // 移除所有非数字字符
        phone = phone.replace(/\D/g, '');
        
        if (!phone || phone.length < 5) return '';
        
        // 添加 + 号前缀
        return '+' + phone;
    }
    
    /**
     * 获取联系人信息（使用桥接机制）
     */
    async getContactInfo(contactId) {
        try {
            // 使用桥接客户端
            if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                const contact = await window.WPPBridgeClient.getContactInfo(contactId);
                const rawName = contact.name || 'Unknown';
                return {
                    name: this.getDisplayName(rawName, contactId),
                    number: contact.number || contactId
                };
            }
            
            // 降级：返回电话号码
            const phoneNumber = this.getDisplayName('Unknown', contactId);
            return {
                name: phoneNumber,
                number: contactId
            };
            
        } catch (error) {
            console.warn('[ContactExport] 获取联系人信息失败:', contactId, error);
            return {
                name: contactId,
                number: contactId
            };
        }
    }
    
    /**
     * 导出所有联系人
     */
    async exportAllContacts() {
        console.log('[ContactExport] 导出所有联系人');
        
        const allContacts = await this.getAllContactsFromWhatsApp();
        
        const contacts = allContacts.map(contact => ({
            NAME: this.getDisplayName(contact.name, contact.id),
            NUMBER: contact.number || contact.id
        }));
        
        console.log(`[ContactExport] 已导出 ${contacts.length} 个联系人`);
        
        return contacts;
    }
    
    /**
     * 导出所有聊天（使用桥接机制）
     */
    async exportAllChats() {
        console.log('[ContactExport] 导出所有聊天');
        const contacts = [];
        
        try {
            // 使用桥接客户端
            if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                const chats = await window.WPPBridgeClient.getAllChats();
                
                if (chats && Array.isArray(chats) && chats.length > 0) {
                    console.log(`[ContactExport] ✅ 获取到 ${chats.length} 个聊天（未过滤）`);
                    
                    // 🔧 过滤：只保留 @c.us 后缀的联系人聊天
                    chats.forEach(chat => {
                        const chatId = chat.id || '';
                        if (chatId.includes('@c.us')) {
                            const rawName = chat.name || 'Unknown';
                            contacts.push({
                                NAME: this.getDisplayName(rawName, chatId),
                                NUMBER: chat.number || chat.id
                            });
                        }
                    });
                    
                    console.log(`[ContactExport] ✅ 已导出 ${contacts.length} 个联系人聊天（仅 @c.us 后缀）`);
                    return contacts;
                }
            } else {
                console.warn('[ContactExport] ⚠️ WPP 桥接客户端未就绪');
            }
            
        } catch (error) {
            console.error('[ContactExport] 导出聊天失败:', error);
        }
        
        return contacts;
    }
    
    /**
     * 导出未保存的联系人（使用桥接机制）
     */
    async exportUnsavedContacts() {
        console.log('[ContactExport] 导出未保存的联系人');
        const contacts = [];
        
        try {
            // 使用桥接客户端
            if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                const unsavedContacts = await window.WPPBridgeClient.getUnsavedContacts();
                
                if (unsavedContacts && Array.isArray(unsavedContacts) && unsavedContacts.length > 0) {
                    console.log(`[ContactExport] ✅ 获取到 ${unsavedContacts.length} 个未保存联系人（未过滤）`);
                    
                    // 🔧 过滤：只保留 @c.us 后缀的联系人
                    unsavedContacts.forEach(contact => {
                        const contactId = contact.id || '';
                        if (contactId.includes('@c.us')) {
                            const rawName = contact.name || 'Unknown';
                            contacts.push({
                                NAME: this.getDisplayName(rawName, contactId),
                                NUMBER: contact.number || contact.id
                            });
                        }
                    });
                    
                    console.log(`[ContactExport] ✅ 已导出 ${contacts.length} 个未保存联系人（仅 @c.us 后缀）`);
                    return contacts;
                }
            } else {
                console.warn('[ContactExport] ⚠️ WPP 桥接客户端未就绪');
            }
            
        } catch (error) {
            console.error('[ContactExport] 导出未保存联系人失败:', error);
        }
        
        return contacts;
    }
    
    /**
     * 导出到文件
     */
    async exportToFile(data, isExcel, filename) {
        // 确保XLSX库已加载
        if (typeof XLSX === 'undefined') {
            if (typeof window.require !== 'undefined') {
                window.XLSX = window.require('xlsx');
            } else {
                throw new Error('XLSX library not available');
            }
        }
        
        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Contacts');
        
        if (isExcel) {
            XLSX.writeFile(workbook, filename + '.xlsx');
        } else {
            XLSX.writeFile(workbook, filename + '.csv', {bookType: 'csv'});
        }
    }
    
    /**
     * 获取文件名
     */
    getFileName(exportType) {
        const timestamp = new Date().toISOString().slice(0, 10);
        const typeNames = {
            [this.exportTypes.SELECTED_CONTACTS]: 'Selected-Contacts',
            [this.exportTypes.GROUP_PARTICIPANTS]: 'Group-Participants',
            [this.exportTypes.ALL_CONTACTS]: 'All-Contacts',
            [this.exportTypes.ALL_CHATS]: 'All-Chats',
            [this.exportTypes.UNSAVED_CONTACTS]: 'Unsaved-Contacts'
        };
        
        return `${typeNames[exportType] || 'Contacts'}-${timestamp}`;
    }
    
    /**
     * 显示加载状态
     */
    showLoadingState() {
        // 使用简洁的 toastr 提示，不使用弹窗
        if (typeof toastr !== 'undefined') {
            toastr.info(this.getText('exporting'));
        }
    }
    
    /**
     * 显示成功消息
     */
    showSuccessMessage() {
        // 使用简洁的 toastr 成功提示，不使用 SweetAlert 弹窗
        if (typeof toastr !== 'undefined') {
            toastr.success(this.getText('exportSuccess'), '', {
                timeOut: 2000,
                positionClass: 'toast-top-right',
                closeButton: true,
                progressBar: true
            });
        } else {
            console.log('✅ Export successful!');
        }
    }
    
    /**
     * 显示通知
     */
    showNotification(message, type = 'info') {
        if (typeof toastr !== 'undefined') {
            toastr[type](message);
        } else {
            console.log(`${type.toUpperCase()}: ${message}`);
        }
    }
    
    /**
     * 处理导出取消
     */
    handleExportCancel() {
        // 清理 Selectize 实例
        Object.keys(this.selectizeInstances).forEach(key => {
            try {
                if (this.selectizeInstances[key] && this.selectizeInstances[key][0] && this.selectizeInstances[key][0].selectize) {
                    this.selectizeInstances[key][0].selectize.destroy();
                }
            } catch (error) {
                console.warn('Error destroying selectize instance:', error);
            }
        });
        this.selectizeInstances = {};
        
        console.log('Export dialog cancelled');
    }
}

// 创建全局实例
window.ContactExportManager = new ContactExportManager();

// 暴露全局函数
window.exportContactsToExcel = function() {
    console.log('[exportContactsToExcel] 调用');
    if (window.ContactExportManager && typeof window.ContactExportManager.showExportDialog === 'function') {
        window.ContactExportManager.showExportDialog();
    } else {
        console.error('[exportContactsToExcel] ContactExportManager 未就绪');
        if (window.ContactExportManager) {
            window.ContactExportManager.showNotification(window.ContactExportManager.getText('exportNotReady'), 'error');
        } else if (typeof toastr !== 'undefined') {
            toastr.error('Export function is not ready');
        }
    }
};

console.log('[ContactExport] ✅ exportContactsToExcel 已注册');

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ContactExportManager;
}
