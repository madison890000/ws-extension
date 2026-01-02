/**
 * 集成管理器
 * Integration Manager
 * 
 * 管理扩展选项模块与主扩展的集成
 */

export class IntegrationManager {
    constructor(extensionOptions) {
        this.extensionOptions = extensionOptions;
        this.menuButton = null;
        this.isIntegrated = false;
        this.observers = [];
    }

    /**
     * 集成到主扩展
     */
    async integrate() {
        if (this.isIntegrated) {
            // Extension options already integrated
            return;
        }

        try {
            // 等待WhatsApp Web加载完成
            await this.waitForWhatsAppLoad();
            
            // 添加配置按钮到菜单
            this.addConfigButtonToMenu();
            
            // 设置快捷键
            this.setupKeyboardShortcuts();
            
            // 监听页面变化
            this.setupPageObservers();
            
            this.isIntegrated = true;
            // Extension options integrated successfully
        } catch (error) {
            console.error('Failed to integrate extension options:', error);
            throw error;
        }
    }

    /**
     * 等待WhatsApp Web加载完成
     * @returns {Promise<void>}
     */
    async waitForWhatsAppLoad() {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('WhatsApp Web load timeout'));
            }, 30000); // 30秒超时

            const checkLoad = () => {
                // 检查WhatsApp Web的关键元素是否存在
                const header = document.querySelector('header[data-testid="chatlist-header"]');
                const sidebar = document.querySelector('[data-testid="side"]');
                
                if (header && sidebar) {
                    clearTimeout(timeout);
                    resolve();
                } else {
                    setTimeout(checkLoad, 500);
                }
            };

            checkLoad();
        });
    }

    /**
     * 添加配置按钮到菜单
     */
    addConfigButtonToMenu() {
        try {
            // 检查是否已经有配置按钮
            if (document.querySelector('.whatsup-config-button-container')) {
                return; // 已经存在，不重复添加
            }
            
            // 查找菜单容器
            const menuContainer = this.findMenuContainer();
            if (!menuContainer) {
                // 静默处理，不显示警告（这是正常的fallback情况）
                return;
            }

            // 创建配置按钮
            this.createConfigButton(menuContainer);
            
            // Config button added to menu
        } catch (error) {
            // 静默处理错误，避免日志噪音
        }
    }

    /**
     * 查找菜单容器
     * @returns {Element|null} 菜单容器元素
     */
    findMenuContainer() {
        // 尝试多种选择器找到菜单容器
        const selectors = [
            'header[data-testid="chatlist-header"]',
            '[data-testid="side"] header',
            'header span[data-testid="menu"]',
            '.app-wrapper-web header'
        ];

        for (const selector of selectors) {
            const container = document.querySelector(selector);
            if (container) {
                return container;
            }
        }

        return null;
    }

    /**
     * 创建配置按钮
     * @param {Element} container - 容器元素
     */
    createConfigButton(container) {
        // 创建按钮容器
        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'whatsup-config-button-container';
        buttonContainer.style.cssText = `
            display: inline-flex;
            align-items: center;
            margin-left: 8px;
            position: relative;
        `;

        // 创建配置按钮
        const configButton = document.createElement('button');
        configButton.className = 'whatsup-config-button';
        configButton.innerHTML = `
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.22,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.22,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.68 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z"/>
            </svg>
        `;
        configButton.title = this.extensionOptions.getText('opcoes12');
        configButton.style.cssText = `
            background: none;
            border: none;
            color: #8696a0;
            cursor: pointer;
            padding: 8px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.2s ease;
            position: relative;
        `;

        // 添加悬停效果
        configButton.addEventListener('mouseenter', () => {
            configButton.style.backgroundColor = 'rgba(134, 150, 160, 0.1)';
            configButton.style.color = '#00a884';
        });

        configButton.addEventListener('mouseleave', () => {
            configButton.style.backgroundColor = 'transparent';
            configButton.style.color = '#8696a0';
        });

        // 添加点击事件
        configButton.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.extensionOptions.showConfigModal();
        });

        // 添加到容器
        buttonContainer.appendChild(configButton);
        
        // 插入到菜单中
        const insertPosition = container.querySelector('[data-testid="menu"]') || container.lastElementChild;
        if (insertPosition) {
            insertPosition.parentNode.insertBefore(buttonContainer, insertPosition.nextSibling);
        } else {
            container.appendChild(buttonContainer);
        }

        this.menuButton = buttonContainer;
    }

    /**
     * 设置键盘快捷键
     */
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+Shift+O 或 Cmd+Shift+O 打开配置
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyO') {
                e.preventDefault();
                this.extensionOptions.showConfigModal();
            }

            // Ctrl+Shift+T 或 Cmd+Shift+T 切换主题
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyT') {
                e.preventDefault();
                if (this.extensionOptions.theme) {
                    this.extensionOptions.theme.toggleTheme();
                }
            }
        });
    }

    /**
     * 设置页面观察器
     */
    setupPageObservers() {
        // 优化后的观察器，只监听关键区域的变化
        let lastCheck = 0;
        const checkInterval = 3000; // 3秒检查一次
        
        const headerObserver = new MutationObserver((mutations) => {
            const now = Date.now();
            if (now - lastCheck < checkInterval) {
                return; // 防止过于频繁的检查
            }
            
            // 只在头部区域变化时检查
            const hasHeaderChange = mutations.some(mutation => {
                return mutation.target.closest('header') || 
                       mutation.target.querySelector('header');
            });
            
            if (hasHeaderChange && !document.querySelector('.whatsup-config-button-container')) {
                lastCheck = now;
                setTimeout(() => {
                    this.addConfigButtonToMenu();
                }, 1500);
            }
        });

        // 只观察头部区域的变化
        const headerElement = document.querySelector('header') || document.querySelector('[data-testid="side"]');
        if (headerElement) {
            headerObserver.observe(headerElement, {
                childList: true,
                subtree: true
            });
            this.observers.push(headerObserver);
        }

        // 监听路由变化
        this.setupRouteObserver();
    }

    /**
     * 设置路由观察器
     */
    setupRouteObserver() {
        let currentUrl = window.location.href;
        let lastUrlCheck = 0;
        const urlCheckInterval = 5000; // 5秒检查一次URL变化

        const routeObserver = new MutationObserver(() => {
            const now = Date.now();
            if (now - lastUrlCheck < urlCheckInterval) {
                return;
            }
            
            if (window.location.href !== currentUrl) {
                currentUrl = window.location.href;
                lastUrlCheck = now;
                // URL变化时重新初始化
                setTimeout(() => {
                    this.reinitialize();
                }, 3000);
            }
        });

        routeObserver.observe(document.body, {
            childList: true,
            subtree: true
        });

        this.observers.push(routeObserver);
    }

    /**
     * 重新初始化
     */
    async reinitialize() {
        try {
            // 检查是否需要重新初始化
            if (document.querySelector('.whatsup-config-button-container')) {
                return; // 按钮已存在，不需要重新初始化
            }
            
            // 移除现有的配置按钮
            if (this.menuButton && this.menuButton.parentNode) {
                this.menuButton.parentNode.removeChild(this.menuButton);
                this.menuButton = null;
            }

            // 重新添加配置按钮
            await this.waitForWhatsAppLoad();
            this.addConfigButtonToMenu();
        } catch (error) {
            // 静默处理重新初始化错误
        }
    }

    /**
     * 添加到右键菜单
     */
    addToContextMenu() {
        document.addEventListener('contextmenu', (e) => {
            // 检查是否在WhatsApp Web的聊天区域
            const chatArea = e.target.closest('[data-testid="conversation-panel"]');
            if (chatArea) {
                // 添加自定义右键菜单项
                this.showContextMenu(e);
            }
        });
    }

    /**
     * 显示自定义右键菜单
     * @param {Event} e - 右键事件
     */
    showContextMenu(e) {
        e.preventDefault();
        
        // 创建右键菜单
        const contextMenu = document.createElement('div');
        contextMenu.className = 'whatsup-context-menu';
        contextMenu.style.cssText = `
            position: fixed;
            top: ${e.clientY}px;
            left: ${e.clientX}px;
            background: white;
            border: 1px solid #ccc;
            border-radius: 4px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            z-index: 10000;
            min-width: 150px;
        `;

        // 添加菜单项
        const configItem = document.createElement('div');
        configItem.textContent = this.extensionOptions.getText('opcoes12');
        configItem.style.cssText = `
            padding: 8px 12px;
            cursor: pointer;
            border-bottom: 1px solid #eee;
        `;
        configItem.addEventListener('click', () => {
            this.extensionOptions.showConfigModal();
            document.body.removeChild(contextMenu);
        });

        contextMenu.appendChild(configItem);
        document.body.appendChild(contextMenu);

        // 点击其他地方关闭菜单
        setTimeout(() => {
            document.addEventListener('click', function closeMenu() {
                if (contextMenu.parentNode) {
                    contextMenu.parentNode.removeChild(contextMenu);
                }
                document.removeEventListener('click', closeMenu);
            });
        }, 100);
    }

    /**
     * 添加状态指示器
     */
    addStatusIndicator() {
        const indicator = document.createElement('div');
        indicator.className = 'whatsup-status-indicator';
        indicator.style.cssText = `
            position: fixed;
            top: 10px;
            right: 10px;
            width: 12px;
            height: 12px;
            background-color: #00a884;
            border-radius: 50%;
            z-index: 1000;
            opacity: 0.7;
            transition: opacity 0.3s ease;
        `;
        indicator.title = 'WhatsUp+ Extension Active';

        document.body.appendChild(indicator);

        // 鼠标悬停时显示详细信息
        indicator.addEventListener('mouseenter', () => {
            indicator.style.opacity = '1';
            this.showStatusTooltip(indicator);
        });

        indicator.addEventListener('mouseleave', () => {
            indicator.style.opacity = '0.7';
            this.hideStatusTooltip();
        });
    }

    /**
     * 显示状态提示
     * @param {Element} indicator - 指示器元素
     */
    showStatusTooltip(indicator) {
        const tooltip = document.createElement('div');
        tooltip.className = 'whatsup-status-tooltip';
        tooltip.innerHTML = `
            <div style="font-weight: bold; margin-bottom: 4px;">WhatsUp+ Active</div>
            <div style="font-size: 12px; color: #666;">
                Theme: ${this.extensionOptions.theme?.getCurrentTheme() || 'light'}<br>
                Privacy: ${this.extensionOptions.privacy?.getPrivacySummary().appliedSettings.length || 0} settings active
            </div>
        `;
        tooltip.style.cssText = `
            position: fixed;
            top: 30px;
            right: 10px;
            background: rgba(0, 0, 0, 0.9);
            color: white;
            padding: 8px 12px;
            border-radius: 6px;
            font-size: 14px;
            z-index: 1001;
            max-width: 200px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
        `;

        document.body.appendChild(tooltip);
        this.statusTooltip = tooltip;
    }

    /**
     * 隐藏状态提示
     */
    hideStatusTooltip() {
        if (this.statusTooltip && this.statusTooltip.parentNode) {
            this.statusTooltip.parentNode.removeChild(this.statusTooltip);
            this.statusTooltip = null;
        }
    }

    /**
     * 获取集成状态
     * @returns {Object} 集成状态信息
     */
    getIntegrationStatus() {
        return {
            isIntegrated: this.isIntegrated,
            hasMenuButton: !!this.menuButton,
            observersCount: this.observers.length,
            currentUrl: window.location.href
        };
    }

    /**
     * 销毁集成
     */
    destroy() {
        // 移除配置按钮
        if (this.menuButton && this.menuButton.parentNode) {
            this.menuButton.parentNode.removeChild(this.menuButton);
            this.menuButton = null;
        }

        // 停止所有观察器
        this.observers.forEach(observer => {
            observer.disconnect();
        });
        this.observers = [];

        // 移除状态提示
        this.hideStatusTooltip();

        // 移除状态指示器
        const indicator = document.querySelector('.whatsup-status-indicator');
        if (indicator && indicator.parentNode) {
            indicator.parentNode.removeChild(indicator);
        }

        this.isIntegrated = false;
        // Extension options integration destroyed
    }
}
