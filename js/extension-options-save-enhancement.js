/**
 * 扩展选项保存功能增强
 * 优化保存后的页面刷新体验
 */

(function extensionOptionsSaveEnhancement() {
    console.log('🔧 [保存增强] 开始增强扩展选项保存功能...');
    
    /**
     * 增强保存功能
     */
    function enhanceSaveFunction() {
        // 检查是否存在ExtensionOptionsUI
        if (!window.ExtensionOptionsUI) {
            console.warn('🔧 [保存增强] ExtensionOptionsUI未找到，稍后重试');
            return false;
        }
        
        // 保存原始的保存函数
        const originalSaveSettings = window.ExtensionOptionsUI.saveSettings;
        if (!originalSaveSettings) {
            console.warn('🔧 [保存增强] 原始保存函数未找到');
            return false;
        }
        
        // 创建增强的保存函数
        window.ExtensionOptionsUI.saveSettings = function() {
            console.log('💾 [保存增强] 开始保存设置...');
            
            try {
                // 获取当前保存的语言
                let oldLanguage = null;
                try {
                    const savedSettings = localStorage.getItem('whatsup-extension-settings');
                    if (savedSettings) {
                        const parsed = JSON.parse(savedSettings);
                        oldLanguage = parsed.currentLanguage;
                    }
                } catch (e) {
                    console.warn('Failed to get old language:', e);
                }
                
                const settings = {};
                
                // 收集所有设置
                const checkboxes = document.querySelectorAll('#direct-extension-options-modal input[type="checkbox"]');
                checkboxes.forEach(checkbox => {
                    const key = checkbox.id.replace('direct-', '');
                    settings[key] = checkbox.checked;
                });
                
                const selects = document.querySelectorAll('#direct-extension-options-modal select');
                selects.forEach(select => {
                    const key = select.id.replace('direct-', '');
                    settings[key] = select.value;
                });
                
                // 检查语言是否改变
                const newLanguage = settings.currentLanguage;
                const languageChanged = oldLanguage !== newLanguage;
                
                // 保存到localStorage
                localStorage.setItem('whatsup-extension-settings', JSON.stringify(settings));
                
                console.log('✅ [保存增强] 设置已保存到localStorage');
                
                // 取消保存成功提示，直接刷新
                // showEnhancedSaveNotification(languageChanged);
                
                // 关闭模态框
                closeModal();
                
                // 立即刷新页面
                setTimeout(() => {
                    console.log('🔄 [保存增强] 正在刷新页面...');
                    window.location.reload();
                }, 200);
                
            } catch (error) {
                console.error('❌ [保存增强] 保存失败:', error);
                showErrorNotification('保存失败', '设置保存失败，请重试');
            }
        };
        
        console.log('✅ [保存增强] 保存函数已增强');
        return true;
    }
    
    /**
     * 显示增强的保存成功通知
     */
    function showEnhancedSaveNotification(languageChanged) {
        const message = languageChanged ? 
            '语言设置已更改，正在刷新页面应用新设置...' : 
            '设置已保存，正在刷新页面...';
            
        // 尝试使用不同的通知方式
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'success',
                title: '设置保存成功',
                text: message,
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 2000,
                timerProgressBar: true
            });
        } else if (typeof toastr !== 'undefined') {
            toastr.success(message, '设置保存成功');
        } else {
            // 创建自定义通知
            createCustomNotification('设置保存成功', message, 'success');
        }
    }
    
    /**
     * 显示错误通知
     */
    function showErrorNotification(title, message) {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'error',
                title: title,
                text: message,
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000
            });
        } else if (typeof toastr !== 'undefined') {
            toastr.error(message, title);
        } else {
            createCustomNotification(title, message, 'error');
        }
    }
    
    /**
     * 创建自定义通知
     */
    function createCustomNotification(title, message, type) {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#28a745' : '#dc3545'};
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 350px;
            animation: slideInRight 0.3s ease-out;
        `;
        
        notification.innerHTML = `
            <div style="font-weight: 600; margin-bottom: 5px;">${title}</div>
            <div style="font-size: 14px; opacity: 0.9;">${message}</div>
        `;
        
        // 添加动画样式
        if (!document.getElementById('custom-notification-styles')) {
            const style = document.createElement('style');
            style.id = 'custom-notification-styles';
            style.textContent = `
                @keyframes slideInRight {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                @keyframes slideOutRight {
                    from {
                        transform: translateX(0);
                        opacity: 1;
                    }
                    to {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
        
        document.body.appendChild(notification);
        
        // 自动移除通知
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease-in';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 2500);
    }
    
    /**
     * 关闭模态框
     */
    function closeModal() {
        const modal = document.getElementById('direct-extension-options-modal');
        if (modal) {
            modal.remove();
        }
    }
    
    /**
     * 监听保存按钮点击
     */
    function setupSaveButtonListener() {
        // 使用事件委托监听保存按钮
        document.addEventListener('click', function(event) {
            const target = event.target;
            
            // 检查是否是保存按钮
            if (target && (
                target.textContent === '保存' || 
                target.textContent === 'Save' ||
                target.classList.contains('save-settings-btn') ||
                target.id === 'save-settings-btn'
            )) {
                console.log('🔍 [保存增强] 检测到保存按钮点击');
                
                // 如果增强功能还未应用，立即应用
                if (!window.ExtensionOptionsUI || !window.ExtensionOptionsUI.saveSettings.enhanced) {
                    if (enhanceSaveFunction()) {
                        window.ExtensionOptionsUI.saveSettings.enhanced = true;
                    }
                }
            }
        });
    }
    
    /**
     * 初始化增强功能
     */
    function init() {
        // 尝试增强保存功能
        if (enhanceSaveFunction()) {
            window.ExtensionOptionsUI.saveSettings.enhanced = true;
        }
        
        // 设置保存按钮监听
        setupSaveButtonListener();
        
        console.log('✅ [保存增强] 初始化完成');
    }
    
    /**
     * 手动触发增强
     */
    window.enhanceExtensionOptionsSave = function() {
        console.log('🔧 [手动增强] 开始手动增强保存功能');
        init();
    };
    
    // 延迟初始化，确保ExtensionOptionsUI已加载
    setTimeout(init, 1000);
    setTimeout(init, 3000);
    setTimeout(init, 5000);
    
    console.log('✅ [保存增强] 扩展选项保存增强脚本已加载');
    console.log('💡 [使用说明] 如果保存功能仍有问题，请运行: window.enhanceExtensionOptionsSave()');
})();
