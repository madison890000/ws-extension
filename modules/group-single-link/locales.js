/**
 * 群组单链接功能 - 多语言支持
 */

const GroupSingleLinkLocales = {
    zh_CN: {
        // 模块标题
        moduleTitle: '群组单链接',
        moduleDescription: '创建一个统一的链接，自动将访问者分配到未满的群组',

        // 按钮
        btnCreate: '创建单链接',
        btnEdit: '编辑',
        btnDelete: '删除',
        btnAddGroup: '添加群组',
        btnSave: '保存',
        btnCancel: '取消',
        btnCopy: '复制链接',
        btnViewStatistics: '查看统计',
        btnRefresh: '刷新',
        btnClose: '关闭',

        // 表单标签
        labelTitle: '标题',
        labelDescription: '描述',
        labelStrategy: '分配策略',
        labelMaxMembers: '每群最大人数',
        labelGroups: '关联群组',
        labelGroupName: '群组名称',
        labelInviteLink: '邀请链接',
        labelCurrentMembers: '当前成员数',
        labelPriority: '优先级',
        labelStatus: '状态',

        // 分配策略
        strategyLeastMembers: '最少成员优先',
        strategyRoundRobin: '轮询分配',
        strategyRandom: '随机分配',

        // 状态
        statusActive: '启用',
        statusInactive: '禁用',
        statusFull: '已满',
        statusAvailable: '可用',

        // 表格列
        colTitle: '标题',
        colLink: '链接',
        colGroups: '群组数',
        colClicks: '点击次数',
        colJoins: '加入人数',
        colCreated: '创建时间',
        colActions: '操作',

        // 消息
        msgCreateSuccess: '单链接创建成功',
        msgCreateFailed: '创建失败',
        msgUpdateSuccess: '更新成功',
        msgUpdateFailed: '更新失败',
        msgDeleteSuccess: '删除成功',
        msgDeleteFailed: '删除失败',
        msgCopySuccess: '链接已复制到剪贴板',
        msgCopyFailed: '复制失败',
        msgNoGroups: '暂无群组',
        msgNoLinks: '暂无单链接',
        msgLoadingGroups: '正在加载群组...',
        msgSelectGroups: '请选择至少一个群组',
        msgConfirmDelete: '确定要删除这个单链接吗？',
        msgConfirmRemoveGroup: '确定要从单链接中移除这个群组吗？',
        msgGroupAdded: '群组已添加',
        msgGroupRemoved: '群组已移除',
        msgAllGroupsFull: '所有群组都已满',

        // 统计信息
        statTotalClicks: '总点击次数',
        statTotalJoins: '总加入人数',
        statTotalGroups: '总群组数',
        statActiveGroups: '活跃群组',
        statFullGroups: '已满群组',
        statTotalMembers: '总成员数',
        statClickRate: '点击转化率',

        // 错误消息
        errorLoadFailed: '加载失败',
        errorInvalidData: '数据格式错误',
        errorNetworkError: '网络错误',
        errorUnknown: '未知错误',
        errorNoGroupSelected: '未选择群组',
        errorTitleRequired: '标题不能为空',
        errorGroupNameRequired: '群组名称不能为空',
        errorInviteLinkRequired: '邀请链接不能为空',

        // 提示
        tipCopyLink: '点击复制链接',
        tipEditLink: '编辑单链接',
        tipDeleteLink: '删除单链接',
        tipViewStats: '查看统计信息',
        tipAddGroup: '添加新群组',
        tipRemoveGroup: '移除群组',
        tipGroupPriority: '数字越大优先级越高',
        tipDistributionStrategy: '选择如何分配新成员到群组',
        
        // 警告信息
        warningTemporaryUser: '无法从 WhatsApp 获取您的账号信息，正在使用临时用户ID。',
        warningTemporaryUserDetails: '您创建的链接将保存在本地，但无法跨设备同步。建议刷新页面并等待 10-15 秒后重试。',
        errorLabel: '错误：'
    },

    en: {
        // Module title
        moduleTitle: 'Group Single Link',
        moduleDescription: 'Create a unified link to automatically assign visitors to available groups',

        // Buttons
        btnCreate: 'Create Link',
        btnEdit: 'Edit',
        btnDelete: 'Delete',
        btnAddGroup: 'Add Group',
        btnSave: 'Save',
        btnCancel: 'Cancel',
        btnCopy: 'Copy Link',
        btnViewStatistics: 'View Statistics',
        btnRefresh: 'Refresh',
        btnClose: 'Close',

        // Form labels
        labelTitle: 'Title',
        labelDescription: 'Description',
        labelStrategy: 'Distribution Strategy',
        labelMaxMembers: 'Max Members per Group',
        labelGroups: 'Associated Groups',
        labelGroupName: 'Group Name',
        labelInviteLink: 'Invite Link',
        labelCurrentMembers: 'Current Members',
        labelPriority: 'Priority',
        labelStatus: 'Status',

        // Distribution strategies
        strategyLeastMembers: 'Least Members First',
        strategyRoundRobin: 'Round Robin',
        strategyRandom: 'Random',

        // Status
        statusActive: 'Active',
        statusInactive: 'Inactive',
        statusFull: 'Full',
        statusAvailable: 'Available',

        // Table columns
        colTitle: 'Title',
        colLink: 'Link',
        colGroups: 'Groups',
        colClicks: 'Clicks',
        colJoins: 'Joins',
        colCreated: 'Created',
        colActions: 'Actions',

        // Messages
        msgCreateSuccess: 'Single link created successfully',
        msgCreateFailed: 'Failed to create link',
        msgUpdateSuccess: 'Updated successfully',
        msgUpdateFailed: 'Failed to update',
        msgDeleteSuccess: 'Deleted successfully',
        msgDeleteFailed: 'Failed to delete',
        msgCopySuccess: 'Link copied to clipboard',
        msgCopyFailed: 'Failed to copy',
        msgNoGroups: 'No groups',
        msgNoLinks: 'No links',
        msgLoadingGroups: 'Loading groups...',
        msgSelectGroups: 'Please select at least one group',
        msgConfirmDelete: 'Are you sure you want to delete this link?',
        msgConfirmRemoveGroup: 'Are you sure you want to remove this group?',
        msgGroupAdded: 'Group added',
        msgGroupRemoved: 'Group removed',
        msgAllGroupsFull: 'All groups are full',

        // Statistics
        statTotalClicks: 'Total Clicks',
        statTotalJoins: 'Total Joins',
        statTotalGroups: 'Total Groups',
        statActiveGroups: 'Active Groups',
        statFullGroups: 'Full Groups',
        statTotalMembers: 'Total Members',
        statClickRate: 'Click Conversion Rate',

        // Error messages
        errorLoadFailed: 'Failed to load',
        errorInvalidData: 'Invalid data format',
        errorNetworkError: 'Network error',
        errorUnknown: 'Unknown error',
        errorNoGroupSelected: 'No group selected',
        errorTitleRequired: 'Title is required',
        errorGroupNameRequired: 'Group name is required',
        errorInviteLinkRequired: 'Invite link is required',

        // Tips
        tipCopyLink: 'Click to copy link',
        tipEditLink: 'Edit single link',
        tipDeleteLink: 'Delete single link',
        tipViewStats: 'View statistics',
        tipAddGroup: 'Add new group',
        tipRemoveGroup: 'Remove group',
        tipGroupPriority: 'Higher number means higher priority',
        tipDistributionStrategy: 'Choose how to assign new members to groups',
        
        // Warnings
        warningTemporaryUser: 'Unable to retrieve your WhatsApp account information. Using temporary user ID.',
        warningTemporaryUserDetails: 'Your links will be saved locally but cannot sync across devices. Please refresh the page and wait 10-15 seconds, then try again.',
        errorLabel: 'Error:'
    },

    pt: {
        // Título do módulo
        moduleTitle: 'Link Único para Grupos',
        moduleDescription: 'Crie um link unificado para atribuir automaticamente visitantes a grupos disponíveis',

        // Botões
        btnCreate: 'Criar Link',
        btnEdit: 'Editar',
        btnDelete: 'Deletar',
        btnAddGroup: 'Adicionar Grupo',
        btnSave: 'Salvar',
        btnCancel: 'Cancelar',
        btnCopy: 'Copiar Link',
        btnViewStatistics: 'Ver Estatísticas',
        btnRefresh: 'Atualizar',
        btnClose: 'Fechar',

        // Rótulos do formulário
        labelTitle: 'Título',
        labelDescription: 'Descrição',
        labelStrategy: 'Estratégia de Distribuição',
        labelMaxMembers: 'Máx. Membros por Grupo',
        labelGroups: 'Grupos Associados',
        labelGroupName: 'Nome do Grupo',
        labelInviteLink: 'Link de Convite',
        labelCurrentMembers: 'Membros Atuais',
        labelPriority: 'Prioridade',
        labelStatus: 'Status',

        // Estratégias de distribuição
        strategyLeastMembers: 'Menos Membros Primeiro',
        strategyRoundRobin: 'Revezamento',
        strategyRandom: 'Aleatório',

        // Status
        statusActive: 'Ativo',
        statusInactive: 'Inativo',
        statusFull: 'Cheio',
        statusAvailable: 'Disponível',

        // Colunas da tabela
        colTitle: 'Título',
        colLink: 'Link',
        colGroups: 'Grupos',
        colClicks: 'Cliques',
        colJoins: 'Acessões',
        colCreated: 'Criado',
        colActions: 'Ações',

        // Mensagens
        msgCreateSuccess: 'Link único criado com sucesso',
        msgCreateFailed: 'Falha ao criar link',
        msgUpdateSuccess: 'Atualizado com sucesso',
        msgUpdateFailed: 'Falha ao atualizar',
        msgDeleteSuccess: 'Deletado com sucesso',
        msgDeleteFailed: 'Falha ao deletar',
        msgCopySuccess: 'Link copiado para a área de transferência',
        msgCopyFailed: 'Falha ao copiar',
        msgNoGroups: 'Sem grupos',
        msgNoLinks: 'Sem links',
        msgLoadingGroups: 'Carregando grupos...',
        msgSelectGroups: 'Selecione pelo menos um grupo',
        msgConfirmDelete: 'Tem certeza que deseja deletar este link?',
        msgConfirmRemoveGroup: 'Tem certeza que deseja remover este grupo?',
        msgGroupAdded: 'Grupo adicionado',
        msgGroupRemoved: 'Grupo removido',
        msgAllGroupsFull: 'Todos os grupos estão cheios',

        // Estatísticas
        statTotalClicks: 'Total de Cliques',
        statTotalJoins: 'Total de Acessões',
        statTotalGroups: 'Total de Grupos',
        statActiveGroups: 'Grupos Ativos',
        statFullGroups: 'Grupos Cheios',
        statTotalMembers: 'Total de Membros',
        statClickRate: 'Taxa de Conversão',

        // Mensagens de erro
        errorLoadFailed: 'Falha ao carregar',
        errorInvalidData: 'Formato de dados inválido',
        errorNetworkError: 'Erro de rede',
        errorUnknown: 'Erro desconhecido',
        errorNoGroupSelected: 'Nenhum grupo selecionado',
        errorTitleRequired: 'Título é obrigatório',
        errorGroupNameRequired: 'Nome do grupo é obrigatório',
        errorInviteLinkRequired: 'Link de convite é obrigatório',

        // Dicas
        tipCopyLink: 'Clique para copiar o link',
        tipEditLink: 'Editar link único',
        tipDeleteLink: 'Deletar link único',
        tipViewStats: 'Ver estatísticas',
        tipAddGroup: 'Adicionar novo grupo',
        tipRemoveGroup: 'Remover grupo',
        tipGroupPriority: 'Número maior significa maior prioridade',
        tipDistributionStrategy: 'Escolha como atribuir novos membros aos grupos',
        
        // Avisos
        warningTemporaryUser: 'Não foi possível obter suas informações de conta do WhatsApp. Usando ID de usuário temporário.',
        warningTemporaryUserDetails: 'Seus links serão salvos localmente, mas não podem sincronizar entre dispositivos. Atualize a página e aguarde 10-15 segundos, depois tente novamente.',
        errorLabel: 'Erro:'
    },

    es: {
        // Título del módulo
        moduleTitle: 'Enlace Único para Grupos',
        moduleDescription: 'Cree un enlace unificado para asignar automáticamente visitantes a grupos disponibles',

        // Botones
        btnCreate: 'Crear Enlace',
        btnEdit: 'Editar',
        btnDelete: 'Eliminar',
        btnAddGroup: 'Agregar Grupo',
        btnSave: 'Guardar',
        btnCancel: 'Cancelar',
        btnCopy: 'Copiar Enlace',
        btnViewStatistics: 'Ver Estadísticas',
        btnRefresh: 'Actualizar',
        btnClose: 'Cerrar',

        // Etiquetas del formulario
        labelTitle: 'Título',
        labelDescription: 'Descripción',
        labelStrategy: 'Estrategia de Distribución',
        labelMaxMembers: 'Máx. Miembros por Grupo',
        labelGroups: 'Grupos Asociados',
        labelGroupName: 'Nombre del Grupo',
        labelInviteLink: 'Enlace de Invitación',
        labelCurrentMembers: 'Miembros Actuales',
        labelPriority: 'Prioridad',
        labelStatus: 'Estado',

        // Estrategias de distribución
        strategyLeastMembers: 'Menos Miembros Primero',
        strategyRoundRobin: 'Rotativo',
        strategyRandom: 'Aleatorio',

        // Estado
        statusActive: 'Activo',
        statusInactive: 'Inactivo',
        statusFull: 'Lleno',
        statusAvailable: 'Disponible',

        // Columnas de la tabla
        colTitle: 'Título',
        colLink: 'Enlace',
        colGroups: 'Grupos',
        colClicks: 'Clics',
        colJoins: 'Accesos',
        colCreated: 'Creado',
        colActions: 'Acciones',

        // Mensajes
        msgCreateSuccess: 'Enlace único creado exitosamente',
        msgCreateFailed: 'Error al crear enlace',
        msgUpdateSuccess: 'Actualizado exitosamente',
        msgUpdateFailed: 'Error al actualizar',
        msgDeleteSuccess: 'Eliminado exitosamente',
        msgDeleteFailed: 'Error al eliminar',
        msgCopySuccess: 'Enlace copiado al portapapeles',
        msgCopyFailed: 'Error al copiar',
        msgNoGroups: 'Sin grupos',
        msgNoLinks: 'Sin enlaces',
        msgLoadingGroups: 'Cargando grupos...',
        msgSelectGroups: 'Seleccione al menos un grupo',
        msgConfirmDelete: '¿Está seguro de eliminar este enlace?',
        msgConfirmRemoveGroup: '¿Está seguro de remover este grupo?',
        msgGroupAdded: 'Grupo agregado',
        msgGroupRemoved: 'Grupo removido',
        msgAllGroupsFull: 'Todos los grupos están llenos',

        // Estadísticas
        statTotalClicks: 'Total de Clics',
        statTotalJoins: 'Total de Accesos',
        statTotalGroups: 'Total de Grupos',
        statActiveGroups: 'Grupos Activos',
        statFullGroups: 'Grupos Llenos',
        statTotalMembers: 'Total de Miembros',
        statClickRate: 'Tasa de Conversión',

        // Mensajes de error
        errorLoadFailed: 'Error al cargar',
        errorInvalidData: 'Formato de datos inválido',
        errorNetworkError: 'Error de red',
        errorUnknown: 'Error desconocido',
        errorNoGroupSelected: 'Ningún grupo seleccionado',
        errorTitleRequired: 'El título es obligatorio',
        errorGroupNameRequired: 'El nombre del grupo es obligatorio',
        errorInviteLinkRequired: 'El enlace de invitación es obligatorio',

        // Consejos
        tipCopyLink: 'Clic para copiar enlace',
        tipEditLink: 'Editar enlace único',
        tipDeleteLink: 'Eliminar enlace único',
        tipViewStats: 'Ver estadísticas',
        tipAddGroup: 'Agregar nuevo grupo',
        tipRemoveGroup: 'Remover grupo',
        tipGroupPriority: 'Número mayor significa mayor prioridad',
        tipDistributionStrategy: 'Elija cómo asignar nuevos miembros a los grupos',
        
        // Advertencias
        warningTemporaryUser: 'No se pudo obtener la información de su cuenta de WhatsApp. Usando ID de usuario temporal.',
        warningTemporaryUserDetails: 'Sus enlaces se guardarán localmente pero no pueden sincronizarse entre dispositivos. Actualice la página y espere 10-15 segundos, luego intente nuevamente.',
        errorLabel: 'Error:'
    },

    fr: {
        // Titre du module
        moduleTitle: 'Lien Unique pour Groupes',
        moduleDescription: 'Créez un lien unifié pour attribuer automatiquement les visiteurs aux groupes disponibles',

        // Boutons
        btnCreate: 'Créer Lien',
        btnEdit: 'Éditer',
        btnDelete: 'Supprimer',
        btnAddGroup: 'Ajouter Groupe',
        btnSave: 'Enregistrer',
        btnCancel: 'Annuler',
        btnCopy: 'Copier Lien',
        btnViewStatistics: 'Voir Statistiques',
        btnRefresh: 'Actualiser',
        btnClose: 'Fermer',

        // Étiquettes du formulaire
        labelTitle: 'Titre',
        labelDescription: 'Description',
        labelStrategy: 'Stratégie de Distribution',
        labelMaxMembers: 'Max. Membres par Groupe',
        labelGroups: 'Groupes Associés',
        labelGroupName: 'Nom du Groupe',
        labelInviteLink: 'Lien d\'Invitation',
        labelCurrentMembers: 'Membres Actuels',
        labelPriority: 'Priorité',
        labelStatus: 'Statut',

        // Stratégies de distribution
        strategyLeastMembers: 'Moins de Membres d\'Abord',
        strategyRoundRobin: 'Rotation',
        strategyRandom: 'Aléatoire',

        // Statut
        statusActive: 'Actif',
        statusInactive: 'Inactif',
        statusFull: 'Plein',
        statusAvailable: 'Disponible',

        // Colonnes du tableau
        colTitle: 'Titre',
        colLink: 'Lien',
        colGroups: 'Groupes',
        colClicks: 'Clics',
        colJoins: 'Accès',
        colCreated: 'Créé',
        colActions: 'Actions',

        // Messages
        msgCreateSuccess: 'Lien unique créé avec succès',
        msgCreateFailed: 'Échec de création du lien',
        msgUpdateSuccess: 'Mis à jour avec succès',
        msgUpdateFailed: 'Échec de mise à jour',
        msgDeleteSuccess: 'Supprimé avec succès',
        msgDeleteFailed: 'Échec de suppression',
        msgCopySuccess: 'Lien copié dans le presse-papiers',
        msgCopyFailed: 'Échec de copie',
        msgNoGroups: 'Aucun groupe',
        msgNoLinks: 'Aucun lien',
        msgLoadingGroups: 'Chargement des groupes...',
        msgSelectGroups: 'Veuillez sélectionner au moins un groupe',
        msgConfirmDelete: 'Êtes-vous sûr de vouloir supprimer ce lien?',
        msgConfirmRemoveGroup: 'Êtes-vous sûr de vouloir retirer ce groupe?',
        msgGroupAdded: 'Groupe ajouté',
        msgGroupRemoved: 'Groupe retiré',
        msgAllGroupsFull: 'Tous les groupes sont pleins',

        // Statistiques
        statTotalClicks: 'Total de Clics',
        statTotalJoins: 'Total d\'Accès',
        statTotalGroups: 'Total de Groupes',
        statActiveGroups: 'Groupes Actifs',
        statFullGroups: 'Groupes Pleins',
        statTotalMembers: 'Total de Membres',
        statClickRate: 'Taux de Conversion',

        // Messages d'erreur
        errorLoadFailed: 'Échec de chargement',
        errorInvalidData: 'Format de données invalide',
        errorNetworkError: 'Erreur réseau',
        errorUnknown: 'Erreur inconnue',
        errorNoGroupSelected: 'Aucun groupe sélectionné',
        errorTitleRequired: 'Le titre est obligatoire',
        errorGroupNameRequired: 'Le nom du groupe est obligatoire',
        errorInviteLinkRequired: 'Le lien d\'invitation est obligatoire',

        // Conseils
        tipCopyLink: 'Cliquez pour copier le lien',
        tipEditLink: 'Éditer le lien unique',
        tipDeleteLink: 'Supprimer le lien unique',
        tipViewStats: 'Voir les statistiques',
        tipAddGroup: 'Ajouter un nouveau groupe',
        tipRemoveGroup: 'Retirer le groupe',
        tipGroupPriority: 'Un nombre plus élevé signifie une priorité plus élevée',
        tipDistributionStrategy: 'Choisissez comment attribuer les nouveaux membres aux groupes',
        
        // Avertissements
        warningTemporaryUser: 'Impossible de récupérer les informations de votre compte WhatsApp. Utilisation d\'un ID utilisateur temporaire.',
        warningTemporaryUserDetails: 'Vos liens seront enregistrés localement mais ne peuvent pas se synchroniser entre les appareils. Veuillez actualiser la page et attendre 10-15 secondes, puis réessayer.',
        errorLabel: 'Erreur:'
    }
};

/**
 * 检测当前语言
 */
function detectCurrentLanguage() {
    try {
        // 方式1: 使用全局 getCurrentLanguage 函数
        if (typeof window.getCurrentLanguage === 'function') {
            const locale = window.getCurrentLanguage();
            console.log('[GroupSingleLink] 使用全局语言:', locale);
            return locale;
        }
        
        // 方式2: 从localStorage获取
        try {
            const savedSettings = localStorage.getItem('whatsup-extension-settings');
            if (savedSettings) {
                const settings = JSON.parse(savedSettings);
                if (settings.currentLanguage && settings.currentLanguage !== 'auto') {
                    console.log('[GroupSingleLink] 使用设置的语言:', settings.currentLanguage);
                    return settings.currentLanguage;
                }
            }
        } catch (e) {
            console.warn('[GroupSingleLink] Cannot access localStorage:', e);
        }
        
        // 默认使用中文
        return 'zh_CN';
    } catch (error) {
        console.warn('[GroupSingleLink] Failed to detect language:', error);
        return 'zh_CN';
    }
}

/**
 * 获取当前语言的文本
 */
function getGroupSingleLinkText(key) {
    const lang = detectCurrentLanguage();
    const locale = GroupSingleLinkLocales[lang] || GroupSingleLinkLocales['en'];
    return locale[key] || key;
}

// 暴露到全局
window.GroupSingleLinkLocales = GroupSingleLinkLocales;
window.getGroupSingleLinkText = getGroupSingleLinkText;
window.detectGroupSingleLinkLanguage = detectCurrentLanguage;

