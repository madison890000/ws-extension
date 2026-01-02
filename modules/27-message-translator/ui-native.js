/**
 * Message Translator - Native UI
 * 消息翻译UI - 原生WhatsApp样式（完整复刻）
 * 基于实际DOM结构实现
 */

(function() {
    'use strict';

    class MessageTranslatorNative {
        constructor() {
            this.translator = window.MessageTranslator;
            this.initialized = false;
            this.observer = null;
        }

        /**
         * 初始化
         */
        async init() {
            if (this.initialized) return;

            console.log('[MessageTranslatorNative] 🚀 初始化原生样式翻译...');

            try {
                await this.translator.init();
                this.injectStyles();
                this.startObserving();
                this.processExistingMessages();
                
                this.initialized = true;
                console.log('[MessageTranslatorNative] ✅ 翻译功能已启用');

            } catch (error) {
                console.error('[MessageTranslatorNative] ❌ 初始化失败:', error);
            }
        }

        /**
         * 注入样式
         */
        injectStyles() {
            const style = document.createElement('style');
            style.id = 'whatsup-translator-native-styles';
            style.textContent = `
                /* 翻译按钮容器 */
                .whatsup-translate-container {
                    position: absolute !important;
                    right: -28px !important;
                    top: 0 !important;
                    bottom: 0 !important;
                    display: flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                    z-index: 10 !important;
                    opacity: 0 !important;
                    transition: opacity 0.2s ease !important;
                }

                /* 消息容器悬停时显示按钮 */
                .message-in:hover .whatsup-translate-container,
                .message-out:hover .whatsup-translate-container {
                    opacity: 1 !important;
                }

                /* 翻译按钮 */
                .whatsup-translate-btn {
                    display: inline-flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                    padding: 0 !important;
                    margin: 0 !important;
                    background: transparent !important;
                    border: none !important;
                    cursor: pointer !important;
                    color: #8696a0 !important;
                    border-radius: 50% !important;
                    transition: all 0.15s ease !important;
                    width: 20px !important;
                    height: 20px !important;
                    flex-shrink: 0 !important;
                    vertical-align: middle !important;
                }

                .whatsup-translate-btn:hover {
                    background: rgba(0, 0, 0, 0.05) !important;
                    opacity: 1 !important;
                    padding: 2px !important;
                }

                .whatsup-translate-btn svg {
                    width: 18px !important;
                    height: 18px !important;
                    stroke-width: 1.5 !important;
                    display: block !important;
                }

                /* 深色主题 */
                .dark .whatsup-translate-btn {
                    color: #8696a0 !important;
                }

                .dark .whatsup-translate-btn:hover {
                    background: rgba(255, 255, 255, 0.05) !important;
                }

                /* 确保消息容器有相对定位 */
                .message-in ._amk4,
                .message-out ._amk4 {
                    position: relative !important;
                }

                /* 翻译结果卡片 */
                .whatsup-translation-result {
                    margin-top: 6px !important;
                    padding: 8px 10px !important;
                    background: #e7f8ee !important;
                    border-radius: 7px !important;
                    font-size: 14px !important;
                    line-height: 19px !important;
                    color: #111b21 !important;
                    border-left: 3px solid #00a884 !important;
                    position: relative !important;
                }

                .whatsup-translation-result::before {
                    content: "🌐 译文" !important;
                    display: block !important;
                    font-size: 11px !important;
                    color: #667781 !important;
                    margin-bottom: 4px !important;
                    font-weight: 500 !important;
                }

                .whatsup-translation-close {
                    position: absolute !important;
                    top: 6px !important;
                    right: 6px !important;
                    background: none !important;
                    border: none !important;
                    cursor: pointer !important;
                    color: #667781 !important;
                    font-size: 16px !important;
                    padding: 2px 4px !important;
                    line-height: 1 !important;
                }

                .whatsup-translation-close:hover {
                    color: #111b21 !important;
                }

                /* 深色主题翻译结果 */
                .dark .whatsup-translation-result {
                    background: #1c3c30 !important;
                    color: #e9edef !important;
                    border-left-color: #00a884 !important;
                }

                .dark .whatsup-translation-result::before {
                    color: #8696a0 !important;
                }

                .dark .whatsup-translation-close {
                    color: #8696a0 !important;
                }

                .dark .whatsup-translation-close:hover {
                    color: #e9edef !important;
                }

                /* 确保消息容器有相对定位 */
                .message-in, .message-out {
                    position: relative !important;
                }

                /* 加载动画 */
                .whatsup-translate-loading {
                    width: 14px !important;
                    height: 14px !important;
                    border: 2px solid #00a884 !important;
                    border-top-color: transparent !important;
                    border-radius: 50% !important;
                    animation: spin 0.6s linear infinite !important;
                }

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `;

            document.head.appendChild(style);
            console.log('[MessageTranslatorNative] ✅ 样式已注入');
        }

        /**
         * 开始监听消息
         */
        startObserving() {
            // 监听DOM变化
            this.observer = new MutationObserver((mutations) => {
                for (const mutation of mutations) {
                    for (const node of mutation.addedNodes) {
                        if (node.nodeType === 1) {
                            this.processMessage(node);
                        }
                    }
                }
            });

            // 查找消息容器
            const targetNode = document.body;
            this.observer.observe(targetNode, {
                childList: true,
                subtree: true
            });

            console.log('[MessageTranslatorNative] ✅ 开始监听消息');
        }

        /**
         * 处理现有消息
         */
        processExistingMessages() {
            const messages = document.querySelectorAll('.message-in, .message-out');
            console.log(`[MessageTranslatorNative] 找到 ${messages.length} 条现有消息`);
            
            messages.forEach(msg => this.processMessage(msg));
        }

        /**
         * 处理单条消息
         * @param {Element} element
         */
        processMessage(element) {
            // 查找消息容器
            let messageContainer = null;
            
            if (element.classList.contains('message-in') || element.classList.contains('message-out')) {
                messageContainer = element;
            } else {
                messageContainer = element.closest('.message-in, .message-out');
            }

            if (!messageContainer) return;
            
            // 检查是否已添加按钮
            if (messageContainer.querySelector('.whatsup-translate-container')) return;

            // 查找文本元素
            const textElement = messageContainer.querySelector('span._ao3e.selectable-text, span.selectable-text');
            if (!textElement || !textElement.textContent.trim()) return;

            // 添加翻译按钮
            this.addTranslateButton(messageContainer, textElement);
        }

        /**
         * 添加翻译按钮
         * @param {Element} messageContainer
         * @param {Element} textElement
         */
        addTranslateButton(messageContainer, textElement) {
            // 创建按钮容器
            const container = document.createElement('div');
            container.className = 'whatsup-translate-container';

            // 创建翻译按钮（只显示图标）
            const translateBtn = document.createElement('button');
            translateBtn.className = 'whatsup-translate-btn';
            translateBtn.title = 'Translate message'; // 工具提示
            translateBtn.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                    <path d="M2 12h20"/>
                </svg>
            `;

            // 点击事件
            translateBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                e.preventDefault();
                await this.translateMessage(messageContainer, textElement, translateBtn);
            });

            container.appendChild(translateBtn);

            // 找到消息气泡容器，将按钮插入到右侧外部
            const bubbleContainer = messageContainer.querySelector('._amk4');
            
            if (bubbleContainer) {
                // 确保容器有相对定位
                bubbleContainer.style.position = 'relative';
                bubbleContainer.appendChild(container);
                console.log('[MessageTranslatorNative] ✅ 已添加翻译按钮（气泡右侧）');
                return;
            }
            
            // 备用方案：查找其他消息容器
            const messageContent = messageContainer.querySelector('.copyable-text, ._amk6');
            if (messageContent) {
                const parent = messageContent.closest('div[class*="_amk"]');
                if (parent) {
                    parent.style.position = 'relative';
                    parent.appendChild(container);
                    console.log('[MessageTranslatorNative] ✅ 已添加翻译按钮（备用位置）');
                }
            }
        }

        /**
         * 翻译消息
         * @param {Element} messageContainer
         * @param {Element} textElement
         * @param {Element} button
         */
        async translateMessage(messageContainer, textElement, button) {
            const text = textElement.textContent.trim();

            // 检查是否已有翻译结果
            let resultCard = messageContainer.querySelector('.whatsup-translation-result');
            if (resultCard) {
                resultCard.remove();
                return;
            }

            // 显示加载状态
            const originalHTML = button.innerHTML;
            button.innerHTML = '<div class="whatsup-translate-loading"></div>';
            button.disabled = true;

            try {
                // 调用翻译API
                const translation = await this.translator.translateText(text);

                // 创建翻译结果卡片
                resultCard = document.createElement('div');
                resultCard.className = 'whatsup-translation-result';
                resultCard.innerHTML = `
                    <button class="whatsup-translation-close">×</button>
                    ${this.escapeHtml(translation)}
                `;

                // 关闭按钮事件
                resultCard.querySelector('.whatsup-translation-close').addEventListener('click', () => {
                    resultCard.remove();
                });

                // 插入翻译结果
                const textContainer = textElement.closest('.copyable-text, ._amk6');
                if (textContainer) {
                    textContainer.appendChild(resultCard);
                }

                // 恢复按钮
                button.innerHTML = originalHTML;
                button.disabled = false;

                console.log('[MessageTranslatorNative] ✅ 翻译完成');

            } catch (error) {
                console.error('[MessageTranslatorNative] ❌ 翻译失败:', error);
                
                // 恢复按钮
                button.innerHTML = originalHTML;
                button.disabled = false;

                if (typeof toastr !== 'undefined') {
                    toastr.error('翻译失败: ' + error.message);
                } else {
                    alert('翻译失败: ' + error.message);
                }
            }
        }

        /**
         * HTML转义
         * @param {string} text
         * @returns {string}
         */
        escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }
    }

    // 导出到全局
    window.MessageTranslatorNative = new MessageTranslatorNative();

    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => window.MessageTranslatorNative.init(), 3000);
        });
    } else {
        setTimeout(() => window.MessageTranslatorNative.init(), 3000);
    }

    console.log('[MessageTranslatorNative] 📦 Native UI module loaded');
})();
