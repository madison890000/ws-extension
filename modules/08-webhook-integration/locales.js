/**
 * Webhook Integration Module - Localization
 * Webhook集成模块 - 多语言支持
 */

window.WebhookLocales = {
    en: {
        // Menu
        menuTitle: "Webhook Integration",
        menuDescription: "Integrate with external services",
        
        // Modal
        modalTitle: "Webhook Configuration",
        modalSubtitle: "Configure webhooks for incoming and outgoing messages",
        
        // Tabs
        tabIncoming: "Incoming Webhooks",
        tabOutgoing: "Outgoing Webhooks",
        tabLogs: "Webhook Logs",
        tabSettings: "Settings",
        
        // Incoming Webhooks
        incomingTitle: "Incoming Message Webhooks",
        incomingDescription: "Receive notifications when new messages arrive",
        incomingUrl: "Webhook URL",
        incomingUrlPlaceholder: "https://your-server.com/webhook",
        incomingEvents: "Events to Monitor",
        incomingFilters: "Message Filters",
        incomingActive: "Active",
        
        // Outgoing Webhooks
        outgoingTitle: "Outgoing Message Webhooks",
        outgoingDescription: "Send messages from external services",
        outgoingToken: "Access Token",
        outgoingTokenPlaceholder: "Your secure access token",
        outgoingEndpoint: "Endpoint URL",
        outgoingDocumentation: "API Documentation",
        
        // Events
        eventNewMessage: "New Message",
        eventImageMessage: "Image Message",
        eventVideoMessage: "Video Message",
        eventAudioMessage: "Audio Message",
        eventDocumentMessage: "Document Message",
        eventContactMessage: "Contact Message",
        eventLocationMessage: "Location Message",
        eventGroupMessage: "Group Message",
        eventMentioned: "Mentioned (@)",
        
        // Filters
        filterAll: "All Messages",
        filterGroups: "Group Messages Only",
        filterPrivate: "Private Messages Only",
        filterContacts: "From Contacts Only",
        filterNonContacts: "From Non-Contacts Only",
        filterKeywords: "Contains Keywords",
        
        // Settings
        settingsTitle: "Webhook Settings",
        settingsRetry: "Retry Failed Requests",
        settingsRetryAttempts: "Max Retry Attempts",
        settingsTimeout: "Request Timeout (seconds)",
        settingsHeaders: "Custom HTTP Headers",
        settingsFormat: "Payload Format",
        settingsValidation: "SSL Certificate Validation",
        
        // Logs
        logsTitle: "Webhook Activity Logs",
        logsTimestamp: "Timestamp",
        logsEvent: "Event",
        logsStatus: "Status",
        logsUrl: "URL",
        logsResponse: "Response",
        logsClear: "Clear Logs",
        logsExport: "Export Logs",
        logsFilter: "Filter by Status",
        
        // Status
        statusSuccess: "Success",
        statusFailed: "Failed",
        statusPending: "Pending",
        statusRetrying: "Retrying",
        
        // Actions
        btnTest: "Test Webhook",
        btnSave: "Save Configuration",
        btnDelete: "Delete Webhook",
        btnAdd: "Add Webhook",
        btnCancel: "Cancel",
        btnRefresh: "Refresh",
        btnCopy: "Copy",
        
        // Messages
        msgSaved: "Webhook configuration saved successfully!",
        msgDeleted: "Webhook deleted successfully!",
        msgTesting: "Testing webhook...",
        msgTestSuccess: "Webhook test successful!",
        msgTestFailed: "Webhook test failed",
        msgInvalidUrl: "Please enter a valid URL",
        msgRequired: "This field is required",
        msgConfirmDelete: "Are you sure you want to delete this webhook?",
        
        // Help
        helpTitle: "Webhook Integration Help",
        helpIncoming: "Incoming webhooks send data to your server when events occur in WhatsApp",
        helpOutgoing: "Outgoing webhooks allow your server to send messages through WhatsApp",
        helpFormat: "All webhooks use JSON format by default",
        helpSecurity: "Use HTTPS URLs and tokens to ensure secure communication"
    },
    
    pt: {
        // Menu
        menuTitle: "Integração Webhook",
        menuDescription: "Integrar com serviços externos",
        
        // Modal
        modalTitle: "Configuração de Webhook",
        modalSubtitle: "Configure webhooks para mensagens recebidas e enviadas",
        
        // Tabs
        tabIncoming: "Webhooks de Entrada",
        tabOutgoing: "Webhooks de Saída",
        tabLogs: "Logs de Webhook",
        tabSettings: "Configurações",
        
        // Incoming Webhooks
        incomingTitle: "Webhooks de Mensagens Recebidas",
        incomingDescription: "Receba notificações quando novas mensagens chegarem",
        incomingUrl: "URL do Webhook",
        incomingUrlPlaceholder: "https://seu-servidor.com/webhook",
        incomingEvents: "Eventos para Monitorar",
        incomingFilters: "Filtros de Mensagem",
        incomingActive: "Ativo",
        
        // Outgoing Webhooks
        outgoingTitle: "Webhooks de Mensagens Enviadas",
        outgoingDescription: "Envie mensagens de serviços externos",
        outgoingToken: "Token de Acesso",
        outgoingTokenPlaceholder: "Seu token de acesso seguro",
        outgoingEndpoint: "URL do Endpoint",
        outgoingDocumentation: "Documentação da API",
        
        // Events
        eventNewMessage: "Nova Mensagem",
        eventImageMessage: "Mensagem de Imagem",
        eventVideoMessage: "Mensagem de Vídeo",
        eventAudioMessage: "Mensagem de Áudio",
        eventDocumentMessage: "Mensagem de Documento",
        eventContactMessage: "Mensagem de Contato",
        eventLocationMessage: "Mensagem de Localização",
        eventGroupMessage: "Mensagem de Grupo",
        eventMentioned: "Mencionado (@)",
        
        // Filters
        filterAll: "Todas as Mensagens",
        filterGroups: "Apenas Mensagens de Grupo",
        filterPrivate: "Apenas Mensagens Privadas",
        filterContacts: "Apenas de Contatos",
        filterNonContacts: "Apenas de Não-Contatos",
        filterKeywords: "Contém Palavras-chave",
        
        // Settings
        settingsTitle: "Configurações de Webhook",
        settingsRetry: "Tentar Novamente em Falhas",
        settingsRetryAttempts: "Máximo de Tentativas",
        settingsTimeout: "Tempo Limite (segundos)",
        settingsHeaders: "Cabeçalhos HTTP Personalizados",
        settingsFormat: "Formato do Payload",
        settingsValidation: "Validação de Certificado SSL",
        
        // Logs
        logsTitle: "Logs de Atividade do Webhook",
        logsTimestamp: "Data/Hora",
        logsEvent: "Evento",
        logsStatus: "Status",
        logsUrl: "URL",
        logsResponse: "Resposta",
        logsClear: "Limpar Logs",
        logsExport: "Exportar Logs",
        logsFilter: "Filtrar por Status",
        
        // Status
        statusSuccess: "Sucesso",
        statusFailed: "Falhou",
        statusPending: "Pendente",
        statusRetrying: "Tentando Novamente",
        
        // Actions
        btnTest: "Testar Webhook",
        btnSave: "Salvar Configuração",
        btnDelete: "Deletar Webhook",
        btnAdd: "Adicionar Webhook",
        btnCancel: "Cancelar",
        btnRefresh: "Atualizar",
        btnCopy: "Copiar",
        
        // Messages
        msgSaved: "Configuração de webhook salva com sucesso!",
        msgDeleted: "Webhook deletado com sucesso!",
        msgTesting: "Testando webhook...",
        msgTestSuccess: "Teste de webhook bem-sucedido!",
        msgTestFailed: "Teste de webhook falhou",
        msgInvalidUrl: "Por favor, insira uma URL válida",
        msgRequired: "Este campo é obrigatório",
        msgConfirmDelete: "Tem certeza que deseja deletar este webhook?",
        
        // Help
        helpTitle: "Ajuda de Integração Webhook",
        helpIncoming: "Webhooks de entrada enviam dados para seu servidor quando eventos ocorrem no WhatsApp",
        helpOutgoing: "Webhooks de saída permitem que seu servidor envie mensagens através do WhatsApp",
        helpFormat: "Todos os webhooks usam formato JSON por padrão",
        helpSecurity: "Use URLs HTTPS e tokens para garantir comunicação segura"
    },
    
    es: {
        // Menu
        menuTitle: "Integración Webhook",
        menuDescription: "Integrar con servicios externos",
        
        // Modal
        modalTitle: "Configuración de Webhook",
        modalSubtitle: "Configurar webhooks para mensajes entrantes y salientes",
        
        // Tabs
        tabIncoming: "Webhooks Entrantes",
        tabOutgoing: "Webhooks Salientes",
        tabLogs: "Registros de Webhook",
        tabSettings: "Configuración",
        
        // Events
        eventNewMessage: "Nuevo Mensaje",
        eventImageMessage: "Mensaje de Imagen",
        eventVideoMessage: "Mensaje de Video",
        eventAudioMessage: "Mensaje de Audio",
        eventDocumentMessage: "Mensaje de Documento",
        eventContactMessage: "Mensaje de Contacto",
        eventLocationMessage: "Mensaje de Ubicación",
        eventGroupMessage: "Mensaje de Grupo",
        eventMentioned: "Mencionado (@)",
        
        // Actions
        btnTest: "Probar Webhook",
        btnSave: "Guardar Configuración",
        btnDelete: "Eliminar Webhook",
        btnAdd: "Agregar Webhook",
        btnCancel: "Cancelar",
        btnRefresh: "Actualizar",
        btnCopy: "Copiar",
        
        // Messages
        msgSaved: "¡Configuración de webhook guardada con éxito!",
        msgDeleted: "¡Webhook eliminado con éxito!",
        msgTesting: "Probando webhook...",
        msgTestSuccess: "¡Prueba de webhook exitosa!",
        msgTestFailed: "Prueba de webhook fallida",
        msgInvalidUrl: "Por favor, ingrese una URL válida",
        msgRequired: "Este campo es obligatorio",
        msgConfirmDelete: "¿Está seguro de que desea eliminar este webhook?"
    },
    
    fr: {
        // Menu
        menuTitle: "Intégration Webhook",
        menuDescription: "Intégrer avec des services externes",
        
        // Modal
        modalTitle: "Configuration Webhook",
        modalSubtitle: "Configurer les webhooks pour les messages entrants et sortants",
        
        // Tabs
        tabIncoming: "Webhooks Entrants",
        tabOutgoing: "Webhooks Sortants",
        tabLogs: "Journaux Webhook",
        tabSettings: "Paramètres",
        
        // Events
        eventNewMessage: "Nouveau Message",
        eventImageMessage: "Message Image",
        eventVideoMessage: "Message Vidéo",
        eventAudioMessage: "Message Audio",
        eventDocumentMessage: "Message Document",
        eventContactMessage: "Message Contact",
        eventLocationMessage: "Message de Localisation",
        eventGroupMessage: "Message de Groupe",
        eventMentioned: "Mentionné (@)",
        
        // Actions
        btnTest: "Tester Webhook",
        btnSave: "Enregistrer Configuration",
        btnDelete: "Supprimer Webhook",
        btnAdd: "Ajouter Webhook",
        btnCancel: "Annuler",
        btnRefresh: "Actualiser",
        btnCopy: "Copier",
        
        // Messages
        msgSaved: "Configuration webhook enregistrée avec succès!",
        msgDeleted: "Webhook supprimé avec succès!",
        msgTesting: "Test du webhook...",
        msgTestSuccess: "Test du webhook réussi!",
        msgTestFailed: "Test du webhook échoué",
        msgInvalidUrl: "Veuillez entrer une URL valide",
        msgRequired: "Ce champ est obligatoire",
        msgConfirmDelete: "Êtes-vous sûr de vouloir supprimer ce webhook?"
    }
};

// Get current language
window.getWebhookLocale = function() {
    const lang = window.i18nLanguage || navigator.language.split('-')[0] || 'en';
    return window.WebhookLocales[lang] || window.WebhookLocales.en;
};

