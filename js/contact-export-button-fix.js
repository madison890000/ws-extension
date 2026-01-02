/**
 * 联系人导出按钮修复脚本
 * 修复导出对话框中缺少导出按钮的问题
 */

(function contactExportButtonFix() {
    console.log('🔧 [按钮修复] 开始修复联系人导出按钮问题...');
    
    // 监听对话框创建
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    // 检查是否是联系人导出对话框
                    if (node.classList && node.classList.contains('ajs-dialog') || 
                        node.querySelector && node.querySelector('.ajs-dialog')) {
                        
                        const dialog = node.classList.contains('ajs-dialog') ? node : node.querySelector('.ajs-dialog');
                        
                        if (dialog && dialog.querySelector('.mdi-database-export')) {
                            console.log('🔍 [按钮修复] 检测到联系人导出对话框');
                            setTimeout(() => fixExportButtons(dialog), 100);
                        }
                    }
                }
            });
        });
    });
    
    // 开始监听
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
    
    /**
     * 修复导出按钮
     */
    function fixExportButtons(dialog) {
        try {
            const footer = dialog.querySelector('.ajs-footer');
            if (!footer) {
                console.warn('🔧 [按钮修复] 未找到对话框底部');
                return;
            }
            
            // 检查现有按钮
            let okButton = footer.querySelector('.ajs-button.ajs-ok');
            let cancelButton = footer.querySelector('.ajs-button.ajs-cancel');
            
            console.log('🔍 [按钮修复] 现有按钮状态:', {
                okButton: !!okButton,
                cancelButton: !!cancelButton,
                okVisible: okButton ? okButton.style.display !== 'none' : false,
                cancelVisible: cancelButton ? cancelButton.style.display !== 'none' : false
            });
            
            // 如果没有导出按钮，创建一个
            if (!okButton) {
                console.log('🔧 [按钮修复] 创建导出按钮');
                okButton = document.createElement('button');
                okButton.className = 'ajs-button ajs-ok';
                okButton.type = 'button';
                okButton.textContent = '导出';
                
                // 添加点击事件
                okButton.onclick = function() {
                    console.log('🚀 [按钮修复] 导出按钮被点击');
                    
                    // 触发原有的确认逻辑
                    const confirmEvent = new CustomEvent('alertify-confirm', {
                        detail: { dialog: dialog }
                    });
                    document.dispatchEvent(confirmEvent);
                    
                    // 或者直接调用导出逻辑
                    if (window.contactExportManager && typeof window.contactExportManager.handleExportConfirm === 'function') {
                        window.contactExportManager.handleExportConfirm();
                    }
                };
                
                // 插入到取消按钮前面
                if (cancelButton) {
                    footer.insertBefore(okButton, cancelButton);
                } else {
                    footer.appendChild(okButton);
                }
            }
            
            // 确保按钮可见和样式正确
            if (okButton) {
                okButton.style.display = 'inline-block';
                okButton.style.visibility = 'visible';
                okButton.style.marginRight = '10px';
                okButton.style.backgroundColor = '#28a745';
                okButton.style.color = 'white';
                okButton.style.border = '1px solid #28a745';
                okButton.style.padding = '8px 16px';
                okButton.style.borderRadius = '4px';
                okButton.style.cursor = 'pointer';
                okButton.textContent = '导出';
                
                // 添加悬停效果
                okButton.onmouseover = function() {
                    this.style.backgroundColor = '#218838';
                };
                okButton.onmouseout = function() {
                    this.style.backgroundColor = '#28a745';
                };
            }
            
            if (cancelButton) {
                cancelButton.style.display = 'inline-block';
                cancelButton.style.visibility = 'visible';
                cancelButton.textContent = '关闭';
            }
            
            console.log('✅ [按钮修复] 导出按钮修复完成');
            
        } catch (error) {
            console.error('❌ [按钮修复] 修复失败:', error);
        }
    }
    
    /**
     * 手动修复当前对话框
     */
    window.fixContactExportButtons = function() {
        const dialogs = document.querySelectorAll('.ajs-dialog');
        dialogs.forEach(dialog => {
            if (dialog.querySelector('.mdi-database-export')) {
                console.log('🔧 [手动修复] 修复联系人导出对话框按钮');
                fixExportButtons(dialog);
            }
        });
    };
    
    // 自动检查现有对话框
    setTimeout(() => {
        const existingDialogs = document.querySelectorAll('.ajs-dialog');
        existingDialogs.forEach(dialog => {
            if (dialog.querySelector('.mdi-database-export')) {
                console.log('🔍 [按钮修复] 发现现有的联系人导出对话框');
                fixExportButtons(dialog);
            }
        });
    }, 500);
    
    console.log('✅ [按钮修复] 联系人导出按钮修复脚本已加载');
    console.log('💡 [使用说明] 如果按钮仍未显示，请运行: window.fixContactExportButtons()');
})();
