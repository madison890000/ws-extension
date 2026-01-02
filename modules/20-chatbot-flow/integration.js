/**
 * Chatbot Flow Module - Integration
 * 与主脚本集成
 */

class ChatbotFlowIntegration {
    constructor() {
        this.isInitialized = false;
        this.menuItem = null;
        this.drawflowLoadingPromise = null;
    }

    /**
     * 初始化集成
     */
    init() {
        if (this.isInitialized) {
            console.log('[ChatbotFlow] Already initialized');
            return;
        }


        // 检查 Drawflow 是否已加载（应该通过 manifest.json 自动加载）
        if (typeof Drawflow !== 'undefined') {
        } else {
            console.warn('[ChatbotFlow] Drawflow not loaded yet, will load from CDN as fallback');
            this.loadDrawflowLibrary();
        }

        // 初始化存储
        if (window.chatbotFlowStorage) {
            window.chatbotFlowStorage.init();
        }

        // 初始化核心逻辑
        if (window.chatbotFlowCore) {
            window.chatbotFlowCore.init();
        }

        // 设置消息监听器（关键！）
        this.setupMessageListener();

        // 添加菜单项
        this.addMenuItem();

        this.isInitialized = true;
    }

    /**
     * 添加菜单项到 WhatsUp+ 下拉菜单
     * 注意：菜单项已经在 mainscript.js 中定义，这里只是确保事件监听
     */
    addMenuItem() {
        
        // 菜单项由 mainscript.js 管理，这里不需要重复添加
        // 只需确保全局 API 可用
        this.menuItem = true;
    }

    /**
     * 加载 Drawflow 库
     */
    loadDrawflowLibrary() {
        // 检查是否已加载
        if (typeof Drawflow !== 'undefined') {
            console.log('[ChatbotFlow] Drawflow already loaded');
            return Promise.resolve();
        }

        // 检查是否正在加载
        if (this.drawflowLoadingPromise) {
            return this.drawflowLoadingPromise;
        }

        // 从 CDN 加载
        this.drawflowLoadingPromise = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/drawflow@0.0.60/dist/drawflow.min.js';
            script.onload = () => {
                console.log('[ChatbotFlow] Drawflow library loaded');
                this.drawflowLoadingPromise = null;
                resolve();
            };
            script.onerror = () => {
                console.error('[ChatbotFlow] Failed to load Drawflow library');
                this.drawflowLoadingPromise = null;
                reject(new Error('Failed to load Drawflow'));
            };

            document.head.appendChild(script);
        });

        return this.drawflowLoadingPromise;
    }

    /**
     * 显示 Chatbot Flow 编辑器
     */
    async show() {
        console.log('[ChatbotFlow] Opening editor...');

        // 检查 Drawflow 是否已加载
        if (typeof Drawflow === 'undefined') {
            console.warn('[ChatbotFlow] Drawflow not loaded from local file, trying CDN...');
            
            if (typeof toastr !== 'undefined') {
                toastr.info('Loading Drawflow library, please wait...', '', { timeOut: 3000 });
            }
            
            try {
                // 等待加载完成
                await this.loadDrawflowLibrary();
                console.log('[ChatbotFlow] Drawflow loaded from CDN, opening editor...');
                
                // 加载成功后打开编辑器
                if (window.chatbotFlowUI) {
                    window.chatbotFlowUI.show();
                } else {
                    console.error('[ChatbotFlow] UI not available');
                    if (typeof toastr !== 'undefined') {
                        toastr.error('Editor UI not available');
                    }
                }
            } catch (error) {
                console.error('[ChatbotFlow] Failed to load Drawflow from CDN:', error);
                if (typeof toastr !== 'undefined') {
                    toastr.error('Failed to load Drawflow library. Please reload the extension.');
                }
            }
            return;
        }

        // Drawflow 已加载（从本地文件），直接显示编辑器
        console.log('[ChatbotFlow] Drawflow ready, showing editor...');
        if (window.chatbotFlowUI) {
            window.chatbotFlowUI.show();
        } else {
            console.error('[ChatbotFlow] UI not available');
            if (typeof toastr !== 'undefined') {
                toastr.error('Editor UI not available. Please reload the page.');
            }
        }
    }

    /**
     * 监听 WhatsApp 消息事件
     */
    setupMessageListener() {
        // 监听 WhatsApp 消息
        const observer = new MutationObserver(() => {
            this.checkNewMessages();
        });

        // 观察聊天容器
        const checkContainer = setInterval(() => {
            const chatContainer = document.querySelector('#main');
            
            if (chatContainer) {
                observer.observe(chatContainer, {
                    childList: true,
                    subtree: true
                });
                
                console.log('[ChatbotFlow] Message listener setup');
                clearInterval(checkContainer);
            }
        }, 1000);

        setTimeout(() => clearInterval(checkContainer), 30000);
    }

    /**
     * 检查新消息
     */
    checkNewMessages() {
        // 获取最新消息
        const messages = document.querySelectorAll('[data-pre-plain-text]');
        
        if (messages.length > 0) {
            const lastMessage = messages[messages.length - 1];
            const messageText = lastMessage.textContent || '';
            const timestamp = lastMessage.getAttribute('data-pre-plain-text') || '';

            // 提取发送者信息
            const match = timestamp.match(/\[(.*?)\]/);
            const from = match ? match[1] : '';

            if (from && messageText) {
                // 触发消息接收事件
                const event = new CustomEvent('message-received', {
                    detail: {
                        from: from,
                        message: messageText,
                        type: 'text',
                        timestamp: Date.now()
                    }
                });

                window.dispatchEvent(event);
            }
        }
    }

    /**
     * 销毁集成
     */
    destroy() {
        if (this.menuItem) {
            this.menuItem.remove();
            this.menuItem = null;
        }

        if (window.chatbotFlowCore) {
            window.chatbotFlowCore.stop();
        }

        this.isInitialized = false;
        console.log('[ChatbotFlow] Integration destroyed');
    }
}

// 创建全局实例并自动初始化
if (typeof window !== 'undefined') {
    window.chatbotFlowIntegration = new ChatbotFlowIntegration();
    
    // 延迟初始化，确保其他依赖已加载
    setTimeout(() => {
        window.chatbotFlowIntegration.init();
    }, 3000);
}

