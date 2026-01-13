/**
 * 主题管理器
 * Theme Manager
 * 
 * 管理扩展的主题设置和样式
 */

export class ThemeManager {
    constructor(config) {
        this.config = config;
        this.currentTheme = null;
        this.themeObserver = null;
        this.systemThemeMediaQuery = null;
    }

    /**
     * 应用主题设置
     */
    async applyTheme() {
        const themeConfig = this.config.get('theme.currentTheme');
        const autoTheme = this.config.get('theme.autoTheme');

        let targetTheme = themeConfig;

        if (autoTheme) {
            targetTheme = this.getSystemTheme();
            this.setupSystemThemeListener();
        } else {
            this.removeSystemThemeListener();
        }

        await this.setTheme(targetTheme);
    }

    /**
     * 获取系统主题
     * @returns {string} 系统主题 (light/dark)
     */
    getSystemTheme() {
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            return 'dark';
        }
        return 'light';
    }

    /**
     * 设置主题
     * @param {string} theme - 主题名称 (light/dark)
     */
    async setTheme(theme) {
        if (this.currentTheme === theme) {
            return;
        }

        // 移除当前主题
        if (this.currentTheme) {
            this.removeTheme(this.currentTheme);
        }
        const themeName = this.getSystemTheme();
        // 应用新主题  
        // this.applyThemeStyles(themeName); // 主题应用会导致主题不匹配问题，所以这里暂时屏蔽
        this.currentTheme = theme;

        // 保存主题设置
        this.config.set('theme.currentTheme', theme);
        await this.config.save();

        // 触发主题变更事件
        this.dispatchThemeChangeEvent(theme);
    }

    /**
     * 应用主题样式
     * @param {string} theme - 主题名称
     */
    applyThemeStyles(theme) {
        // const theme = themeName === 'true' ? 'dark' : 'light';
        // const theme = theme === 'true' ? 'dark' : 'light';
        console.log("applyThemeStyles~~~~~~~~~~~~~~~~~~~~~:：", theme, typeof theme);
        const themeClass = `whatsup-theme-${theme}`;
        
        // 移除所有主题类
        document.body.classList.remove('whatsup-theme-light', 'whatsup-theme-dark');
        
        // 为body添加新主题类
        document.body.classList.add(themeClass);
        
        // 移除旧的主题样式
        const oldStyles = document.querySelectorAll('style[id^="whatsup-theme-"]');
        oldStyles.forEach(style => style.remove());
        
        // 创建新主题样式
        const themeStyle = this.createThemeStyle(theme);
        themeStyle.id = `whatsup-theme-${theme}-style`;
        document.head.appendChild(themeStyle);

        // 应用WhatsApp Web的深色主题（如果是深色主题）
        if (theme === 'dark') {
            this.enableWhatsAppDarkTheme();
        } else {
            this.disableWhatsAppDarkTheme();
        }
        
        console.log(`[ThemeManager] Theme applied: ${theme}, body classes:`, document.body.className);
    }

    /**
     * 移除主题
     * @param {string} theme - 主题名称
     */
    removeTheme(theme) {
        const themeClass = `whatsup-theme-${theme}`;
        document.body.classList.remove(themeClass);

        const themeStyle = document.getElementById(`whatsup-theme-${theme}-style`);
        if (themeStyle) {
            themeStyle.remove();
        }
    }

    /**
     * 创建主题样式元素
     * @param {string} theme - 主题名称
     * @returns {HTMLStyleElement} 样式元素
     */
    createThemeStyle(theme) {
        const style = document.createElement('style');
        style.textContent = this.getThemeCSS(theme);
        return style;
    }

    /**
     * 获取主题CSS
     * @param {string} theme - 主题名称
     * @returns {string} CSS字符串
     */
    getThemeCSS(theme) {
        if (theme === 'dark') {
            return this.getDarkThemeCSS();
        } else {
            return this.getLightThemeCSS();
        }
    }

    /**
     * 获取深色主题CSS
     * @returns {string} 深色主题CSS
     */
    getDarkThemeCSS() {
        return `
            /* 深色主题样式 */
            .whatsup-theme-dark {
                --whatsup-bg-primary: #111827;
                --whatsup-bg-secondary: #1f2937;
                --whatsup-bg-tertiary: #374151;
                --whatsup-text-primary: #f9fafb;
                --whatsup-text-secondary: #d1d5db;
                --whatsup-text-muted: #9ca3af;
                --whatsup-border: #4b5563;
                --whatsup-accent: #667eea;
                --whatsup-accent-hover: #5a67d8;
                --whatsup-success: #10b981;
                --whatsup-warning: #f59e0b;
                --whatsup-error: #ef4444;
                --whatsup-shadow: rgba(0, 0, 0, 0.25);
            }

            /* 扩展UI深色主题 */
            .whatsup-theme-dark #extensionOptionsModal .modal-content {
                background-color: var(--whatsup-bg-secondary);
                color: var(--whatsup-text-primary);
                border: 1px solid var(--whatsup-border);
            }

            .whatsup-theme-dark #extensionOptionsModal .modal-header {
                background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
                border-bottom: 1px solid var(--whatsup-border);
            }

            .whatsup-theme-dark #extensionOptionsModal .modal-body {
                background-color: var(--whatsup-bg-primary);
            }

            .whatsup-theme-dark #extensionOptionsModal .nav-tabs {
                background-color: var(--whatsup-bg-secondary);
                border-bottom: 1px solid var(--whatsup-border);
            }

            .whatsup-theme-dark #extensionOptionsModal .nav-tabs .nav-link {
                color: var(--whatsup-text-secondary);
                border-bottom: 3px solid transparent;
            }

            .whatsup-theme-dark #extensionOptionsModal .nav-tabs .nav-link:hover {
                background-color: var(--whatsup-bg-tertiary);
                color: var(--whatsup-text-primary);
                border-bottom-color: var(--whatsup-border);
            }

            .whatsup-theme-dark #extensionOptionsModal .nav-tabs .nav-link.active {
                color: var(--whatsup-accent);
                background-color: var(--whatsup-bg-secondary);
                border-bottom-color: var(--whatsup-accent);
            }

            .whatsup-theme-dark #extensionOptionsModal .tab-content {
                background-color: var(--whatsup-bg-secondary);
            }

            .whatsup-theme-dark #extensionOptionsModal .form-group {
                background-color: var(--whatsup-bg-tertiary);
                border: 1px solid var(--whatsup-border);
                color: var(--whatsup-text-primary);
            }

            .whatsup-theme-dark #extensionOptionsModal .form-group:hover {
                border-color: var(--whatsup-accent);
                box-shadow: 0 2px 8px var(--whatsup-shadow);
            }

            .whatsup-theme-dark #extensionOptionsModal .form-control {
                background-color: var(--whatsup-bg-primary);
                border: 2px solid var(--whatsup-border);
                color: var(--whatsup-text-primary);
            }

            .whatsup-theme-dark #extensionOptionsModal .form-control:focus {
                background-color: var(--whatsup-bg-primary);
                border-color: var(--whatsup-accent);
                color: var(--whatsup-text-primary);
                box-shadow: 0 0 0 0.2rem rgba(102, 126, 234, 0.25);
            }

            .whatsup-theme-dark #extensionOptionsModal .form-text {
                color: var(--whatsup-text-muted);
            }

            .whatsup-theme-dark #extensionOptionsModal .text-muted {
                color: var(--whatsup-text-muted) !important;
            }

            .whatsup-theme-dark #extensionOptionsModal .custom-control-label {
                color: var(--whatsup-text-primary);
            }

            .whatsup-theme-dark #extensionOptionsModal .custom-switch .custom-control-label::before {
                background-color: var(--whatsup-border);
            }

            .whatsup-theme-dark #extensionOptionsModal .btn-secondary {
                background-color: var(--whatsup-bg-tertiary);
                border-color: var(--whatsup-border);
                color: var(--whatsup-text-primary);
            }

            .whatsup-theme-dark #extensionOptionsModal .btn-secondary:hover {
                background-color: var(--whatsup-border);
                border-color: var(--whatsup-text-muted);
            }

            .whatsup-theme-dark #extensionOptionsModal .btn-outline-primary {
                border-color: var(--whatsup-accent);
                color: var(--whatsup-accent);
            }

            .whatsup-theme-dark #extensionOptionsModal .btn-outline-primary:hover {
                background-color: var(--whatsup-accent);
                border-color: var(--whatsup-accent);
                color: white;
            }

            /* 主题预览深色样式 */
            .whatsup-theme-dark .theme-preview {
                border-color: var(--whatsup-border);
            }

            .whatsup-theme-dark .theme-preview:hover {
                border-color: var(--whatsup-accent);
            }

            .whatsup-theme-dark .theme-preview.active {
                border-color: var(--whatsup-accent);
            }

            /* WhatsApp Web深色主题兼容 */
            .whatsup-theme-dark [data-testid="app-wrapper"] {
                filter: invert(1) hue-rotate(180deg);
            }

            .whatsup-theme-dark [data-testid="app-wrapper"] img,
            .whatsup-theme-dark [data-testid="app-wrapper"] video,
            .whatsup-theme-dark [data-testid="app-wrapper"] canvas {
                filter: invert(1) hue-rotate(180deg);
            }

            /* WhatsApp Web 聊天列表标签栏深色主题 - 使用更强的选择器 */
            body.whatsup-theme-dark #pane-side header,
            body.whatsup-theme-dark [data-testid="chat-list-header"],
            body.whatsup-theme-dark div[role="tablist"],
            body.whatsup-theme-dark #side header,
            body.whatsup-theme-dark ._2jrUP,
            body.whatsup-theme-dark ._3auIg {
                background-color: #1f2937 !important;
            }

            /* 标签栏按钮深色主题 */
            body.whatsup-theme-dark #pane-side header button,
            body.whatsup-theme-dark [data-testid="chat-list-header"] button,
            body.whatsup-theme-dark div[role="tablist"] button,
            body.whatsup-theme-dark #side header button,
            body.whatsup-theme-dark ._2jrUP button,
            body.whatsup-theme-dark [role="tab"],
            body.whatsup-theme-dark button[role="tab"] {
                background-color: transparent !important;
                color: #d1d5db !important;
                border-color: transparent !important;
            }

            /* 标签栏按钮悬停效果 */
            body.whatsup-theme-dark #pane-side header button:hover,
            body.whatsup-theme-dark #side header button:hover,
            body.whatsup-theme-dark [role="tab"]:hover {
                background-color: #374151 !important;
                color: #f9fafb !important;
            }

            /* 标签栏激活状态 */
            body.whatsup-theme-dark #pane-side header button[aria-selected="true"],
            body.whatsup-theme-dark #side header button[aria-selected="true"],
            body.whatsup-theme-dark button[role="tab"][aria-selected="true"],
            body.whatsup-theme-dark [role="tab"][aria-selected="true"] {
                background-color: transparent !important;
                color: #667eea !important;
                border-bottom: 3px solid #667eea !important;
            }

            /* 标签栏文本 */
            body.whatsup-theme-dark #pane-side header span,
            body.whatsup-theme-dark #side header span,
            body.whatsup-theme-dark [data-testid="chat-list-header"] span,
            body.whatsup-theme-dark div[role="tablist"] span,
            body.whatsup-theme-dark ._2jrUP span {
                color: inherit !important;
            }

            /* 标签栏分隔线 */
            body.whatsup-theme-dark #pane-side header,
            body.whatsup-theme-dark #side header,
            body.whatsup-theme-dark [data-testid="chat-list-header"],
            body.whatsup-theme-dark div[role="tablist"] {
                border-bottom: 1px solid #4b5563 !important;
            }

            /* 标签栏容器背景 */
            body.whatsup-theme-dark #pane-side,
            body.whatsup-theme-dark #side,
            body.whatsup-theme-dark [data-testid="chat-list"],
            body.whatsup-theme-dark ._2Ts6i {
                background-color: #111827 !important;
            }
            
            /* 通知栏背景修复（图片中的绿色通知） */
            body.whatsup-theme-dark ._2hqOq,
            body.whatsup-theme-dark [data-testid="alert-notification"] {
                background-color: #10b981 !important;
                color: white !important;
            }
        `;
    }

    /**
     * 获取浅色主题CSS
     * @returns {string} 浅色主题CSS
     */
    getLightThemeCSS() {
        return `
            /* 浅色主题样式 */
            .whatsup-theme-light {
                --whatsup-bg-primary: #ffffff;
                --whatsup-bg-secondary: #f8f9fa;
                --whatsup-bg-tertiary: #e9ecef;
                --whatsup-text-primary: #212529;
                --whatsup-text-secondary: #495057;
                --whatsup-text-muted: #6c757d;
                --whatsup-border: #dee2e6;
                --whatsup-accent: #667eea;
                --whatsup-accent-hover: #5a67d8;
                --whatsup-success: #28a745;
                --whatsup-warning: #ffc107;
                --whatsup-error: #dc3545;
                --whatsup-shadow: rgba(0, 0, 0, 0.1);
            }

            /* 扩展UI浅色主题 */
            .whatsup-theme-light #extensionOptionsModal .modal-content {
                background-color: var(--whatsup-bg-primary);
                color: var(--whatsup-text-primary);
            }

            .whatsup-theme-light #extensionOptionsModal .modal-body {
                background-color: var(--whatsup-bg-secondary);
            }

            .whatsup-theme-light #extensionOptionsModal .form-group {
                background-color: var(--whatsup-bg-primary);
                border: 1px solid var(--whatsup-border);
            }

            .whatsup-theme-light #extensionOptionsModal .form-control {
                background-color: var(--whatsup-bg-primary);
                border: 2px solid var(--whatsup-border);
                color: var(--whatsup-text-primary);
            }

            .whatsup-theme-light #extensionOptionsModal .text-muted {
                color: var(--whatsup-text-muted) !important;
            }
        `;
    }

    /**
     * 启用WhatsApp Web深色主题
     */
    enableWhatsAppDarkTheme() {
        // 尝试触发WhatsApp Web的深色主题
        try {
            // 查找主题切换按钮
            const themeButton = document.querySelector('[data-testid="menu"] [role="button"]');
            if (themeButton && themeButton.textContent.includes('Dark')) {
                themeButton.click();
            }

            // 或者直接添加深色主题类
            document.body.classList.add('dark');
            
            // 设置localStorage以保持深色主题
            localStorage.setItem('theme', 'dark');
        } catch (error) {
            console.warn('Failed to enable WhatsApp dark theme:', error);
        }
    }

    /**
     * 禁用WhatsApp Web深色主题
     */
    disableWhatsAppDarkTheme() {
        try {
            // 移除深色主题类
            console.log("这里移除了dark1010")
            document.body.classList.remove('dark');
            
            // 设置localStorage以保持浅色主题
            localStorage.setItem('theme', 'light');
        } catch (error) {
            console.warn('Failed to disable WhatsApp dark theme:', error);
        }
    }

    /**
     * 设置系统主题监听器
     */
    setupSystemThemeListener() {
        if (!window.matchMedia) return;

        this.systemThemeMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        
        const handleSystemThemeChange = (e) => {
            const newTheme = e.matches ? 'dark' : 'light';
            this.setTheme(newTheme);
        };

        // 添加监听器
        if (this.systemThemeMediaQuery.addListener) {
            this.systemThemeMediaQuery.addListener(handleSystemThemeChange);
        } else if (this.systemThemeMediaQuery.addEventListener) {
            this.systemThemeMediaQuery.addEventListener('change', handleSystemThemeChange);
        }
    }

    /**
     * 移除系统主题监听器
     */
    removeSystemThemeListener() {
        if (!this.systemThemeMediaQuery) return;

        // 移除监听器
        if (this.systemThemeMediaQuery.removeListener) {
            this.systemThemeMediaQuery.removeListener();
        } else if (this.systemThemeMediaQuery.removeEventListener) {
            this.systemThemeMediaQuery.removeEventListener('change');
        }

        this.systemThemeMediaQuery = null;
    }

    /**
     * 触发主题变更事件
     * @param {string} theme - 新主题
     */
    dispatchThemeChangeEvent(theme) {
        const event = new CustomEvent('whatsup-theme-changed', {
            detail: { theme, previousTheme: this.currentTheme }
        });
        document.dispatchEvent(event);
    }

    /**
     * 获取当前主题
     * @returns {string} 当前主题名称
     */
    getCurrentTheme() {
        return this.currentTheme || this.config.get('theme.currentTheme') || 'light';
    }

    /**
     * 切换主题
     */
    async toggleTheme() {
        const currentTheme = this.getCurrentTheme();
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        await this.setTheme(newTheme);
        return newTheme;
    }

    /**
     * 检查是否为深色主题
     * @returns {boolean} 是否为深色主题
     */
    isDarkTheme() {
        return this.getCurrentTheme() === 'dark';
    }

    /**
     * 检查是否启用了自动主题切换
     * @returns {boolean} 是否启用自动主题切换
     */
    isAutoThemeEnabled() {
        return this.config.get('theme.autoTheme') || false;
    }

    /**
     * 获取主题摘要
     * @returns {Object} 主题摘要信息
     */
    getThemeSummary() {
        return {
            currentTheme: this.getCurrentTheme(),
            autoTheme: this.isAutoThemeEnabled(),
            systemTheme: this.getSystemTheme(),
            isDark: this.isDarkTheme()
        };
    }

    /**
     * 重置主题设置
     */
    async resetTheme() {
        // 移除当前主题
        if (this.currentTheme) {
            this.removeTheme(this.currentTheme);
        }

        // 移除系统主题监听器
        this.removeSystemThemeListener();

        // 重置为默认浅色主题
        this.currentTheme = null;
        await this.setTheme('light');
    }

    /**
     * 销毁主题管理器
     */
    destroy() {
        // 移除当前主题
        if (this.currentTheme) {
            this.removeTheme(this.currentTheme);
        }

        // 移除系统主题监听器
        this.removeSystemThemeListener();

        // 清理引用
        this.config = null;
        this.currentTheme = null;
    }
}
