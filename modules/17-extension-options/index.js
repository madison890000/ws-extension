/**
 * 扩展选项配置模块 - 主入口文件
 * Extension Options Module - Main Entry Point
 * 
 * 复制WhatsUp+原有的配置功能，提供完整的扩展选项管理
 */

import { ExtensionOptionsUI } from './ui.js';
import { ConfigManager } from './config.js';
import { PrivacyManager } from './privacy.js';
import { ThemeManager } from './theme.js';
import { ThemeSwitcher } from './theme-switcher.js';
import { StorageManager } from './storage.js';
import { LocaleManager } from './locales.js';
import { IntegrationManager } from './integration.js';

class ExtensionOptions {
    constructor() {
        this.ui = null;
        this.config = null;
        this.privacy = null;
        this.theme = null;
        this.themeSwitcher = null;
        this.storage = null;
        this.locale = null;
        this.integration = null;
        this.isInitialized = false;
    }

    /**
     * 加载样式文件
     */
    loadStyles() {
        // 检查样式是否已加载
        if (document.getElementById('whatsup-options-styles')) {
            return;
        }
        
        try {
            const styleUrl = chrome.runtime.getURL('modules/17-extension-options/styles.css');
            const link = document.createElement('link');
            link.id = 'whatsup-options-styles';
            link.rel = 'stylesheet';
            link.type = 'text/css';
            link.href = styleUrl;
            document.head.appendChild(link);
            console.log('[ExtensionOptions] Styles loaded:', styleUrl);
        } catch (error) {
            console.error('[ExtensionOptions] Failed to load styles:', error);
        }
    }

    /**
     * 初始化扩展选项模块
     */
    async init() {
        console.log('[ExtensionOptions] init() called, isInitialized:', this.isInitialized);
        
        if (this.isInitialized) {
            // Extension Options module already initialized
            console.log('[ExtensionOptions] Already initialized, skipping');
            return;
        }

        try {
            // 首先加载样式
            this.loadStyles();
            
            console.log('[ExtensionOptions] Initializing components...');
            
            // 逐步初始化各个管理器，便于调试
            this.storage = new StorageManager();
            
            this.locale = new LocaleManager();
            
            this.config = new ConfigManager(this.storage, this.locale);
            
            this.privacy = new PrivacyManager(this.config);
            
            this.theme = new ThemeManager(this.config);
            
            this.themeSwitcher = new ThemeSwitcher(this.theme, this.config);
            
            this.ui = new ExtensionOptionsUI(this.config, this.locale, this);
            
            this.integration = new IntegrationManager(this);

            await this.loadConfig();
            
            await this.initializeUI();
            
            await this.applyCurrentSettings();
            
            // 初始化主题切换器
            await this.themeSwitcher.init();

            this.isInitialized = true;
        } catch (error) {
            console.error('❌ Failed to initialize Extension Options module:', error);
            console.error('Error details:', error.stack);
            
            // 清理已初始化的组件
            this.cleanup();
            
            throw error;
        }
    }

    /**
     * 安全地初始化UI
     */
    async initializeUI() {
        try {
            if (this.ui && typeof this.ui.init === 'function') {
                this.ui.init();
            } else {
                console.warn('UI component not available or init method missing');
            }
        } catch (error) {
            console.error('Failed to initialize UI:', error);
            // UI初始化失败不应该阻止整个模块
        }
    }

    /**
     * 清理资源
     */
    cleanup() {
        try {
            if (this.ui && typeof this.ui.destroy === 'function') {
                this.ui.destroy();
            }
            if (this.integration && typeof this.integration.destroy === 'function') {
                this.integration.destroy();
            }
        } catch (error) {
            console.error('Error during cleanup:', error);
        }
        
        // 重置状态
        this.isInitialized = false;
        this.ui = null;
        this.config = null;
        this.privacy = null;
        this.theme = null;
        this.themeSwitcher = null;
        this.storage = null;
        this.locale = null;
        this.integration = null;
    }

    /**
     * 显示配置模态框
     */
    showConfigModal() {
        console.log('[ExtensionOptions] showConfigModal called, isInitialized:', this.isInitialized);
        
        // 确保样式已加载
        this.loadStyles();
        
        if (!this.isInitialized) {
            console.error('[ExtensionOptions] Module not initialized, trying to init now...');
            // 尝试初始化
            this.init().then(() => {
                console.log('[ExtensionOptions] Init completed, showing modal');
                if (this.ui) {
                    this.ui.showModal();
                }
            }).catch(err => {
                console.error('[ExtensionOptions] Init failed:', err);
            });
            return;
        }
        
        if (!this.ui) {
            console.error('[ExtensionOptions] UI not available');
            return;
        }
        
        console.log('[ExtensionOptions] Showing modal...');
        this.ui.showModal();
    }

    /**
     * 隐藏配置模态框
     */
    hideConfigModal() {
        if (this.ui) {
            this.ui.hideModal();
        }
    }

    /**
     * 获取配置项
     * @param {string} key - 配置键名
     * @returns {*} 配置值
     */
    getConfig(key) {
        return this.config ? this.config.get(key) : null;
    }

    /**
     * 设置配置项
     * @param {string} key - 配置键名
     * @param {*} value - 配置值
     */
    setConfig(key, value) {
        if (this.config) {
            this.config.set(key, value);
        }
    }

    /**
     * 保存配置
     */
    async saveConfig() {
        if (this.config) {
            await this.config.save();
            await this.applyCurrentSettings();
        }
    }

    /**
     * 加载配置
     */
    async loadConfig() {
        if (this.config) {
            await this.config.load();
        }
    }

    /**
     * 重置配置
     */
    async resetConfig() {
        if (this.config) {
            await this.config.reset();
            await this.applyCurrentSettings();
            if (this.ui) {
                this.ui.updateUI();
            }
        }
    }

    /**
     * 应用当前设置
     */
    async applyCurrentSettings() {
        try {
            // 应用隐私设置
            if (this.privacy) {
                await this.privacy.applySettings();
            }

            // 应用主题设置
            if (this.theme) {
                await this.theme.applyTheme();
            }
            
            // 通知页面上下文的功能管理器应用所有设置
            this.notifyPageContextSettings();
        } catch (error) {
            console.error('Failed to apply current settings:', error);
        }
    }
    
    /**
     * 通知页面上下文应用设置
     */
    notifyPageContextSettings() {
        if (!this.config) return;
        
        const settingsToApply = [
            { key: 'display.fullScreenMode', configKey: 'display.fullScreenMode' },
            { key: 'messages.restoreDeletedMessages', configKey: 'messages.restoreDeletedMessages' },
            { key: 'conversations.keepUnreadOnTop', configKey: 'conversations.keepUnreadOnTop' },
            { key: 'status.downloadByClick', configKey: 'status.downloadByClick' },
            { key: 'deleteMessages.unlimitedDelete', configKey: 'deleteMessages.unlimitedDelete' },
            { key: 'nameInMessages.addNameAtBeginning', configKey: 'nameInMessages.addNameAtBeginning' },
            { key: 'calls.autoRejectCalls', configKey: 'calls.autoRejectCalls' },
            { key: 'pinnedConversations.unlimitedPins', configKey: 'pinnedConversations.unlimitedPins' },
            { key: 'fileSize.increaseVideoLimit', configKey: 'fileSize.increaseVideoLimit' },
            { key: 'messageSharing.increaseSharingLimit', configKey: 'messageSharing.increaseSharingLimit' },
            { key: 'chats.disableChatFilters', configKey: 'chats.disableChatFilters' },
            { key: 'linkPreview.enableLargePreview', configKey: 'linkPreview.enableLargePreview' },
            { key: 'quickMessages.keepAlwaysOpen', configKey: 'quickMessages.keepAlwaysOpen' },
            { key: 'shippingNotifications.disableAutoPush', configKey: 'shippingNotifications.disableAutoPush' }
        ];
        
        settingsToApply.forEach(({ key, configKey }) => {
            const value = this.config.get(configKey);
            if (value !== undefined && value !== null) {
                window.dispatchEvent(new CustomEvent('WUPE_SETTING_CHANGE', {
                    detail: { key, value }
                }));
            }
        });
    }

    /**
     * 获取当前语言
     */
    getCurrentLanguage() {
        return this.locale ? this.locale.getCurrentLanguage() : 'en';
    }

    /**
     * 设置语言
     * @param {string} language - 语言代码
     */
    async setLanguage(language) {
        if (this.locale) {
            await this.locale.setLanguage(language);
            if (this.ui) {
                this.ui.updateUI();
            }
        }
    }

    /**
     * 获取翻译文本
     * @param {string} key - 翻译键名
     * @returns {string} 翻译后的文本
     */
    getText(key) {
        return this.locale ? this.locale.getText(key) : key;
    }

    /**
     * 导出配置
     * @returns {Object} 配置数据
     */
    exportConfig() {
        return this.config ? this.config.exportAll() : {};
    }

    /**
     * 导入配置
     * @param {Object} configData - 配置数据
     */
    async importConfig(configData) {
        if (this.config) {
            await this.config.importAll(configData);
            await this.applyCurrentSettings();
            if (this.ui) {
                this.ui.updateUI();
            }
        }
    }

    /**
     * 销毁模块
     */
    destroy() {
        if (this.ui) {
            this.ui.destroy();
        }
        
        if (this.themeSwitcher) {
            this.themeSwitcher.destroy();
        }
        
        if (this.integration) {
            this.integration.destroy();
        }

        this.isInitialized = false;
    }
}

// 创建全局实例
const extensionOptions = new ExtensionOptions();

// 暴露到window对象，供其他模块访问
if (typeof window !== 'undefined') {
    window.whatsUpExtension = extensionOptions;
    // 同时暴露为 ExtensionOptions 以兼容 mainscript.js 中的调用
    window.ExtensionOptions = extensionOptions;
}

// 导出实例和类
export default extensionOptions;
export { ExtensionOptions };
