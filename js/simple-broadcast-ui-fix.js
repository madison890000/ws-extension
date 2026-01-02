/**
 * 简洁的消息群发UI修复
 * 直接替换现有对话框，保持原有色调
 */

(function simpleBroadcastUIFix() {
    console.log('🔧 [简洁UI修复] 开始修复消息群发UI...');
    
    /**
     * 添加简洁的修复样式
     */
    function addSimpleFixStyles() {
        const style = document.createElement('style');
        style.id = 'simple-broadcast-ui-fix';
        style.textContent = `
/* 消息群发对话框修复样式 */
.ajs-dialog .msg-broadcast-container {
    max-width: none !important;
    width: 100% !important;
    padding: 0 !important;
    margin: 0 !important;
}

/* 修复卡片布局 */
.msg-broadcast-container .card {
    margin-bottom: 0 !important;
    border-radius: 0 !important;
    border: none !important;
    box-shadow: none !important;
}

.msg-broadcast-container .card-body {
    padding: 20px !important;
}

/* 修复行布局，防止错位 */
.msg-broadcast-container .row {
    margin-left: 0 !important;
    margin-right: 0 !important;
    display: flex !important;
    flex-wrap: wrap !important;
    align-items: center !important;
}

.msg-broadcast-container .col-2,
.msg-broadcast-container .col-3,
.msg-broadcast-container .col-6,
.msg-broadcast-container .col-10 {
    padding-left: 8px !important;
    padding-right: 8px !important;
    flex: none !important;
}

.msg-broadcast-container .col-2 {
    width: 16.666667% !important;
    min-width: 120px !important;
}

.msg-broadcast-container .col-3 {
    width: 25% !important;
    min-width: 150px !important;
}

.msg-broadcast-container .col-6 {
    width: 50% !important;
    min-width: 200px !important;
}

.msg-broadcast-container .col-10 {
    width: 83.333333% !important;
    flex: 1 !important;
}

/* 修复表单控件 */
.msg-broadcast-container .form-control {
    width: 100% !important;
    padding: 8px 12px !important;
    border: 1px solid #ced4da !important;
    border-radius: 4px !important;
    font-size: 14px !important;
    line-height: 1.5 !important;
}

.msg-broadcast-container .form-control:focus {
    border-color: #007bff !important;
    box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25) !important;
}

/* 修复按钮组 */
.msg-broadcast-container .btn-group {
    display: flex !important;
    width: 100% !important;
}

.msg-broadcast-container .btn-group .btn {
    flex: 1 !important;
    margin: 0 2px !important;
    padding: 6px 12px !important;
    font-size: 12px !important;
    border-radius: 4px !important;
}

/* 修复复选框和单选框 */
.msg-broadcast-container .custom-control {
    display: flex !important;
    align-items: center !important;
    margin-bottom: 8px !important;
}

.msg-broadcast-container .custom-control-input {
    margin-right: 8px !important;
}

.msg-broadcast-container .custom-control-label {
    margin-bottom: 0 !important;
    cursor: pointer !important;
}

/* 修复下拉选择器 */
.msg-broadcast-container select.form-control {
    height: auto !important;
    min-height: 38px !important;
}

/* 修复文本域 */
.msg-broadcast-container textarea.form-control {
    resize: vertical !important;
    min-height: 80px !important;
}

/* 修复拖拽区域 */
.msg-broadcast-container .dropzone {
    border: 2px dashed #007bff !important;
    border-radius: 6px !important;
    padding: 20px !important;
    text-align: center !important;
    background: #f8f9fa !important;
    margin: 10px 0 !important;
}

.msg-broadcast-container .dropzone:hover {
    border-color: #0056b3 !important;
    background: #e9ecef !important;
}

/* 修复变量标签 */
.msg-broadcast-container .badge {
    margin: 2px 4px !important;
    padding: 4px 8px !important;
    cursor: pointer !important;
    border-radius: 12px !important;
}

.msg-broadcast-container .badge:hover {
    transform: translateY(-1px) !important;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1) !important;
}

/* 修复分隔线 */
.msg-broadcast-container hr {
    margin: 16px 0 !important;
    border-top: 1px solid #dee2e6 !important;
}

/* 修复标签 */
.msg-broadcast-container label {
    font-weight: 500 !important;
    color: #495057 !important;
    margin-bottom: 4px !important;
    display: block !important;
}

/* 修复小文本 */
.msg-broadcast-container .form-text {
    font-size: 12px !important;
    color: #6c757d !important;
    margin-top: 4px !important;
}

/* 响应式修复 */
@media (max-width: 768px) {
    .msg-broadcast-container .col-2,
    .msg-broadcast-container .col-3,
    .msg-broadcast-container .col-6,
    .msg-broadcast-container .col-10 {
        width: 100% !important;
        margin-bottom: 8px !important;
        min-width: auto !important;
    }
    
    .msg-broadcast-container .row {
        flex-direction: column !important;
        align-items: stretch !important;
    }
    
    .msg-broadcast-container .btn-group {
        flex-direction: column !important;
    }
    
    .msg-broadcast-container .btn-group .btn {
        margin: 2px 0 !important;
    }
}

/* 确保对话框合适的尺寸 */
.ajs-dialog:has(.msg-broadcast-container) {
    width: 85vw !important;
    max-width: 1000px !important;
    height: 80vh !important;
    max-height: 800px !important;
}

.ajs-dialog:has(.msg-broadcast-container) .ajs-content {
    height: calc(80vh - 120px) !important;
    overflow-y: auto !important;
    padding: 0 !important;
}

/* 修复Selectize插件样式 */
.msg-broadcast-container .selectize-control {
    margin-bottom: 8px !important;
}

.msg-broadcast-container .selectize-input {
    border: 1px solid #ced4da !important;
    border-radius: 4px !important;
    padding: 8px 12px !important;
    min-height: 38px !important;
}

.msg-broadcast-container .selectize-input:focus {
    border-color: #007bff !important;
    box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25) !important;
}
`;
        
        document.head.appendChild(style);
        console.log('🎨 [简洁UI修复] 修复样式已添加');
    }

    /**
     * 修复现有的消息群发对话框
     */
    function fixExistingBroadcastDialog() {
        const broadcastDialog = document.querySelector('.ajs-dialog:has(.msg-broadcast-container)');
        if (broadcastDialog) {
            console.log('🔧 [简洁UI修复] 发现消息群发对话框，应用修复');
            
            // 强制应用样式
            broadcastDialog.style.cssText = `
                width: 85vw !important;
                max-width: 1000px !important;
                height: 80vh !important;
                max-height: 800px !important;
                top: 10vh !important;
                left: 7.5vw !important;
                position: fixed !important;
                z-index: 10000 !important;
            `;
            
            const content = broadcastDialog.querySelector('.ajs-content');
            if (content) {
                content.style.cssText = `
                    height: calc(80vh - 120px) !important;
                    overflow-y: auto !important;
                    padding: 0 !important;
                `;
            }
            
            return true;
        }
        return false;
    }

    /**
     * 监听消息群发对话框创建
     */
    function watchForBroadcastDialog() {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        // 检查是否是消息群发对话框
                        if (node.classList && node.classList.contains('ajs-dialog')) {
                            const broadcastContainer = node.querySelector('.msg-broadcast-container');
                            if (broadcastContainer) {
                                console.log('🔧 [简洁UI修复] 检测到新的消息群发对话框');
                                setTimeout(() => fixExistingBroadcastDialog(), 100);
                            }
                        }
                        
                        // 检查子节点
                        const broadcastDialog = node.querySelector && node.querySelector('.ajs-dialog .msg-broadcast-container');
                        if (broadcastDialog) {
                            console.log('🔧 [简洁UI修复] 检测到包含消息群发的元素');
                            setTimeout(() => fixExistingBroadcastDialog(), 100);
                        }
                    }
                });
            });
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
        
        console.log('👁️ [简洁UI修复] 开始监听消息群发对话框');
    }

    /**
     * 增强MessageBroadcastUI的show方法
     */
    function enhanceMessageBroadcastShow() {
        if (window.MessageBroadcastUI && window.MessageBroadcastUI.show) {
            const originalShow = window.MessageBroadcastUI.show;
            
            window.MessageBroadcastUI.show = function() {
                console.log('🔧 [简洁UI修复] 拦截MessageBroadcastUI.show()');
                
                // 调用原始方法
                const result = originalShow.call(this);
                
                // 延迟应用修复
                setTimeout(() => {
                    fixExistingBroadcastDialog();
                }, 200);
                
                setTimeout(() => {
                    fixExistingBroadcastDialog();
                }, 500);
                
                return result;
            };
            
            console.log('🔧 [简洁UI修复] MessageBroadcastUI.show() 已增强');
        }
    }

    /**
     * 手动修复函数
     */
    window.fixBroadcastUILayout = function() {
        console.log('🔧 [手动修复] 修复消息群发UI布局');
        addSimpleFixStyles();
        fixExistingBroadcastDialog();
        enhanceMessageBroadcastShow();
    };

    /**
     * 初始化修复
     */
    function init() {
        // 添加修复样式
        addSimpleFixStyles();
        
        // 监听新对话框
        watchForBroadcastDialog();
        
        // 增强show方法
        setTimeout(() => {
            enhanceMessageBroadcastShow();
        }, 1000);
        
        setTimeout(() => {
            enhanceMessageBroadcastShow();
        }, 3000);
        
        // 修复现有对话框
        setTimeout(() => {
            fixExistingBroadcastDialog();
        }, 500);
        
        console.log('✅ [简洁UI修复] 初始化完成');
    }

    // 立即初始化
    init();
    
    console.log('✅ [简洁UI修复] 消息群发UI修复已加载');
    console.log('💡 [使用说明] 手动修复: window.fixBroadcastUILayout()');
})();
