/**
 * Chatbot Flow Module - Internationalization
 * 多语言支持
 */

const chatbotFlowLocales = {
    // 菜单和标题
    menuTitle: {
        en: 'Chatbot Flow',
        es: 'Chatbot Flow',
        fr: 'Chatbot Flow',
        pt: 'Chatbot Flow',
        zh_CN: '聊天机器人流程'
    },
    
    // 编辑器UI
    editorTitle: {
        en: 'Chatbot Flow Editor',
        es: 'Editor de Chatbot Flow',
        fr: 'Éditeur de Chatbot Flow',
        pt: 'Editor de Chatbot Flow',
        zh_CN: '聊天机器人流程编辑器'
    },
    
    editorDescription: {
        en: 'This function is designed for those who want to set up an interactive chat flow with automatic responses. Create the desired flow and let the chat be conducted automatically.',
        es: 'Esta función está diseñada para aquellos que desean configurar un flujo de chat interactivo con respuestas automáticas. Cree el flujo deseado y deje que el chat se realice automáticamente.',
        fr: 'Cette fonction est conçue pour ceux qui souhaitent configurer un flux de chat interactif avec des réponses automatiques. Créez le flux souhaité et laissez le chat se dérouler automatiquement.',
        pt: 'Essa função é destinada a quem deseja montar um fluxo de chat interativo com respostas automáticas. Crie o fluxo desejado e deixe que o chat seja conduzido de forma automática.',
        zh_CN: '此功能专为想要设置带有自动回复的交互式聊天流程的用户而设计。创建所需的流程，让聊天自动进行。'
    },
    
    saveButton: {
        en: 'Save',
        es: 'Guardar',
        fr: 'Enregistrer',
        pt: 'Salvar',
        zh_CN: '保存'
    },
    
    closeButton: {
        en: 'Close',
        es: 'Cerrar',
        fr: 'Fermer',
        pt: 'Fechar',
        zh_CN: '关闭'
    },
    
    clearButton: {
        en: 'Clear',
        es: 'Limpiar',
        fr: 'Effacer',
        pt: 'Limpar',
        zh_CN: '清空'
    },
    
    deleteButton: {
        en: 'Delete',
        es: 'Eliminar',
        fr: 'Supprimer',
        pt: 'Deletar',
        zh_CN: '删除'
    },
    
    // 节点类型
    nodeStart: {
        en: 'Start',
        es: 'Inicio',
        fr: 'Début',
        pt: 'Início',
        zh_CN: '开始'
    },
    
    nodeMessage: {
        en: 'Message',
        es: 'Mensaje',
        fr: 'Message',
        pt: 'Mensagem',
        zh_CN: '消息'
    },
    
    nodeTrigger: {
        en: 'Message Trigger',
        es: 'Disparador de Mensaje',
        fr: 'Déclencheur de Message',
        pt: 'Gatilho de Mensagem',
        zh_CN: '消息触发器'
    },
    
    nodeTriggerDesc: {
        en: 'Trigger flow when message matches:',
        es: 'Activar flujo cuando el mensaje coincida:',
        fr: 'Déclencher le flux lorsque le message correspond:',
        pt: 'Disparar fluxo quando mensagem corresponder:',
        zh_CN: '当消息匹配时触发流程：'
    },
    
    matchContains: {
        en: 'Contains',
        es: 'Contiene',
        fr: 'Contient',
        pt: 'Contém',
        zh_CN: '包含'
    },
    
    matchEquals: {
        en: 'Equals',
        es: 'Es igual a',
        fr: 'Égale',
        pt: 'É igual a',
        zh_CN: '等于'
    },
    
    matchStartsWith: {
        en: 'Starts with',
        es: 'Comienza con',
        fr: 'Commence par',
        pt: 'Começa com',
        zh_CN: '以...开头'
    },
    
    matchEndsWith: {
        en: 'Ends with',
        es: 'Termina con',
        fr: 'Finit par',
        pt: 'Termina com',
        zh_CN: '以...结尾'
    },
    
    matchRegex: {
        en: 'Regex',
        es: 'Expresión regular',
        fr: 'Expression régulière',
        pt: 'Expressão regular',
        zh_CN: '正则表达式'
    },
    
    placeholderKeyword: {
        en: 'Enter keyword or pattern...',
        es: 'Ingrese palabra clave o patrón...',
        fr: 'Entrez un mot-clé ou un modèle...',
        pt: 'Digite palavra-chave ou padrão...',
        zh_CN: '输入关键词或模式...'
    },
    
    ignoreCase: {
        en: 'Ignore case',
        es: 'Ignorar mayúsculas/minúsculas',
        fr: 'Ignorer la casse',
        pt: 'Ignorar maiúsculas/minúsculas',
        zh_CN: '忽略大小写'
    },
    
    nodeResponse: {
        en: 'Response',
        es: 'Respuesta',
        fr: 'Réponse',
        pt: 'Resposta',
        zh_CN: '响应'
    },
    
    nodeCapture: {
        en: 'Capture Data',
        es: 'Capturar Datos',
        fr: 'Capturer des Données',
        pt: 'Capturar Dados',
        zh_CN: '捕获数据'
    },
    
    nodeOptions: {
        en: 'Options',
        es: 'Opciones',
        fr: 'Options',
        pt: 'Opções',
        zh_CN: '选项'
    },
    
    nodeWebhook: {
        en: 'Webhook',
        es: 'Webhook',
        fr: 'Webhook',
        pt: 'Webhook',
        zh_CN: 'Webhook'
    },
    
    nodeSavedMessage: {
        en: 'Saved Message',
        es: 'Mensaje Guardado',
        fr: 'Message Enregistré',
        pt: 'Mensagem Salva',
        zh_CN: '已保存消息'
    },
    
    // 高级节点
    nodeFunnel: {
        en: 'Funnel',
        es: 'Embudo',
        fr: 'Entonnoir',
        pt: 'Funil',
        zh_CN: '漏斗'
    },
    
    nodeButtonResponse: {
        en: 'Button Response',
        es: 'Respuesta con Botones',
        fr: 'Réponse avec Boutons',
        pt: 'Resposta com Botões',
        zh_CN: '按钮响应'
    },
    
    nodeListResponse: {
        en: 'List Response',
        es: 'Respuesta de Lista',
        fr: 'Réponse de Liste',
        pt: 'Resposta de Lista',
        zh_CN: '列表响应'
    },
    
    nodeGroupActions: {
        en: 'Group Actions',
        es: 'Acciones de Grupo',
        fr: 'Actions de Groupe',
        pt: 'Ações de Grupo',
        zh_CN: '群组操作'
    },
    
    nodeGroupListActions: {
        en: 'Group List Actions',
        es: 'Acciones de Lista de Grupos',
        fr: 'Actions de Liste de Groupes',
        pt: 'Ações de Lista de Grupos',
        zh_CN: '群组列表操作'
    },
    
    nodeLabels: {
        en: 'Labels',
        es: 'Etiquetas',
        fr: 'Étiquettes',
        pt: 'Etiquetas',
        zh_CN: '标签'
    },
    
    nodeReact: {
        en: 'React to Message',
        es: 'Reaccionar al Mensaje',
        fr: 'Réagir au Message',
        pt: 'Reagir à Mensagem',
        zh_CN: '消息反应'
    },
    
    nodePin: {
        en: 'Pin Conversation',
        es: 'Fijar Conversación',
        fr: 'Épingler Conversation',
        pt: 'Fixar Conversa',
        zh_CN: '固定对话'
    },
    
    nodeArchive: {
        en: 'Archive Conversation',
        es: 'Archivar Conversación',
        fr: 'Archiver Conversation',
        pt: 'Arquivar Conversa',
        zh_CN: '归档对话'
    },
    
    // 节点描述
    nodeStartDesc: {
        en: 'Start with first message from:',
        es: 'Comience con el primer mensaje de:',
        fr: 'Commencez par le premier message de:',
        pt: 'Iniciar com primeira mensagem de:',
        zh_CN: '从以下开始第一条消息：'
    },
    
    nodeMessageDesc: {
        en: 'Type the message to send',
        es: 'Escriba el mensaje a enviar',
        fr: 'Tapez le message à envoyer',
        pt: 'Digite a mensagem a ser enviada',
        zh_CN: '输入要发送的消息'
    },
    
    nodeResponseDesc: {
        en: 'Write the response',
        es: 'Escribe la respuesta',
        fr: 'Écrivez la réponse',
        pt: 'Escreva a resposta',
        zh_CN: '编写响应'
    },
    
    nodeCaptureDesc: {
        en: 'Capture user data',
        es: 'Capturar datos del usuario',
        fr: 'Capturer les données utilisateur',
        pt: 'Capturar dados do usuário',
        zh_CN: '捕获用户数据'
    },
    
    nodeWebhookDesc: {
        en: 'Send a POST request with contact data to an external URL',
        es: 'Enviar una solicitud POST con datos de contacto a una URL externa',
        fr: 'Envoyer une requête POST avec les données de contact à une URL externe',
        pt: 'Envie uma solicitação POST com dados de contatos para uma URL externa',
        zh_CN: '向外部URL发送带有联系人数据的POST请求'
    },
    
    // 表单标签
    placeholderUrl: {
        en: 'https://website.com/...',
        es: 'https://sitio.com/...',
        fr: 'https://site.com/...',
        pt: 'https://site.com/...',
        zh_CN: 'https://website.com/...'
    },
    
    placeholderMessage: {
        en: 'Type your message here...',
        es: 'Escribe tu mensaje aquí...',
        fr: 'Tapez votre message ici...',
        pt: 'Digite sua mensagem aqui...',
        zh_CN: '在此输入您的消息...'
    },
    
    placeholderOption: {
        en: 'Option text',
        es: 'Texto de opción',
        fr: 'Texte de l\'option',
        pt: 'Texto da opção',
        zh_CN: '选项文本'
    },
    
    // 选择框选项
    selectContacts: {
        en: 'Contacts',
        es: 'Contactos',
        fr: 'Contacts',
        pt: 'Contatos',
        zh_CN: '联系人'
    },
    
    selectNonContacts: {
        en: 'Non contacts',
        es: 'No contactos',
        fr: 'Sans contacts',
        pt: 'Não contatos',
        zh_CN: '非联系人'
    },
    
    selectAll: {
        en: 'All',
        es: 'Todo',
        fr: 'Tous',
        pt: 'Todos',
        zh_CN: '全部'
    },
    
    selectMessage: {
        en: 'Select a message',
        es: 'Seleccione un mensaje',
        fr: 'Sélectionnez un message',
        pt: 'Selecione uma mensagem',
        zh_CN: '选择一条消息'
    },
    
    // 保存数据选项
    saveName: {
        en: 'Name (%namec)',
        es: 'Nombre (%namec)',
        fr: 'Nom (%namec)',
        pt: 'Nome (%namec)',
        zh_CN: '姓名 (%namec)'
    },
    
    saveEmail: {
        en: 'E-mail (%emailc)',
        es: 'E-mail (%emailc)',
        fr: 'E-mail (%emailc)',
        pt: 'E-mail (%emailc)',
        zh_CN: '邮箱 (%emailc)'
    },
    
    saveAddress: {
        en: 'Address (%endc)',
        es: 'Dirección (%endc)',
        fr: 'Adresse (%endc)',
        pt: 'Endereço (%endc)',
        zh_CN: '地址 (%endc)'
    },
    
    saveValue1: {
        en: 'Value1 (%value1)',
        es: 'Valor1 (%value1)',
        fr: 'Valeur1 (%value1)',
        pt: 'Valor1 (%value1)',
        zh_CN: '值1 (%value1)'
    },
    
    saveValue2: {
        en: 'Value2 (%value2)',
        es: 'Valor2 (%value2)',
        fr: 'Valeur2 (%value2)',
        pt: 'Valor2 (%value2)',
        zh_CN: '值2 (%value2)'
    },
    
    // 提示消息
    saving: {
        en: '💾 Saving flow, please wait...',
        es: '💾 Guardando flujo, por favor espere...',
        fr: '💾 Enregistrement du flux, veuillez patienter...',
        pt: '💾 Salvando fluxo, por favor aguarde...',
        zh_CN: '💾 正在保存流程，请稍候...'
    },

    saveSuccess: {
        en: 'Flow saved successfully!',
        es: '¡Flujo guardado con éxito!',
        fr: 'Flux enregistré avec succès!',
        pt: 'Fluxo salvo com sucesso!',
        zh_CN: '流程保存成功！'
    },

    saveSuccessMessage: {
        en: '✅ Flow saved successfully!',
        es: '✅ ¡Flujo guardado con éxito!',
        fr: '✅ Flux enregistré avec succès!',
        pt: '✅ Fluxo salvo com sucesso!',
        zh_CN: '✅ 流程保存成功！'
    },

    saveSuccessTemp: {
        en: 'Saved (Temporary)',
        es: 'Guardado (Temporal)',
        fr: 'Enregistré (Temporaire)',
        pt: 'Salvo (Temporário)',
        zh_CN: '保存成功（临时）'
    },

    saveSuccessTitle: {
        en: 'Save Successful',
        es: 'Guardado con Éxito',
        fr: 'Enregistrement Réussi',
        pt: 'Salvo com Sucesso',
        zh_CN: '保存成功'
    },

    tempUserIdWarning: {
        en: '⚠️ Using temporary user ID, flow may not be accessible on other devices.\nPlease make sure you are logged into WhatsApp Web.',
        es: '⚠️ Usando ID de usuario temporal, el flujo puede no ser accesible en otros dispositivos.\nAsegúrese de haber iniciado sesión en WhatsApp Web.',
        fr: '⚠️ Utilisation d\'un ID utilisateur temporaire, le flux peut ne pas être accessible sur d\'autres appareils.\nAssurez-vous d\'être connecté à WhatsApp Web.',
        pt: '⚠️ Usando ID de usuário temporário, o fluxo pode não estar acessível em outros dispositivos.\nCertifique-se de estar conectado ao WhatsApp Web.',
        zh_CN: '⚠️ 当前使用临时用户ID，流程可能无法在其他设备访问。\n请确保已登录 WhatsApp Web。'
    },

    serverSaveFailed: {
        en: '⚠️ Server save failed, but saved locally\n\nError: {message}\n\nSuggestions:\n1. Check network connection\n2. Refresh page and retry\n3. Flow saved locally, will not be lost',
        es: '⚠️ Error al guardar en el servidor, pero guardado localmente\n\nError: {message}\n\nSugerencias:\n1. Verificar conexión de red\n2. Actualizar página y reintentar\n3. Flujo guardado localmente, no se perderá',
        fr: '⚠️ Échec de l\'enregistrement sur le serveur, mais enregistré localement\n\nErreur: {message}\n\nSuggestions:\n1. Vérifier la connexion réseau\n2. Actualiser la page et réessayer\n3. Flux enregistré localement, ne sera pas perdu',
        pt: '⚠️ Falha ao salvar no servidor, mas salvo localmente\n\nErro: {message}\n\nSugestões:\n1. Verificar conexão de rede\n2. Atualizar página e tentar novamente\n3. Fluxo salvo localmente, não será perdido',
        zh_CN: '⚠️ 服务器保存失败，但已保存到本地浏览器\n\n错误信息: {message}\n\n建议:\n1. 检查网络连接\n2. 刷新页面后重试\n3. 流程已在本地保存，不会丢失'
    },

    partialSuccess: {
        en: 'Partial Success',
        es: 'Éxito Parcial',
        fr: 'Succès Partiel',
        pt: 'Sucesso Parcial',
        zh_CN: '部分成功'
    },

    saveFailedMessage: {
        en: '❌ Save failed\n\nError: {message}\n\nUser ID: {userId}',
        es: '❌ Error al guardar\n\nError: {message}\n\nID de Usuario: {userId}',
        fr: '❌ Échec de l\'enregistrement\n\nErreur: {message}\n\nID Utilisateur: {userId}',
        pt: '❌ Falha ao salvar\n\nErro: {message}\n\nID do Usuário: {userId}',
        zh_CN: '❌ 保存失败\n\n错误: {message}\n\n用户ID: {userId}'
    },

    saveFailedTitle: {
        en: 'Save Failed',
        es: 'Error al Guardar',
        fr: 'Échec de l\'Enregistrement',
        pt: 'Falha ao Salvar',
        zh_CN: '保存失败'
    },

    saveException: {
        en: '❌ Save exception\n\n{message}\n\nPlease try:\n1. Refresh the page\n2. Re-login to WhatsApp Web\n3. Check browser console for details',
        es: '❌ Excepción al guardar\n\n{message}\n\nPor favor intente:\n1. Actualizar la página\n2. Volver a iniciar sesión en WhatsApp Web\n3. Verificar la consola del navegador para detalles',
        fr: '❌ Exception d\'enregistrement\n\n{message}\n\nVeuillez essayer:\n1. Actualiser la page\n2. Se reconnecter à WhatsApp Web\n3. Vérifier la console du navigateur pour plus de détails',
        pt: '❌ Exceção ao salvar\n\n{message}\n\nPor favor tente:\n1. Atualizar a página\n2. Fazer login novamente no WhatsApp Web\n3. Verificar o console do navegador para detalhes',
        zh_CN: '❌ 保存出现异常\n\n{message}\n\n请尝试:\n1. 刷新页面\n2. 重新登录 WhatsApp Web\n3. 检查浏览器控制台获取详细信息'
    },

    saveExceptionTitle: {
        en: 'Save Exception',
        es: 'Excepción al Guardar',
        fr: 'Exception d\'Enregistrement',
        pt: 'Exceção ao Salvar',
        zh_CN: '保存异常'
    },

    saveAs: {
        en: 'Save as:',
        es: 'Guardar como:',
        fr: 'Enregistrer sous:',
        pt: 'Salvar como:',
        zh_CN: '保存为:'
    },
    
    saveError: {
        en: 'Error saving flow',
        es: 'Error al guardar el flujo',
        fr: 'Erreur lors de l\'enregistrement du flux',
        pt: 'Erro ao salvar fluxo',
        zh_CN: '保存流程错误'
    },
    
    loadSuccess: {
        en: 'Flow loaded successfully!',
        es: '¡Flujo cargado con éxito!',
        fr: 'Flux chargé avec succès!',
        pt: 'Fluxo carregado com sucesso!',
        zh_CN: '流程加载成功！'
    },
    
    loadError: {
        en: 'Error loading flow',
        es: 'Error al cargar el flujo',
        fr: 'Erreur lors du chargement du flux',
        pt: 'Erro ao carregar fluxo',
        zh_CN: '加载流程错误'
    },
    
    clearConfirm: {
        en: 'Are you sure you want to clear all nodes?',
        es: '¿Estás seguro de que quieres borrar todos los nodos?',
        fr: 'Êtes-vous sûr de vouloir effacer tous les nœuds?',
        pt: 'Tem certeza de que deseja limpar todos os nós?',
        zh_CN: '确定要清除所有节点吗？'
    },
    
    deleteConfirm: {
        en: 'Are you sure you want to delete this flow?',
        es: '¿Estás seguro de que quieres eliminar este flujo?',
        fr: 'Êtes-vous sûr de vouloir supprimer ce flux?',
        pt: 'Tem certeza de que deseja deletar este fluxo?',
        zh_CN: '确定要删除此流程吗？'
    },
    
    // 示例和帮助
    examples: {
        en: 'Examples:',
        es: 'Ejemplos:',
        fr: 'Exemples:',
        pt: 'Exemplos:',
        zh_CN: '示例：'
    },
    
    example1: {
        en: '%namec - Contact name',
        es: '%namec - Nombre del contacto',
        fr: '%namec - Nom du contact',
        pt: '%namec - Nome do contato',
        zh_CN: '%namec - 联系人姓名'
    },
    
    example2: {
        en: '%numberc - Contact number',
        es: '%numberc - Número del contacto',
        fr: '%numberc - Numéro du contact',
        pt: '%numberc - Número do contato',
        zh_CN: '%numberc - 联系人号码'
    },
    
    example3: {
        en: '%emailc - Contact email',
        es: '%emailc - Email del contacto',
        fr: '%emailc - Email du contact',
        pt: '%emailc - Email do contato',
        zh_CN: '%emailc - 联系人邮箱'
    },
    
    // 操作提示消息
    canvasCleared: {
        en: 'Canvas cleared',
        es: 'Lienzo limpiado',
        fr: 'Toile effacée',
        pt: 'Tela limpa',
        zh_CN: '画布已清空'
    },
    
    loadedFromStorage: {
        en: 'Loaded from local storage',
        es: 'Cargado desde almacenamiento local',
        fr: 'Chargé depuis le stockage local',
        pt: 'Carregado do armazenamento local',
        zh_CN: '已从本地存储加载'
    },
    
    flowDeleted: {
        en: 'Flow deleted successfully',
        es: 'Flujo eliminado con éxito',
        fr: 'Flux supprimé avec succès',
        pt: 'Fluxo deletado com sucesso',
        zh_CN: '流程删除成功'
    },
    
    deleteFlowError: {
        en: 'Error deleting flow',
        es: 'Error al eliminar el flujo',
        fr: 'Erreur lors de la suppression du flux',
        pt: 'Erro ao deletar fluxo',
        zh_CN: '删除流程错误'
    },
    
    drawflowNotLoaded: {
        en: 'Error: Drawflow library not loaded. Please refresh the page.',
        es: 'Error: La biblioteca Drawflow no está cargada. Por favor, actualice la página.',
        fr: 'Erreur: La bibliothèque Drawflow n\'est pas chargée. Veuillez actualiser la page.',
        pt: 'Erro: Biblioteca Drawflow não carregada. Por favor, atualize a página.',
        zh_CN: '错误：Drawflow库未加载。请刷新页面。'
    },
    
    editorNotInitialized: {
        en: 'Editor not initialized',
        es: 'Editor no inicializado',
        fr: 'Éditeur non initialisé',
        pt: 'Editor não inicializado',
        zh_CN: '编辑器未初始化'
    },
    
    // 侧边栏标题
    sidebarTitle: {
        en: 'Drag nodes to canvas',
        es: 'Arrastre nodos al lienzo',
        fr: 'Faites glisser les nœuds vers la toile',
        pt: 'Arraste os nós para a tela',
        zh_CN: '拖动节点到画布'
    },
    
    basicNodes: {
        en: 'Basic Nodes',
        es: 'Nodos Básicos',
        fr: 'Nœuds de Base',
        pt: 'Nós Básicos',
        zh_CN: '基础节点'
    },
    
    groupNodes: {
        en: 'Group Nodes',
        es: 'Nodos de Grupo',
        fr: 'Nœuds de Groupe',
        pt: 'Nós de Grupo',
        zh_CN: '群组节点'
    },
    
    whatsappNodes: {
        en: 'WhatsApp Features',
        es: 'Funciones de WhatsApp',
        fr: 'Fonctionnalités WhatsApp',
        pt: 'Recursos do WhatsApp',
        zh_CN: 'WhatsApp功能'
    },
    
    // 工具栏提示
    zoomIn: {
        en: 'Zoom In',
        es: 'Acercar',
        fr: 'Zoomer',
        pt: 'Aproximar',
        zh_CN: '放大'
    },
    
    zoomOut: {
        en: 'Zoom Out',
        es: 'Alejar',
        fr: 'Dézoomer',
        pt: 'Afastar',
        zh_CN: '缩小'
    },
    
    zoomReset: {
        en: 'Reset Zoom',
        es: 'Restablecer Zoom',
        fr: 'Réinitialiser le Zoom',
        pt: 'Redefinir Zoom',
        zh_CN: '重置缩放'
    },
    
    lockEditor: {
        en: 'Lock Editor',
        es: 'Bloquear Editor',
        fr: 'Verrouiller l\'Éditeur',
        pt: 'Bloquear Editor',
        zh_CN: '锁定编辑器'
    },
    
    unlockEditor: {
        en: 'Unlock Editor',
        es: 'Desbloquear Editor',
        fr: 'Déverrouiller l\'Éditeur',
        pt: 'Desbloquear Editor',
        zh_CN: '解锁编辑器'
    }
};

// 语言缓存，避免频繁调用
let _cachedLanguage = null;
let _languageCacheTime = 0;
const LANGUAGE_CACHE_DURATION = 30000; // 30秒缓存

/**
 * 获取当前语言（同步方法，带缓存）
 * @returns {string} 当前语言代码
 */
function getCurrentChatbotLanguage() {
    // 使用缓存
    const now = Date.now();
    if (_cachedLanguage && (now - _languageCacheTime) < LANGUAGE_CACHE_DURATION) {
        return _cachedLanguage;
    }
    
    let locale = 'en';
    
    // 方式1: 使用全局 getCurrentLanguage 函数
    if (typeof window.getCurrentLanguage === 'function') {
        locale = window.getCurrentLanguage();
        _cachedLanguage = locale;
        _languageCacheTime = now;
        return locale;
    }
    
    // 方式2: 从localStorage获取
    try {
        const savedSettings = localStorage.getItem('whatsup-extension-settings');
        if (savedSettings) {
            const settings = JSON.parse(savedSettings);
            if (settings.currentLanguage && settings.currentLanguage !== 'auto') {
                locale = settings.currentLanguage;
                _cachedLanguage = locale;
                _languageCacheTime = now;
                return locale;
            }
        }
    } catch (e) {
        // 静默处理
    }
    
    // 方式3: 尝试 Chrome i18n API
    let fullLang = 'en';
    if (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getUILanguage) {
        fullLang = chrome.i18n.getUILanguage().toLowerCase();
    } else {
        fullLang = (navigator.language || 'en').toLowerCase();
    }
    
    const langCode = fullLang.split(/[^a-z]/)[0];
    
    // 处理中文
    if (fullLang.includes('zh')) {
        locale = 'zh_CN';
    } else {
        // 其他语言
        const supportedLangs = ['en', 'pt', 'es', 'fr'];
        locale = supportedLangs.includes(langCode) ? langCode : 'en';
    }
    
    // 更新缓存
    _cachedLanguage = locale;
    _languageCacheTime = now;
    return locale;
}

/**
 * 获取本地化文本
 * @param {string} key - 文本键
 * @param {Object} params - 参数对象，用于替换文本中的 {key} 占位符
 * @returns {string} 本地化后的文本
 */
function getChatbotFlowText(key, params = {}) {
    const locale = getCurrentChatbotLanguage();
    let text = chatbotFlowLocales[key]?.[locale] || chatbotFlowLocales[key]?.['en'] || key;
    
    // 替换参数 {message}, {userId} 等
    Object.keys(params).forEach(paramKey => {
        const regex = new RegExp(`\\{${paramKey}\\}`, 'g');
        text = text.replace(regex, params[paramKey]);
    });
    
    return text;
}

// 导出
if (typeof window !== 'undefined') {
    window.chatbotFlowLocales = chatbotFlowLocales;
    window.getChatbotFlowText = getChatbotFlowText;
    window.getCurrentChatbotLanguage = getCurrentChatbotLanguage;
}


