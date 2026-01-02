/**
 * 多语言管理器 - Options UI 复刻版本
 * Localization Manager - Options UI Clone Version
 * 
 * 管理扩展的多语言支持，复刻 WhatsAppNew 的语言设置
 */

export class LocaleManager {
    constructor() {
        this.currentLanguage = 'auto';
        this.detectedLanguage = this.detectLanguage();
        this.translations = this.getTranslations();
    }

    /**
     * 检测用户语言 - 默认中文
     * @returns {string} 语言代码
     */
    detectLanguage() {
        // 默认使用中文
        return 'zh_CN';
    }

    /**
     * 获取翻译数据
     * @returns {Object} 翻译对象
     */
    getTranslations() {
        return {
            // 英语 (English)
            en: {
                // 基本选项
                opcoes12: "Options",
                salvar: "SAVE",
                cancelar: "Cancel",
                fechar: "CLOSE",
                
                // Options 弹窗介绍横幅
                optionsIntro: "Customize your WhatsUp+ experience with these powerful features. Enable or disable options to personalize your WhatsApp Web.",
                
                // 选项分组标题
                displayGroup: "Display",
                messagesGroup: "Messages",
                conversationsGroup: "Conversations",
                statusGroup: "Status",
                deleteMessagesGroup: "Delete messages",
                nameInMessagesGroup: "Name in messages",
                callsGroup: "Calls",
                pinnedConversationsGroup: "Pinned conversations",
                fileSizeGroup: "File size",
                messageSharingGroup: "Message sharing",
                chatsGroup: "Chats",
                linkPreviewGroup: "Link preview",
                quickMessagesGroup: "Quick messages",
                shippingNotificationsGroup: "Shipping notifications",
                notificationsGroup: "Notifications",
                
                // 选项文本
                fullScreenMode: "Full screen mode",
                restoreDeletedMessages: "Restore all deleted message types",
                keepUnreadOnTop: "Keep chats with unread messages on top (Except groups)",
                downloadStatusByClick: "Download status by clicking on image/video",
                allowDeleteAnytime: "Allow deleting messages at any time",
                sendWithName: "Send messages with the name at the beginning",
                autoRejectCalls: "Automatically reject all incoming calls",
                pinUnlimited: "Pin Unlimited Conversations (WhatsApp Web Only)",
                increaseVideoLimit: "Increase native video upload limit from 16MB to 180MB",
                increaseSharingLimit: "Increase native sharing limit from 5 contacts to 50 contacts",
                disableChatFilters: "Disable chat filters",
                enableLargePreview: "Enable large image link preview when sending links in chats",
                keepQuickMessagesOpen: "Keep quick messages always open in conversations",
                disableAutoPush: "Disable automatic message push notifications",
                contactOnlineNotify: "Receive notification when contacts go online/offline",
                specificContactNotify: "Receive notification when SPECIFIC contacts go online/offline",
                playNotificationSound: "Play notification sound",
                selectContacts: "Select...",
                clean: "Clean",
                loadingContacts: "Loading contacts...",
                
                // 底部操作栏
                talkToSupport: "Talk to Support",
                newBadge: "New!",
                
                // 消息提示
                configSaved: "Settings saved successfully!",
                configSaveFailed: "Failed to save settings",
                
                // 兼容旧版翻译键
                privacidade: "Privacy",
                messages: "Messages",
                theme: "Theme",
                advanced: "Advanced",
                reset: "Reset",
                confirm: "Confirm",
                privacidademsg1: "Change your <strong>privacy options</strong> here.",
                privacidademsg44: "Download status by clicking on image/video",
                privacidademsg444: "Automatically reject all incoming calls",
                privacidademsg448: "Play notification sound",
                privacidademsg44deletarilimit: "Allow deleting messages at any time",
                privacidademsg44_: "Send messages with name at the beginning",
                statusDownloadDesc: "Enable downloading status images and videos by clicking",
                autoRejectCallsDesc: "Automatically decline all incoming voice and video calls",
                notificationSoundDesc: "Play sound when receiving notifications",
                unlimitedDeleteDesc: "Remove time limit for deleting messages",
                showNameInMessageDesc: "Add contact name at the beginning of messages",
                messagesDesc: "Configure message-related options and features.",
                enableMessageTagsDesc: "Enable message tags feature",
                autoMessageDesc: "Enable automatic message sending features",
                infomsgautotag: "Message tags",
                msgauto: "Automatic messages",
                themeDesc: "Customize the appearance and theme of the extension.",
                temaclaro: "Light theme",
                temaescuro: "Dark theme",
                currentTheme: "Current theme",
                currentThemeDesc: "Select the theme for the extension interface",
                autoTheme: "Auto theme switching",
                autoThemeDesc: "Automatically switch theme based on system preferences",
                advancedDesc: "Advanced configuration options and utilities.",
                language: "Language",
                languageDesc: "Select the interface language",
                autoDetect: "Auto detect",
                backupImport: "Backup & Import",
                backupImportDesc: "Export or import your extension configuration",
                exportConfig: "Export configuration",
                importConfig: "Import configuration",
                configExported: "Configuration exported successfully!",
                configExportFailed: "Failed to export configuration",
                configImported: "Configuration imported successfully!",
                configImportFailed: "Failed to import configuration",
                titulo_nome_msg: "Choose a name to go at the beginning of the message",
                customNameHint: "Leave empty to use system username",
                place_holder_digite_nome: "Enter the name here"
            },
            
            // 葡萄牙语 (Português)
            pt: {
                opcoes12: "Opções",
                salvar: "SALVAR",
                cancelar: "Cancelar",
                fechar: "FECHAR",
                
                optionsIntro: "Personalize sua experiência WhatsUp+ com esses recursos poderosos. Ative ou desative opções para personalizar seu WhatsApp Web.",
                
                displayGroup: "Exibição",
                messagesGroup: "Mensagens",
                conversationsGroup: "Conversas",
                statusGroup: "Status",
                deleteMessagesGroup: "Excluir mensagens",
                nameInMessagesGroup: "Nome nas mensagens",
                callsGroup: "Chamadas",
                pinnedConversationsGroup: "Conversas fixadas",
                fileSizeGroup: "Tamanho do arquivo",
                messageSharingGroup: "Compartilhamento de mensagens",
                chatsGroup: "Chats",
                linkPreviewGroup: "Pré-visualização de link",
                quickMessagesGroup: "Mensagens rápidas",
                shippingNotificationsGroup: "Notificações de envio",
                notificationsGroup: "Notificações",
                
                fullScreenMode: "Modo tela cheia",
                restoreDeletedMessages: "Restaurar todos os tipos de mensagens excluídas",
                keepUnreadOnTop: "Manter chats com mensagens não lidas no topo (Exceto grupos)",
                downloadStatusByClick: "Baixar status clicando na imagem/vídeo",
                allowDeleteAnytime: "Permitir excluir mensagens a qualquer momento",
                sendWithName: "Enviar mensagens com o nome no início",
                autoRejectCalls: "Rejeitar automaticamente todas as chamadas recebidas",
                pinUnlimited: "Fixar conversas ilimitadas (Apenas WhatsApp Web)",
                increaseVideoLimit: "Aumentar limite de upload de vídeo de 16MB para 180MB",
                increaseSharingLimit: "Aumentar limite de compartilhamento de 5 para 50 contatos",
                disableChatFilters: "Desativar filtros de chat",
                enableLargePreview: "Ativar pré-visualização de imagem grande ao enviar links",
                keepQuickMessagesOpen: "Manter mensagens rápidas sempre abertas nas conversas",
                disableAutoPush: "Desativar notificações push automáticas de mensagens",
                contactOnlineNotify: "Receber notificação quando contatos ficarem online/offline",
                specificContactNotify: "Receber notificação quando contatos ESPECÍFICOS ficarem online/offline",
                playNotificationSound: "Tocar som de notificação",
                selectContacts: "Selecionar...",
                clean: "Limpar",
                loadingContacts: "Carregando contatos...",
                
                talkToSupport: "Falar com Suporte",
                newBadge: "Novo!",
                configSaved: "Configurações salvas com sucesso!",
                configSaveFailed: "Falha ao salvar configurações",
                titulo_nome_msg: "Escolher um nome para ir no início da mensagem",
                customNameHint: "Deixe vazio para usar o nome de usuário do sistema",
                place_holder_digite_nome: "Digite o nome aqui",
                
                privacidade: "Privacidade",
                messages: "Mensagens",
                theme: "Tema",
                advanced: "Avançado",
                reset: "Redefinir",
                confirm: "Confirmar",
                privacidademsg1: "Altere aqui suas <strong>opções de privacidade</strong>.",
                privacidademsg44: "Efetuar download de status ao clicar sobre a imagem/video",
                privacidademsg444: "Rejeitar automaticamente todas as chamadas recebidas",
                privacidademsg448: "Tocar som de notificação",
                privacidademsg44deletarilimit: "Permitir excluir mensagens a qualquer momento",
                privacidademsg44_: "Enviar mensagens com nome no início",
                statusDownloadDesc: "Permitir download de imagens e vídeos de status clicando",
                autoRejectCallsDesc: "Recusar automaticamente todas as chamadas de voz e vídeo",
                notificationSoundDesc: "Reproduzir som ao receber notificações",
                unlimitedDeleteDesc: "Remover limite de tempo para excluir mensagens",
                showNameInMessageDesc: "Adicionar nome do contato no início das mensagens",
                messagesDesc: "Configure opções e recursos relacionados a mensagens.",
                enableMessageTagsDesc: "Ativar recurso de tags de mensagem",
                autoMessageDesc: "Ativar recursos de envio automático de mensagens",
                infomsgautotag: "Tags de mensagem",
                msgauto: "Mensagens automáticas",
                themeDesc: "Personalize a aparência e tema da extensão.",
                temaclaro: "Tema claro",
                temaescuro: "Tema escuro",
                currentTheme: "Tema atual",
                currentThemeDesc: "Selecione o tema para a interface da extensão",
                autoTheme: "Alternância automática de tema",
                autoThemeDesc: "Alternar automaticamente o tema com base nas preferências do sistema",
                advancedDesc: "Opções avançadas de configuração e utilitários.",
                language: "Idioma",
                languageDesc: "Selecione o idioma da interface",
                autoDetect: "Detectar automaticamente",
                backupImport: "Backup e Importação",
                backupImportDesc: "Exportar ou importar sua configuração da extensão",
                exportConfig: "Exportar configuração",
                importConfig: "Importar configuração",
                configExported: "Configuração exportada com sucesso!",
                configExportFailed: "Falha ao exportar configuração",
                configImported: "Configuração importada com sucesso!",
                configImportFailed: "Falha ao importar configuração"
            },
            
            // 西班牙语 (Español)
            es: {
                opcoes12: "Opciones",
                salvar: "GUARDAR",
                cancelar: "Cancelar",
                fechar: "CERRAR",
                
                optionsIntro: "Personaliza tu experiencia WhatsUp+ con estas potentes funciones. Activa o desactiva opciones para personalizar tu WhatsApp Web.",
                
                displayGroup: "Pantalla",
                messagesGroup: "Mensajes",
                conversationsGroup: "Conversaciones",
                statusGroup: "Estado",
                deleteMessagesGroup: "Eliminar mensajes",
                nameInMessagesGroup: "Nombre en mensajes",
                callsGroup: "Llamadas",
                pinnedConversationsGroup: "Conversaciones fijadas",
                fileSizeGroup: "Tamaño de archivo",
                messageSharingGroup: "Compartir mensajes",
                chatsGroup: "Chats",
                linkPreviewGroup: "Vista previa de enlace",
                quickMessagesGroup: "Mensajes rápidos",
                shippingNotificationsGroup: "Notificaciones de envío",
                notificationsGroup: "Notificaciones",
                
                fullScreenMode: "Modo pantalla completa",
                restoreDeletedMessages: "Restaurar todos los tipos de mensajes eliminados",
                keepUnreadOnTop: "Mantener chats con mensajes no leídos arriba (Excepto grupos)",
                downloadStatusByClick: "Descargar estado haciendo clic en imagen/video",
                allowDeleteAnytime: "Permitir eliminar mensajes en cualquier momento",
                sendWithName: "Enviar mensajes con el nombre al principio",
                autoRejectCalls: "Rechazar automáticamente todas las llamadas entrantes",
                pinUnlimited: "Fijar conversaciones ilimitadas (Solo WhatsApp Web)",
                increaseVideoLimit: "Aumentar límite de subida de video de 16MB a 180MB",
                increaseSharingLimit: "Aumentar límite de compartir de 5 a 50 contactos",
                disableChatFilters: "Desactivar filtros de chat",
                enableLargePreview: "Habilitar vista previa de imagen grande al enviar enlaces",
                keepQuickMessagesOpen: "Mantener mensajes rápidos siempre abiertos en conversaciones",
                disableAutoPush: "Desactivar notificaciones push automáticas de mensajes",
                contactOnlineNotify: "Recibir notificación cuando contactos estén en línea/fuera de línea",
                specificContactNotify: "Recibir notificación cuando contactos ESPECÍFICOS estén en línea/fuera de línea",
                playNotificationSound: "Reproducir sonido de notificación",
                selectContacts: "Seleccionar...",
                clean: "Limpiar",
                loadingContacts: "Cargando contactos...",
                
                talkToSupport: "Hablar con Soporte",
                newBadge: "¡Nuevo!",
                configSaved: "¡Configuración guardada exitosamente!",
                configSaveFailed: "Error al guardar configuración",
                
                privacidade: "Privacidad",
                messages: "Mensajes",
                theme: "Tema",
                advanced: "Avanzado",
                reset: "Restablecer",
                confirm: "Confirmar",
                privacidademsg1: "Cambie sus <strong>opciones de privacidad</strong> aquí.",
                privacidademsg44: "Descarga el estado haciendo clic en la imagen/video",
                privacidademsg444: "Rechazar automáticamente todas las llamadas entrantes",
                privacidademsg448: "Reproducir sonido de notificación",
                privacidademsg44deletarilimit: "Permitir eliminar mensajes en cualquier momento",
                privacidademsg44_: "Enviar mensajes con nombre al principio",
                statusDownloadDesc: "Permitir descargar imágenes y videos de estado haciendo clic",
                autoRejectCallsDesc: "Rechazar automáticamente todas las llamadas de voz y video",
                notificationSoundDesc: "Reproducir sonido al recibir notificaciones",
                unlimitedDeleteDesc: "Eliminar límite de tiempo para borrar mensajes",
                showNameInMessageDesc: "Agregar nombre del contacto al inicio de los mensajes",
                messagesDesc: "Configure opciones y características relacionadas con mensajes.",
                enableMessageTagsDesc: "Habilitar función de etiquetas de mensaje",
                autoMessageDesc: "Habilitar funciones de envío automático de mensajes",
                infomsgautotag: "Etiquetas de mensaje",
                msgauto: "Mensajes automáticos",
                themeDesc: "Personaliza la apariencia y tema de la extensión.",
                temaclaro: "Tema claro",
                temaescuro: "Tema oscuro",
                currentTheme: "Tema actual",
                currentThemeDesc: "Selecciona el tema para la interfaz de la extensión",
                autoTheme: "Cambio automático de tema",
                autoThemeDesc: "Cambiar automáticamente el tema según las preferencias del sistema",
                advancedDesc: "Opciones avanzadas de configuración y utilidades.",
                language: "Idioma",
                languageDesc: "Selecciona el idioma de la interfaz",
                autoDetect: "Detectar automáticamente",
                backupImport: "Respaldo e Importación",
                backupImportDesc: "Exportar o importar tu configuración de la extensión",
                exportConfig: "Exportar configuración",
                importConfig: "Importar configuración",
                configExported: "¡Configuración exportada exitosamente!",
                configExportFailed: "Error al exportar configuración",
                configImported: "¡Configuración importada exitosamente!",
                configImportFailed: "Error al importar configuración"
            },

            // 法语 (Français)
            fr: {
                opcoes12: "Options",
                salvar: "SAUVEGARDER",
                cancelar: "Annuler",
                fechar: "FERMER",
                
                optionsIntro: "Personnalisez votre expérience WhatsUp+ avec ces fonctionnalités puissantes. Activez ou désactivez les options pour personnaliser votre WhatsApp Web.",
                
                displayGroup: "Affichage",
                messagesGroup: "Messages",
                conversationsGroup: "Conversations",
                statusGroup: "Statut",
                deleteMessagesGroup: "Supprimer les messages",
                nameInMessagesGroup: "Nom dans les messages",
                callsGroup: "Appels",
                pinnedConversationsGroup: "Conversations épinglées",
                fileSizeGroup: "Taille du fichier",
                messageSharingGroup: "Partage de messages",
                chatsGroup: "Chats",
                linkPreviewGroup: "Aperçu du lien",
                quickMessagesGroup: "Messages rapides",
                shippingNotificationsGroup: "Notifications d'envoi",
                notificationsGroup: "Notifications",
                
                fullScreenMode: "Mode plein écran",
                restoreDeletedMessages: "Restaurer tous les types de messages supprimés",
                keepUnreadOnTop: "Garder les chats avec messages non lus en haut (Sauf groupes)",
                downloadStatusByClick: "Télécharger le statut en cliquant sur l'image/vidéo",
                allowDeleteAnytime: "Permettre de supprimer les messages à tout moment",
                sendWithName: "Envoyer des messages avec le nom au début",
                autoRejectCalls: "Rejeter automatiquement tous les appels entrants",
                pinUnlimited: "Épingler des conversations illimitées (WhatsApp Web uniquement)",
                increaseVideoLimit: "Augmenter la limite de téléchargement vidéo de 16MB à 180MB",
                increaseSharingLimit: "Augmenter la limite de partage de 5 à 50 contacts",
                disableChatFilters: "Désactiver les filtres de chat",
                enableLargePreview: "Activer l'aperçu d'image grande lors de l'envoi de liens",
                keepQuickMessagesOpen: "Garder les messages rapides toujours ouverts dans les conversations",
                disableAutoPush: "Désactiver les notifications push automatiques de messages",
                contactOnlineNotify: "Recevoir une notification quand les contacts sont en ligne/hors ligne",
                specificContactNotify: "Recevoir une notification quand des contacts SPÉCIFIQUES sont en ligne/hors ligne",
                playNotificationSound: "Jouer le son de notification",
                selectContacts: "Sélectionner...",
                clean: "Nettoyer",
                loadingContacts: "Chargement des contacts...",
                
                talkToSupport: "Parler au Support",
                newBadge: "Nouveau!",
                configSaved: "Paramètres sauvegardés avec succès!",
                configSaveFailed: "Échec de la sauvegarde des paramètres",
                
                privacidade: "Confidentialité",
                messages: "Messages",
                theme: "Thème",
                advanced: "Avancé",
                reset: "Réinitialiser",
                confirm: "Confirmer",
                privacidademsg1: "Modifiez vos <strong>options de confidentialité</strong> ici.",
                privacidademsg44: "Statut du téléchargement en cliquant sur l'image/vidéo",
                privacidademsg444: "Rejeter automatiquement tous les appels entrants",
                privacidademsg448: "Jouer le son de notification",
                privacidademsg44deletarilimit: "Permettre de supprimer les messages à tout moment",
                privacidademsg44_: "Envoyer des messages avec le nom au début",
                statusDownloadDesc: "Permettre le téléchargement d'images et vidéos de statut en cliquant",
                autoRejectCallsDesc: "Rejeter automatiquement tous les appels vocaux et vidéo",
                notificationSoundDesc: "Jouer un son lors de la réception de notifications",
                unlimitedDeleteDesc: "Supprimer la limite de temps pour effacer les messages",
                showNameInMessageDesc: "Ajouter le nom du contact au début des messages",
                messagesDesc: "Configurez les options et fonctionnalités liées aux messages.",
                enableMessageTagsDesc: "Activer la fonction d'étiquettes de message",
                autoMessageDesc: "Activer les fonctionnalités d'envoi automatique de messages",
                infomsgautotag: "Étiquettes de message",
                msgauto: "Messages automatiques",
                themeDesc: "Personnalisez l'apparence et le thème de l'extension.",
                temaclaro: "Thème clair",
                temaescuro: "Thème sombre",
                currentTheme: "Thème actuel",
                currentThemeDesc: "Sélectionnez le thème pour l'interface de l'extension",
                autoTheme: "Changement automatique de thème",
                autoThemeDesc: "Changer automatiquement le thème selon les préférences système",
                advancedDesc: "Options avancées de configuration et utilitaires.",
                language: "Langue",
                languageDesc: "Sélectionnez la langue de l'interface",
                autoDetect: "Détection automatique",
                backupImport: "Sauvegarde et Importation",
                backupImportDesc: "Exporter ou importer votre configuration d'extension",
                exportConfig: "Exporter la configuration",
                importConfig: "Importer la configuration",
                configExported: "Configuration exportée avec succès!",
                configExportFailed: "Échec de l'exportation de la configuration",
                configImported: "Configuration importée avec succès!",
                configImportFailed: "Échec de l'importation de la configuration"
            },
            
            // 简体中文 (Simplified Chinese)
            zh_CN: {
                opcoes12: "选项",
                salvar: "保存",
                cancelar: "取消",
                fechar: "关闭",
                
                optionsIntro: "使用这些强大的功能自定义您的 WhatsUp+ 体验。启用或禁用选项以个性化您的 WhatsApp Web。",
                
                displayGroup: "显示",
                messagesGroup: "消息",
                conversationsGroup: "对话",
                statusGroup: "状态",
                deleteMessagesGroup: "删除消息",
                nameInMessagesGroup: "消息中的姓名",
                callsGroup: "通话",
                pinnedConversationsGroup: "固定对话",
                fileSizeGroup: "文件大小",
                messageSharingGroup: "消息分享",
                chatsGroup: "聊天",
                linkPreviewGroup: "链接预览",
                quickMessagesGroup: "快捷消息",
                shippingNotificationsGroup: "推送通知",
                notificationsGroup: "通知",
                
                fullScreenMode: "全屏模式",
                restoreDeletedMessages: "恢复所有已删除的消息类型",
                keepUnreadOnTop: "将未读消息的聊天保持在顶部（群组除外）",
                downloadStatusByClick: "点击图片/视频下载状态",
                allowDeleteAnytime: "允许随时删除消息",
                sendWithName: "发送消息时在开头添加姓名",
                autoRejectCalls: "自动拒绝所有来电",
                pinUnlimited: "固定无限对话（仅限 WhatsApp Web）",
                increaseVideoLimit: "将视频上传限制从 16MB 增加到 100MB",
                increaseSharingLimit: "将分享限制从 5 个联系人增加到 50 个",
                disableChatFilters: "禁用聊天过滤器",
                enableLargePreview: "发送链接时启用大图预览",
                keepQuickMessagesOpen: "在对话中始终保持快捷消息打开",
                disableAutoPush: "禁用自动消息推送通知",
                contactOnlineNotify: "当联系人上线/离线时接收通知",
                specificContactNotify: "当特定联系人上线/离线时接收通知",
                playNotificationSound: "播放通知声音",
                selectContacts: "选择...",
                clean: "清空",
                loadingContacts: "加载联系人中...",
                titulo_nome_msg: "选择在消息开头显示的名称",
                customNameHint: "留空将使用系统用户名",
                place_holder_digite_nome: "在此输入名称",
                
                talkToSupport: "联系支持",
                newBadge: "新功能!",
                configSaved: "设置保存成功！",
                configSaveFailed: "保存设置失败",
                
                privacidade: "隐私",
                messages: "消息",
                theme: "主题",
                advanced: "高级",
                reset: "重置",
                confirm: "确认",
                privacidademsg1: "在此更改您的<strong>隐私选项</strong>。",
                privacidademsg44: "点击图片/视频下载状态",
                privacidademsg444: "自动拒绝所有来电",
                privacidademsg448: "播放通知声音",
                privacidademsg44deletarilimit: "允许随时删除消息",
                privacidademsg44_: "发送消息时在开头添加姓名",
                statusDownloadDesc: "通过点击启用下载状态图片和视频",
                autoRejectCallsDesc: "自动拒绝所有语音和视频通话",
                notificationSoundDesc: "接收通知时播放声音",
                unlimitedDeleteDesc: "移除删除消息的时间限制",
                showNameInMessageDesc: "在消息开头添加联系人姓名",
                messagesDesc: "配置与消息相关的选项和功能。",
                enableMessageTagsDesc: "启用消息标签功能",
                autoMessageDesc: "启用自动消息发送功能",
                infomsgautotag: "消息标签",
                msgauto: "自动消息",
                themeDesc: "自定义扩展的外观和主题。",
                temaclaro: "浅色主题",
                temaescuro: "深色主题",
                currentTheme: "当前主题",
                currentThemeDesc: "选择扩展界面的主题",
                autoTheme: "自动主题切换",
                autoThemeDesc: "根据系统偏好自动切换主题",
                advancedDesc: "高级配置选项和实用工具。",
                language: "语言",
                languageDesc: "选择界面语言",
                autoDetect: "自动检测",
                backupImport: "备份和导入",
                backupImportDesc: "导出或导入您的扩展配置",
                exportConfig: "导出配置",
                importConfig: "导入配置",
                configExported: "配置导出成功！",
                configExportFailed: "配置导出失败",
                configImported: "配置导入成功！",
                configImportFailed: "配置导入失败"
            }
        };
    }

    /**
     * 设置当前语言
     * @param {string} language - 语言代码
     */
    async setLanguage(language) {
        this.currentLanguage = language;
        if (this.storage) {
            await this.storage.set('language', language);
        }
    }

    /**
     * 获取当前语言
     * @returns {string} 当前语言代码
     */
    getCurrentLanguage() {
        if (this.currentLanguage === 'auto') {
            return this.detectedLanguage;
        }
        return this.currentLanguage;
    }

    /**
     * 获取翻译文本
     * @param {string} key - 翻译键名
     * @returns {string} 翻译后的文本
     */
    getText(key) {
        const currentLang = this.getCurrentLanguage();
        const langTranslations = this.translations[currentLang];
        
        if (langTranslations && langTranslations[key]) {
            return langTranslations[key];
        }
        
        const englishTranslations = this.translations['en'];
        if (englishTranslations && englishTranslations[key]) {
            return englishTranslations[key];
        }
        
        return key;
    }

    /**
     * 获取所有支持的语言
     * @returns {Array} 语言列表
     */
    getSupportedLanguages() {
        return [
            { code: 'auto', name: 'Auto Detect', nativeName: 'Auto Detect' },
            { code: 'en', name: 'English', nativeName: 'English' },
            { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
            { code: 'es', name: 'Spanish', nativeName: 'Español' },
            { code: 'fr', name: 'French', nativeName: 'Français' },
            { code: 'zh_CN', name: 'Simplified Chinese', nativeName: '简体中文' }
        ];
    }

    /**
     * 获取语言的本地化名称
     * @param {string} languageCode - 语言代码
     * @returns {string} 本地化名称
     */
    getLanguageName(languageCode) {
        const languages = this.getSupportedLanguages();
        const language = languages.find(lang => lang.code === languageCode);
        return language ? language.nativeName : languageCode;
    }

    /**
     * 检查是否支持指定语言
     * @param {string} languageCode - 语言代码
     * @returns {boolean} 是否支持
     */
    isLanguageSupported(languageCode) {
        return Object.keys(this.translations).includes(languageCode);
    }

    /**
     * 获取当前语言的所有翻译
     * @returns {Object} 翻译对象
     */
    getAllTexts() {
        const currentLang = this.getCurrentLanguage();
        return this.translations[currentLang] || this.translations['en'] || {};
    }

    /**
     * 添加自定义翻译
     * @param {string} languageCode - 语言代码
     * @param {Object} translations - 翻译对象
     */
    addTranslations(languageCode, translations) {
        if (!this.translations[languageCode]) {
            this.translations[languageCode] = {};
        }
        Object.assign(this.translations[languageCode], translations);
    }

    /**
     * 格式化文本（支持参数替换）
     * @param {string} key - 翻译键名
     * @param {Object} params - 参数对象
     * @returns {string} 格式化后的文本
     */
    formatText(key, params = {}) {
        let text = this.getText(key);
        for (const [paramKey, paramValue] of Object.entries(params)) {
            const placeholder = `{${paramKey}}`;
            text = text.replace(new RegExp(placeholder, 'g'), paramValue);
        }
        return text;
    }

    /**
     * 初始化语言设置
     * @param {StorageManager} storage - 存储管理器
     */
    async init(storage) {
        this.storage = storage;
        const savedLanguage = await storage.get('language');
        if (savedLanguage) {
            this.currentLanguage = savedLanguage;
        }
    }

    /**
     * 获取所有翻译键（用于测试）
     * @returns {Array} 翻译键列表
     */
    getAllTranslationKeys() {
        return Object.keys(this.translations['en'] || {});
    }
}
