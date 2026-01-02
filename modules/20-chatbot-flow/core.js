/**
 * Chatbot Flow Module - Core Logic
 * 流程执行核心逻辑
 */

class ChatbotFlowCore {
    constructor() {
        this.isActive = false;
        this.flowData = null;
        this.userStates = new Map(); // 存储每个用户的流程状态
        this.isInitialized = false;
        this.processedMessageIds = new Set(); // 消息去重，避免重复处理
        this.maxProcessedMessages = 1000; // 最大缓存消息数
        this.initTimestamp = 0; // 初始化时间戳，只处理之后的消息
    }

    /**
     * 初始化核心
     */
    async init() {
        if (this.isInitialized) {
            return;
        }
        
        
        // 🛡️ 记录初始化时间戳，只处理之后的新消息
        this.initTimestamp = Date.now();
        
        // 自动加载流程数据
        await this.loadFlowData();
        
        // 设置消息监听器
        this.setupMessageListener();
        
        this.isInitialized = true;
    }

    /**
     * 加载流程数据
     */
    async loadFlowData() {
        try {
            // 等待存储模块就绪
            if (!window.chatbotFlowStorage) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
            
            if (!window.chatbotFlowStorage) {
                return;
            }
            
            const result = await window.chatbotFlowStorage.loadFlow();
            
            if (result.success && result.data && result.data.drawflow) {
                this.flowData = result.data;
                this.isActive = true;
                
                // 统计节点数量
                const nodeCount = this.countNodes();
            } else {
                this.isActive = false;
            }

        } catch (error) {
            console.error('[ChatbotFlowCore] ❌ 加载流程数据失败:', error);
            this.isActive = false;
        }
    }
    
    /**
     * 统计节点数量
     */
    countNodes() {
        try {
            const homeData = this.flowData?.drawflow?.drawflow?.Home?.data;
            return homeData ? Object.keys(homeData).length : 0;
        } catch (e) {
            return 0;
        }
    }

    /**
     * 设置消息监听器
     */
    setupMessageListener() {
        // 监听来自 integration.js 的 message-received 事件
        window.addEventListener('message-received', (event) => {
            this.handleMessage(event.detail, 'integration');
        });
        
        // 监听来自 02-automation 模块的消息事件
        window.addEventListener('automation-message', (event) => {
            this.handleMessage(event.detail, 'automation');
        });
        
        console.log('[ChatbotFlowCore] 📡 消息监听器已设置');
    }
    
    /**
     * 统一消息处理入口
     */
    handleMessage(messageData, source) {
        if (!this.isActive || !this.flowData) {
            // 静默忽略，不打印日志避免刷屏
            return;
        }
        
        // 🛡️ 消息去重：避免同一条消息被多次处理
        const messageId = messageData.id || messageData.messageId || 
                          `${messageData.from}_${messageData.timestamp}_${messageData.message?.substring(0, 20)}`;
        if (this.processedMessageIds.has(messageId)) {
            // 静默跳过重复消息
            return;
        }
        
        // 记录已处理的消息
        this.processedMessageIds.add(messageId);
        
        // 清理过多的缓存消息
        if (this.processedMessageIds.size > this.maxProcessedMessages) {
            const idsArray = Array.from(this.processedMessageIds);
            this.processedMessageIds = new Set(idsArray.slice(-500));
        }
        
        // 🛡️ 时间戳过滤：忽略初始化之前的历史消息
        const msgTimestamp = messageData.timestamp || 0;
        if (this.initTimestamp > 0 && msgTimestamp > 0 && msgTimestamp < this.initTimestamp) {
            return;
        }
        
        // 过滤掉自己发送的消息，避免循环
        if (messageData.fromMe === true) {
            return;
        }
        
        // 额外检查：如果 from 和 chatId 不一致，可能是自己发送的消息
        // from 是自己的号码，chatId 是对方的号码
        if (messageData.from && messageData.chatId && 
            messageData.from !== messageData.chatId.replace(/@.*/, '')) {
            return;
        }
        
        this.processMessage(messageData);
    }

    /**
     * 处理接收到的消息
     * @param {Object} messageData - 消息数据
     */
    async processMessage(messageData) {
        try {
            const { from, message, type } = messageData;
            
           
            // 检查用户状态
            let userState = this.userStates.get(from);
            
            if (!userState) {
                // 新用户，检查是否应该启动流程
                const shouldStart = this.shouldStartFlow(from, message);
                
                if (shouldStart) {
                    const startNode = this.findStartNode();
                    
                    if (startNode) {
                        userState = {
                            currentNode: startNode,
                            data: {},
                            history: []
                        };
                        this.userStates.set(from, userState);
                    } else {
                        console.warn('[ChatbotFlowCore] ⚠️ 找不到开始节点');
                        return;
                    }
                } else {
                    return;
                }
            }

            if (userState && userState.currentNode) {
                // 执行当前节点
                await this.executeNode(from, userState.currentNode, message);
            } else {
                console.warn('[ChatbotFlowCore] ⚠️ 无有效的用户状态或当前节点');
            }

        } catch (error) {
            console.error('[ChatbotFlowCore] ❌ 处理消息失败:', error);
        }
    }

    /**
     * 检查是否应该启动流程
     * @param {string} from - 发送者
     * @param {string} message - 消息内容
     * @returns {boolean}
     */
    shouldStartFlow(from, message) {
        console.log('[ChatbotFlowCore] 🔎 检查启动条件...');
        
        if (!this.flowData || !this.flowData.drawflow) {
            console.log('[ChatbotFlowCore] ❌ flowData 无效');
            return false;
        }

        const startNode = this.findStartNode();
        
        if (!startNode) {
            return false;
        }

        // 检查启动条件 - 默认允许所有人
        const startType = startNode.data?.starttype || 'all';
        
        // 判断是否为联系人
        const isContact = this.isContact(from);
        
        switch (startType) {
            case 'contacts':
                return isContact;
            case 'noncontacts':
                return !isContact;
            case 'all':
                return true;
            default:
                // 默认允许启动（兼容未知值）
                console.log('[ChatbotFlowCore] ⚠️ 未知 startType，默认允许');
                return true;
        }
    }

    /**
     * 查找开始节点
     * @returns {Object|null}
     */
    findStartNode() {
        if (!this.flowData || !this.flowData.drawflow) {
            return null;
        }

        // 尝试多种可能的数据结构路径
        let nodes = null;
        
        // 路径1: drawflow.drawflow.Home.data (标准 Drawflow 导出)
        if (this.flowData.drawflow.drawflow?.Home?.data) {
            nodes = this.flowData.drawflow.drawflow.Home.data;
        }
        // 路径2: drawflow.Home.data
        else if (this.flowData.drawflow.Home?.data) {
            nodes = this.flowData.drawflow.Home.data;
        }
        // 路径3: Home.data
        else if (this.flowData.Home?.data) {
            nodes = this.flowData.Home.data;
        }
        
        
        if (!nodes || Object.keys(nodes).length === 0) {
            return null;
        }
        
        for (const nodeId in nodes) {
            const node = nodes[nodeId];
            if (node.name === 'start') {
                return { id: nodeId, ...node };
            }
        }

        return null;
    }

    /**
     * 执行节点
     * @param {string} from - 发送者
     * @param {Object} node - 节点对象
     * @param {string} message - 消息内容
     */
    async executeNode(from, node, message) {
        if (!node) return;


        switch (node.name) {
            case 'start':
                await this.executeStartNode(from, node, message);
                break;
            case 'trigger':
                await this.executeTriggerNode(from, node, message);
                break;
            case 'message':
                await this.executeMessageNode(from, node);
                break;
            case 'response':
                await this.executeResponseNode(from, node);
                break;
            case 'capture':
                await this.executeCaptureNode(from, node, message);
                break;
            case 'options':
                await this.executeOptionsNode(from, node, message);
                break;
            case 'webhook':
                await this.executeWebhookNode(from, node);
                break;
            case 'savedmessage':
                await this.executeSavedMessageNode(from, node);
                break;
            default:
                console.warn('[ChatbotFlow] Unknown node type:', node.name);
        }
    }

    /**
     * 执行开始节点
     */
    async executeStartNode(from, node, message) {
        
        // 移动到下一个节点
        const nextNode = this.getNextNode(node);
        if (nextNode) {
            const userState = this.userStates.get(from);
            userState.currentNode = nextNode;
            await this.executeNode(from, nextNode, message);
        }
    }
    
    /**
     * 执行触发器节点
     * @param {string} from - 发送者
     * @param {Object} node - 节点对象
     * @param {string} message - 消息内容
     */
    async executeTriggerNode(from, node, message) {
        
        // 获取触发器配置（字段名与 nodes.js 中定义的一致）
        const matchType = node.data?.matchtype || 'contains';
        const keyword = node.data?.keyword || '';
        const ignoreCase = node.data?.ignorecase !== false; // 默认忽略大小写
        
        
        // 检查是否匹配
        const isMatch = this.checkTriggerMatch(message, matchType, keyword, ignoreCase);
        
        
        if (isMatch) {
            // 匹配成功，移动到下一个节点
            const nextNode = this.getNextNode(node);
            if (nextNode) {
                const userState = this.userStates.get(from);
                userState.currentNode = nextNode;
                await this.executeNode(from, nextNode, message);
            }
        }
    }
    
    /**
     * 检查触发器匹配
     * @param {string} message - 消息内容
     * @param {string} type - 触发类型
     * @param {string} value - 触发值
     * @param {boolean} ignoreCase - 是否忽略大小写
     * @returns {boolean}
     */
    checkTriggerMatch(message, type, value, ignoreCase) {
        if (!message || !value) return false;
        
        const msg = ignoreCase ? message.toLowerCase() : message;
        const val = ignoreCase ? value.toLowerCase() : value;
        
        switch (type) {
            case 'contains':
                return msg.includes(val);
            case 'equals':
            case 'exact':
                return msg === val;
            case 'startswith':
                return msg.startsWith(val);
            case 'endswith':
                return msg.endsWith(val);
            case 'regex':
                try {
                    const regex = new RegExp(value, ignoreCase ? 'i' : '');
                    return regex.test(message);
                } catch (e) {
                    return false;
                }
            default:
                // 默认使用包含匹配
                return msg.includes(val);
        }
    }

    /**
     * 执行消息节点
     */
    async executeMessageNode(from, node) {
        const messageText = node.data?.message || '';
        const processedMessage = this.processVariables(from, messageText);
        
        // 发送消息
        await this.sendMessage(from, processedMessage);
        
        // 移动到下一个节点
        const nextNode = this.getNextNode(node);
        if (nextNode) {
            const userState = this.userStates.get(from);
            userState.currentNode = nextNode;
        }
    }

    /**
     * 执行响应节点
     */
    async executeResponseNode(from, node) {
        const template = node.data?.template || '';
        const processedMessage = this.processVariables(from, template);
        
        // 发送响应
        await this.sendMessage(from, processedMessage);
        
        // 流程结束
        this.userStates.delete(from);
    }

    /**
     * 执行数据捕获节点
     */
    async executeCaptureNode(from, node, message) {
        const userState = this.userStates.get(from);
        
        // 保存捕获的数据
        const saveAs = node.data?.acaosalvar || '';
        if (saveAs) {
            userState.data[saveAs] = message;
        }

        // 发送确认消息
        const captureMsg = node.data?.msgcaptura || '';
        if (captureMsg) {
            await this.sendMessage(from, this.processVariables(from, captureMsg));
        }

        // 移动到下一个节点
        const nextNode = this.getNextNode(node);
        if (nextNode) {
            userState.currentNode = nextNode;
        }
    }

    /**
     * 执行选项节点
     */
    async executeOptionsNode(from, node, message) {
        // 发送选项列表消息
        const optionsMsg = node.data?.optionsmsg || '';
        const option1 = node.data?.option1 || '';
        const option2 = node.data?.option2 || '';
        const option3 = node.data?.option3 || '';

        let optionList = optionsMsg + '\n\n';
        if (option1) optionList += '1. ' + option1 + '\n';
        if (option2) optionList += '2. ' + option2 + '\n';
        if (option3) optionList += '3. ' + option3 + '\n';

        await this.sendMessage(from, optionList);

        // 根据用户选择移动到不同的输出
        const userState = this.userStates.get(from);
        let nextNode = null;

        if (message === '1' || message === option1) {
            nextNode = this.getNextNode(node, 0);
        } else if (message === '2' || message === option2) {
            nextNode = this.getNextNode(node, 1);
        } else if (message === '3' || message === option3) {
            nextNode = this.getNextNode(node, 2);
        }

        if (nextNode) {
            userState.currentNode = nextNode;
            await this.executeNode(from, nextNode, message);
        }
    }

    /**
     * 执行 Webhook 节点
     */
    async executeWebhookNode(from, node) {
        const url = node.data?.url || '';
        
        if (url) {
            const userState = this.userStates.get(from);
            const payload = {
                from: from,
                data: userState.data,
                timestamp: Date.now()
            };

            try {
                await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                });
            } catch (error) {
                console.error('[ChatbotFlow] Webhook error:', error);
            }
        }

        // 移动到下一个节点
        const nextNode = this.getNextNode(node);
        if (nextNode) {
            const userState = this.userStates.get(from);
            userState.currentNode = nextNode;
        }
    }

    /**
     * 执行已保存消息节点
     */
    async executeSavedMessageNode(from, node) {
        const msgName = node.data?.msgsalva || '';
        
        // 从保存的消息列表中获取消息内容并发送
        try {
            const savedMessages = await this.getSavedMessages();
            const message = savedMessages.find(msg => msg.name === msgName);
            
            if (message) {
                await this.sendMessage(from, message.content);
            } else {
                await this.sendMessage(from, `消息 "${msgName}" 未找到`);
            }
        } catch (error) {
            console.error(`[ChatbotFlow] 发送保存消息失败:`, error);
            await this.sendMessage(from, '发送消息时发生错误');
        }
        
        // 移动到下一个节点
        const nextNode = this.getNextNode(node);
        if (nextNode) {
            const userState = this.userStates.get(from);
            userState.currentNode = nextNode;
        }
    }

    /**
     * 获取下一个节点
     * @param {Object} node - 当前节点
     * @param {number} outputIndex - 输出索引（用于多输出节点）
     * @returns {Object|null}
     */
    getNextNode(node, outputIndex = 0) {
        if (!this.flowData || !node) return null;

        const nodes = this.flowData.drawflow.drawflow?.Home?.data || {};
        const outputs = node.outputs || {};
        
        for (const outputKey in outputs) {
            const connections = outputs[outputKey].connections || [];
            if (connections.length > outputIndex) {
                const nextNodeId = connections[outputIndex].node;
                return { id: nextNodeId, ...nodes[nextNodeId] };
            }
        }

        return null;
    }

    /**
     * 处理变量替换
     * @param {string} from - 发送者
     * @param {string} text - 文本
     * @returns {string} 处理后的文本
     */
    processVariables(from, text) {
        const userState = this.userStates.get(from);
        let processed = text;

        // 替换用户数据变量
        if (userState && userState.data) {
            for (const key in userState.data) {
                const regex = new RegExp(`%${key}c`, 'g');
                processed = processed.replace(regex, userState.data[key]);
            }
        }

        // 替换联系人变量
        processed = processed.replace(/%namec/g, this.getContactName(from));
        processed = processed.replace(/%numberc/g, from);

        return processed;
    }

    /**
     * 发送消息
     * @param {string} to - 接收者
     * @param {string} message - 消息内容
     */
    async sendMessage(to, message) {
        if (!message) {
            return;
        }
        
        // 确保 chatId 格式正确
        let chatId = to;
        if (!chatId.includes('@')) {
            chatId = `${to}@c.us`;
        }
        
        
        try {
            // 方法1: 使用 WPPBridgeClient（解决上下文隔离问题）
            if (window.WPPBridgeClient) {
                try {
                    // 等待桥接客户端就绪
                    if (!window.WPPBridgeClient.isReady) {
                        await new Promise((resolve, reject) => {
                            const timeout = setTimeout(() => {
                                resolve(); // 超时后继续尝试其他方法
                            }, 3000);
                            document.addEventListener('wppBridgeClientReady', () => {
                                clearTimeout(timeout);
                                resolve();
                            }, { once: true });
                        });
                    }
                    
                    if (window.WPPBridgeClient.isReady) {
                        await window.WPPBridgeClient.sendTextMessage(chatId, message);
                        return;
                    }
                } catch (bridgeError) {
                    console.warn('[ChatbotFlowCore] WPPBridgeClient 失败:', bridgeError);
                }
            }
            
            // 方法2: 使用 WPP (WA-JS) - 仅在 Page Context 中可用
            if (window.WPP && window.WPP.chat && window.WPP.chat.sendTextMessage) {
                await window.WPP.chat.sendTextMessage(chatId, message);
                return;
            }
            
            // 方法3: 使用 WUPE
            if (typeof WUPE !== 'undefined' && WUPE.chat && WUPE.chat.sendMessage) {
                await WUPE.chat.sendMessage(chatId, { text: message });
                return;
            }
            
            // 方法4: 使用 Store
            if (window.Store && window.Store.Chat) {
                const chat = await window.Store.Chat.find(chatId);
                if (chat) {
                    await chat.sendMessage(message);
                    return;
                }
            }
            
            // 方法5: 通过自定义事件发送（让 Page Context 处理）
            const sendEvent = new CustomEvent('chatbot-send-message', {
                detail: { chatId, message }
            });
            document.dispatchEvent(sendEvent);
            return;
            
        } catch (error) {
            console.error('[ChatbotFlowCore] ❌ 发送消息失败:', error);
        }
    }

    /**
     * 检查是否为联系人
     * @param {string} number - 号码
     * @returns {boolean}
     */
    isContact(number) {
        // 实现联系人检查逻辑
        try {
            // 检查WhatsApp Store中的联系人
            if (window.Store && window.Store.Contact) {
                const contact = window.Store.Contact.get(number);
                return contact && contact.isContact;
            }
            
            // 检查本地存储的联系人列表
            const contacts = this.getStoredContacts();
            return contacts.some(contact => contact.id === number);
        } catch (error) {
            console.error(`[ChatbotFlow] 检查联系人失败:`, error);
            return false;
        }
    }

    /**
     * 获取联系人姓名
     * @param {string} number - 号码
     * @returns {string}
     */
    getContactName(number) {
        // 从联系人列表获取姓名
        try {
            // 首先尝试从WhatsApp Store获取
            if (window.Store && window.Store.Contact) {
                const contact = window.Store.Contact.get(number);
                if (contact && contact.name) {
                    return contact.name;
                }
            }
            
            // 从本地存储的联系人列表获取
            const contacts = this.getStoredContacts();
            const contact = contacts.find(c => c.id === number);
            if (contact && contact.name) {
                return contact.name;
            }
            
            // 如果都没有找到，返回号码
            return number;
        } catch (error) {
            console.error(`[ChatbotFlow] 获取联系人姓名失败:`, error);
            return number;
        }
    }

    /**
     * 获取保存的消息列表
     * @returns {Promise<Array>}
     */
    async getSavedMessages() {
        try {
            // 从Chrome存储获取保存的消息
            const result = await chrome.storage.local.get('savedMessages');
            return result.savedMessages || [];
        } catch (error) {
            console.error('[ChatbotFlow] 获取保存消息失败:', error);
            return [];
        }
    }

    /**
     * 获取存储的联系人列表
     * @returns {Array}
     */
    getStoredContacts() {
        try {
            // 从本地存储获取联系人
            const contacts = localStorage.getItem('wupe_contacts');
            return contacts ? JSON.parse(contacts) : [];
        } catch (error) {
            console.error('[ChatbotFlow] 获取存储联系人失败:', error);
            return [];
        }
    }

    /**
     * 停止流程
     */
    stop() {
        this.isActive = false;
        this.userStates.clear();
        console.log('[ChatbotFlow] Core stopped');
    }
}

// 创建全局实例
if (typeof window !== 'undefined') {
    window.chatbotFlowCore = new ChatbotFlowCore();
}

