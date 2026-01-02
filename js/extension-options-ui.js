/**
 * 扩展选项UI模块 - 独立的选项界面管理
 * Extension Options UI Module - Standalone Options Interface Management
 */

window.ExtensionOptionsUI = (function() {
    'use strict';
    
    // 私有变量
    let isInitialized = false;
    
    // 国际化文本对象
    const i18nTexts = {
        en: {
            title: "Extension Options",
            privacy: "Privacy",
            messages: "Messages", 
            advanced: "Advanced",
            theme: "Theme",
            language: "Language",
            languageDesc: "Select interface language",
            debugMode: "Debug Mode",
            debugModeDesc: "Enable debug logs and developer features",
            autoDetect: "Auto Detect",
            save: "Save",
            export: "Export",
            import: "Import",
            close: "Close",
            cancel: "Cancel",
            privacyDesc: "Change your <strong>privacy options</strong> here.",
            messagesDesc: "Configure message and notification settings.",
            advancedDesc: "Advanced configuration options and utilities.",
            themeDesc: "Customize the interface theme and appearance.",
            settingsSaved: "Settings Saved",
            settingsSavedDesc: "Extension settings have been saved successfully!",
            languageChanged: "Language Settings",
            languageChangedDesc: "Language switching will take effect on next page refresh",
            
            // Privacy options
            hideOnlineStatus: "Hide online status (Stealth Mode)",
            hideOnlineStatusDesc: "Hide your online status from other users",
            hideTypingStatus: "Hide typing status",
            hideTypingStatusDesc: "Hide when you are typing a message",
            disableReadReceipts: "Disable read receipts (blue checkmarks)",
            disableReadReceiptsDesc: "Prevent others from seeing that you've read their messages",
            disableAudioListening: "Disable audio played receipts",
            disableAudioListeningDesc: "Prevent others from seeing that you've listened to their voice messages",
            contactOnlineNotify: "Contact online notifications",
            contactOnlineNotifyDesc: "Get notified when any contact comes online or goes offline",
            statusDownload: "Click to download status",
            statusDownloadDesc: "Enable downloading status images and videos by clicking",
            autoRejectCalls: "Auto reject calls",
            autoRejectCallsDesc: "Automatically reject all voice and video calls",
            notificationSound: "Notification sound",
            notificationSoundDesc: "Play sound when receiving notifications",
            unlimitedDelete: "Unlimited message deletion",
            unlimitedDeleteDesc: "Remove time limit for deleting messages",
            showNameInMessage: "Show name in messages",
            showNameInMessageDesc: "Add contact name at the beginning of messages",
            
            // Message options
            enableMessageTags: "Message tags",
            enableMessageTagsDesc: "Enable message tagging feature (%nc for contact name, %nr for real name)",
            enableAutoMessage: "Auto messages",
            enableAutoMessageDesc: "Enable automatic message sending feature",
            
            // Theme options
            currentTheme: "Current Theme",
            lightTheme: "Light Theme",
            darkTheme: "Dark Theme",
            selectCurrentTheme: "Select your preferred theme",
            autoThemeMode: "Auto theme mode",
            autoThemeModeDesc: "Automatically switch theme based on system settings",
            
            // Backup options
            backupImport: "Backup and Import",
            backupImportDesc: "Export or import your extension configuration"
        },
        zh_CN: {
            title: "扩展选项",
            privacy: "隐私",
            messages: "消息",
            advanced: "高级",
            theme: "主题",
            language: "语言",
            languageDesc: "选择界面语言",
            debugMode: "调试模式",
            debugModeDesc: "启用调试日志和开发者功能",
            autoDetect: "自动检测",
            save: "保存",
            export: "导出",
            import: "导入",
            close: "关闭",
            cancel: "取消",
            privacyDesc: "在这里更改您的<strong>隐私选项</strong>。",
            messagesDesc: "配置消息和通知设置。",
            advancedDesc: "高级配置选项和实用工具。",
            themeDesc: "自定义界面主题和外观。",
            settingsSaved: "设置保存",
            settingsSavedDesc: "扩展设置已成功保存！",
            languageChanged: "语言设置",
            languageChangedDesc: "语言切换功能将在下次刷新页面时生效",
            
            // Privacy options
            hideOnlineStatus: "隐藏在线状态（隐身模式）",
            hideOnlineStatusDesc: "向其他用户隐藏您的在线状态",
            hideTypingStatus: "隐藏正在输入状态",
            hideTypingStatusDesc: "隐藏您正在输入消息的状态",
            disableReadReceipts: "禁用已读回执（蓝色勾选）",
            disableReadReceiptsDesc: "防止他人看到您已读取他们的消息",
            disableAudioListening: "禁用音频播放回执",
            disableAudioListeningDesc: "防止他人看到您已收听他们的语音消息",
            contactOnlineNotify: "联系人在线通知",
            contactOnlineNotifyDesc: "当任何联系人上线或离线时获得通知",
            statusDownload: "点击下载状态",
            statusDownloadDesc: "通过点击启用下载状态图片和视频",
            autoRejectCalls: "自动拒绝通话",
            autoRejectCallsDesc: "自动拒绝所有语音和视频通话",
            notificationSound: "通知声音",
            notificationSoundDesc: "接收通知时播放声音",
            unlimitedDelete: "无限制删除消息",
            unlimitedDeleteDesc: "移除删除消息的时间限制",
            showNameInMessage: "消息显示姓名",
            showNameInMessageDesc: "在消息开头添加联系人姓名",
            
            // Message options
            enableMessageTags: "消息标签",
            enableMessageTagsDesc: "启用消息标签功能（%nc代表联系人姓名，%nr代表真实姓名）",
            enableAutoMessage: "自动消息",
            enableAutoMessageDesc: "启用自动消息发送功能",
            
            // Theme options
            currentTheme: "当前主题",
            lightTheme: "浅色主题",
            darkTheme: "深色主题",
            selectCurrentTheme: "选择界面的主题",
            autoThemeMode: "自动主题切换",
            autoThemeModeDesc: "根据系统设置自动切换主题",
            
            // Backup options
            backupImport: "备份和导入",
            backupImportDesc: "导出或导入您的扩展配置"
        },
        pt: {
            title: "Opções da Extensão",
            privacy: "Privacidade",
            messages: "Mensagens",
            advanced: "Avançado",
            theme: "Tema",
            language: "Idioma",
            languageDesc: "Selecionar idioma da interface",
            debugMode: "Modo Debug",
            debugModeDesc: "Ativar logs de debug e recursos de desenvolvedor",
            autoDetect: "Detectar Automaticamente",
            save: "Salvar",
            export: "Exportar",
            import: "Importar",
            close: "Fechar",
            cancel: "Cancelar",
            privacyDesc: "Altere suas <strong>opções de privacidade</strong> aqui.",
            messagesDesc: "Configurar mensagens e notificações.",
            advancedDesc: "Opções avançadas de configuração e utilitários.",
            themeDesc: "Personalizar tema e aparência da interface.",
            settingsSaved: "Configurações Salvas",
            settingsSavedDesc: "As configurações da extensão foram salvas com sucesso!",
            languageChanged: "Configurações de Idioma",
            languageChangedDesc: "A mudança de idioma terá efeito na próxima atualização da página",
            
            // Privacy options
            hideOnlineStatus: "Ocultar status online (Modo Invisível)",
            hideOnlineStatusDesc: "Ocultar seu status online de outros usuários",
            hideTypingStatus: "Ocultar status de digitação",
            hideTypingStatusDesc: "Ocultar quando você está digitando uma mensagem",
            disableReadReceipts: "Desativar confirmações de leitura (tiques azuis)",
            disableReadReceiptsDesc: "Impedir que outros vejam que você leu suas mensagens",
            disableAudioListening: "Desativar confirmações de áudio reproduzido",
            disableAudioListeningDesc: "Impedir que outros vejam que você ouviu suas mensagens de voz",
            contactOnlineNotify: "Notificações de contato online",
            contactOnlineNotifyDesc: "Ser notificado quando qualquer contato fica online ou offline",
            statusDownload: "Clique para baixar status",
            statusDownloadDesc: "Ativar download de imagens e vídeos de status clicando",
            autoRejectCalls: "Rejeitar chamadas automaticamente",
            autoRejectCallsDesc: "Rejeitar automaticamente todas as chamadas de voz e vídeo",
            notificationSound: "Som de notificação",
            notificationSoundDesc: "Tocar som ao receber notificações",
            unlimitedDelete: "Exclusão ilimitada de mensagens",
            unlimitedDeleteDesc: "Remover limite de tempo para excluir mensagens",
            showNameInMessage: "Mostrar nome nas mensagens",
            showNameInMessageDesc: "Adicionar nome do contato no início das mensagens",
            
            // Message options
            enableMessageTags: "Tags de mensagem",
            enableMessageTagsDesc: "Ativar recurso de tags de mensagem (%nc para nome do contato, %nr para nome real)",
            enableAutoMessage: "Mensagens automáticas",
            enableAutoMessageDesc: "Ativar recurso de envio automático de mensagens",
            
            // Theme options
            currentTheme: "Tema Atual",
            lightTheme: "Tema Claro",
            darkTheme: "Tema Escuro",
            selectCurrentTheme: "Selecione seu tema preferido",
            autoThemeMode: "Modo de tema automático",
            autoThemeModeDesc: "Alternar tema automaticamente baseado nas configurações do sistema",
            
            // Backup options
            backupImport: "Backup e Importação",
            backupImportDesc: "Exportar ou importar suas configurações da extensão"
        },
        es: {
            title: "Opciones de Extensión",
            privacy: "Privacidad",
            messages: "Mensajes",
            advanced: "Avanzado",
            language: "Idioma",
            languageDesc: "Seleccionar idioma de interfaz",
            debugMode: "Modo Debug",
            debugModeDesc: "Habilitar logs de debug y características de desarrollador",
            autoDetect: "Detectar Automáticamente",
            save: "Guardar",
            export: "Exportar",
            import: "Importar",
            close: "Cerrar",
            privacyDesc: "Cambia tus <strong>opciones de privacidad</strong> aquí.",
            messagesDesc: "Configurar mensajes y notificaciones.",
            advancedDesc: "Opciones avanzadas de configuración y utilidades.",
            settingsSaved: "Configuraciones Guardadas",
            settingsSavedDesc: "¡Las configuraciones de la extensión se han guardado exitosamente!",
            languageChanged: "Configuraciones de Idioma",
            languageChangedDesc: "El cambio de idioma tendrá efecto en la próxima actualización de página"
        },
        fr: {
            title: "Options d'Extension",
            privacy: "Confidentialité",
            messages: "Messages",
            advanced: "Avancé",
            language: "Langue",
            languageDesc: "Sélectionner la langue de l'interface",
            debugMode: "Mode Debug",
            debugModeDesc: "Activer les logs de debug et les fonctionnalités développeur",
            autoDetect: "Détecter Automatiquement",
            save: "Sauvegarder",
            export: "Exporter",
            import: "Importer",
            close: "Fermer",
            privacyDesc: "Changez vos <strong>options de confidentialité</strong> ici.",
            messagesDesc: "Configurer les messages et notifications.",
            advancedDesc: "Options avancées de configuration et utilitaires.",
            settingsSaved: "Paramètres Sauvegardés",
            settingsSavedDesc: "Les paramètres de l'extension ont été sauvegardés avec succès!",
            languageChanged: "Paramètres de Langue",
            languageChangedDesc: "Le changement de langue prendra effet lors du prochain rafraîchissement de page"
        }
    };

    // 获取当前语言
    function getCurrentLanguage() {
        const savedSettings = localStorage.getItem('whatsup-extension-settings');
        if (savedSettings) {
            const settings = DataUtils.safeJsonParse(savedSettings);
            if (settings && settings.currentLanguage && settings.currentLanguage !== 'auto') {
                return settings.currentLanguage;
            }
        }
        
        // 自动检测语言
        const browserLang = navigator.language || navigator.userLanguage || 'en';
        const fullLang = browserLang.toLowerCase();
        
        if (fullLang.includes('zh')) {
            return 'zh_CN';
        }
        
        const langCode = fullLang.split(/[^a-z]/)[0];
        const supportedLangs = ['en', 'pt', 'es', 'fr'];
        return supportedLangs.includes(langCode) ? langCode : 'en';
    }

    // 获取本地化文本
    function getText(key) {
        const currentLang = getCurrentLanguage();
        return i18nTexts[currentLang]?.[key] || i18nTexts.en[key] || key;
    }
    
    // 公共API
    const API = {
        // 初始化模块
        init: function() {
            if (isInitialized) {
                if (window.WupeDebug) {
                    WupeDebug.log('✅ Extension Options UI already initialized');
                }
                return Promise.resolve();
            }
            
            isInitialized = true;
            
            return Promise.resolve();
        },
        
        // 显示选项界面
        show: function() {
            if (window.WupeDebug) {
                WupeDebug.log('🔧 Showing direct options UI');
            }
            
            // 移除现有模态框
            const existingModal = document.getElementById('direct-extension-options-modal');
            if (existingModal) {
                existingModal.remove();
            }
            
            // 创建选项模态框HTML
            const modalHTML = `
                <div id="direct-extension-options-modal" style="
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0,0,0,0.5);
                    z-index: 9999;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                ">
                    <div style="
                        background: white;
                        border-radius: 12px;
                        max-width: 800px;
                        width: 90%;
                        max-height: 80%;
                        overflow: hidden;
                        box-shadow: 0 10px 25px rgba(0,0,0,0.2);
                    ">
                        <!-- 模态框头部 -->
                        <div style="
                            background: linear-gradient(135deg, #25d366 0%, #128c7e 100%);
                            color: white;
                            padding: 20px 24px;
                            display: flex;
                            justify-content: space-between;
                            align-items: center;
                        ">
                            <h3 style="margin: 0; font-weight: 600; font-size: 18px;">
                                <i style="margin-right: 8px;">🔧</i>${getText('title')}
                            </h3>
                            <button id="direct-options-close-btn" style="
                                background: none;
                                border: none;
                                color: white;
                                font-size: 24px;
                                cursor: pointer;
                                padding: 0;
                                opacity: 0.9;
                            ">&times;</button>
                        </div>
                        
                        <!-- 标签页导航 -->
                        <div style="
                            border-bottom: 1px solid #e9ecef;
                            background: #f8f9fa;
                            display: flex;
                        ">
                            <button class="direct-tab-btn active" data-tab="privacy" style="
                                background: none;
                                border: none;
                                padding: 16px 20px;
                                cursor: pointer;
                                color: #25d366;
                                font-weight: 500;
                                border-bottom: 3px solid #25d366;
                            ">🔒 ${getText('privacy')}</button>
                            <button class="direct-tab-btn" data-tab="advanced" style="
                                background: none;
                                border: none;
                                padding: 16px 20px;
                                cursor: pointer;
                                color: #6c757d;
                                font-weight: 500;
                                border-bottom: 3px solid transparent;
                            ">⚙️ ${getText('advanced')}</button>
                        </div>
                        
                        <!-- 标签页内容 -->
                        <div style="padding: 24px; max-height: 500px; overflow-y: auto;">
                            ${generateOptionsContent()}
                        </div>
                        
                        <!-- 模态框底部 -->
                        <div style="
                            border-top: 1px solid #e9ecef;
                            padding: 20px 24px;
                            background: #f8f9fa;
                            display: flex;
                            gap: 10px;
                            justify-content: flex-end;
                        ">
                            <button id="direct-options-cancel-btn" style="
                                padding: 10px 20px;
                                border: 1px solid #ddd;
                                background: white;
                                border-radius: 6px;
                                cursor: pointer;
                                font-weight: 500;
                            ">${getText('cancel')}</button>
                            <button id="direct-options-save-btn" style="
                                padding: 10px 20px;
                                border: none;
                                background: #25d366;
                                color: white;
                                border-radius: 6px;
                                cursor: pointer;
                                font-weight: 500;
                            ">${getText('save')}</button>
                        </div>
                    </div>
                </div>
            `;
            
            // 添加到页面
            document.body.insertAdjacentHTML('beforeend', modalHTML);
            
            // 绑定事件
            bindEvents();
            
            // 加载保存的设置
            loadSettings();
        },
        
        // 检查是否已初始化
        isInitialized: function() {
            return isInitialized;
        }
    };
    
    // 生成选项内容
    function generateOptionsContent() {
        return `
            <!-- 隐私设置面板 -->
            <div id="direct-tab-privacy" class="direct-tab-content">
                <div style="background: #f8f9fa; padding: 16px; border-radius: 8px; border-left: 4px solid #25d366; margin-bottom: 20px;">
                    <p style="margin: 0; color: #495057; font-size: 14px;">${getText('privacyDesc')}</p>
                </div>
                
                <div style="margin-bottom: 20px;">
                    <label style="display: flex; align-items: center; margin-bottom: 15px; cursor: pointer;">
                        <input type="checkbox" id="direct-contactOnlineNotify" style="margin-right: 12px; transform: scale(1.2);">
                        <div>
                            <div style="font-weight: 500; font-size: 15px; color: #333;">${getText('contactOnlineNotify')}</div>
                            <div style="font-size: 13px; color: #6c757d; margin-top: 4px;">${getText('contactOnlineNotifyDesc')}</div>
                        </div>
                    </label>
                    
                    <label style="display: flex; align-items: center; margin-bottom: 15px; cursor: pointer;">
                        <input type="checkbox" id="direct-statusDownload" style="margin-right: 12px; transform: scale(1.2);">
                        <div>
                            <div style="font-weight: 500; font-size: 15px; color: #333;">${getText('statusDownload')}</div>
                            <div style="font-size: 13px; color: #6c757d; margin-top: 4px;">${getText('statusDownloadDesc')}</div>
                        </div>
                    </label>
                    
                    <label style="display: flex; align-items: center; margin-bottom: 15px; cursor: pointer;">
                        <input type="checkbox" id="direct-autoRejectCalls" style="margin-right: 12px; transform: scale(1.2);">
                        <div>
                            <div style="font-weight: 500; font-size: 15px; color: #333;">${getText('autoRejectCalls')}</div>
                            <div style="font-size: 13px; color: #6c757d; margin-top: 4px;">${getText('autoRejectCallsDesc')}</div>
                        </div>
                    </label>
                    
                    <label style="display: flex; align-items: center; margin-bottom: 15px; cursor: pointer;">
                        <input type="checkbox" id="direct-notificationSound" style="margin-right: 12px; transform: scale(1.2);">
                        <div>
                            <div style="font-weight: 500; font-size: 15px; color: #333;">${getText('notificationSound')}</div>
                            <div style="font-size: 13px; color: #6c757d; margin-top: 4px;">${getText('notificationSoundDesc')}</div>
                        </div>
                    </label>
                    
                    <label style="display: flex; align-items: center; margin-bottom: 15px; cursor: pointer;">
                        <input type="checkbox" id="direct-unlimitedDelete" style="margin-right: 12px; transform: scale(1.2);">
                        <div>
                            <div style="font-weight: 500; font-size: 15px; color: #333;">${getText('unlimitedDelete')}</div>
                            <div style="font-size: 13px; color: #6c757d; margin-top: 4px;">${getText('unlimitedDeleteDesc')}</div>
                        </div>
                    </label>
                    
                    <label style="display: flex; align-items: center; margin-bottom: 15px; cursor: pointer;">
                        <input type="checkbox" id="direct-showNameInMessage" style="margin-right: 12px; transform: scale(1.2);">
                        <div>
                            <div style="font-weight: 500; font-size: 15px; color: #333;">${getText('showNameInMessage')}</div>
                            <div style="font-size: 13px; color: #6c757d; margin-top: 4px;">${getText('showNameInMessageDesc')}</div>
                        </div>
                    </label>
                </div>
            </div>
            
            <!-- 高级设置面板 -->
            <div id="direct-tab-advanced" class="direct-tab-content" style="display: none;">
                <div style="background: #f8f9fa; padding: 16px; border-radius: 8px; border-left: 4px solid #dc3545; margin-bottom: 20px;">
                    <p style="margin: 0; color: #495057; font-size: 14px;">${getText('advancedDesc')}</p>
                </div>
                
                <div style="margin-bottom: 20px;">
                    <label style="font-weight: 600; font-size: 15px; color: #333; margin-bottom: 12px; display: block;">${getText('language')}</label>
                    <select id="direct-currentLanguage" style="
                        width: 100%;
                        border-radius: 8px;
                        border: 1px solid #ddd;
                        padding: 12px 16px;
                        font-size: 14px;
                        background: white;
                    ">
                        <option value="auto">${getText('autoDetect')}</option>
                        <option value="zh_CN">简体中文</option>
                        <option value="en">English</option>
                        <option value="pt">Português</option>
                        <option value="es">Español</option>
                        <option value="fr">Français</option>
                    </select>
                    <div style="font-size: 13px; color: #6c757d; margin-top: 8px;">${getText('languageDesc')}</div>
                </div>
                
                
                <div style="margin-top: 30px;">
                    <label style="font-weight: 600; font-size: 15px; color: #333; margin-bottom: 12px; display: block;">${getText('backupImport')}</label>
                    <div style="display: flex; gap: 10px; margin-bottom: 10px;">
                        <button id="direct-export-btn" style="
                            padding: 10px 16px;
                            border: 1px solid #25d366;
                            background: white;
                            color: #25d366;
                            border-radius: 6px;
                            cursor: pointer;
                            font-size: 14px;
                        ">📥 ${getText('export')}</button>
                        <button id="direct-import-btn" style="
                            padding: 10px 16px;
                            border: 1px solid #6c757d;
                            background: white;
                            color: #6c757d;
                            border-radius: 6px;
                            cursor: pointer;
                            font-size: 14px;
                        ">📤 ${getText('import')}</button>
                        <input type="file" id="direct-import-file" accept=".json" style="display: none;">
                    </div>
                    <div style="font-size: 13px; color: #6c757d;">${getText('backupImportDesc')}</div>
                </div>
            </div>
        `;
    }
    
    // 绑定事件
    function bindEvents() {
        const modal = document.getElementById('direct-extension-options-modal');
        if (!modal) return;
        
        // 关闭按钮
        const closeBtn = modal.querySelector('#direct-options-close-btn');
        const cancelBtn = modal.querySelector('#direct-options-cancel-btn');
        
        if (closeBtn) closeBtn.addEventListener('click', closeModal);
        if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
        
        // 保存按钮
        const saveBtn = modal.querySelector('#direct-options-save-btn');
        if (saveBtn) saveBtn.addEventListener('click', saveSettings);
        
        // 标签页切换
        const tabBtns = modal.querySelectorAll('.direct-tab-btn');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetTab = btn.dataset.tab;
                switchTab(targetTab);
            });
        });
        
        // 导出/导入按钮
        const exportBtn = modal.querySelector('#direct-export-btn');
        const importBtn = modal.querySelector('#direct-import-btn');
        const importFile = modal.querySelector('#direct-import-file');
        
        if (exportBtn) exportBtn.addEventListener('click', exportSettings);
        if (importBtn) importBtn.addEventListener('click', () => importFile.click());
        if (importFile) importFile.addEventListener('change', importSettings);
        
        // 语言选择器 - 只记录选择，不立即保存
        const languageSelect = modal.querySelector('#direct-currentLanguage');
        // 语言切换逻辑已移至 Save 按钮处理
    }
    
    // 切换标签页
    function switchTab(targetTab) {
        const modal = document.getElementById('direct-extension-options-modal');
        if (!modal) return;
        
        // 切换按钮状态
        const tabBtns = modal.querySelectorAll('.direct-tab-btn');
        tabBtns.forEach(btn => {
            if (btn.dataset.tab === targetTab) {
                btn.style.color = '#25d366';
                btn.style.borderBottom = '3px solid #25d366';
                btn.classList.add('active');
            } else {
                btn.style.color = '#6c757d';
                btn.style.borderBottom = '3px solid transparent';
                btn.classList.remove('active');
            }
        });
        
        // 切换内容面板
        const tabContents = modal.querySelectorAll('.direct-tab-content');
        tabContents.forEach(content => {
            if (content.id === `direct-tab-${targetTab}`) {
                content.style.display = 'block';
            } else {
                content.style.display = 'none';
            }
        });
    }
    
    // 加载设置
    function loadSettings() {
        try {
            const savedSettings = localStorage.getItem('whatsup-extension-settings');
            let settings = {};
            
            if (savedSettings) {
                settings = JSON.parse(savedSettings);
            }
            
            // ⭐ 从原版localStorage键读取隐私设置（优先级更高，确保同步）
            const privacyKeyMap = {
                'hideOnlineStatus': 'esconderonline',
                'hideTypingStatus': 'esconderdigitando',
                'disableReadReceipts': 'habilitatickazul',
                'disableAudioListening': 'hideAudioListening',
                'disableStatusViewed': 'disableStatusViewed'
            };
            
            Object.keys(privacyKeyMap).forEach(newKey => {
                const oldKey = privacyKeyMap[newKey];
                const oldValue = localStorage.getItem(oldKey);
                
                if (oldValue === 'true') {
                    settings[newKey] = true;
                } else if (oldValue === null && settings[newKey] === undefined) {
                    settings[newKey] = false;
                }
            });
            
            // 加载所有设置到UI
            Object.keys(settings).forEach(key => {
                const element = document.getElementById(`direct-${key}`);
                if (element) {
                    if (element.type === 'checkbox') {
                        element.checked = Boolean(settings[key]);
                    } else {
                        element.value = settings[key] || '';
                    }
                }
            });
            
            console.log('📖 已加载设置:', settings);
            
        } catch (error) {
            console.error('Failed to load settings:', error);
        }
    }
    
    /**
     * 同步隐私设置到原版WhatsUp使用的localStorage键名
     * 这样拦截器可以实时读取并应用设置
     */
    function syncPrivacySettingsToLocalStorage(settings) {
        // 映射新键名到原版localStorage键名
        const privacyKeyMap = {
            'hideOnlineStatus': 'esconderonline',
            'hideTypingStatus': 'esconderdigitando',
            'disableReadReceipts': 'habilitatickazul',
            'disableAudioListening': 'hideAudioListening',
            'disableStatusViewed': 'disableStatusViewed'
        };
        
        console.log('🔄 同步隐私设置到localStorage...');
        
        // 同步每个隐私设置
        Object.keys(privacyKeyMap).forEach(newKey => {
            const oldKey = privacyKeyMap[newKey];
            const value = settings[newKey];
            
            if (value) {
                localStorage.setItem(oldKey, 'true');
                console.log(`  ✅ ${newKey}: 已启用 (localStorage: ${oldKey}=true)`);
            } else {
                localStorage.removeItem(oldKey);
                console.log(`  ❌ ${newKey}: 已禁用 (localStorage: ${oldKey}=已移除)`);
            }
        });
        
        // 发送事件通知拦截器重新应用设置
        try {
            window.dispatchEvent(new CustomEvent('WUPE_PRIVACY_SETTINGS_UPDATED', {
                detail: { 
                    settings: settings,
                    timestamp: Date.now()
                }
            }));
            console.log('📨 已发送隐私设置更新事件');
        } catch (error) {
            console.warn('⚠️ 发送事件失败:', error);
        }
    }
    
    // 保存设置
    function saveSettings() {
        try {
            // 获取当前保存的语言
            let oldLanguage = null;
            try {
                const savedSettings = localStorage.getItem('whatsup-extension-settings');
                if (savedSettings) {
                    const parsed = JSON.parse(savedSettings);
                    oldLanguage = parsed.currentLanguage;
                }
            } catch (e) {
                console.warn('Failed to get old language:', e);
            }
            
            const settings = {};
            
            // 收集所有设置
            const checkboxes = document.querySelectorAll('#direct-extension-options-modal input[type="checkbox"]');
            checkboxes.forEach(checkbox => {
                const key = checkbox.id.replace('direct-', '');
                settings[key] = checkbox.checked;
            });
            
            const selects = document.querySelectorAll('#direct-extension-options-modal select');
            selects.forEach(select => {
                const key = select.id.replace('direct-', '');
                settings[key] = select.value;
            });
            
            // 检查语言是否改变
            const newLanguage = settings.currentLanguage;
            const languageChanged = oldLanguage !== newLanguage;
            
            // 保存到localStorage
            localStorage.setItem('whatsup-extension-settings', JSON.stringify(settings));
            
            // ⭐ 同步隐私设置到原版WhatsUp使用的localStorage键名
            // 这样拦截器可以实时读取到最新设置
            syncPrivacySettingsToLocalStorage(settings);
            
            if (window.WupeDebug) {
                WupeDebug.log('Settings saved:', settings);
            }
            
            // 如果语言改变了，应用新语言
            if (languageChanged && newLanguage) {
                if (window.WupeDebug) {
                    WupeDebug.log(`Language changed from ${oldLanguage} to ${newLanguage}`);
                }
                
                // 清除 i18n 缓存
                if (window.i18n && typeof window.i18n.clearCache === 'function') {
                    window.i18n.clearCache();
                    if (window.WupeDebug) {
                        WupeDebug.log('✓ i18n cache cleared');
                    }
                }
                
                // 关闭模态框（先关闭，避免干扰）
                closeModal();
                
                // 延迟执行语言更新，确保 localStorage 已保存
                setTimeout(() => {
                    // 通知所有模块更新语言
                    if (window.SendToNonContactModule && window.SendToNonContactModule.ui) {
                        window.SendToNonContactModule.ui.updateLanguage();
                        if (window.WupeDebug) {
                            WupeDebug.log('✓ SendToNonContact module language updated');
                        }
                    }
                    
                    // 重新渲染主菜单以应用新语言
                    if (window.main && window.main.ui && typeof window.main.ui.setupDropdownMenu === 'function') {
                        try {
                            console.log('🔄 重新渲染菜单栏以应用新语言...');
                            window.main.ui.setupDropdownMenu();
                            if (window.WupeDebug) {
                                WupeDebug.log('✓ Main menu re-rendered with new language');
                            }
                            console.log('✅ 菜单栏已更新语言');
                        } catch (error) {
                            console.warn('⚠️ Failed to re-render main menu:', error);
                        }
                    } else if (window.WhatsUpPlusUI && typeof window.WhatsUpPlusUI.renderDropdownMenu === 'function') {
                        try {
                            window.WhatsUpPlusUI.renderDropdownMenu();
                            if (window.WupeDebug) {
                                WupeDebug.log('✓ Main menu re-rendered with new language (fallback)');
                            }
                        } catch (error) {
                            console.warn('⚠️ Failed to re-render main menu (fallback):', error);
                        }
                    } else {
                        console.warn('⚠️ 菜单渲染函数不可用，菜单栏语言可能需要刷新页面才能更新');
                        if (window.WupeDebug) {
                            WupeDebug.log('ℹ️ Menu render functions not available, menu language may need page refresh');
                        }
                    }
                    
                    // 取消语言变更提示，直接刷新
                    // showNotification(getText('languageChanged'), getText('languageChangedDesc') + ' - 正在刷新页面...', 'success');
                    
                    // 立即刷新页面使设置生效
                    setTimeout(() => {
                        window.location.reload();
                    }, 500);
                }, 100);
                
            } else {
                // 取消普通保存提示，直接刷新
                // showNotification(getText('settingsSaved'), getText('settingsSavedDesc') + ' - 正在刷新页面...', 'success');
                
                // 关闭模态框
                closeModal();
                
                // 立即刷新页面使设置生效
                setTimeout(() => {
                    window.location.reload();
                }, 300);
            }
            
        } catch (error) {
            console.error('Failed to save settings:', error);
            showNotification('保存失败', '设置保存失败，请重试', 'error');
        }
    }
    
    // 导出设置 - 使用完整的备份管理器
    async function exportSettings() {
        try {
            console.log('📤 触发完整备份导出...');
            
            // 检查备份管理器是否已加载
            if (window.BackupManagerLazyLoader) {
                // 使用懒加载器加载并执行导出
                const backupManager = await window.BackupManagerLazyLoader.load();
                if (backupManager && typeof backupManager.exportSettings === 'function') {
                    await backupManager.exportSettings();
                    console.log('✅ 备份导出完成');
                } else {
                    throw new Error('Backup Manager not properly loaded');
                }
            } else if (window.BackupManager && typeof window.BackupManager.exportSettings === 'function') {
                // 直接使用已加载的备份管理器
                await window.BackupManager.exportSettings();
                console.log('✅ 备份导出完成');
            } else {
                // 降级方案：只导出extension-settings
                console.warn('⚠️ 备份管理器未加载，使用降级方案');
                exportSettingsSimple();
            }
        } catch (error) {
            console.error('❌ 导出失败:', error);
            showNotification('导出失败', '备份导出失败: ' + error.message, 'error');
        }
    }
    
    // 简单导出（降级方案）
    function exportSettingsSimple() {
        try {
            const savedSettings = localStorage.getItem('whatsup-extension-settings');
            const settings = savedSettings ? JSON.parse(savedSettings) : {};
            
            // 添加导出时间戳
            settings._exportMetadata = {
                timestamp: Date.now(),
                version: '1.0.0',
                exportType: 'simple'
            };
            
            const dataStr = JSON.stringify(settings, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            
            const downloadLink = document.createElement('a');
            downloadLink.href = URL.createObjectURL(dataBlob);
            downloadLink.download = `whatsup-settings-${new Date().toISOString().slice(0, 10)}.json`;
            downloadLink.click();
            
            showNotification('导出成功', '设置已导出到文件（简化版）', 'success');
        } catch (error) {
            console.error('Simple export failed:', error);
            showNotification('导出失败', '设置导出失败', 'error');
        }
    }
    
    // 导入设置 - 使用完整的备份管理器
    async function importSettings(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        try {
            console.log('📥 触发完整备份导入...');
            
            // 检查备份管理器是否已加载
            if (window.BackupManagerLazyLoader) {
                // 使用懒加载器加载并执行导入
                const backupManager = await window.BackupManagerLazyLoader.load();
                if (backupManager && typeof backupManager.importSettings === 'function') {
                    await backupManager.importSettings(file);
                    console.log('✅ 备份导入完成');
                    
                    // 导入成功后提示刷新页面
                    setTimeout(() => {
                        showImportSuccessWithRefresh();
                    }, 1000);
                } else {
                    throw new Error('Backup Manager not properly loaded');
                }
            } else if (window.BackupManager && typeof window.BackupManager.importSettings === 'function') {
                // 直接使用已加载的备份管理器
                await window.BackupManager.importSettings(file);
                console.log('✅ 备份导入完成');
                
                // 导入成功后提示刷新页面
                setTimeout(() => {
                    showImportSuccessWithRefresh();
                }, 1000);
            } else {
                // 降级方案：只导入extension-settings
                console.warn('⚠️ 备份管理器未加载，使用降级方案');
                importSettingsSimple(file);
            }
        } catch (error) {
            console.error('❌ 导入失败:', error);
            showNotification('导入失败', '备份导入失败: ' + error.message, 'error');
        }
    }
    
    // 简单导入（降级方案）
    function importSettingsSimple(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const settings = JSON.parse(e.target.result);
                
                // 移除元数据
                if (settings._exportMetadata) {
                    delete settings._exportMetadata;
                }
                
                localStorage.setItem('whatsup-extension-settings', JSON.stringify(settings));
                
                // 重新加载设置到界面
                loadSettings();
                
                showNotification('导入成功', '设置已成功导入（简化版）', 'success');
            } catch (error) {
                console.error('Simple import failed:', error);
                showNotification('导入失败', '设置文件格式错误', 'error');
            }
        };
        reader.readAsText(file);
    }
    
    // 显示导入成功并提示刷新
    function showImportSuccessWithRefresh() {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: getText('importButton'),
                html: getText('importSuccess') + '<br><br><strong>建议刷新页面以应用所有设置</strong>',
                icon: 'success',
                showCancelButton: true,
                confirmButtonText: '立即刷新',
                cancelButtonText: '稍后刷新',
                confirmButtonColor: '#25d366'
            }).then((result) => {
                if (result.isConfirmed) {
                    window.location.reload();
                }
            });
        } else {
            showNotification('导入成功', '设置已成功导入！建议刷新页面', 'success');
        }
    }
    
    // 关闭模态框
    function closeModal() {
        const modal = document.getElementById('direct-extension-options-modal');
        if (modal) {
            modal.remove();
        }
    }
    
    // 显示通知
    function showNotification(title, message, type = 'info') {
        // 使用ExtensionUI的通知方法
        if (window.ExtensionUI && typeof window.ExtensionUI.showNotification === 'function') {
            window.ExtensionUI.showNotification(title, message, type);
        } else {
            // 后备方案
            if (window.WupeDebug) {
                WupeDebug.log(`[${type.toUpperCase()}] ${title}: ${message}`);
            }
            if (typeof toastr !== 'undefined') {
                toastr[type] ? toastr[type](message, title) : toastr.info(message, title);
            } else if (window.Swal) {
                Swal.fire({
                    icon: type === 'error' ? 'error' : type === 'warning' ? 'warning' : type === 'success' ? 'success' : 'info',
                    title: title,
                    text: message,
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            } else {
                // 完全不使用alert，只输出到控制台
                if (window.WupeDebug) {
                    WupeDebug.log(`[NOTIFICATION] ${title}: ${message}`);
                }
            }
        }
    }
    
    return API;
})();

// 自动初始化（延迟执行，确保DOM就绪）
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(() => window.ExtensionOptionsUI.init(), 100);
    });
} else {
    // DOM已就绪，立即初始化
    setTimeout(() => window.ExtensionOptionsUI.init(), 100);
}

if (window.WupeDebug) {
    WupeDebug.log('[ExtensionOptionsUI] ✅ 已加载，等待初始化');
}

