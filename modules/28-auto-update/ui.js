/**
 * Auto Update Module UI
 * 自动更新模块 UI 组件
 * 
 * _需求: 4.2, 4.3, 4.4, 5.1, 5.4, 6.1, 6.2, 6.3_
 */

window.AutoUpdateUI = (function() {
    'use strict';

    const L = () => window.AutoUpdateLocales;
    const Core = () => window.AutoUpdateCore;

    let updateBadgeElement = null;

    /**
     * 创建菜单项
     */
    function createMenuItem() {
        const currentVersion = Core().getCurrentVersion();
        
        return `
            <div class="wup-menu-item" id="wup-update-menu-item" onclick="AutoUpdateUI.handleMenuClick()">
                <div class="wup-menu-item-icon">
                    <i class="mdi mdi-update"></i>
                    <span id="wup-update-badge" class="wup-update-badge" style="display: none;"></span>
                </div>
                <div class="wup-menu-item-content">
                    <span class="wup-menu-item-title">${L().getText('menuTitle')}</span>
                    <span class="wup-menu-item-subtitle" id="wup-version-display">v${currentVersion}</span>
                </div>
            </div>
        `;
    }

    /**
     * 处理菜单点击
     */
    async function handleMenuClick() {
        showCheckingNotification();
        
        try {
            const result = await Core().checkForUpdate();
            
            if (result.hasUpdate) {
                showUpdateAvailableNotification(result);
            } else {
                showLatestVersionNotification();
            }
        } catch (error) {
            console.error('[AutoUpdate] Check failed:', error);
            showErrorNotification(error.message);
        }
    }


    /**
     * 显示检查中通知
     */
    function showCheckingNotification() {
        if (typeof toastr !== 'undefined') {
            toastr.info(L().getText('checking'), '', { timeOut: 2000 });
        }
    }

    /**
     * 显示更新可用通知
     */
    function showUpdateAvailableNotification(updateInfo) {
        const isHotUpdate = updateInfo.updateType === 'hot';
        
        console.log('[AutoUpdate] showUpdateAvailableNotification', {
            updateInfo,
            isHotUpdate,
            hasSwal: typeof Swal !== 'undefined',
            hasAlertify: typeof alertify !== 'undefined'
        });
        
        const dialogHTML = `
            <div style="text-align: left; padding: 10px;">
                <p><strong>${L().getText('currentVersion')}:</strong> v${updateInfo.currentVersion}</p>
                <p><strong>新版本:</strong> v${updateInfo.latestVersion}</p>
                <p><strong>类型:</strong> ${isHotUpdate ? L().getText('hotUpdate') : L().getText('fullUpdate')}</p>
                ${updateInfo.changelog ? `
                    <hr>
                    <p><strong>${L().getText('changelog')}:</strong></p>
                    <div style="max-height: 150px; overflow-y: auto; background: #f5f5f5; padding: 10px; border-radius: 5px; white-space: pre-wrap;">${updateInfo.changelog}</div>
                ` : ''}
                ${!isHotUpdate ? `<p style="color: #ff9800; margin-top: 10px;"><i class="mdi mdi-alert"></i> ${L().getText('fullUpdateRequired')}</p>` : ''}
            </div>
        `;
        
        const confirmText = isHotUpdate ? L().getText('updateNow') : L().getText('downloadExtension');
        const cancelText = L().getText('remindLater');
        
        // 使用 alertify（更稳定）
        if (typeof alertify !== 'undefined') {
            alertify.confirm(dialogHTML,
                async function() {
                    // 确认按钮回调
                    console.log('[AutoUpdate] User confirmed update');
                    if (isHotUpdate) {
                        await applyUpdate(updateInfo);
                    } else {
                        Core().openDownloadPage(updateInfo.downloadUrl);
                    }
                },
                function() {
                    // 取消按钮回调
                    console.log('[AutoUpdate] User chose to remind later');
                }
            )
            .set('title', `<i class="mdi mdi-update mr-1"></i> 🆕 ${L().getText('updateAvailable')}`)
            .set('labels', { ok: confirmText, cancel: cancelText })
            .set('closable', true)
            .set('movable', true);
        }
        // 备选使用 SweetAlert2
        else if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: `🆕 ${L().getText('updateAvailable')}`,
                html: dialogHTML,
                icon: 'info',
                showCancelButton: true,
                confirmButtonText: confirmText,
                cancelButtonText: cancelText,
                confirmButtonColor: '#25D366'
            }).then(async (result) => {
                if (result.isConfirmed) {
                    console.log('[AutoUpdate] User confirmed update (Swal)');
                    if (isHotUpdate) {
                        await applyUpdate(updateInfo);
                    } else {
                        Core().openDownloadPage(updateInfo.downloadUrl);
                    }
                }
            });
        }
        // 最后使用 toastr
        else if (typeof toastr !== 'undefined') {
            toastr.success(
                `新版本 v${updateInfo.latestVersion} 可用！点击菜单中的"检查更新"进行更新。`,
                L().getText('updateAvailable'),
                { timeOut: 5000 }
            );
        }
    }

    /**
     * 显示最新版本通知
     */
    function showLatestVersionNotification() {
        if (typeof toastr !== 'undefined') {
            toastr.success(L().getText('latestVersion'), '', { timeOut: 3000 });
        }
    }

    /**
     * 显示错误通知
     */
    function showErrorNotification(message) {
        if (typeof toastr !== 'undefined') {
            toastr.error(message || L().getText('checkFailed'), '', { timeOut: 3000 });
        }
    }

    /**
     * 应用更新
     */
    async function applyUpdate(updateInfo) {
        console.log('[AutoUpdate] Starting hot update...', updateInfo);
        showProgressNotification();
        
        try {
            const result = await Core().applyHotUpdate(updateInfo);
            console.log('[AutoUpdate] Hot update result:', result);
            showSuccessNotification();
            hideBadge();
        } catch (error) {
            console.error('[AutoUpdate] Apply failed:', error);
            console.error('[AutoUpdate] Error details:', {
                message: error.message,
                stack: error.stack,
                updateInfo: updateInfo
            });
            showUpdateFailedNotification(error.message);
        }
    }

    /**
     * 显示进度通知
     */
    function showProgressNotification() {
        if (typeof toastr !== 'undefined') {
            toastr.info(L().getText('downloading'), '', { timeOut: 0 });
        }
    }

    /**
     * 显示成功通知
     */
    function showSuccessNotification() {
        if (typeof toastr !== 'undefined') {
            toastr.clear();
            toastr.success(L().getText('updateSuccess'), '', { timeOut: 3000 });
        }
    }

    /**
     * 显示更新失败通知
     */
    function showUpdateFailedNotification(message) {
        if (typeof toastr !== 'undefined') {
            toastr.clear();
            toastr.error(message || L().getText('updateFailed'), '', { timeOut: 5000 });
        }
    }

    /**
     * 显示更新徽章
     */
    function showBadge() {
        const badge = document.getElementById('wup-update-badge');
        if (badge) {
            badge.style.display = 'block';
        }
    }

    /**
     * 隐藏更新徽章
     */
    function hideBadge() {
        const badge = document.getElementById('wup-update-badge');
        if (badge) {
            badge.style.display = 'none';
        }
    }

    /**
     * 检查并更新徽章状态
     */
    async function updateBadgeStatus() {
        try {
            const status = await Core().getUpdateStatus();
            if (status.updateAvailable) {
                showBadge();
            } else {
                hideBadge();
            }
        } catch (error) {
            console.error('[AutoUpdate] Failed to update badge:', error);
        }
    }

    /**
     * 初始化
     */
    function init() {
        console.log('[AutoUpdate] UI module initialized');
        // 延迟检查徽章状态
        setTimeout(updateBadgeStatus, 5000);
    }

    return {
        createMenuItem,
        handleMenuClick,
        showBadge,
        hideBadge,
        updateBadgeStatus,
        init
    };
})();
