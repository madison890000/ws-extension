/**
 * 模态框辅助工具
 * 统一 SweetAlert2 和 Alertify 的使用方式
 */

(function(window) {
    'use strict';

    const ModalHelper = {
        /**
         * 显示确认对话框
         */
        async confirm(title, message, options = {}) {
            const {
                confirmText = '确定',
                cancelText = '取消',
                type = 'question'
            } = options;

            // 优先使用 SweetAlert2
            if (typeof Swal !== 'undefined') {
                const result = await Swal.fire({
                    title: title,
                    text: message,
                    icon: type,
                    showCancelButton: true,
                    confirmButtonText: confirmText,
                    cancelButtonText: cancelText
                });
                return result.isConfirmed;
            }
            
            // 降级到 Alertify
            if (typeof alertify !== 'undefined') {
                return new Promise((resolve) => {
                    alertify.confirm(title, message,
                        () => resolve(true),
                        () => resolve(false)
                    );
                });
            }
            
            // 最后降级到原生
            return confirm(`${title}\n\n${message}`);
        },

        /**
         * 显示提示对话框
         */
        async alert(title, message, type = 'info') {
            // 优先使用 SweetAlert2
            if (typeof Swal !== 'undefined') {
                await Swal.fire({
                    title: title,
                    text: message,
                    icon: type
                });
                return;
            }
            
            // 降级到 Alertify
            if (typeof alertify !== 'undefined') {
                alertify.alert(title, message);
                return;
            }
            
            // 最后降级到原生
            alert(`${title}\n\n${message}`);
        },

        /**
         * 显示成功消息
         */
        success(message, title = '成功') {
            return this.alert(title, message, 'success');
        },

        /**
         * 显示错误消息
         */
        error(message, title = '错误') {
            return this.alert(title, message, 'error');
        },

        /**
         * 显示警告消息
         */
        warning(message, title = '警告') {
            return this.alert(title, message, 'warning');
        },

        /**
         * 显示信息消息
         */
        info(message, title = '提示') {
            return this.alert(title, message, 'info');
        },

        /**
         * 显示通知（toast）
         */
        toast(message, type = 'info', options = {}) {
            const { duration = 3000, position = 'top-right' } = options;

            // 优先使用 toastr
            if (typeof toastr !== 'undefined') {
                toastr[type](message);
                return;
            }

            // 降级到 SweetAlert2 toast
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    toast: true,
                    position: position,
                    icon: type,
                    title: message,
                    showConfirmButton: false,
                    timer: duration
                });
                return;
            }

            // 最后降级到 alert
            alert(message);
        }
    };

    window.ModalHelper = ModalHelper;

    if (window.WupeDebug) {
        WupeDebug.log('[ModalHelper] ✅ Initialized');
    }

})(window);


