/**
 * 聊天机器人流程编辑器专用修复
 * 只修复聊天机器人流程编辑器，不影响其他对话框
 */

(function chatbotSpecificFix() {
    console.log('🎯 [聊天机器人专用修复] 开始精确修复...');
    
    /**
     * 检查是否是聊天机器人流程编辑器对话框
     */
    function isChatbotFlowDialog(dialog) {
        if (!dialog) return false;
        
        const title = dialog.querySelector('.ajs-title');
        if (!title) return false;
        
        // 检查标题内容
        const titleText = title.textContent || '';
        const titleHTML = title.innerHTML || '';
        
        return (
            titleText.includes('机器人流程') ||
            titleText.includes('Chatbot Flow') ||
            titleHTML.includes('mdi-robot') ||
            dialog.hasAttribute('data-chatbot-flow')
        );
    }
    
    /**
     * 应用全屏样式到聊天机器人对话框
     */
    function applyChatbotFullscreen(dialog) {
        if (!isChatbotFlowDialog(dialog)) {
            console.log('🎯 [聊天机器人专用修复] 跳过非聊天机器人对话框');
            return false;
        }
        
        console.log('🎯 [聊天机器人专用修复] 应用全屏样式到聊天机器人对话框');
        
        // 添加标识
        dialog.setAttribute('data-chatbot-flow', 'true');
        
        // 应用全屏样式
        dialog.style.cssText = `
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
        
        // 修复内容区域
        const content = dialog.querySelector('.ajs-content');
        if (content) {
            content.style.cssText = `
                height: calc(100vh - 120px) !important;
                max-height: calc(100vh - 120px) !important;
                min-height: calc(100vh - 120px) !important;
                overflow: auto !important;
                padding: 10px !important;
            `;
        }
        
        // 修复编辑器容器
        const drawflow = dialog.querySelector('#drawflow');
        if (drawflow) {
            drawflow.style.cssText = `
                width: 100% !important;
                height: calc(100vh - 200px) !important;
                min-height: calc(100vh - 200px) !important;
                border: 1px solid #dee2e6 !important;
                border-radius: 4px !important;
                background: #ffffff !important;
            `;
        }
        
        return true;
    }
    
    /**
     * 修复当前所有聊天机器人对话框
     */
    function fixCurrentChatbotDialogs() {
        const allDialogs = document.querySelectorAll('.ajs-dialog');
        let fixedCount = 0;
        
        allDialogs.forEach(dialog => {
            if (applyChatbotFullscreen(dialog)) {
                fixedCount++;
            }
        });
        
        console.log(`🎯 [聊天机器人专用修复] 修复了 ${fixedCount} 个聊天机器人对话框`);
        return fixedCount;
    }
    
    /**
     * 监听新的聊天机器人对话框
     */
    function watchForChatbotDialogs() {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        // 检查节点本身
                        if (node.classList && node.classList.contains('ajs-dialog')) {
                            if (isChatbotFlowDialog(node)) {
                                setTimeout(() => applyChatbotFullscreen(node), 100);
                            }
                        }
                        
                        // 检查子节点
                        const dialogs = node.querySelectorAll && node.querySelectorAll('.ajs-dialog');
                        if (dialogs) {
                            dialogs.forEach(dialog => {
                                if (isChatbotFlowDialog(dialog)) {
                                    setTimeout(() => applyChatbotFullscreen(dialog), 100);
                                }
                            });
                        }
                    }
                });
            });
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
        
        console.log('👁️ [聊天机器人专用修复] 开始监听新的聊天机器人对话框');
    }
    
    /**
     * 手动修复函数
     */
    window.fixChatbotDialogsOnly = function() {
        console.log('🔧 [手动修复] 只修复聊天机器人对话框');
        return fixCurrentChatbotDialogs();
    };
    
    /**
     * 恢复所有对话框到默认状态
     */
    window.restoreAllDialogs = function() {
        console.log('🔄 [恢复对话框] 恢复所有对话框到默认状态');
        
        const allDialogs = document.querySelectorAll('.ajs-dialog');
        allDialogs.forEach(dialog => {
            // 移除聊天机器人标识
            dialog.removeAttribute('data-chatbot-flow');
            
            // 重置样式
            dialog.style.cssText = '';
            
            const content = dialog.querySelector('.ajs-content');
            if (content) {
                content.style.cssText = '';
            }
            
            const drawflow = dialog.querySelector('#drawflow');
            if (drawflow) {
                drawflow.style.cssText = '';
            }
        });
        
        console.log('✅ [恢复对话框] 所有对话框已恢复默认状态');
    };
    
    // 立即修复现有对话框
    fixCurrentChatbotDialogs();
    
    // 开始监听新对话框
    watchForChatbotDialogs();
    
    console.log('✅ [聊天机器人专用修复] 专用修复脚本已加载');
    console.log('💡 [使用说明] 只修复聊天机器人: window.fixChatbotDialogsOnly()');
    console.log('💡 [使用说明] 恢复所有对话框: window.restoreAllDialogs()');
})();
