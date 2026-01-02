/**
 * Toastr全局配置
 * 确保所有toast通知不会遮挡UI元素
 */

(function() {
    'use strict';
    
    // 等待toastr库加载
    function configureToastr() {
        if (typeof toastr !== 'undefined') {
            // 全局配置toastr位置和行为
            toastr.options = {
                "closeButton": true,
                "debug": false,
                "newestOnTop": true,
                "progressBar": true,
                "positionClass": "toast-bottom-right",  // 改到右下角，不遮挡关闭按钮
                "preventDuplicates": true,
                "onclick": null,
                "showDuration": "300",
                "hideDuration": "1000",
                "timeOut": "3000",  // 3秒自动关闭
                "extendedTimeOut": "1000",
                "showEasing": "swing",
                "hideEasing": "linear",
                "showMethod": "fadeIn",
                "hideMethod": "fadeOut"
            };
            
            console.log('[ToastrConfig] ✅ Toastr配置完成：右下角显示，3秒自动关闭');
            return true;
        }
        return false;
    }
    
    // 立即尝试配置
    if (!configureToastr()) {
        // 如果toastr还没加载，等待加载后再配置
        let attempts = 0;
        const maxAttempts = 50;
        
        const checkInterval = setInterval(() => {
            attempts++;
            
            if (configureToastr()) {
                clearInterval(checkInterval);
            } else if (attempts >= maxAttempts) {
                clearInterval(checkInterval);
                console.warn('[ToastrConfig] ⚠️ Toastr未加载，跳过配置');
            }
        }, 100);
    }
})();

