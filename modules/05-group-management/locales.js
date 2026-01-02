/**
 * Single Link for Groups - Localization
 * 群组链接本地化文本
 */

class GroupLinkLocales {
    constructor() {
        this.currentLanguage = this.detectLanguage();
        this.translations = {
            en: {
                // Tools for Groups 主界面
                toolsForGroupsTitle: 'Group Management Tools',
                
                // Tab 标签
                tabGroupOptions: 'Group Options',
                tabGroupCommands: 'Group Commands',
                tabAutoJoin: 'Auto Join',
                tabCloneGroup: 'Clone Group',
                tabEditGroup: 'Edit Group',
                tabDestroyGroup: 'Destroy Group',
                
                // 群组选项
                autoDeleteKicked: 'Auto delete kicked member messages',
                autoDeleteLeave: 'Auto delete leave member messages',
                autoJoinLinks: 'Enable auto join group links',
                saveSettings: 'Save Settings',
                reset: 'Reset',
                unsavedChanges: 'You have unsaved changes',
                
                // 群组命令
                allowOtherAdmins: 'Allow other admins to send commands',
                deleteCommandMessages: 'Delete messages with commands',
                banCommand: 'Ban User',
                promoteCommand: 'Promote Admin',
                demoteCommand: 'Demote Admin',
                groupInfoCommand: 'Group Info',
                tagAllCommand: 'Tag All',
                
                // 自动加入
                groupLinksList: 'Group Links List',
                joinInterval: 'Join Interval',
                startJoining: 'Start Joining',
                
                // 克隆群组
                cloneDescription: 'Create new groups identical to the original group',
                groupLink: 'Group Link',
                cloneCount: 'Clone Count',
                cloneInterval: 'Clone Interval',
                startCloning: 'Start Cloning',
                stopCloning: 'Stop Cloning',
                cloningGroups: 'Cloning groups...',
                cloneCountSuffix: 'groups',
                secondsSuffix: 'seconds',
                
                // 编辑群组
                selectGroupToEdit: 'Select Groups',
                editName: 'Edit Name',
                editDescription: 'Edit Description',
                editImage: 'Edit Image',
                addContacts: 'Add Contacts',
                setAsAdmin: 'Set as Admin',
                onlyAdminsEdit: 'Only admins can edit',
                onlyAdminsSend: 'Only admins can send messages',
                everyoneSend: 'Everyone can send messages',
                editInterval: 'Edit Interval',
                startEditing: 'Start Editing',
                stopEditing: 'Stop Editing',
                editingGroups: 'Editing groups...',
                newGroupName: 'New group name',
                newGroupDescription: 'New group description',
                selectContacts: 'Select contacts...',
                warningBanRisk: '⚠️ Use with caution to avoid ban',
                
                // 销毁群组
                selectGroupToDestroy: 'Select Groups',
                removeAllParticipants: 'Remove all participants',
                deleteGroup: 'Delete group',
                destroyInterval: 'Destroy Interval',
                startDestroying: 'Start Destroying',
                stopDestroying: 'Stop Destroying',
                destroyingGroups: 'Destroying groups...',
                destroyWarning: 'It is recommended to destroy a maximum of 3 groups per day. This action cannot be undone!',
                warning: 'Warning',
                
                // 标题和描述
                title: 'Single link for groups',
                subtitle: 'Create a unique access link and let our tool automatically redirect users to group links that are not yet full.',
                mainLink: 'Main link',
                groupLinks: 'Group Invite links',
                viewGroups: 'View Groups',
                
                // 按钮文本
                save: 'Save',
                cancel: 'Cancel',
                close: 'Close',
                add: 'Add',
                delete: 'Delete',
                update: 'Update single link',
                copy: 'Copy link',
                captureLinks: 'Capture links',
                clear: 'Clear',
                
                // 选项设置
                alwaysSameGroup: 'Always redirect visitor to the same group',
                deleteWhenFull: 'Delete links that reach the maximum number of participants',
                setMaxParticipants: 'Set maximum number of participants',
                
                // 状态信息
                total: 'Total',
                participants: 'participants',
                removeGroup: 'Remove group',
                groupsSavedSuccess: 'Groups have been saved successfully! You can now use your unique link.',
                
                // 错误和警告
                selectGroupsFirst: 'Select group(s) to capture link(s)',
                insertGroupLinks: 'You must enter some group link to save!',
                selectLinkBeforeDelete: 'Select a unique link before deleting!',
                selectLinkBeforeCopy: 'Select a link before copying!',
                noValidLinks: 'No valid links found!',
                licenseRequired: 'This feature requires a Professional license.',
                
                // 占位符文本
                selectGroups: 'Select groups to capture links...',
                pasteGroupLinks: 'Paste group invitation links here, one per line...',
                
                // 复制消息
                copiedSuccess: 'Copied successfully!',
                
                // 进度信息
                processing: 'Processing...',
                capturing: 'Capturing group information...',
                loading: 'Loading...'
            },
            
            pt: {
                // Tools for Groups 主界面
                toolsForGroupsTitle: 'Ferramentas de Gestão de Grupos',
                
                // Tab 标签
                tabGroupOptions: 'Opções do Grupo',
                tabGroupCommands: 'Comandos do Grupo',
                tabAutoJoin: 'Entrada Automática',
                tabCloneGroup: 'Clonar Grupo',
                tabEditGroup: 'Editar Grupo',
                tabDestroyGroup: 'Destruir Grupo',
                
                // 群组选项
                autoDeleteKicked: 'Excluir automaticamente mensagens de membros expulsos',
                autoDeleteLeave: 'Excluir automaticamente mensagens de membros que saíram',
                autoJoinLinks: 'Ativar entrada automática em links de grupo',
                saveSettings: 'Salvar Configurações',
                reset: 'Redefinir',
                unsavedChanges: 'Você tem alterações não salvas',
                
                // 群组命令
                allowOtherAdmins: 'Permitir que outros administradores enviem comandos',
                deleteCommandMessages: 'Excluir mensagens com comandos',
                banCommand: 'Banir Usuário',
                promoteCommand: 'Promover Admin',
                demoteCommand: 'Remover Admin',
                groupInfoCommand: 'Informações do Grupo',
                tagAllCommand: 'Marcar Todos',
                
                // 自动加入
                groupLinksList: 'Lista de Links de Grupo',
                joinInterval: 'Intervalo de Entrada',
                startJoining: 'Começar a Entrar',
                
                // 克隆群组
                cloneDescription: 'Criar novos grupos idênticos ao grupo original',
                groupLink: 'Link do Grupo',
                cloneCount: 'Quantidade de Clones',
                cloneInterval: 'Intervalo de Clonagem',
                startCloning: 'Começar a Clonar',
                stopCloning: 'Parar Clonagem',
                cloningGroups: 'Clonando grupos...',
                cloneCountSuffix: 'grupos',
                secondsSuffix: 'segundos',
                
                // 编辑群组
                selectGroupToEdit: 'Selecionar Grupos',
                editName: 'Editar Nome',
                editDescription: 'Editar Descrição',
                editImage: 'Editar Imagem',
                addContacts: 'Adicionar Contatos',
                setAsAdmin: 'Definir como Admin',
                onlyAdminsEdit: 'Apenas admins podem editar',
                onlyAdminsSend: 'Apenas admins podem enviar mensagens',
                everyoneSend: 'Todos podem enviar mensagens',
                editInterval: 'Intervalo de Edição',
                startEditing: 'Começar a Editar',
                stopEditing: 'Parar Edição',
                editingGroups: 'Editando grupos...',
                newGroupName: 'Nome do novo grupo',
                newGroupDescription: 'Descrição do novo grupo',
                selectContacts: 'Selecionar contatos...',
                warningBanRisk: '⚠️ Use com cautela para evitar banimento',
                
                // 销毁群组
                selectGroupToDestroy: 'Selecionar Grupos',
                removeAllParticipants: 'Remover todos os participantes',
                deleteGroup: 'Deletar grupo',
                destroyInterval: 'Intervalo de Destruição',
                startDestroying: 'Começar a Destruir',
                stopDestroying: 'Parar Destruição',
                destroyingGroups: 'Destruindo grupos...',
                destroyWarning: 'É recomendado destruir no máximo 3 grupos por dia. Esta ação não pode ser desfeita!',
                warning: 'Aviso',
                
                // 标题和描述
                title: 'Link único para grupos',
                subtitle: 'Crie um link único para acesso e deixe que nossa ferramenta redirecione os usuários automaticamente para links dos grupos que ainda não estejam lotados.',
                mainLink: 'Link principal',
                groupLinks: 'Links dos grupos',
                viewGroups: 'Visualizar grupos',
                
                // 按钮文本
                save: 'Salvar',
                cancel: 'Cancelar',
                close: 'Fechar',
                add: 'Adicionar',
                delete: 'Deletar',
                update: 'Atualizar link único',
                copy: 'Copiar link',
                captureLinks: 'Capturar links',
                clear: 'Limpar',
                
                // 选项设置
                alwaysSameGroup: 'Redirecionar visitante sempre para o mesmo grupo',
                deleteWhenFull: 'Excluir os links que chegarem ao máximo de participantes',
                setMaxParticipants: 'Definir máximo de participantes',
                
                // 状态信息
                total: 'Total',
                participants: 'participantes',
                removeGroup: 'Remover grupo',
                groupsSavedSuccess: 'Os grupos foram salvos com sucesso! Você já pode usar o seu link único.',
                
                // 错误和警告
                selectGroupsFirst: 'Selecione grupo(s) para capturar o(s) link(s)',
                insertGroupLinks: 'Você deve inserir algum link de grupo para salvar!',
                selectLinkBeforeDelete: 'Selecione um link único antes de deletar!',
                selectLinkBeforeCopy: 'Selecione um link antes de copiar!',
                noValidLinks: 'Nenhum link é válido!',
                licenseRequired: 'Este recurso requer uma licença Profissional.',
                
                // 占位符文本
                selectGroups: 'Selecione grupos para capturar o link...',
                pasteGroupLinks: 'Cole os links de convite dos grupos aqui, um por linha...',
                
                // 复制消息
                copiedSuccess: 'Copiado com sucesso!',
                
                // 进度信息
                processing: 'Processando...',
                capturing: 'Capturando informações dos grupos...',
                loading: 'Carregando...'
            },
            
            es: {
                // Tools for Groups 主界面
                toolsForGroupsTitle: 'Herramientas de Gestión de Grupos',
                
                // Tab 标签
                tabGroupOptions: 'Opciones del Grupo',
                tabGroupCommands: 'Comandos del Grupo',
                tabAutoJoin: 'Entrada Automática',
                tabCloneGroup: 'Clonar Grupo',
                tabEditGroup: 'Editar Grupo',
                tabDestroyGroup: 'Destruir Grupo',
                
                // 群组选项
                autoDeleteKicked: 'Eliminar automáticamente mensajes de miembros expulsados',
                autoDeleteLeave: 'Eliminar automáticamente mensajes de miembros que salieron',
                autoJoinLinks: 'Activar entrada automática en enlaces de grupo',
                saveSettings: 'Guardar Configuración',
                reset: 'Restablecer',
                unsavedChanges: 'Tienes cambios no guardados',
                
                // 群组命令
                allowOtherAdmins: 'Permitir que otros administradores envíen comandos',
                deleteCommandMessages: 'Eliminar mensajes con comandos',
                banCommand: 'Banear Usuario',
                promoteCommand: 'Promover Admin',
                demoteCommand: 'Degradar Admin',
                groupInfoCommand: 'Información del Grupo',
                tagAllCommand: 'Etiquetar Todos',
                
                // 自动加入
                groupLinksList: 'Lista de Enlaces de Grupo',
                joinInterval: 'Intervalo de Entrada',
                startJoining: 'Comenzar a Unirse',
                
                // 克隆群组
                cloneDescription: 'Crear nuevos grupos idénticos al grupo original',
                groupLink: 'Enlace del Grupo',
                cloneCount: 'Cantidad de Clones',
                cloneInterval: 'Intervalo de Clonación',
                startCloning: 'Comenzar a Clonar',
                stopCloning: 'Detener Clonación',
                cloningGroups: 'Clonando grupos...',
                cloneCountSuffix: 'grupos',
                secondsSuffix: 'segundos',
                
                // 编辑群组
                selectGroupToEdit: 'Seleccionar Grupos',
                editName: 'Editar Nombre',
                editDescription: 'Editar Descripción',
                editImage: 'Editar Imagen',
                addContacts: 'Agregar Contactos',
                setAsAdmin: 'Establecer como Admin',
                onlyAdminsEdit: 'Solo admins pueden editar',
                onlyAdminsSend: 'Solo admins pueden enviar mensajes',
                everyoneSend: 'Todos pueden enviar mensajes',
                editInterval: 'Intervalo de Edición',
                startEditing: 'Comenzar a Editar',
                stopEditing: 'Detener Edición',
                editingGroups: 'Editando grupos...',
                newGroupName: 'Nombre del nuevo grupo',
                newGroupDescription: 'Descripción del nuevo grupo',
                selectContacts: 'Seleccionar contactos...',
                warningBanRisk: '⚠️ Use con precaución para evitar baneo',
                
                // 销毁群组
                selectGroupToDestroy: 'Seleccionar Grupos',
                removeAllParticipants: 'Eliminar todos los participantes',
                deleteGroup: 'Eliminar grupo',
                destroyInterval: 'Intervalo de Destrucción',
                startDestroying: 'Comenzar a Destruir',
                stopDestroying: 'Detener Destrucción',
                destroyingGroups: 'Destruyendo grupos...',
                destroyWarning: 'Se recomienda destruir un máximo de 3 grupos por día. ¡Esta acción no se puede deshacer!',
                warning: 'Advertencia',
                
                // 标题和描述
                title: 'Enlace único para grupos',
                subtitle: 'Cree un enlace de acceso único y deje que nuestra herramienta redirija automáticamente a los usuarios a enlaces de grupos que aún no estén llenos.',
                mainLink: 'Enlace principal',
                groupLinks: 'Enlaces de grupo',
                viewGroups: 'Ver grupos',
                
                // 按钮文本
                save: 'Guardar',
                cancel: 'Cancelar',
                close: 'Cerrar',
                add: 'Agregar',
                delete: 'Eliminar',
                update: 'Actualizar enlace único',
                copy: 'Copiar enlace',
                captureLinks: 'Capturar enlaces',
                clear: 'Limpiar',
                
                // 选项设置
                alwaysSameGroup: 'Redirigir siempre al visitante al mismo grupo',
                deleteWhenFull: 'Eliminar enlaces que alcancen el número máximo de participantes',
                setMaxParticipants: 'Establecer el número máximo de participantes',
                
                // 状态信息
                total: 'Total',
                participants: 'participantes',
                removeGroup: 'Eliminar grupo',
                groupsSavedSuccess: '¡Los grupos se han guardado con éxito! Ahora puede usar su enlace único.',
                
                // 错误和警告
                selectGroupsFirst: 'Seleccionar grupo(s) para capturar enlace(s)',
                insertGroupLinks: '¡Debes ingresar algún enlace de grupo para guardar!',
                selectLinkBeforeDelete: '¡Seleccione un enlace único antes de eliminar!',
                selectLinkBeforeCopy: '¡Seleccione un enlace antes de copiar!',
                noValidLinks: '¡No se encontraron enlaces válidos!',
                licenseRequired: 'Esta función requiere una licencia Profesional.',
                
                // 占位符文本
                selectGroups: 'Seleccionar grupo(s) para capturar enlace(s)...',
                pasteGroupLinks: 'Pegue los enlaces de invitación de grupos aquí, uno por línea...',
                
                // 复制消息
                copiedSuccess: '¡Copiado con éxito!',
                
                // 进度信息
                processing: 'Procesando...',
                capturing: 'Capturando información de grupos...',
                loading: 'Cargando...'
            },
            
            fr: {
                // Tools for Groups 主界面
                toolsForGroupsTitle: 'Outils de Gestion de Groupes',
                
                // Tab 标签
                tabGroupOptions: 'Options du Groupe',
                tabGroupCommands: 'Commandes du Groupe',
                tabAutoJoin: 'Adhésion Automatique',
                tabCloneGroup: 'Cloner le Groupe',
                tabEditGroup: 'Éditer le Groupe',
                tabDestroyGroup: 'Détruire le Groupe',
                
                // 群组选项
                autoDeleteKicked: 'Supprimer automatiquement les messages des membres expulsés',
                autoDeleteLeave: 'Supprimer automatiquement les messages des membres qui partent',
                autoJoinLinks: 'Activer l\'adhésion automatique aux liens de groupe',
                saveSettings: 'Enregistrer les Paramètres',
                reset: 'Réinitialiser',
                unsavedChanges: 'Vous avez des modifications non enregistrées',
                
                // 群组命令
                allowOtherAdmins: 'Autoriser d\'autres administrateurs à envoyer des commandes',
                deleteCommandMessages: 'Supprimer les messages avec des commandes',
                banCommand: 'Bannir l\'Utilisateur',
                promoteCommand: 'Promouvoir Admin',
                demoteCommand: 'Rétrograder Admin',
                groupInfoCommand: 'Informations du Groupe',
                tagAllCommand: 'Étiqueter Tous',
                
                // 自动加入
                groupLinksList: 'Liste des Liens de Groupe',
                joinInterval: 'Intervalle d\'Adhésion',
                startJoining: 'Commencer à Rejoindre',
                
                // 克隆群组
                cloneDescription: 'Créer de nouveaux groupes identiques au groupe original',
                groupLink: 'Lien du Groupe',
                cloneCount: 'Nombre de Clones',
                cloneInterval: 'Intervalle de Clonage',
                startCloning: 'Commencer le Clonage',
                stopCloning: 'Arrêter le Clonage',
                cloningGroups: 'Clonage de groupes...',
                cloneCountSuffix: 'groupes',
                secondsSuffix: 'secondes',
                
                // 编辑群组
                selectGroupToEdit: 'Sélectionner Groupes',
                editName: 'Éditer le Nom',
                editDescription: 'Éditer la Description',
                editImage: 'Éditer l\'Image',
                addContacts: 'Ajouter Contacts',
                setAsAdmin: 'Définir comme Admin',
                onlyAdminsEdit: 'Seuls les admins peuvent éditer',
                onlyAdminsSend: 'Seuls les admins peuvent envoyer des messages',
                everyoneSend: 'Tout le monde peut envoyer des messages',
                editInterval: 'Intervalle d\'Édition',
                startEditing: 'Commencer l\'Édition',
                stopEditing: 'Arrêter l\'Édition',
                editingGroups: 'Édition de groupes...',
                newGroupName: 'Nom du nouveau groupe',
                newGroupDescription: 'Description du nouveau groupe',
                selectContacts: 'Sélectionner contacts...',
                warningBanRisk: '⚠️ Utilisez avec prudence pour éviter un bannissement',
                
                // 销毁群组
                selectGroupToDestroy: 'Sélectionner Groupes',
                removeAllParticipants: 'Supprimer tous les participants',
                deleteGroup: 'Supprimer le groupe',
                destroyInterval: 'Intervalle de Destruction',
                startDestroying: 'Commencer la Destruction',
                stopDestroying: 'Arrêter la Destruction',
                destroyingGroups: 'Destruction de groupes...',
                destroyWarning: 'Il est recommandé de détruire un maximum de 3 groupes par jour. Cette action ne peut pas être annulée!',
                warning: 'Avertissement',
                
                // 标题和描述
                title: 'Lien unique pour les groupes',
                subtitle: 'Créez un lien d\'accès unique et laissez notre outil rediriger automatiquement les utilisateurs vers les liens de groupe qui ne sont pas encore complets.',
                mainLink: 'Lien principal',
                groupLinks: 'Liens de groupe',
                viewGroups: 'Voir les groupes',
                
                // 按钮文本
                save: 'Sauver',
                cancel: 'Annuler',
                close: 'Fermer',
                add: 'Ajouter',
                delete: 'Supprimer',
                update: 'Mettre à jour le lien unique',
                copy: 'Copier le lien',
                captureLinks: 'Capturer les liens',
                clear: 'Effacer',
                
                // 选项设置
                alwaysSameGroup: 'Redirigez toujours le visiteur vers le même groupe',
                deleteWhenFull: 'Supprimer les liens qui atteignent le nombre maximum de participants',
                setMaxParticipants: 'Définir le nombre maximum de participants',
                
                // 状态信息
                total: 'Total',
                participants: 'participants',
                removeGroup: 'Supprimer le groupe',
                groupsSavedSuccess: 'Les groupes ont été enregistrés avec succès ! Vous pouvez maintenant utiliser votre lien unique.',
                
                // 错误和警告
                selectGroupsFirst: 'Sélectionnez le(s) groupe(s) pour capturer le(s) lien(s)',
                insertGroupLinks: 'Vous devez entrer un lien de groupe pour enregistrer !',
                selectLinkBeforeDelete: 'Sélectionnez un lien unique avant de le supprimer !',
                selectLinkBeforeCopy: 'Sélectionnez un lien avant de copier !',
                noValidLinks: 'Aucun lien valide trouvé !',
                licenseRequired: 'Cette fonctionnalité nécessite une licence Professionnelle.',
                
                // 占位符文本
                selectGroups: 'Sélectionnez le(s) groupe(s) pour capturer le(s) lien(s)...',
                pasteGroupLinks: 'Collez les liens d\'invitation de groupe ici, un par ligne...',
                
                // 复制消息
                copiedSuccess: 'Copié avec succès !',
                
                // 进度信息
                processing: 'Traitement...',
                capturing: 'Capture des informations de groupe...',
                loading: 'Chargement...'
            },
            
            zh_CN: {
                // Tools for Groups 主界面
                toolsForGroupsTitle: '群组管理工具',
                
                // Tab 标签
                tabGroupOptions: '群组选项',
                tabGroupCommands: '群组命令',
                tabAutoJoin: '自动加入',
                tabCloneGroup: '克隆群组',
                tabEditGroup: '编辑群组',
                tabDestroyGroup: '销毁群组',
                
                // 群组选项
                autoDeleteKicked: '自动删除被踢出的成员消息',
                autoDeleteLeave: '自动删除退群成员消息',
                autoJoinLinks: '启用群组链接自动加入',
                saveSettings: '保存设置',
                reset: '重置',
                unsavedChanges: '您有未保存的更改',
                
                // 群组命令
                allowOtherAdmins: '允许其他管理员发送命令',
                deleteCommandMessages: '删除带有命令的消息',
                banCommand: '踢出用户',
                promoteCommand: '提升管理',
                demoteCommand: '移除管理',
                groupInfoCommand: '群组信息',
                tagAllCommand: '@所有人',
                
                // 自动加入
                groupLinksList: '群组链接列表',
                joinInterval: '加入间隔',
                startJoining: '开始加入',
                
                // 克隆群组
                cloneDescription: '将创建与原群组相同的新群组',
                groupLink: '群组链接',
                cloneCount: '克隆数量',
                cloneInterval: '克隆间隔',
                startCloning: '开始克隆',
                stopCloning: '停止克隆',
                cloningGroups: '正在克隆群组...',
                cloneCountSuffix: '个群组',
                secondsSuffix: '秒',
                
                // 编辑群组
                selectGroupToEdit: '选择群组',
                editName: '编辑名称',
                editDescription: '编辑描述',
                editImage: '编辑图片',
                addContacts: '添加联系人',
                setAsAdmin: '设为管理员',
                onlyAdminsEdit: '仅管理员可编辑',
                onlyAdminsSend: '仅管理员发消息',
                everyoneSend: '所有人发消息',
                editInterval: '编辑间隔',
                startEditing: '开始编辑',
                stopEditing: '停止编辑',
                editingGroups: '正在编辑群组...',
                newGroupName: '新群组名称',
                newGroupDescription: '新群组描述',
                selectContacts: '选择联系人...',
                warningBanRisk: '⚠️ 请谨慎使用，避免封号',
                
                // 销毁群组
                selectGroupToDestroy: '选择群组',
                removeAllParticipants: '移除所有成员',
                deleteGroup: '删除群组',
                destroyInterval: '销毁间隔',
                startDestroying: '开始销毁',
                stopDestroying: '停止销毁',
                destroyingGroups: '正在销毁群组...',
                destroyWarning: '建议每天最多销毁3个群组，此操作不可撤销！',
                warning: '警告',
                
                // 标题和描述
                title: '群组单一链接',
                subtitle: '创建唯一访问链接，让我们的工具自动将用户重定向到尚未满员的群组链接。',
                mainLink: '主要链接',
                groupLinks: '群组邀请链接',
                viewGroups: '查看群组',
                
                // 按钮文本
                save: '保存',
                cancel: '取消',
                close: '关闭',
                add: '添加',
                delete: '删除',
                update: '更新单一链接',
                copy: '复制链接',
                captureLinks: '捕获链接',
                clear: '清除',
                
                // 选项设置
                alwaysSameGroup: '始终将访问者重定向到同一群组',
                deleteWhenFull: '删除达到最大参与者数量的链接',
                setMaxParticipants: '设置最大参与者数量',
                
                // 状态信息
                total: '总计',
                participants: '参与者',
                removeGroup: '移除群组',
                groupsSavedSuccess: '群组已成功保存！您现在可以使用您的唯一链接。',
                
                // 错误和警告
                selectGroupsFirst: '请先选择群组以捕获链接',
                insertGroupLinks: '您必须输入一些群组链接才能保存！',
                selectLinkBeforeDelete: '删除前请选择一个唯一链接！',
                selectLinkBeforeCopy: '复制前请选择一个链接！',
                noValidLinks: '未找到有效链接！',
                licenseRequired: '此功能需要专业版许可证。',
                
                // 占位符文本
                selectGroups: '选择群组以捕获链接...',
                pasteGroupLinks: '在此粘贴群组邀请链接，每行一个...',
                
                // 复制消息
                copiedSuccess: '复制成功！',
                
                // 进度信息
                processing: '处理中...',
                capturing: '正在捕获群组信息...',
                loading: '加载中...'
            }
        };
    }

    /**
     * 检测当前语言
     */
    detectLanguage() {
        try {
            // 方式1: 使用全局 getCurrentLanguage 函数
            if (typeof window.getCurrentLanguage === 'function') {
                const locale = window.getCurrentLanguage();
                console.log('[GroupManagement] 使用全局语言:', locale);
                return locale;
            }
            
            // 方式2: 从localStorage获取
            try {
                const savedSettings = localStorage.getItem('whatsup-extension-settings');
                if (savedSettings) {
                    const settings = JSON.parse(savedSettings);
                    if (settings.currentLanguage && settings.currentLanguage !== 'auto') {
                        console.log('[GroupManagement] 使用设置的语言:', settings.currentLanguage);
                        return settings.currentLanguage;
                    }
                }
            } catch (e) {
                console.warn('[GroupManagement] Cannot access localStorage:', e);
            }
            
            // 方式3: 尝试从Chrome扩展API获取语言
            let fullLang = 'en';
            if (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getUILanguage) {
                fullLang = chrome.i18n.getUILanguage().toLowerCase();
                console.log('[GroupManagement] Chrome扩展语言:', fullLang);
            } else {
                fullLang = (navigator.language || 'en').toLowerCase();
                console.log('[GroupManagement] 浏览器语言:', fullLang);
            }
            
            const langCode = fullLang.split(/[^a-z]/)[0];
            
            // 处理中文
            if (fullLang.includes('zh')) {
                if (fullLang.includes('cn') || fullLang.includes('hans')) {
                    return 'zh_CN';
                }
                return 'zh_CN';
            }
            
            // 其他语言
            const supportedLangs = ['en', 'pt', 'es', 'fr'];
            const locale = supportedLangs.includes(langCode) ? langCode : 'en';
            console.log('[GroupManagement] 检测到的语言:', locale);
            return locale;
        } catch (error) {
            console.warn('⚠️ Failed to detect language, using English:', error);
            return 'en';
        }
    }

    /**
     * 获取翻译文本
     */
    get(key, fallback = '') {
        try {
            const translation = this.translations[this.currentLanguage];
            if (translation && translation[key]) {
                return translation[key];
            }
            
            // 尝试英语作为后备
            if (this.currentLanguage !== 'en' && this.translations.en[key]) {
                return this.translations.en[key];
            }
            
            // 返回后备文本或键名
            return fallback || key;
        } catch (error) {
            console.warn('⚠️ Failed to get translation:', key, error);
            return fallback || key;
        }
    }

    /**
     * 获取带参数的翻译文本
     */
    getWithParams(key, params = {}, fallback = '') {
        try {
            let text = this.get(key, fallback);
            
            // 替换参数
            Object.keys(params).forEach(param => {
                const placeholder = `{${param}}`;
                text = text.replace(new RegExp(placeholder, 'g'), params[param]);
            });
            
            return text;
        } catch (error) {
            console.warn('⚠️ Failed to get translation with params:', key, error);
            return fallback || key;
        }
    }

    /**
     * 设置语言
     */
    setLanguage(langCode) {
        if (this.translations[langCode]) {
            this.currentLanguage = langCode;
            console.log('🌐 Language set to:', langCode);
            return true;
        }
        
        console.warn('⚠️ Unsupported language:', langCode);
        return false;
    }

    /**
     * 获取当前语言
     */
    getCurrentLanguage() {
        return this.currentLanguage;
    }

    /**
     * 获取支持的语言列表
     */
    getSupportedLanguages() {
        return Object.keys(this.translations);
    }

    /**
     * 获取语言显示名称
     */
    getLanguageDisplayName(langCode) {
        const displayNames = {
            en: 'English',
            pt: 'Português',
            es: 'Español',
            fr: 'Français',
            zh_CN: '中文简体'
        };
        
        return displayNames[langCode] || langCode;
    }

    /**
     * 检查是否有翻译
     */
    hasTranslation(key, langCode = null) {
        const lang = langCode || this.currentLanguage;
        return !!(this.translations[lang] && this.translations[lang][key]);
    }

    /**
     * 获取所有翻译键
     */
    getAllKeys() {
        const keys = new Set();
        Object.values(this.translations).forEach(translation => {
            Object.keys(translation).forEach(key => keys.add(key));
        });
        return Array.from(keys);
    }

    /**
     * 验证翻译完整性
     */
    validateTranslations() {
        const allKeys = this.getAllKeys();
        const languages = this.getSupportedLanguages();
        const missing = {};
        
        languages.forEach(lang => {
            missing[lang] = [];
            allKeys.forEach(key => {
                if (!this.hasTranslation(key, lang)) {
                    missing[lang].push(key);
                }
            });
        });
        
        return {
            isComplete: Object.values(missing).every(arr => arr.length === 0),
            missing,
            totalKeys: allKeys.length
        };
    }

    /**
     * 导出翻译数据
     */
    exportTranslations(langCode = null) {
        if (langCode) {
            return this.translations[langCode] || {};
        }
        return this.translations;
    }

    /**
     * 导入翻译数据
     */
    importTranslations(translations, langCode = null) {
        try {
            if (langCode) {
                if (typeof translations === 'object') {
                    this.translations[langCode] = { ...this.translations[langCode], ...translations };
                    console.log('📥 Translations imported for:', langCode);
                    return true;
                }
            } else {
                if (typeof translations === 'object') {
                    Object.keys(translations).forEach(lang => {
                        if (typeof translations[lang] === 'object') {
                            this.translations[lang] = { ...this.translations[lang], ...translations[lang] };
                        }
                    });
                    console.log('📥 All translations imported');
                    return true;
                }
            }
            return false;
        } catch (error) {
            console.error('❌ Failed to import translations:', error);
            return false;
        }
    }
}

// 暴露到全局作用域
window.GroupLinkLocales = GroupLinkLocales;
