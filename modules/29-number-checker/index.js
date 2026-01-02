/**
 * 29-number-checker - 号码检测模块
 * 检测WhatsApp号码是否已注册
 */

(function(window) {
    'use strict';

    // 模块入口
    window.NumberChecker = {
        /**
         * 初始化模块
         */
        init: function() {
            console.log('[NumberChecker] 模块初始化');
            if (window.NumberCheckerUI) {
                window.NumberCheckerUI.init();
            }
        },

        /**
         * 显示号码检测界面
         */
        show: function() {
            if (window.NumberCheckerUI) {
                window.NumberCheckerUI.show();
            } else {
                console.error('[NumberChecker] UI模块未加载');
                toastr.error('号码检测功能未就绪');
            }
        }
    };

    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => NumberChecker.init());
    } else {
        NumberChecker.init();
    }

})(window);
