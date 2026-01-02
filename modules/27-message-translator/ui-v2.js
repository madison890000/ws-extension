/**
 * Message Translator - UI v2 (Original Style)
 * 消息翻译UI v2 - 原版样式
 * 参考WhatsApp原生翻译界面
 */

(function() {
    'use strict';

    class MessageTranslatorUIV2 {
        constructor() {
            this.translator = window.MessageTranslator;
            this.initialized = false;
            this.translatedMessages = new Map();
            this.currentMenu = null;
        }

        /**
         * 初始化UI
         */
        async init() {
            if (this.initialized) return;

            console.log('[MessageTranslatorUIV2] 🎨 Initializing with original style...');

            try {
                await this.translator.init();
                this.injectStyles();
                this.setupMessageObserver();
                this.initialized = true;
                
                console.log('[MessageTranslatorUIV2] ✅ UI initialized');

            } catch (error) {
                console.error('[MessageTranslatorUIV2] ❌ Initialization failed:', error);
            }
        }

        /**
         * 注入原版样式
         */
        injectStyles() {
            const style = document.createElement('style');
            style.id = 'message-translator-styles-v2';
            style.textContent = `
                /* 翻译菜单容器 - 原版样式 */
                .whatsup-translate-menu {
                    position: absolute;
                    top: -45px;
                    right: 8px;
                    background: #202c33;
                    border-radius: 8px;
                    padding: 6px 12px;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
                    z-index: 1000;
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    animation: translateMenuSlideIn 0.2s ease;
                }

                @keyframes translateMenuSlideIn {
                    from {
                        opacity: 0;
                        transform: translateY(5px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                .whatsup-translate-menu-text {
                    color: #aebac1;
                    font-size: 13px;
                    font-weight: 500;
                    white-space: nowrap;
                }

                /* 翻译按钮组 - 圆形图标样式 */
                .whatsup-translate-buttons {
                    position: absolute;
                    bottom: -35px;
                    left: 50%;
                    transform: translateX(-50%);
                    display: flex;
                    gap: 8px;
                    z-index: 1000;
                    animation: translateButtonsSlideIn 0.3s ease;
                }

                @keyframes translateButtonsSlideIn {
                    from {
                        opacity: 0;
                        transform: translateX(-50%) translateY(-5px);
                    }
                    to {
                        opacity: 1;
                        transform: translateX(-50%) translateY(0);
                    }
                }

                .whatsup-translate-btn {
                    width: 36px;
                    height: 36px;
                    border-radius: 50%;
                    border: none;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 18px;
                    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
                    transition: all 0.2s ease;
                }

                .whatsup-translate-btn:hover {
                    transform: scale(1.1);
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                }

                .whatsup-translate-btn.primary {
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                }

                .whatsup-translate-btn.secondary {
                    background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
                    color: white;
                }

                /* 翻译结果卡片 - 原版样式 */
                .whatsup-translation-card {
                    margin-top: 8px;
                    background: #1f2c34;
                    border-radius: 8px;
                    padding: 10px 12px;
                    border-left: 3px solid #667eea;
                    animation: translationCardSlideIn 0.3s ease;
                }

                @keyframes translationCardSlideIn {
                    from {
                        opacity: 0;
                        max-height: 0;
                        padding: 0 12px;
                    }
                    to {
                        opacity: 1;
                        max-height: 500px;
                        padding: 10px 12px;
                    }
                }

                .whatsup-translation-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 6px;
                }

                .whatsup-translation-label {
                    color: #8696a0;
                    font-size: 11px;
                    font-weight: 500;
                    display: flex;
                    align-items: center;
                    gap: 4px;
                }

                .whatsup-translation-close {
                    background: none;
                    border: none;
                    color: #8696a0;
                    font-size: 18px;
                    cursor: pointer;
                    padding: 0 4px;
                    line-height: 1;
                    transition: color 0.2s;
                }

                .whatsup-translation-close:hover {
                    color: #d1d7db;
                }

                .whatsup-translation-text {
                    color: #e9edef;
                    font-size: 14px;
                    line-height: 1.5;
                    word-wrap: break-word;
                }

                /* 浅色主题 */
                :not(.dark) .whatsup-translate-menu {
                    background: #ffffff;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
                }

                :not(.dark) .whatsup-translate-menu-text {
                    color: #54656f;
                }

                :not(.dark) .whatsup-translation-card {
                    background: #f0f2f5;
                }

                :not(.dark) .whatsup-translation-label {
                    color: #667781;
                }

                :not(.dark) .whatsup-translation-text {
                    color: #111b21;
                }

                :not(.dark) .whatsup-translation-close {
                    color: #667781;
                }

                :not(.dark) .whatsup-translation-close:hover {
                    color: #111b21;
                }

                /* 加载动画 */
                .whatsup-translate-loading {
                    width: 16px;
                    height: 16px;
                    border: 2px solid #667eea;
                    border-top-color: transparent;
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                }

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `;

            document.head.appendChild(style);
        }

        /**
         * 设置消息观察器
         */
        setupMessageObserver() {
            console.log('[MessageTranslatorUIV2] 设置消息观察器...');

            // 监听消息点击事件
            document.addEventListener('click', (e) => {
                // 查找消息容器
                const msgContainer = e.target.closest('[data-id]');
                
                if (msgContainer) {
                    const hasText = msgContainer.querySelector('span.selectable-text');
                    if (hasText) {
                        this.handleMessageClick(msgContainer, e);
                    }
                }

                // 点击其他地方关闭菜单
                if (!e.target.closest('.whatsup-translate-menu') && 
                    !e.target.closest('.whatsup-translate-buttons')) {
                    this.closeMenu();
                }
            }, true);

            console.log('[MessageTranslatorUIV2] ✅ 消息观察器已设置');
        }

        /**
         * 处理消息点击
         * @param {Element} msgContainer - 消息容器
         * @param {Event} e - 点击事件
         */
        handleMessageClick(msgContainer, e) {
            // 如果点击的是消息文本区域
            const textArea = e.target.closest('span.selectable-text');
            if (!textArea) return;

            // 如果消息已经有翻译菜单，不重复添加
            if (msgContainer.querySelector('.whatsup-translate-menu')) return;

            // 显示翻译菜单
            this.showTranslateMenu(msgContainer);
        }

        /**
         * 显示翻译菜单
         * @param {Element} msgContainer - 消息容器
         */
        showTranslateMenu(msgContainer) {
            // 关闭之前的菜单
            this.closeMenu();

            // 查找消息文本
            const textElement = msgContainer.querySelector('span.selectable-text');
            if (!textElement || !textElement.textContent.trim()) return;

            const text = textElement.textContent.trim();

            // 创建翻译菜单
            const menu = document.createElement('div');
            menu.className = 'whatsup-translate-menu';
            menu.innerHTML = `
                <span class="whatsup-translate-menu-text">Translate message</span>
            `;

            // 创建翻译按钮组
            const buttons = document.createElement('div');
            buttons.className = 'whatsup-translate-buttons';
            buttons.innerHTML = `
                <button class="whatsup-translate-btn primary" title="翻译为中文">
                    🌐
                </button>
                <button class="whatsup-translate-btn secondary" title="重新翻译">
                    🔄
                </button>
            `;

            // 找到合适的父容器
            const messageWrapper = textElement.closest('div[class*="copyable-text"]') || 
                                 textElement.parentElement;

            if (messageWrapper) {
                messageWrapper.style.position = 'relative';
                messageWrapper.appendChild(menu);
                messageWrapper.appendChild(buttons);

                // 按钮点击事件
                buttons.querySelector('.primary').addEventListener('click', async (e) => {
                    e.stopPropagation();
                    await this.translateMessage(msgContainer, textElement, text);
                });

                buttons.querySelector('.secondary').addEventListener('click', async (e) => {
                    e.stopPropagation();
                    // 清除缓存并重新翻译
                    const cacheKey = `auto:${this.translator.targetLanguage}:${text}`;
                    this.translator.translationCache.delete(cacheKey);
                    this.translatedMessages.delete(msgContainer.getAttribute('data-id'));
                    await this.translateMessage(msgContainer, textElement, text);
                });

                this.currentMenu = { menu, buttons, container: msgContainer };
            }
        }

        /**
         * 翻译消息
         * @param {Element} msgContainer - 消息容器
         * @param {Element} textElement - 文本元素
         * @param {string} text - 消息文本
         */
        async translateMessage(msgContainer, textElement, text) {
            const messageId = msgContainer.getAttribute('data-id');

            // 显示加载状态
            if (this.currentMenu && this.currentMenu.buttons) {
                const primaryBtn = this.currentMenu.buttons.querySelector('.primary');
                primaryBtn.innerHTML = '<div class="whatsup-translate-loading"></div>';
                primaryBtn.disabled = true;
            }

            try {
                // 调用翻译API
                const translation = await this.translator.translateText(text);

                // 创建翻译结果卡片
                const translationCard = this.createTranslationCard(translation, messageId);

                // 插入到消息下方
                const messageWrapper = textElement.closest('div[class*="copyable-text"]')?.parentElement ||
                                     textElement.parentElement.parentElement;
                
                if (messageWrapper) {
                    messageWrapper.appendChild(translationCard);
                }

                // 关闭菜单
                this.closeMenu();

                // 标记为已翻译
                this.translatedMessages.set(messageId, translation);

                // 显示通知
                if (typeof toastr !== 'undefined') {
                    toastr.success('翻译完成', '', { timeOut: 1000 });
                }

            } catch (error) {
                console.error('[MessageTranslatorUIV2] 翻译失败:', error);
                
                if (typeof toastr !== 'undefined') {
                    toastr.error('翻译失败: ' + error.message);
                }

                // 恢复按钮
                if (this.currentMenu && this.currentMenu.buttons) {
                    const primaryBtn = this.currentMenu.buttons.querySelector('.primary');
                    primaryBtn.innerHTML = '🌐';
                    primaryBtn.disabled = false;
                }
            }
        }

        /**
         * 创建翻译结果卡片
         * @param {string} translation - 翻译文本
         * @param {string} messageId - 消息ID
         * @returns {Element}
         */
        createTranslationCard(translation, messageId) {
            const card = document.createElement('div');
            card.className = 'whatsup-translation-card';
            card.innerHTML = `
                <div class="whatsup-translation-header">
                    <span class="whatsup-translation-label">
                        🌐 翻译 (${this.translator.targetLanguage})
                    </span>
                    <button class="whatsup-translation-close" title="关闭">✕</button>
                </div>
                <div class="whatsup-translation-text">${this.escapeHtml(translation)}</div>
            `;

            // 关闭按钮事件
            card.querySelector('.whatsup-translation-close').addEventListener('click', () => {
                card.remove();
                this.translatedMessages.delete(messageId);
            });

            return card;
        }

        /**
         * 关闭翻译菜单
         */
        closeMenu() {
            if (this.currentMenu) {
                this.currentMenu.menu?.remove();
                this.currentMenu.buttons?.remove();
                this.currentMenu = null;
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
    window.MessageTranslatorUIV2 = new MessageTranslatorUIV2();

    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => window.MessageTranslatorUIV2.init(), 3000);
        });
    } else {
        setTimeout(() => window.MessageTranslatorUIV2.init(), 3000);
    }

    console.log('[MessageTranslatorUIV2] 📦 UI v2 module loaded (Original Style)');
})();
