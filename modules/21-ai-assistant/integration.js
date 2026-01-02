/**
 * A.I. Assistant Module - Integration
 * WhatsApp集成
 */

const AIAssistantIntegration = {
    messageListeners: [],

    /**
     * 初始化WhatsApp集成
     */
    init() {
        this.setupMessageListener();
        this.injectMenuButton();
    },

    /**
     * 设置消息监听器
     */
    setupMessageListener() {
        // 监听WhatsApp消息事件
        window.addEventListener('message', async (event) => {
            if (event.data.type === 'whatsapp_message_received') {
                await this.handleIncomingMessage(event.data.message);
            }
        });

        // 使用MutationObserver监听新消息
        const observer = new MutationObserver(async (mutations) => {
            for (const mutation of mutations) {
                if (mutation.addedNodes.length) {
                    await this.checkForNewMessages(mutation.addedNodes);
                }
            }
        });

        // 观察聊天容器
        const chatContainer = document.querySelector('#main');
        if (chatContainer) {
            observer.observe(chatContainer, {
                childList: true,
                subtree: true
            });
        }
    },

    /**
     * 检查新消息
     */
    async checkForNewMessages(nodes) {
        for (const node of nodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
                // 检查是否是消息节点
                if (node.classList && node.classList.contains('message-in')) {
                    const messageData = await this.extractMessageData(node);
                    if (messageData) {
                        await this.handleIncomingMessage(messageData);
                    }
                }
            }
        }
    },

    /**
     * 提取消息数据
     */
    async extractMessageData(messageNode) {
        try {
            // 获取消息文本
            const textElement = messageNode.querySelector('.selectable-text');
            if (!textElement) return null;

            const messageText = textElement.innerText;
            
            // 获取发送者信息
            const chatHeader = document.querySelector('header span[title]');
            const chatName = chatHeader ? chatHeader.getAttribute('title') : 'Unknown';
            
            // 获取聊天ID
            const chatId = this.getCurrentChatId();
            
            return {
                text: messageText,
                chatId: chatId,
                chatName: chatName,
                timestamp: Date.now(),
                isGroup: chatId.includes('@g.us')
            };
        } catch (error) {
            console.error('Failed to extract message data:', error);
            return null;
        }
    },

    /**
     * 获取当前聊天ID
     */
    getCurrentChatId() {
        try {
            // 从URL获取聊天ID
            const url = window.location.href;
            const match = url.match(/chat\/([^/]+)/);
            if (match) {
                return match[1];
            }
            
            // 备用方法：从DOM获取
            const chatElement = document.querySelector('[data-id]');
            if (chatElement) {
                return chatElement.getAttribute('data-id');
            }
            
            return null;
        } catch (error) {
            console.error('Failed to get chat ID:', error);
            return null;
        }
    },

    /**
     * 处理收到的消息
     */
    async handleIncomingMessage(messageData) {
        try {
            // 检查是否启用AI
            const enabled = await AIAssistantStorage.isEnabled();
            if (!enabled) return;

            // 检查工作时间
            const withinHours = await AIAssistantStorage.isWithinWorkingHours();
            if (!withinHours) return;

            // 获取AI回复
            const response = await AIAssistantCore.processMessage(
                messageData.text,
                messageData.chatId
            );

            if (response) {
                // 延迟发送回复
                const delay = await AIAssistantStorage.getResponseDelay();
                setTimeout(async () => {
                    await this.sendMessage(response, messageData.chatId);
                }, delay * 1000);
            }
        } catch (error) {
            console.error('Failed to handle incoming message:', error);
        }
    },

    /**
     * 发送消息
     */
    async sendMessage(text, chatId) {
        try {
            // 使用WUPE API发送消息
            if (typeof WUPE !== 'undefined' && WUPE.chat) {
                const chat = await WUPE.chat.get(chatId);
                if (chat) {
                    await chat.sendMessage(text);
                    console.log('AI message sent successfully');
                    return true;
                }
            }

            // 备用方法：通过输入框发送
            const inputBox = document.querySelector('div[contenteditable="true"][data-tab="10"]');
            if (inputBox) {
                // 设置文本
                inputBox.innerText = text;
                
                // 触发输入事件
                const inputEvent = new Event('input', { bubbles: true });
                inputBox.dispatchEvent(inputEvent);
                
                // 找到发送按钮并点击
                const sendButton = document.querySelector('span[data-icon="send"]');
                if (sendButton) {
                    sendButton.closest('button').click();
                    console.log('AI message sent via fallback method');
                    return true;
                }
            }

            return false;
        } catch (error) {
            console.error('Failed to send message:', error);
            return false;
        }
    },

    /**
     * 注入菜单按钮
     */
    injectMenuButton() {
        // 等待菜单容器加载
        const checkMenu = setInterval(() => {
            const menu = document.querySelector('#wupe-menu-items');
            if (menu) {
                clearInterval(checkMenu);
                this.addMenuButton(menu);
            }
        }, 500);

        // 5秒后停止检查
        setTimeout(() => clearInterval(checkMenu), 5000);
    },

    /**
     * 添加菜单按钮
     */
    addMenuButton(menuContainer) {
        const lang = AIAssistantUI.currentLanguage;
        const text = AIAssistantLocales.atendimento_comia[lang] || AIAssistantLocales.atendimento_comia.en;
        const newBadge = AIAssistantLocales.novomsg1[lang] || AIAssistantLocales.novomsg1.en;

        const menuItem = document.createElement('a');
        menuItem.className = 'dropdown-item text-dark';
        menuItem.id = 'cria-minha-ia';
        menuItem.href = '#';
        menuItem.innerHTML = `
            <i class="mdi mdi-auto-fix mr-1 pr-2"></i>${text}
            <div class="badge badge-success mt-1" style="background-color:#06d755">${newBadge}</div>
        `;

        menuItem.addEventListener('click', (e) => {
            e.preventDefault();
            AIAssistantUI.open();
        });

        // 插入到"Premium Tools"部分
        const premiumSection = menuContainer.querySelector('.premium-tools-section');
        if (premiumSection) {
            premiumSection.appendChild(menuItem);
        } else {
            menuContainer.appendChild(menuItem);
        }
    },

    /**
     * 清理资源
     */
    cleanup() {
        this.messageListeners.forEach(listener => {
            window.removeEventListener('message', listener);
        });
        this.messageListeners = [];
    }
};

// 导出到全局作用域（浏览器环境）
if (typeof window !== 'undefined') {
    window.AIAssistantIntegration = AIAssistantIntegration;
}

// 同时支持 Node.js 环境（用于测试）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIAssistantIntegration;
}

