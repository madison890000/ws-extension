/**
 * Auto Update Module Locales
 * 自动更新模块多语言支持
 * 
 * _需求: 4.1, 4.2, 4.3, 4.4, 6.1, 6.2, 6.3_
 */

window.AutoUpdateLocales = {
    // 菜单项
    menuTitle: {
        en: "Check for Updates",
        fr: "Vérifier les mises à jour",
        es: "Buscar actualizaciones",
        pt: "Verificar atualizações",
        zh_CN: "检查更新"
    },
    
    // 当前版本
    currentVersion: {
        en: "Current version",
        fr: "Version actuelle",
        es: "Versión actual",
        pt: "Versão atual",
        zh_CN: "当前版本"
    },
    
    // 更新可用
    updateAvailable: {
        en: "Update available",
        fr: "Mise à jour disponible",
        es: "Actualización disponible",
        pt: "Atualização disponível",
        zh_CN: "有更新可用"
    },
    
    // 最新版本
    latestVersion: {
        en: "You are using the latest version",
        fr: "Vous utilisez la dernière version",
        es: "Estás usando la última versión",
        pt: "Você está usando a versão mais recente",
        zh_CN: "您正在使用最新版本"
    },
    
    // 检查中
    checking: {
        en: "Checking for updates...",
        fr: "Vérification des mises à jour...",
        es: "Buscando actualizaciones...",
        pt: "Verificando atualizações...",
        zh_CN: "正在检查更新..."
    },

    // 更新按钮
    updateNow: {
        en: "Update Now",
        fr: "Mettre à jour maintenant",
        es: "Actualizar ahora",
        pt: "Atualizar agora",
        zh_CN: "立即更新"
    },
    
    // 下载中
    downloading: {
        en: "Downloading update...",
        fr: "Téléchargement de la mise à jour...",
        es: "Descargando actualización...",
        pt: "Baixando atualização...",
        zh_CN: "正在下载更新..."
    },
    
    // 更新成功
    updateSuccess: {
        en: "Update applied successfully!",
        fr: "Mise à jour appliquée avec succès !",
        es: "¡Actualización aplicada con éxito!",
        pt: "Atualização aplicada com sucesso!",
        zh_CN: "更新应用成功！"
    },
    
    // 更新失败
    updateFailed: {
        en: "Update failed",
        fr: "Échec de la mise à jour",
        es: "Error en la actualización",
        pt: "Falha na atualização",
        zh_CN: "更新失败"
    },
    
    // 检查失败
    checkFailed: {
        en: "Failed to check for updates",
        fr: "Échec de la vérification des mises à jour",
        es: "Error al buscar actualizaciones",
        pt: "Falha ao verificar atualizações",
        zh_CN: "检查更新失败"
    },
    
    // 更新日志
    changelog: {
        en: "What's new",
        fr: "Nouveautés",
        es: "Novedades",
        pt: "Novidades",
        zh_CN: "更新内容"
    },
    
    // 完整更新提示
    fullUpdateRequired: {
        en: "This update requires reinstalling the extension",
        fr: "Cette mise à jour nécessite la réinstallation de l'extension",
        es: "Esta actualización requiere reinstalar la extensión",
        pt: "Esta atualização requer reinstalar a extensão",
        zh_CN: "此更新需要重新安装扩展"
    },
    
    // 下载扩展
    downloadExtension: {
        en: "Download Extension",
        fr: "Télécharger l'extension",
        es: "Descargar extensión",
        pt: "Baixar extensão",
        zh_CN: "下载扩展"
    },
    
    // 稍后提醒
    remindLater: {
        en: "Remind me later",
        fr: "Me rappeler plus tard",
        es: "Recordarme más tarde",
        pt: "Lembrar mais tarde",
        zh_CN: "稍后提醒"
    },
    
    // 更新历史
    updateHistory: {
        en: "Update History",
        fr: "Historique des mises à jour",
        es: "Historial de actualizaciones",
        pt: "Histórico de atualizações",
        zh_CN: "更新历史"
    },
    
    // 热更新
    hotUpdate: {
        en: "Hot Update",
        fr: "Mise à jour à chaud",
        es: "Actualización en caliente",
        pt: "Atualização rápida",
        zh_CN: "热更新"
    },
    
    // 完整更新
    fullUpdate: {
        en: "Full Update",
        fr: "Mise à jour complète",
        es: "Actualización completa",
        pt: "Atualização completa",
        zh_CN: "完整更新"
    }
};

/**
 * 获取当前语言的文本
 */
window.AutoUpdateLocales.getText = function(key, lang = 'zh_CN') {
    let currentLang = 'zh_CN';
    
    try {
        if (typeof window.getCurrentLanguage === 'function') {
            currentLang = window.getCurrentLanguage();
        } else if (typeof window.i18n !== 'undefined' && typeof window.i18n.getCurrentLanguage === 'function') {
            currentLang = window.i18n.getCurrentLanguage();
        } else {
            const savedSettings = localStorage.getItem('whatsup-extension-settings');
            if (savedSettings) {
                const settings = JSON.parse(savedSettings);
                if (settings.currentLanguage && settings.currentLanguage !== 'auto') {
                    currentLang = settings.currentLanguage;
                }
            }
            // 默认使用中文，不再检测浏览器语言
        }
    } catch (error) {
        currentLang = 'zh_CN';
    }
    
    const text = this[key];
    if (!text) return key;
    
    return text[currentLang] || text[lang] || text['zh_CN'] || key;
};
