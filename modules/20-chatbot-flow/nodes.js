/**
 * Chatbot Flow Module - Node Definitions
 * 节点定义和HTML生成
 */

class ChatbotFlowNodes {
    constructor(editor) {
        this.editor = editor;
    }

    /**
     * 添加节点到编辑器
     * @param {string} type - 节点类型
     * @param {number} posX - X坐标
     * @param {number} posY - Y坐标
     */
    addNode(type, posX, posY) {
        // 转换坐标（考虑缩放和滚动）
        const x = this.transformX(posX);
        const y = this.transformY(posY);

        switch (type) {
            // 基础节点
            case 'start':
                this.addStartNode(x, y);
                break;
            case 'funnel':
                this.addFunnelNode(x, y);
                break;
            case 'message':
                this.addMessageNode(x, y);
                break;
            case 'trigger':
                this.addTriggerNode(x, y);
                break;
            case 'capture':
                this.addCaptureNode(x, y);
                break;
            case 'response':
                this.addResponseNode(x, y);
                break;
            case 'buttonresponse':
                this.addButtonResponseNode(x, y);
                break;
            case 'listresponse':
                this.addListResponseNode(x, y);
                break;
            case 'savedmessage':
                this.addSavedMessageNode(x, y);
                break;
            case 'webhook':
                this.addWebhookNode(x, y);
                break;
            // 高级节点
            case 'groupactions':
                this.addGroupActionsNode(x, y);
                break;
            case 'grouplistactions':
                this.addGroupListActionsNode(x, y);
                break;
            case 'labels':
                this.addLabelsNode(x, y);
                break;
            case 'react':
                this.addReactNode(x, y);
                break;
            case 'pin':
                this.addPinNode(x, y);
                break;
            case 'archive':
                this.addArchiveNode(x, y);
                break;
            default:
                console.warn('[ChatbotFlow] Unknown node type:', type);
        }
    }

    /**
     * 添加开始节点
     */
    addStartNode(x, y) {
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-play"></i> ${getChatbotFlowText('nodeStart')}
                </div>
                <div class="box">
                    <p class="mb-2">${getChatbotFlowText('nodeStartDesc')}</p>
                    <select df-starttype>
                        <option value="contacts">${getChatbotFlowText('selectContacts')}</option>
                        <option value="noncontacts">${getChatbotFlowText('selectNonContacts')}</option>
                        <option value="all">${getChatbotFlowText('selectAll')}</option>
                    </select>
                </div>
            </div>
        `;

        this.editor.addNode('start', 0, 1, x, y, 'start', {}, html);
    }

    /**
     * 添加消息触发器节点
     */
    addTriggerNode(x, y) {
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-message-alert"></i> ${getChatbotFlowText('nodeTrigger')}
                </div>
                <div class="box">
                    <p class="mb-2">${getChatbotFlowText('nodeTriggerDesc')}</p>
                    <select df-matchtype>
                        <option value="contains">${getChatbotFlowText('matchContains')}</option>
                        <option value="equals">${getChatbotFlowText('matchEquals')}</option>
                        <option value="startswith">${getChatbotFlowText('matchStartsWith')}</option>
                        <option value="endswith">${getChatbotFlowText('matchEndsWith')}</option>
                        <option value="regex">${getChatbotFlowText('matchRegex')}</option>
                    </select>
                    <input type="text" class="mt-2" placeholder="${getChatbotFlowText('placeholderKeyword')}" df-keyword>
                    <div class="mt-2">
                        <label style="font-size:0.8rem;">
                            <input type="checkbox" df-ignorecase checked> ${getChatbotFlowText('ignoreCase')}
                        </label>
                    </div>
                </div>
            </div>
        `;

        this.editor.addNode('trigger', 1, 1, x, y, 'trigger', { 
            matchtype: 'contains', 
            keyword: '', 
            ignorecase: true 
        }, html);
    }

    /**
     * 添加消息节点
     */
    addMessageNode(x, y) {
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-message-plus"></i> ${getChatbotFlowText('nodeMessage')}
                </div>
                <div class="box">
                    <p class="mb-2">${getChatbotFlowText('nodeMessageDesc')}</p>
                    <input type="text" placeholder="${getChatbotFlowText('placeholderMessage')}" df-message>
                    <p class="mt-2 mb-2" style="font-size:0.8rem">${getChatbotFlowText('examples')}</p>
                    <p style="font-size:0.7rem">${getChatbotFlowText('example1')}</p>
                    <p style="font-size:0.7rem">${getChatbotFlowText('example2')}</p>
                </div>
            </div>
        `;

        this.editor.addNode('message', 0, 1, x, y, 'message', {}, html);
    }

    /**
     * 添加响应节点
     */
    addResponseNode(x, y) {
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-message-reply-text"></i> ${getChatbotFlowText('nodeResponse')}
                </div>
                <div class="box">
                    <textarea placeholder="${getChatbotFlowText('placeholderMessage')}" df-template></textarea>
                </div>
            </div>
        `;

        this.editor.addNode('response', 1, 0, x, y, 'response', { template: '' }, html);
    }

    /**
     * 添加数据捕获节点
     */
    addCaptureNode(x, y) {
        const randomId = Math.random().toString(36).substr(2, 11).toUpperCase();
        
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-database-plus"></i> ${getChatbotFlowText('nodeCapture')}
                </div>
                <div class="box">
                    <textarea placeholder="${getChatbotFlowText('placeholderMessage')}" df-msgcaptura></textarea>
                    <p class="mt-2 mb-2" style="font-size:0.8rem"><strong>${getChatbotFlowText('saveAs')}</strong></p>
                    <select id="${randomId}" df-acaosalvar>
                        <option value="">${getChatbotFlowText('selectMessage')}</option>
                        <option value="nome">${getChatbotFlowText('saveName')}</option>
                        <option value="email">${getChatbotFlowText('saveEmail')}</option>
                        <option value="endereco">${getChatbotFlowText('saveAddress')}</option>
                        <option value="valor1">${getChatbotFlowText('saveValue1')}</option>
                        <option value="valor2">${getChatbotFlowText('saveValue2')}</option>
                    </select>
                </div>
            </div>
        `;

        this.editor.addNode('capture', 1, 1, x, y, 'capture', { 
            msgcaptura: '', 
            acaosalvar: '', 
            msgerrada: '' 
        }, html);
    }

    /**
     * 添加选项列表节点
     */
    addOptionsNode(x, y) {
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-format-list-bulleted"></i> ${getChatbotFlowText('nodeOptions')}
                </div>
                <div class="box">
                    <p class="mb-2">消息文本：</p>
                    <textarea placeholder="${getChatbotFlowText('placeholderMessage')}" df-optionsmsg></textarea>
                    <p class="mt-2 mb-2">选项：</p>
                    <div class="options-container">
                        <input type="text" placeholder="${getChatbotFlowText('placeholderOption')} 1" df-option1>
                        <input type="text" placeholder="${getChatbotFlowText('placeholderOption')} 2" df-option2>
                        <input type="text" placeholder="${getChatbotFlowText('placeholderOption')} 3" df-option3>
                    </div>
                </div>
            </div>
        `;

        this.editor.addNode('options', 1, 3, x, y, 'options', { 
            optionsmsg: '', 
            option1: '', 
            option2: '', 
            option3: '' 
        }, html);
    }

    /**
     * 添加 Webhook 节点
     */
    addWebhookNode(x, y) {
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-webhook"></i> ${getChatbotFlowText('nodeWebhook')}
                </div>
                <div class="box">
                    <p class="mb-2">${getChatbotFlowText('nodeWebhookDesc')}</p>
                    <input type="text" placeholder="${getChatbotFlowText('placeholderUrl')}" df-url>
                </div>
            </div>
        `;

        this.editor.addNode('webhook', 1, 0, x, y, 'webhook', { url: '' }, html);
    }

    /**
     * 添加已保存消息节点
     */
    addSavedMessageNode(x, y) {
        const randomId = Math.random().toString(36).substr(2, 11).toUpperCase();
        
        // 获取已保存的消息列表
        const savedMessages = window.chatbotFlowStorage?.getSavedMessages() || [];
        
        let optionsHtml = `<option value="">${getChatbotFlowText('selectMessage')}</option>`;
        savedMessages.forEach(msg => {
            optionsHtml += `<option value="${msg.name}">${msg.name}</option>`;
        });

        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-message-text"></i> ${getChatbotFlowText('nodeSavedMessage')}
                </div>
                <div class="box">
                    <p class="mb-2">${getChatbotFlowText('selectMessage')}</p>
                    <select class="selectizedopapai" id="${randomId}" df-msgsalva>
                        ${optionsHtml}
                    </select>
                </div>
            </div>
        `;

        this.editor.addNode('savedmessage', 1, 0, x, y, 'savedmessage', { msgsalva: '' }, html);

        // 初始化 selectize（如果可用）
        setTimeout(() => {
            const select = document.getElementById(randomId);
            if (select && typeof $ !== 'undefined' && $.fn.selectize) {
                $(select).selectize();
            }
        }, 100);
    }

    /**
     * 添加漏斗节点
     */
    addFunnelNode(x, y) {
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-filter"></i> ${getChatbotFlowText('nodeFunnel')}
                </div>
                <div class="box">
                    <p class="mb-2">输入此漏斗的名称</p>
                    <input type="text" placeholder="Funil de vendas" df-funnelname>
                </div>
            </div>
        `;

        this.editor.addNode('funnel', 1, 1, x, y, 'funnel', { funnelname: '' }, html);
    }

    /**
     * 添加按钮响应节点
     */
    addButtonResponseNode(x, y) {
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-message-settings"></i> ${getChatbotFlowText('nodeButtonResponse')}
                </div>
                <div class="box">
                    <p class="mb-2">消息内容:</p>
                    <textarea placeholder="${getChatbotFlowText('placeholderMessage')}" df-buttonmsg></textarea>
                    <p class="mt-2 mb-2">按钮 (最多3个):</p>
                    <input type="text" placeholder="按钮 1" df-button1>
                    <input type="text" placeholder="按钮 2" df-button2>
                    <input type="text" placeholder="按钮 3" df-button3>
                    <p class="mt-2" style="font-size:0.7rem"><strong>注意:</strong> 每条消息最多3个按钮</p>
                </div>
            </div>
        `;

        this.editor.addNode('buttonresponse', 1, 3, x, y, 'buttonresponse', { 
            buttonmsg: '', 
            button1: '', 
            button2: '', 
            button3: '' 
        }, html);
    }

    /**
     * 添加列表响应节点
     */
    addListResponseNode(x, y) {
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-format-list-bulleted-square"></i> ${getChatbotFlowText('nodeListResponse')}
                </div>
                <div class="box">
                    <p class="mb-2">列表消息内容:</p>
                    <textarea placeholder="${getChatbotFlowText('placeholderMessage')}" df-listmsg></textarea>
                    <p class="mt-2 mb-2">选项列表:</p>
                    <input type="text" placeholder="选项 1" df-listoption1>
                    <input type="text" placeholder="选项 2" df-listoption2>
                    <input type="text" placeholder="选项 3" df-listoption3>
                </div>
            </div>
        `;

        this.editor.addNode('listresponse', 1, 3, x, y, 'listresponse', { 
            listmsg: '', 
            listoption1: '', 
            listoption2: '', 
            listoption3: '' 
        }, html);
    }

    /**
     * 添加群组操作节点
     */
    addGroupActionsNode(x, y) {
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-credit-card-plus-outline"></i> ${getChatbotFlowText('nodeGroupActions')}
                </div>
                <div class="box">
                    <p class="mb-2">选择群组:</p>
                    <input type="text" placeholder="输入群组名称或ID" df-groupid>
                    <p class="mt-2 mb-2">选择操作:</p>
                    <select df-groupaction>
                        <option value="">选择操作</option>
                        <option value="join">加入群组</option>
                        <option value="leave">退出群组</option>
                        <option value="sendmsg">发送消息到群组</option>
                        <option value="sendprivate">发送私信给成员</option>
                    </select>
                </div>
            </div>
        `;

        this.editor.addNode('groupactions', 1, 1, x, y, 'groupactions', { 
            groupid: '', 
            groupaction: '' 
        }, html);
    }

    /**
     * 添加群组列表操作节点
     */
    addGroupListActionsNode(x, y) {
        const randomId = Math.random().toString(36).substr(2, 11).toUpperCase();
        
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-newspaper-variant-multiple"></i> ${getChatbotFlowText('nodeGroupListActions')}
                </div>
                <div class="box">
                    <p class="mb-2">选择群组列表:</p>
                    <select id="${randomId}" df-grouplist>
                        <option value="">选择群组列表</option>
                    </select>
                    <p class="mt-2 mb-2">选择操作:</p>
                    <select df-listaction>
                        <option value="">选择操作</option>
                        <option value="joined">有人加入时</option>
                        <option value="left">有人退出时</option>
                    </select>
                    <p class="mt-2 mb-2">执行动作:</p>
                    <select df-reaction>
                        <option value="">选择动作</option>
                        <option value="msggroup">发消息到群</option>
                        <option value="msgprivate">发私信给用户</option>
                    </select>
                </div>
            </div>
        `;

        this.editor.addNode('grouplistactions', 1, 1, x, y, 'grouplistactions', { 
            grouplist: '', 
            listaction: '', 
            reaction: '' 
        }, html);
    }

    /**
     * 添加标签管理节点
     */
    addLabelsNode(x, y) {
        const randomId = Math.random().toString(36).substr(2, 11).toUpperCase();
        
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-label-outline"></i> ${getChatbotFlowText('nodeLabels')}
                </div>
                <div class="box">
                    <p class="mb-2">选择标签:</p>
                    <select id="${randomId}" df-labelid>
                        <option value="">选择标签</option>
                    </select>
                    <p class="mt-2 mb-2">选择操作:</p>
                    <select df-labelaction>
                        <option value="">选择操作</option>
                        <option value="add">添加标签</option>
                        <option value="remove">删除标签</option>
                    </select>
                </div>
            </div>
        `;

        this.editor.addNode('labels', 1, 1, x, y, 'labels', { 
            labelid: '', 
            labelaction: '' 
        }, html);
    }

    /**
     * 添加消息反应节点
     */
    addReactNode(x, y) {
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-sticker-emoji"></i> ${getChatbotFlowText('nodeReact')}
                </div>
                <div class="box">
                    <p class="mb-2">选择表情反应:</p>
                    <select df-reaction>
                        <option value="">选择表情</option>
                        <option value="👍">👍 赞</option>
                        <option value="❤️">❤️ 爱心</option>
                        <option value="😂">😂 笑哭</option>
                        <option value="😮">😮 惊讶</option>
                        <option value="😢">😢 哭泣</option>
                        <option value="🙏">🙏 祈祷</option>
                    </select>
                </div>
            </div>
        `;

        this.editor.addNode('react', 1, 1, x, y, 'react', { reaction: '' }, html);
    }

    /**
     * 添加固定对话节点
     */
    addPinNode(x, y) {
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-pin-outline"></i> ${getChatbotFlowText('nodePin')}
                </div>
                <div class="box">
                    <p class="mb-2">固定操作:</p>
                    <select df-pinaction>
                        <option value="pin">固定对话</option>
                        <option value="unpin">取消固定</option>
                    </select>
                </div>
            </div>
        `;

        this.editor.addNode('pin', 1, 1, x, y, 'pin', { pinaction: 'pin' }, html);
    }

    /**
     * 添加归档对话节点
     */
    addArchiveNode(x, y) {
        const html = `
            <div>
                <div class="title-box">
                    <i class="mdi mdi-archive-outline"></i> ${getChatbotFlowText('nodeArchive')}
                </div>
                <div class="box">
                    <p class="mb-2">归档操作:</p>
                    <select df-archiveaction>
                        <option value="archive">归档对话</option>
                        <option value="unarchive">取消归档</option>
                    </select>
                </div>
            </div>
        `;

        this.editor.addNode('archive', 1, 1, x, y, 'archive', { archiveaction: 'archive' }, html);
    }

    /**
     * 转换X坐标
     */
    transformX(posX) {
        if (!this.editor || !this.editor.precanvas) return posX;
        
        const precanvas = this.editor.precanvas;
        const zoom = this.editor.zoom || 1;
        
        return (precanvas.clientWidth / (precanvas.clientWidth * zoom)) * posX - 
               precanvas.getBoundingClientRect().x * (precanvas.clientWidth / (precanvas.clientWidth * zoom));
    }

    /**
     * 转换Y坐标
     */
    transformY(posY) {
        if (!this.editor || !this.editor.precanvas) return posY;
        
        const precanvas = this.editor.precanvas;
        const zoom = this.editor.zoom || 1;
        
        return (precanvas.clientHeight / (precanvas.clientHeight * zoom)) * posY - 
               precanvas.getBoundingClientRect().y * (precanvas.clientHeight / (precanvas.clientHeight * zoom));
    }
}

// 导出
if (typeof window !== 'undefined') {
    window.ChatbotFlowNodes = ChatbotFlowNodes;
}

