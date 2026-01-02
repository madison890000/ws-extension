/**
 * Privacy Manager Integration
 * 隐私管理器集成接口
 * 
 * 提供与主扩展和其他模块的集成接口
 */

/**
 * Privacy Integration Class
 * 隐私集成类
 */
class PrivacyIntegration {
    constructor() {
        this.privacyManager = null;
        this.isIntegrated = false;
        this.integrationCallbacks = new Map();
    }

    /**
     * 初始化集成
     */
    async init() {
        if (this.isIntegrated) {
            return this.privacyManager;
        }

        try {
            console.log('🔄 Initializing Privacy Integration...');

            // 加载所有Privacy模块
            await this.loadAllModules();

            // 创建隐私管理器实例
            if (!window.createPrivacyManager) {
                throw new Error('Privacy Manager factory not available');
            }

            this.privacyManager = window.createPrivacyManager();
            await this.privacyManager.init();

            // 注册全局接口
            this.registerGlobalInterface();

            // 集成到扩展选项模块
            await this.integrateWithExtensionOptions();

            // 集成到主脚本
            await this.integrateWithMainScript();

            this.isIntegrated = true;
            console.log('✅ Privacy Manager integrated successfully');

            // 触发集成完成回调
            this.triggerCallbacks('integrated', this.privacyManager);

            return this.privacyManager;

        } catch (error) {
            console.error('❌ Failed to integrate Privacy Manager:', error);
            throw error;
        }
    }

    /**
     * 加载所有Privacy模块
     */
    async loadAllModules() {
        const modules = [
            'storage.js',
            'locales.js',
            'ui.js',
            'core.js',
            'modal.js',
            'index.js'
        ];

        console.log('Loading Privacy modules...');

        for (const module of modules) {
            try {
                const moduleUrl = chrome.runtime.getURL(`modules/18-privacy-manager/${module}`);
                console.log(`Loading ${module} from:`, moduleUrl);
                
                await this.loadScript(moduleUrl);
                console.log(`✅ ${module} loaded`);
            } catch (error) {
                console.error(`❌ Failed to load ${module}:`, error);
                throw error;
            }
        }

        console.log('✅ All Privacy modules loaded');
    }

    /**
     * 动态加载脚本
     */
    loadScript(url) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = url;
            script.type = 'text/javascript';
            
            script.onload = resolve;
            script.onerror = () => reject(new Error(`Failed to load script: ${url}`));
            
            (document.head || document.documentElement).appendChild(script);
        });
    }

    /**
     * 注册全局接口
     */
    registerGlobalInterface() {
        // 注册到window对象
        window.WhatsUpPrivacy = {
            manager: this.privacyManager,
            show: () => this.privacyManager.show(),
            hide: () => this.privacyManager.hide(),
            getSettings: () => this.privacyManager.getSettings(),
            updateSettings: (settings) => this.privacyManager.updateSettings(settings),
            resetSettings: () => this.privacyManager.resetSettings(),
            
            // 便捷方法
            toggleBlur: (enabled) => this.toggleBlurMode(enabled),
            toggleStealth: (enabled) => this.toggleStealthMode(enabled),
            isStealthActive: () => this.isStealthModeActive(),
            getPrivacyStatus: () => this.getPrivacyStatus()
        };

        // 注册Chrome扩展消息监听器
        if (typeof chrome !== 'undefined' && chrome.runtime) {
            chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
                this.handleExtensionMessage(request, sender, sendResponse);
                return true; // 保持消息通道开放
            });
        }

        console.log('✅ Global interface registered');
    }

    /**
     * 处理扩展消息
     */
    async handleExtensionMessage(request, sender, sendResponse) {
        try {
            switch (request.action) {
                case 'privacy.show':
                    await this.privacyManager.show();
                    sendResponse({ success: true });
                    break;

                case 'privacy.hide':
                    await this.privacyManager.hide();
                    sendResponse({ success: true });
                    break;

                case 'privacy.getSettings':
                    const settings = await this.privacyManager.getSettings();
                    sendResponse({ success: true, data: settings });
                    break;

                case 'privacy.updateSettings':
                    await this.privacyManager.updateSettings(request.settings);
                    sendResponse({ success: true });
                    break;

                case 'privacy.resetSettings':
                    await this.privacyManager.resetSettings();
                    sendResponse({ success: true });
                    break;

                case 'privacy.toggleBlur':
                    await this.toggleBlurMode(request.enabled);
                    sendResponse({ success: true });
                    break;

                case 'privacy.toggleStealth':
                    await this.toggleStealthMode(request.enabled);
                    sendResponse({ success: true });
                    break;

                case 'privacy.getStatus':
                    const status = await this.getPrivacyStatus();
                    sendResponse({ success: true, data: status });
                    break;

                default:
                    sendResponse({ success: false, error: 'Unknown action' });
            }
        } catch (error) {
            console.error('Error handling privacy message:', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    /**
     * 集成到扩展选项模块
     */
    async integrateWithExtensionOptions() {
        try {
            // 等待扩展选项模块加载
            await this.waitForModule('ExtensionOptions', 5000);

            if (window.ExtensionOptions) {
                // 添加隐私菜单项
                window.ExtensionOptions.addMenuItem({
                    id: 'privacy',
                    icon: '🛡️',
                    label: 'Privacy Settings',
                    handler: () => this.privacyManager.show()
                });

                console.log('✅ Integrated with Extension Options');
            }
        } catch (error) {
            console.warn('Extension Options integration failed:', error);
        }
    }

    /**
     * 集成到主脚本
     */
    async integrateWithMainScript() {
        try {
            // 等待主脚本加载
            await this.waitForModule('ExtensionUI', 5000);

            if (window.ExtensionUI) {
                // 更新隐私处理函数
                const originalHandlePrivacy = window.ExtensionUI.handlePrivacy;
                window.ExtensionUI.handlePrivacy = () => {
                    if (this.privacyManager) {
                        this.privacyManager.show();
                    } else {
                        console.warn('Privacy Manager not available');
                        if (originalHandlePrivacy) {
                            originalHandlePrivacy.call(window.ExtensionUI);
                        }
                    }
                };

                console.log('✅ Integrated with Main Script');
            }
        } catch (error) {
            console.warn('Main Script integration failed:', error);
        }
    }

    /**
     * 等待模块加载
     */
    waitForModule(moduleName, timeout = 10000) {
        return new Promise((resolve, reject) => {
            const startTime = Date.now();
            
            const checkModule = () => {
                if (window[moduleName]) {
                    resolve(window[moduleName]);
                    return;
                }

                if (Date.now() - startTime > timeout) {
                    reject(new Error(`Module ${moduleName} not found within timeout`));
                    return;
                }

                setTimeout(checkModule, 100);
            };

            checkModule();
        });
    }

    /**
     * 切换模糊模式
     */
    async toggleBlurMode(enabled) {
        const blurSettings = {
            blurRecentMessages: enabled,
            blurContactNames: enabled,
            blurContactPhotos: enabled,
            blurMessages: enabled
        };

        await this.privacyManager.updateSettings(blurSettings);
        
        // 触发回调
        this.triggerCallbacks('blurToggled', { enabled, settings: blurSettings });
    }

    /**
     * 切换隐身模式
     */
    async toggleStealthMode(enabled) {
        const stealthSettings = {
            hideOnlineStatus: enabled,
            hideTypingStatus: enabled,
            hideAudioListening: enabled,
            disableReadReceipts: enabled,
            disableStatusViewed: enabled
        };

        await this.privacyManager.updateSettings(stealthSettings);
        
        // 触发回调
        this.triggerCallbacks('stealthToggled', { enabled, settings: stealthSettings });
    }

    /**
     * 检查隐身模式是否激活
     */
    async isStealthModeActive() {
        const settings = await this.privacyManager.getSettings();
        
        return settings.hideOnlineStatus || 
               settings.hideTypingStatus || 
               settings.hideAudioListening || 
               settings.disableReadReceipts || 
               settings.disableStatusViewed;
    }

    /**
     * 获取隐私状态
     */
    async getPrivacyStatus() {
        const settings = await this.privacyManager.getSettings();
        const stats = await this.privacyManager.storage.getStats();
        
        const blurActive = settings.blurRecentMessages || 
                          settings.blurContactNames || 
                          settings.blurContactPhotos || 
                          settings.blurMessages;

        const stealthActive = await this.isStealthModeActive();

        const notificationsActive = settings.contactOnlineNotify || 
                                  settings.specificContactNotify || 
                                  settings.autoRejectCalls;

        return {
            isActive: stats.enabled > 0,
            totalSettings: stats.total,
            enabledSettings: stats.enabled,
            percentage: stats.percentage,
            categories: {
                blur: {
                    active: blurActive,
                    count: [
                        settings.blurRecentMessages,
                        settings.blurContactNames,
                        settings.blurContactPhotos,
                        settings.blurMessages
                    ].filter(Boolean).length
                },
                stealth: {
                    active: stealthActive,
                    count: [
                        settings.hideOnlineStatus,
                        settings.hideTypingStatus,
                        settings.hideAudioListening,
                        settings.disableReadReceipts,
                        settings.disableStatusViewed
                    ].filter(Boolean).length
                },
                notifications: {
                    active: notificationsActive,
                    count: [
                        settings.contactOnlineNotify,
                        settings.specificContactNotify,
                        settings.autoRejectCalls,
                        settings.notificationSound
                    ].filter(Boolean).length
                }
            },
            lastUpdated: Date.now()
        };
    }

    /**
     * 注册回调函数
     */
    onIntegration(event, callback) {
        if (!this.integrationCallbacks.has(event)) {
            this.integrationCallbacks.set(event, []);
        }
        this.integrationCallbacks.get(event).push(callback);
    }

    /**
     * 移除回调函数
     */
    offIntegration(event, callback) {
        if (this.integrationCallbacks.has(event)) {
            const callbacks = this.integrationCallbacks.get(event);
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
    }

    /**
     * 触发回调函数
     */
    triggerCallbacks(event, data) {
        if (this.integrationCallbacks.has(event)) {
            this.integrationCallbacks.get(event).forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`Error in ${event} callback:`, error);
                }
            });
        }
    }

    /**
     * 创建快速切换按钮
     */
    createQuickToggle() {
        // 移除现有按钮
        const existingToggle = document.getElementById('privacy-quick-toggle');
        if (existingToggle) {
            existingToggle.remove();
        }

        // 创建新按钮
        const toggle = document.createElement('button');
        toggle.id = 'privacy-quick-toggle';
        toggle.className = 'privacy-quick-toggle';
        toggle.innerHTML = '🛡️';
        toggle.title = 'Privacy Quick Toggle';

        // 点击事件
        toggle.addEventListener('click', async () => {
            const isActive = await this.isStealthModeActive();
            await this.toggleStealthMode(!isActive);
            
            // 更新按钮状态
            toggle.classList.toggle('active', !isActive);
            toggle.innerHTML = !isActive ? '🔒' : '🛡️';
        });

        document.body.appendChild(toggle);
        return toggle;
    }

    /**
     * 获取集成状态
     */
    getIntegrationStatus() {
        return {
            isIntegrated: this.isIntegrated,
            hasPrivacyManager: !!this.privacyManager,
            globalInterfaceAvailable: !!window.WhatsUpPrivacy,
            extensionOptionsIntegrated: !!window.ExtensionOptions,
            mainScriptIntegrated: !!window.ExtensionUI
        };
    }

    /**
     * 销毁集成
     */
    destroy() {
        // 清理全局接口
        if (window.WhatsUpPrivacy) {
            delete window.WhatsUpPrivacy;
        }

        // 移除UI元素
        const quickToggle = document.getElementById('privacy-quick-toggle');
        if (quickToggle) {
            quickToggle.remove();
        }

        // 销毁隐私管理器
        if (this.privacyManager) {
            this.privacyManager.destroy();
            this.privacyManager = null;
        }

        // 清理回调
        this.integrationCallbacks.clear();

        this.isIntegrated = false;
    }
}

// 暴露到全局作用域
window.PrivacyIntegration = PrivacyIntegration;

// 创建默认集成实例
window.privacyIntegration = new PrivacyIntegration();

// 自动初始化（延迟执行）
setTimeout(() => {
    if (window.privacyIntegration && !window.privacyIntegration.isIntegrated) {
        window.privacyIntegration.init().catch(error => {
            console.error('Failed to auto-initialize Privacy Integration:', error);
        });
    }
}, 1000);