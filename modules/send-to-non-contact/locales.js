/**
 * Send to Non Contact - Multi-language Support
 * 多语言支持文件
 */

const SendToNonContactLocales = {
    // 英语
    en: {
        title: "Send message to non contact",
        subtitle: "Open a conversation with any phone number",
        description: "Enter the phone number to start a conversation",
        country: "Country",
        phoneNumber: "Telephone number",
        phoneNumberPlaceholder: "Enter phone number",
        openConversation: "OPEN CHAT",
        close: "Close",
        cancel: "Cancel",
        success: "Open conversation with ",
        error: "Enter the contact's phone number!",
        otherCountries: "Other countries",
        noResults: "No matching results",
        moreResults: "more results...",
        validation: {
            required: "Phone number is required",
            invalid: "Please enter a valid phone number",
            tooShort: "Phone number is too short",
            tooLong: "Phone number is too long"
        }
    },

    // 葡萄牙语
    pt: {
        title: "Mensagem para não contato",
        subtitle: "Abrir conversa com qualquer número de telefone",
        description: "Digite o número do telefone para iniciar uma conversa",
        country: "País",
        phoneNumber: "Número do telefone",
        phoneNumberPlaceholder: "Digite o número",
        openConversation: "ABRIR CONVERSA",
        close: "Fechar",
        cancel: "Cancelar",
        success: "Conversa aberta com ",
        error: "Digite o número de telefone do contato!",
        otherCountries: "Outros países",
        noResults: "Nenhum resultado correspondente",
        moreResults: "mais resultados...",
        validation: {
            required: "Número do telefone é obrigatório",
            invalid: "Digite um número de telefone válido",
            tooShort: "Número do telefone muito curto",
            tooLong: "Número do telefone muito longo"
        }
    },

    // 西班牙语
    es: {
        title: "Enviar mensaje a no contacto",
        subtitle: "Abrir conversación con cualquier número de teléfono",
        description: "Ingrese el número de teléfono para iniciar una conversación",
        country: "País",
        phoneNumber: "Numero de teléfono",
        phoneNumberPlaceholder: "Ingrese el número",
        openConversation: "ABRIR CHAT",
        close: "Cerrar",
        cancel: "Cancelar",
        success: "Conversación abierta con ",
        error: "¡Ingrese el número de teléfono del contacto!",
        otherCountries: "Otros países",
        noResults: "No se encontraron resultados",
        moreResults: "más resultados...",
        validation: {
            required: "El número de teléfono es requerido",
            invalid: "Ingrese un número de teléfono válido",
            tooShort: "Número de teléfono demasiado corto",
            tooLong: "Número de teléfono demasiado largo"
        }
    },

    // 法语
    fr: {
        title: "Envoyer un message à sans contact",
        subtitle: "Ouvrir une conversation avec n'importe quel numéro de téléphone",
        description: "Entrez le numéro de téléphone pour démarrer une conversation",
        country: "Pays",
        phoneNumber: "Numéro de téléphone",
        phoneNumberPlaceholder: "Entrez le numéro",
        openConversation: "OUVRIR CHAT",
        close: "Fermer",
        cancel: "Annuler",
        success: "Conversation ouverte avec ",
        error: "Entrez le numéro de téléphone du contact!",
        otherCountries: "Autres pays",
        noResults: "Aucun résultat correspondant",
        moreResults: "plus de résultats...",
        validation: {
            required: "Le numéro de téléphone est requis",
            invalid: "Veuillez entrer un numéro de téléphone valide",
            tooShort: "Numéro de téléphone trop court",
            tooLong: "Numéro de téléphone trop long"
        }
    },

    // 简体中文
    zh_CN: {
        title: "发送消息给非联系人",
        subtitle: "与任何电话号码开始对话",
        description: "输入电话号码开始对话",
        country: "国家/地区",
        phoneNumber: "电话号码",
        phoneNumberPlaceholder: "输入电话号码",
        openConversation: "打开聊天",
        close: "关闭",
        cancel: "取消",
        success: "已开始与 ",
        error: "请输入联系人的电话号码！",
        otherCountries: "其他国家/地区",
        noResults: "无匹配结果",
        moreResults: "个结果...",
        validation: {
            required: "电话号码是必需的",
            invalid: "请输入有效的电话号码",
            tooShort: "电话号码太短",
            tooLong: "电话号码太长"
        }
    }
};

/**
 * 获取当前语言
 * @returns {string} 语言代码
 */
function getCurrentLanguage() {
    try {
        // 优先读取用户在扩展选项中设置的语言
        const savedSettings = localStorage.getItem('whatsup-extension-settings');
        if (savedSettings) {
            const settings = JSON.parse(savedSettings);
            if (settings.currentLanguage && settings.currentLanguage !== 'auto') {
                return settings.currentLanguage;
            }
        }
    } catch (error) {
        console.warn('[SendToNonContact] Error reading language settings:', error);
    }
    
    // 默认使用中文
    return 'zh_CN';
}

/**
 * 获取本地化文本
 * @param {string} key - 文本键名
 * @param {string} lang - 语言代码
 * @returns {string} 本地化文本
 */
function getLocalizedText(key, lang = null) {
    const currentLang = lang || getCurrentLanguage();
    const keys = key.split('.');
    let text = SendToNonContactLocales[currentLang];
    
    for (const k of keys) {
        text = text && text[k];
    }
    
    return text || SendToNonContactLocales.en[key] || key;
}

// 暴露到全局
if (typeof window !== 'undefined') {
    window.SendToNonContactLocales = SendToNonContactLocales;
    window.getCurrentLanguage = getCurrentLanguage;
    window.getLocalizedText = getLocalizedText;
}

// Node.js 环境导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SendToNonContactLocales, getCurrentLanguage, getLocalizedText };
}
