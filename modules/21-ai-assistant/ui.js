/**
 * A.I. Assistant Module - UI
 * 用户界面
 */

const AIAssistantUI = {
    currentLanguage: 'en',

    /**
     * 初始化UI
     */
    init() {
        this.currentLanguage = this.detectLanguage();
    },

    /**
     * 生成随机ID（参考原版 td() 函数）
     */
    generateRandomId() {
        let result = "";
        for (let i = 0; i < 8; i++) {
            result += "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".charAt(Math.floor(62 * Math.random()));
        }
        return result;
    },

    /**
     * 下载文件（参考原版 md() 函数）
     */
    downloadFile(content, filename) {
        const blob = new Blob([content], { type: "application/json;charset=utf-8;" });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.style = "visibility:hidden";
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    },

    /**
     * 收集训练数据（参考原版 xe() 函数）
     */
    collectTrainingData() {
        try {
            const systemElement = document.getElementById("sistema");
            const questionElements = document.querySelectorAll("[id*=questao-]");
            const data = [];
            
            // 添加系统提示词
            if (systemElement && systemElement.value.trim()) {
                data.push({
                    role: "system",
                    content: systemElement.value.trim()
                });
            }
            
            // 添加问答对
            questionElements.forEach(element => {
                const questionElement = element.querySelector("textarea[id*=pergunta-]");
                const answerElement = element.querySelector("textarea[id*=resposta-]");
                
                if (questionElement && answerElement && 
                    questionElement.value.trim() && answerElement.value.trim()) {
                    data.push({
                        role: "user",
                        content: questionElement.value.trim()
                    });
                    data.push({
                        role: "assistant",
                        content: answerElement.value.trim()
                    });
                }
            });
            
            return data;
        } catch (error) {
            console.error("Error collecting training data:", error);
            return [];
        }
    },

    /**
     * 获取训练示例（仅问答对）
     */
    getTrainingExamples() {
        try {
            const questionElements = document.querySelectorAll("[id*=questao-]");
            const examples = [];

            questionElements.forEach(element => {
                const questionElement = element.querySelector("textarea[id*=pergunta-]");
                const answerElement = element.querySelector("textarea[id*=resposta-]");

                if (questionElement && answerElement &&
                    questionElement.value.trim() && answerElement.value.trim()) {
                    examples.push({
                        pergunta: questionElement.value.trim(),
                        resposta: answerElement.value.trim()
                    });
                }
            });

            return examples;
        } catch (error) {
            console.error("Error getting training examples:", error);
            return [];
        }
    },

    /**
     * 检测语言
     */
    detectLanguage() {
        // 方式1: 使用全局 getCurrentLanguage 函数
        if (typeof window.getCurrentLanguage === 'function') {
            const locale = window.getCurrentLanguage();
            console.log('[AIAssistant] 使用全局语言:', locale);
            return locale;
        }
        
        // 方式2: 从localStorage获取
        try {
            const savedSettings = localStorage.getItem('whatsup-extension-settings');
            if (savedSettings) {
                const settings = JSON.parse(savedSettings);
                if (settings.currentLanguage && settings.currentLanguage !== 'auto') {
                    console.log('[AIAssistant] 使用设置的语言:', settings.currentLanguage);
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
            console.log('[AIAssistant] Chrome扩展语言:', fullLang);
        } else {
            fullLang = (navigator.language || 'en').toLowerCase();
            console.log('[AIAssistant] 浏览器语言:', fullLang);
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
        console.log('[AIAssistant] 检测到的语言:', locale);
        return locale;
    },

    /**
     * 切换语言
     */
    switchLanguage(lang) {
        if (['en', 'fr', 'es', 'pt', 'zh_CN'].includes(lang)) {
            this.currentLanguage = lang;
            localStorage.setItem('ai-assistant-language', lang);
            this.refreshUI();
        }
    },

    /**
     * 刷新UI（重新渲染所有文本）
     */
    refreshUI() {
        // 更新模态窗口标题
        $('#minha_ia .modal-title').html(this.t('titulo_ia_abaixo'));
        
        // 更新标签页文本
        $('#treinamento_item').text(this.t('treinamento'));
        $('#opcoes_item').text(this.t('opcoes'));
        $('#relatorios_item').text(this.t('relatorios'));
        
        // 更新训练标签页内容
        this.updateTrainingTabContent();
        
        // 更新选项标签页内容
        this.updateOptionsTabContent();
        
        // 更新报告标签页内容
        this.updateReportsTabContent();
        
        // 更新语言切换按钮状态
        this.updateLanguageButtons();
    },

    /**
     * 更新语言切换按钮状态
     */
    updateLanguageButtons() {
        $('.language-switcher .btn').each(function() {
            const lang = $(this).attr('onclick').match(/switchLanguage\('([^']+)'\)/)[1];
            if (lang === AIAssistantUI.currentLanguage) {
                $(this).removeClass('btn-outline-light').addClass('btn-success');
            } else {
                $(this).removeClass('btn-success').addClass('btn-outline-light');
            }
        });
    },

    /**
     * 更新训练标签页内容
     */
    updateTrainingTabContent() {
        // 更新占位符文本
        $('#sistema').attr('placeholder', this.t('placeholder_textarea'));
        $('#msg-teste').attr('placeholder', this.t('type_message_placeholder'));
        
        // 更新链接文本
        $('#criar_treinamento').text(this.t('criar_treinamento'));
        
        // 更新标题文本
        $('#titulo_ia').html(`${this.t('titulo_1_treinamento')} <a href="#" class="mdi mdi-information-outline mt-2 mb-2" data-container="body" data-toggle="popover" data-placement="top" data-content="${this.t('titulo_1_treinamento_tooltip')}"></a>`);
    },

    /**
     * 更新选项标签页内容
     */
    updateOptionsTabContent() {
        // 这里可以添加选项标签页的文本更新逻辑
        // 由于选项标签页内容较多，暂时保持现状
    },

    /**
     * 更新报告标签页内容
     */
    updateReportsTabContent() {
        // 这里可以添加报告标签页的文本更新逻辑
        // 由于报告标签页内容较多，暂时保持现状
    },

    /**
     * 获取翻译文本
     */
    t(key) {
        return AIAssistantLocales[key]?.[this.currentLanguage] || AIAssistantLocales[key]?.['en'] || key;
    },

    /**
     * 创建模态窗口HTML
     */
    createModalHTML() {
        const extensionId = chrome.runtime.id;
        
        return `
            <div class="modal fade show" id="minha_ia" tabindex="-1" aria-modal="true" role="dialog"
                style="display: block; padding-left: 0px;" data-select2-id="editUser">
                <div class="modal-dialog modal-lg" style="max-width: 1400px;">
                    <div class="modal-content" style="width: 100%;">
                        <div class="modal-body modal-body-te" data-select2-id="78" style="padding: 0;background-color: #f1f1f1; position: relative;">
                            <button type="button" id="btn-close-ia" class="btn-close" data-toggle="tooltip" data-placement="top"
                                title="${this.t('tooltip_fechar_janela')}" data-bs-dismiss="modal" 
                                style="position: absolute; top: 15px; right: 15px; z-index: 1000; background-color: rgba(255,255,255,0.8); border-radius: 50%; padding: 8px;"
                                aria-label="Close"></button>
            
                            <div class="content-page" style="padding: 0;">
                                <div class="content">
                                    <div class="container-fluid" id="container-ai-assistant">
                                        ${this.createHeaderHTML(extensionId)}
                                        ${this.createContentHTML()}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;
    },

    /**
     * 创建头部HTML
     */
    createHeaderHTML(extensionId) {
        return `
            <div class="col-xl-12" style="padding: 0px; margin: 0;">
                <div class="card mini-stat position-relative" id="drag-ia" style="
                    padding: 30px 20px 40px;
                    background-color: #5d976b;
                    margin: 0;
                    background-image: url(chrome-extension://${extensionId}/img/bg-pattern.png);
                    background-size: cover;
                    border-radius: 0;
                    border: none;">
                    <div class="card-body" style="padding: 0;">
                        <div class="mini-stat-desc">
                            <div class="text-center" style="margin: 0; padding: 10px 0;">
                                <h3 style="color: white; font-size: 24px; font-weight: 600; margin: 0 0 10px 0;">
                                    <i class="mdi mdi-robot-happy-outline mr-2"></i>AI Assistant
                                </h3>
                                <div style="color: rgba(255,255,255,0.9); font-size: 14px;">
                                    ${this.t('titulo_ia_abaixo')}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;
    },

    /**
     * 创建内容HTML
     */
    createContentHTML() {
        return `
            <div id="dlgContent" style="padding: 0;">
                <div class="col-md-30" style="padding: 0;">
                    ${this.createTabsHTML()}
                    ${this.createTabContentHTML()}
                </div>
            </div>`;
    },

    /**
     * 创建标签页HTML
     */
    createTabsHTML() {
        return `
            <ul class="nav nav-tabs nav-tabs-custom nav-justified mb-3" role="tablist">
                <li class="nav-item">
                    <a class="nav-link active" data-toggle="tab" id="treinamento_item" href="#treinamento" role="tab" aria-selected="true">
                        <i class="mdi mdi-repeat mr-2"></i> 
                        <span class="d-none d-md-inline-block">${this.t('titulo_treinamento')}</span> 
                    </a>
                </li>
                <li class="nav-item">
                    <a class="nav-link" data-toggle="tab" id="opcoes_item" href="#opcoes" role="tab" aria-selected="false">
                        <i class="mdi mdi-checkbox-marked mr-2"></i> 
                        <span class="d-none d-md-inline-block">${this.t('titulo_opcoes')}</span>
                    </a>
                </li>
                <li class="nav-item">
                    <a class="nav-link" data-toggle="tab" id="relatorios_item" href="#relatorios" role="tab" aria-selected="false">
                        <i class="mdi mdi-chart-bar-stacked mr-2"></i> 
                        <span class="d-none d-md-inline-block">${this.t('titulo_relatorios')}</span>
                    </a>
                </li>
            </ul>`;
    },

    /**
     * 创建标签页内容HTML
     */
    createTabContentHTML() {
        return `
            <div class="tab-content">
                ${this.createTrainingTabHTML()}
                ${this.createOptionsTabHTML()}
                ${this.createReportsTabHTML()}
            </div>`;
    },

    /**
     * 创建训练标签页HTML
     */
    createTrainingTabHTML() {
        return `
            <div class="tab-pane active" id="treinamento" role="tabpanel">
                <div class="row">
                    <div class="col-xl-7">
                        <div id="loadingScreen" style="display: none;">
                            <div>
                                <div class="spinner-grow me-2 mt-2 spinner_loading" role="status" style="color: rgb(61, 220, 151)">
                                    <span class="sr-only">Loading...</span>
                                </div>
                            </div>
                        </div>

                        <div class="row" style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 15px;">
                            <h5 id="titulo_ia" class="font-size-14 pb-1 pl-1 mb-0 titulo_ia" style="color: rgb(44 53 59 / 98%);">
                            ${this.t('titulo_1_treinamento')}
                                <a href="#" class="mdi mdi-information-outline mt-2 mb-2" data-container="body" data-toggle="popover" data-placement="top" data-content="${this.t('titulo_1_treinamento_tooltip')}"></a>
                            </h5>
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <a href="#" id="importar_ia">${this.t('importar')}</a>
                                <span style="color: #6c757d;">/</span>
                                <a href="#" id="exportar_ia">${this.t('exportar')}</a>
                                <input type="file" id="selecionadorArquivo" accept=".json" style="display: none;">
                            </div>
                        </div>

                        <div class="mt-0" style="">
                            <textarea id="sistema" class="form-control mt-2" maxlength="65000" rows="3"
                                placeholder="${this.t('placeholder_textarea')}"
                                style="margin-top: 0px; margin-bottom: 0px; height: 126px; background-color: rgb(248, 250, 255); border-style: dotted;border-width: 3px;color: #2c353b;font-size: smaller;font-weight: 400;"></textarea>

                            <div style="display: flex;align-items: center;gap: 8px;margin-top: 5px;">
                                <a href="#" id="criar_treinamento">${this.t('criar_treinamento')}</a>
                            </div>

                            <h5 class="font-size-14 pt-4 pl-1 titulo_ia" style="margin-bottom: -10px !important; color: rgb(44 53 59 / 98%);">
                                ${this.t('titulo_exemplos')}
                                <a href="#" class="mdi mdi-information-outline mt-2 mb-2" data-container="body" data-toggle="popover" data-placement="top" data-content="${this.t('titulo_2_treinamento_tooltip')}"></a>
                            </h5>

                            <div id="exemplos"></div>

                            <button type="button" id="add-exemplo" class="btn-block waves-effect waves-light mt-4 mb-2" style="display: inline-block;
                                padding: 10px 24px;
                                font-size: 14px;
                                color: var(--inverse);
                                text-transform: uppercase;
                                white-space: nowrap;
                                background-color: #3f9b5fa1;
                                border-radius: 3px;
                                box-shadow: none;
                                border-color: #a9a9a900;
                                position: relative;">
                                ${this.t('add_exemplo_button')}
                                <div style="display: inline-block; width: 8px; height: 8px; background-color: #00e7ac; border-radius: 50%; margin-left: 8px;"></div>
                            </button>
                        </div>
                    </div>
                    
                    <div class="col-xl-5">
                        <div class="card" style="min-height: 650px; max-height: 650px; display: flex; flex-direction: column;">
                            <div class="card-body chatbot-teste" style="padding: 0; flex: 1; display: flex; flex-direction: column; overflow: hidden;">
                                <div id="main" class="_ajx_" style="transform: scaleX(1); display: flex; flex-direction: column; height: 100%;">
                                    <div class="x10l6tqk x13vifvy x17qophe xh8yej3 x5yr21d x182nak8 x1wwuglj x1vs56c6" data-asset-chat-background-dark="true" style="opacity: 0.06; position: absolute; top: 0; left: 0; right: 0; bottom: 0;"></div>
                                    
                                    <header class="_amid" style="background-color: #f0f0f0; padding: 12px 16px; border-bottom: 1px solid #ddd; display: flex; align-items: center;">
                                        <div class="x1c4vz4f x2lah0s xdl72j9 x1i4ejaq x1y332i5" title="Dados de perfil" role="button">
                                            <div class="x1n2onr6 x14yjl9h xudhj91 x18nykt9 xww2gxu" style="height: 40px; width: 40px; background-color: #ddd; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
                                                <span data-icon="default-user" class="">
                                                    <img id="minha-img" src="" alt="" draggable="false" class="x1n2onr6 x1lliihq xh8yej3 x5yr21d x6ikm8r x10wlt62 x14yjl9h xudhj91 x18nykt9 xww2gxu xl1xv1r x115dhu7 x17vty23 x1hc1fzr _ao3e" tabindex="-1" style="visibility: visible; width: 100%; height: 100%; border-radius: 50%;">
                                                </span>
                                            </div>
                                        </div>
                                        <div class="_amie" role="button" style="margin-left: 12px;">
                                            <div class="_amif">
                                                <div class="_amig">
                                                    <div class="_aou8 _aj_h">
                                                        <span dir="auto" aria-label="" id="nome-teste" class="x1iyjqo2 x6ikm8r x10wlt62 x1n2onr6 xlyipyv xuxw1ft x1rg5ohu _ao3e" style="min-height: 0px; font-weight: 500; color: #333;">+55 21 98523-2927</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </header>
                                    
                                    <div class="x1n2onr6 x1vjfegm x1cqoux5 x14yy4lh" style="flex: 1; display: flex; flex-direction: column; background-color: #f0f0f0; overflow: hidden; overflow-x: hidden;">
                                        <div class="xnpuxes copyable-area" style="flex: 1; display: flex; flex-direction: column; overflow: hidden; overflow-x: hidden;">
                                            <div class="x10l6tqk x13vifvy x17qophe xyw6214 x9f619 x78zum5 xdt5ytf xh8yej3 x5yr21d x6ikm8r x1rife3k xjbqb8w x1ewm37j" id="descedor" tabindex="0" style="flex: 1; display: flex; flex-direction: column; padding: 16px; overflow: hidden;">
                                                <div class="x12lumcd xx9tyur"></div>
                                                <div class="_ajvk _ajvl" style="flex-shrink: 0; display: flex; align-items: center; justify-content: center; padding: 8px 0;">
                                                    <div class="_ajvm _ajvo" id="welcome-message" style="max-width: 100%; background-color: #fff3cd; border: 1px solid #ffeaa7; border-radius: 8px; padding: 12px 16px; text-align: center; box-sizing: border-box;">
                                                        <div class="_amk4 _amkg _amkb">
                                                            <div class="_amk6" style="display: flex; align-items: center; justify-content: center;">
                                                                <div role="button" style="margin-right: 8px;">
                                                                    <span style="font-size: 20px;">👋</span>
                                                                </div>
                                                                <span style="font-weight: 500; color: #856404;">${this.t('titulo_conversa_treinamento')}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div tabindex="-1" id="corpo-chat" class="x3psx0u xwib8y2 xkhd6sd xrmvbpv" data-tab="8" role="application" style="flex: 1; overflow-y: auto; overflow-x: hidden; width: 100%; box-sizing: border-box; padding-top: 8px;">
                                                    <!-- 聊天消息将在这里动态添加 -->
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <footer class="_ak1i" style="background-color: #fff; border-top: 1px solid #ddd; padding: 12px 16px; flex-shrink: 0;">
                                        <div class="x1n2onr6 xhtitgo x9f619 x78zum5 x1q0g3np xuk3077 x193iq5w x122xwht x1bmpntp xy80clv xgkeump x26u7qi xs9asl8 x1swvt13 x1pi30zi xnpuxes copyable-area">
                                            <div class="x1n2onr6 x98rzlu xh8yej3 xeuugli x1ofbdpd">
                                                <span class="">
                                                    <div class="_ak1q" style="display: flex; align-items: center; background-color: #f8f9fa; border-radius: 20px; padding: 8px 12px; min-height: 44px;">
                                                        <div class="_ak1r" style="flex: 1; margin-right: 8px;">
                                                            <div tabindex="-1" class="x9f619 x12lumcd x1qrby5j xeuugli xisnujt x6prxxf x1fcty0u x1fc57z9 xe7vic5 x1716072 xgde2yp x89wmna xbjl0o0 x13fuv20 xu3j5b3 x1q0q8m5 x26u7qi x178xt8z xm81vs4 xso031l xy80clv x1lq5wgf xgqcy7u x30kzoy x9jhf4c x1a2a7pz x13w7htt x78zum5 x96k8nx xdvlbce x1ye3gou xn6708d x1ok221b xu06os2 x1i64zmx x1emribx">
                                                                <div class="x1n2onr6 xh8yej3 lexical-rich-text-input">
                                                                    <div aria-activedescendant="" aria-autocomplete="list" aria-label="" aria-owns="emoji-suggestion" class="x1hx0egp x6ikm8r x1odjw0f x1k6rcq7 x6prxxf" contenteditable="true" role="textbox" spellcheck="true" tabindex="10" data-tab="10" data-lexical-editor="true" style="max-height: 11.76em; min-height: 1.47em; user-select: text; white-space: pre-wrap; word-break: break-word; outline: none;" id="msg-teste" placeholder="${this.t('type_message_placeholder')}"></div>
                                                                    <div aria-hidden="true">
                                                                        <div class="x10l6tqk x13vifvy x1ey2m1c x1r1tlb4 xhtitgo x1grh1yo x47corl x87ps6o xh9ts4v x1k6rcq7 x6prxxf"></div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div class="x123j3cw xs9asl8 x9f619 x78zum5 x6s0dn4 xl56j7k x1ofbdpd x100vrsf x1fns5xo">
                                                            <button data-tab="11" id="envia_msg_teste" aria-label="Enviar" class="x1c4vz4f x2lah0s xdl72j9 xfect85 x1iy03kw x1lfpgzf" style="background: none; border: none; cursor: pointer; padding: 8px; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
                                                                <span aria-hidden="true" data-icon="send" class="">
                                                                    <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" class="" version="1.1" x="0px" y="0px" enable-background="new 0 0 24 24">
                                                                        <title>send</title>
                                                                        <path fill="currentColor" d="M1.101,21.757L23.8,12.028L1.101,2.3l0.011,7.912l13.623,1.816L1.112,13.845 L1.101,21.757z"></path>
                                                                    </svg>
                                                                </span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                </span>
                                            </div>
                                        </div>
                                    </footer>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="text-right pt-2 pb-2">
                    <button type="button" id="btn-salva" class="btn-rounded width-sm" style="display: inline-block;
                        padding: 10px 24px;
                        font-size: 14px;
                        color: var(--inverse);
                        text-transform: uppercase;
                        white-space: nowrap;
                        border-radius: 3px;
                        box-shadow: none;
                        background-color: #3f9b5fa1;
                        border-color: #a9a9a900;">
                        <i class="mdi mdi-open-in-new"></i> ${this.t('salvar')}
                            </button>
                </div>
            </div>`;
    },

    /**
     * 创建选项标签页HTML
     */
    createOptionsTabHTML() {
        return `
            <div class="tab-pane" id="opcoes" role="tabpanel">
                <div class="row">
                    <div class="col-xl-6">
                        <!-- API 配置区域 -->
                        <h5 class="font-size-14 pb-1 pl-1 mb-3 titulo_ia" style="color: rgb(44 53 59 / 98%);">
                            <i class="mdi mdi-api mr-2"></i>API 配置
                            <a href="#" class="mdi mdi-information-outline mt-2 mb-2" data-container="body" data-toggle="popover" data-placement="top" data-content="配置硅基流动 AI API 来支持智能对话功能"></a>
                        </h5>

                                <div class="custom-control custom-checkbox mt-3 mb-3">
                                    <input type="checkbox" class="custom-control-input2" id="useSiliconFlowAPI">
                                    <label class="custom-control-label" for="useSiliconFlowAPI" style="font-weight: 500;font-size: 14px;padding-top: 3px;font-family: system-ui;">
                                        使用硅基流动 API (SiliconFlow)
                                    </label>
                                </div>

                                <div id="siliconflow-config" style="padding-left: 14px; display: none;">
                                    <div class="form-group mb-3">
                                        <label for="siliconflow_api_key" style="font-size: 13px; font-weight: 500; color: #555;">
                                            API Key <span style="color: red;">*</span>
                                        </label>
                                        <input type="password" class="form-control" id="siliconflow_api_key"
                                            placeholder="sk-..."
                                            style="height: 32px; border-style: dotted; border-width: 2px; font-weight: 400; font-size: 14px;">
                                        <small class="form-text text-muted">
                                            在 <a href="https://siliconflow.cn" target="_blank">siliconflow.cn</a> 获取 API Key
                                        </small>
                                    </div>

                                    <div class="form-group mb-3">
                                        <label for="siliconflow_model" style="font-size: 13px; font-weight: 500; color: #555;">
                                            选择模型
                                        </label>
                                        <select class="custom-select" id="siliconflow_model"
                                            style="height: 32px; font-size: 14px; font-weight: 400; border-style: dotted; border-width: 2px;">
                                            <option value="Qwen/Qwen2.5-7B-Instruct">Qwen2.5-7B (推荐)</option>
                                            <option value="Qwen/Qwen2.5-14B-Instruct">Qwen2.5-14B</option>
                                            <option value="Qwen/Qwen2.5-32B-Instruct">Qwen2.5-32B</option>
                                            <option value="Qwen/QwQ-32B">QwQ-32B (推理模型)</option>
                                            <option value="deepseek-ai/DeepSeek-V3">DeepSeek-V3</option>
                                            <option value="meta-llama/Llama-3.3-70B-Instruct">Llama-3.3-70B</option>
                                            <option value="THUDM/glm-4-9b-chat">GLM-4-9B</option>
                                        </select>
                                    </div>

                                    <div class="mb-3">
                                        <button type="button" id="test-siliconflow-api" class="btn btn-sm btn-success"
                                            style="padding: 6px 16px; font-size: 13px;">
                                            <i class="mdi mdi-check-circle mr-1"></i>测试连接
                                        </button>
                                        <button type="button" id="save-siliconflow-config" class="btn btn-sm btn-primary ml-2"
                                            style="padding: 6px 16px; font-size: 13px;">
                                            <i class="mdi mdi-content-save mr-1"></i>保存配置
                                        </button>
                                    </div>

                                    <div id="api-test-result" style="display: none; padding: 10px; border-radius: 4px; font-size: 13px; margin-bottom: 15px;">
                                    </div>
                                </div>

                                <hr style="margin: 20px 0; border-top: 1px solid #e0e0e0;">

                                <h5 class="font-size-14 pb-1 pl-1 mb-0 titulo_ia" style="color: rgb(44 53 59 / 98%);">
                                    ${this.t('titulo_1_opcoes')}
                                    <a href="#" class="mdi mdi-information-outline mt-2 mb-2" data-container="body" data-toggle="popover" data-placement="top" data-content="${this.t('titulo_1_treinamento_tooltip2')}"></a>
                                </h5>

                                <div class="custom-control custom-checkbox mt-4 mb-2">
                                    <input type="checkbox" class="custom-control-input2" id="customCheck2131">
                                    <label class="custom-control-label" for="customCheck2131" style="font-weight: 300;font-size: 14px;padding-top: 3px;font-family: system-ui;">
                                        ${this.t('titulo_desligar')}
                                    </label>
                                </div>

                                <div class="custom-control custom-checkbox mt-4 mb-2">
                                    <input type="checkbox" class="custom-control-input2" id="customCheck1">
                                    <label class="custom-control-label" for="customCheck1" style="font-weight: 300;font-size: 14px;padding-top: 3px;font-family: system-ui;">
                                        ${this.t('titulo_horario_atendimento')}
                                    </label>
                                </div>

                                <div class="form-group" id="grupo-horarios" style="padding-left: 14px;">
                                    <div class="row" id="horario-1">
                                        <select class="custom-select ml-2 mr-2 dia_" id="dia-1" style="height: 28px;font-size: 15px;font-weight: 400;width: 162px;padding-top: 1px !important;border-style: dotted;border-width: 2px;padding-bottom: 0px;">
                                            ${this.t('select_diasdasemana')}
                                        </select>
                                        
                                        <select id="ativar-1" class="custom-select ml-0 mr-2 ativar_" style="height: 28px;font-size: 15px;font-weight: 400;width: 149px;padding-top: 1px !important;border-style: dotted;border-width: 2px;padding-bottom: 0px;">
                                            ${this.t('select_acao')}
                                        </select>

                                        <input id="inicio-1" type="time" class="form-control" name="horario-inicial" required="" style="width: 104px;height: 27px;border-style: dotted;border-width: 2px;font-weight: 400;">
                                        <label for="horario-inicial" style="font-size: 13px;margin-top: 10px;margin-left: 10px;margin-right: 10px;">
                                            ${this.t('titulo_ate_')}
                                        </label>
                                        <input id="fim-1" type="time" class="form-control" name="horario-final" required="" style="width: 105px;height: 27px;border-style: dotted;border-width: 2px;font-weight: 400;">
                                    </div>
                                    
                                    <i id="add-data" class="mdi mdi-plus-thick" style="padding: 5px;"></i>
                                </div>

                                <div id="datas"></div>

                                <div class="row mt-2">
                                    <h5 class="font-size-14 titulo_ia" style="padding-top: 8px;padding-left: 16px;padding-right: 10px;color: rgb(44 53 59 / 98%);font-weight: 600;">
                                        Timezone: 
                                    </h5>
                                    <select id="timezone" class="custom-select" style="height: 30px;font-size: 15px;font-weight: 400;width: 279px;padding-top: 1px !important;border-style: dotted;border-width: 2px;padding-bottom: 0px;" name="timezones">
                                        <option value="America/Sao_Paulo">America/Sao_Paulo GMT-3:00</option>
                                        <option value="America/New_York">America/New_York GMT-5:00</option>
                                        <option value="Europe/London">Europe/London GMT+0:00</option>
                                        <option value="Asia/Tokyo">Asia/Tokyo GMT+9:00</option>
                                    </select>
                                </div>

                                <div class="custom-control custom-checkbox mt-3 mb-2">
                                    <input type="checkbox" class="custom-control-input2" id="customCheck2">
                                    <label class="custom-control-label" for="customCheck2" style="font-weight: 300;font-size: 14px;padding-top: 3px;font-family: system-ui;">
                                        ${this.t('titulo_nome_msg')}
                                    </label>
                                </div>

                                <div class="pl-3">
                                    <input type="text" class="form-control" id="nome_ia" placeholder="${this.t('place_holder_digite_nome')}" style="height: 27px;width: 250px;border-style: dotted;border-width: 2px;font-weight: 400;font-size: 15px;">
                                </div>

                                <div class="custom-control custom-checkbox mt-3 mb-2">
                                    <input type="checkbox" class="custom-control-input2" id="customCheck3">
                                    <label class="custom-control-label" for="customCheck3" style="font-weight: 300;font-size: 14px;padding-top: 3px;font-family: system-ui;">
                                        ${this.t('titulo_nao_responder')}
                                    </label>
                                </div>

                                <select class="custom-select ml-3" id="etiqueta-naoenviar" style="height: 28px;font-size: 15px;font-weight: 400;width: 250px;padding-top: 1px !important;border-style: dotted;border-width: 2px;padding-bottom: 0px;">
                                    <option selected="">${this.t('select_selecione_etiqueta')}</option>
                                </select>

                                <div class="custom-control custom-checkbox mt-3 mb-2">
                                    <input type="checkbox" class="custom-control-input2" id="customCheck33">
                                    <label class="custom-control-label" for="customCheck33" style="font-weight: 300;font-size: 14px;padding-top: 3px;font-family: system-ui;">
                                        ${this.t('titulo_marcar_todos')}
                                    </label>
                                </div>

                                <select class="custom-select ml-3" id="etiqueta-marcartodos" style="height: 28px;font-size: 15px;font-weight: 400;width: 250px;padding-top: 1px !important;border-style: dotted;border-width: 2px;padding-bottom: 0px;">
                                    <option selected="">${this.t('select_selecione_etiqueta')}</option>
                                </select>

                                <div class="custom-control custom-checkbox mt-3 mb-2">
                                    <input type="checkbox" class="custom-control-input2" id="customCheck4">
                                    <label class="custom-control-label" for="customCheck4" style="font-weight: 300;font-size: 14px;padding-top: 3px;font-family: system-ui;">
                                        ${this.t('titulo_aguardar_msg')}
                                        </label>
                                    </div>

                                <select class="custom-select ml-3" id="tempo-aguardar" style="height: 28px;font-size: 15px;font-weight: 400;width: 250px;padding-top: 1px !important;border-style: dotted;border-width: 2px;padding-bottom: 0px;">
                                    ${this.t('select_tempo_aguardar')}
                                </select>

                                <div class="custom-control custom-checkbox mt-3 mb-2">
                                    <input type="checkbox" class="custom-control-input2" id="customCheck5">
                                    <label class="custom-control-label" for="customCheck5" style="font-weight: 300;font-size: 14px;padding-top: 3px;font-family: system-ui;">
                                        ${this.t('titulo_responder_sempre_voz')}
                                    </label>
                                </div>

                                <select class="custom-select ml-3" id="voz-resposta" style="height: 28px;font-size: 15px;font-weight: 400;width: 250px;padding-top: 1px !important;border-style: dotted;border-width: 2px;padding-bottom: 0px;">
                                    ${this.t('select_vozes_ia')}
                                </select>

                                <a href="#" id="voz-personal" class="badge badge-primary mt-2 mb-2 mr-1 tooltipinfo" style="background-color: #008069;">
                                    <i class="mdi mdi-voice pr-2"></i>${this.t('botao_criar_clone')}
                                </a>
                                <a href="#" id="voz-personal-config" class="badge badge-primary mt-2 mb-2 mr-1 tooltipinfo" style="background-color: #008069;">
                                    <i class="mdi mdi-voice pr-2"></i>Configurações voz clone
                                </a>
                                <a href="#" id="deleta-voz" class="badge badge-primary mt-2 mb-2 mr-1 tooltipinfo" style="background-color: rgb(240 101 67 / 44%) !important; border-color: #a9a9a900 !important;">
                                    <i class="mdi mdi-voice pr-2"></i>${this.t('botao_remover_clone')}
                                </a>
                    </div>

                    <div class="col-xl-6">
                        <div class="card" style="height: 500px;">
                            <div class="card-body chatbot-teste qr_conectando" style="display: none;padding-left: 112px;">
                                <div style="height: 200px;">
                                    <div class="demo">
                                        <div class="spinner-grow text-success" style="margin-left: 130px;margin-top: 100px;margin-bottom: 100px;" role="status">
                                            <span class="sr-only">Loading...</span>
                                        </div>
                                    </div>
                                    <button type="button" id="cancelaconexao" class="btn btn-primary btn-block waves-effect waves-light mt-2 mb-2" style="background-color: rgb(240 101 67 / 44%) !important;border-color: #a9a9a900 !important;width: 300px;">
                                        <i class="mdi mdi-close pr-2"></i>${this.t('cancelar')}
                                    </button>
                                </div>
                            </div>

                            <div class="card-body chatbot-teste qr_conectado" style="justify-content: center;align-items: center;display: flex;flex-wrap: wrap;flex-direction: column;display: none;padding-top: 100px;">
                                <div class="swal2-header">
                                    <div class="swal2-icon swal2-success swal2-icon-show" style="display: flex;">
                                        <div class="swal2-success-circular-line-left" style="background-color: rgb(255, 255, 255);"></div>
                                        <span class="swal2-success-line-tip"></span>
                                        <span class="swal2-success-line-long"></span>
                                        <div class="swal2-success-ring"></div>
                                        <div class="swal2-success-fix" style="background-color: rgb(255, 255, 255);"></div>
                                        <div class="swal2-success-circular-line-right" style="background-color: rgb(255, 255, 255);"></div>
                                    </div>
                                    <h2 class="swal2-title titulo_ia" id="swal2-title" style="display: flex;">${this.t('dispositivo_conectado_sus')}</h2>
                                    <div style="padding-left: 15px;padding-top: 0px;">
                                        <h5 class="font-size-14 pt-3 pb-2 pl-1 mb-0 row titulo_ia" style="color: rgb(44 53 59 / 98%);">
                                            ${this.t('titulo_meu_numero')}: 
                                            <div class="pl-2" id="meu-numero" style="font-weight: 600;"></div>
                                        </h5>
                                        <h5 class="font-size-14 pt-3 pb-2 pl-1 mb-0 row titulo_ia" style="color: rgb(44 53 59 / 98%);">
                                            ${this.t('titulo_em_atendimento')}: 
                                            <div class="pl-2" id="meu-status" style="font-weight: 600;"></div>
                                        </h5>
                                    </div>
                                    <button type="button" id="del-dispositivo" class="btn btn-primary btn-block waves-effect waves-light mt-5 mb-2" style="background-color: rgb(240 101 67 / 44%) !important;border-color: #a9a9a900 !important;">
                                        <i class="mdi mdi-close pr-2"></i>${this.t('botao_desconectar_dispo')}
                                    </button>
                                </div>
                            </div>

                            <div class="card-body chatbot-teste qr_desconectado" style="display: block;">
                                <div class="swal2-header pt-5">
                                    <div class="swal2-icon swal2-error swal2-icon-show" style="display: flex;">
                                        <span class="swal2-x-mark">
                                            <span class="swal2-x-mark-line-left"></span>
                                            <span class="swal2-x-mark-line-right"></span>
                                        </span>
                                    </div>
                                    <h2 class="swal2-title titulo_ia" id="swal2-title" style="display: flex;">${this.t('dispositivo_n_conectado_sus')}</h2>
                                    <button type="button" id="adddispositivo" class="btn-block waves-effect waves-light mt-5 mb-2" style="display: inline-block;padding: 10px 24px;font-size: 14px;color: var(--inverse);text-transform: uppercase;white-space: nowrap;border-radius: 3px;box-shadow: none;background-color: #3f9b5fa1;border-color: #a9a9a900;">
                                        ${this.t('botao_conectar_dispo')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;
    },

    /**
     * 创建报告标签页HTML
     */
    createReportsTabHTML() {
        return `
            <div class="tab-pane" id="relatorios" role="tabpanel">
                <div class="row">
                    <div class="col-xl-12">
                        <h5 class="font-size-14 pb-1 pl-1 mb-3 titulo_ia" style="color: rgb(44 53 59 / 98%);">
                            ${this.t('titulo_total_tokens')}
                        </h5>

                        <div class="row mt-3">
                            <div class="col-md-3">
                                <div class="card text-center" style="border: 1px solid #e0e0e0; box-shadow: 0 2px 4px rgba(0,0,0,0.08);">
                                    <div class="card-body" style="padding: 20px;">
                                        <h3 class="text-primary" id="total-messages">0</h3>
                                        <p class="text-muted" style="margin: 0; font-size: 13px;">${this.t('totalenviosanal')}</p>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-3">
                                <div class="card text-center" style="border: 1px solid #e0e0e0; box-shadow: 0 2px 4px rgba(0,0,0,0.08);">
                                    <div class="card-body" style="padding: 20px;">
                                        <h3 class="text-success" id="success-rate">0%</h3>
                                        <p class="text-muted" style="margin: 0; font-size: 13px;">${this.t('enviado12')}</p>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-3">
                                <div class="card text-center" style="border: 1px solid #e0e0e0; box-shadow: 0 2px 4px rgba(0,0,0,0.08);">
                                    <div class="card-body" style="padding: 20px;">
                                        <h3 class="text-info" id="active-conversations">0</h3>
                                        <p class="text-muted" style="margin: 0; font-size: 13px;">${this.t('ultimosanal')}</p>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-3">
                                <div class="card text-center" style="border: 1px solid #e0e0e0; box-shadow: 0 2px 4px rgba(0,0,0,0.08);">
                                    <div class="card-body" style="padding: 20px;">
                                        <h3 class="text-warning" id="response-time">0s</h3>
                                        <p class="text-muted" style="margin: 0; font-size: 13px;">${this.t('enviosdiaanal')}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="row mt-4">
                            <div class="col-12">
                                <div class="card" style="border: 1px solid #e0e0e0; box-shadow: 0 2px 4px rgba(0,0,0,0.08);">
                                    <div class="card-body">
                                        <h5 class="card-title">${this.t('ultimosanal')}</h5>
                                        <div class="table-responsive">
                                            <table class="table table-striped">
                                                <thead>
                                                    <tr>
                                                        ${this.t('titulos_ia_relatorios_')}
                                                    </tr>
                                                </thead>
                                                <tbody id="conversations-table">
                                                    <tr>
                                                        <td colspan="6" class="text-center">${this.t('deve_primeiro')}</td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;
    },

    /**
     * 添加问题输入框
     */
    addQuestionInput(question = '', answer = '', id = null) {
        const questionId = id || this.generateRandomId();
        const html = `
            <div id="questao-${questionId}" class="questao" style="background-color: #f8f8f8;padding-bottom: 33px; border-radius: 8px;">
                <h5 class="text-muted font-size-13 mt-4 pt-1 pl-2 mb-0">${this.t('pergunta')}</h5>
                <textarea id="pergunta-${questionId}" class="form-control mt-1 ml-2 pergunta" maxlength="65000" rows="3" 
                    placeholder="${this.t('placeholder_pergunta_exemplo')}" 
                    style="margin-top: 0px; margin-bottom: 0px; height: 75px; background-color: rgb(248, 250, 255); border-style: dotted;border-width: 3px;color: #2c353b;font-size: smaller;font-weight: 400;width: 705px;">${question}</textarea>
                <h5 class="text-muted font-size-13 pt-2 pl-2 mb-0">${this.t('resposta')}</h5>
                <textarea id="resposta-${questionId}" class="form-control mt-1 ml-2 resposta" maxlength="65000" rows="3" 
                    placeholder="${this.t('placeholder_resposta_exemplo')}" 
                    style="margin-top: 0px; margin-bottom: 0px; height: 75px; background-color: rgb(248, 250, 255); border-style: dotted;border-width: 3px;color: #2c353b;font-size: smaller;font-weight: 400;width: 705px;">${answer}</textarea>
                <span class="badge badge-soft-danger mt-2" id="remove-${questionId}" style="float: right;color: rgb(240 101 67 / 44%);margin-right: 10px; cursor: pointer;">
                    <i class="mdi mdi-delete-circle-outline"></i> ${this.t('botao_remover')}
                </span>
            </div>`;
        
        $('#exemplos').append(html);
    },

    /**
     * 打开模态窗口
     */
    async open() {
        // 移除已存在的模态窗口
        $('#minha_ia').remove();
        
        // 创建并显示新的模态窗口
        $('body').append(this.createModalHTML());
        
        // 绑定事件
        this.bindEvents();
        
        // 加载数据
        await this.loadData();
    },

    /**
     * 绑定事件
     */
    bindEvents() {
        // 关闭按钮
        $('#btn-close-ia').on('click', () => {
            $('#minha_ia').remove();
        });

        // 添加问题
        $('#add-exemplo').on('click', () => {
            this.addQuestionInput();
        });

        // 删除问题
        $(document).on('click', '[id^="remove-"]', function() {
            const id = $(this).attr('id').replace('remove-', '');
            $(`#questao-${id}`).fadeOut();
            setTimeout(() => {
                $(`#questao-${id}`).remove();
            }, 200);
        });

        // ========== SiliconFlow API 配置事件 ==========

        // 切换使用 SiliconFlow API（旧版，保持兼容）
        $('#useSiliconFlowAPI').on('change', function() {
            const isChecked = $(this).is(':checked');
            if (isChecked) {
                $('#siliconflow-config').slideDown();
                localStorage.setItem('use_siliconflow_api', 'true');
            } else {
                $('#siliconflow-config').slideUp();
                localStorage.setItem('use_siliconflow_api', 'false');
            }
        });

        // 保存 SiliconFlow 配置
        $('#save-siliconflow-config').on('click', () => {
            const apiKey = $('#siliconflow_api_key').val().trim();
            const model = $('#siliconflow_model').val();

            if (!apiKey) {
                this.showNotification('请输入 API Key', 'error');
                return;
            }

            // 保存到 localStorage
            localStorage.setItem('siliconflow_api_key', apiKey);
            localStorage.setItem('siliconflow_model', model);

            // 更新 SiliconFlowAPI 对象
            if (typeof SiliconFlowAPI !== 'undefined') {
                SiliconFlowAPI.setApiKey(apiKey);
            }

            this.showNotification('✅ API 配置已保存', 'success');
        });

        // 测试 SiliconFlow API 连接
        $('#test-siliconflow-api').on('click', async () => {
            const apiKey = $('#siliconflow_api_key').val().trim();
            const model = $('#siliconflow_model').val();

            if (!apiKey) {
                this.showNotification('请先输入 API Key', 'error');
                return;
            }

            // 显示加载状态
            const $btn = $('#test-siliconflow-api');
            const originalText = $btn.html();
            $btn.prop('disabled', true).html('<i class="mdi mdi-loading mdi-spin mr-1"></i>测试中...');

            try {
                // 临时设置 API Key
                if (typeof SiliconFlowAPI !== 'undefined') {
                    SiliconFlowAPI.setApiKey(apiKey);

                    // 测试连接
                    const response = await SiliconFlowAPI.ask('你好，请回复"测试成功"', {
                        model: model,
                        max_tokens: 50
                    });

                    // 显示成功结果
                    $('#api-test-result')
                        .removeClass('alert-danger')
                        .addClass('alert alert-success')
                        .html(`<i class="mdi mdi-check-circle mr-2"></i><strong>连接成功！</strong><br>AI 回复: ${response}`)
                        .slideDown();

                    this.showNotification('✅ API 连接测试成功', 'success');
                } else {
                    throw new Error('SiliconFlowAPI 未加载');
                }
            } catch (error) {
                console.error('API 测试失败:', error);

                // 显示错误结果
                $('#api-test-result')
                    .removeClass('alert-success')
                    .addClass('alert alert-danger')
                    .html(`<i class="mdi mdi-alert-circle mr-2"></i><strong>连接失败</strong><br>${error.message}`)
                    .slideDown();

                this.showNotification('❌ API 连接测试失败: ' + error.message, 'error');
            } finally {
                // 恢复按钮状态
                $btn.prop('disabled', false).html(originalText);
            }
        });

        // 保存训练数据
        $('#btn-salva').on('click', async () => {
            await this.saveTrainingData();
        });

        // 导出训练数据
        $('#exportar_ia').on('click', () => {
            this.exportTrainingData();
        });

        // 导入训练数据
        $('#importar_ia').on('click', () => {
            $('#selecionadorArquivo').click();
        });

        $('#selecionadorArquivo').on('change', (e) => {
            this.importTrainingData(e.target.files[0]);
        });

        // 保存选项
        $('#save-options-btn').on('click', async () => {
            await this.saveOptions();
        });

        // 工作时间开关
        $('#working-hours-switch').on('change', function() {
            if ($(this).is(':checked')) {
                $('#working-hours-config').show();
            } else {
                $('#working-hours-config').hide();
            }
        });

        // 聊天测试功能
        $('#envia_msg_teste').on('click', () => {
            this.sendTestMessage();
        });

        // 回车键发送消息
        $('#msg-teste').on('keypress', (e) => {
            if (e.which === 13 && !e.shiftKey) {
                e.preventDefault();
                this.sendTestMessage();
            }
        });

        // 标签页切换事件
        $('#treinamento_item').on('click', () => {
            this.switchTab('treinamento');
        });

        $('#opcoes_item').on('click', () => {
            this.switchTab('opcoes');
        });

        $('#relatorios_item').on('click', () => {
            this.switchTab('relatorios');
        });
        
        // 初始化UI扩展功能
        if (typeof AIAssistantUIExtensions !== 'undefined') {
            AIAssistantUIExtensions.init();
        }
    },

    /**
     * 加载数据
     */
    async loadData() {
        // 加载系统提示词
        const systemPrompt = await AIAssistantStorage.getSystemPrompt();
        $('#sistema').val(systemPrompt);

        // 加载训练数据
        const trainingData = await AIAssistantStorage.getTrainingData();
        $('#exemplos').empty();

        for (let i = 0; i < trainingData.length; i += 2) {
            if (trainingData[i].role === 'user' && trainingData[i + 1]?.role === 'assistant') {
                this.addQuestionInput(
                    trainingData[i].content,
                    trainingData[i + 1].content,
                    `questao-${trainingData[i].id}`
                );
            }
        }

        // 加载 SiliconFlow API 配置
        const useSiliconFlow = localStorage.getItem('use_siliconflow_api') === 'true';
        const apiKey = localStorage.getItem('siliconflow_api_key') || '';
        const model = localStorage.getItem('siliconflow_model') || 'Qwen/Qwen2.5-7B-Instruct';

        $('#useSiliconFlowAPI').prop('checked', useSiliconFlow);
        $('#siliconflow_api_key').val(apiKey);
        $('#siliconflow_model').val(model);

        if (useSiliconFlow) {
            $('#siliconflow-config').show();
        }

        // 加载选项
        const settings = await AIAssistantStorage.getSettings();
        $('#enable-ai-switch').prop('checked', settings.enabled);
        $('#response-delay').val(settings.responseDelay);
        $('#working-hours-switch').prop('checked', settings.workingHours.enabled);
        $('#working-start').val(settings.workingHours.start);
        $('#working-end').val(settings.workingHours.end);

        if (settings.workingHours.enabled) {
            $('#working-hours-config').show();
        }

        // 加载统计
        await this.loadStats();
    },

    /**
     * 加载统计数据
     */
    async loadStats() {
        const stats = await AIAssistantStorage.getStats();
        $('#enviototalhoje').text(stats.todayCount);
        $('#enviototalprivado').text(stats.privateCount);
        $('#enviototalagendados').text(stats.groupCount);

        const trainingStats = await AIAssistantCore.getTrainingStats();
        $('#training-pairs-count').text(trainingStats.pairs);

        const enabled = await AIAssistantStorage.isEnabled();
        $('#ai-status').removeClass('badge-secondary badge-success')
            .addClass(enabled ? 'badge-success' : 'badge-secondary')
            .text(enabled ? 'Ativado' : 'Desativado');
    },

    /**
     * 保存训练数据
     */
    async saveTrainingData() {
        const systemPrompt = $('#sistema').val().trim();
        
        // 验证系统指令
        if (!systemPrompt) {
            alertify.warning(this.t('aviso_sistema_vazio') || 'Por favor, insira uma instrução de sistema');
            $('#sistema').focus();
            return;
        }
        
        if (systemPrompt.length < 10) {
            alertify.warning('A instrução de sistema deve ter pelo menos 10 caracteres');
            $('#sistema').focus();
            return;
        }

        const trainingData = [];
        let validPairs = 0;
        let emptyPairs = 0;
        
        $('.questao').each(function() {
            const question = $(this).find('.pergunta').val().trim();
            const answer = $(this).find('.resposta').val().trim();
            
            // 只保存非空的问答对
            if (question && answer) {
                validPairs++;
                const id = Date.now() + Math.random();
                trainingData.push({
                    id: id,
                    role: 'user',
                    content: question
                });
                trainingData.push({
                    id: id + 1,
                    role: 'assistant',
                    content: answer
                });
            } else if (question || answer) {
                emptyPairs++;
            }
        });
        
        // 验证至少有一个问答对
        if (validPairs === 0) {
            alertify.warning('Por favor, adicione pelo menos um par de pergunta-resposta válido');
            return;
        }
        
        // 提示不完整的问答对
        if (emptyPairs > 0) {
            const confirmMsg = `Existem ${emptyPairs} pares incompletos que serão ignorados. Deseja continuar?`;
            if (!confirm(confirmMsg)) {
                return;
            }
        }

        try {
            await AIAssistantStorage.saveSystemPrompt(systemPrompt);
            await AIAssistantStorage.saveTrainingData(trainingData);
            
            alertify.success(`Treinamento salvo com sucesso! (${validPairs} pares de Q&A)`);
            await this.loadStats();
        } catch (error) {
            console.error('Failed to save training data:', error);
            alertify.error('Erro ao salvar treinamento: ' + error.message);
        }
    },

    /**
     * 保存选项
     */
    async saveOptions() {
        const settings = {
            enabled: $('#enable-ai-switch').is(':checked'),
            responseDelay: parseInt($('#response-delay').val()),
            workingHours: {
                enabled: $('#working-hours-switch').is(':checked'),
                start: $('#working-start').val(),
                end: $('#working-end').val()
            }
        };

        await AIAssistantStorage.updateSettings(settings);
        alertify.success('Opções salvas com sucesso!');
        await this.loadStats();
    },

    /**
     * 导出训练数据
     */
    exportTrainingData() {
        try {
            const trainingData = this.collectTrainingData();
            if (trainingData.length === 0) {
                alertify.warning('Nenhum dado de treinamento para exportar');
                return;
            }
            
            const filename = `ai-assistant-backup-${new Date().toISOString().split('T')[0]}.json`;
            this.downloadFile(JSON.stringify(trainingData, null, 2), filename);
            alertify.success('Dados exportados com sucesso!');
        } catch (error) {
            console.error('Error exporting training data:', error);
            alertify.error('Erro ao exportar dados');
        }
    },

    /**
     * 导入训练数据
     */
    importTrainingData(file) {
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                this.loadImportedData(data);
                alertify.success('Dados importados com sucesso!');
            } catch (error) {
                console.error('Error parsing imported file:', error);
                alertify.error('Erro ao processar arquivo JSON');
            }
        };
        reader.onerror = () => {
            alertify.error('Erro ao ler arquivo');
        };
        reader.readAsText(file);
    },

    /**
     * 加载导入的数据
     */
    loadImportedData(data) {
        if (!Array.isArray(data)) {
            alertify.error('Formato de arquivo inválido');
            return;
        }

        // 清空现有数据
        $('#exemplos').empty();
        $('#sistema').val('');

        // 加载数据
        data.forEach(item => {
            if (item.role === 'system') {
                $('#sistema').val(item.content);
            } else if (item.role === 'user') {
                // 查找对应的回答
                const currentIndex = data.indexOf(item);
                const nextItem = data[currentIndex + 1];
                if (nextItem && nextItem.role === 'assistant') {
                    this.addQuestionInput(item.content, nextItem.content);
                }
            }
        });
    },

    /**
     * 发送测试消息
     */
    async sendTestMessage() {
        const messageInput = document.getElementById('msg-teste');
        const message = messageInput.textContent || messageInput.innerText;

        if (!message || !message.trim()) {
            alertify.warning('Digite uma mensagem para testar');
            return;
        }

        // 隐藏欢迎消息
        const welcomeMsg = document.getElementById('welcome-message');
        if (welcomeMsg) {
            welcomeMsg.style.display = 'none';
        }

        // 添加用户消息到聊天区域
        this.addMessageToChat(message, 'user');

        // 清空输入框
        messageInput.textContent = '';
        messageInput.innerText = '';

        // 显示加载状态
        const loadingMsg = this.addMessageToChat('⏳ AI está pensando...', 'assistant');
        loadingMsg.id = 'loading-message';
        
        try {
            // 检查是否配置了 SiliconFlow API
            const useSiliconFlow = localStorage.getItem('use_siliconflow_api') === 'true';

            let replyText = '';

            if (useSiliconFlow) {
                // 使用 SiliconFlow API
                const apiKey = SiliconFlowAPI.getApiKey();
                if (!apiKey) {
                    throw new Error('请先配置 SiliconFlow API Key\n\n在控制台执行：\nlocalStorage.setItem(\'siliconflow_api_key\', \'sk-...\');\nlocation.reload();');
                }

                // 构建消息数组，包含系统提示词和问答示例
                const messages = [];

                // 1. 添加系统提示词
                const systemPrompt = $('#sistema').val();
                if (systemPrompt && systemPrompt.trim()) {
                    messages.push({
                        role: 'system',
                        content: systemPrompt.trim()
                    });
                }

                // 2. 添加问答示例作为上下文
                const examples = this.getTrainingExamples();
                if (examples && examples.length > 0) {
                    // 只添加前3个示例，避免上下文过长
                    const limitedExamples = examples.slice(0, 3);
                    limitedExamples.forEach(example => {
                        if (example.pergunta && example.resposta) {
                            messages.push({
                                role: 'user',
                                content: example.pergunta
                            });
                            messages.push({
                                role: 'assistant',
                                content: example.resposta
                            });
                        }
                    });
                }

                // 3. 添加当前用户消息
                messages.push({
                    role: 'user',
                    content: message
                });

                console.log('📤 发送到 SiliconFlow API 的消息:', messages);

                replyText = await SiliconFlowAPI.chat(messages, {
                    model: localStorage.getItem('siliconflow_model') || 'Qwen/Qwen2.5-7B-Instruct',
                    temperature: 0.7,
                    max_tokens: 2000
                });
            } else {
                // 使用原有的 API（兼容旧版本）
                const userId = AIAssistantCore.getUserId();
                let licenseId = AIAssistantCore.getLicenseId();

                // 如果没有许可证ID，使用测试许可证
                if (!licenseId) {
                    licenseId = 'DEV-FREE-LICENSE-KEY-001'; // 测试用许可证
                    console.warn('使用测试许可证ID:', licenseId);
                }

                if (!userId) {
                    throw new Error('User ID not found');
                }

                const response = await AIAssistantAPI.testQuestion(userId, message, licenseId);

                // 处理响应数据
                if (typeof response === 'string') {
                    replyText = response;
                } else if (response && typeof response === 'object') {
                    // 尝试从对象中提取文本
                    replyText = response.reply || response.text || response.message || response.content || JSON.stringify(response, null, 2);
                } else {
                    replyText = '收到未知格式的响应';
                }
            }

            // 移除加载消息
            const loadingElement = document.getElementById('loading-message');
            if (loadingElement) {
                loadingElement.remove();
            }

            // 显示真实回复
            this.addMessageToChat(replyText, 'assistant');
        } catch (error) {
            console.error('AI test failed:', error);
            
            // 移除加载消息
            const loadingElement = document.getElementById('loading-message');
            if (loadingElement) {
                loadingElement.remove();
            }
            
            // 显示错误消息
            this.addMessageToChat('❌ Erro ao processar: ' + error.message, 'assistant');
        }
    },

    /**
     * 添加消息到聊天区域
     */
    addMessageToChat(message, sender) {
        const chatBody = document.getElementById('corpo-chat');
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message-item';

        const isUser = sender === 'user';
        const messageClass = isUser ? 'user-message' : 'assistant-message';
        const alignment = isUser ? 'flex-end' : 'flex-start';

        // 将换行符转换为 <br> 标签
        const formattedMessage = message.replace(/\n/g, '<br>');

        messageDiv.innerHTML = `
            <div style="display: flex; justify-content: ${alignment}; margin-bottom: 10px;">
                <div class="${messageClass}" style="
                    max-width: 70%;
                    padding: 10px 15px;
                    border-radius: 18px;
                    background-color: ${isUser ? '#dcf8c6' : '#ffffff'};
                    box-shadow: 0 1px 2px rgba(0,0,0,0.1);
                    word-wrap: break-word;
                    white-space: pre-wrap;
                ">
                    ${formattedMessage}
                </div>
            </div>
        `;

        chatBody.appendChild(messageDiv);
        chatBody.scrollTop = chatBody.scrollHeight;

        // 返回元素以便后续操作（如删除加载消息）
        return messageDiv;
    },

    /**
     * 生成AI回复（模拟）
     */
    generateAIResponse(userMessage) {
        // 这里可以集成真实的AI API
        // 目前返回一个模拟回复
        const responses = [
            "Obrigado pela sua mensagem! Como posso ajudá-lo?",
            "Entendi sua pergunta. Deixe-me pensar sobre isso...",
            "Essa é uma excelente pergunta! Vou verificar as informações para você.",
            "Posso ajudá-lo com isso. Aqui está o que posso dizer...",
            "Interessante! Deixe-me fornecer uma resposta detalhada."
        ];
        
        return responses[Math.floor(Math.random() * responses.length)];
    },

    /**
     * 切换标签页
     */
    switchTab(tabName) {
        // 移除所有标签页的 active 类
        $('.nav-link').removeClass('active');
        $('.tab-pane').removeClass('active');
        
        // 添加当前标签页的 active 类
        $(`#${tabName}_item`).addClass('active');
        $(`#${tabName}`).addClass('active');
        
        // 根据标签页加载相应内容
        switch(tabName) {
            case 'treinamento':
                this.loadTrainingData();
                break;
            case 'opcoes':
                this.loadOptionsData();
                break;
            case 'relatorios':
                this.loadReportsData();
                break;
        }
    },

    /**
     * 加载训练数据
     */
    loadTrainingData() {
        // 训练数据已经在页面加载时处理
        console.log('Loading training data...');
    },

    /**
     * 加载选项数据
     */
    loadOptionsData() {
        console.log('Loading options data...');
        // 这里可以加载选项相关的数据
    },

    /**
     * 加载报告数据
     */
    async loadReportsData() {
        console.log('Loading reports data...');

        // 调用UI扩展中的实现
        if (typeof AIAssistantUIExtensions !== 'undefined' && AIAssistantUIExtensions.loadReportsData) {
            await AIAssistantUIExtensions.loadReportsData();
        } else {
            // 备用实现
            try {
                const stats = await AIAssistantStorage.getStats();
                $('#total-messages').text(stats.todayCount);
                $('#active-conversations').text(stats.privateCount + stats.groupCount);
            } catch (error) {
                console.error('Failed to load reports data:', error);
            }
        }
    },

    /**
     * 显示通知消息
     */
    showNotification(message, type = 'info') {
        if (typeof alertify !== 'undefined') {
            switch (type) {
                case 'success':
                    alertify.success(message);
                    break;
                case 'error':
                    alertify.error(message);
                    break;
                case 'warning':
                    alertify.warning(message);
                    break;
                default:
                    alertify.message(message);
            }
        } else {
            console.log(`[${type.toUpperCase()}] ${message}`);
        }
    }
};

// 导出到全局作用域（浏览器环境）
if (typeof window !== 'undefined') {
    window.AIAssistantUI = AIAssistantUI;
}

// 同时支持 Node.js 环境（用于测试）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIAssistantUI;
}

