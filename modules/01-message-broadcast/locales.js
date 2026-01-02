/**
 * 01-message-broadcast - 消息群发模块
 * 多语言文本定义
 */

(function(window) {
    'use strict';

    window.MessageBroadcastLocales = {
        // 模块标题
        moduleTitle: {
            en: 'Message Broadcast',
            zh_CN: '消息群发',
            fr: 'Diffusion de messages',
            es: 'Difusión de mensajes',
            pt: 'Envio de mensagens'
        },

        // Tab标签
        textMessage: {
            en: 'Text Message',
            zh_CN: '文本消息',
            fr: 'Message texte',
            es: 'Mensaje de texto',
            pt: 'Mensagem de texto'
        },

        multimediaMessage: {
            en: 'Multimedia Message',
            zh_CN: '多媒体消息',
            fr: 'Message multimédia',
            es: 'Mensaje multimedia',
            pt: 'Mensagem multimídia'
        },

        variablesInsert: {
            en: 'Variables Insert:',
            zh_CN: '变量插入:',
            fr: 'Insertion de variables:',
            es: 'Inserción de variables:',
            pt: 'Inserção de variáveis:'
        },

        randomDelay: {
            en: 'Random Delay (±2s)',
            zh_CN: '随机延迟 (±2秒)',
            fr: 'Délai aléatoire (±2s)',
            es: 'Retraso aleatorio (±2s)',
            pt: 'Atraso aleatório (±2s)'
        },

        enableScheduledSend: {
            en: 'Enable Scheduled Send',
            zh_CN: '启用定时发送',
            fr: 'Activer l\'envoi programmé',
            es: 'Habilitar envío programado',
            pt: 'Ativar envio agendado'
        },

        sendTime: {
            en: 'Send Time',
            zh_CN: '发送时间',
            fr: 'Heure d\'envoi',
            es: 'Hora de envío',
            pt: 'Hora de envio'
        },

        searchContactsPlaceholder: {
            en: 'Click to search contacts... (Total {count} contacts)',
            zh_CN: '点击搜索联系人... (共 {count} 个联系人)',
            fr: 'Cliquer pour rechercher des contacts... ({count} contacts au total)',
            es: 'Haz clic para buscar contactos... ({count} contactos en total)',
            pt: 'Clique para pesquisar contatos... ({count} contatos no total)'
        },

        contactsCount: {
            en: '{count} contacts',
            zh_CN: '{count}个联系人',
            fr: '{count} contacts',
            es: '{count} contactos',
            pt: '{count} contatos'
        },

        totalContactsCount: {
            en: 'Total {count} contacts',
            zh_CN: '共 {count} 个联系人',
            fr: 'Total {count} contacts',
            es: 'Total {count} contactos',
            pt: 'Total {count} contatos'
        },

        secondsUnit: {
            en: 's',
            zh_CN: '秒',
            fr: 's',
            es: 's',
            pt: 's'
        },

        // 按钮文本
        selectTemplate: {
            en: 'Select Template',
            zh_CN: '选择模板',
            fr: 'Sélectionner un modèle',
            es: 'Seleccionar plantilla',
            pt: 'Selecionar modelo'
        },

        selectTemplatePlaceholder: {
            en: '-- Select Template --',
            zh_CN: '-- 选择模板 --',
            fr: '-- Sélectionner un modèle --',
            es: '-- Seleccionar plantilla --',
            pt: '-- Selecionar modelo --'
        },

        templateName: {
            en: 'Template Name',
            zh_CN: '模板名称',
            fr: 'Nom du modèle',
            es: 'Nombre de plantilla',
            pt: 'Nome do modelo'
        },

        templateNamePlaceholder: {
            en: 'Enter template name and click save...',
            zh_CN: '输入模板名称后点击保存...',
            fr: 'Entrez le nom du modèle et cliquez sur enregistrer...',
            es: 'Ingrese el nombre de la plantilla y haga clic en guardar...',
            pt: 'Digite o nome do modelo e clique em salvar...'
        },

        selectContactGroup: {
            en: 'Select Contact Group',
            zh_CN: '选择联系人群组',
            fr: 'Sélectionner un groupe de contacts',
            es: 'Seleccionar grupo de contactos',
            pt: 'Selecionar grupo de contatos'
        },

        selectContactGroupPlaceholder: {
            en: '-- Select Contact Group --',
            zh_CN: '-- 选择联系人群组 --',
            fr: '-- Sélectionner un groupe de contacts --',
            es: '-- Seleccionar grupo de contactos --',
            pt: '-- Selecionar grupo de contatos --'
        },

        contactGroupName: {
            en: 'Group Name',
            zh_CN: '群组名称',
            fr: 'Nom du groupe',
            es: 'Nombre del grupo',
            pt: 'Nome do grupo'
        },

        contactGroupNamePlaceholder: {
            en: 'Enter group name and click save...',
            zh_CN: '输入群组名称后点击保存...',
            fr: 'Entrez le nom du groupe et cliquez sur enregistrer...',
            es: 'Ingrese el nombre del grupo y haga clic en guardar...',
            pt: 'Digite o nome do grupo e clique em salvar...'
        },

        delete: {
            en: 'Delete',
            zh_CN: '删除',
            fr: 'Supprimer',
            es: 'Eliminar',
            pt: 'Excluir'
        },

        saveTemplateTip: {
            en: 'Save current message as template',
            zh_CN: '保存当前消息为模板',
            fr: 'Enregistrer le message actuel comme modèle',
            es: 'Guardar mensaje actual como plantilla',
            pt: 'Salvar mensagem atual como modelo'
        },

        deleteTemplateTip: {
            en: 'Delete selected template',
            zh_CN: '删除选中的模板',
            fr: 'Supprimer le modèle sélectionné',
            es: 'Eliminar plantilla seleccionada',
            pt: 'Excluir modelo selecionado'
        },

        saveContactGroupTip: {
            en: 'Save current contacts as group',
            zh_CN: '保存当前联系人为群组',
            fr: 'Enregistrer les contacts actuels comme groupe',
            es: 'Guardar contactos actuales como grupo',
            pt: 'Salvar contatos atuais como grupo'
        },

        deleteContactGroupTip: {
            en: 'Delete selected group',
            zh_CN: '删除选中的群组',
            fr: 'Supprimer le groupe sélectionné',
            es: 'Eliminar grupo seleccionado',
            pt: 'Excluir grupo selecionado'
        },

        templateSaved: {
            en: 'Template saved: ',
            zh_CN: '模板已保存: ',
            fr: 'Modèle enregistré: ',
            es: 'Plantilla guardada: ',
            pt: 'Modelo salvo: '
        },

        templateSaveFailed: {
            en: 'Failed to save template',
            zh_CN: '保存模板失败',
            fr: 'Échec de l\'enregistrement du modèle',
            es: 'Error al guardar la plantilla',
            pt: 'Falha ao salvar modelo'
        },

        send: {
            en: 'Send',
            zh_CN: '发送',
            fr: 'Envoyer',
            es: 'Enviar',
            pt: 'Enviar'
        },

        cancel: {
            en: 'Cancel',
            zh_CN: '取消',
            fr: 'Annuler',
            es: 'Cancelar',
            pt: 'Cancelar'
        },

        close: {
            en: 'Close',
            zh_CN: '关闭',
            fr: 'Fermer',
            es: 'Cerrar',
            pt: 'Fechar'
        },

        save: {
            en: 'Save',
            zh_CN: '保存',
            fr: 'Sauvegarder',
            es: 'Guardar',
            pt: 'Salvar'
        },

        // 消息文本
        message: {
            en: 'Message',
            zh_CN: '消息',
            fr: 'Message',
            es: 'Mensaje',
            pt: 'Mensagem'
        },

        messageText: {
            en: 'Message text',
            zh_CN: '消息文本',
            fr: 'Texte du message',
            es: 'Texto del mensaje',
            pt: 'Texto da mensagem'
        },

        messagePlaceholder: {
            en: 'Hello %nc, how are you?',
            zh_CN: '你好 %nc，最近怎么样？',
            fr: 'Bonjour %nc, comment allez-vous?',
            es: 'Hola %nc, ¿cómo estás?',
            pt: 'Olá %nc, tudo bem?'
        },

        // 选择收件人
        selectRecipients: {
            en: 'Select recipients',
            zh_CN: '选择收件人',
            fr: 'Sélectionner les destinataires',
            es: 'Seleccionar destinatarios',
            pt: 'Selecionar destinatários'
        },

        contacts: {
            en: 'Contacts',
            zh_CN: '联系人',
            fr: 'Contacts',
            es: 'Contactos',
            pt: 'Contatos'
        },

        groups: {
            en: 'Groups',
            zh_CN: '群组',
            fr: 'Groupes',
            es: 'Grupos',
            pt: 'Grupos'
        },

        allContacts: {
            en: 'All contacts',
            zh_CN: '所有联系人',
            fr: 'Tous les contacts',
            es: 'Todos los contactos',
            pt: 'Todos os contatos'
        },

        allGroups: {
            en: 'All groups',
            zh_CN: '所有群组',
            fr: 'Tous les groupes',
            es: 'Todos los grupos',
            pt: 'Todos os grupos'
        },

        excelFile: {
            en: 'Excel File (*.XLSX) or (*.CSV)',
            zh_CN: 'Excel 文件 (*.XLSX) 或 (*.CSV)',
            fr: 'Fichier Excel (*.XLSX) ou (*.CSV)',
            es: 'Archivo Excel (*.XLSX) o (*.CSV)',
            pt: 'Arquivo Excel (*.XLSX) ou (*.CSV)'
        },

        // 发送设置
        sendSettings: {
            en: 'Send settings',
            zh_CN: '发送设置',
            fr: 'Paramètres d\'envoi',
            es: 'Configuración de envío',
            pt: 'Configurações de envio'
        },

        delayBetweenMessages: {
            en: 'Delay between messages',
            zh_CN: '消息间隔',
            fr: 'Délai entre les messages',
            es: 'Retraso entre mensajes',
            pt: 'Atraso entre mensagens'
        },

        seconds: {
            en: 'seconds',
            zh_CN: '秒',
            fr: 'secondes',
            es: 'segundos',
            pt: 'segundos'
        },

        // 进度信息
        sending: {
            en: 'Sending...',
            zh_CN: '发送中...',
            fr: 'Envoi en cours...',
            es: 'Enviando...',
            pt: 'Enviando...'
        },

        sentTo: {
            en: 'Sent to',
            zh_CN: '已发送至',
            fr: 'Envoyé à',
            es: 'Enviado a',
            pt: 'Enviado para'
        },

        of: {
            en: 'of',
            zh_CN: '/',
            fr: 'de',
            es: 'de',
            pt: 'de'
        },

        // 成功消息
        success: {
            en: 'Success!',
            zh_CN: '成功！',
            fr: 'Succès!',
            es: '¡Éxito!',
            pt: 'Sucesso!'
        },

        messagesSentSuccessfully: {
            en: 'Messages sent successfully!',
            zh_CN: '消息发送成功！',
            fr: 'Messages envoyés avec succès!',
            es: '¡Mensajes enviados con éxito!',
            pt: 'Mensagens enviadas com sucesso!'
        },

        // 错误消息
        error: {
            en: 'Error',
            zh_CN: '错误',
            fr: 'Erreur',
            es: 'Error',
            pt: 'Erro'
        },

        pleaseSelectRecipients: {
            en: 'Please select at least one recipient!',
            zh_CN: '请至少选择一个收件人！',
            fr: 'Veuillez sélectionner au moins un destinataire!',
            es: '¡Por favor seleccione al menos un destinatario!',
            pt: 'Por favor, selecione pelo menos um destinatário!'
        },

        pleaseEnterMessage: {
            en: 'Please enter a message or select a file!',
            zh_CN: '请输入消息或选择文件！',
            fr: 'Veuillez entrer un message ou sélectionner un fichier!',
            es: '¡Por favor ingrese un mensaje o seleccione un archivo!',
            pt: 'Por favor, digite uma mensagem ou selecione um arquivo!'
        },

        alreadySending: {
            en: 'Already sending messages. Please wait for completion.',
            zh_CN: '正在发送消息，请等待完成。',
            fr: 'Envoi en cours. Veuillez attendre la fin.',
            es: 'Ya está enviando mensajes. Por favor espere a que finalice.',
            pt: 'Já está enviando mensagens. Aguarde a conclusão.'
        },

        // 变量说明
        variables: {
            en: 'Variables',
            zh_CN: '变量',
            fr: 'Variables',
            es: 'Variables',
            pt: 'Variáveis'
        },

        contactName: {
            en: 'Contact name (%nc)',
            zh_CN: '联系人姓名 (%nc)',
            fr: 'Nom du contact (%nc)',
            es: 'Nombre del contacto (%nc)',
            pt: 'Nome do contato (%nc)'
        },

        realName: {
            en: 'Real name (%nr)',
            zh_CN: '真实姓名 (%nr)',
            fr: 'Nom réel (%nr)',
            es: 'Nombre real (%nr)',
            pt: 'Nome real (%nr)'
        },

        greeting: {
            en: 'Greeting (%sa)',
            zh_CN: '问候语 (%sa)',
            fr: 'Salutation (%sa)',
            es: 'Saludo (%sa)',
            pt: 'Saudação (%sa)'
        },

        // Excel导入
        importExcel: {
            en: 'Import from Excel',
            zh_CN: '从 Excel 导入',
            fr: 'Importer depuis Excel',
            es: 'Importar desde Excel',
            pt: 'Importar do Excel'
        },

        selectExcelFile: {
            en: 'Select Excel file',
            zh_CN: '选择 Excel 文件',
            fr: 'Sélectionner le fichier Excel',
            es: 'Seleccionar archivo Excel',
            pt: 'Selecionar arquivo Excel'
        },

        selectNumberColumn: {
            en: 'Select the column that contains the phone numbers:',
            zh_CN: '选择包含电话号码的列：',
            fr: 'Sélectionnez la colonne qui contient les numéros de téléphone:',
            es: 'Seleccione la columna que contiene los números de teléfono:',
            pt: 'Selecione a coluna que contém os números de telefone:'
        },

        excelImported: {
            en: 'Excel file imported successfully',
            zh_CN: 'Excel 文件导入成功',
            fr: 'Fichier Excel importé avec succès',
            es: 'Archivo Excel importado con éxito',
            pt: 'Arquivo Excel importado com sucesso'
        },

        excelImportSuccess: {
            en: 'Excel file imported successfully!',
            zh_CN: 'Excel 文件导入成功！',
            fr: 'Fichier Excel importé avec succès!',
            es: '¡Archivo Excel importado con éxito!',
            pt: 'Arquivo Excel importado com sucesso!'
        },

        downloadTemplate: {
            en: 'Download Template',
            zh_CN: '下载模板',
            fr: 'Télécharger le modèle',
            es: 'Descargar plantilla',
            pt: 'Baixar modelo'
        },

        excelFormatHint: {
            en: 'Required columns: NUMBER (phone number), NAME (optional)',
            zh_CN: '必需列: NUMBER (电话号码), NAME (可选)',
            fr: 'Colonnes requises: NUMBER (numéro), NAME (optionnel)',
            es: 'Columnas requeridas: NUMBER (teléfono), NAME (opcional)',
            pt: 'Colunas obrigatórias: NUMBER (telefone), NAME (opcional)'
        },

        columnsData: {
            en: '{count} columns',
            zh_CN: '{count} 列数据',
            fr: '{count} colonnes',
            es: '{count} columnas',
            pt: '{count} colunas'
        },

        // 发送记录
        viewLastResults: {
            en: 'Last Results',
            zh_CN: '上次记录',
            fr: 'Derniers résultats',
            es: 'Últimos resultados',
            pt: 'Últimos resultados'
        },

        lastSendResults: {
            en: 'Last Send Results',
            zh_CN: '上次发送记录',
            fr: 'Derniers résultats d\'envoi',
            es: 'Últimos resultados de envío',
            pt: 'Últimos resultados de envio'
        },

        noLastResults: {
            en: 'No send records found',
            zh_CN: '没有发送记录',
            fr: 'Aucun enregistrement trouvé',
            es: 'No se encontraron registros',
            pt: 'Nenhum registro encontrado'
        },

        sendTime: {
            en: 'Send Time',
            zh_CN: '发送时间',
            fr: 'Heure d\'envoi',
            es: 'Hora de envío',
            pt: 'Hora de envio'
        },

        phoneNumber: {
            en: 'Phone Number',
            zh_CN: '电话号码',
            fr: 'Numéro de téléphone',
            es: 'Número de teléfono',
            pt: 'Número de telefone'
        },

        sendStatus: {
            en: 'Status',
            zh_CN: '状态',
            fr: 'Statut',
            es: 'Estado',
            pt: 'Status'
        },

        statusSuccess: {
            en: 'Success',
            zh_CN: '成功',
            fr: 'Succès',
            es: 'Éxito',
            pt: 'Sucesso'
        },

        statusFailed: {
            en: 'Failed',
            zh_CN: '失败',
            fr: 'Échoué',
            es: 'Fallido',
            pt: 'Falhou'
        },

        errorReason: {
            en: 'Error',
            zh_CN: '错误原因',
            fr: 'Erreur',
            es: 'Error',
            pt: 'Erro'
        },

        // 多媒体
        addMedia: {
            en: 'Add media',
            zh_CN: '添加媒体',
            fr: 'Ajouter des médias',
            es: 'Agregar medios',
            pt: 'Adicionar mídia'
        },

        image: {
            en: 'Image',
            zh_CN: '图片',
            fr: 'Image',
            es: 'Imagen',
            pt: 'Imagem'
        },

        video: {
            en: 'Video',
            zh_CN: '视频',
            fr: 'Vidéo',
            es: 'Video',
            pt: 'Vídeo'
        },

        audio: {
            en: 'Audio',
            zh_CN: '音频',
            fr: 'Audio',
            es: 'Audio',
            pt: 'Áudio'
        },

        document: {
            en: 'Document',
            zh_CN: '文档',
            fr: 'Document',
            es: 'Documento',
            pt: 'Documento'
        },

        // 定时发送
        scheduleMessage: {
            en: 'Schedule message',
            zh_CN: '定时发送',
            fr: 'Programmer le message',
            es: 'Programar mensaje',
            pt: 'Agendar mensagem'
        },

        selectDateTime: {
            en: 'Select date and time',
            zh_CN: '选择日期和时间',
            fr: 'Sélectionner la date et l\'heure',
            es: 'Seleccionar fecha y hora',
            pt: 'Selecionar data e hora'
        },

        scheduledSuccessfully: {
            en: 'Message scheduled successfully!',
            zh_CN: '消息定时发送设置成功！',
            fr: 'Message programmé avec succès!',
            es: '¡Mensaje programado con éxito!',
            pt: 'Mensagem agendada com sucesso!'
        },

        // 报告
        report: {
            en: 'Report',
            zh_CN: '报告',
            fr: 'Rapport',
            es: 'Informe',
            pt: 'Relatório'
        },

        exportReport: {
            en: 'Export report',
            zh_CN: '导出报告',
            fr: 'Exporter le rapport',
            es: 'Exportar informe',
            pt: 'Exportar relatório'
        },

        totalSent: {
            en: 'Total sent',
            zh_CN: '发送总数',
            fr: 'Total envoyé',
            es: 'Total enviado',
            pt: 'Total enviado'
        },

        totalFailed: {
            en: 'Total failed',
            zh_CN: '失败总数',
            fr: 'Total échoué',
            es: 'Total fallido',
            pt: 'Total falhado'
        },

        // 恢复发送相关
        resumeSending: {
            en: 'Resume Sending?',
            zh_CN: '恢复发送？',
            fr: 'Reprendre l\'envoi?',
            es: '¿Reanudar envío?',
            pt: 'Retomar envio?'
        },

        resumeSendingText: {
            en: 'A previous sending task was interrupted. Do you want to resume from where it left off?',
            zh_CN: '检测到上次发送任务未完成，是否继续发送？',
            fr: 'Une tâche d\'envoi précédente a été interrompue. Voulez-vous reprendre là où elle s\'est arrêtée?',
            es: 'Una tarea de envío anterior se interrumpió. ¿Desea reanudar desde donde se quedó?',
            pt: 'Uma tarefa de envio anterior foi interrompida. Deseja retomar de onde parou?'
        },

        resume: {
            en: 'Resume',
            zh_CN: '继续',
            fr: 'Reprendre',
            es: 'Reanudar',
            pt: 'Retomar'
        }
    };

    // 获取当前语言的文本
    window.getMessageBroadcastText = function(key, params = {}) {
        const currentLang = window.getCurrentLanguage ? window.getCurrentLanguage() : 'en';
        let text = MessageBroadcastLocales[key] ? MessageBroadcastLocales[key][currentLang] || MessageBroadcastLocales[key]['en'] : key;
        
        // 替换参数 {count}, {name} 等
        Object.keys(params).forEach(paramKey => {
            const regex = new RegExp(`\\{${paramKey}\\}`, 'g');
            text = text.replace(regex, params[paramKey]);
        });
        
        return text;
    };


})(window);

