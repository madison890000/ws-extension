/**
 * 静默保存修复 - 移除所有保存提示
 * 点击保存后直接刷新页面，不显示任何通知
 */

(function silentSaveFix() {
    console.log('🔇 [静默保存] 开始应用静默保存修复...');
    
    /**
     * 创建静默保存函数
     */
    function createSilentSaveFunction() {
        return function() {
            console.log('💾 [静默保存] 开始保存设置...');
            
            try {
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
                
                // 保存到localStorage
                localStorage.setItem('whatsup-extension-settings', JSON.stringify(settings));
                
                console.log('✅ [静默保存] 设置已保存');
                
                // 关闭模态框
                const modal = document.getElementById('direct-extension-options-modal');
                if (modal) {
                    modal.remove();
                }
                
                // 立即刷新页面，无任何提示
                setTimeout(() => {
                    console.log('🔄 [静默保存] 静默刷新页面...');
                    window.location.reload();
                }, 100);
                
            } catch (error) {
                console.error('❌ [静默保存] 保存失败:', error);
                // 即使出错也不显示提示，只在控制台记录
            }
        };
    }
    
    /**
     * 应用静默保存
     */
    function applySilentSave() {
        // 检查ExtensionOptionsUI是否存在
        if (window.ExtensionOptionsUI) {
            // 替换保存函数
            window.ExtensionOptionsUI.saveSettings = createSilentSaveFunction();
            console.log('✅ [静默保存] 已替换ExtensionOptionsUI.saveSettings');
            return true;
        }
        return false;
    }
    
    /**
     * 监听保存按钮点击事件
     */
    function setupSilentSaveListener() {
        document.addEventListener('click', function(event) {
            const target = event.target;
            
            // 检查是否是保存按钮
            if (target && (
                target.textContent === '保存' || 
                target.textContent === 'Save' ||
                target.classList.contains('save-settings-btn') ||
                target.id === 'save-settings-btn' ||
                target.classList.contains('ajs-ok')
            )) {
                console.log('🔍 [静默保存] 检测到保存按钮点击');
                
                // 阻止默认行为
                event.preventDefault();
                event.stopPropagation();
                
                // 执行静默保存
                const silentSave = createSilentSaveFunction();
                silentSave();
                
                return false;
            }
        }, true); // 使用捕获阶段确保优先执行
    }
    
    /**
     * 禁用所有通知函数
     */
    function disableNotifications() {
        // 禁用showNotification函数
        if (window.ExtensionOptionsUI && window.ExtensionOptionsUI.showNotification) {
            window.ExtensionOptionsUI.showNotification = function() {
                console.log('🔇 [静默保存] 通知已被静默');
            };
        }
        
        // 禁用全局通知函数
        const notificationFunctions = [
            'showNotification',
            'toastr',
            'Swal'
        ];
        
        notificationFunctions.forEach(funcName => {
            if (window[funcName]) {
                const original = window[funcName];
                window[funcName] = function() {
                    console.log(`🔇 [静默保存] ${funcName} 通知已被静默`);
                    // 不执行任何通知
                };
                window[funcName].original = original; // 保存原始函数以备恢复
            }
        });
    }
    
    /**
     * 恢复通知函数
     */
    window.restoreNotifications = function() {
        console.log('🔊 [静默保存] 恢复通知函数');
        
        const notificationFunctions = [
            'showNotification',
            'toastr',
            'Swal'
        ];
        
        notificationFunctions.forEach(funcName => {
            if (window[funcName] && window[funcName].original) {
                window[funcName] = window[funcName].original;
                console.log(`🔊 [静默保存] ${funcName} 已恢复`);
            }
        });
    };
    
    /**
     * 初始化静默保存
     */
    function init() {
        // 应用静默保存
        applySilentSave();
        
        // 设置监听器
        setupSilentSaveListener();
        
        // 禁用通知（可选）
        // disableNotifications();
        
        console.log('✅ [静默保存] 初始化完成');
    }
    
    /**
     * 手动应用静默保存
     */
    window.applySilentSave = function() {
        console.log('🔧 [手动应用] 开始手动应用静默保存');
        init();
    };
    
    // 延迟初始化
    setTimeout(init, 1000);
    setTimeout(init, 3000);
    
    console.log('✅ [静默保存] 静默保存修复脚本已加载');
    console.log('💡 [使用说明] 如需手动应用: window.applySilentSave()');
    console.log('💡 [恢复通知] 如需恢复通知: window.restoreNotifications()');
})();
