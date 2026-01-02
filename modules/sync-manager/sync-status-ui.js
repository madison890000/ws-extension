/**
 * 同步状态 UI 指示器
 * Sync Status UI Indicator
 * 
 * 显示数据同步状态的 UI 组件
 * Requirements: 3.1, 3.2, 3.3
 */

/**
 * 同步状态 UI 组件
 */
export class SyncStatusUI {
    /**
     * @param {Object} options - 配置选项
     * @param {Object} [options.syncManager] - SyncManager 实例
     * @param {string} [options.position='bottom-right'] - 位置
     * @param {boolean} [options.showOnlyOnActivity=true] - 仅在活动时显示
     */
    constructor(options = {}) {
        this.syncManager = options.syncManager || null;
        this.position = options.position || 'bottom-right';
        this.showOnlyOnActivity = options.showOnlyOnActivity !== false;
        this.autoHideDelay = options.autoHideDelay || 3000;
        
        this.container = null;
        this.unsubscribe = null;
        this.hideTimeout = null;
        this.isVisible = false;
    }

    /**
     * 初始化 UI
     * @param {Object} [syncManager] - SyncManager 实例
     */
    init(syncManager) {
        if (syncManager) {
            this.syncManager = syncManager;
        }

        this._createContainer();
        this._setupStyles();
        this._bindEvents();

        // 初始状态
        if (!this.showOnlyOnActivity) {
            this.show();
        }
    }

    /**
     * 创建容器元素
     * @private
     */
    _createContainer() {
        // 移除已存在的容器
        const existing = document.getElementById('whatsup-sync-status');
        if (existing) existing.remove();

        this.container = document.createElement('div');
        this.container.id = 'whatsup-sync-status';
        this.container.className = 'whatsup-sync-status';
        this.container.innerHTML = `
            <div class="sync-status-content">
                <div class="sync-status-icon">
                    <svg class="sync-icon" viewBox="0 0 24 24" width="16" height="16">
                        <path fill="currentColor" d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/>
                    </svg>
                    <svg class="check-icon" viewBox="0 0 24 24" width="16" height="16" style="display:none">
                        <path fill="currentColor" d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                    </svg>
                    <svg class="error-icon" viewBox="0 0 24 24" width="16" height="16" style="display:none">
                        <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                    </svg>
                </div>
                <span class="sync-status-text">同步中...</span>
                <span class="sync-status-count" style="display:none"></span>
                <button class="sync-status-retry" style="display:none">重试</button>
            </div>
        `;

        document.body.appendChild(this.container);
    }

    /**
     * 设置样式
     * @private
     */
    _setupStyles() {
        if (document.getElementById('whatsup-sync-status-styles')) return;

        const styles = document.createElement('style');
        styles.id = 'whatsup-sync-status-styles';
        styles.textContent = `
            .whatsup-sync-status {
                position: fixed;
                z-index: 99999;
                padding: 8px 16px;
                background: rgba(0, 0, 0, 0.85);
                color: white;
                border-radius: 8px;
                font-size: 13px;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                transition: all 0.3s ease;
                opacity: 0;
                transform: translateY(10px);
                pointer-events: none;
            }
            
            .whatsup-sync-status.visible {
                opacity: 1;
                transform: translateY(0);
                pointer-events: auto;
            }
            
            .whatsup-sync-status.position-bottom-right {
                bottom: 20px;
                right: 20px;
            }
            
            .whatsup-sync-status.position-bottom-left {
                bottom: 20px;
                left: 20px;
            }
            
            .whatsup-sync-status.position-top-right {
                top: 20px;
                right: 20px;
            }
            
            .whatsup-sync-status.position-top-left {
                top: 20px;
                left: 20px;
            }
            
            .sync-status-content {
                display: flex;
                align-items: center;
                gap: 8px;
            }
            
            .sync-status-icon {
                display: flex;
                align-items: center;
                justify-content: center;
            }
            
            .sync-status-icon .sync-icon {
                animation: spin 1s linear infinite;
            }
            
            .whatsup-sync-status.success .sync-icon { display: none; }
            .whatsup-sync-status.success .check-icon { display: block; color: #4caf50; }
            .whatsup-sync-status.success .error-icon { display: none; }
            
            .whatsup-sync-status.error .sync-icon { display: none; }
            .whatsup-sync-status.error .check-icon { display: none; }
            .whatsup-sync-status.error .error-icon { display: block; color: #f44336; }
            
            .whatsup-sync-status.syncing .sync-icon { display: block; }
            .whatsup-sync-status.syncing .check-icon { display: none; }
            .whatsup-sync-status.syncing .error-icon { display: none; }
            
            .sync-status-text {
                white-space: nowrap;
            }
            
            .sync-status-count {
                background: rgba(255, 255, 255, 0.2);
                padding: 2px 6px;
                border-radius: 10px;
                font-size: 11px;
            }
            
            .sync-status-retry {
                background: #4caf50;
                color: white;
                border: none;
                padding: 4px 8px;
                border-radius: 4px;
                font-size: 11px;
                cursor: pointer;
                margin-left: 4px;
            }
            
            .sync-status-retry:hover {
                background: #45a049;
            }
            
            @keyframes spin {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(styles);
    }

    /**
     * 绑定事件
     * @private
     */
    _bindEvents() {
        // 监听 SyncManager 事件
        if (this.syncManager) {
            this.unsubscribe = this.syncManager.addListener((event, data) => {
                this._handleSyncEvent(event, data);
            });
        }

        // 重试按钮
        const retryBtn = this.container.querySelector('.sync-status-retry');
        if (retryBtn) {
            retryBtn.addEventListener('click', () => {
                if (this.syncManager) {
                    this.syncManager.sync();
                }
            });
        }

        // 设置位置类
        this.container.classList.add(`position-${this.position}`);
    }

    /**
     * 处理同步事件
     * @param {string} event - 事件名
     * @param {Object} data - 事件数据
     * @private
     */
    _handleSyncEvent(event, data) {
        switch (event) {
            case 'syncStart':
                this.showSyncing();
                break;
            case 'syncComplete':
                this.showSuccess(data);
                break;
            case 'syncError':
                this.showError(data.error);
                break;
            case 'localSaved':
            case 'remoteSaved':
                if (this.showOnlyOnActivity) {
                    this.showSyncing('保存中...');
                }
                break;
            case 'saved':
                if (data.result?.success) {
                    this.showSuccess({ message: '已保存' });
                }
                break;
        }
    }

    /**
     * 显示同步中状态
     * @param {string} [message='同步中...'] - 消息
     */
    showSyncing(message = '同步中...') {
        this._clearHideTimeout();
        this.container.className = 'whatsup-sync-status syncing visible';
        this.container.classList.add(`position-${this.position}`);
        this._setText(message);
        this._hideRetryButton();
        this.isVisible = true;
    }

    /**
     * 显示成功状态
     * @param {Object} [data] - 数据
     */
    showSuccess(data = {}) {
        this.container.className = 'whatsup-sync-status success visible';
        this.container.classList.add(`position-${this.position}`);
        
        const message = data.message || '同步完成';
        const count = data.processed || 0;
        
        this._setText(message);
        
        if (count > 0) {
            this._showCount(count);
        } else {
            this._hideCount();
        }
        
        this._hideRetryButton();
        this.isVisible = true;

        // 自动隐藏
        if (this.showOnlyOnActivity) {
            this._scheduleHide();
        }
    }

    /**
     * 显示错误状态
     * @param {string|Error} error - 错误
     */
    showError(error) {
        this._clearHideTimeout();
        this.container.className = 'whatsup-sync-status error visible';
        this.container.classList.add(`position-${this.position}`);
        
        const message = error instanceof Error ? error.message : String(error);
        this._setText(`同步失败: ${message}`);
        this._showRetryButton();
        this.isVisible = true;
    }

    /**
     * 显示
     */
    show() {
        this.container.classList.add('visible');
        this.isVisible = true;
    }

    /**
     * 隐藏
     */
    hide() {
        this.container.classList.remove('visible');
        this.isVisible = false;
    }

    /**
     * 设置文本
     * @param {string} text - 文本
     * @private
     */
    _setText(text) {
        const textEl = this.container.querySelector('.sync-status-text');
        if (textEl) textEl.textContent = text;
    }

    /**
     * 显示计数
     * @param {number} count - 计数
     * @private
     */
    _showCount(count) {
        const countEl = this.container.querySelector('.sync-status-count');
        if (countEl) {
            countEl.textContent = count;
            countEl.style.display = 'inline';
        }
    }

    /**
     * 隐藏计数
     * @private
     */
    _hideCount() {
        const countEl = this.container.querySelector('.sync-status-count');
        if (countEl) countEl.style.display = 'none';
    }

    /**
     * 显示重试按钮
     * @private
     */
    _showRetryButton() {
        const btn = this.container.querySelector('.sync-status-retry');
        if (btn) btn.style.display = 'inline-block';
    }

    /**
     * 隐藏重试按钮
     * @private
     */
    _hideRetryButton() {
        const btn = this.container.querySelector('.sync-status-retry');
        if (btn) btn.style.display = 'none';
    }

    /**
     * 安排自动隐藏
     * @private
     */
    _scheduleHide() {
        this._clearHideTimeout();
        this.hideTimeout = setTimeout(() => {
            this.hide();
        }, this.autoHideDelay);
    }

    /**
     * 清除隐藏定时器
     * @private
     */
    _clearHideTimeout() {
        if (this.hideTimeout) {
            clearTimeout(this.hideTimeout);
            this.hideTimeout = null;
        }
    }

    /**
     * 更新状态
     * @param {Object} status - 状态信息
     */
    updateStatus(status) {
        if (status.state === 'syncing') {
            this.showSyncing();
        } else if (status.state === 'success') {
            this.showSuccess();
        } else if (status.state === 'error') {
            this.showError(status.error || 'Unknown error');
        } else if (status.pendingCount > 0) {
            this._setText(`${status.pendingCount} 项待同步`);
            this._showCount(status.pendingCount);
            this.show();
        }
    }

    /**
     * 销毁
     */
    destroy() {
        this._clearHideTimeout();
        
        if (this.unsubscribe) {
            this.unsubscribe();
        }
        
        if (this.container && this.container.parentNode) {
            this.container.parentNode.removeChild(this.container);
        }
        
        const styles = document.getElementById('whatsup-sync-status-styles');
        if (styles) styles.remove();
    }
}

/**
 * 创建并初始化同步状态 UI
 * @param {Object} syncManager - SyncManager 实例
 * @param {Object} [options] - 配置选项
 * @returns {SyncStatusUI}
 */
export function createSyncStatusUI(syncManager, options = {}) {
    const ui = new SyncStatusUI({ ...options, syncManager });
    ui.init();
    return ui;
}

export default SyncStatusUI;
