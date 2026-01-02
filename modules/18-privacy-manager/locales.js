/**
 * Privacy Localization
 * 隐私功能本地化
 */

class PrivacyLocales {
    constructor() {
        this.currentLocale = 'en';
        this.translations = {};
        this.fallbackLocale = 'en';
    }

    /**
     * 初始化本地化
     */
    async init() {
        try {
            await this.detectLocale();
            await this.loadTranslations();
            console.log('✅ Privacy Locales initialized');
        } catch (error) {
            console.error('❌ Failed to initialize Privacy Locales:', error);
            throw error;
        }
    }

    /**
     * 检测当前语言
     */
    async detectLocale() {
        // 尝试从扩展API获取语言
        if (typeof chrome !== 'undefined' && chrome.i18n) {
            this.currentLocale = chrome.i18n.getUILanguage();
        } else {
            // 使用浏览器语言
            this.currentLocale = navigator.language || navigator.userLanguage || 'en';
        }

        // 标准化语言代码
        this.currentLocale = this.normalizeLocale(this.currentLocale);
    }

    /**
     * 标准化语言代码
     */
    normalizeLocale(locale) {
        const normalized = locale.toLowerCase().replace('_', '-');
        
        // 支持的语言映射
        const supportedLocales = {
            'en': 'en',
            'en-us': 'en',
            'en-gb': 'en',
            'zh': 'zh-cn',
            'zh-cn': 'zh-cn',
            'zh-tw': 'zh-tw',
            'zh-hk': 'zh-tw',
            'es': 'es',
            'es-es': 'es',
            'es-mx': 'es',
            'pt': 'pt-br',
            'pt-br': 'pt-br',
            'pt-pt': 'pt-br',
            'fr': 'fr',
            'fr-fr': 'fr',
            'de': 'de',
            'it': 'it',
            'ja': 'ja',
            'ko': 'ko',
            'ru': 'ru',
            'ar': 'ar'
        };

        return supportedLocales[normalized] || 'en';
    }

    /**
     * 加载翻译文件
     */
    async loadTranslations() {
        this.translations = {
            'en': {
                'privacy.title': 'Privacy Settings',
                'privacy.tabs.blur': 'Privacy Blur',
                'privacy.tabs.stealth': 'Stealth Mode',
                'privacy.tabs.notifications': 'Notifications',
                
                // 模糊设置
                'privacy.blur.title': 'Privacy Blur Options',
                'privacy.blur.description': 'Hide sensitive information by blurring content',
                'privacy.blur.recentMessages': 'Blur Recent Messages',
                'privacy.blur.recentMessagesDesc': 'Blur recent message previews in chat list',
                'privacy.blur.contactNames': 'Blur Contact Names',
                'privacy.blur.contactNamesDesc': 'Blur contact names throughout the interface',
                'privacy.blur.contactPhotos': 'Blur Contact Photos',
                'privacy.blur.contactPhotosDesc': 'Blur profile pictures and avatars',
                'privacy.blur.messages': 'Blur Messages',
                'privacy.blur.messagesDesc': 'Blur message content in conversations',
                
                // 隐身设置
                'privacy.stealth.title': 'Stealth Mode Options',
                'privacy.stealth.description': 'Hide your activity and status from others',
                'privacy.stealth.hideOnline': 'Hide Online Status',
                'privacy.stealth.hideOnlineDesc': 'Prevent others from seeing when you are online',
                'privacy.stealth.hideTyping': 'Hide Typing Status',
                'privacy.stealth.hideTypingDesc': 'Don\\'t show typing indicator when composing',
                'privacy.stealth.hideAudio': 'Hide Audio Listening',
                'privacy.stealth.hideAudioDesc': 'Don\\'t show when you are listening to voice messages',
                'privacy.stealth.disableReadReceipts': 'Disable Read Receipts',
                'privacy.stealth.disableReadReceiptsDesc': 'Don\\'t send blue checkmarks when reading messages',
                'privacy.stealth.disableStatusViewed': 'Disable Status Viewed',
                'privacy.stealth.disableStatusViewedDesc': 'Don\\'t mark status updates as viewed',
                
                // 通知设置
                'privacy.notifications.title': 'Notification Options',
                'privacy.notifications.description': 'Control privacy-related notifications',
                'privacy.notifications.contactOnline': 'Contact Online Notifications',
                'privacy.notifications.contactOnlineDesc': 'Get notified when contacts come online or go offline',
                'privacy.notifications.specificContact': 'Specific Contact Notifications',
                'privacy.notifications.specificContactDesc': 'Enable notifications for selected contacts only',
                'privacy.notifications.autoRejectCalls': 'Auto Reject Calls',
                'privacy.notifications.autoRejectCallsDesc': 'Automatically reject incoming calls',
                'privacy.notifications.sound': 'Notification Sound',
                'privacy.notifications.soundDesc': 'Enable sound for privacy notifications',
                
                // 通用
                'common.save': 'Save',
                'common.reset': 'Reset',
                'common.close': 'Close',
                'common.success': 'Success',
                'common.error': 'Error',
                'common.warning': 'Warning',
                'common.confirm': 'Confirm',
                'common.cancel': 'Cancel',
                
                // 消息
                'privacy.saveSuccess': 'Privacy settings saved successfully',
                'privacy.saveError': 'Failed to save privacy settings',
                'privacy.resetSuccess': 'Privacy settings reset successfully',
                'privacy.resetError': 'Failed to reset privacy settings',
                'privacy.resetConfirm': 'Reset Privacy Settings',
                'privacy.resetConfirmDesc': 'Are you sure you want to reset all privacy settings to default? This action cannot be undone.'
            },
            
            'zh-cn': {
                'privacy.title': '隐私设置',
                'privacy.tabs.blur': '隐私遮盖',
                'privacy.tabs.stealth': '隐身模式',
                'privacy.tabs.notifications': '通知设置',
                
                // 模糊设置
                'privacy.blur.title': '隐私遮盖选项',
                'privacy.blur.description': '通过模糊内容来隐藏敏感信息',
                'privacy.blur.recentMessages': '模糊最近消息',
                'privacy.blur.recentMessagesDesc': '模糊聊天列表中的最近消息预览',
                'privacy.blur.contactNames': '模糊联系人姓名',
                'privacy.blur.contactNamesDesc': '在整个界面中模糊联系人姓名',
                'privacy.blur.contactPhotos': '模糊联系人头像',
                'privacy.blur.contactPhotosDesc': '模糊个人资料图片和头像',
                'privacy.blur.messages': '模糊消息内容',
                'privacy.blur.messagesDesc': '模糊对话中的消息内容',
                
                // 隐身设置
                'privacy.stealth.title': '隐身模式选项',
                'privacy.stealth.description': '向他人隐藏您的活动和状态',
                'privacy.stealth.hideOnline': '隐藏在线状态',
                'privacy.stealth.hideOnlineDesc': '防止他人看到您何时在线',
                'privacy.stealth.hideTyping': '隐藏正在输入状态',
                'privacy.stealth.hideTypingDesc': '撰写消息时不显示正在输入指示器',
                'privacy.stealth.hideAudio': '隐藏音频收听状态',
                'privacy.stealth.hideAudioDesc': '不显示您正在收听语音消息',
                'privacy.stealth.disableReadReceipts': '禁用已读回执',
                'privacy.stealth.disableReadReceiptsDesc': '阅读消息时不发送蓝色对勾',
                'privacy.stealth.disableStatusViewed': '禁用状态已查看',
                'privacy.stealth.disableStatusViewedDesc': '不将状态更新标记为已查看',
                
                // 通知设置
                'privacy.notifications.title': '通知选项',
                'privacy.notifications.description': '控制与隐私相关的通知',
                'privacy.notifications.contactOnline': '联系人上线通知',
                'privacy.notifications.contactOnlineDesc': '当联系人上线或下线时获得通知',
                'privacy.notifications.specificContact': '特定联系人通知',
                'privacy.notifications.specificContactDesc': '仅为选定的联系人启用通知',
                'privacy.notifications.autoRejectCalls': '自动拒绝来电',
                'privacy.notifications.autoRejectCallsDesc': '自动拒绝来电',
                'privacy.notifications.sound': '通知声音',
                'privacy.notifications.soundDesc': '为隐私通知启用声音',
                
                // 通用
                'common.save': '保存',
                'common.reset': '重置',
                'common.close': '关闭',
                'common.success': '成功',
                'common.error': '错误',
                'common.warning': '警告',
                'common.confirm': '确认',
                'common.cancel': '取消',
                
                // 消息
                'privacy.saveSuccess': '隐私设置保存成功',
                'privacy.saveError': '保存隐私设置失败',
                'privacy.resetSuccess': '隐私设置重置成功',
                'privacy.resetError': '重置隐私设置失败',
                'privacy.resetConfirm': '重置隐私设置',
                'privacy.resetConfirmDesc': '您确定要将所有隐私设置重置为默认值吗？此操作无法撤销。'
            },
            
            'es': {
                'privacy.title': 'Configuración de Privacidad',
                'privacy.tabs.blur': 'Difuminar Privacidad',
                'privacy.tabs.stealth': 'Modo Sigiloso',
                'privacy.tabs.notifications': 'Notificaciones',
                
                // 模糊设置
                'privacy.blur.title': 'Opciones de Difuminado de Privacidad',
                'privacy.blur.description': 'Ocultar información sensible difuminando el contenido',
                'privacy.blur.recentMessages': 'Difuminar Mensajes Recientes',
                'privacy.blur.recentMessagesDesc': 'Difuminar vistas previas de mensajes recientes en la lista de chat',
                'privacy.blur.contactNames': 'Difuminar Nombres de Contactos',
                'privacy.blur.contactNamesDesc': 'Difuminar nombres de contactos en toda la interfaz',
                'privacy.blur.contactPhotos': 'Difuminar Fotos de Contactos',
                'privacy.blur.contactPhotosDesc': 'Difuminar fotos de perfil y avatares',
                'privacy.blur.messages': 'Difuminar Mensajes',
                'privacy.blur.messagesDesc': 'Difuminar contenido de mensajes en conversaciones',
                
                // 隐身设置
                'privacy.stealth.title': 'Opciones de Modo Sigiloso',
                'privacy.stealth.description': 'Ocultar tu actividad y estado de otros',
                'privacy.stealth.hideOnline': 'Ocultar Estado En Línea',
                'privacy.stealth.hideOnlineDesc': 'Evitar que otros vean cuando estás en línea',
                'privacy.stealth.hideTyping': 'Ocultar Estado de Escritura',
                'privacy.stealth.hideTypingDesc': 'No mostrar indicador de escritura al redactar',
                'privacy.stealth.hideAudio': 'Ocultar Escucha de Audio',
                'privacy.stealth.hideAudioDesc': 'No mostrar cuando estás escuchando mensajes de voz',
                'privacy.stealth.disableReadReceipts': 'Desactivar Confirmaciones de Lectura',
                'privacy.stealth.disableReadReceiptsDesc': 'No enviar marcas azules al leer mensajes',
                'privacy.stealth.disableStatusViewed': 'Desactivar Estado Visto',
                'privacy.stealth.disableStatusViewedDesc': 'No marcar actualizaciones de estado como vistas',
                
                // 通知设置
                'privacy.notifications.title': 'Opciones de Notificación',
                'privacy.notifications.description': 'Controlar notificaciones relacionadas con privacidad',
                'privacy.notifications.contactOnline': 'Notificaciones de Contacto En Línea',
                'privacy.notifications.contactOnlineDesc': 'Recibir notificaciones cuando los contactos se conecten o desconecten',
                'privacy.notifications.specificContact': 'Notificaciones de Contacto Específico',
                'privacy.notifications.specificContactDesc': 'Habilitar notificaciones solo para contactos seleccionados',
                'privacy.notifications.autoRejectCalls': 'Rechazar Llamadas Automáticamente',
                'privacy.notifications.autoRejectCallsDesc': 'Rechazar automáticamente llamadas entrantes',
                'privacy.notifications.sound': 'Sonido de Notificación',
                'privacy.notifications.soundDesc': 'Habilitar sonido para notificaciones de privacidad',
                
                // 通用
                'common.save': 'Guardar',
                'common.reset': 'Reiniciar',
                'common.close': 'Cerrar',
                'common.success': 'Éxito',
                'common.error': 'Error',
                'common.warning': 'Advertencia',
                'common.confirm': 'Confirmar',
                'common.cancel': 'Cancelar',
                
                // 消息
                'privacy.saveSuccess': 'Configuración de privacidad guardada exitosamente',
                'privacy.saveError': 'Error al guardar configuración de privacidad',
                'privacy.resetSuccess': 'Configuración de privacidad reiniciada exitosamente',
                'privacy.resetError': 'Error al reiniciar configuración de privacidad',
                'privacy.resetConfirm': 'Reiniciar Configuración de Privacidad',
                'privacy.resetConfirmDesc': '¿Estás seguro de que quieres reiniciar toda la configuración de privacidad a los valores predeterminados? Esta acción no se puede deshacer.'
            },
            
            'pt-br': {
                'privacy.title': 'Configurações de Privacidade',
                'privacy.tabs.blur': 'Desfoque de Privacidade',
                'privacy.tabs.stealth': 'Modo Furtivo',
                'privacy.tabs.notifications': 'Notificações',
                
                // 模糊设置
                'privacy.blur.title': 'Opções de Desfoque de Privacidade',
                'privacy.blur.description': 'Ocultar informações sensíveis desfocando o conteúdo',
                'privacy.blur.recentMessages': 'Desfocar Mensagens Recentes',
                'privacy.blur.recentMessagesDesc': 'Desfocar visualizações de mensagens recentes na lista de chat',
                'privacy.blur.contactNames': 'Desfocar Nomes de Contatos',
                'privacy.blur.contactNamesDesc': 'Desfocar nomes de contatos em toda a interface',
                'privacy.blur.contactPhotos': 'Desfocar Fotos de Contatos',
                'privacy.blur.contactPhotosDesc': 'Desfocar fotos de perfil e avatares',
                'privacy.blur.messages': 'Desfocar Mensagens',
                'privacy.blur.messagesDesc': 'Desfocar conteúdo de mensagens nas conversas',
                
                // 隐身设置
                'privacy.stealth.title': 'Opções do Modo Furtivo',
                'privacy.stealth.description': 'Ocultar sua atividade e status de outros',
                'privacy.stealth.hideOnline': 'Ocultar Status Online',
                'privacy.stealth.hideOnlineDesc': 'Impedir que outros vejam quando você está online',
                'privacy.stealth.hideTyping': 'Ocultar Status de Digitação',
                'privacy.stealth.hideTypingDesc': 'Não mostrar indicador de digitação ao compor',
                'privacy.stealth.hideAudio': 'Ocultar Escuta de Áudio',
                'privacy.stealth.hideAudioDesc': 'Não mostrar quando você está ouvindo mensagens de voz',
                'privacy.stealth.disableReadReceipts': 'Desativar Confirmações de Leitura',
                'privacy.stealth.disableReadReceiptsDesc': 'Não enviar marcas azuis ao ler mensagens',
                'privacy.stealth.disableStatusViewed': 'Desativar Status Visualizado',
                'privacy.stealth.disableStatusViewedDesc': 'Não marcar atualizações de status como visualizadas',
                
                // 通知设置
                'privacy.notifications.title': 'Opções de Notificação',
                'privacy.notifications.description': 'Controlar notificações relacionadas à privacidade',
                'privacy.notifications.contactOnline': 'Notificações de Contato Online',
                'privacy.notifications.contactOnlineDesc': 'Receber notificações quando contatos ficam online ou offline',
                'privacy.notifications.specificContact': 'Notificações de Contato Específico',
                'privacy.notifications.specificContactDesc': 'Habilitar notificações apenas para contatos selecionados',
                'privacy.notifications.autoRejectCalls': 'Rejeitar Chamadas Automaticamente',
                'privacy.notifications.autoRejectCallsDesc': 'Rejeitar automaticamente chamadas recebidas',
                'privacy.notifications.sound': 'Som de Notificação',
                'privacy.notifications.soundDesc': 'Habilitar som para notificações de privacidade',
                
                // 通用
                'common.save': 'Salvar',
                'common.reset': 'Redefinir',
                'common.close': 'Fechar',
                'common.success': 'Sucesso',
                'common.error': 'Erro',
                'common.warning': 'Aviso',
                'common.confirm': 'Confirmar',
                'common.cancel': 'Cancelar',
                
                // 消息
                'privacy.saveSuccess': 'Configurações de privacidade salvas com sucesso',
                'privacy.saveError': 'Falha ao salvar configurações de privacidade',
                'privacy.resetSuccess': 'Configurações de privacidade redefinidas com sucesso',
                'privacy.resetError': 'Falha ao redefinir configurações de privacidade',
                'privacy.resetConfirm': 'Redefinir Configurações de Privacidade',
                'privacy.resetConfirmDesc': 'Tem certeza de que deseja redefinir todas as configurações de privacidade para os padrões? Esta ação não pode ser desfeita.'
            },
            
            'fr': {
                'privacy.title': 'Paramètres de Confidentialité',
                'privacy.tabs.blur': 'Flou de Confidentialité',
                'privacy.tabs.stealth': 'Mode Furtif',
                'privacy.tabs.notifications': 'Notifications',
                
                // 模糊设置
                'privacy.blur.title': 'Options de Flou de Confidentialité',
                'privacy.blur.description': 'Masquer les informations sensibles en floutant le contenu',
                'privacy.blur.recentMessages': 'Flouter les Messages Récents',
                'privacy.blur.recentMessagesDesc': 'Flouter les aperçus de messages récents dans la liste de chat',
                'privacy.blur.contactNames': 'Flouter les Noms de Contacts',
                'privacy.blur.contactNamesDesc': 'Flouter les noms de contacts dans toute l\\'interface',
                'privacy.blur.contactPhotos': 'Flouter les Photos de Contacts',
                'privacy.blur.contactPhotosDesc': 'Flouter les photos de profil et avatars',
                'privacy.blur.messages': 'Flouter les Messages',
                'privacy.blur.messagesDesc': 'Flouter le contenu des messages dans les conversations',
                
                // 隐身设置
                'privacy.stealth.title': 'Options du Mode Furtif',
                'privacy.stealth.description': 'Masquer votre activité et statut aux autres',
                'privacy.stealth.hideOnline': 'Masquer le Statut En Ligne',
                'privacy.stealth.hideOnlineDesc': 'Empêcher les autres de voir quand vous êtes en ligne',
                'privacy.stealth.hideTyping': 'Masquer le Statut de Frappe',
                'privacy.stealth.hideTypingDesc': 'Ne pas afficher l\\'indicateur de frappe lors de la composition',
                'privacy.stealth.hideAudio': 'Masquer l\\'Écoute Audio',
                'privacy.stealth.hideAudioDesc': 'Ne pas afficher quand vous écoutez des messages vocaux',
                'privacy.stealth.disableReadReceipts': 'Désactiver les Accusés de Lecture',
                'privacy.stealth.disableReadReceiptsDesc': 'Ne pas envoyer de coches bleues lors de la lecture des messages',
                'privacy.stealth.disableStatusViewed': 'Désactiver le Statut Vu',
                'privacy.stealth.disableStatusViewedDesc': 'Ne pas marquer les mises à jour de statut comme vues',
                
                // 通知设置
                'privacy.notifications.title': 'Options de Notification',
                'privacy.notifications.description': 'Contrôler les notifications liées à la confidentialité',
                'privacy.notifications.contactOnline': 'Notifications de Contact En Ligne',
                'privacy.notifications.contactOnlineDesc': 'Recevoir des notifications quand les contacts se connectent ou se déconnectent',
                'privacy.notifications.specificContact': 'Notifications de Contact Spécifique',
                'privacy.notifications.specificContactDesc': 'Activer les notifications uniquement pour les contacts sélectionnés',
                'privacy.notifications.autoRejectCalls': 'Rejeter les Appels Automatiquement',
                'privacy.notifications.autoRejectCallsDesc': 'Rejeter automatiquement les appels entrants',
                'privacy.notifications.sound': 'Son de Notification',
                'privacy.notifications.soundDesc': 'Activer le son pour les notifications de confidentialité',
                
                // 通用
                'common.save': 'Sauvegarder',
                'common.reset': 'Réinitialiser',
                'common.close': 'Fermer',
                'common.success': 'Succès',
                'common.error': 'Erreur',
                'common.warning': 'Avertissement',
                'common.confirm': 'Confirmer',
                'common.cancel': 'Annuler',
                
                // 消息
                'privacy.saveSuccess': 'Paramètres de confidentialité sauvegardés avec succès',
                'privacy.saveError': 'Échec de la sauvegarde des paramètres de confidentialité',
                'privacy.resetSuccess': 'Paramètres de confidentialité réinitialisés avec succès',
                'privacy.resetError': 'Échec de la réinitialisation des paramètres de confidentialité',
                'privacy.resetConfirm': 'Réinitialiser les Paramètres de Confidentialité',
                'privacy.resetConfirmDesc': 'Êtes-vous sûr de vouloir réinitialiser tous les paramètres de confidentialité aux valeurs par défaut ? Cette action ne peut pas être annulée.'
            }
        };
    }

    /**
     * 获取翻译文本
     */
    t(key, params = {}) {
        const currentTranslations = this.translations[this.currentLocale] || {};
        const fallbackTranslations = this.translations[this.fallbackLocale] || {};
        
        let text = currentTranslations[key] || fallbackTranslations[key] || key;
        
        // 替换参数
        Object.entries(params).forEach(([param, value]) => {
            text = text.replace(new RegExp(`\\{\\{${param}\\}\\}`, 'g'), value);
        });
        
        return text;
    }

    /**
     * 设置当前语言
     */
    setLocale(locale) {
        const normalizedLocale = this.normalizeLocale(locale);
        if (this.translations[normalizedLocale]) {
            this.currentLocale = normalizedLocale;
            return true;
        }
        return false;
    }

    /**
     * 获取当前语言
     */
    getCurrentLocale() {
        return this.currentLocale;
    }

    /**
     * 获取支持的语言列表
     */
    getSupportedLocales() {
        return Object.keys(this.translations);
    }

    /**
     * 检查是否支持某种语言
     */
    isLocaleSupported(locale) {
        const normalizedLocale = this.normalizeLocale(locale);
        return this.translations.hasOwnProperty(normalizedLocale);
    }

    /**
     * 获取语言名称
     */
    getLocaleName(locale) {
        const names = {
            'en': 'English',
            'zh-cn': '简体中文',
            'zh-tw': '繁體中文',
            'es': 'Español',
            'pt-br': 'Português (Brasil)',
            'fr': 'Français',
            'de': 'Deutsch',
            'it': 'Italiano',
            'ja': '日本語',
            'ko': '한국어',
            'ru': 'Русский',
            'ar': 'العربية'
        };
        
        return names[locale] || locale;
    }

    /**
     * 添加自定义翻译
     */
    addTranslations(locale, translations) {
        const normalizedLocale = this.normalizeLocale(locale);
        
        if (!this.translations[normalizedLocale]) {
            this.translations[normalizedLocale] = {};
        }
        
        Object.assign(this.translations[normalizedLocale], translations);
    }

    /**
     * 获取所有翻译键
     */
    getAllKeys() {
        const keys = new Set();
        
        Object.values(this.translations).forEach(translations => {
            Object.keys(translations).forEach(key => keys.add(key));
        });
        
        return Array.from(keys).sort();
    }

    /**
     * 检查翻译完整性
     */
    checkTranslationCompleteness() {
        const allKeys = this.getAllKeys();
        const report = {};
        
        Object.keys(this.translations).forEach(locale => {
            const translations = this.translations[locale];
            const missingKeys = allKeys.filter(key => !translations[key]);
            
            report[locale] = {
                total: allKeys.length,
                translated: allKeys.length - missingKeys.length,
                missing: missingKeys,
                completeness: Math.round(((allKeys.length - missingKeys.length) / allKeys.length) * 100)
            };
        });
        
        return report;
    }

    /**
     * 导出翻译
     */
    exportTranslations(locale = null) {
        if (locale) {
            const normalizedLocale = this.normalizeLocale(locale);
            return {
                locale: normalizedLocale,
                name: this.getLocaleName(normalizedLocale),
                translations: this.translations[normalizedLocale] || {}
            };
        }
        
        return {
            locales: Object.keys(this.translations).map(locale => ({
                locale: locale,
                name: this.getLocaleName(locale),
                translations: this.translations[locale]
            }))
        };
    }

    /**
     * 导入翻译
     */
    importTranslations(data) {
        if (data.locale && data.translations) {
            // 单个语言导入
            this.addTranslations(data.locale, data.translations);
        } else if (data.locales && Array.isArray(data.locales)) {
            // 多语言导入
            data.locales.forEach(localeData => {
                if (localeData.locale && localeData.translations) {
                    this.addTranslations(localeData.locale, localeData.translations);
                }
            });
        }
    }
}

// 暴露到全局作用域
window.PrivacyLocales = PrivacyLocales;
