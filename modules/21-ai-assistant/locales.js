/**
 * A.I. Assistant Module - Localization
 * 多语言文本资源
 */

const AIAssistantLocales = {
    // 模块标题
    atendimento_comia: {
        en: "A.I. Assistant",
        fr: "Assistant A.I.",
        es: "Asistente A.I.",
        pt: "Atendente I.A.",
        zh_CN: "智能助手"
    },

    // 标签页标题
    titulo_treinamento: {
        en: "Training",
        fr: "Formation",
        es: "Entrenamiento",
        pt: "Treinamento",
        zh_CN: "训练"
    },

    titulo_opcoes: {
        en: "Options",
        fr: "Options",
        es: "Opciones",
        pt: "Opções",
        zh_CN: "选项"
    },

    titulo_relatorios: {
        en: "Reports",
        fr: "Rapports",
        es: "Informes",
        pt: "Relatórios",
        zh_CN: "报告"
    },

    // 顶部标题
    titulo_ia_abaixo: {
        en: '<p style="margin-top: -14px;margin-left: 18px;"><strong style="color: #ffffff;"><strong style="color: #00e7ac;">A.I.</strong> Assistant</strong></p>',
        fr: '<p style="margin-top: -14px;margin-left: 18px;"><strong style="color: #ffffff;"><strong style="color: #00e7ac;">A.I.</strong> Assistant</strong></p>',
        es: '<p style="margin-top: -14px;margin-left: 18px;"><strong style="color: #ffffff;"><strong style="color: #00e7ac;">A.I.</strong> Asistente</strong></p>',
        pt: '<p style="margin-top: -14px;margin-left: 18px;"><strong style="color: #ffffff;"><strong style="color: #00e7ac;">I.A.</strong> Atendente</strong></p>',
        zh_CN: '<p style="margin-top: -14px;margin-left: 18px;"><strong style="color: #ffffff;"><strong style="color: #00e7ac;">A.I.</strong> 智能助手</strong></p>'
    },

    // 训练部分
    titulo_1_treinamento: {
        en: "Describe how your assistant should behave and what information it needs to know",
        fr: "Indiquez comment votre assistant doit être et quelles informations il doit connaître",
        es: "Indique cómo debe ser su asistente y qué información necesita saber",
        pt: "Informe como o seu assistente deve ser e quais os dados que ele precisa saber",
        zh_CN: "描述你的助手应该如何表现以及它需要了解哪些信息"
    },

    titulo_1_treinamento_tooltip: {
        en: "When instructing an artificial intelligence, it is essential to provide clear guidelines regarding its behavior and response context. Define the assistant's personality, such as friendly, professional, or patient, so it can adapt to user expectations. Specify your business rules, such as not disclosing sensitive information or avoiding legal decision-making. It is also important to instruct on response formatting, like being concise and objective. For example, in a food delivery service, you might instruct the assistant to provide order options and delivery instructions but not to set the menu or handle payment issues. This way, the AI can interact efficiently and in line with your business goals.",
        fr: "Lors de l'instruction d'une intelligence artificielle, il est essentiel de fournir des directives claires sur son comportement et son contexte de réponse. Définissez la personnalité de l'assistant, telle qu'amicale, professionnelle ou patiente, afin qu'il puisse s'adapter aux attentes des utilisateurs. Spécifiez les règles de votre entreprise, comme ne pas divulguer d'informations sensibles ou éviter de prendre des décisions légales. Il est également important d'instruire sur la mise en forme des réponses, comme être concis et objectif. Par exemple, dans un service de livraison de nourriture, vous pouvez demander à l'assistant de fournir des options de commande et des instructions de livraison, mais pas de définir le menu ou de traiter les problèmes de paiement. De cette manière, l'IA peut interagir efficacement et conformément aux objectifs de votre entreprise.",
        es: "Al instruir a una inteligencia artificial, es esencial proporcionar pautas claras sobre su comportamiento y contexto de respuesta. Defina la personalidad del asistente, como amigable, profesional o paciente, para que pueda adaptarse a las expectativas del usuario. Especifique las reglas de su negocio, como no divulgar información confidencial o evitar la toma de decisiones legales. También es importante instruir sobre el formato de respuesta, como ser conciso y objetivo. Por ejemplo, en un servicio de entrega de comida, puede indicarle al asistente que proporcione opciones de pedido e instrucciones de entrega, pero no que establezca el menú o maneje problemas de pago. De esta manera, la IA puede interactuar de manera eficiente y de acuerdo con los objetivos de su negocio.",
        pt: "Ao instruir uma inteligência artificial, é essencial fornecer diretrizes claras sobre seu comportamento e contexto de resposta. Defina a personalidade do assistente, como amigável, profissional ou paciente, para que ele possa se adaptar às expectativas do usuário. Especifique as regras do seu negócio, como não divulgar informações confidenciais ou evitar a tomada de decisões legais. Também é importante instruir sobre o formato de resposta, como ser conciso e objetivo. Por exemplo, em um serviço de entrega de alimentos, você pode instruir o assistente a fornecer opções de pedido e instruções de entrega, mas não a definir o cardápio ou lidar com problemas de pagamento. Dessa forma, a IA pode interagir de forma eficiente e de acordo com os objetivos do seu negócio.",
        zh_CN: "在指导人工智能时，必须提供关于其行为和响应上下文的明确指南。定义助手的个性，如友好、专业或耐心，以便它能够适应用户的期望。指定您的业务规则，如不泄露敏感信息或避免法律决策。指导响应格式也很重要，如简洁和客观。例如，在送餐服务中，您可以指示助手提供订单选项和配送说明，但不要设置菜单或处理付款问题。这样，AI 可以高效地互动并符合您的业务目标。"
    },

    placeholder_textarea: {
        en: "Example: The assistant is an intelligent chatbot designed to help users answer questions related to a clothing store called My Closet.\nInstructions\n- Always be polite and respectful.\n- Only answer questions related to the company My Closet.",
        fr: "Exemple : L'assistant est un chatbot intelligent conçu pour aider les utilisateurs à répondre à des questions liées à une boutique de vêtements appelée Mon Placard.\nInstructions\n- Soyez toujours poli et respectueux.\n- Répondez uniquement aux questions relatives à l'entreprise Mon Placard.",
        es: "Ejemplo: El asistente es un chatbot inteligente diseñado para ayudar a los usuarios a responder preguntas relacionadas con una tienda de ropa llamada Mi Armario.\nInstrucciones\n- Sea siempre cortés y respetuoso.\n- Responda solo preguntas relacionadas con la empresa Mi Armario.",
        pt: "Exemplo: O assistente é um chatbot inteligente projetado para ajudar os usuários a responder perguntas relacionadas a uma loja de roupas chamada Meu Armário.\nInstruções\n- Sempre seja educado e respeitoso.\n- Responda apenas perguntas relacionadas à empresa Meu Armário.",
        zh_CN: "示例：助手是一个智能聊天机器人，旨在帮助用户回答与名为\"我的衣柜\"的服装店相关的问题。\n说明\n- 始终保持礼貌和尊重。\n- 仅回答与公司\"我的衣柜\"相关的问题。"
    },

    // 问答对
    titulo_2_treinamento: {
        en: "Question and Answer Pairs",
        fr: "Paires de questions et réponses",
        es: "Pares de preguntas y respuestas",
        pt: "Pares de perguntas e respostas",
        zh_CN: "问答对"
    },

    titulo_exemplos: {
        en: "Examples of Questions and Answers",
        fr: "Exemples de questions et réponses",
        es: "Ejemplos de preguntas y respuestas",
        pt: "Exemplos de perguntas e respostas",
        zh_CN: "问答示例"
    },

    titulo_2_treinamento_tooltip: {
        en: "Add examples of questions and answers to train your AI assistant. The more examples you provide, the better the assistant will understand how to respond to similar questions.",
        fr: "Ajoutez des exemples de questions et réponses pour entraîner votre assistant IA. Plus vous fournissez d'exemples, mieux l'assistant comprendra comment répondre à des questions similaires.",
        es: "Agregue ejemplos de preguntas y respuestas para entrenar a su asistente IA. Cuantos más ejemplos proporcione, mejor entenderá el asistente cómo responder a preguntas similares.",
        pt: "Adicione exemplos de perguntas e respostas para treinar seu assistente IA. Quanto mais exemplos você fornecer, melhor o assistente entenderá como responder a perguntas similares.",
        zh_CN: "添加问答示例来训练您的 AI 助手。您提供的示例越多，助手就越能理解如何回答类似的问题。"
    },

    placeholder_pergunta_exemplo: {
        en: "What are the store hours?",
        fr: "Quelles sont les heures d'ouverture du magasin ?",
        es: "¿Cuáles son los horarios de la tienda?",
        pt: "Qual é o horário de funcionamento da loja?",
        zh_CN: "商店的营业时间是什么？"
    },

    placeholder_resposta_exemplo: {
        en: "Our store hours are Monday to Friday, 9am to 6pm, and Saturday from 10am to 3pm.",
        fr: "Nos heures d'ouverture sont du lundi au vendredi, de 9h à 18h, et le samedi de 10h à 15h.",
        es: "Nuestros horarios son de lunes a viernes, de 9am a 6pm, y los sábados de 10am a 3pm.",
        pt: "Nosso horário de funcionamento é de segunda a sexta, das 9h às 18h, e aos sábados das 10h às 15h.",
        zh_CN: "我们的营业时间是周一到周五上午9点到下午6点，周六上午10点到下午3点。"
    },

    add_exemplo_button: {
        en: "ADD EXAMPLE OF QUESTION AND ANSWER",
        fr: "AJOUTER UN EXEMPLE DE QUESTION ET RÉPONSE",
        es: "AGREGAR EJEMPLO DE PREGUNTA Y RESPUESTA",
        pt: "ADICIONAR EXEMPLO DE PERGUNTA E RESPOSTA",
        zh_CN: "添加问答示例"
    },

    botao_remover: {
        en: "Remove",
        fr: "Supprimer",
        es: "Eliminar",
        pt: "Remover",
        zh_CN: "删除"
    },

    titulo_conversa_treinamento: {
        en: "Use this conversation to test the training of your artificial intelligence",
        fr: "Utilisez cette conversation pour tester l'entraînement de votre intelligence artificielle",
        es: "Use esta conversación para probar el entrenamiento de su inteligencia artificial",
        pt: "Use esta conversa para testar o treinamento da sua inteligência artificial",
        zh_CN: "使用此对话来测试您的人工智能训练"
    },

    importar: {
        en: "Import",
        fr: "Importer",
        es: "Importar",
        pt: "Importar",
        zh_CN: "导入"
    },

    exportar: {
        en: "Export",
        fr: "Exporter",
        es: "Exportar",
        pt: "Exportar",
        zh_CN: "导出"
    },

    // 选项标签页
    titulo_1_opcoes: {
        en: "General Settings",
        fr: "Paramètres généraux",
        es: "Configuración general",
        pt: "Configurações Gerais",
        zh_CN: "常规设置"
    },

    titulo_1_treinamento_tooltip2: {
        en: "Configure general AI assistant settings",
        fr: "Configurez les paramètres généraux de l'assistant IA",
        es: "Configure la configuración general del asistente de IA",
        pt: "Configure as configurações gerais do assistente de IA",
        zh_CN: "配置AI助手的常规设置"
    },

    titulo_desligar: {
        en: "Disable AI Assistant",
        fr: "Désactiver l'assistant IA",
        es: "Desactivar asistente de IA",
        pt: "Desligar Assistente IA",
        zh_CN: "禁用AI助手"
    },

    titulo_horario_atendimento: {
        en: "Working Hours",
        fr: "Heures de travail",
        es: "Horario de trabajo",
        pt: "Horário de Atendimento",
        zh_CN: "工作时间"
    },

    select_diasdasemana: {
        en: "<option value='monday'>Monday</option><option value='tuesday'>Tuesday</option><option value='wednesday'>Wednesday</option><option value='thursday'>Thursday</option><option value='friday'>Friday</option><option value='saturday'>Saturday</option><option value='sunday'>Sunday</option>",
        fr: "<option value='monday'>Lundi</option><option value='tuesday'>Mardi</option><option value='wednesday'>Mercredi</option><option value='thursday'>Jeudi</option><option value='friday'>Vendredi</option><option value='saturday'>Samedi</option><option value='sunday'>Dimanche</option>",
        es: "<option value='monday'>Lunes</option><option value='tuesday'>Martes</option><option value='wednesday'>Miércoles</option><option value='thursday'>Jueves</option><option value='friday'>Viernes</option><option value='saturday'>Sábado</option><option value='sunday'>Domingo</option>",
        pt: "<option value='monday'>Segunda-feira</option><option value='tuesday'>Terça-feira</option><option value='wednesday'>Quarta-feira</option><option value='thursday'>Quinta-feira</option><option value='friday'>Sexta-feira</option><option value='saturday'>Sábado</option><option value='sunday'>Domingo</option>",
        zh_CN: "<option value='monday'>星期一</option><option value='tuesday'>星期二</option><option value='wednesday'>星期三</option><option value='thursday'>星期四</option><option value='friday'>星期五</option><option value='saturday'>星期六</option><option value='sunday'>星期日</option>"
    },

    select_acao: {
        en: "<option value='enable'>Enable</option><option value='disable'>Disable</option>",
        fr: "<option value='enable'>Activer</option><option value='disable'>Désactiver</option>",
        es: "<option value='enable'>Habilitar</option><option value='disable'>Deshabilitar</option>",
        pt: "<option value='enable'>Ativar</option><option value='disable'>Desativar</option>",
        zh_CN: "<option value='enable'>启用</option><option value='disable'>禁用</option>"
    },

    titulo_ate_: {
        en: "to",
        fr: "à",
        es: "a",
        pt: "até",
        zh_CN: "到"
    },

    pergunta: {
        en: "Question",
        fr: "Question",
        es: "Pregunta",
        pt: "Pergunta",
        zh_CN: "问题"
    },

    resposta: {
        en: "Answer",
        fr: "Réponse",
        es: "Respuesta",
        pt: "Resposta",
        zh_CN: "回答"
    },

    adicionar_questao: {
        en: "Add Question",
        fr: "Ajouter une question",
        es: "Agregar pregunta",
        pt: "Adicionar questão",
        zh_CN: "添加问题"
    },

    // 统计文本
    enviadohojeanal2: {
        en: "Sent Today",
        fr: "Envoyé aujourd'hui",
        es: "Enviado hoy",
        pt: "Enviado hoje",
        zh_CN: "今日发送"
    },

    enviadoprivanal2: {
        en: "Private Messages",
        fr: "Messages privés",
        es: "Mensajes privados",
        pt: "Mensagens privadas",
        zh_CN: "私聊消息"
    },

    enviadoagenanal2: {
        en: "Group Messages",
        fr: "Messages de groupe",
        es: "Mensajes de grupo",
        pt: "Mensagens de grupo",
        zh_CN: "群组消息"
    },

    visaogeralanal: {
        en: "Overview",
        fr: "Vue d'ensemble",
        es: "Visión general",
        pt: "Visão geral",
        zh_CN: "总览"
    },

    // 选项
    ativar_ia: {
        en: "Enable AI Assistant",
        fr: "Activer l'assistant IA",
        es: "Activar asistente IA",
        pt: "Ativar assistente IA",
        zh_CN: "启用 AI 助手"
    },

    horario_funcionamento: {
        en: "Working Hours",
        fr: "Heures de travail",
        es: "Horario de trabajo",
        pt: "Horário de funcionamento",
        zh_CN: "工作时间"
    },

    delay_resposta: {
        en: "Response Delay (seconds)",
        fr: "Délai de réponse (secondes)",
        es: "Retraso de respuesta (segundos)",
        pt: "Atraso na resposta (segundos)",
        zh_CN: "响应延迟（秒）"
    },

    // 许可证相关
    plano_9: {
        en: "I.A. Assistant",
        fr: "Assistant I.A.",
        es: "Asistente I.A.",
        pt: "Atendente I.A.",
        zh_CN: "智能助手"
    },

    plano_atendente_ia: {
        en: "Artificial Intelligence Assistant",
        fr: "Assistant Intelligence Artificielle",
        es: "Atendente de Inteligencia Artificial",
        pt: "Atendente Inteligência Artificial",
        zh_CN: "人工智能助手"
    },

    plano_atendente_ia_teste_gratis: {
        en: "Try for 3 days free!",
        fr: "Essayez gratuitement pendant 3 jours!",
        es: "¡Prueba gratis durante 3 días!",
        pt: "Teste por 3 dias grátis!",
        zh_CN: "免费试用3天！"
    },

    activarlicensa2334: {
        en: "This subscription does not have the Artificial Intelligence Assistant plan activated. Click on subscribe to get your activation code.",
        fr: "Cet abonnement n'a pas activé le plan Assistant Intelligence Artificielle. Cliquez sur s'abonner pour obtenir votre code d'activation.",
        es: "Esta suscripción no tiene activado el plan de Atendente de Inteligencia Artificial. Haga clic en suscribirse para obtener su código de activación.",
        pt: "Essa assinatura não tem o plano Atendente de Inteligência Artificial ativado. Clique em assinar para conseguir o seu código de ativação.",
        zh_CN: "此订阅未激活人工智能助手计划。点击订阅以获取您的激活码。"
    },

    licencainvalida4n44kn7: {
        en: "To activate with this key, you must open the I.A. Assistant window and activate it there! Here, only the basic, intermediate, and advanced plans will be activated.",
        fr: "Pour activer avec cette clé, vous devez ouvrir la fenêtre de l'Assistant I.A. et l'activer là-bas ! Ici, seuls les plans de base, intermédiaire et avancé seront activés.",
        es: "Para activar con esta clave, debes abrir la ventana del Asistente I.A. y activarlo allí. Aquí solo se activarán los planes básico, intermedio y avanzado.",
        pt: "Para ativar com essa chave você deve abrir a janela do Atendente I.A. e ativar por lá! Aqui só irá ativar os planos básico, intermediário e avançado.",
        zh_CN: "要使用此密钥激活，您必须打开 I.A. 助手窗口并在那里激活！这里只会激活基础、中级和高级计划。"
    },

    // 功能特性描述
    recursoss1_ia: {
        en: '<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> AI Assistant <strong>trained with your data!</strong></p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> <strong>Understands and sends</strong> voice messages!</p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> Sends <strong>voice messages with your cloned voice!</strong></p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> <strong>Does not depend on open WhatsApp</strong> to work!</p>',
        fr: '<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> Assistant I.A <strong>entraîné avec vos données !</strong></p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> <strong>Comprend et envoie</strong> des messages vocaux !</p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> Envoie <strong>des messages vocaux avec votre voix clonée !</strong></p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> <strong>Ne dépend pas de WhatsApp ouvert</strong> pour fonctionner !</p>',
        es: '<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> Asistente I.A <strong>entrenado con tus datos!</strong></p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> <strong>¡Entiende y envía</strong> mensajes de voz!</p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> ¡Envía <strong>mensajes de voz con tu voz clonada!</strong></p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> <strong>¡No depende de WhatsApp abierto</strong> para funcionar!</p>',
        pt: '<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> Atendente I.A <strong>treinado com os seus dados!</strong></p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> <strong>Entende e envia</strong> mensagens de voz!</p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> Envia <strong>mensagens de voz com a sua voz clonada!</strong></p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> <strong>Não depende do WhatsApp aberto</strong> para funcionar!</p>',
        zh_CN: '<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> AI 助手<strong>使用您的数据进行训练！</strong></p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> <strong>理解并发送</strong>语音消息！</p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> 使用<strong>克隆的声音发送语音消息！</strong></p>\n<p style="padding-top:3px;padding-bottom:3px;font-size:14px"><i class="mdi mdi-checkbox-marked-circle-outline font-size-16 align-middle text-primary mr-2"></i> <strong>无需打开 WhatsApp</strong> 即可工作！</p>'
    },

    // 按钮文本
    salvar: {
        en: "Save",
        fr: "Enregistrer",
        es: "Guardar",
        pt: "Salvar",
        zh_CN: "保存"
    },

    cancelar: {
        en: "Cancel",
        fr: "Annuler",
        es: "Cancelar",
        pt: "Cancelar",
        zh_CN: "取消"
    },

    // 设备连接相关
    dispositivo_conectado_sus: {
        en: "Device is connected!",
        fr: "Le dispositif est connecté!",
        es: "¡El dispositivo está conectado!",
        pt: "Dispositivo está conectado!",
        zh_CN: "设备已连接！"
    },

    dispositivo_n_conectado_sus: {
        en: "Device is not connected",
        fr: "Le dispositif n'est pas connecté",
        es: "El dispositivo no está conectado",
        pt: "Dispositivo não conectado",
        zh_CN: "设备未连接"
    },

    botao_desconectar_dispo: {
        en: "Disconnect device",
        fr: "Déconnecter le dispositif",
        es: "Desconectar dispositivo",
        pt: "Desconectar dispositivo",
        zh_CN: "断开设备"
    },

    botao_conectar_dispo: {
        en: "Connect device",
        fr: "Connecter le dispositif",
        es: "Conectar dispositivo",
        pt: "Conectar dispositivo",
        zh_CN: "连接设备"
    },

    titulo_em_atendimento: {
        en: "In service",
        fr: "En service",
        es: "En servicio",
        pt: "Em atendimento",
        zh_CN: "服务中"
    },

    titulo_meu_numero: {
        en: "Number",
        fr: "Numéro",
        es: "Número",
        pt: "Número",
        zh_CN: "号码"
    },

    // 报告标签页
    titulo_total_tokens: {
        en: "TOTAL TOKENS USED THIS MONTH",
        fr: "TOTAL DE JETONS UTILISÉS CE MOIS-CI",
        es: "TOTAL DE TOKENS UTILIZADOS ESTE MES",
        pt: "TOTAL DE TOKENS UTILIZADOS ESSE MÊS",
        zh_CN: "本月使用的总令牌数"
    },

    titulos_ia_relatorios_: {
        en: '<th scope="col">Contact Name</th><th scope="col">Message Type</th><th scope="col">Device</th><th scope="col">Response</th><th scope="col">Date</th><th scope="col">Status</th>',
        fr: '<th scope="col">Nom du contact</th><th scope="col">Type de réponse</th><th scope="col">Appareil</th><th scope="col">Réponse</th><th scope="col">Date</th><th scope="col">Statut</th>',
        es: '<th scope="col">Nombre del contacto</th><th scope="col">Tipo de respuesta</th><th scope="col">Dispositivo</th><th scope="col">Respuesta</th><th scope="col">Fecha</th><th scope="col">Estado</th>',
        pt: '<th scope="col">Nome contato</th><th scope="col">Tipo mensagem</th><th scope="col">Aparelho</th><th scope="col">Resposta</th><th scope="col">Data</th><th scope="col">Status</th>',
        zh_CN: '<th scope="col">联系人姓名</th><th scope="col">消息类型</th><th scope="col">设备</th><th scope="col">回复</th><th scope="col">日期</th><th scope="col">状态</th>'
    },

    deve_primeiro: {
        en: "You must save the training before you can test it!",
        fr: "Vous devez d'abord enregistrer la formation avant de pouvoir la tester !",
        es: "¡Debes guardar el entrenamiento antes de poder probarlo!",
        pt: "Você deve primeiro salvar o treinamento para poder testar!",
        zh_CN: "您必须先保存训练数据才能测试！"
    },

    enviadohojeanal2: {
        en: "Total messages sent today",
        fr: "Total des messages envoyés aujourd'hui",
        es: "Total de mensajes enviados hoy",
        pt: "Total de envios de mensagem hoje",
        zh_CN: "今日发送的消息总数"
    },

    enviadoprivanal2: {
        en: "Audio messages sent today",
        fr: "Messages audio envoyés aujourd'hui",
        es: "Mensajes de audio enviados hoy",
        pt: "Envios de mensagem de áudio hoje",
        zh_CN: "今日发送的音频消息"
    },

    enviadoagenanal2: {
        en: "Text messages sent today",
        fr: "Messages texte envoyés aujourd'hui",
        es: "Mensajes de texto enviados hoy",
        pt: "Envios de mensagem de texto hoje",
        zh_CN: "今日发送的文本消息"
    },

    visaogeralanal: {
        en: "Overview",
        fr: "Aperçu",
        es: "Visión general",
        pt: "Visão geral",
        zh_CN: "概览"
    },

    totalenviosanal: {
        en: "Total messages",
        fr: "Expéditions totales",
        es: "Envíos totales",
        pt: "Total de envios",
        zh_CN: "总消息数"
    },

    enviado12: {
        en: "Sent",
        fr: "Envoyé",
        es: "Enviado",
        pt: "Enviado",
        zh_CN: "已发送"
    },

    ultimosanal: {
        en: "Last messages",
        fr: "Derniers messages",
        es: "Últimos mensajes",
        pt: "Últimos envios",
        zh_CN: "最新消息"
    },

    enviosdiaanal: {
        en: "messages per day",
        fr: "Messages par jour",
        es: "Mensajes por día",
        pt: "Envios por dia",
        zh_CN: "每日消息数"
    },

    // 标签页标题
    treinamento: {
        en: "Training",
        fr: "Formation",
        es: "Entrenamiento",
        pt: "Treinamento",
        zh_CN: "训练"
    },

    opcoes: {
        en: "Options",
        fr: "Options",
        es: "Opciones",
        pt: "Opções",
        zh_CN: "选项"
    },

    relatorios: {
        en: "Reports",
        fr: "Rapports",
        es: "Informes",
        pt: "Relatórios",
        zh_CN: "报告"
    },

    // Training标签页特殊文本
    criar_treinamento: {
        en: "Create my training",
        fr: "Créer ma formation",
        es: "Crear mi entrenamiento",
        pt: "Criar meu treinamento",
        zh_CN: "创建我的训练"
    },

    // 聊天测试界面
    use_conversation_test: {
        en: "Use this conversation to test the training of your artificial intelligence",
        fr: "Utilisez cette conversation pour tester la formation de votre intelligence artificielle",
        es: "Use esta conversación para probar el entrenamiento de su inteligencia artificial",
        pt: "Use esta conversa para testar o treinamento da sua inteligência artificial",
        zh_CN: "使用此对话来测试您的人工智能训练"
    },

    type_message_placeholder: {
        en: "Type your message...",
        fr: "Tapez votre message...",
        es: "Escriba su mensaje...",
        pt: "Digite sua mensagem...",
        zh_CN: "输入您的消息..."
    },

    // Options标签页缺失的翻译键
    titulo_nome_msg: {
        en: "Choose a name to go at the beginning of the message",
        fr: "Choisir un nom à mettre au début du message",
        es: "Elegir un nombre para ir al principio del mensaje",
        pt: "Escolher um nome para ir no início da mensagem",
        zh_CN: "选择在消息开头显示的名称"
    },

    place_holder_digite_nome: {
        en: "Enter the name here",
        fr: "Entrez le nom ici",
        es: "Ingrese el nombre aquí",
        pt: "Digite o nome aqui",
        zh_CN: "在此输入名称"
    },

    titulo_nao_responder: {
        en: "Do not reply to contacts marked with the label (WhatsApp Business only)",
        fr: "Ne pas répondre aux contacts marqués avec l'étiquette (WhatsApp Business uniquement)",
        es: "No responder a contactos marcados con la etiqueta (solo WhatsApp Business)",
        pt: "Não responder a contatos marcados com a etiqueta (apenas WhatsApp Business)",
        zh_CN: "不回复带有标签的联系人（仅限WhatsApp Business）"
    },

    select_selecione_etiqueta: {
        en: "Select a label",
        fr: "Sélectionner une étiquette",
        es: "Seleccionar una etiqueta",
        pt: "Selecionar uma etiqueta",
        zh_CN: "选择标签"
    },

    titulo_marcar_todos: {
        en: "Mark all contacts receiving responses with the label (WhatsApp Business only)",
        fr: "Marquer tous les contacts recevant des réponses avec l'étiquette (WhatsApp Business uniquement)",
        es: "Marcar todos los contactos que reciben respuestas con la etiqueta (solo WhatsApp Business)",
        pt: "Marcar todos os contatos que recebem respostas com a etiqueta (apenas WhatsApp Business)",
        zh_CN: "为所有接收回复的联系人添加标签（仅限WhatsApp Business）"
    },

    titulo_aguardar_msg: {
        en: "Time to wait for a new user message before responding",
        fr: "Temps d'attente pour un nouveau message utilisateur avant de répondre",
        es: "Tiempo de espera para un nuevo mensaje de usuario antes de responder",
        pt: "Tempo para aguardar uma nova mensagem do usuário antes de responder",
        zh_CN: "等待新用户消息的时间"
    },

    titulo_responder_sempre_voz: {
        en: "Always respond with voice audio",
        fr: "Toujours répondre avec un audio vocal",
        es: "Responder siempre con audio de voz",
        pt: "Responder sempre por áudio com a voz",
        zh_CN: "始终使用语音回复"
    },

    botao_criar_clone: {
        en: "Create clone voice",
        fr: "Créer une voix clonée",
        es: "Crear voz clonada",
        pt: "Criar voz clone",
        zh_CN: "创建克隆语音"
    },

    botao_remover_clone: {
        en: "Remove clone voice",
        fr: "Supprimer la voix clonée",
        es: "Eliminar voz clonada",
        pt: "Remover voz clone",
        zh_CN: "删除克隆语音"
    },

    tooltip_fechar_janela: {
        en: "Close window",
        fr: "Fermer la fenêtre",
        es: "Cerrar ventana",
        pt: "Fechar janela",
        zh_CN: "关闭窗口"
    },

    novomsg1: {
        en: "New!",
        fr: "Nouveau!",
        es: "¡Nuevo!",
        pt: "Novo!",
        zh_CN: "新!"
    }
};

/**
 * 获取当前语言（同步方法）
 * @returns {string} 当前语言代码
 */
function getCurrentAIAssistantLanguage() {
    // 方式1: 使用全局 getCurrentLanguage 函数
    if (typeof window.getCurrentLanguage === 'function') {
        const locale = window.getCurrentLanguage();
        return locale;
    }
    
    // 方式2: 从localStorage获取
    try {
        const savedSettings = localStorage.getItem('whatsup-extension-settings');
        if (savedSettings) {
            const settings = JSON.parse(savedSettings);
            if (settings.currentLanguage && settings.currentLanguage !== 'auto') {
                return settings.currentLanguage;
            }
        }
    } catch (e) {
        console.warn('[AIAssistant] Cannot access localStorage:', e);
    }
    
    // 方式3: 优先使用 Chrome i18n API
    let fullLang = 'en';
    if (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getUILanguage) {
        fullLang = chrome.i18n.getUILanguage().toLowerCase();
    } else {
        fullLang = (navigator.language || 'en').toLowerCase();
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
    return locale;
}

/**
 * 获取本地化文本
 * @param {string} key - 文本键
 * @param {Object} params - 参数对象，用于替换文本中的 {key} 占位符
 * @returns {string} 本地化后的文本
 */
function getAIAssistantText(key, params = {}) {
    const locale = getCurrentAIAssistantLanguage();
    let text = AIAssistantLocales[key]?.[locale] || AIAssistantLocales[key]?.['en'] || key;
    
    // 替换参数 {name}, {count} 等
    Object.keys(params).forEach(paramKey => {
        const regex = new RegExp(`\\{${paramKey}\\}`, 'g');
        text = text.replace(regex, params[paramKey]);
    });
    
    return text;
}

// 导出到全局作用域（浏览器环境）
if (typeof window !== 'undefined') {
    window.AIAssistantLocales = AIAssistantLocales;
    window.getCurrentAIAssistantLanguage = getCurrentAIAssistantLanguage;
    window.getAIAssistantText = getAIAssistantText;
}

// 同时支持 Node.js 环境（用于测试）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIAssistantLocales;
}

