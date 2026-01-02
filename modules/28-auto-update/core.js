/**
 * Auto Update Module Core
 * 自动更新模块核心逻辑
 * 
 * _需求: 4.1, 4.2, 4.3, 4.4_
 */

window.AutoUpdateCore = (function() {
    'use strict';

    /**
     * 检查更新
     */
    async function checkForUpdate() {
        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage({ type: 'checkUpdate' }, (response) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                }
                if (response && response.success) {
                    resolve(response.data);
                } else {
                    reject(new Error(response?.error || 'Unknown error'));
                }
            });
        });
    }

    /**
     * 获取更新状态
     */
    async function getUpdateStatus() {
        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage({ type: 'getUpdateStatus' }, (response) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                }
                if (response && response.success) {
                    resolve(response.data);
                } else {
                    reject(new Error(response?.error || 'Unknown error'));
                }
            });
        });
    }

    /**
     * 获取更新历史
     */
    async function getUpdateHistory() {
        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage({ type: 'getUpdateHistory' }, (response) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                }
                if (response && response.success) {
                    resolve(response.data);
                } else {
                    reject(new Error(response?.error || 'Unknown error'));
                }
            });
        });
    }

    /**
     * 应用热更新
     */
    async function applyHotUpdate(updateInfo) {
        console.log('[AutoUpdateCore] applyHotUpdate called', updateInfo);
        console.log('[AutoUpdateCore] window.updateChecker available:', typeof window.updateChecker !== 'undefined');
        
        if (typeof window.updateChecker !== 'undefined') {
            try {
                const result = await window.updateChecker.applyHotUpdate(updateInfo);
                console.log('[AutoUpdateCore] applyHotUpdate success:', result);
                return result;
            } catch (error) {
                console.error('[AutoUpdateCore] applyHotUpdate error:', error);
                throw error;
            }
        }
        throw new Error('UpdateChecker not available - window.updateChecker is undefined');
    }

    /**
     * 获取当前版本
     */
    function getCurrentVersion() {
        try {
            return chrome.runtime.getManifest().version;
        } catch (e) {
            return '0.0.0';
        }
    }

    /**
     * 打开下载页面（完整更新）
     */
    function openDownloadPage(downloadUrl) {
        if (downloadUrl) {
            window.open(downloadUrl, '_blank');
        }
    }

    return {
        checkForUpdate,
        getUpdateStatus,
        getUpdateHistory,
        applyHotUpdate,
        getCurrentVersion,
        openDownloadPage
    };
})();
