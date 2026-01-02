/**
 * 复选框修复脚本
 * 修复复选框点击无法取消选中的问题
 */

(function checkboxFix() {
    console.log('☑️ [复选框修复] 开始修复复选框功能...');
    
    /**
     * 修复特定复选框
     */
    function fixCheckbox(checkboxId) {
        const checkbox = document.getElementById(checkboxId);
        if (!checkbox) {
            console.warn(`☑️ [复选框修复] 未找到复选框: ${checkboxId}`);
            return false;
        }
        
        console.log(`☑️ [复选框修复] 修复复选框: ${checkboxId}`);
        
        // 移除所有现有的事件监听器
        const newCheckbox = checkbox.cloneNode(true);
        checkbox.parentNode.replaceChild(newCheckbox, checkbox);
        
        // 重新添加事件监听器
        newCheckbox.addEventListener('click', function(event) {
            console.log(`☑️ [复选框修复] ${checkboxId} 被点击，当前状态:`, this.checked);
            
            // 确保状态正确切换
            setTimeout(() => {
                console.log(`☑️ [复选框修复] ${checkboxId} 点击后状态:`, this.checked);
                
                // 触发change事件
                const changeEvent = new Event('change', { bubbles: true });
                this.dispatchEvent(changeEvent);
                
                // 特殊处理定时发送复选框
                if (checkboxId === 'msgBroadcastScheduleEnabled') {
                    const container = document.getElementById('msgBroadcastScheduleContainer');
                    if (container) {
                        if (this.checked) {
                            container.style.display = 'block';
                            console.log('☑️ [复选框修复] 显示定时发送容器');
                        } else {
                            container.style.display = 'none';
                            console.log('☑️ [复选框修复] 隐藏定时发送容器');
                        }
                    }
                }
            }, 10);
        });
        
        // 添加强制切换功能
        newCheckbox.forceToggle = function() {
            this.checked = !this.checked;
            const changeEvent = new Event('change', { bubbles: true });
            this.dispatchEvent(changeEvent);
            console.log(`☑️ [复选框修复] ${checkboxId} 强制切换到:`, this.checked);
        };
        
        return true;
    }
    
    /**
     * 修复所有复选框
     */
    function fixAllCheckboxes() {
        const checkboxes = document.querySelectorAll('input[type="checkbox"]');
        let fixedCount = 0;
        
        checkboxes.forEach((checkbox, index) => {
            if (checkbox.id) {
                if (fixCheckbox(checkbox.id)) {
                    fixedCount++;
                }
            } else {
                // 为没有ID的复选框创建临时ID
                const tempId = `temp-checkbox-${index}`;
                checkbox.id = tempId;
                if (fixCheckbox(tempId)) {
                    fixedCount++;
                }
            }
        });
        
        console.log(`☑️ [复选框修复] 共修复 ${fixedCount} 个复选框`);
        return fixedCount;
    }
    
    /**
     * 监听DOM变化，自动修复新添加的复选框
     */
    function setupMutationObserver() {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        // 检查是否是复选框或包含复选框
                        const checkboxes = node.querySelectorAll ? 
                            node.querySelectorAll('input[type="checkbox"]') : [];
                        
                        if (node.type === 'checkbox') {
                            // 节点本身是复选框
                            if (node.id) {
                                fixCheckbox(node.id);
                            }
                        } else if (checkboxes.length > 0) {
                            // 节点包含复选框
                            checkboxes.forEach(checkbox => {
                                if (checkbox.id) {
                                    fixCheckbox(checkbox.id);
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
        
        console.log('👁️ [复选框修复] DOM变化监听已启动');
    }
    
    /**
     * 创建手动切换函数
     */
    function createManualToggle() {
        window.toggleCheckbox = function(checkboxId) {
            const checkbox = document.getElementById(checkboxId);
            if (checkbox) {
                if (checkbox.forceToggle) {
                    checkbox.forceToggle();
                } else {
                    checkbox.checked = !checkbox.checked;
                    const changeEvent = new Event('change', { bubbles: true });
                    checkbox.dispatchEvent(changeEvent);
                }
                console.log(`☑️ [手动切换] ${checkboxId} 切换到:`, checkbox.checked);
            } else {
                console.warn(`☑️ [手动切换] 未找到复选框: ${checkboxId}`);
            }
        };
        
        // 特殊函数：切换定时发送
        window.toggleScheduledSend = function() {
            window.toggleCheckbox('msgBroadcastScheduleEnabled');
        };
    }
    
    /**
     * 添加CSS修复
     */
    function addCSSFix() {
        const style = document.createElement('style');
        style.id = 'checkbox-fix-styles';
        style.textContent = `
            /* 确保复选框可点击 */
            input[type="checkbox"] {
                pointer-events: auto !important;
                user-select: none !important;
                -webkit-user-select: none !important;
                -moz-user-select: none !important;
                -ms-user-select: none !important;
            }
            
            /* 确保标签也可点击 */
            label[for] {
                cursor: pointer !important;
                pointer-events: auto !important;
            }
            
            /* 修复可能的z-index问题 */
            .custom-control-input {
                z-index: 1 !important;
                position: relative !important;
            }
            
            .custom-control-label {
                z-index: 2 !important;
                position: relative !important;
            }
        `;
        
        document.head.appendChild(style);
        console.log('🎨 [复选框修复] CSS修复样式已添加');
    }
    
    /**
     * 初始化修复
     */
    function init() {
        // 添加CSS修复
        addCSSFix();
        
        // 修复现有复选框
        setTimeout(() => {
            fixAllCheckboxes();
        }, 500);
        
        // 设置DOM监听
        setupMutationObserver();
        
        // 创建手动切换函数
        createManualToggle();
        
        // 特别关注定时发送复选框
        setTimeout(() => {
            fixCheckbox('msgBroadcastScheduleEnabled');
        }, 1000);
        
        console.log('✅ [复选框修复] 初始化完成');
    }
    
    /**
     * 手动修复函数
     */
    window.fixCheckboxes = function() {
        console.log('🔧 [手动修复] 开始手动修复复选框');
        init();
    };
    
    // 立即初始化
    init();
    
    // 延迟再次修复，确保所有元素都已加载
    setTimeout(init, 2000);
    setTimeout(init, 5000);
    
    console.log('✅ [复选框修复] 复选框修复脚本已加载');
    console.log('💡 [使用说明] 手动修复: window.fixCheckboxes()');
    console.log('💡 [使用说明] 切换定时发送: window.toggleScheduledSend()');
})();
