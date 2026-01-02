/**
 * 主题切换器 - Theme Switcher
 * 提供实时主题切换功能和UI集成
 */

export class ThemeSwitcher {
    constructor(themeManager, config) {
        this.themeManager = themeManager;
        this.config = config;
        this.initialized = false;
    }

    /**
     * 初始化主题切换器
     */
    async init() {
        if (this.initialized) {
            console.warn('[ThemeSwitcher] Already initialized');
            return;
        }

        console.log('[ThemeSwitcher] 🎨 Initializing theme switcher...');

        try {
            // 应用保存的主题设置
            await this.applyStoredTheme();

            // 设置UI事件监听器
            this.setupEventListeners();

            // 创建快捷切换按钮（可选）
            this.createQuickToggleButton();

            this.initialized = true;
            console.log('[ThemeSwitcher] ✅ Theme switcher initialized');

        } catch (error) {
            console.error('[ThemeSwitcher] ❌ Failed to initialize:', error);
            throw error;
        }
    }

    /**
     * 应用保存的主题设置
     */
    async applyStoredTheme() {
        const savedTheme = this.config.get('theme.currentTheme') || 'light';
        const autoTheme = this.config.get('theme.autoSwitch') || false;

        console.log('[ThemeSwitcher] Applying saved theme:', {
            savedTheme,
            autoTheme
        });

        if (autoTheme) {
            const systemTheme = this.themeManager.getSystemTheme();
            await this.themeManager.setTheme(systemTheme);
            this.themeManager.setupSystemThemeListener();
        } else {
            await this.themeManager.setTheme(savedTheme);
        }
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        console.log('[ThemeSwitcher] Setting up event listeners...');

        // 延迟设置，等待DOM元素加载
        const setupInterval = setInterval(() => {
            const themeSelect = document.getElementById('currentTheme');
            const autoThemeCheckbox = document.getElementById('autoTheme');

            if (themeSelect && autoThemeCheckbox) {
                clearInterval(setupInterval);

                // 主题选择下拉菜单
                themeSelect.addEventListener('change', async (e) => {
                    const newTheme = e.target.value;
                    console.log('[ThemeSwitcher] 🎨 Theme changed to:', newTheme);
                    
                    await this.changeTheme(newTheme);
                });

                // 自动主题切换复选框
                autoThemeCheckbox.addEventListener('change', async (e) => {
                    const enabled = e.target.checked;
                    console.log('[ThemeSwitcher] 🔄 Auto theme:', enabled);
                    
                    await this.toggleAutoTheme(enabled);
                });

                // 加载当前设置到UI
                this.loadCurrentSettings();

                console.log('[ThemeSwitcher] ✅ Event listeners set up');
            }
        }, 100);

        // 5秒后超时清理
        setTimeout(() => clearInterval(setupInterval), 5000);
    }

    /**
     * 加载当前设置到UI
     */
    loadCurrentSettings() {
        const themeSelect = document.getElementById('currentTheme');
        const autoThemeCheckbox = document.getElementById('autoTheme');

        if (themeSelect) {
            const currentTheme = this.themeManager.getCurrentTheme();
            themeSelect.value = currentTheme;
            console.log('[ThemeSwitcher] Loaded current theme:', currentTheme);
        }

        if (autoThemeCheckbox) {
            const autoTheme = this.config.get('theme.autoSwitch') || false;
            autoThemeCheckbox.checked = autoTheme;
            console.log('[ThemeSwitcher] Loaded auto theme:', autoTheme);
        }
    }

    /**
     * 切换主题
     * @param {string} theme - 主题名称 (light/dark)
     */
    async changeTheme(theme) {
        try {
            // 禁用自动主题（如果启用了）
            if (this.config.get('theme.autoSwitch')) {
                this.config.set('theme.autoSwitch', false);
                await this.config.save();

                const autoThemeCheckbox = document.getElementById('autoTheme');
                if (autoThemeCheckbox) {
                    autoThemeCheckbox.checked = false;
                }
            }

            // 切换主题
            await this.themeManager.setTheme(theme);

            // 显示通知
            this.showNotification(`Theme switched to ${theme}`, 'success');

            console.log('[ThemeSwitcher] ✅ Theme changed successfully:', theme);

        } catch (error) {
            console.error('[ThemeSwitcher] ❌ Failed to change theme:', error);
            this.showNotification('Failed to change theme', 'error');
        }
    }

    /**
     * 切换自动主题
     * @param {boolean} enabled - 是否启用
     */
    async toggleAutoTheme(enabled) {
        try {
            this.config.set('theme.autoSwitch', enabled);
            await this.config.save();

            if (enabled) {
                // 获取并应用系统主题
                const systemTheme = this.themeManager.getSystemTheme();
                await this.themeManager.setTheme(systemTheme);
                this.themeManager.setupSystemThemeListener();

                // 更新下拉菜单
                const themeSelect = document.getElementById('currentTheme');
                if (themeSelect) {
                    themeSelect.value = systemTheme;
                }

                this.showNotification(`Auto theme enabled (System: ${systemTheme})`, 'success');
            } else {
                // 移除系统主题监听器
                this.themeManager.removeSystemThemeListener();
                this.showNotification('Auto theme disabled', 'info');
            }

            console.log('[ThemeSwitcher] ✅ Auto theme toggled:', enabled);

        } catch (error) {
            console.error('[ThemeSwitcher] ❌ Failed to toggle auto theme:', error);
            this.showNotification('Failed to toggle auto theme', 'error');
        }
    }

    /**
     * 创建快捷切换按钮
     */
    createQuickToggleButton() {
        // 检查是否已存在
        if (document.getElementById('whatsup-theme-toggle-btn')) {
            return;
        }

        // 创建按钮
        const button = document.createElement('button');
        button.id = 'whatsup-theme-toggle-btn';
        button.className = 'whatsup-theme-toggle';
        button.title = 'Toggle Theme';
        button.innerHTML = '🌓';
        
        // 样式
        button.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 50px;
            height: 50px;
            border-radius: 50%;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border: none;
            font-size: 24px;
            cursor: pointer;
            z-index: 9999;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            transition: all 0.3s ease;
            display: none;
        `;

        // 悬停效果
        button.addEventListener('mouseenter', () => {
            button.style.transform = 'scale(1.1)';
            button.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.4)';
        });

        button.addEventListener('mouseleave', () => {
            button.style.transform = 'scale(1)';
            button.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
        });

        // 点击事件
        button.addEventListener('click', async () => {
            const newTheme = await this.themeManager.toggleTheme();
            this.updateToggleButton(button, newTheme);
            this.showNotification(`Switched to ${newTheme} theme`, 'success');

            // 更新UI中的选择框
            const themeSelect = document.getElementById('currentTheme');
            if (themeSelect) {
                themeSelect.value = newTheme;
            }
        });

        // 添加到页面
        document.body.appendChild(button);

        // 更新按钮图标
        this.updateToggleButton(button, this.themeManager.getCurrentTheme());

        console.log('[ThemeSwitcher] ✅ Quick toggle button created');
    }

    /**
     * 更新切换按钮
     * @param {HTMLElement} button - 按钮元素
     * @param {string} theme - 当前主题
     */
    updateToggleButton(button, theme) {
        if (!button) return;

        if (theme === 'dark') {
            button.innerHTML = '🌙';
            button.title = 'Switch to Light Theme';
        } else {
            button.innerHTML = '☀️';
            button.title = 'Switch to Dark Theme';
        }
    }

    /**
     * 显示通知
     * @param {string} message - 通知消息
     * @param {string} type - 通知类型
     */
    showNotification(message, type = 'info') {
        try {
            if (typeof toastr !== 'undefined') {
                toastr[type](message);
            } else if (typeof alertify !== 'undefined') {
                alertify.notify(message, type, 2);
            } else {
                console.log(`[ThemeSwitcher] [${type.toUpperCase()}] ${message}`);
            }
        } catch (error) {
            console.log(`[ThemeSwitcher] [${type.toUpperCase()}] ${message}`);
        }
    }

    /**
     * 显示/隐藏快捷切换按钮
     * @param {boolean} show - 是否显示
     */
    toggleQuickButton(show) {
        const button = document.getElementById('whatsup-theme-toggle-btn');
        if (button) {
            button.style.display = show ? 'block' : 'none';
        }
    }

    /**
     * 获取当前主题信息
     * @returns {Object} 主题信息
     */
    getThemeInfo() {
        return {
            currentTheme: this.themeManager.getCurrentTheme(),
            autoTheme: this.config.get('theme.autoSwitch') || false,
            systemTheme: this.themeManager.getSystemTheme(),
            isDark: this.themeManager.isDarkTheme()
        };
    }

    /**
     * 重置主题设置
     */
    async reset() {
        console.log('[ThemeSwitcher] Resetting theme settings...');
        
        this.config.set('theme.currentTheme', 'light');
        this.config.set('theme.autoSwitch', false);
        await this.config.save();

        await this.themeManager.setTheme('light');
        this.themeManager.removeSystemThemeListener();

        this.loadCurrentSettings();

        console.log('[ThemeSwitcher] ✅ Theme settings reset');
    }

    /**
     * 销毁主题切换器
     */
    destroy() {
        console.log('[ThemeSwitcher] Destroying theme switcher...');

        // 移除快捷按钮
        const button = document.getElementById('whatsup-theme-toggle-btn');
        if (button) {
            button.remove();
        }

        this.initialized = false;
        console.log('[ThemeSwitcher] ✅ Theme switcher destroyed');
    }
}

/**
 * 全局快捷方法：切换主题
 */
window.toggleWhatsUpTheme = async function() {
    if (window.whatsUpExtension && window.whatsUpExtension.themeSwitcher) {
        const newTheme = await window.whatsUpExtension.themeManager.toggleTheme();
        console.log(`✅ Theme switched to: ${newTheme}`);
        return newTheme;
    } else {
        console.warn('⚠️ Theme switcher not available');
    }
};

/**
 * 调试工具：检查主题状态
 */
window.checkThemeStatus = function() {
    console.log('=== WhatsUp Theme Debug Info ===');
    console.log('Body classes:', document.body.className);
    console.log('Current theme:', window.whatsUpExtension?.themeManager?.getCurrentTheme());
    
    // 检查主题样式是否存在
    const darkStyle = document.getElementById('whatsup-theme-dark-style');
    const lightStyle = document.getElementById('whatsup-theme-light-style');
    console.log('Dark theme style element exists:', !!darkStyle);
    console.log('Light theme style element exists:', !!lightStyle);
    
    // 检查标签栏元素
    const tablist = document.querySelector('div[role="tablist"]');
    const sideHeader = document.querySelector('#side header');
    console.log('Tablist element found:', !!tablist);
    console.log('Side header element found:', !!sideHeader);
    
    if (tablist) {
        console.log('Tablist computed background:', window.getComputedStyle(tablist).backgroundColor);
    }
    if (sideHeader) {
        console.log('Side header computed background:', window.getComputedStyle(sideHeader).backgroundColor);
    }
    
    console.log('=== End Debug Info ===');
};

console.log('[ThemeSwitcher] 📦 Module loaded');
console.log('[ThemeSwitcher] 💡 Use window.checkThemeStatus() to debug theme issues');
