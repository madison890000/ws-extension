/**
 * WhatsUp+ Clone - Internationalization (i18n) Module
 * 国际化统一管理模块
 * 
 * 这个模块统一管理所有多语言文本，便于维护和扩展
 */

const i18n = (function() {
    'use strict';

    // 所有多语言文本的统一定义
    const translations = {
        // 英语
        en: {
            // 主菜单
            menu: {
                sendToNonContact: 'Send message to non contact',
                options: 'Options',
                privacy: 'Privacy',
                postStatus: 'Post status',
                darkTheme: 'Dark theme',
                lightTheme: 'Light theme',
                newBadge: 'New!',
                premiumTools: 'PREMIUM TOOLS',
                numberChecker: 'Number Checker',
                sendAutoMessage: 'Send automatic message',
                scheduledMessages: 'Scheduled messages',
                chatbotFlow: 'Chatbot Flow',
                aiAssistant: 'A.I. Assistant',
                toolsForGroups: 'Tools for groups',
                singleLink: 'Single link for groups',
                exportGroupMembers: 'Export group members',
                exportContacts: 'Export contacts',
                exportBackup: 'Export/Import Backup',
                reports: 'Reports',
                checkUpdate: 'Check for updates'
            },
            // 通用文本
            common: {
                ok: 'OK',
                cancel: 'Cancel',
                close: 'Close',
                save: 'Save',
                delete: 'Delete',
                edit: 'Edit',
                loading: 'Loading...',
                error: 'Error',
                success: 'Success',
                warning: 'Warning',
                confirm: 'Confirm'
            },
            // 卡密系统
            license: {
                title: 'Activate License',
                message: 'Premium Features Require Activation',
                description: 'Please enter your license key to use premium features.',
                keyLabel: 'License Key',
                keyPlaceholder: 'WPLUS-XXXX-XXXX-XXXX',
                activateButton: 'Activate',
                expiredTitle: 'License Expired',
                expiredMessage: 'Your license has expired, please reactivate',
                expiredDescription: 'Please enter a new license key to continue using premium features.',
                renewButton: 'Reactivate',
                successMessage: 'License activated successfully!',
                failedMessage: 'Activation failed',
                invalidFormat: 'Invalid license key format',
                networkError: 'Network connection failed, please check your connection and try again',
                expired: 'License expired',
                alreadyActivated: 'License already activated'
            }
        },

        // 葡萄牙语
        pt: {
            menu: {
                sendToNonContact: 'Mensagem para não contato',
                options: 'Opções',
                privacy: 'Privacidade',
                postStatus: 'Postar status',
                darkTheme: 'Tema escuro',
                lightTheme: 'Tema claro',
                newBadge: 'Novo!',
                premiumTools: 'FERRAMENTAS PREMIUM',
                numberChecker: 'Verificador de Número',
                sendAutoMessage: 'Enviar mensagem automática',
                scheduledMessages: 'Mensagens agendadas',
                chatbotFlow: 'Fluxo de Chatbot',
                aiAssistant: 'Assistente de I.A.',
                toolsForGroups: 'Ferramentas para grupos',
                singleLink: 'Link único para grupos',
                exportGroupMembers: 'Exportar membros do grupo',
                exportContacts: 'Exportar contatos',
                exportBackup: 'Exportar/Importar Backup',
                reports: 'Relatórios',
                checkUpdate: 'Verificar atualizações'
            },
            common: {
                ok: 'OK',
                cancel: 'Cancelar',
                close: 'Fechar',
                save: 'Salvar',
                delete: 'Excluir',
                edit: 'Editar',
                loading: 'Carregando...',
                error: 'Erro',
                success: 'Sucesso',
                warning: 'Aviso',
                confirm: 'Confirmar'
            },
            // 卡密系统
            license: {
                title: 'Ativar Licença',
                message: 'Recursos Premium Requerem Ativação',
                description: 'Por favor, insira sua chave de licença para usar recursos premium.',
                keyLabel: 'Chave de Licença',
                keyPlaceholder: 'WPLUS-XXXX-XXXX-XXXX',
                activateButton: 'Ativar',
                expiredTitle: 'Licença Expirada',
                expiredMessage: 'Sua licença expirou, por favor reative',
                expiredDescription: 'Por favor, insira uma nova chave de licença para continuar usando recursos premium.',
                renewButton: 'Reativar',
                successMessage: 'Licença ativada com sucesso!',
                failedMessage: 'Falha na ativação',
                invalidFormat: 'Formato de chave de licença inválido',
                networkError: 'Falha na conexão de rede, verifique sua conexão e tente novamente',
                expired: 'Licença expirada',
                alreadyActivated: 'Licença já ativada'
            }
        },

        // 西班牙语
        es: {
            menu: {
                sendToNonContact: 'Enviar mensaje a no contacto',
                options: 'Opciones',
                privacy: 'Privacidad',
                postStatus: 'Publicar estado',
                darkTheme: 'Tema oscuro',
                lightTheme: 'Tema claro',
                newBadge: '¡Nuevo!',
                premiumTools: 'HERRAMIENTAS PREMIUM',
                numberChecker: 'Verificador de Número',
                sendAutoMessage: 'Enviar mensaje automático',
                scheduledMessages: 'Mensajes programados',
                chatbotFlow: 'Flujo de Chatbot',
                aiAssistant: 'Asistente de I.A.',
                toolsForGroups: 'Herramientas para grupos',
                singleLink: 'Enlace único para grupos',
                exportGroupMembers: 'Exportar miembros del grupo',
                exportContacts: 'Exportar contactos',
                exportBackup: 'Exportar/Importar Backup',
                reports: 'Informes',
                checkUpdate: 'Buscar actualizaciones'
            },
            common: {
                ok: 'OK',
                cancel: 'Cancelar',
                close: 'Cerrar',
                save: 'Guardar',
                delete: 'Eliminar',
                edit: 'Editar',
                loading: 'Cargando...',
                error: 'Error',
                success: 'Éxito',
                warning: 'Advertencia',
                confirm: 'Confirmar'
            },
            // 卡密系统
            license: {
                title: 'Activar Licencia',
                message: 'Las Funciones Premium Requieren Activación',
                description: 'Por favor ingrese su clave de licencia para usar funciones premium.',
                keyLabel: 'Clave de Licencia',
                keyPlaceholder: 'WPLUS-XXXX-XXXX-XXXX',
                activateButton: 'Activar',
                expiredTitle: 'Licencia Expirada',
                expiredMessage: 'Su licencia ha expirado, por favor reactive',
                expiredDescription: 'Por favor ingrese una nueva clave de licencia para continuar usando funciones premium.',
                renewButton: 'Reactivar',
                successMessage: '¡Licencia activada exitosamente!',
                failedMessage: 'Activación fallida',
                invalidFormat: 'Formato de clave de licencia inválido',
                networkError: 'Conexión de red fallida, verifique su conexión e intente nuevamente',
                expired: 'Licencia expirada',
                alreadyActivated: 'Licencia ya activada'
            }
        },

        // 法语
        fr: {
            menu: {
                sendToNonContact: 'Envoyer un message à sans contact',
                options: 'Options',
                privacy: 'Confidentialité',
                postStatus: 'Publier le statut',
                darkTheme: 'Thème sombre',
                lightTheme: 'Thème clair',
                newBadge: 'Nouveau!',
                premiumTools: 'OUTILS PREMIUM',
                numberChecker: 'Vérificateur de Numéro',
                sendAutoMessage: 'Envoyer un message automatique',
                scheduledMessages: 'Messages programmés',
                chatbotFlow: 'Flux de Chatbot',
                aiAssistant: 'Assistant I.A.',
                toolsForGroups: 'Outils pour les groupes',
                singleLink: 'Lien unique pour les groupes',
                exportGroupMembers: 'Exporter les membres du groupe',
                exportContacts: 'Exporter les contacts',
                exportBackup: 'Exporter/Importer Sauvegarde',
                reports: 'Rapports',
                checkUpdate: 'Vérifier les mises à jour'
            },
            common: {
                ok: 'OK',
                cancel: 'Annuler',
                close: 'Fermer',
                save: 'Enregistrer',
                delete: 'Supprimer',
                edit: 'Modifier',
                loading: 'Chargement...',
                error: 'Erreur',
                success: 'Succès',
                warning: 'Avertissement',
                confirm: 'Confirmer'
            },
            // 卡密系统
            license: {
                title: 'Activer la Licence',
                message: 'Les Fonctionnalités Premium Nécessitent une Activation',
                description: 'Veuillez saisir votre clé de licence pour utiliser les fonctionnalités premium.',
                keyLabel: 'Clé de Licence',
                keyPlaceholder: 'WPLUS-XXXX-XXXX-XXXX',
                activateButton: 'Activer',
                expiredTitle: 'Licence Expirée',
                expiredMessage: 'Votre licence a expiré, veuillez réactiver',
                expiredDescription: 'Veuillez saisir une nouvelle clé de licence pour continuer à utiliser les fonctionnalités premium.',
                renewButton: 'Réactiver',
                successMessage: 'Licence activée avec succès!',
                failedMessage: 'Échec de l\'activation',
                invalidFormat: 'Format de clé de licence invalide',
                networkError: 'Échec de la connexion réseau, vérifiez votre connexion et réessayez',
                expired: 'Licence expirée',
                alreadyActivated: 'Licence déjà activée'
            }
        },

        // 简体中文
        zh_CN: {
            menu: {
                sendToNonContact: '发送消息给非联系人',
                options: '选项设置',
                privacy: '隐私保护',
                postStatus: '发布状态',
                darkTheme: '深色主题',
                lightTheme: '浅色主题',
                newBadge: '新功能!',
                premiumTools: '高级工具',
                numberChecker: '号码检测',
                sendAutoMessage: '发送自动消息',
                scheduledMessages: '定时消息',
                chatbotFlow: '聊天机器人流程',
                aiAssistant: 'AI智能助手',
                toolsForGroups: '群组工具',
                singleLink: '群组单链接',
                exportGroupMembers: '导出群组成员',
                exportContacts: '导出联系人',
                exportBackup: '导出/导入备份',
                reports: '数据报告',
                checkUpdate: '检查更新'
            },
            common: {
                ok: '确定',
                cancel: '取消',
                close: '关闭',
                save: '保存',
                delete: '删除',
                edit: '编辑',
                loading: '加载中...',
                error: '错误',
                success: '成功',
                warning: '警告',
                confirm: '确认'
            },
            // 卡密系统
            license: {
                title: '激活卡密',
                message: '高级功能需要激活',
                description: '请输入您的激活卡密来使用高级功能。',
                keyLabel: '激活卡密',
                keyPlaceholder: 'WPLUS-XXXX-XXXX-XXXX',
                activateButton: '激活',
                expiredTitle: '卡密已过期',
                expiredMessage: '您的卡密已过期，请重新激活',
                expiredDescription: '请输入新的激活卡密继续使用高级功能。',
                renewButton: '重新激活',
                successMessage: '卡密激活成功！',
                failedMessage: '激活失败',
                invalidFormat: '卡密格式不正确',
                networkError: '网络连接失败，请检查网络连接后重试',
                expired: '卡密已过期',
                alreadyActivated: '卡密已激活'
            }
        }
    };

    // 当前语言缓存
    let currentLanguage = null;

    /**
     * 获取当前语言
     * @returns {string} 语言代码
     */
    function getCurrentLanguage() {
        // 如果已缓存，直接返回
        if (currentLanguage) {
            return currentLanguage;
        }

        try {
            // 1. 优先读取用户在扩展选项中设置的语言
            const savedSettings = localStorage.getItem('whatsup-extension-settings');
            if (savedSettings) {
                const settings = JSON.parse(savedSettings);
                if (settings.currentLanguage && settings.currentLanguage !== 'auto') {
                    currentLanguage = settings.currentLanguage;
                    console.log('[i18n] 使用设置的语言:', currentLanguage);
                    return currentLanguage;
                }
            }
        } catch (error) {
            console.warn('[i18n] Error reading language settings:', error);
        }
        
        // 2. 默认使用中文，不再根据浏览器语言自动切换
        currentLanguage = 'zh_CN';
        console.log('[i18n] 使用默认语言: zh_CN');
        return currentLanguage;
    }

    /**
     * 设置当前语言
     * @param {string} lang - 语言代码
     */
    function setLanguage(lang) {
        // 如果是 'auto' 或者不支持的语言，使用默认中文
        if (lang === 'auto' || !translations[lang]) {
            if (lang !== 'auto') {
                console.warn(`[i18n] Language '${lang}' not supported, falling back to 'zh_CN'`);
            }
            currentLanguage = 'zh_CN';
        } else {
            currentLanguage = lang;
        }
        
        // 触发语言变更事件
        const event = new CustomEvent('languageChanged', {
            detail: { language: currentLanguage }
        });
        window.dispatchEvent(event);
    }

    /**
     * 获取翻译文本
     * @param {string} key - 文本键名，支持点号分隔的路径，如 'menu.options'
     * @param {object} params - 可选参数，用于替换文本中的占位符
     * @returns {string} 翻译后的文本
     */
    function t(key, params = {}) {
        const lang = getCurrentLanguage();
        const keys = key.split('.');
        
        let text = translations[lang];
        
        // 遍历键路径获取文本
        for (const k of keys) {
            if (text && typeof text === 'object') {
                text = text[k];
            } else {
                break;
            }
        }
        
        // 如果找不到翻译，回退到英文
        if (!text || typeof text !== 'string') {
            text = translations.en;
            for (const k of keys) {
                if (text && typeof text === 'object') {
                    text = text[k];
                } else {
                    break;
                }
            }
        }
        
        // 如果还是找不到，返回键名
        if (!text || typeof text !== 'string') {
            console.warn(`[i18n] Translation not found for key: ${key}`);
            return key;
        }
        
        // 替换参数占位符
        let result = text;
        for (const [param, value] of Object.entries(params)) {
            result = result.replace(new RegExp(`{${param}}`, 'g'), value);
        }
        
        return result;
    }

    /**
     * 获取某个命名空间下的所有翻译
     * @param {string} namespace - 命名空间，如 'menu'
     * @returns {object} 该命名空间下的所有翻译
     */
    function getNamespace(namespace) {
        const lang = getCurrentLanguage();
        return translations[lang]?.[namespace] || translations.en[namespace] || {};
    }

    /**
     * 获取所有支持的语言
     * @returns {array} 语言代码数组
     */
    function getSupportedLanguages() {
        return Object.keys(translations);
    }

    /**
     * 添加新的翻译
     * @param {string} lang - 语言代码
     * @param {object} data - 翻译数据
     */
    function addTranslations(lang, data) {
        if (!translations[lang]) {
            translations[lang] = {};
        }
        
        // 深度合并翻译数据
        function deepMerge(target, source) {
            for (const key in source) {
                if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
                    if (!target[key]) target[key] = {};
                    deepMerge(target[key], source[key]);
                } else {
                    target[key] = source[key];
                }
            }
        }
        
        deepMerge(translations[lang], data);
    }

    /**
     * 清除语言缓存（在语言切换时使用）
     */
    function clearCache() {
        currentLanguage = null;
    }

    // 监听语言设置变更
    window.addEventListener('storage', function(e) {
        if (e.key === 'whatsup-extension-settings') {
            clearCache();
        }
    });

    // 公开API
    return {
        t: t,                                   // 获取翻译文本
        getNamespace: getNamespace,             // 获取命名空间
        getCurrentLanguage: getCurrentLanguage, // 获取当前语言
        setLanguage: setLanguage,               // 设置语言
        getSupportedLanguages: getSupportedLanguages, // 获取支持的语言列表
        addTranslations: addTranslations,       // 添加翻译
        clearCache: clearCache                  // 清除缓存
    };
})();

// 全局访问
window.i18n = i18n;

// 暴露 getCurrentLanguage 到全局，方便其他模块使用
window.getCurrentLanguage = i18n.getCurrentLanguage;

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = i18n;
}


