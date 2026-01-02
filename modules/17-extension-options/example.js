/**
 * 扩展选项配置模块使用示例
 * Extension Options Module Usage Example
 * 
 * 演示如何集成和使用扩展选项配置功能
 */

import ExtensionOptions from './index.js';

/**
 * 基本使用示例
 */
async function basicUsageExample() {
    console.log('=== Basic Usage Example ===');
    
    try {
        // 初始化扩展选项模块
        await ExtensionOptions.init();
        
        // 显示配置模态框
        ExtensionOptions.showConfigModal();
        
        console.log('Extension options initialized and modal shown');
    } catch (error) {
        console.error('Failed to initialize extension options:', error);
    }
}

/**
 * 配置管理示例
 */
async function configManagementExample() {
    console.log('=== Configuration Management Example ===');
    
    try {
        await ExtensionOptions.init();
        
        // 获取配置项
        const hideOnlineStatus = ExtensionOptions.getConfig('privacy.hideOnlineStatus');
        console.log('Hide online status:', hideOnlineStatus);
        
        // 设置配置项
        ExtensionOptions.setConfig('privacy.hideOnlineStatus', true);
        ExtensionOptions.setConfig('theme.currentTheme', 'dark');
        
        // 保存配置
        await ExtensionOptions.saveConfig();
        console.log('Configuration saved');
        
        // 获取当前语言
        const currentLanguage = ExtensionOptions.getCurrentLanguage();
        console.log('Current language:', currentLanguage);
        
        // 获取翻译文本
        const optionsText = ExtensionOptions.getText('opcoes12');
        console.log('Options text:', optionsText);
        
    } catch (error) {
        console.error('Configuration management error:', error);
    }
}

/**
 * 主题管理示例
 */
async function themeManagementExample() {
    console.log('=== Theme Management Example ===');
    
    try {
        await ExtensionOptions.init();
        
        // 获取主题管理器
        const themeManager = ExtensionOptions.theme;
        
        if (themeManager) {
            // 获取当前主题
            const currentTheme = themeManager.getCurrentTheme();
            console.log('Current theme:', currentTheme);
            
            // 切换主题
            const newTheme = await themeManager.toggleTheme();
            console.log('Switched to theme:', newTheme);
            
            // 检查是否为深色主题
            const isDark = themeManager.isDarkTheme();
            console.log('Is dark theme:', isDark);
            
            // 获取系统主题
            const systemTheme = themeManager.getSystemTheme();
            console.log('System theme:', systemTheme);
        }
        
    } catch (error) {
        console.error('Theme management error:', error);
    }
}

/**
 * 隐私设置示例
 */
async function privacySettingsExample() {
    console.log('=== Privacy Settings Example ===');
    
    try {
        await ExtensionOptions.init();
        
        // 设置隐私选项
        ExtensionOptions.setConfig('privacy.hideOnlineStatus', true);
        ExtensionOptions.setConfig('privacy.disableReadReceipts', true);
        ExtensionOptions.setConfig('privacy.autoRejectCalls', false);
        
        // 保存并应用设置
        await ExtensionOptions.saveConfig();
        
        // 获取隐私设置摘要
        const privacyManager = ExtensionOptions.privacy;
        if (privacyManager) {
            const summary = privacyManager.getPrivacySummary();
            console.log('Privacy summary:', summary);
        }
        
    } catch (error) {
        console.error('Privacy settings error:', error);
    }
}

/**
 * 配置导入导出示例
 */
async function importExportExample() {
    console.log('=== Import/Export Example ===');
    
    try {
        await ExtensionOptions.init();
        
        // 导出配置
        const configData = ExtensionOptions.exportConfig();
        console.log('Exported config:', configData);
        
        // 修改一些设置
        ExtensionOptions.setConfig('theme.currentTheme', 'light');
        ExtensionOptions.setConfig('privacy.hideOnlineStatus', false);
        
        // 导入之前的配置
        await ExtensionOptions.importConfig(configData);
        console.log('Configuration imported successfully');
        
    } catch (error) {
        console.error('Import/export error:', error);
    }
}

/**
 * 事件监听示例
 */
async function eventListenerExample() {
    console.log('=== Event Listener Example ===');
    
    try {
        await ExtensionOptions.init();
        
        // 监听配置变更
        ExtensionOptions.config.addListener((key, newValue, oldValue) => {
            console.log(`Config changed: ${key}`, { newValue, oldValue });
        });
        
        // 监听主题变更
        document.addEventListener('whatsup-theme-changed', (e) => {
            console.log('Theme changed:', e.detail);
        });
        
        // 测试配置变更
        ExtensionOptions.setConfig('theme.currentTheme', 'dark');
        ExtensionOptions.setConfig('privacy.hideOnlineStatus', true);
        
    } catch (error) {
        console.error('Event listener error:', error);
    }
}

/**
 * 语言切换示例
 */
async function languageExample() {
    console.log('=== Language Example ===');
    
    try {
        await ExtensionOptions.init();
        
        // 获取支持的语言
        const supportedLanguages = ExtensionOptions.locale.getSupportedLanguages();
        console.log('Supported languages:', supportedLanguages);
        
        // 切换语言
        await ExtensionOptions.setLanguage('pt');
        console.log('Language switched to Portuguese');
        
        // 获取翻译文本
        const optionsText = ExtensionOptions.getText('opcoes12');
        const privacyText = ExtensionOptions.getText('privacidade');
        console.log('Options text (PT):', optionsText);
        console.log('Privacy text (PT):', privacyText);
        
        // 切换回英语
        await ExtensionOptions.setLanguage('en');
        console.log('Language switched back to English');
        
    } catch (error) {
        console.error('Language error:', error);
    }
}

/**
 * 集成状态检查示例
 */
async function integrationStatusExample() {
    console.log('=== Integration Status Example ===');
    
    try {
        await ExtensionOptions.init();
        
        // 获取集成状态
        const integrationStatus = ExtensionOptions.integration.getIntegrationStatus();
        console.log('Integration status:', integrationStatus);
        
        // 获取存储使用情况
        const storageUsage = await ExtensionOptions.storage.getUsage();
        console.log('Storage usage:', storageUsage);
        
        // 获取配置摘要
        const configSummary = ExtensionOptions.config.getSummary();
        console.log('Config summary:', configSummary);
        
    } catch (error) {
        console.error('Integration status error:', error);
    }
}

/**
 * 完整的集成示例
 */
async function fullIntegrationExample() {
    console.log('=== Full Integration Example ===');
    
    try {
        // 1. 初始化模块
        await ExtensionOptions.init();
        console.log('✓ Extension options initialized');
        
        // 2. 设置初始配置
        const initialConfig = {
            'privacy.hideOnlineStatus': true,
            'privacy.disableReadReceipts': true,
            'theme.currentTheme': 'dark',
            'language.current': 'en',
            'advanced.debugMode': false
        };
        
        for (const [key, value] of Object.entries(initialConfig)) {
            ExtensionOptions.setConfig(key, value);
        }
        
        // 3. 保存配置
        await ExtensionOptions.saveConfig();
        console.log('✓ Initial configuration saved');
        
        // 4. 显示配置界面
        ExtensionOptions.showConfigModal();
        console.log('✓ Configuration modal displayed');
        
        // 5. 设置事件监听器
        ExtensionOptions.config.addListener((key, newValue) => {
            console.log(`Configuration updated: ${key} = ${newValue}`);
        });
        
        document.addEventListener('whatsup-theme-changed', (e) => {
            console.log(`Theme changed to: ${e.detail.theme}`);
        });
        
        console.log('✓ Event listeners set up');
        console.log('🎉 Full integration completed successfully!');
        
        // 返回扩展选项实例，供外部使用
        return ExtensionOptions;
        
    } catch (error) {
        console.error('Full integration failed:', error);
        throw error;
    }
}

/**
 * 在页面加载后自动运行示例
 */
document.addEventListener('DOMContentLoaded', async () => {
    console.log('WhatsUp+ Extension Options - Usage Examples');
    console.log('==========================================');
    
    try {
        // 运行完整集成示例
        const extensionOptions = await fullIntegrationExample();
        
        // 将实例暴露到全局作用域，方便调试
        window.WhatsUpExtensionOptions = extensionOptions;
        
        console.log('Extension options available globally as: window.WhatsUpExtensionOptions');
        
        // 可以取消注释以下行来运行其他示例
        // await configManagementExample();
        // await themeManagementExample();
        // await privacySettingsExample();
        // await importExportExample();
        // await eventListenerExample();
        // await languageExample();
        // await integrationStatusExample();
        
    } catch (error) {
        console.error('Examples failed to run:', error);
    }
});

// 导出示例函数，供外部调用
export {
    basicUsageExample,
    configManagementExample,
    themeManagementExample,
    privacySettingsExample,
    importExportExample,
    eventListenerExample,
    languageExample,
    integrationStatusExample,
    fullIntegrationExample
};
