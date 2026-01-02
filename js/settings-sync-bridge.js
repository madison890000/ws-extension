/**
 * 设置同步桥接器 - 解决上下文隔离问题
 * Settings Sync Bridge - Solve Context Isolation Issues
 * 
 * 功能：
 * - 在 Content Script 和 Page Context 之间同步设置
 * - 解决 localStorage 上下文隔离问题
 * - 确保语言切换和隐私设置立即生效
 */

(function() {
    'use strict';
    
    try {
        console.log('[Settings-Sync-Bridge] 🌉 初始化设置同步桥接器...');
        
        // 安全的环境检测
        let isContentScript = false;
        let isPageContext = false;
        
        try {
            isContentScript = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;
        } catch (e) {
            console.log('[Settings-Sync-Bridge] Chrome API 不可用:', e.message);
        }
        
        try {
            isPageContext = typeof window !== 'undefined' && window === window.top;
        } catch (e) {
            console.log('[Settings-Sync-Bridge] Window 检测失败:', e.message);
        }
        
        console.log('[Settings-Sync-Bridge] 运行环境:', {
            isContentScript,
            isPageContext,
            location: typeof window !== 'undefined' ? window.location?.href : 'unknown'
        });
    
    /**
     * Content Script 端 - 发送设置更新
     */
    if (isContentScript) {
        console.log('[Settings-Sync-Bridge] 📤 Content Script 端初始化');
        
        // 创建全局设置同步函数
        window.syncSettingsToPageContext = function(settings) {
            console.log('[Settings-Sync-Bridge] 📤 同步设置到页面上下文:', settings);
            
            // 发送设置到页面上下文
            window.postMessage({
                type: 'SETTINGS_SYNC_UPDATE',
                source: 'content-script',
                settings: settings,
                timestamp: Date.now()
            }, '*');
        };
        
        // 监听特定设置变化
        const watchedKeys = [
            'language.current',
            'habilitatickazul',
            'esconderonline', 
            'esconderdigitando',
            'hideAudioListening'
        ];
        
        // 监听 localStorage 变化（如果支持）
        if (typeof Storage !== 'undefined') {
            const originalSetItem = localStorage.setItem;
            localStorage.setItem = function(key, value) {
                originalSetItem.call(this, key, value);
                
                // 如果是监听的键，同步到页面上下文
                if (watchedKeys.includes(key)) {
                    console.log('[Settings-Sync-Bridge] 检测到设置变化:', key, '=', value);
                    
                    const settings = {};
                    settings[key] = value;
                    window.syncSettingsToPageContext(settings);
                }
            };
        }
        
        // 手动同步所有设置
        window.syncAllSettingsToPageContext = function() {
            console.log('[Settings-Sync-Bridge] 📤 手动同步所有设置');
            
            const settings = {};
            watchedKeys.forEach(key => {
                try {
                    const value = localStorage.getItem(key);
                    if (value !== null) {
                        settings[key] = value;
                    }
                } catch (error) {
                    console.warn('[Settings-Sync-Bridge] 读取设置失败:', key, error);
                }
            });
            
            window.syncSettingsToPageContext(settings);
        };
        
        console.log('[Settings-Sync-Bridge] ✅ Content Script 端初始化完成');
    }
    
    /**
     * Page Context 端 - 接收设置更新
     */
    if (isPageContext && !isContentScript) {
        console.log('[Settings-Sync-Bridge] 📥 Page Context 端初始化');
        
        // 添加错误处理
        window.addEventListener('error', function(event) {
            if (event.filename && event.filename.includes('settings-sync-bridge.js')) {
                console.error('[Settings-Sync-Bridge] ❌ 脚本错误:', {
                    message: event.message,
                    filename: event.filename,
                    lineno: event.lineno,
                    colno: event.colno,
                    error: event.error
                });
            }
        });
        
        // 监听来自 Content Script 的设置更新
        window.addEventListener('message', function(event) {
            // 只处理来自同源的消息
            if (event.source !== window) return;
            
            const message = event.data;
            
            // 只处理设置同步消息
            if (!message || message.type !== 'SETTINGS_SYNC_UPDATE' || message.source !== 'content-script') {
                return;
            }
            
            console.log('[Settings-Sync-Bridge] 📥 收到设置更新:', message.settings);
            
            try {
                // 更新页面上下文的 localStorage
                Object.entries(message.settings).forEach(([key, value]) => {
                    try {
                        localStorage.setItem(key, value);
                        console.log('[Settings-Sync-Bridge] ✅ 已更新设置:', key, '=', value);
                    } catch (error) {
                        console.error('[Settings-Sync-Bridge] ❌ 更新设置失败:', key, error);
                    }
                });
                
                // 触发设置更新事件
                window.dispatchEvent(new CustomEvent('SETTINGS_UPDATED', {
                    detail: {
                        settings: message.settings,
                        timestamp: message.timestamp
                    }
                }));
                
                // 特殊处理语言更改
                if (message.settings['language.current']) {
                    console.log('[Settings-Sync-Bridge] 🌐 检测到语言更改，尝试更新菜单栏...');
                    
                    // 尝试重新渲染菜单栏
                    setTimeout(() => {
                        try {
                            // 首先更新 i18n 模块的语言设置
                            if (window.i18n && typeof window.i18n.setLanguage === 'function') {
                                console.log('[Settings-Sync-Bridge] 🌐 更新 i18n 语言设置...');
                                window.i18n.setLanguage(message.settings['language.current']);
                            }
                            
                            // 然后重新渲染菜单栏
                            if (window.main && window.main.ui && typeof window.main.ui.setupDropdownMenu === 'function') {
                                console.log('[Settings-Sync-Bridge] 🔄 重新渲染菜单栏...');
                                window.main.ui.setupDropdownMenu();
                                console.log('[Settings-Sync-Bridge] ✅ 菜单栏已更新语言');
                                
                                // 菜单栏更新成功，不需要刷新页面
                                console.log('[Settings-Sync-Bridge] ℹ️ 菜单栏已实时更新，跳过页面刷新');
                            } else {
                                console.log('[Settings-Sync-Bridge] ⚠️ 菜单渲染函数不可用，刷新页面以应用语言更改');
                                // 降级方案：刷新页面
                                setTimeout(() => {
                                    console.log('[Settings-Sync-Bridge] 🔄 刷新页面以应用语言更改');
                                    window.location.reload();
                                }, 500);
                            }
                        } catch (error) {
                            console.warn('[Settings-Sync-Bridge] ⚠️ 菜单栏更新失败，将刷新页面:', error);
                            // 降级方案：刷新页面
                            setTimeout(() => {
                                console.log('[Settings-Sync-Bridge] 🔄 刷新页面以应用语言更改');
                                window.location.reload();
                            }, 500);
                        }
                    }, 200);
                }
                
                // 特殊处理隐私设置更改
                const privacyKeys = ['habilitatickazul', 'esconderonline', 'esconderdigitando', 'hideAudioListening'];
                const hasPrivacyChanges = Object.keys(message.settings).some(key => privacyKeys.includes(key));
                
                if (hasPrivacyChanges) {
                    console.log('[Settings-Sync-Bridge] 🔒 检测到隐私设置更改，触发重新应用');
                    
                    // 触发隐私设置更新事件
                    window.dispatchEvent(new CustomEvent('WUPE_PRIVACY_SETTINGS_UPDATED', {
                        detail: {
                            settings: message.settings,
                            timestamp: message.timestamp
                        }
                    }));
                }
                
            } catch (error) {
                console.error('[Settings-Sync-Bridge] ❌ 处理设置更新失败:', error);
            }
        });
        
        console.log('[Settings-Sync-Bridge] ✅ Page Context 端初始化完成');
    }
    
        console.log('[Settings-Sync-Bridge] ✅ 设置同步桥接器初始化完成');
        
    } catch (error) {
        console.error('[Settings-Sync-Bridge] ❌ 初始化失败:', error);
    }
})();
