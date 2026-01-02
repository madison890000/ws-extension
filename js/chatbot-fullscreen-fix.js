/**
 * 聊天机器人流程编辑器全屏修复
 * 确保聊天机器人流程编辑器能够正确全屏显示
 */

(function chatbotFullscreenFix() {
    console.log('🤖 [聊天机器人全屏修复] 开始修复全屏显示...');
    
    /**
     * 强制设置对话框全屏
     */
    function forceFullscreen(dialogElement) {
        if (!dialogElement) return false;
        
        console.log('🤖 [聊天机器人全屏修复] 强制设置全屏尺寸');
        
        // 添加特定标识
        dialogElement.setAttribute('data-chatbot-flow', 'true');
        
        // 设置对话框全屏贴顶样式
        dialogElement.style.cssText = `
            width: 100vw !important;
            height: 100vh !important;
            max-width: 100vw !important;
            max-height: 100vh !important;
            top: 0 !important;
            left: 0 !important;
            position: fixed !important;
            z-index: 10000 !important;
            margin: 0 !important;
            transform: none !important;
            border: none !important;
            border-radius: 0 !important;
        `;
        
        // 设置内容区域样式
        const contentElement = dialogElement.querySelector('.ajs-content');
        if (contentElement) {
            contentElement.style.cssText = `
                height: calc(100vh - 120px) !important;
                max-height: calc(100vh - 120px) !important;
                min-height: calc(100vh - 120px) !important;
                overflow: auto !important;
                padding: 10px !important;
            `;
        }
        
        // 设置头部样式
        const headerElement = dialogElement.querySelector('.ajs-header');
        if (headerElement) {
            headerElement.style.cssText = `
                padding: 10px 15px !important;
                border-bottom: 1px solid #dee2e6 !important;
            `;
        }
        
        // 设置底部按钮区域样式
        const footerElement = dialogElement.querySelector('.ajs-footer');
        if (footerElement) {
            footerElement.style.cssText = `
                padding: 10px 15px !important;
                border-top: 1px solid #dee2e6 !important;
                background: #f8f9fa !important;
            `;
        }
        
        // 设置编辑器容器样式
        const editorContainer = dialogElement.querySelector('#drawflow');
        if (editorContainer) {
            editorContainer.style.cssText = `
                width: 100% !important;
                height: calc(100vh - 200px) !important;
                min-height: calc(100vh - 200px) !important;
                border: 1px solid #dee2e6 !important;
                border-radius: 4px !important;
                background: #ffffff !important;
            `;
        }
        
        // 设置工具栏样式
        const toolbar = dialogElement.querySelector('.chatbot-toolbar');
        if (toolbar) {
            toolbar.style.cssText = `
                margin-bottom: 10px !important;
                padding: 10px !important;
                background: #f8f9fa !important;
                border: 1px solid #dee2e6 !important;
                border-radius: 4px !important;
            `;
        }
        
        return true;
    }
    
    /**
     * 监听聊天机器人对话框创建
     */
    function setupChatbotDialogListener() {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        // 检查是否是聊天机器人流程编辑器对话框
                        if (node.classList && node.classList.contains('ajs-dialog')) {
                            const title = node.querySelector('.ajs-title');
                            if (title && (title.textContent.includes('机器人流程') || title.textContent.includes('Chatbot Flow') || title.innerHTML.includes('mdi-robot'))) {
                                console.log('🤖 [聊天机器人全屏修复] 检测到聊天机器人流程编辑器对话框');
                                setTimeout(() => forceFullscreen(node), 100);
                                setTimeout(() => forceFullscreen(node), 500);
                            }
                        }
                        
                        // 检查是否包含聊天机器人流程编辑器对话框
                        const chatbotDialog = node.querySelector && node.querySelector('.ajs-dialog');
                        if (chatbotDialog) {
                            const title = chatbotDialog.querySelector('.ajs-title');
                            if (title && (title.textContent.includes('机器人流程') || title.textContent.includes('Chatbot Flow') || title.innerHTML.includes('mdi-robot'))) {
                                console.log('🤖 [聊天机器人全屏修复] 检测到包含聊天机器人流程编辑器对话框的元素');
                                setTimeout(() => forceFullscreen(chatbotDialog), 100);
                                setTimeout(() => forceFullscreen(chatbotDialog), 500);
                            }
                        }
                    }
                });
            });
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
        
        console.log('👁️ [聊天机器人全屏修复] DOM监听已启动');
    }
    
    /**
     * 修复现有的聊天机器人对话框
     */
    function fixExistingChatbotDialogs() {
        const dialogs = document.querySelectorAll('.ajs-dialog');
        let fixedCount = 0;
        
        dialogs.forEach(dialog => {
            const title = dialog.querySelector('.ajs-title');
            if (title && (title.textContent.includes('机器人流程') || title.textContent.includes('Chatbot Flow') || title.innerHTML.includes('mdi-robot'))) {
                if (forceFullscreen(dialog)) {
                    fixedCount++;
                }
            }
        });
        
        if (fixedCount > 0) {
            console.log(`🤖 [聊天机器人全屏修复] 修复了 ${fixedCount} 个现有对话框`);
        }
        
        return fixedCount;
    }
    
    /**
     * 增强ChatbotFlowUI的show方法
     */
    function enhanceChatbotFlowUI() {
        if (window.ChatbotFlowUI) {
            const originalShow = window.ChatbotFlowUI.prototype.show;
            
            window.ChatbotFlowUI.prototype.show = function() {
                console.log('🤖 [聊天机器人全屏修复] 拦截ChatbotFlowUI.show()');
                
                // 调用原始方法
                const result = originalShow.call(this);
                
                // 延迟应用全屏修复
                setTimeout(() => {
                    fixExistingChatbotDialogs();
                }, 200);
                
                setTimeout(() => {
                    fixExistingChatbotDialogs();
                }, 1000);
                
                return result;
            };
            
            console.log('🤖 [聊天机器人全屏修复] ChatbotFlowUI.show() 已增强');
        }
    }
    
    /**
     * 添加CSS修复样式
     */
    function addCSSFix() {
        const style = document.createElement('style');
        style.id = 'chatbot-fullscreen-fix-styles';
        style.textContent = `
            /* 聊天机器人流程编辑器对话框全屏贴顶修复 */
            .ajs-dialog[data-chatbot-flow="true"] {
                width: 100vw !important;
                height: 100vh !important;
                max-width: 100vw !important;
                max-height: 100vh !important;
                top: 0 !important;
                left: 0 !important;
                position: fixed !important;
                z-index: 10000 !important;
                margin: 0 !important;
                transform: none !important;
                border: none !important;
                border-radius: 0 !important;
            }
            
            /* 聊天机器人流程编辑器内容区域 */
            .ajs-dialog[data-chatbot-flow="true"] .ajs-content {
                height: calc(100vh - 120px) !important;
                max-height: calc(100vh - 120px) !important;
                min-height: calc(100vh - 120px) !important;
                overflow: auto !important;
                padding: 10px !important;
            }
            
            /* Drawflow编辑器容器 */
            #drawflow {
                width: 100% !important;
                height: calc(100vh - 200px) !important;
                min-height: calc(100vh - 200px) !important;
                border: 1px solid #dee2e6 !important;
                border-radius: 4px !important;
                background: #ffffff !important;
            }
            
            /* 工具栏样式 */
            .chatbot-toolbar {
                margin-bottom: 10px !important;
                padding: 10px !important;
                background: #f8f9fa !important;
                border: 1px solid #dee2e6 !important;
                border-radius: 4px !important;
            }
            
            /* 确保对话框在最顶层 */
            .ajs-dialog {
                z-index: 10000 !important;
            }
        `;
        
        document.head.appendChild(style);
        console.log('🎨 [聊天机器人全屏修复] CSS修复样式已添加');
    }
    
    /**
     * 手动修复函数
     */
    window.fixChatbotFullscreen = function() {
        console.log('🔧 [手动修复] 开始手动修复聊天机器人全屏');
        fixExistingChatbotDialogs();
        enhanceChatbotFlowUI();
    };
    
    /**
     * 初始化修复
     */
    function init() {
        // 添加CSS修复
        addCSSFix();
        
        // 设置DOM监听
        setupChatbotDialogListener();
        
        // 增强ChatbotFlowUI
        setTimeout(enhanceChatbotFlowUI, 1000);
        setTimeout(enhanceChatbotFlowUI, 3000);
        
        // 修复现有对话框
        setTimeout(fixExistingChatbotDialogs, 500);
        
        console.log('✅ [聊天机器人全屏修复] 初始化完成');
    }
    
    // 立即初始化
    init();
    
    console.log('✅ [聊天机器人全屏修复] 聊天机器人全屏修复脚本已加载');
    console.log('💡 [使用说明] 手动修复: window.fixChatbotFullscreen()');
})();
