/**
 * Post Status UI - WA-JS Compatibility Patch
 * UI兼容补丁 - 让现有UI组件直接使用WA-JS
 * 
 * @description 这个补丁文件确保现有的 ui.js 可以直接使用 WA-JS API，无需修改原文件
 */

(function() {
    'use strict';

    // 等待UI组件加载
    function waitForUI() {
        return new Promise((resolve) => {
            if (window.postStatusUI) {
                resolve();
                return;
            }

            const checkInterval = setInterval(() => {
                if (window.postStatusUI) {
                    clearInterval(checkInterval);
                    resolve();
                }
            }, 100);

            // 10秒超时
            setTimeout(() => {
                clearInterval(checkInterval);
                console.warn('[UI-WAJS-Patch] UI component not found after 10s');
                resolve();
            }, 10000);
        });
    }

    // 主补丁函数
    async function applyPatch() {
        await waitForUI();

        if (!window.postStatusUI) {
            console.error('[UI-WAJS-Patch] Cannot apply patch - UI component not found');
            return;
        }

        console.log('[UI-WAJS-Patch] Applying WA-JS compatibility patch...');

        const originalUI = window.postStatusUI;

        // 保存原始方法
        const originalSendTextStatus = originalUI.sendTextStatus;
        const originalSendMediaStatus = originalUI.sendMediaStatus;

        /**
         * 补丁：发送文本状态
         * 让UI可以透明地使用WA-JS或WUPE
         */
        originalUI.sendTextStatus = async function() {
            try {
                // 获取表单数据
                const text = document.getElementById('status_text_input')?.value;
                if (!text || !text.trim()) {
                    throw new Error('Text content is required');
                }

                // 获取颜色
                const colorInput = document.getElementById('settings-post-status-background-color');
                const color = colorInput ? colorInput.value : '#3051d3';

                // 获取字体
                const fontSelect = document.getElementById('font_family');
                const font = fontSelect ? parseInt(fontSelect.value) : 0;

                this.showLoading(true);

                // 使用适配器或直接使用核心
                let result;
                if (window.postStatusUIAdapter) {
                    // 使用适配器（会自动选择正确的API）
                    result = await window.postStatusUIAdapter.sendTextStatus({
                        text: text,
                        color: color,
                        font: font
                    });
                } else if (window.postStatusCoreWAJS) {
                    // 直接使用 WA-JS 核心
                    result = await window.postStatusCoreWAJS.sendTextStatus({
                        text: text,
                        color: color,
                        font: font
                    });
                } else if (window.postStatusCore) {
                    // 降级到通用核心
                    result = await window.postStatusCore.sendTextStatus({
                        text: text,
                        color: color,
                        font: font
                    });
                } else {
                    throw new Error('No Post Status Core available');
                }

                console.log('[UI-WAJS-Patch] ✅ Text status sent:', result);

                // 显示成功提示
                if (typeof toastr !== 'undefined') {
                    toastr.success('Status sent successfully! 🎉');
                }

                // 追踪事件
                this.trackEvent('Send-Status-text');

                // 清理和关闭
                this.showLoading(false);
                document.getElementById('status_text_input').value = '';
                
                setTimeout(() => {
                    this.close();
                }, 2000);

            } catch (error) {
                console.error('[UI-WAJS-Patch] Failed to send text status:', error);
                this.showError('Failed to send status: ' + error.message);
                this.showLoading(false);
            }
        };

        /**
         * 补丁：发送媒体状态
         * 让UI可以透明地使用WA-JS或WUPE
         */
        originalUI.sendMediaStatus = async function() {
            try {
                // 获取Dropzone文件
                if (!this.dropzone) {
                    throw new Error('Dropzone not initialized');
                }

                const dropzoneFiles = this.dropzone.getAcceptedFiles();
                if (dropzoneFiles.length === 0) {
                    throw new Error('No files selected');
                }

                this.showLoading(true);

                console.log('[UI-WAJS-Patch] Sending media status, files:', dropzoneFiles.length);

                // 使用适配器或直接使用核心
                let result;
                if (window.postStatusUIAdapter) {
                    // 使用适配器
                    result = await window.postStatusUIAdapter.sendMediaStatus(dropzoneFiles, {
                        caption: document.getElementById('caption_input')?.value || ''
                    });
                } else if (window.postStatusCoreWAJS) {
                    // 直接使用 WA-JS 核心
                    result = await window.postStatusCoreWAJS.sendMediaStatus(dropzoneFiles, {
                        caption: document.getElementById('caption_input')?.value || ''
                    });
                } else if (window.postStatusCore) {
                    // 降级到通用核心
                    result = await window.postStatusCore.sendMediaStatus(dropzoneFiles, {
                        caption: document.getElementById('caption_input')?.value || ''
                    });
                } else {
                    throw new Error('No Post Status Core available');
                }

                console.log('[UI-WAJS-Patch] ✅ Media status sent:', result);

                // 显示成功提示
                if (typeof toastr !== 'undefined') {
                    toastr.success(`${dropzoneFiles.length} file(s) sent successfully! 🎉`);
                }

                // 追踪事件
                this.trackEvent('Send-Status-media');

                // 处理群组提及
                await this.handleMentions();

                // 清理和关闭
                this.showLoading(false);
                if (this.dropzone) {
                    this.dropzone.removeAllFiles();
                }

                setTimeout(() => {
                    this.close();
                }, 2000);

            } catch (error) {
                console.error('[UI-WAJS-Patch] Failed to send media status:', error);
                this.showError('Failed to send media: ' + error.message);
                this.showLoading(false);
            }
        };

        console.log('✅ WA-JS compatibility patch applied to UI');
    }

    // 自动应用补丁
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyPatch);
    } else {
        // 延迟一点确保UI已加载
        setTimeout(applyPatch, 1000);
    }

    // 导出到全局
    if (typeof window !== 'undefined') {
        window.applyPostStatusWAJSPatch = applyPatch;
    }

})();

