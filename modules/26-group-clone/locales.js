/**
 * Group Clone Module - Localization
 * 群组克隆模块 - 多语言支持
 */

window.GroupCloneLocales = {
    en: {
        menuTitle: "Group Clone & Join",
        menuDescription: "Clone groups or join multiple groups",
        
        modalTitle: "Group Clone & Batch Join",
        
        // Tabs
        tabClone: "Clone Group",
        tabJoin: "Batch Join",
        
        // Clone
        cloneTitle: "Clone a Group",
        cloneDesc: "Create a copy of an existing group",
        groupLink: "Group Link",
        groupLinkPlaceholder: "https://chat.whatsapp.com/...",
        numClones: "Number of Clones",
        cloneSettings: "Clone Settings",
        cloneName: "Clone Group Name",
        cloneDesc2: "Clone Description",
        cloneImage: "Clone Image",
        cloneMembers: "Add Members",
        
        // Join
        joinTitle: "Batch Join Groups",
        joinDesc: "Join multiple groups at once",
        groupLinks: "Group Links",
        groupLinksPlaceholder: "One link per line...",
        joinDelay: "Delay between joins (seconds)",
        
        // Actions
        btnClone: "Clone Group",
        btnJoin: "Join Groups",
        btnCancel: "Cancel",
        btnClear: "Clear",
        
        // Messages
        msgCloning: "Cloning group...",
        msgCloneSuccess: "Group cloned successfully!",
        msgCloneError: "Failed to clone group",
        msgJoining: "Joining groups...",
        msgJoinSuccess: "Successfully joined {count} groups",
        msgJoinError: "Failed to join some groups",
        msgInvalidLink: "Invalid group link",
        msgNoLinks: "Please enter group links",
        
        // Status
        statusPending: "Pending",
        statusProcessing: "Processing",
        statusSuccess: "Success",
        statusFailed: "Failed"
    },
    
    pt: {
        menuTitle: "Clonar Grupos & Entrar",
        menuDescription: "Clonar grupos ou entrar em vários grupos",
        
        modalTitle: "Clonar Grupo & Entrar em Massa",
        
        tabClone: "Clonar Grupo",
        tabJoin: "Entrar em Massa",
        
        cloneTitle: "Clonar um Grupo",
        cloneDesc: "Criar uma cópia de um grupo existente",
        groupLink: "Link do Grupo",
        groupLinkPlaceholder: "https://chat.whatsapp.com/...",
        numClones: "Número de Clones",
        
        joinTitle: "Entrar em Grupos em Massa",
        joinDesc: "Entrar em vários grupos de uma vez",
        groupLinks: "Links dos Grupos",
        groupLinksPlaceholder: "Um link por linha...",
        joinDelay: "Atraso entre entradas (segundos)",
        
        btnClone: "Clonar Grupo",
        btnJoin: "Entrar nos Grupos",
        btnCancel: "Cancelar",
        btnClear: "Limpar",
        
        msgCloning: "Clonando grupo...",
        msgCloneSuccess: "Grupo clonado com sucesso!",
        msgCloneError: "Falha ao clonar grupo",
        msgJoining: "Entrando nos grupos...",
        msgJoinSuccess: "Entrou com sucesso em {count} grupos",
        msgJoinError: "Falha ao entrar em alguns grupos",
        msgInvalidLink: "Link de grupo inválido",
        msgNoLinks: "Por favor, insira links de grupos"
    },
    
    es: {
        menuTitle: "Clonar Grupos & Unirse",
        menuDescription: "Clonar grupos o unirse a varios grupos",
        
        modalTitle: "Clonar Grupo & Unirse en Masa",
        
        tabClone: "Clonar Grupo",
        tabJoin: "Unirse en Masa",
        
        btnClone: "Clonar Grupo",
        btnJoin: "Unirse a Grupos",
        btnCancel: "Cancelar"
    },
    
    fr: {
        menuTitle: "Cloner Groupes & Rejoindre",
        menuDescription: "Cloner des groupes ou rejoindre plusieurs groupes",
        
        modalTitle: "Cloner Groupe & Rejoindre en Masse",
        
        tabClone: "Cloner Groupe",
        tabJoin: "Rejoindre en Masse",
        
        btnClone: "Cloner Groupe",
        btnJoin: "Rejoindre Groupes",
        btnCancel: "Annuler"
    }
};

window.getGroupCloneLocale = function() {
    const lang = window.i18nLanguage || navigator.language.split('-')[0] || 'en';
    return window.GroupCloneLocales[lang] || window.GroupCloneLocales.en;
};

