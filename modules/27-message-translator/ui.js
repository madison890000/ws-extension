/**
 * Message Translator - UI Integration
 * 消息翻译UI集成
 */

(function() {
    'use strict';

    class MessageTranslatorUI {
        constructor() {
            this.translator = window.MessageTranslator;
            this.initialized = false;
            this.translatedMessages = new Map(); // 存储已翻译的消息
        }

        /**
         * 初始化UI
         */
        async init() {
            if (this.initialized) return;

            console.log('[MessageTranslatorUI] 🎨 Initializing UI...');

            try {
                // 初始化核心翻译器
                await this.translator.init();

                // 添加翻译按钮到消息
                this.addTranslateButtons();

                // 监听消息变化
                this.observeMessages();

                // 添加样式
                this.injectStyles();

                this.initialized = true;
                console.log('[MessageTranslatorUI] ✅ UI initialized');

            } catch (error) {
                console.error('[MessageTranslatorUI] ❌ Initialization failed:', error);
            }
        }

        /**
         * 注入样式
         */
        injectStyles() {
            const style = document.createElement('style');
            style.id = 'message-translator-styles';
            style.textContent = `
                /* 翻译按钮样式 */
                .translate-button {
                    position: absolute;
                    right: 8px;
                    top: 50%;
                    transform: translateY(-50%);
                    background: #667eea;
                    color: white;
                    border: none;
                    border-radius: 12px;
                    padding: 4px 8px;
                    font-size: 11px;
                    cursor: pointer;
                    opacity: 0;
                    transition: all 0.2s ease;
                    z-index: 10;
                    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
                }

                .translate-button:hover {
                    background: #5a67d8;
                    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
                }

                /* 消息悬停时显示翻译按钮 */
                [data-testid="msg-container"]:hover .translate-button,
                [data-testid="conversation-msg"]:hover .translate-button {
                    opacity: 1;
                }

                /* 翻译结果容器 */
                .translation-result {
                    background: #e8f1ff;
                    border-left: 3px solid #667eea;
                    padding: 8px 12px;
                    margin-top: 6px;
                    border-radius: 8px;
                    font-size: 13px;
                    color: #1f2937;
                    animation: slideIn 0.3s ease;
                }

                .translation-result-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 4px;
                    font-size: 11px;
                    color: #6b7280;
                }

                .translation-result-lang {
                    font-weight: 500;
                }

                .translation-result-close {
                    cursor: pointer;
                    color: #9ca3af;
                    font-size: 16px;
                    line-height: 1;
                    padding: 2px 6px;
                    border-radius: 4px;
                    transition: all 0.2s;
                }

                .translation-result-close:hover {
                    background: rgba(0, 0, 0, 0.05);
                    color: #4b5563;
                }

                .translation-result-text {
                    line-height: 1.5;
                }

                /* 加载动画 */
                .translation-loading {
                    display: inline-block;
                    width: 12px;
                    height: 12px;
                    border: 2px solid #667eea;
                    border-top-color: transparent;
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                }

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }

                @keyframes slideIn {
                    from {
                        opacity: 0;
                        transform: translateY(-5px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                /* 深色主题适配 */
                body.whatsup-theme-dark .translation-result {
                    background: #1f2937;
                    border-left-color: #667eea;
                    color: #f9fafb;
                }

                body.whatsup-theme-dark .translation-result-header {
                    color: #9ca3af;
                }

                /* 右键菜单样式 */
                .translate-context-menu {
                    position: fixed;
                    background: white;
                    border-radius: 8px;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                    padding: 4px 0;
                    z-index: 9999;
                    min-width: 180px;
                }

                .translate-context-menu-item {
                    padding: 10px 16px;
                    cursor: pointer;
                    font-size: 14px;
                    color: #374151;
                    transition: background 0.15s;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .translate-context-menu-item:hover {
                    background: #f3f4f6;
                }

                .translate-context-menu-item i {
                    font-size: 16px;
                    color: #667eea;
                }

                body.whatsup-theme-dark .translate-context-menu {
                    background: #1f2937;
                }

                body.whatsup-theme-dark .translate-context-menu-item {
                    color: #f9fafb;
                }

                body.whatsup-theme-dark .translate-context-menu-item:hover {
                    background: #374151;
                }
            `;

            document.head.appendChild(style);
        }

        /**
         * 添加翻译按钮到消息
         */
        addTranslateButtons() {
            console.log('[MessageTranslatorUI] 开始添加翻译按钮...');

            // 查找聊天消息容器 - 使用多种选择器
            const chatContainer = document.querySelector('[data-testid="conversation-panel-messages"]') ||
                                document.querySelector('div[role="application"]') ||
                                document.querySelector('#main') ||
                                document.querySelector('div.app-wrapper-web');

            if (!chatContainer) {
                console.warn('[MessageTranslatorUI] ⚠️ 未找到聊天容器，稍后重试...');
                // 延迟重试
                setTimeout(() => this.addTranslateButtons(), 2000);
                return;
            }

            console.log('[MessageTranslatorUI] ✅ 找到聊天容器');

            // 使用MutationObserver监听消息变化
            const observer = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType === 1) { // Element node
                            this.processMessageNode(node);
                            
                            // 也处理子元素
                            if (node.querySelectorAll) {
                                node.querySelectorAll('[data-id]').forEach(msg => {
                                    this.processMessageNode(msg);
                                });
                            }
                        }
                    });
                });
            });

            observer.observe(chatContainer, {
                childList: true,
                subtree: true
            });

            console.log('[MessageTranslatorUI] ✅ MutationObserver已启动');

            // 处理现有消息 - 使用多种选择器
            const existingMessages = chatContainer.querySelectorAll('[data-id]') ||
                                    chatContainer.querySelectorAll('div.message-in, div.message-out') ||
                                    chatContainer.querySelectorAll('[data-testid="msg-container"]');

            console.log(`[MessageTranslatorUI] 找到 ${existingMessages.length} 条现有消息`);

            existingMessages.forEach(msg => {
                this.processMessageNode(msg);
            });
        }

        /**
         * 处理消息节点
         * @param {Element} node - 消息节点
         */
        processMessageNode(node) {
            try {
                // 多种选择器尝试查找消息容器
                let msgContainer = null;
                
                if (node.nodeType === 1) {
                    // 尝试多种消息容器选择器
                    if (node.hasAttribute('data-id')) {
                        msgContainer = node;
                    } else {
                        msgContainer = node.querySelector('[data-id]') || 
                                     node.closest('[data-id]') ||
                                     node.querySelector('div.message-in, div.message-out') ||
                                     node.closest('div.message-in, div.message-out');
                    }
                }

                if (!msgContainer || msgContainer.querySelector('.translate-button')) {
                    return; // 没有找到容器或已经添加过按钮
                }

                // 查找消息文本 - 使用多种选择器
                const msgText = msgContainer.querySelector('span.selectable-text') ||
                               msgContainer.querySelector('div.selectable-text') ||
                               msgContainer.querySelector('[data-testid="msg-text"]') ||
                               msgContainer.querySelector('span[dir="ltr"]') ||
                               msgContainer.querySelector('span[dir="auto"]') ||
                               msgContainer.querySelector('div[dir="ltr"]') ||
                               msgContainer.querySelector('div[dir="auto"]');

                if (!msgText || !msgText.textContent.trim()) {
                    return; // 没有文本内容
                }

                console.log('[MessageTranslatorUI] 找到消息，准备添加按钮:', msgText.textContent.substring(0, 30));

                // 创建翻译按钮
                const button = document.createElement('button');
                button.className = 'translate-button';
                button.innerHTML = '🌐 译';
                button.title = '翻译此消息';

                // 点击翻译
                button.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    await this.translateMessage(msgContainer, msgText);
                });

                // 查找合适的位置插入按钮
                let targetElement = msgText.parentElement;
                
                // 尝试找到copyable-text容器
                const copyableText = msgContainer.querySelector('[class*="copyable-text"]') ||
                                    msgText.closest('[class*="copyable-text"]');
                
                if (copyableText) {
                    targetElement = copyableText;
                }

                // 设置相对定位
                if (targetElement) {
                    targetElement.style.position = 'relative';
                    targetElement.appendChild(button);
                    console.log('[MessageTranslatorUI] ✅ 翻译按钮已添加');
                }

            } catch (error) {
                console.error('[MessageTranslatorUI] 处理消息节点失败:', error);
            }
        }

        /**
         * 翻译消息
         * @param {Element} container - 消息容器
         * @param {Element} textElement - 文本元素
         */
        async translateMessage(container, textElement) {
            const messageId = container.getAttribute('data-id');
            const text = textElement.textContent.trim();

            // 检查是否已翻译
            if (this.translatedMessages.has(messageId)) {
                // 切换显示/隐藏
                const existing = container.querySelector('.translation-result');
                if (existing) {
                    existing.remove();
                    this.translatedMessages.delete(messageId);
                    return;
                }
            }

            // 显示加载状态
            const button = container.querySelector('.translate-button');
            const originalText = button.innerHTML;
            button.innerHTML = '<span class="translation-loading"></span>';
            button.disabled = true;

            try {
                // 调用翻译API
                const translation = await this.translator.translateText(text);

                // 创建翻译结果元素
                const resultDiv = this.createTranslationResult(translation, messageId);

                // 添加到消息下方
                const msgWrapper = textElement.closest('div[class*="copyable-text"]')?.parentElement;
                if (msgWrapper) {
                    msgWrapper.appendChild(resultDiv);
                }

                // 标记为已翻译
                this.translatedMessages.set(messageId, translation);

                // 显示通知
                if (typeof toastr !== 'undefined') {
                    toastr.success('翻译完成', '', { timeOut: 1000 });
                }

            } catch (error) {
                console.error('[MessageTranslatorUI] Translation error:', error);
                
                if (typeof toastr !== 'undefined') {
                    toastr.error('翻译失败: ' + error.message);
                }

            } finally {
                // 恢复按钮
                button.innerHTML = originalText;
                button.disabled = false;
            }
        }

        /**
         * 创建翻译结果元素
         * @param {string} translation - 翻译文本
         * @param {string} messageId - 消息ID
         * @returns {Element} 翻译结果元素
         */
        createTranslationResult(translation, messageId) {
            const div = document.createElement('div');
            div.className = 'translation-result';
            div.innerHTML = `
                <div class="translation-result-header">
                    <span class="translation-result-lang">
                        🌐 翻译 (${this.translator.targetLanguage})
                    </span>
                    <span class="translation-result-close" title="关闭翻译">✕</span>
                </div>
                <div class="translation-result-text">${this.escapeHtml(translation)}</div>
            `;

            // 关闭按钮事件
            div.querySelector('.translation-result-close').addEventListener('click', () => {
                div.remove();
                this.translatedMessages.delete(messageId);
            });

            return div;
        }

        /**
         * HTML转义
         * @param {string} text - 文本
         * @returns {string} 转义后的文本
         */
        escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }

        /**
         * 监听消息变化
         */
        observeMessages() {
            // 监听聊天切换
            const chatObserver = new MutationObserver(() => {
                // 清除之前的翻译
                this.translatedMessages.clear();
                
                // 重新处理当前聊天的消息
                const chatContainer = document.querySelector('[data-testid="conversation-panel-messages"]');
                if (chatContainer) {
                    chatContainer.querySelectorAll('[data-testid="msg-container"]').forEach(msg => {
                        if (!msg.querySelector('.translate-button')) {
                            this.processMessageNode(msg);
                        }
                    });
                }
            });

            const conversationPanel = document.querySelector('[data-testid="conversation-panel"]');
            if (conversationPanel) {
                chatObserver.observe(conversationPanel, {
                    childList: true,
                    subtree: false
                });
            }
        }

        /**
         * 添加右键菜单支持
         */
        addContextMenuSupport() {
            document.addEventListener('contextmenu', (e) => {
                const msgContainer = e.target.closest('[data-testid="msg-container"]');
                if (!msgContainer) return;

                const msgText = msgContainer.querySelector('[data-testid="msg-text"]');
                if (!msgText) return;

                e.preventDefault();

                // 创建右键菜单
                this.showContextMenu(e, msgContainer, msgText);
            });
        }

        /**
         * 显示右键菜单
         * @param {Event} e - 事件
         * @param {Element} container - 消息容器
         * @param {Element} textElement - 文本元素
         */
        showContextMenu(e, container, textElement) {
            // 移除已存在的菜单
            document.querySelectorAll('.translate-context-menu').forEach(menu => menu.remove());

            const menu = document.createElement('div');
            menu.className = 'translate-context-menu';
            menu.style.cssText = `
                left: ${e.clientX}px;
                top: ${e.clientY}px;
            `;

            const menuItems = [
                { icon: '🌐', text: '翻译此消息', action: () => this.translateMessage(container, textElement) },
                { icon: '🔄', text: '重新翻译', action: () => {
                    this.translatedMessages.delete(container.getAttribute('data-id'));
                    this.translateMessage(container, textElement);
                }}
            ];

            menuItems.forEach(item => {
                const menuItem = document.createElement('div');
                menuItem.className = 'translate-context-menu-item';
                menuItem.innerHTML = `<span>${item.icon}</span> ${item.text}`;
                menuItem.addEventListener('click', () => {
                    item.action();
                    menu.remove();
                });
                menu.appendChild(menuItem);
            });

            document.body.appendChild(menu);

            // 点击其他地方关闭菜单
            setTimeout(() => {
                document.addEventListener('click', function closeMenu() {
                    menu.remove();
                    document.removeEventListener('click', closeMenu);
                });
            }, 100);
        }
    }

    // 导出到全局
    window.MessageTranslatorUI = new MessageTranslatorUI();

    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => window.MessageTranslatorUI.init(), 2000);
        });
    } else {
        setTimeout(() => window.MessageTranslatorUI.init(), 2000);
    }

    console.log('[MessageTranslatorUI] 📦 UI module loaded');
})();
