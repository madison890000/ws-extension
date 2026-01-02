/**
 * Export - 导出功能组件
 * 
 * 功能:
 * - 导出浏览者数据为 JSON 或 CSV 格式
 * - 显示导出按钮和格式选择
 * - 显示导出成功/失败提示
 * 
 * **Feature: status-feature-optimization**
 */

(function(window) {
    'use strict';

    class Export {
        constructor(options = {}) {
            this.statusAnalytics = options.statusAnalytics || window.statusAnalytics;
            this.onExportSuccess = options.onExportSuccess || null;
            this.onExportError = options.onExportError || null;
        }

        /**
         * 生成导出按钮 HTML
         * @returns {string} HTML 字符串
         */
        generateExportButtons() {
            const exportDataText = typeof getPostStatusText === 'function' ? getPostStatusText('exportData') : 'Export Data';
            const exportJSONText = typeof getPostStatusText === 'function' ? getPostStatusText('exportJSON') : 'Export JSON';
            const exportCSVText = typeof getPostStatusText === 'function' ? getPostStatusText('exportCSV') : 'Export CSV';
            
            return `
                <div class="export-container">
                    <div class="export-title">📥 ${exportDataText}</div>
                    <div class="export-buttons">
                        <button class="export-btn export-json" data-format="json">
                            <span class="export-icon">📄</span>
                            <span class="export-text">${exportJSONText}</span>
                        </button>
                        <button class="export-btn export-csv" data-format="csv">
                            <span class="export-icon">📊</span>
                            <span class="export-text">${exportCSVText}</span>
                        </button>
                    </div>
                </div>
            `;
        }

        /**
         * 渲染导出按钮
         * @param {HTMLElement} container - 容器元素
         */
        render(container) {
            if (!container) {
                console.error('[Export] 未指定容器元素');
                return;
            }

            container.innerHTML = this.generateExportButtons();
            this.bindEvents(container);
        }

        /**
         * 绑定事件
         * @param {HTMLElement} container - 容器元素
         */
        bindEvents(container) {
            const buttons = container.querySelectorAll('.export-btn');
            
            buttons.forEach(btn => {
                btn.addEventListener('click', async () => {
                    const format = btn.dataset.format;
                    await this.handleExport(format, btn);
                });
            });
        }

        /**
         * 处理导出
         * @param {string} format - 导出格式
         * @param {HTMLElement} button - 按钮元素
         */
        async handleExport(format, button) {
            console.log('[Export] 开始导出:', format);
            
            // 显示加载状态
            const originalText = button.querySelector('.export-text').textContent;
            const exportingText = typeof getPostStatusText === 'function' ? getPostStatusText('exporting') : 'Exporting...';
            button.disabled = true;
            button.querySelector('.export-text').textContent = exportingText;
            button.classList.add('exporting');

            try {
                const success = await this.statusAnalytics.downloadExport(format);
                const exportSuccessText = typeof getPostStatusText === 'function' ? getPostStatusText('exportSuccess') : 'Export successful!';
                const exportFailedText = typeof getPostStatusText === 'function' ? getPostStatusText('exportFailed') : 'Export failed';
                
                if (success) {
                    this.showSuccess(button, exportSuccessText);
                    if (this.onExportSuccess) {
                        this.onExportSuccess(format);
                    }
                } else {
                    throw new Error(exportFailedText);
                }
                
            } catch (error) {
                console.error('[Export] 导出失败:', error);
                const exportFailedText = typeof getPostStatusText === 'function' ? getPostStatusText('exportFailed') : 'Export failed';
                this.showError(button, exportFailedText);
                if (this.onExportError) {
                    this.onExportError(error);
                }
            } finally {
                // 恢复按钮状态
                setTimeout(() => {
                    button.disabled = false;
                    button.querySelector('.export-text').textContent = originalText;
                    button.classList.remove('exporting', 'success', 'error');
                }, 2000);
            }
        }

        /**
         * 显示成功提示
         * @param {HTMLElement} button - 按钮元素
         * @param {string} message - 提示消息
         */
        showSuccess(button, message) {
            button.classList.add('success');
            button.querySelector('.export-text').textContent = message;
            button.querySelector('.export-icon').textContent = '✅';
        }

        /**
         * 显示错误提示
         * @param {HTMLElement} button - 按钮元素
         * @param {string} message - 提示消息
         */
        showError(button, message) {
            button.classList.add('error');
            button.querySelector('.export-text').textContent = message;
            button.querySelector('.export-icon').textContent = '❌';
        }

        /**
         * 直接导出（不通过 UI）
         * @param {string} format - 导出格式
         * @returns {Promise<boolean>} 是否成功
         */
        async exportDirect(format = 'json') {
            try {
                return await this.statusAnalytics.downloadExport(format);
            } catch (error) {
                console.error('[Export] 直接导出失败:', error);
                return false;
            }
        }
    }

    // 导出到全局
    window.Export = Export;
    window.statusExport = new Export();
    
    console.log('[Export] ✅ 组件初始化完成');

})(window);
