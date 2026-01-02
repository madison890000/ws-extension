/**
 * 注入到页面上下文的功能脚本 - 完善版
 * Injected Features Script for Page Context
 * 
 * 这个脚本会被注入到页面上下文中，可以直接访问 WhatsApp Web 的内部对象
 */

(function() {
    'use strict';
    
    // 等待 Store 对象加载
    const waitForStore = () => {
        return new Promise((resolve) => {
            const checkStore = () => {
                if (window.Store && window.Store.Chat) {
                    resolve(window.Store);
                } else {
                    setTimeout(checkStore, 500);
                }
            };
            checkStore();
        });
    };
    
    // 功能管理器
    const FeatureManager = {
        initialized: false,
        features: {},
        intervals: {},
        observers: {},
        deletedMessages: new Map(),
        
        async init() {
            if (this.initialized) return;
            
            try {
                await waitForStore();
                this.setupEventListeners();
                this.loadSavedSettings();
                this.initialized = true;
                console.log('✅ WhatsUp+ 功能管理器已初始化 (完善版)');
            } catch (error) {
                console.error('❌ 功能管理器初始化失败:', error);
            }
        },
        
        setupEventListeners() {
            // 监听设置变更事件
            window.addEventListener('WUPE_SETTING_CHANGE', (event) => {
                const { key, value } = event.detail;
                this.applySetting(key, value);
            });
            
            // 监听隐私命令
            window.addEventListener('WUPE_PRIVACY_COMMAND', (event) => {
                const { action, enabled } = event.detail;
                this.handlePrivacyCommand(action, enabled);
            });
        },
        
        loadSavedSettings() {
            // 优先从新配置系统加载
            try {
                const configStr = localStorage.getItem('wupe_config');
                if (configStr) {
                    const config = JSON.parse(configStr);
                    
                    // 加载新配置系统的设置
                    if (config.notifications) {
                        if (typeof config.notifications.contactOnlineOffline === 'boolean') {
                            this.applySetting('notifications.contactOnlineOffline', config.notifications.contactOnlineOffline);
                        }
                    }
                    
                    // 如果新配置存在，就不再加载旧配置
                    if (config.notifications && typeof config.notifications.contactOnlineOffline !== 'undefined') {
                        console.log('[FeatureManager] ✅ 从新配置系统加载设置');
                        return;
                    }
                }
            } catch (e) {
                console.warn('[FeatureManager] 解析新配置失败，使用降级方案:', e);
            }
            
            // 降级方案：从旧的 localStorage 键加载
            const settings = [
                'restoreDeletedMessages',
                'unlimitedDelete',
                'showNameInMessage',
                'pinUnlimitedConversations',
                'increaseFileLimit',
                'keepUnreadOnTop',
                'increaseSharingLimit',
                'contactOnlineNotify',
                'fullScreenMode',
                'statusDownload',
                'autoRejectCalls',
                'disableChatFilters',
                'enableLargePreview',
                'keepQuickMessagesOpen',
                'disableAutoPush'
            ];
            
            settings.forEach(key => {
                const value = localStorage.getItem(key);
                if (value === 'true') {
                    this.applySetting(key, true);
                }
            });
            
            // 兼容 WhatsAppNew 的 localStorage 键名 (rejeitarchamadas)
            if (localStorage.getItem('rejeitarchamadas') === 'true') {
                this.applySetting('autoRejectCalls', true);
            }
            
            console.log('[FeatureManager] ⚠️ 从旧配置键加载设置');
        },
        
        applySetting(key, value) {
            console.log(`⚙️ 应用设置: ${key} = ${value}`);
            
            switch (key) {
                // 无限删除
                case 'messages.unlimitedDelete':
                case 'deleteMessages.unlimitedDelete':
                case 'unlimitedDelete':
                    this.applyUnlimitedDelete(value);
                    break;
                    
                // 消息添加姓名
                case 'messages.showNameInMessage':
                case 'nameInMessages.addNameAtBeginning':
                case 'showNameInMessage':
                    this.applyShowNameInMessage(value);
                    break;
                    
                // 无限固定
                case 'messages.pinUnlimitedConversations':
                case 'pinnedConversations.unlimitedPins':
                case 'pinUnlimitedConversations':
                    this.applyUnlimitedPins(value);
                    break;
                    
                // 增加文件限制
                case 'messages.increaseFileLimit':
                case 'fileSize.increaseVideoLimit':
                case 'increaseFileLimit':
                    this.applyIncreaseFileLimit(value);
                    break;
                    
                // 增加分享限制
                case 'messageSharing.increaseSharingLimit':
                case 'increaseSharingLimit':
                    this.applyIncreaseSharingLimit(value);
                    break;
                    
                // 未读置顶
                case 'conversations.keepUnreadOnTop':
                case 'keepUnreadOnTop':
                    this.applyKeepUnreadOnTop(value);
                    break;
                    
                // 恢复删除的消息
                case 'messages.restoreDeletedMessages':
                case 'restoreDeletedMessages':
                    this.applyRestoreDeletedMessages(value);
                    break;
                    
                // 联系人上线通知
                case 'contactOnlineNotify':
                case 'notifications.contactOnlineOffline':
                    this.applyContactOnlineNotify(value);
                    break;
                    
                // 全屏模式 (CSS-based)
                case 'fullScreenMode':
                case 'display.fullScreenMode':
                    this.applyFullScreenMode(value);
                    break;
                    
                // 状态下载
                case 'statusDownload':
                case 'status.downloadByClick':
                    this.applyStatusDownload(value);
                    break;
                    
                // 自动拒绝来电 - 复刻 WhatsAppNew 的实现
                case 'autoRejectCalls':
                case 'calls.autoRejectCalls':
                    this.applyAutoRejectCalls(value);
                    break;
                    
                // 禁用聊天过滤器 (CSS-based)
                case 'disableChatFilters':
                case 'chats.disableChatFilters':
                    this.applyChatFilters(!value);
                    break;
                    
                // 大图链接预览 (CSS-based)
                case 'enableLargePreview':
                case 'linkPreview.enableLargePreview':
                    this.applyLargePreview(value);
                    break;
                    
                // 快捷消息保持打开 (CSS-based)
                case 'keepQuickMessagesOpen':
                case 'quickMessages.keepAlwaysOpen':
                    this.applyKeepQuickMessagesOpen(value);
                    break;
                    
                // 禁用自动推送 (CSS-based)
                case 'disableAutoPush':
                case 'shippingNotifications.disableAutoPush':
                    this.applyDisableAutoPush(value);
                    break;
                    
                // 特定联系人通知
                case 'notifications.specificContactNotify':
                    console.log('👤 特定联系人通知设置已更新');
                    break;
                    
                // 播放通知声音
                case 'notifications.playSound':
                    console.log('🔊 通知声音设置已更新');
                    break;
                    
                default:
                    // 只对真正未知的键输出警告
                    if (!key.includes('notifications.')) {
                        console.log(`⚠️ 未知设置键: ${key}`);
                    }
            }
        },
        
        // ==================== CSS-based 功能实现 ====================
        
        /**
         * 全屏模式 - 增强版
         * 隐藏浏览器边框，让 WhatsApp Web 占满整个屏幕
         */
        applyFullScreenMode(enabled) {
            const styleId = 'wupe-fullscreen-mode';
            let style = document.getElementById(styleId);
            
            if (enabled) {
                if (!style) {
                    style = document.createElement('style');
                    style.id = styleId;
                    style.textContent = `
                        /* 主应用容器全屏 */
                        #app,
                        #app > div,
                        .app-wrapper-web,
                        ._aigs,
                        [data-testid="web-app"] {
                            position: fixed !important;
                            top: 0 !important;
                            left: 0 !important;
                            right: 0 !important;
                            bottom: 0 !important;
                            width: 100vw !important;
                            height: 100vh !important;
                            max-width: 100vw !important;
                            max-height: 100vh !important;
                            z-index: 9999 !important;
                            margin: 0 !important;
                            padding: 0 !important;
                        }
                        
                        /* 隐藏 WhatsApp Web 的下载提示横幅 */
                        [data-testid="intro-md-beta-banner"],
                        [data-testid="download-app-banner"],
                        .landing-header,
                        ._ahlv,
                        ._ahlw {
                            display: none !important;
                        }
                        
                        /* 移除页面边距 */
                        body {
                            margin: 0 !important;
                            padding: 0 !important;
                            overflow: hidden !important;
                        }
                        
                        /* 聊天面板全宽 */
                        #main,
                        [data-testid="conversation-panel-wrapper"] {
                            max-width: 100% !important;
                            width: 100% !important;
                        }
                        
                        /* 侧边栏和主面板容器 */
                        .two,
                        ._aigs {
                            width: 100% !important;
                            max-width: 100% !important;
                        }
                        
                        /* 移除圆角 */
                        #app,
                        .app-wrapper-web,
                        ._aigs,
                        #main {
                            border-radius: 0 !important;
                        }
                    `;
                    document.head.appendChild(style);
                }
                
                // 尝试请求浏览器全屏 API
                this.requestBrowserFullscreen();
                
                console.log('🖥️ 全屏模式已启用');
            } else {
                if (style) style.remove();
                
                // 退出浏览器全屏
                this.exitBrowserFullscreen();
                
                console.log('🖥️ 全屏模式已禁用');
            }
        },
        
        /**
         * 请求浏览器全屏
         */
        requestBrowserFullscreen() {
            try {
                const elem = document.documentElement;
                if (elem.requestFullscreen) {
                    elem.requestFullscreen().catch(e => {
                        console.log('全屏请求被拒绝（需要用户交互）:', e.message);
                    });
                } else if (elem.webkitRequestFullscreen) {
                    elem.webkitRequestFullscreen();
                } else if (elem.msRequestFullscreen) {
                    elem.msRequestFullscreen();
                }
            } catch (e) {
                console.log('浏览器全屏 API 不可用');
            }
        },
        
        /**
         * 退出浏览器全屏
         */
        exitBrowserFullscreen() {
            try {
                if (document.fullscreenElement) {
                    if (document.exitFullscreen) {
                        document.exitFullscreen();
                    } else if (document.webkitExitFullscreen) {
                        document.webkitExitFullscreen();
                    } else if (document.msExitFullscreen) {
                        document.msExitFullscreen();
                    }
                }
            } catch (e) {
                console.log('退出全屏失败');
            }
        },
        
        /**
         * 禁用聊天过滤器
         * 参考 WhatsAppNew 的实现，只隐藏过滤器标签栏，不影响主容器
         */
        applyChatFilters(enabled) {
            const styleId = 'wupe-disable-filters';
            let style = document.getElementById(styleId);
            
            if (!enabled) {
                if (!style) {
                    style = document.createElement('style');
                    style.id = styleId;
                    style.textContent = `
                        /* 只隐藏过滤器标签栏，不影响主容器 */
                        [data-testid="chat-filter-bar"],
                        [data-testid="chat-filters"],
                        [data-testid="filters-container"],
                        [role="tablist"][aria-label*="filter"],
                        [role="tablist"][aria-label*="过滤"],
                        [role="tablist"][aria-label*="filtro"],
                        #filtrachatdiv {
                            display: none !important;
                        }
                    `;
                    document.head.appendChild(style);
                }
                console.log('🚫 聊天过滤器已禁用');
            } else {
                if (style) style.remove();
                console.log('✅ 聊天过滤器已启用');
            }
        },
        
        /**
         * 大图链接预览
         * 解决上下文隔离问题：注入到Page Context执行
         */
        applyLargePreview(enabled) {
            this.features.largePreview = enabled;
            
            if (enabled) {
                localStorage.setItem('linkpreviwhqenabled', 'true');
                localStorage.setItem('enableLargePreview', 'true');
                
                // 注入到Page Context执行，避免上下文隔离问题
                this.injectScript(`
                    (function() {
                        // 检查是否已经注入过
                        if (window.WUPE_LargePreview) {
                            window.WUPE_LargePreview.enable();
                            return;
                        }
                        
                        // 创建大图预览管理器
                        window.WUPE_LargePreview = {
                            enabled: false,
                            observer: null,
                            
                            enable() {
                                this.enabled = true;
                                this.addStyles();
                                this.setupObserver();
                                this.processExisting();
                                console.log('🖼️ [PageContext] 大图链接预览已启用');
                            },
                            
                            disable() {
                                this.enabled = false;
                                this.removeStyles();
                                this.stopObserver();
                                console.log('🖼️ [PageContext] 大图链接预览已禁用');
                            },
                            
                            addStyles() {
                                if (document.getElementById('wupe-large-preview-styles')) return;
                                
                                const css = \`
                                    /* WhatsApp大图预览样式 - Page Context注入 */
                                    div[data-testid="conversation-panel-messages"] [data-testid*="link-preview"],
                                    div[data-testid="conversation-panel-messages"] [data-testid*="preview"],
                                    [data-testid="main"] [data-testid*="link-preview"],
                                    [data-testid="main"] [data-testid*="preview"],
                                    [data-testid="msg-container"] [data-testid*="preview"] {
                                        max-width: 450px !important;
                                        max-height: 350px !important;
                                        width: auto !important;
                                        min-width: 280px !important;
                                    }
                                    
                                    /* 预览图片样式 */
                                    div[data-testid="conversation-panel-messages"] [data-testid*="preview"] img,
                                    [data-testid="main"] [data-testid*="preview"] img,
                                    [data-testid="msg-container"] [data-testid*="preview"] img {
                                        max-width: 450px !important;
                                        max-height: 350px !important;
                                        width: auto !important;
                                        height: auto !important;
                                        object-fit: cover !important;
                                        border-radius: 8px !important;
                                    }
                                    
                                    /* 输入框预览 */
                                    [data-testid="conversation-compose-box-input"] ~ * [data-testid*="preview"] {
                                        max-width: 400px !important;
                                        margin: 10px 0 !important;
                                    }
                                \`;
                                
                                const style = document.createElement('style');
                                style.id = 'wupe-large-preview-styles';
                                style.type = 'text/css';
                                style.textContent = css;
                                document.head.appendChild(style);
                            },
                            
                            removeStyles() {
                                const style = document.getElementById('wupe-large-preview-styles');
                                if (style) style.remove();
                            },
                            
                            processElement(element) {
                                if (!this.enabled) return;
                                
                                // 检查是否在聊天区域
                                const isInChat = element.closest('[data-testid="conversation-panel-messages"]') || 
                                               element.closest('[data-testid="main"]') ||
                                               element.closest('[data-testid="msg-container"]');
                                               
                                // 排除侧边栏
                                const isInSidebar = element.closest('[data-testid="side"]') || 
                                                  element.closest('[data-testid="chat-list"]');
                                
                                if (!isInChat || isInSidebar) return;
                                
                                const isPreview = element.getAttribute && 
                                    element.getAttribute('data-testid')?.includes('preview');
                                
                                if (isPreview) {
                                    // 强制应用样式
                                    element.style.setProperty('max-width', '450px', 'important');
                                    element.style.setProperty('max-height', '350px', 'important');
                                    element.style.setProperty('width', 'auto', 'important');
                                    element.style.setProperty('min-width', '280px', 'important');
                                    
                                    // 处理图片
                                    const imgs = element.querySelectorAll('img');
                                    imgs.forEach(img => {
                                        img.style.setProperty('max-width', '450px', 'important');
                                        img.style.setProperty('max-height', '350px', 'important');
                                        img.style.setProperty('width', 'auto', 'important');
                                        img.style.setProperty('height', 'auto', 'important');
                                        img.style.setProperty('object-fit', 'cover', 'important');
                                        img.style.setProperty('border-radius', '8px', 'important');
                                    });
                                }
                            },
                            
                            setupObserver() {
                                if (this.observer) return;
                                
                                this.observer = new MutationObserver((mutations) => {
                                    mutations.forEach((mutation) => {
                                        if (mutation.type === 'childList') {
                                            mutation.addedNodes.forEach((node) => {
                                                if (node.nodeType === Node.ELEMENT_NODE) {
                                                    this.processElement(node);
                                                    // 处理子元素
                                                    const previews = node.querySelectorAll('[data-testid*="preview"]');
                                                    previews.forEach(p => this.processElement(p));
                                                }
                                            });
                                        }
                                    });
                                });
                                
                                this.observer.observe(document.body, {
                                    childList: true,
                                    subtree: true
                                });
                            },
                            
                            stopObserver() {
                                if (this.observer) {
                                    this.observer.disconnect();
                                    this.observer = null;
                                }
                            },
                            
                            processExisting() {
                                const selectors = [
                                    'div[data-testid="conversation-panel-messages"] [data-testid*="preview"]',
                                    '[data-testid="main"] [data-testid*="preview"]',
                                    '[data-testid="msg-container"] [data-testid*="preview"]'
                                ];
                                
                                selectors.forEach(selector => {
                                    const elements = document.querySelectorAll(selector);
                                    elements.forEach(el => this.processElement(el));
                                });
                            }
                        };
                        
                        // 启用大图预览
                        window.WUPE_LargePreview.enable();
                    })();
                `);
                
                console.log('🖼️ 大图链接预览已启用（Page Context注入）');
            } else {
                localStorage.removeItem('linkpreviwhqenabled');
                localStorage.removeItem('enableLargePreview');
                
                // 通过Page Context禁用
                this.injectScript(`
                    if (window.WUPE_LargePreview) {
                        window.WUPE_LargePreview.disable();
                    }
                `);
                
                console.log('🖼️ 大图链接预览已禁用');
            }
        },
        
        /**
         * 快捷消息保持打开
         */
        applyKeepQuickMessagesOpen(enabled) {
            const styleId = 'wupe-quick-messages';
            let style = document.getElementById(styleId);
            
            if (enabled) {
                // 添加 CSS 强制展开 - 使用更强的选择器
                if (!style) {
                    style = document.createElement('style');
                    style.id = styleId;
                    style.textContent = `
                        /* 强制显示快捷消息面板 */
                        #divmsgsalvas {
                            display: block !important;
                            visibility: visible !important;
                            opacity: 1 !important;
                        }
                        /* 强制展开 Bootstrap collapse - 覆盖所有状态 */
                        #collapseOne,
                        #collapseOne.collapse,
                        #collapseOne.collapse:not(.show),
                        #collapseOne.collapsing,
                        #divmsgsalvas #collapseOne,
                        #divmsgsalvas .collapse,
                        #accordion #collapseOne,
                        .alertify #collapseOne {
                            display: block !important;
                            height: auto !important;
                            max-height: none !important;
                            visibility: visible !important;
                            opacity: 1 !important;
                            overflow: visible !important;
                            transition: none !important;
                        }
                    `;
                    document.head.appendChild(style);
                }
                
                // 保存设置
                localStorage.setItem('keepQuickMessagesOpen', 'true');
                
                // 立即尝试展开
                this._showAndExpandQuickMessages();
                
                // 使用 MutationObserver 监听 DOM 变化
                // 当 alertify 对话框创建时，面板才会出现
                if (!this._quickMessageObserver) {
                    const self = this;
                    this._quickMessageObserver = new MutationObserver((mutations) => {
                        for (const mutation of mutations) {
                            // 检查是否有新节点添加
                            if (mutation.addedNodes.length > 0) {
                                for (const node of mutation.addedNodes) {
                                    if (node.nodeType === Node.ELEMENT_NODE) {
                                        // 检查是否是 collapseOne 或包含它
                                        if (node.id === 'collapseOne' || 
                                            node.id === 'divmsgsalvas' ||
                                            node.id === 'accordion' ||
                                            (node.querySelector && node.querySelector('#collapseOne'))) {
                                            console.log('💬 检测到快捷消息面板创建，正在展开...');
                                            setTimeout(() => self._showAndExpandQuickMessages(), 100);
                                        }
                                    }
                                }
                            }
                            // 检查 class 变化
                            if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                                const target = mutation.target;
                                if (target.id === 'collapseOne' && !target.classList.contains('show')) {
                                    console.log('💬 检测到面板被折叠，正在重新展开...');
                                    self._showAndExpandQuickMessages();
                                }
                            }
                        }
                    });
                    
                    this._quickMessageObserver.observe(document.body, {
                        childList: true,
                        subtree: true,
                        attributes: true,
                        attributeFilter: ['class']
                    });
                }
                
                // 定期检查（作为备份，处理 Bootstrap 动态折叠）
                if (!this._quickMessageInterval) {
                    const self = this;
                    this._quickMessageInterval = setInterval(() => {
                        const collapseOne = document.getElementById('collapseOne');
                        if (collapseOne && !collapseOne.classList.contains('show')) {
                            self._showAndExpandQuickMessages();
                        }
                    }, 300);
                }
                
                // 拦截 Bootstrap collapse 事件
                this._interceptBootstrapCollapse();
                
                console.log('💬 快捷消息保持打开已启用');
            } else {
                if (style) style.remove();
                localStorage.removeItem('keepQuickMessagesOpen');
                
                // 清除 MutationObserver
                if (this._quickMessageObserver) {
                    this._quickMessageObserver.disconnect();
                    this._quickMessageObserver = null;
                }
                
                // 清除定时器
                if (this._quickMessageInterval) {
                    clearInterval(this._quickMessageInterval);
                    this._quickMessageInterval = null;
                }
                
                // 移除事件拦截
                this._removeBootstrapCollapseIntercept();
                
                console.log('💬 快捷消息保持打开已禁用');
            }
        },
        
        /**
         * 拦截 Bootstrap collapse 事件，阻止折叠
         */
        _interceptBootstrapCollapse() {
            if (this._collapseInterceptBound) return;
            
            // 拦截点击事件
            this._collapseClickHandler = (e) => {
                const target = e.target.closest('[href="#collapseOne"], [data-target="#collapseOne"], [data-toggle="collapse"][href="#collapseOne"]');
                if (target && localStorage.getItem('keepQuickMessagesOpen') === 'true') {
                    e.preventDefault();
                    e.stopPropagation();
                    e.stopImmediatePropagation();
                    console.log('💬 阻止折叠点击');
                    return false;
                }
            };
            
            // 使用捕获阶段拦截
            document.addEventListener('click', this._collapseClickHandler, true);
            this._collapseInterceptBound = true;
        },
        
        /**
         * 移除 Bootstrap collapse 事件拦截
         */
        _removeBootstrapCollapseIntercept() {
            if (this._collapseClickHandler) {
                document.removeEventListener('click', this._collapseClickHandler, true);
                this._collapseClickHandler = null;
                this._collapseInterceptBound = false;
            }
        },
        
        /**
         * 显示并展开快捷消息面板
         */
        _showAndExpandQuickMessages() {
            // 显示面板容器
            const panel = document.getElementById('divmsgsalvas');
            if (panel) {
                panel.style.setProperty('display', 'block', 'important');
                panel.style.setProperty('visibility', 'visible', 'important');
            }
            
            // 展开 collapse
            const collapseOne = document.getElementById('collapseOne');
            if (collapseOne) {
                // 添加 show 类
                collapseOne.classList.add('show');
                // 移除可能导致折叠的类
                collapseOne.classList.remove('collapsing');
                
                // 强制设置样式
                collapseOne.style.setProperty('display', 'block', 'important');
                collapseOne.style.setProperty('height', 'auto', 'important');
                collapseOne.style.setProperty('visibility', 'visible', 'important');
                collapseOne.style.setProperty('overflow', 'visible', 'important');
                
                // 更新 toggle 链接状态
                const toggleLink = document.querySelector('[href="#collapseOne"], [data-target="#collapseOne"]');
                if (toggleLink) {
                    toggleLink.setAttribute('aria-expanded', 'true');
                    toggleLink.classList.remove('collapsed');
                }
                
                // 使用 jQuery/Bootstrap API（如果可用）
                if (typeof $ !== 'undefined' || typeof jQuery !== 'undefined') {
                    try {
                        const jq = $ || jQuery;
                        // 直接操作而不触发 Bootstrap 事件
                        jq('#collapseOne').addClass('show').css({
                            'display': 'block',
                            'height': 'auto',
                            'visibility': 'visible',
                            'overflow': 'visible'
                        });
                    } catch (e) {
                        // 忽略错误
                    }
                }
            }
            
            // 使用 jQuery 和 Bootstrap（如果可用）
            if (typeof jQuery !== 'undefined' || typeof $ !== 'undefined') {
                try {
                    const jq = jQuery || $;
                    jq('#divmsgsalvas').show();
                    // 直接操作而不是用 Bootstrap API（避免动画）
                    jq('#collapseOne').removeClass('collapse collapsing').addClass('show').css({
                        display: 'block',
                        height: 'auto',
                        visibility: 'visible',
                        overflow: 'visible'
                    });
                } catch (e) {}
            }
        },
        
        /**
         * 禁用自动推送
         */
        applyDisableAutoPush(enabled) {
            const styleId = 'wupe-disable-push';
            let style = document.getElementById(styleId);
            
            if (enabled) {
                if (!style) {
                    style = document.createElement('style');
                    style.id = styleId;
                    style.textContent = `
                        [data-testid="notification-popup"],
                        [data-testid="push-notification"],
                        .notification-banner, .push-notification-prompt {
                            display: none !important;
                        }
                    `;
                    document.head.appendChild(style);
                }
                console.log('🔕 自动推送已禁用');
            } else {
                if (style) style.remove();
                console.log('🔔 自动推送已启用');
            }
        },
        
        /**
         * 添加大图预览CSS样式
         */
        addLargePreviewStyles() {
            if (document.getElementById('wupe-large-preview-styles')) return;
            
            const css = `
                /* WhatsApp链接预览大图模式 */
                [data-testid*="link-preview"],
                [data-testid*="preview"],
                .link-preview,
                ._ak8i,
                ._ak8l {
                    max-width: 450px !important;
                    max-height: 350px !important;
                    width: auto !important;
                    min-width: 280px !important;
                }
                
                /* 预览图片大图模式 */
                [data-testid*="link-preview"] img,
                [data-testid*="preview"] img,
                .link-preview img,
                ._ak8i img,
                ._ak8l img {
                    max-width: 450px !important;
                    max-height: 350px !important;
                    width: auto !important;
                    height: auto !important;
                    object-fit: cover !important;
                    border-radius: 8px !important;
                }
                
                /* 输入框中的预览 */
                [data-testid="conversation-compose-box-input"] + * [data-testid*="preview"],
                [role="textbox"] + * [data-testid*="preview"] {
                    max-width: 400px !important;
                    margin: 10px 0 !important;
                }
            `;
            
            const styleElement = document.createElement('style');
            styleElement.id = 'wupe-large-preview-styles';
            styleElement.textContent = css;
            document.head.appendChild(styleElement);
        },
        
        /**
         * 移除大图预览CSS样式
         */
        removeLargePreviewStyles() {
            const styleElement = document.getElementById('wupe-large-preview-styles');
            if (styleElement) {
                styleElement.remove();
            }
        },
        
        /**
         * 设置预览元素监听器
         */
        setupPreviewObserver() {
            if (this.observers.previewObserver) return;
            
            this.observers.previewObserver = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    if (mutation.type === 'childList') {
                        mutation.addedNodes.forEach((node) => {
                            if (node.nodeType === Node.ELEMENT_NODE) {
                                this.processPreviewElement(node);
                            }
                        });
                    }
                });
            });
            
            this.observers.previewObserver.observe(document.body, {
                childList: true,
                subtree: true
            });
        },
        
        /**
         * 停止预览监听器
         */
        stopPreviewObserver() {
            if (this.observers.previewObserver) {
                this.observers.previewObserver.disconnect();
                this.observers.previewObserver = null;
            }
        },
        
        /**
         * 处理预览元素
         */
        processPreviewElement(element) {
            if (!this.features.largePreview) return;
            
            const isPreview = element.getAttribute && (
                element.getAttribute('data-testid')?.includes('preview') ||
                element.className?.includes('preview') ||
                element.className?.includes('_ak8') ||
                element.matches('[data-testid*="link-preview"], .link-preview, ._ak8i, ._ak8l')
            );
            
            if (isPreview) {
                // 直接应用内联样式确保生效
                element.style.maxWidth = '450px';
                element.style.maxHeight = '350px';
                element.style.width = 'auto';
                element.style.minWidth = '280px';
                
                // 处理内部图片
                const images = element.querySelectorAll('img');
                images.forEach(img => {
                    img.style.maxWidth = '450px';
                    img.style.maxHeight = '350px';
                    img.style.width = 'auto';
                    img.style.height = 'auto';
                    img.style.objectFit = 'cover';
                    img.style.borderRadius = '8px';
                });
            }
        },
        
        /**
         * 处理现有预览元素
         */
        processExistingPreviews() {
            const selectors = [
                '[data-testid*="link-preview"]',
                '[data-testid*="preview"]',
                '.link-preview',
                '._ak8i',
                '._ak8l'
            ];
            
            selectors.forEach(selector => {
                const elements = document.querySelectorAll(selector);
                elements.forEach(element => {
                    this.processPreviewElement(element);
                });
            });
        },
        
        /**
         * 状态下载功能 - 简化版实现
         * 直接检测状态查看器中的点击，下载媒体
         * 原版代码: $(document).on("click","._ajuf",async function(){...})
         */
        applyStatusDownload(enabled) {
            this.features.statusDownload = enabled;
            localStorage.setItem('downloadstatus', enabled ? 'true' : 'false');
            
            if (enabled) {
                this.setupStatusDownloadListener();
                console.log('📥 状态下载功能已启用');
            } else {
                this.removeStatusDownloadListener();
                console.log('📥 状态下载功能已禁用');
            }
        },
        
        /**
         * 设置状态下载监听器 - 简化版
         * 只要在状态查看器内点击，且不是明确的按钮，就尝试下载
         */
        setupStatusDownloadListener() {
            // 如果已经设置过，不重复设置
            if (this._statusDownloadBound) return;
            
            this._statusDownloadHandler = (e) => {
                // 检查 localStorage 设置
                if (localStorage.getItem('downloadstatus') !== 'true') return;
                
                const target = e.target;
                
                // 首先检查是否存在状态查看器
                const statusViewer = document.querySelector('[data-animate-status-viewer="true"]');
                if (!statusViewer) {
                    return; // 不在状态查看器中，静默返回
                }
                
                // 检查点击是否在状态查看器内
                if (!statusViewer.contains(target)) {
                    return; // 点击不在状态查看器内
                }
                
                // 只排除明确的交互按钮（使用 data-testid 精确匹配）
                const BUTTON_TESTIDS = ['back', 'close', 'forward', 'next', 'prev', 'reply', 'more-menu', 'status-mute'];
                
                // 检查点击的元素或其父元素是否是按钮
                let currentElement = target;
                while (currentElement && currentElement !== statusViewer) {
                    // 检查 data-testid
                    const testId = currentElement.getAttribute('data-testid');
                    if (testId && BUTTON_TESTIDS.includes(testId)) {
                        console.log(`📥 点击了按钮 [data-testid="${testId}"]，跳过下载`);
                        return;
                    }
                    
                    // 检查是否是 button 元素
                    if (currentElement.tagName === 'BUTTON') {
                        console.log(`📥 点击了 <button> 元素，跳过下载`);
                        return;
                    }
                    
                    // 检查 role="button"
                    if (currentElement.getAttribute('role') === 'button') {
                        // 但要排除整个媒体容器被标记为 button 的情况
                        // 如果这个 button 包含图片或视频，则不排除
                        if (!currentElement.querySelector('img, video')) {
                            console.log(`📥 点击了 [role="button"] 元素，跳过下载`);
                            return;
                        }
                    }
                    
                    currentElement = currentElement.parentElement;
                }
                
                // 查找媒体元素
                let img = statusViewer.querySelector('img[src^="blob"]');
                let video = statusViewer.querySelector('video[src^="blob"]');
                
                // 如果没找到 blob 媒体，尝试其他来源
                if (!img && !video) {
                    img = statusViewer.querySelector('img[src]');
                    video = statusViewer.querySelector('video[src]');
                }
                
                if (!img && !video) {
                    console.log('📥 状态查看器中未找到媒体元素');
                    return;
                }
                
                // 下载媒体
                console.log('📥 检测到状态媒体，开始下载...');
                if (img && img.src) {
                    this.downloadMedia(img.src, 'foto-status.jpg', 'image');
                } else if (video && video.src) {
                    this.downloadMedia(video.src, 'video-status.mp4', 'video');
                }
            };
            
            // 绑定到 document，使用捕获阶段以确保先于其他处理器
            document.addEventListener('click', this._statusDownloadHandler, true);
            this._statusDownloadBound = true;
            
            console.log('📥 状态下载监听器已设置');
        },
        
        /**
         * 下载媒体文件
         */
        downloadMedia(url, filename, mediaType) {
            try {
                const a = document.createElement('a');
                a.href = url;
                a.download = filename;
                a.style.display = 'none';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                
                this.showDownloadToast(`✅ ${mediaType === 'image' ? '图片' : '视频'}已下载`);
                console.log('📥 状态下载成功:', mediaType, url.substring(0, 50) + '...');
            } catch (error) {
                console.error('📥 下载失败:', error);
                this.showDownloadToast('❌ 下载失败');
            }
        },
        
        /**
         * 移除状态下载监听器
         */
        removeStatusDownloadListener() {
            if (this._statusDownloadHandler) {
                document.removeEventListener('click', this._statusDownloadHandler, true);
                this._statusDownloadHandler = null;
                this._statusDownloadBound = false;
                console.log('📥 状态下载监听器已移除');
            }
        },
        
        /**
         * 显示下载提示
         */
        showDownloadToast(message) {
            // 移除旧的提示
            document.querySelectorAll('.wupe-download-toast').forEach(t => t.remove());
            
            const toast = document.createElement('div');
            toast.className = 'wupe-download-toast';
            toast.textContent = message;
            toast.style.cssText = `
                position: fixed;
                bottom: 80px;
                left: 50%;
                transform: translateX(-50%);
                background: rgba(0, 0, 0, 0.8);
                color: white;
                padding: 12px 24px;
                border-radius: 8px;
                z-index: 99999;
                font-size: 14px;
                animation: fadeInOut 2s ease-in-out;
            `;
            
            // 添加动画样式
            if (!document.getElementById('wupe-toast-style')) {
                const style = document.createElement('style');
                style.id = 'wupe-toast-style';
                style.textContent = `
                    @keyframes fadeInOut {
                        0% { opacity: 0; transform: translateX(-50%) translateY(20px); }
                        15% { opacity: 1; transform: translateX(-50%) translateY(0); }
                        85% { opacity: 1; transform: translateX(-50%) translateY(0); }
                        100% { opacity: 0; transform: translateX(-50%) translateY(-20px); }
                    }
                `;
                document.head.appendChild(style);
            }
            
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 2000);
        },
        
        /**
         * 自动拒绝来电 - 复刻 WhatsAppNew 的 WUPE.opcoes.rejeitaCall 实现
         * 参考: WhatsAppNew/js/public/dropzone.js
         */
        applyAutoRejectCalls(enabled) {
            console.log(`📞 应用自动拒绝来电设置: ${enabled}`);
            
            // 保存设置到 localStorage
            localStorage.setItem('rejeitarchamadas', enabled ? 'true' : 'false');
            localStorage.setItem('autoRejectCalls', enabled ? 'true' : 'false');
            
            if (enabled) {
                this.enableAutoRejectCalls();
            } else {
                this.disableAutoRejectCalls();
            }
        },
        
        /**
         * 启用自动拒绝来电 - 多种方法确保生效
         */
        enableAutoRejectCalls() {
            // 方法1: 通过 WUPE.opcoes.rejeitaCall 调用（如果可用）
            if (window.WUPE && window.WUPE.opcoes && typeof window.WUPE.opcoes.rejeitaCall === 'function') {
                window.WUPE.opcoes.rejeitaCall(true);
                console.log('📞 [AutoRejectCalls] ✅ 通过 WUPE.opcoes.rejeitaCall 启用');
                return;
            }
            
            // 方法2: 直接拦截 Store.Call.handleCall（复刻 WhatsAppNew 的核心实现）
            const setupStoreInterceptor = () => {
                if (window.Store && window.Store.Call) {
                    // 保存原始方法
                    if (!window.Store.Call._originalHandleCall) {
                        window.Store.Call._originalHandleCall = window.Store.Call.handleCall;
                    }
                    
                    // 替换为自动拒接
                    window.Store.Call.handleCall = function(call) {
                        console.log('📞 [AutoRejectCalls] 检测到来电，自动拒绝');
                        
                        // 记录统计
                        if (window.WUPE && window.WUPE.db && window.WUPE.db.track) {
                            window.WUPE.db.track('call_rejected');
                        }
                        
                        if (call && typeof call.reject === 'function') {
                            call.reject();
                        } else if (call && typeof call.end === 'function') {
                            call.end();
                        }
                        return Promise.resolve();
                    };
                    
                    console.log('📞 [AutoRejectCalls] ✅ 通过 Store.Call.handleCall 启用');
                    return true;
                }
                return false;
            };
            
            if (!setupStoreInterceptor()) {
                // 如果 Store 还没准备好，延迟重试
                setTimeout(() => {
                    if (!setupStoreInterceptor()) {
                        // 方法3: 使用 CallCollection 监听
                        this.setupCallCollectionListener();
                    }
                }, 2000);
            }
            
            // 方法4: DOM 监听作为备用
            this.setupCallDOMObserver();
        },
        
        /**
         * 禁用自动拒绝来电
         */
        disableAutoRejectCalls() {
            // 方法1: 通过 WUPE.opcoes.rejeitaCall 调用
            if (window.WUPE && window.WUPE.opcoes && typeof window.WUPE.opcoes.rejeitaCall === 'function') {
                window.WUPE.opcoes.rejeitaCall(false);
                console.log('📞 [AutoRejectCalls] ✅ 通过 WUPE.opcoes.rejeitaCall 禁用');
            }
            
            // 方法2: 恢复 Store.Call.handleCall
            if (window.Store && window.Store.Call && window.Store.Call._originalHandleCall) {
                window.Store.Call.handleCall = window.Store.Call._originalHandleCall;
                console.log('📞 [AutoRejectCalls] ✅ Store.Call.handleCall 已恢复');
            }
            
            // 方法3: 断开 DOM 监听器
            if (this._callObserver) {
                this._callObserver.disconnect();
                this._callObserver = null;
                console.log('📞 [AutoRejectCalls] ✅ DOM 监听器已断开');
            }
        },
        
        /**
         * 设置 CallCollection 监听器
         */
        setupCallCollectionListener() {
            try {
                // 尝试通过 require 获取 CallCollection
                if (typeof require === 'function') {
                    const CallModule = require('WAWebCallCollection');
                    if (CallModule && CallModule.CallCollection) {
                        const collection = CallModule.CallCollection;
                        
                        // 监听新来电
                        if (collection.on) {
                            collection.on('add', (call) => {
                                if (call && !call.outgoing && localStorage.getItem('rejeitarchamadas') === 'true') {
                                    console.log('📞 [AutoRejectCalls] CallCollection 检测到来电，自动拒绝');
                                    setTimeout(() => {
                                        if (call.reject) call.reject();
                                        else if (call.end) call.end();
                                        
                                        // 记录统计
                                        if (window.WUPE && window.WUPE.db && window.WUPE.db.track) {
                                            window.WUPE.db.track('call_rejected');
                                        }
                                    }, 100);
                                }
                            });
                            console.log('📞 [AutoRejectCalls] ✅ CallCollection 监听器已设置');
                        }
                    }
                }
            } catch (e) {
                console.log('📞 [AutoRejectCalls] CallCollection 设置失败:', e.message);
            }
        },
        
        /**
         * 设置 DOM 来电监听器（备用方案）
         */
        setupCallDOMObserver() {
            if (this._callObserver) return;
            
            this._callObserver = new MutationObserver((mutations) => {
                if (localStorage.getItem('rejeitarchamadas') !== 'true') return;
                
                mutations.forEach((mutation) => {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            // 查找来电界面的拒绝按钮
                            const rejectButton = node.querySelector(
                                '[data-testid="reject-call"], ' +
                                '[data-testid="decline-call"], ' +
                                '[aria-label*="reject"], ' +
                                '[aria-label*="Reject"], ' +
                                '[aria-label*="decline"], ' +
                                '[aria-label*="Decline"], ' +
                                '[aria-label*="拒绝"], ' +
                                '[aria-label*="Recusar"], ' +
                                '[aria-label*="Rechazar"]'
                            );
                            
                            if (rejectButton) {
                                console.log('📞 [AutoRejectCalls] DOM 检测到来电界面，点击拒绝按钮');
                                setTimeout(() => {
                                    rejectButton.click();
                                    // 记录统计
                                    if (window.WUPE && window.WUPE.db && window.WUPE.db.track) {
                                        window.WUPE.db.track('call_rejected');
                                    }
                                }, 300);
                            }
                        }
                    });
                });
            });

            this._callObserver.observe(document.body, {
                childList: true,
                subtree: true
            });
            
            console.log('📞 [AutoRejectCalls] ✅ DOM 监听器已设置（备用方案）');
        },
        
        handlePrivacyCommand(action, enabled) {
            console.log(`🔒 隐私命令: ${action} = ${enabled}`);
            
            switch (action) {
                case 'onlineStatus':
                    this.handleOnlineStatus(enabled);
                    break;
                case 'typingStatus':
                    this.handleTypingStatus(enabled);
                    break;
                case 'readReceipts':
                    this.handleReadReceipts(enabled);
                    break;
            }
        },

        // ==================== 功能实现 ====================
        
        /**
         * 无限制删除消息 - 完善版
         */
        applyUnlimitedDelete(enabled) {
            if (!window.Store) {
                console.warn('Store 不可用，等待重试...');
                setTimeout(() => this.applyUnlimitedDelete(enabled), 1000);
                return;
            }
            
            if (enabled) {
                // 方法1: MsgActionChecks
                if (window.Store.MsgActionChecks) {
                    if (!window.Store.MsgActionChecks._originalCanDeleteMsg) {
                        window.Store.MsgActionChecks._originalCanDeleteMsg = window.Store.MsgActionChecks.canDeleteMsg;
                    }
                    window.Store.MsgActionChecks.canDeleteMsg = function() { return true; };
                    
                    if (window.Store.MsgActionChecks.canRevoke) {
                        if (!window.Store.MsgActionChecks._originalCanRevoke) {
                            window.Store.MsgActionChecks._originalCanRevoke = window.Store.MsgActionChecks.canRevoke;
                        }
                        window.Store.MsgActionChecks.canRevoke = function() { return true; };
                    }
                }
                
                // 方法2: 修改消息时间限制
                if (window.Store.Limits) {
                    window.Store.Limits.DELETE_MSG_TIME_LIMIT = 999999999999;
                    window.Store.Limits.REVOKE_MSG_TIME_LIMIT = 999999999999;
                }
                
                console.log('🗑️ 无限制删除消息已启用');
            } else {
                if (window.Store.MsgActionChecks && window.Store.MsgActionChecks._originalCanDeleteMsg) {
                    window.Store.MsgActionChecks.canDeleteMsg = window.Store.MsgActionChecks._originalCanDeleteMsg;
                }
                if (window.Store.MsgActionChecks && window.Store.MsgActionChecks._originalCanRevoke) {
                    window.Store.MsgActionChecks.canRevoke = window.Store.MsgActionChecks._originalCanRevoke;
                }
                console.log('🗑️ 无限制删除消息已禁用');
            }
        },
        
        /**
         * 消息姓名添加功能 - 已集成到GroupCommands监听器中
         * 不再需要单独的监听器，避免冲突
         */
        applyShowNameInMessage(enabled) {
            this.features.showNameInMessage = enabled;
            localStorage.setItem('showNameInMessage', enabled ? 'true' : 'false');
            
            if (enabled) {
                // 功能已集成到GroupCommands中，这里只需要暴露控制方法
                this.exposeNameMethods();
                console.log('👤 ✅ 消息姓名添加已启用 (集成到GroupCommands)');
                console.log('💡 使用 setCustomName("你的名字") 设置姓名');
                console.log('🔧 功能已集成到GroupCommands监听器中，无冲突');
            } else {
                this.removeNameMethods();
                console.log('👤 消息姓名添加已禁用');
            }
        },
        
        /**
         * 设置姓名输入监听器 - 完全参考tagall命令模式
         * 简单直接：监听回车键，检查是否需要添加姓名，直接处理
         */
        setupNameInputListener() {
            // 查找输入框
            const findInputBox = () => {
                const inputSelectors = [
                    'div[contenteditable="true"][data-tab="10"]',
                    'div[contenteditable="true"][data-tab="1"]', 
                    'footer div[contenteditable="true"]',
                    '#main footer div[contenteditable="true"]'
                ];

                for (const selector of inputSelectors) {
                    const inputBox = document.querySelector(selector);
                    if (inputBox) return inputBox;
                }
                return null;
            };

            const setupInputBoxListener = () => {
                const inputBox = findInputBox();
                if (!inputBox) {
                    setTimeout(setupInputBoxListener, 2000);
                    return;
                }

                // 避免重复绑定
                if (inputBox.dataset.nameListenerBound) return;
                inputBox.dataset.nameListenerBound = 'true';

                console.log('👤 [姓名功能] 找到输入框，设置监听器');

                // 监听回车键 - 完全参考tagall的实现
                const keydownHandler = async (e) => {
                    console.log('[NameFeature] 🎧 键盘事件触发:', e.key, 'shiftKey:', e.shiftKey);
                    
                    if (e.key === 'Enter' && !e.shiftKey) {
                        const text = inputBox.textContent?.trim() || inputBox.innerText?.trim();
                        console.log('[NameFeature] ⌨️ 检测到回车，文本:', text);
                        console.log('[NameFeature] 🔍 开始检查是否需要添加姓名...');
                        
                        // 检查是否需要添加姓名
                        const shouldAdd = this.shouldAddName(text);
                        console.log('[NameFeature] 🔍 shouldAddName 返回:', shouldAdd);
                        
                        if (shouldAdd) {
                            console.log('[NameFeature] 🎯 需要添加姓名前缀');
                            e.preventDefault();
                            e.stopPropagation();
                            e.stopImmediatePropagation();
                            
                            // 添加姓名前缀并发送
                            await this.addNameAndSend(text, inputBox);
                            return false;
                        } else {
                            console.log('[NameFeature] ⏭️ 不需要添加姓名，允许正常发送');
                        }
                    }
                };
                
                inputBox.addEventListener('keydown', keydownHandler, true);

                // 监听发送按钮点击
                document.addEventListener('click', async (e) => {
                    const target = e.target;
                    const sendButton = target.closest('button[data-tab="11"]') || 
                                      target.closest('span[data-icon="send"]')?.parentElement;
                    
                    if (sendButton) {
                        const currentInputBox = findInputBox();
                        if (currentInputBox) {
                            const text = currentInputBox.textContent?.trim() || currentInputBox.innerText?.trim();
                            console.log('[NameFeature] 🖱️ 检测到发送按钮点击，文本:', text);
                            
                            if (this.shouldAddName(text)) {
                                console.log('[NameFeature] 🎯 需要添加姓名前缀');
                                e.preventDefault();
                                e.stopPropagation();
                                e.stopImmediatePropagation();
                                
                                await this.addNameAndSend(text, currentInputBox);
                                return false;
                            }
                        }
                    }
                }, true);

                console.log('👤 [姓名功能] ✅ 输入框监听器设置完成');
            };

            setupInputBoxListener();
        },
        
        /**
         * 检查是否应该添加姓名前缀
         */
        shouldAddName(text) {
            console.log('[NameFeature] 🔍 shouldAddName 开始检查:', text);
            
            if (!text || !text.trim()) {
                console.log('[NameFeature] ❌ 文本为空，返回 false');
                return false;
            }
            
            // 检查功能是否启用
            console.log('[NameFeature] 🔍 检查功能状态:', this.features.showNameInMessage);
            console.log('[NameFeature] 🔍 localStorage showNameInMessage:', localStorage.getItem('showNameInMessage'));
            if (!this.features.showNameInMessage) {
                console.log('[NameFeature] ❌ 功能未启用，返回 false');
                return false;
            }
            
            // 检查是否设置了姓名
            const nameFromStorage = localStorage.getItem('meu_nome');
            console.log('[NameFeature] 🔍 localStorage中的姓名:', nameFromStorage);
            if (!nameFromStorage || !nameFromStorage.trim()) {
                console.log('[NameFeature] ❌ 姓名未设置，返回 false');
                console.log('[NameFeature] 💡 提示：使用 setCustomName("你的名字") 设置姓名');
                return false;
            }
            
            // 检查是否已经包含姓名前缀（避免重复添加）
            const namePrefix = `*${nameFromStorage.trim()}:*`;
            console.log('[NameFeature] 🔍 检查重复前缀:', namePrefix);
            if (text.startsWith(namePrefix)) {
                console.log('[NameFeature] ❌ 已包含姓名前缀，返回 false');
                return false;
            }
            
            console.log('[NameFeature] ✅ 所有检查通过，需要添加姓名:', nameFromStorage);
            return true;
        },

        /**
         * 添加姓名前缀并发送消息
         */
        async addNameAndSend(originalText, inputBox) {
            try {
                const nameFromStorage = localStorage.getItem('meu_nome');
                if (!nameFromStorage || !nameFromStorage.trim()) {
                    console.error('[NameFeature] ❌ 姓名未设置');
                    return;
                }

                // 构建带姓名前缀的消息 - WhatsAppNew格式
                const namePrefix = `*${nameFromStorage.trim()}:*\n\n`;
                const finalMessage = namePrefix + originalText;
                
                console.log('[NameFeature] 📝 原文:', originalText);
                console.log('[NameFeature] 📝 处理后:', finalMessage);

                // 清空输入框
                await this.clearInputBox(inputBox);
                
                // 设置新内容
                inputBox.focus();
                document.execCommand('insertText', false, finalMessage);
                
                // 等待内容更新
                await new Promise(resolve => setTimeout(resolve, 50));
                
                // 触发发送
                const sendBtn = document.querySelector('[data-testid="send"]') ||
                               document.querySelector('span[data-icon="send"]')?.closest('button');
                
                if (sendBtn) {
                    console.log('[NameFeature] 🚀 触发发送');
                    sendBtn.click();
                } else {
                    console.error('[NameFeature] ❌ 找不到发送按钮');
                }

            } catch (error) {
                console.error('[NameFeature] ❌ 添加姓名并发送失败:', error);
            }
        },

        /**
         * 清空输入框 - 参考tagall命令的实现
         */
        async clearInputBox(inputBox) {
            if (!inputBox) return;
            
            // 选中所有内容并删除
            inputBox.focus();
            document.execCommand('selectAll', false, null);
            document.execCommand('delete', false, null);
            
            // 确保清空
            inputBox.textContent = '';
            inputBox.innerHTML = '';
            
            // 触发input事件
            inputBox.dispatchEvent(new Event('input', { bubbles: true }));
        },

        /**
         * 移除姓名输入监听器
         */
        removeNameInputListener() {
            // 移除输入框的标记，下次重新绑定时会重新设置
            const inputSelectors = [
                'div[contenteditable="true"][data-tab="10"]',
                'div[contenteditable="true"][data-tab="1"]', 
                'footer div[contenteditable="true"]',
                '#main footer div[contenteditable="true"]'
            ];

            for (const selector of inputSelectors) {
                const inputBox = document.querySelector(selector);
                if (inputBox && inputBox.dataset.nameListenerBound) {
                    delete inputBox.dataset.nameListenerBound;
                }
            }
            
            console.log('👤 [姓名功能] 已移除输入监听器');
        },
        
        /**
         * 暴露姓名控制方法
         */
        exposeNameMethods() {
            // 设置自定义姓名 - WhatsAppNew兼容
            window.setCustomName = (name) => {
                if (name && name.trim()) {
                    localStorage.setItem('meu_nome', name.trim());
                    console.log('👤 ✅ 姓名已设置:', name.trim());
                    console.log('🔍 当前localStorage中的meu_nome:', localStorage.getItem('meu_nome'));
                    console.log('🎯 下次发送消息时将自动添加前缀');
                } else {
                    localStorage.removeItem('meu_nome');
                    console.log('👤 姓名已清除');
                }
            };
            
            // 获取当前姓名
            window.getCurrentName = () => {
                const name = localStorage.getItem('meu_nome') || '';
                console.log('👤 当前姓名:', name || '(未设置)');
                return name;
            };
            
            // 清除姓名
            window.clearCustomName = () => {
                localStorage.removeItem('meu_nome');
                console.log('👤 姓名已清除');
            };
            
            console.log('🎯 姓名控制方法已暴露:');
            console.log('  setCustomName("你的名字") - 设置姓名');
            console.log('  getCurrentName() - 查看当前姓名');
            console.log('  clearCustomName() - 清除姓名');
        },
        
        /**
         * 移除姓名控制方法
         */
        removeNameMethods() {
            delete window.setCustomName;
            delete window.getCurrentName;
            delete window.clearCustomName;
            console.log('🗑️ 姓名控制方法已移除');
        },
        
        
        /**
         * 查找输入框
         */
        findInputBox() {
            return document.querySelector('[data-testid="conversation-compose-box-input"]') ||
                   document.querySelector('div[contenteditable="true"][data-tab="10"]') ||
                   document.querySelector('footer div[contenteditable="true"]');
        },
        
        /**
         * 获取问候语
         */
        getGreeting() {
            const hour = new Date().getHours();
            if (hour < 12) return '早上好';
            if (hour < 18) return '下午好';
            return '晚上好';
        },
        
        /**
         * 获取联系人名字
         */
        getContactName(chatId) {
            try {
                if (window.Store && window.Store.Contact && chatId) {
                    const contact = window.Store.Contact.get(chatId);
                    return contact?.name || contact?.pushname || contact?.formattedName || '朋友';
                }
            } catch (e) {
                // 静默处理
            }
            return '朋友';
        },
        
        /**
         * 获取当前聊天 ID
         */
        getCurrentChatId() {
            try {
                // 从 URL 获取
                const match = window.location.href.match(/\/chat\/([^\/]+)/);
                if (match) return match[1];
                
                // 从 Store 获取
                if (window.Store && window.Store.Chat) {
                    const activeChat = window.Store.Chat.getActive?.();
                    if (activeChat) return activeChat.id?._serialized || activeChat.id;
                }
                
                // 从 DOM 获取
                const chatHeader = document.querySelector('[data-testid="conversation-header"]');
                if (chatHeader) {
                    const phoneSpan = chatHeader.querySelector('span[title]');
                    if (phoneSpan) return phoneSpan.title;
                }
            } catch (e) {
                console.error('获取聊天 ID 失败:', e);
            }
            return null;
        },
        
        /**
         * 清空输入框
         */
        clearInputBox(inputBox) {
            if (!inputBox) return;
            inputBox.focus();
            inputBox.textContent = '';
            inputBox.innerHTML = '';
            
            // 触发 input 事件
            inputBox.dispatchEvent(new InputEvent('input', {
                bubbles: true,
                cancelable: true,
                inputType: 'deleteContent'
            }));
        },
        
        /**
         * 立即清空输入框 - 在拦截事件后立即执行
         */
        clearInputBoxImmediately(inputBox) {
            if (!inputBox) return;
            
            console.log('👤 [立即清空] 开始清空输入框');
            
            // 先聚焦
            inputBox.focus();
            
            // 方法1: 选中所有内容并删除
            if (window.getSelection && document.createRange) {
                const selection = window.getSelection();
                const range = document.createRange();
                range.selectNodeContents(inputBox);
                selection.removeAllRanges();
                selection.addRange(range);
                
                // 删除选中内容
                if (document.execCommand) {
                    document.execCommand('delete', false, null);
                }
            }
            
            // 方法2: 直接设置为空
            inputBox.textContent = '';
            inputBox.innerHTML = '';
            inputBox.innerText = '';
            
            // 方法3: 如果还有内容，强制清空
            if (inputBox.firstChild) {
                while (inputBox.firstChild) {
                    inputBox.removeChild(inputBox.firstChild);
                }
            }
            
            // 触发事件通知 WhatsApp
            const events = ['input', 'change', 'keyup', 'compositionend'];
            events.forEach(eventType => {
                inputBox.dispatchEvent(new Event(eventType, {
                    bubbles: true,
                    cancelable: true
                }));
            });
            
            console.log('👤 [立即清空] 完成清空操作，当前内容:', inputBox.textContent || inputBox.innerHTML || '(空)');
        },
        
        /**
         * 彻底清空输入框 - 使用多种方法确保清空
         */
        clearInputBoxThoroughly(inputBox) {
            if (!inputBox) return;
            
            console.log('👤 [彻底清空] 开始彻底清空输入框');
            console.log('👤 [彻底清空] 清空前内容:', inputBox.textContent);
            
            // 方法1: 立即清空
            this.clearInputBox(inputBox);
            
            // 方法2: 使用选择和删除
            inputBox.focus();
            if (window.getSelection && document.createRange) {
                const selection = window.getSelection();
                const range = document.createRange();
                range.selectNodeContents(inputBox);
                selection.removeAllRanges();
                selection.addRange(range);
                if (document.execCommand) {
                    document.execCommand('delete', false, null);
                }
            }
            
            // 方法3: 强制设置为空
            inputBox.textContent = '';
            inputBox.innerHTML = '';
            inputBox.innerText = '';
            inputBox.value = '';
            
            // 方法4: 移除所有子节点
            while (inputBox.firstChild) {
                inputBox.removeChild(inputBox.firstChild);
            }
            
            // 方法5: 延迟再次检查和清空
            setTimeout(() => {
                if (inputBox.textContent || inputBox.innerHTML) {
                    console.log('👤 [彻底清空] 延迟检查发现仍有内容，再次清空');
                    inputBox.focus();
                    
                    // 选中所有文本并删除
                    if (document.execCommand) {
                        document.execCommand('selectAll', false, null);
                        document.execCommand('delete', false, null);
                    }
                    
                    // 直接设置为空
                    inputBox.textContent = '';
                    inputBox.innerHTML = '';
                    inputBox.innerText = '';
                    inputBox.value = '';
                    
                    // 清除所有子节点
                    while (inputBox.firstChild) {
                        inputBox.removeChild(inputBox.firstChild);
                    }
                }
                
                // 触发多种事件确保WhatsApp感知到变化
                const events = ['input', 'change', 'keyup', 'keydown', 'compositionend', 'textInput'];
                events.forEach(eventType => {
                    try {
                        inputBox.dispatchEvent(new Event(eventType, {
                            bubbles: true,
                            cancelable: true
                        }));
                    } catch (e) {
                        // 某些事件可能不支持，忽略错误
                    }
                });
                
                console.log('👤 [彻底清空] 清空完成，最终内容:', inputBox.textContent || '(空)');
            }, 150);
        },
        
        /**
         * 回退发送方法 - 修改输入框内容并触发发送
         */
        fallbackSend(text, inputBox) {
            if (!inputBox) return;
            
            console.log('🎯 [fallback] 开始回退发送，文本:', text);
            
            // 确保输入框聚焦并设置新内容（输入框在拦截时已被清空）
            inputBox.focus();
            
            // 使用 execCommand 插入文本
            document.execCommand('insertText', false, text);
            
            console.log('👤 [fallback] 已插入文本，当前内容:', inputBox.textContent);
            
            // 延迟后触发发送
            this._skipNextSend = true;
            setTimeout(() => {
                const sendBtn = document.querySelector('[data-testid="send"]') ||
                               document.querySelector('span[data-icon="send"]')?.closest('button');
                if (sendBtn) {
                    console.log('👤 [fallback] 点击发送按钮');
                    sendBtn.click();
                    
                    // 发送完成后，延迟清空输入框（关键修复）
                    setTimeout(() => {
                        console.log('👤 [fallback] 开始清空输入框');
                        this.clearInputBoxThoroughly(inputBox);
                        console.log('👤 [fallback] 发送完毕，输入框已清空');
                    }, 200);
                } else {
                    console.error('👤 [fallback] 找不到发送按钮');
                }
                setTimeout(() => {
                    this._skipNextSend = false;
                }, 100);
            }, 50);
        },
        
        /**
         * 移除输入框拦截器
         */
        removeInputInterceptor() {
            if (this._keydownHandler) {
                document.removeEventListener('keydown', this._keydownHandler, true);
                this._keydownHandler = null;
            }
            if (this._clickHandler) {
                document.removeEventListener('click', this._clickHandler, true);
                this._clickHandler = null;
            }
            this._inputInterceptorBound = false;
            console.log('👤 输入框拦截器已移除');
        },
        
        /**
         * 智能消息模板处理器 - 基于原版WhatsAppNew设计
         */
        processMessageTemplate(text, chatId) {
            if (!text || typeof text !== 'string') {
                console.log('🚫 [模板处理] 无效文本:', text);
                return text;
            }
            
            console.log('🎯 [模板处理] 原始文本:', text);
            console.log('🎯 [模板处理] 聊天ID:', chatId);
            console.log('🎯 [功能状态] showNameInMessage:', this.features.showNameInMessage);
            
            // 检查功能是否启用
            if (!this.features.showNameInMessage) {
                console.log('🚫 [模板处理] 功能未启用，返回原文本');
                return text;
            }
            
            let processedText = text;
            
            try {
                // 获取聊天信息
                const contactName = this.getContactName(chatId);
                const userName = this.getCustomName(); // 使用自定义名字（优先级高于系统名）
                const systemName = this.getSystemUserName();
                const greeting = this.getSmartGreeting();
                
                console.log('📋 [名字信息] userName:', userName);
                console.log('📋 [名字信息] systemName:', systemName);
                console.log('📋 [名字信息] contactName:', contactName);
                
                // 模板变量替换（基于原版设计，支持自定义名字）
                const templates = {
                    '{name}': userName,           // 用户自定义的名字（优先）或系统名字
                    '{system}': systemName,       // 系统用户名字
                    '{contact}': contactName,     // 联系人/群组名字  
                    '{greeting}': greeting,       // 智能问候语
                    // 兼容原版格式
                    '%nr': userName,              // 用户真实名字（自定义优先）
                    '%ns': systemName,            // 系统名字
                    '%nc': contactName,           // 联系人名字
                    '%sa': greeting               // 智能问候语
                };
                
                // 执行模板替换
                Object.entries(templates).forEach(([template, value]) => {
                    if (processedText.includes(template)) {
                        const regex = new RegExp(this.escapeRegExp(template), 'g');
                        processedText = processedText.replace(regex, value || '');
                        console.log('🔄 [模板替换]', template, '→', value);
                    }
                });
                
                // 如果没有使用模板且启用了自动前缀，则添加名字前缀
                const hasTemplates = Object.keys(templates).some(template => text.includes(template));
                if (!hasTemplates && userName && !text.startsWith(userName + ':')) {
                    processedText = userName + ': ' + processedText;
                    console.log('📝 [自动前缀] 添加名字前缀');
                }
                
                console.log('✅ [模板处理] 最终文本:', processedText);
                return processedText;
                
            } catch (error) {
                console.error('🚫 [模板处理] 处理失败:', error);
                return text; // 失败时返回原文本
            }
        },
        
        /**
         * 转义正则表达式特殊字符
         */
        escapeRegExp(string) {
            return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        },
        
        /**
         * 获取联系人名字
         */
        getContactName(chatId) {
            try {
                if (window.Store && window.Store.Chat) {
                    const chat = window.Store.Chat.get(chatId);
                    if (chat) {
                        return chat.formattedTitle || chat.name || chat.id.user || '';
                    }
                }
                // 从chatId提取名字（备用方法）
                if (chatId && chatId.includes('@')) {
                    return chatId.split('@')[0];
                }
                return '';
            } catch (e) {
                console.error('获取联系人名字失败:', e);
                return '';
            }
        },
        
        /**
         * 获取智能问候语
         */
        getSmartGreeting() {
            const hour = new Date().getHours();
            if (hour < 6) return '凌晨好';
            if (hour < 9) return '早上好';
            if (hour < 12) return '上午好';
            if (hour < 18) return '下午好';
            return '晚上好';
        },
        // ==================== 旧代码已清理，只保留核心功能 ====================
        
        /**
         * 移除全局方法
         */
        removeGlobalMethods() {
            if (window.setCustomName) delete window.setCustomName;
            if (window.getCurrentCustomName) delete window.getCurrentCustomName;
            if (window.clearCustomName) delete window.clearCustomName;
            console.log('🗑️ [全局方法] 已移除');
        },
        
        /**
         * 无限固定对话 - 复刻 WhatsAppNew 的实现
         * 核心原理：拦截 WAWebChatPinBridge 的 getNumChatsPinned 和 getNumConversationsPinned
         * 让它们始终返回 1，这样 WhatsApp 认为只有 1 个已固定，允许继续固定更多
         */
        applyUnlimitedPins(enabled) {
            console.log(`📌 [UnlimitedPins] 应用设置: ${enabled}`);
            
            // 保存设置到localStorage
            localStorage.setItem('habilitafixartodos', enabled ? 'true' : 'false');
            localStorage.setItem('pinUnlimitedConversations', enabled ? 'true' : 'false');
            
            if (!window._unlimitedPinsManager) {
                // 初始化无限置顶管理器 - 基于直接属性操作的成功方案
                window._unlimitedPinsManager = {
                    enabled: false,
                    managedPins: new Map(),
                    keepAliveTimers: new Map(),
                    originalSetTimeout: null,
                    originalFunctions: new Map(),
                    blockedTimers: 0,
                    interceptedFunctions: 0,
                    
                    enable() {
                        if (this.enabled) return;
                        
                        // 启动定时器拦截（阻止回滚定时器）
                        this.startTimerInterception();
                        
                        // 拦截setPin函数
                        this.interceptSetPinFunction();
                        
                        // 拦截UI限制检查
                        this.interceptUILimitChecks();
                        
                        // 拦截右键菜单
                        this.interceptContextMenu();
                        
                        // 启动pin保活系统
                        this.enabled = true;
                        
                        console.log('📌 [UnlimitedPins] ✅ 完整拦截方案已启用');
                        console.log(`📌 拦截了 ${this.interceptedFunctions} 个函数，${this.blockedTimers} 个定时器`);
                    },
                    
                    disable() {
                        if (!this.enabled) return;
                        
                        // 停止定时器拦截
                        this.stopTimerInterception();
                        
                        // 恢复所有拦截的函数
                        this.restoreOriginalFunctions();
                        
                        // 清除所有保活定时器
                        for (let timer of this.keepAliveTimers.values()) {
                            clearInterval(timer);
                        }
                        this.keepAliveTimers.clear();
                        this.managedPins.clear();
                        
                        this.enabled = false;
                        console.log('📌 [UnlimitedPins] ❌ 完整拦截方案已禁用');
                    },
                    
                    interceptSetPinFunction() {
                        // 拦截WPP.whatsapp.functions.setPin
                        if (window.WPP?.whatsapp?.functions?.setPin) {
                            const original = window.WPP.whatsapp.functions.setPin;
                            this.originalFunctions.set('WPP.whatsapp.functions.setPin', original);
                            
                            const self = this;
                            window.WPP.whatsapp.functions.setPin = function(chat, pin) {
                                console.log('📌 [拦截] setPin调用:', chat.id || chat, pin);
                                
                                if (pin && localStorage.getItem('habilitafixartodos') === 'true') {
                                    // 使用我们的直接操作方案
                                    self.pinChatDirectly(chat.id._serialized || chat.id || chat, chat);
                                    return Promise.resolve({ success: true });
                                }
                                
                                return original.call(this, chat, pin);
                            };
                            
                            this.interceptedFunctions++;
                            console.log('📌 [拦截] setPin函数已拦截');
                        }
                    },
                    
                    interceptUILimitChecks() {
                        // 拦截所有可能的UI限制检查
                        const self = this;
                        
                        // 1. 拦截错误和警告
                        ['alert', 'confirm'].forEach(method => {
                            if (window[method] && !this.originalFunctions.has(`window.${method}`)) {
                                const original = window[method];
                                this.originalFunctions.set(`window.${method}`, original);
                                
                                window[method] = function(message) {
                                    if (typeof message === 'string' && 
                                        (message.includes('3') || message.includes('置顶') || 
                                         message.includes('pin') || message.includes('limit') ||
                                         message.includes('最多'))) {
                                        console.log(`📌 [拦截] 阻止${method}限制提示:`, message);
                                        return method === 'confirm' ? true : undefined;
                                    }
                                    return original.apply(this, arguments);
                                };
                            }
                        });
                        
                        // 2. 监听并隐藏限制提示元素
                        if (!this.domObserver) {
                            this.domObserver = new MutationObserver((mutations) => {
                                mutations.forEach((mutation) => {
                                    mutation.addedNodes.forEach((node) => {
                                        if (node.nodeType === 1 && node.textContent) {
                                            const text = node.textContent;
                                            
                                            // 如果包含限制提示，隐藏这个元素
                                            if ((text.includes('3') && text.includes('置顶')) || 
                                                (text.includes('最多') && text.includes('聊天')) ||
                                                text.includes('you can only pin') ||
                                                (text.includes('limit') && text.includes('pin'))) {
                                                
                                                console.log('📌 [拦截] 隐藏限制元素:', text.substring(0, 50));
                                                node.style.display = 'none';
                                                
                                                // 如果是对话框，尝试关闭它
                                                const dialog = node.closest('[role="dialog"], .dialog, [data-testid*="dialog"]');
                                                if (dialog) {
                                                    dialog.style.display = 'none';
                                                    setTimeout(() => dialog.remove(), 100);
                                                }
                                            }
                                        }
                                    });
                                });
                            });
                            
                            this.domObserver.observe(document.body, {
                                childList: true,
                                subtree: true
                            });
                        }
                        
                        console.log('📌 [拦截] UI限制检查拦截器已启动');
                    },
                    
                    interceptContextMenu() {
                        // 劫持右键菜单的置顶功能
                        const self = this;
                        
                        if (!this.contextMenuHandler) {
                            this.contextMenuHandler = async (e) => {
                                const target = e.target;
                                
                                // 检查是否是置顶相关的按钮或菜单项
                                if (target.textContent && 
                                    (target.textContent.includes('置顶') || target.textContent.includes('Pin') ||
                                     target.getAttribute('data-testid')?.includes('pin') ||
                                     target.className?.includes('pin'))) {
                                    
                                    console.log('📌 [拦截] 右键置顶被点击:', target.textContent);
                                    
                                    // 如果启用了无限置顶
                                    if (localStorage.getItem('habilitafixartodos') === 'true') {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        
                                        // 获取当前选中的聊天
                                        const selectedChat = await self.getSelectedChat();
                                        if (selectedChat) {
                                            const success = await self.pinChatDirectly(
                                                selectedChat.id._serialized || selectedChat.id
                                            );
                                            
                                            if (success) {
                                                console.log('📌 [拦截] 右键置顶成功');
                                                
                                                // 显示成功提示
                                                self.showSuccessToast('✅ 聊天已置顶');
                                                
                                                // 关闭右键菜单
                                                const menu = target.closest('[role="menu"], .context-menu, [data-testid*="menu"]');
                                                if (menu) {
                                                    menu.style.display = 'none';
                                                    setTimeout(() => menu.remove(), 100);
                                                }
                                            }
                                        }
                                        
                                        return false;
                                    }
                                }
                            };
                            
                            document.addEventListener('click', this.contextMenuHandler, true);
                        }
                        
                        console.log('📌 [拦截] 右键菜单拦截器已启动');
                    },
                    
                    async getSelectedChat() {
                        try {
                            // 从Store获取当前活动聊天
                            if (window.Store?.Chat?.active) {
                                return window.Store.Chat.active;
                            }
                            
                            // 从WPP获取当前聊天
                            if (window.WPP?.chat?.getCurrent) {
                                return window.WPP.chat.getCurrent();
                            }
                            
                            // 从DOM获取选中的聊天
                            const selectedElement = document.querySelector('[data-testid="chat-item"]:hover, .chat-item.selected, ._3OvU8.selected');
                            if (selectedElement) {
                                const chatId = selectedElement.getAttribute('data-chatid') || 
                                             selectedElement.getAttribute('data-id');
                                if (chatId) {
                                    return { id: { _serialized: chatId } };
                                }
                            }
                            
                            return null;
                        } catch (e) {
                            console.log('📌 [错误] 获取选中聊天失败:', e);
                            return null;
                        }
                    },
                    
                    showSuccessToast(message) {
                        const toast = document.createElement('div');
                        toast.innerHTML = message;
                        toast.style.cssText = `
                            position: fixed; top: 20px; right: 20px; z-index: 99999;
                            background: #25d366; color: white; padding: 12px 20px;
                            border-radius: 8px; font-size: 14px; font-weight: bold;
                            box-shadow: 0 4px 12px rgba(37, 211, 102, 0.3);
                        `;
                        document.body.appendChild(toast);
                        
                        setTimeout(() => {
                            toast.remove();
                        }, 3000);
                    },
                    
                    restoreOriginalFunctions() {
                        // 恢复所有拦截的函数
                        for (let [path, original] of this.originalFunctions) {
                            try {
                                const keys = path.split('.');
                                let obj = window;
                                for (let i = 0; i < keys.length - 1; i++) {
                                    obj = obj[keys[i]];
                                }
                                obj[keys[keys.length - 1]] = original;
                                console.log('📌 [恢复] 函数已恢复:', path);
                            } catch (e) {
                                console.log('📌 [错误] 恢复函数失败:', path, e);
                            }
                        }
                        
                        this.originalFunctions.clear();
                        
                        // 移除DOM观察器
                        if (this.domObserver) {
                            this.domObserver.disconnect();
                            this.domObserver = null;
                        }
                        
                        // 移除事件监听器
                        if (this.contextMenuHandler) {
                            document.removeEventListener('click', this.contextMenuHandler, true);
                            this.contextMenuHandler = null;
                        }
                    },
                    
                    startTimerInterception() {
                        // 保存原始setTimeout
                        if (!this.originalSetTimeout) {
                            this.originalSetTimeout = window.setTimeout;
                        }
                        
                        const self = this;
                        window.setTimeout = function(callback, delay, ...args) {
                            const callbackStr = callback.toString();
                            
                            // 拦截回滚定时器的特征模式
                            if (callbackStr.includes('t.$7') && callbackStr.includes('t.$1') && 
                                callbackStr.includes('t.$3=0') && callbackStr.includes('t.$4=0')) {
                                
                                self.blockedTimers++;
                                console.log(`📌 [拦截] 阻止置顶回滚定时器 #${self.blockedTimers}: ${delay}ms`);
                                return null; // 不执行回滚定时器
                            }
                            
                            return self.originalSetTimeout.call(this, callback, delay, ...args);
                        };
                    },
                    
                    stopTimerInterception() {
                        if (this.originalSetTimeout) {
                            window.setTimeout = this.originalSetTimeout;
                        }
                    },
                    
                    async pinChatDirectly(chatId, chatObject = null) {
                        if (!this.enabled) return false;
                        
                        try {
                            // 如果没有提供聊天对象，从WPP获取
                            if (!chatObject) {
                                if (!window.WPP?.chat?.list) {
                                    console.log('📌 [错误] WPP.chat.list不可用');
                                    return false;
                                }
                                
                                const chats = await window.WPP.chat.list();
                                chatObject = chats.find(c => 
                                    c.id._serialized === chatId || 
                                    c.id.toString() === chatId ||
                                    c.id === chatId
                                );
                            }
                            
                            if (!chatObject) {
                                console.log('📌 [错误] 找不到聊天对象:', chatId);
                                return false;
                            }
                            
                            const realChatId = chatObject.id._serialized || chatObject.id.toString();
                            const pinValue = Date.now();
                            
                            // 直接设置pin属性
                            chatObject.pin = pinValue;
                            
                            // 触发UI更新事件
                            this.triggerUIUpdate(chatObject);
                            
                            // 保存到管理列表
                            this.managedPins.set(realChatId, {
                                pinValue: pinValue,
                                chatObject: chatObject,
                                name: chatObject.name || chatObject.formattedTitle || 'Unknown'
                            });
                            
                            // 更新pinados存储
                            this.updatePinados(realChatId, true);
                            
                            // 启动保活机制
                            this.startPinKeepAlive(realChatId, chatObject, pinValue);
                            
                            console.log(`📌 [置顶] 成功: ${chatObject.name || realChatId}`);
                            return true;
                            
                        } catch (e) {
                            console.log('📌 [错误] 置顶失败:', e.message);
                            return false;
                        }
                    },
                    
                    startPinKeepAlive(chatId, chatObject, expectedPin) {
                        // 清除旧的定时器
                        if (this.keepAliveTimers.has(chatId)) {
                            clearInterval(this.keepAliveTimers.get(chatId));
                        }
                        
                        const keepAlive = setInterval(() => {
                            if (chatObject.pin !== expectedPin) {
                                console.log(`📌 [恢复] pin值被重置，立即恢复: ${chatObject.name || chatId}`);
                                chatObject.pin = expectedPin;
                                this.triggerUIUpdate(chatObject);
                            }
                        }, 1000); // 每秒检查一次
                        
                        this.keepAliveTimers.set(chatId, keepAlive);
                    },
                    
                    triggerUIUpdate(chatObject) {
                        try {
                            if (chatObject.trigger) {
                                chatObject.trigger('change:pin');
                                chatObject.trigger('change');
                            }
                            if (chatObject.collection?.trigger) {
                                chatObject.collection.trigger('sort');
                            }
                        } catch (e) {}
                    },
                    
                    updatePinados(chatId, pin) {
                        try {
                            let pinados = JSON.parse(localStorage.getItem('pinados') || '[]');
                            
                            if (pin) {
                                if (!pinados.includes(chatId)) {
                                    pinados.push(chatId);
                                }
                            } else {
                                pinados = pinados.filter(id => id !== chatId);
                            }
                            
                            localStorage.setItem('pinados', JSON.stringify(pinados));
                        } catch (e) {
                            console.log('📌 [错误] 更新pinados失败:', e);
                        }
                    }
                };
            }
            
            if (enabled) {
                // 启用无限置顶
                window._unlimitedPinsManager.enable();
                
                // 拦截WPP.chat.pin API，使用我们的直接操作方案
                if (window.WPP?.chat?.pin) {
                    if (!window.WPP.chat._originalPin) {
                        window.WPP.chat._originalPin = window.WPP.chat.pin;
                    }
                    
                    window.WPP.chat.pin = async (chatId, pin = true) => {
                        if (pin && localStorage.getItem('habilitafixartodos') === 'true') {
                            // 使用我们的直接操作方案
                            const success = await window._unlimitedPinsManager.pinChatDirectly(chatId);
                            if (success) {
                                return { wid: chatId, pin: true };
                            }
                        }
                        
                        // 回退到原始API
                        return window.WPP.chat._originalPin(chatId, pin);
                    };
                }
                
            } else {
                // 禁用无限置顶
                window._unlimitedPinsManager.disable();
                
                // 恢复原始WPP.chat.pin
                if (window.WPP?.chat?._originalPin) {
                    window.WPP.chat.pin = window.WPP.chat._originalPin;
                }
            }
        },
        
        /**
         * 增加文件大小限制 - 完善版 v2
         * 使用多种方法解除视频/文件大小限制
         */
        applyIncreaseFileLimit(enabled) {
            const MAX_SIZE = 180 * 1024 * 1024; // 180MB in bytes
            const MAX_SIZE_MB = 180; // 180MB (用于 AB Props)
            
            if (enabled) {
                // 设置 localStorage 标记（供 AB Props 检查）
                localStorage.setItem('maxvideoupload', 'true');
                localStorage.setItem('increaseFileLimit', 'true');
                localStorage.setItem('habilitar1gb', 'true');
                
                // 🔑 方法1: 拦截 WAWebABProps.getABPropConfigValue
                // 这是 WhatsApp 用来获取文件大小限制的核心方法
                this._interceptABProps(MAX_SIZE_MB);
                
                // 等待 Store 加载后应用其他方法
                const applyStoreLimits = () => {
                    if (!window.Store) {
                        setTimeout(applyStoreLimits, 500);
                        return;
                    }
                    
                    // 方法2: UploadUtils
                    if (window.Store.UploadUtils) {
                        if (window.Store.UploadUtils.getMaxFileSize) {
                            window.Store.UploadUtils.getMaxFileSize = () => MAX_SIZE;
                        }
                        if (window.Store.UploadUtils.limits) {
                            window.Store.UploadUtils.limits.maxFileSize = MAX_SIZE;
                        }
                    }
                    
                    // 方法3: MediaUpload
                    if (window.Store.MediaUpload) {
                        if (window.Store.MediaUpload.limits) {
                            window.Store.MediaUpload.limits.maxFileSize = MAX_SIZE;
                            window.Store.MediaUpload.limits.maxVideoSize = MAX_SIZE;
                        }
                    }
                    
                    // 方法4: Limits
                    if (window.Store.Limits) {
                        window.Store.Limits.maxFileSize = MAX_SIZE;
                        window.Store.Limits.maxMediaSize = MAX_SIZE;
                        window.Store.Limits.maxVideoSize = MAX_SIZE;
                        window.Store.Limits.MAX_MEDIA_SIZE = MAX_SIZE;
                    }
                    
                    // 方法5: 使用 WPP.conn.setLimit（如果可用）
                    try {
                        if (window.WPP && window.WPP.conn && window.WPP.conn.setLimit) {
                            window.WPP.conn.setLimit('maxFileSize', MAX_SIZE);
                            window.WPP.conn.setLimit('maxMediaSize', MAX_SIZE);
                            console.log('📁 [WPP] 文件大小限制已设置');
                        }
                    } catch (e) {
                        console.log('📁 [WPP] setLimit 不可用:', e.message);
                    }
                };
                
                applyStoreLimits();
                console.log('📁 文件大小限制已增加到 180MB');
            } else {
                localStorage.removeItem('maxvideoupload');
                localStorage.removeItem('increaseFileLimit');
                localStorage.removeItem('habilitar1gb');
                console.log('📁 文件大小限制已恢复默认');
            }
        },
        
        /**
         * 拦截 WAWebABProps.getABPropConfigValue 来修改文件大小限制
         */
        _interceptABProps(maxSizeMB) {
            // 如果已经拦截过，不重复拦截
            if (window._abPropsIntercepted) {
                console.log('📁 [ABProps] 已经拦截过，跳过');
                return;
            }
            
            const interceptor = setInterval(() => {
                try {
                    if (typeof window.require === 'function') {
                        const abProps = window.require('WAWebABProps');
                        if (abProps && typeof abProps.getABPropConfigValue === 'function' && !window._abPropsIntercepted) {
                            window._abPropsIntercepted = true;
                            clearInterval(interceptor);
                            
                            const originalGetABPropConfigValue = abProps.getABPropConfigValue;
                            abProps.getABPropConfigValue = function(...args) {
                                const [propName] = args;
                                
                                // 拦截文件大小限制相关的属性
                                switch (propName) {
                                    case 'default_media_limit_mb':
                                    case 'default_video_limit_mb':
                                    case 'default_audio_limit_mb':
                                    case 'default_document_limit_mb':
                                        // 检查是否启用了文件大小限制增加
                                        if (localStorage.getItem('maxvideoupload') === 'true' ||
                                            localStorage.getItem('increaseFileLimit') === 'true') {
                                            console.log(`📁 [ABProps] ${propName} -> ${maxSizeMB}MB`);
                                            return maxSizeMB;
                                        }
                                        break;
                                }
                                
                                return originalGetABPropConfigValue.apply(this, args);
                            };
                            
                            console.log('📁 [ABProps] getABPropConfigValue 拦截成功');
                        }
                    }
                } catch (e) {
                    // 忽略错误，继续尝试
                }
            }, 100);
            
            // 30秒后停止尝试
            setTimeout(() => {
                clearInterval(interceptor);
                if (!window._abPropsIntercepted) {
                    console.log('📁 [ABProps] 拦截超时，可能模块未加载');
                }
            }, 30000);
        },
        
        /**
         * 增加消息分享限制 - 完善版 v2
         * 修复：使用 WPP.conn.setLimit 和 WhatsApp 内部模块
         */
        applyIncreaseSharingLimit(enabled) {
            const MAX_FORWARD = 50;
            const DEFAULT_FORWARD = 5;
            
            // 等待 Store 加载
            if (!window.Store) {
                setTimeout(() => this.applyIncreaseSharingLimit(enabled), 1000);
                return;
            }
            
            const targetValue = enabled ? MAX_FORWARD : DEFAULT_FORWARD;
            let successCount = 0;
            
            // 🔑 方法1: 使用 WPP.conn.setLimit (最可靠的方法)
            try {
                if (window.WPP && window.WPP.conn && window.WPP.conn.setLimit) {
                    window.WPP.conn.setLimit('maxShare', targetValue);
                    successCount++;
                    console.log(`[SharingLimit] ✅ WPP.conn.setLimit('maxShare', ${targetValue}) 成功`);
                }
            } catch (e) {
                console.log('[SharingLimit] ⚠️ WPP.conn.setLimit 失败:', e.message);
            }
            
            // 🔑 方法2: 直接修改 ServerPropsConstants (WPP 内部使用的方式)
            try {
                // 尝试通过 webpack 模块获取
                if (window.webpackChunkwhatsapp_web_client) {
                    const modules = window.webpackChunkwhatsapp_web_client;
                    for (const [id, module] of Object.entries(modules)) {
                        if (module && module.exports && module.exports.MULTICAST_LIMIT_GLOBAL !== undefined) {
                            module.exports.MULTICAST_LIMIT_GLOBAL = targetValue;
                            successCount++;
                            console.log(`[SharingLimit] ✅ webpack module ${id} MULTICAST_LIMIT_GLOBAL = ${targetValue}`);
                            break;
                        }
                    }
                }
            } catch (e) {
                console.log('[SharingLimit] ⚠️ webpack 模块修改失败:', e.message);
            }
            
            // 🔑 方法3: 使用 WhatsApp 内部 require (WhatsAppNew 的方式)
            try {
                // 尝试多种模块名称
                const moduleNames = [
                    'WAWebServerPropConstants',
                    'WAWebServerPropsConstants', 
                    'ServerPropsConstants'
                ];
                
                for (const moduleName of moduleNames) {
                    try {
                        let constants = null;
                        
                        // 尝试通过 require
                        if (typeof require === 'function') {
                            try {
                                constants = require(moduleName);
                            } catch (e) {}
                        }
                        
                        // 尝试通过 __d (WhatsApp 的模块系统)
                        if (!constants && typeof __d === 'function') {
                            try {
                                __d(moduleName, (exports) => {
                                    constants = exports;
                                });
                            } catch (e) {}
                        }
                        
                        if (constants && constants.MULTICAST_LIMIT_GLOBAL !== undefined) {
                            constants.MULTICAST_LIMIT_GLOBAL = targetValue;
                            successCount++;
                            console.log(`[SharingLimit] ✅ ${moduleName}.MULTICAST_LIMIT_GLOBAL = ${targetValue}`);
                            break;
                        }
                    } catch (e) {}
                }
            } catch (e) {
                console.log('[SharingLimit] ⚠️ require 模块修改失败:', e.message);
            }
            
            // 方法4: 修改 Store.Limits (备用)
            try {
                if (window.Store && window.Store.Limits) {
                    window.Store.Limits.MAX_FORWARD_COUNT = targetValue;
                    window.Store.Limits.MAX_FORWARD_RECIPIENTS = targetValue;
                    window.Store.Limits.maxForwardRecipients = targetValue;
                    window.Store.Limits.MULTICAST_LIMIT_GLOBAL = targetValue;
                    successCount++;
                    console.log(`[SharingLimit] ✅ Store.Limits 已修改`);
                }
            } catch (e) {}
            
            // 方法5: 修改 ServerProps
            try {
                if (window.Store && window.Store.ServerProps) {
                    window.Store.ServerProps.frequentlyForwardedMax = targetValue;
                    window.Store.ServerProps.multicastLimitGlobal = targetValue;
                    successCount++;
                    console.log(`[SharingLimit] ✅ Store.ServerProps 已修改`);
                }
            } catch (e) {}
            
            // 方法6: 修改 Conn.serverProps
            try {
                if (window.Store && window.Store.Conn && window.Store.Conn.serverProps) {
                    window.Store.Conn.serverProps.frequentlyForwardedMax = targetValue;
                    window.Store.Conn.serverProps.multicastLimitGlobal = targetValue;
                    successCount++;
                    console.log(`[SharingLimit] ✅ Store.Conn.serverProps 已修改`);
                }
            } catch (e) {}
            
            // 方法7: 覆盖 ForwardUtils
            try {
                if (window.Store && window.Store.ForwardUtils) {
                    if (window.Store.ForwardUtils.getMaxRecipients) {
                        window.Store.ForwardUtils.getMaxRecipients = () => targetValue;
                    }
                    if (window.Store.ForwardUtils.MAX_RECIPIENTS !== undefined) {
                        window.Store.ForwardUtils.MAX_RECIPIENTS = targetValue;
                    }
                    successCount++;
                    console.log(`[SharingLimit] ✅ Store.ForwardUtils 已修改`);
                }
            } catch (e) {}
            
            // 🔑 方法8: 定期刷新 (防止 WhatsApp 重置值)
            if (enabled) {
                // 清除之前的定时器
                if (this.intervals.sharingLimit) {
                    clearInterval(this.intervals.sharingLimit);
                }
                
                // 每30秒刷新一次
                this.intervals.sharingLimit = setInterval(() => {
                    try {
                        if (window.WPP && window.WPP.conn && window.WPP.conn.setLimit) {
                            window.WPP.conn.setLimit('maxShare', MAX_FORWARD);
                        }
                        if (window.Store && window.Store.Limits) {
                            window.Store.Limits.MULTICAST_LIMIT_GLOBAL = MAX_FORWARD;
                        }
                        if (window.Store && window.Store.ServerProps) {
                            window.Store.ServerProps.frequentlyForwardedMax = MAX_FORWARD;
                        }
                    } catch (e) {}
                }, 30000);
                
                console.log(`📤 消息分享限制已增加到 ${MAX_FORWARD} (${successCount} 个方法成功)`);
            } else {
                // 禁用时清除定时器
                if (this.intervals.sharingLimit) {
                    clearInterval(this.intervals.sharingLimit);
                    this.intervals.sharingLimit = null;
                }
                console.log(`📤 消息分享限制已恢复为 ${DEFAULT_FORWARD}`);
            }
        },

        /**
         * 未读消息置顶 - 使用验证过的工作逻辑
         * 通过修改聊天的排序时间戳来实现置顶效果
         */
        applyKeepUnreadOnTop(enabled) {
            this.features.keepUnreadOnTop = enabled;
            
            if (enabled) {
                console.log('📬 启用未读消息置顶');
                
                // 保存到 localStorage
                localStorage.setItem('keepUnreadOnTop', 'true');
                
                // 添加视觉高亮样式
                this.addUnreadHighlightStyle();
                
                // 启动定期检查和排序（每2秒）
                if (!this.intervals.unreadSort) {
                    this.intervals.unreadSort = setInterval(() => {
                        this.sortChatsByUnread();
                    }, 2000);
                }
                
                // 立即执行一次排序
                setTimeout(() => this.sortChatsByUnread(), 500);
                
                console.log('📬 未读消息置顶已启用');
            } else {
                console.log('📬 禁用未读消息置顶');
                
                // 移除 localStorage 设置
                localStorage.removeItem('keepUnreadOnTop');
                
                // 停止定期排序
                if (this.intervals.unreadSort) {
                    clearInterval(this.intervals.unreadSort);
                    this.intervals.unreadSort = null;
                }
                
                // 恢复原始时间戳
                this.restoreOriginalTimestamps();
                
                // 移除高亮样式
                this.removeUnreadHighlightStyle();
                
                console.log('📬 未读消息置顶已禁用');
            }
        },
        
        /**
         * 添加未读消息高亮样式
         */
        addUnreadHighlightStyle() {
            const styleId = 'wupe-unread-highlight';
            if (document.getElementById(styleId)) return;
            
            const style = document.createElement('style');
            style.id = styleId;
            style.textContent = `
                /* 未读私聊高亮 - 排除群组 */
                [data-testid="cell-frame-container"]:has([data-testid="icon-unread-count"]):not(:has([data-testid="group"])) {
                    background: linear-gradient(90deg, rgba(0, 168, 132, 0.08) 0%, transparent 100%) !important;
                    border-left: 3px solid #00a884 !important;
                    position: relative;
                }
                
                /* 未读消息数量徽章增强 */
                [data-testid="icon-unread-count"] {
                    background-color: #00a884 !important;
                    font-weight: bold !important;
                    animation: pulse-unread 2s infinite;
                }
                
                @keyframes pulse-unread {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.1); }
                }
                
                /* 置顶标记 */
                .wupe-pinned-unread::before {
                    content: "📌";
                    position: absolute;
                    left: 8px;
                    top: 50%;
                    transform: translateY(-50%);
                    font-size: 12px;
                    z-index: 10;
                }
            `;
            document.head.appendChild(style);
        },
        
        /**
         * 移除未读消息高亮样式
         */
        removeUnreadHighlightStyle() {
            const style = document.getElementById('wupe-unread-highlight');
            if (style) style.remove();
        },
        
        /**
         * 排序聊天列表 - 将未读私聊置顶
         * 使用验证过的工作逻辑
         */
        sortChatsByUnread() {
            if (!this.features.keepUnreadOnTop) return;
            if (!window.Store?.Chat) return;
            
            try {
                const chats = window.Store.Chat.getModelsArray();
                if (!chats?.length) return;
                
                // 获取未读私聊（排除群组和广播）
                const unreadPrivateChats = chats.filter(chat => {
                    const isPrivate = !chat.isGroup && !chat.isBroadcast;
                    const hasUnread = chat.unreadCount > 0;
                    return isPrivate && hasUnread;
                });
                
                if (unreadPrivateChats.length === 0) return;
                
                // 获取当前最大时间戳
                const maxTime = Math.max(...chats.map(c => c.t || 0));
                
                // 按未读数量排序未读聊天
                unreadPrivateChats.sort((a, b) => {
                    // 首先按未读数量降序
                    if (b.unreadCount !== a.unreadCount) {
                        return b.unreadCount - a.unreadCount;
                    }
                    // 然后按时间降序
                    return (b.t || 0) - (a.t || 0);
                });
                
                // 修改时间戳进行置顶
                unreadPrivateChats.forEach((chat, index) => {
                    // 保存原始时间戳（如果还没保存）
                    if (!chat._wupe_originalT) {
                        chat._wupe_originalT = chat.t;
                    }
                    
                    // 设置新的时间戳来置顶
                    const newT = maxTime + 10000 - index;
                    
                    // 只有当时间戳需要更新时才更新
                    if (chat.t !== newT) {
                        chat.t = newT;
                        
                        // 触发模型更新
                        if (chat.trigger) {
                            chat.trigger('change:t');
                            chat.trigger('change');
                        }
                    }
                });
                
                // 触发集合重新排序
                if (window.Store.Chat.sort) {
                    window.Store.Chat.sort();
                }
                if (window.Store.Chat.trigger) {
                    window.Store.Chat.trigger('sort');
                    window.Store.Chat.trigger('change');
                }
                
            } catch (e) {
                console.error('📬 排序未读聊天失败:', e);
            }
        },
        
        /**
         * 恢复原始时间戳
         */
        restoreOriginalTimestamps() {
            try {
                const chats = window.Store.Chat.getModelsArray();
                chats.forEach(chat => {
                    if (chat._wupe_originalT !== undefined) {
                        chat.t = chat._wupe_originalT;
                        delete chat._wupe_originalT;
                        if (chat.trigger) {
                            chat.trigger('change:t');
                            chat.trigger('change');
                        }
                    }
                });
                if (window.Store.Chat.sort) {
                    window.Store.Chat.sort();
                }
                console.log('📬 已恢复原始聊天排序');
            } catch (e) {
                console.error('📬 恢复时间戳失败:', e);
            }
        },
        
        // 注意：我们移除了比较器覆盖和复杂的事件监听器
        // 使用简单可靠的基于时间戳修改的方案
        
        /**
         * 恢复删除的消息 - 增强版
         * 核心思路：在消息到达时立即保存所有消息，当消息被撤回时显示保存的内容
         */
        applyRestoreDeletedMessages(enabled) {
            this.features.restoreDeletedMessages = enabled;
            
            if (enabled) {
                // 初始化消息存储
                if (!window.WUPE_MessageCache) {
                    window.WUPE_MessageCache = new Map();
                }
                if (!window.WUPE_DeletedMessages) {
                    window.WUPE_DeletedMessages = new Map();
                }
                
                // 开始监听所有新消息（在撤回前保存）
                this.startMessageCaching();
                
                // 拦截消息撤回事件
                this.interceptMessageRevoke();
                
                // 监听撤回消息的UI显示
                this.setupRevokedMessageObserver();
                
                // 扫描现有消息并缓存
                this.cacheExistingMessages();
                
                console.log('🔄 恢复删除的消息已启用 - 开始缓存所有消息');
            } else {
                this.features.restoreDeletedMessages = false;
                
                // 停止消息监听
                if (this.observers.msgCache) {
                    // 保留缓存但停止新增
                }
                
                console.log('🔄 恢复删除的消息已禁用');
            }
        },
        
        /**
         * 开始缓存所有新消息
         */
        startMessageCaching() {
            if (this._msgCacheStarted) return;
            
            const self = this;
            
            // 等待 Store 加载
            const setupCaching = () => {
                if (!window.Store || !window.Store.Msg) {
                    setTimeout(setupCaching, 1000);
                    return;
                }
                
                // 监听新消息添加 - 增强版
                if (window.Store.Msg.on) {
                    window.Store.Msg.on('add', (msg) => {
                        // 记录新消息添加
                        console.log('%c 📨 [Store.Msg.add] 新消息添加', 'color: #3498db; font-weight: bold;');
                        console.log('  - 消息ID:', msg?.id?._serialized || msg?.id || '(无ID)');
                        console.log('  - type:', msg?.type);
                        console.log('  - fromMe:', msg?.fromMe);
                        console.log('  - isRevoked:', msg?.isRevoked);
                        console.log('  - body:', msg?.body?.substring(0, 50) || '(无内容)');
                        console.log('  - from:', msg?.from?._serialized || msg?.from || '(未知)');
                        console.log('  - to:', msg?.to?._serialized || msg?.to || '(未知)');
                        
                        if (self.features.restoreDeletedMessages) {
                            self.cacheMessage(msg);
                        }
                    });
                    
                    // 监听消息变化（在撤回前捕获）
                    window.Store.Msg.on('change', (msg) => {
                        if (self.features.restoreDeletedMessages && !msg.isRevoked) {
                            self.cacheMessage(msg);
                        }
                    });
                }
                
                // 拦截消息处理函数
                if (window.Store.MsgLoad && window.Store.MsgLoad.handleNewMsg) {
                    if (!window.Store.MsgLoad._originalHandleNewMsg) {
                        window.Store.MsgLoad._originalHandleNewMsg = window.Store.MsgLoad.handleNewMsg;
                        window.Store.MsgLoad.handleNewMsg = function(msg, ...args) {
                            if (self.features.restoreDeletedMessages) {
                                self.cacheMessage(msg);
                            }
                            return window.Store.MsgLoad._originalHandleNewMsg.call(this, msg, ...args);
                        };
                    }
                }
                
                self._msgCacheStarted = true;
                console.log('📦 消息缓存系统已启动');
            };
            
            setupCaching();
        },
        
        /**
         * 缓存单条消息
         */
        cacheMessage(msg) {
            if (!msg || !msg.id) return;
            
            try {
                const msgId = msg.id._serialized || msg.id.toString();
                
                // 如果消息已被撤回，不缓存
                if (msg.isRevoked) return;
                
                // 获取消息内容
                const body = msg.body || msg.text || msg.caption || '';
                
                // 只缓存有内容的消息
                if (!body && !msg.isMedia) return;
                
                const cachedMsg = {
                    id: msgId,
                    body: body,
                    type: msg.type || 'chat',
                    from: msg.from ? (msg.from._serialized || msg.from.toString()) : '',
                    to: msg.to ? (msg.to._serialized || msg.to.toString()) : '',
                    sender: msg.sender ? (msg.sender._serialized || msg.sender.toString()) : '',
                    timestamp: msg.t || Date.now() / 1000,
                    isMedia: msg.isMedia || false,
                    mediaType: msg.type,
                    caption: msg.caption || '',
                    quotedMsg: msg.quotedMsg ? {
                        body: msg.quotedMsg.body || '',
                        type: msg.quotedMsg.type
                    } : null,
                    cachedAt: Date.now()
                };
                
                window.WUPE_MessageCache.set(msgId, cachedMsg);
                
                // 限制缓存大小（保留最近1000条）
                if (window.WUPE_MessageCache.size > 1000) {
                    const firstKey = window.WUPE_MessageCache.keys().next().value;
                    window.WUPE_MessageCache.delete(firstKey);
                }
            } catch (e) {
                // 静默处理
            }
        },
        
        /**
         * 缓存现有消息
         */
        cacheExistingMessages() {
            if (!window.Store || !window.Store.Msg) {
                setTimeout(() => this.cacheExistingMessages(), 2000);
                return;
            }
            
            try {
                const msgs = window.Store.Msg.getModelsArray ? 
                    window.Store.Msg.getModelsArray() : 
                    (window.Store.Msg.models || []);
                
                let cached = 0;
                msgs.forEach(msg => {
                    if (!msg.isRevoked) {
                        this.cacheMessage(msg);
                        cached++;
                    }
                });
                
                console.log(`📦 已缓存 ${cached} 条现有消息`);
            } catch (e) {
                console.error('缓存现有消息失败:', e);
            }
        },
        
        /**
         * 拦截消息撤回
         */
        interceptMessageRevoke() {
            if (!window.Store) {
                setTimeout(() => this.interceptMessageRevoke(), 1000);
                return;
            }
            
            const self = this;
            console.log('%c 🔧 开始设置消息撤回拦截...', 'color: #9b59b6; font-weight: bold;');
            
            // 方法1: 监听 isRevoked 属性变化 - 增强版
            if (window.Store.Msg && window.Store.Msg.on) {
                window.Store.Msg.on('change:isRevoked', (msg, isRevoked, previousValue) => {
                    console.log('%c 🔴 [change:isRevoked] 撤回状态变化!', 'color: #e74c3c; font-size: 14px; font-weight: bold;');
                    console.log('  - 消息ID:', msg?.id?._serialized || msg?.id || '(无ID)');
                    console.log('  - 新值 isRevoked:', isRevoked);
                    console.log('  - 旧值:', previousValue);
                    console.log('  - fromMe:', msg?.fromMe);
                    console.log('  - type:', msg?.type);
                    
                    self.logRevokeDetected('change:isRevoked', msg);
                    if (msg.isRevoked && self.features.restoreDeletedMessages) {
                        self.handleMessageRevoked(msg);
                    }
                });
                console.log('👂 [方法1] 已设置 change:isRevoked 监听器 (增强版)');
            } else {
                console.log('⚠️ [方法1] Store.Msg.on 不可用');
            }
            
            // 方法2: 监听消息变化事件 - 增强版，记录所有变化
            if (window.Store.Msg && window.Store.Msg.on) {
                window.Store.Msg.on('change', (msg, changes) => {
                    // 记录所有消息变化用于调试
                    console.log('%c 📡 [Store.Msg.change] 消息变化事件', 'color: #2ecc71; font-weight: bold;');
                    console.log('  - 消息ID:', msg?.id?._serialized || msg?.id || '(无ID)');
                    console.log('  - 变化属性:', changes || '(未提供)');
                    console.log('  - isRevoked:', msg?.isRevoked);
                    console.log('  - type:', msg?.type);
                    console.log('  - fromMe:', msg?.fromMe);
                    console.log('  - body:', msg?.body?.substring(0, 50) || '(无内容)');
                    
                    // 检查是否是撤回/删除相关的变化
                    if (msg && msg.isRevoked) {
                        self.logRevokeDetected('change (isRevoked=true)', msg);
                        if (self.features.restoreDeletedMessages) {
                            self.handleMessageRevoked(msg);
                        }
                    }
                });
                console.log('👂 [方法2] 已设置 change 监听器 (增强版)');
            }
            
            // 方法3: 监听消息类型变化 - 增强版
            if (window.Store.Msg && window.Store.Msg.on) {
                window.Store.Msg.on('change:type', (msg, newType, previousType) => {
                    console.log('%c 🔄 [change:type] 消息类型变化!', 'color: #9b59b6; font-weight: bold;');
                    console.log('  - 消息ID:', msg?.id?._serialized || msg?.id || '(无ID)');
                    console.log('  - 新类型:', newType);
                    console.log('  - 旧类型:', previousType);
                    console.log('  - fromMe:', msg?.fromMe);
                    console.log('  - isRevoked:', msg?.isRevoked);
                    
                    if (msg && (msg.type === 'revoked' || msg.isRevoked)) {
                        self.logRevokeDetected('change:type', msg);
                        if (self.features.restoreDeletedMessages) {
                            self.handleMessageRevoked(msg);
                        }
                    }
                });
                console.log('👂 [方法3] 已设置 change:type 监听器 (增强版)');
            }
            
            // 方法4: 拦截撤回处理函数
            if (window.Store.Cmd && window.Store.Cmd.revokeMsgs) {
                if (!window.Store.Cmd._originalRevokeMsgs) {
                    window.Store.Cmd._originalRevokeMsgs = window.Store.Cmd.revokeMsgs;
                    window.Store.Cmd.revokeMsgs = function(msgs, ...args) {
                        self.logRevokeDetected('Store.Cmd.revokeMsgs', msgs);
                        if (self.features.restoreDeletedMessages && msgs) {
                            (Array.isArray(msgs) ? msgs : [msgs]).forEach(msg => self.handleMessageRevoked(msg));
                        }
                        return window.Store.Cmd._originalRevokeMsgs.call(this, msgs, ...args);
                    };
                    console.log('🔗 [方法4] 已拦截 Store.Cmd.revokeMsgs');
                }
            } else {
                console.log('⚠️ [方法4] Store.Cmd.revokeMsgs 不可用');
            }
            
            // 方法5: 监听协议消息 (protobuf revoke)
            if (window.Store.Socket && window.Store.Socket.on) {
                window.Store.Socket.on('revoke', (data) => {
                    self.logRevokeDetected('Socket revoke', data);
                });
                console.log('👂 [方法5] 已设置 Socket revoke 监听器');
            }
            
            // 方法5.1: 监听消息删除事件 (remove)
            if (window.Store.Msg && window.Store.Msg.on) {
                window.Store.Msg.on('remove', (msg) => {
                    console.log('%c 🗑️ [Store.Msg.remove] 消息被移除!', 'color: #c0392b; font-size: 14px; font-weight: bold;');
                    console.log('  - 消息ID:', msg?.id?._serialized || msg?.id || '(无ID)');
                    console.log('  - type:', msg?.type);
                    console.log('  - fromMe:', msg?.fromMe);
                    console.log('  - isRevoked:', msg?.isRevoked);
                    console.log('  - body:', msg?.body?.substring(0, 50) || '(无内容)');
                    self.logRevokeDetected('remove (消息移除)', msg);
                });
                console.log('👂 [方法5.1] 已设置 remove 监听器');
            }
            
            // 方法5.2: 监听消息 ack 状态变化 (可能与删除相关)
            if (window.Store.Msg && window.Store.Msg.on) {
                window.Store.Msg.on('change:ack', (msg, ack, previousAck) => {
                    // ack 值: -1=错误, 0=待发送, 1=已发送, 2=已送达, 3=已读, 4=已播放
                    console.log('%c ✓ [change:ack] 消息确认状态变化', 'color: #27ae60; font-weight: bold;');
                    console.log('  - 消息ID:', msg?.id?._serialized || msg?.id || '(无ID)');
                    console.log('  - 新ack:', ack, '(' + self.getAckDescription(ack) + ')');
                    console.log('  - 旧ack:', previousAck, '(' + self.getAckDescription(previousAck) + ')');
                    console.log('  - fromMe:', msg?.fromMe);
                });
                console.log('👂 [方法5.2] 已设置 change:ack 监听器');
            }
            
            // 方法5.3: 监听所有可能的事件
            if (window.Store.Msg && window.Store.Msg.on) {
                // 监听 before:remove 事件
                window.Store.Msg.on('before:remove', (msg) => {
                    console.log('%c ⚠️ [before:remove] 消息即将被移除!', 'color: #f39c12; font-weight: bold;');
                    console.log('  - 消息ID:', msg?.id?._serialized || msg?.id || '(无ID)');
                    console.log('  - body:', msg?.body?.substring(0, 50) || '(无内容)');
                });
                
                // 监听 destroy 事件
                window.Store.Msg.on('destroy', (msg) => {
                    console.log('%c 💥 [destroy] 消息被销毁!', 'color: #e74c3c; font-weight: bold;');
                    console.log('  - 消息ID:', msg?.id?._serialized || msg?.id || '(无ID)');
                });
                
                console.log('👂 [方法5.3] 已设置 before:remove 和 destroy 监听器');
            }
            
            // 方法6: 定期扫描检测撤回消息
            this.startRevokeScanner();
            
            console.log('%c ✅ 消息撤回拦截设置完成', 'color: #2ecc71; font-weight: bold;');
        },
        
        /**
         * 输出撤回检测日志 - 增强版
         * 详细分析消息类型：发送消息、撤回消息、删除消息等
         */
        logRevokeDetected(source, data) {
            console.log('%c ========================================', 'color: #ff6b6b; font-size: 14px; font-weight: bold;');
            console.log('%c 🚨 检测到消息事件! 来源: ' + source, 'color: #ff6b6b; font-size: 16px; font-weight: bold; background: #fff3f3; padding: 5px;');
            console.log('%c ========================================', 'color: #ff6b6b; font-size: 14px; font-weight: bold;');
            
            // 原始数据
            console.log('📋 原始数据:', data);
            
            if (data) {
                // 分析消息类型
                const msgAnalysis = this.analyzeMessageType(data);
                console.log('%c 📊 消息类型分析:', 'color: #9b59b6; font-weight: bold;');
                console.log('  - 操作类型:', msgAnalysis.actionType);
                console.log('  - 消息类型:', msgAnalysis.messageType);
                console.log('  - 是否撤回:', msgAnalysis.isRevoked);
                console.log('  - 是否删除:', msgAnalysis.isDeleted);
                console.log('  - 是否自己发送:', msgAnalysis.fromMe);
                console.log('  - 发送方向:', msgAnalysis.direction);
                
                if (data.id) {
                    console.log('%c 📋 消息详情:', 'color: #3498db; font-weight: bold;');
                    console.log('  - 消息ID:', data.id._serialized || data.id);
                    console.log('  - isRevoked:', data.isRevoked);
                    console.log('  - type:', data.type);
                    console.log('  - subtype:', data.subtype || '(无)');
                    console.log('  - body:', data.body || '(无内容)');
                    console.log('  - from:', data.from ? (data.from._serialized || data.from) : 'unknown');
                    console.log('  - to:', data.to ? (data.to._serialized || data.to) : 'unknown');
                    console.log('  - fromMe:', data.fromMe);
                    console.log('  - ack:', data.ack);
                    console.log('  - timestamp:', data.t ? new Date(data.t * 1000).toLocaleString() : '(无)');
                    
                    // 额外属性检查
                    console.log('%c 🔍 额外属性检查:', 'color: #e67e22; font-weight: bold;');
                    console.log('  - isMedia:', data.isMedia);
                    console.log('  - isMMS:', data.isMMS);
                    console.log('  - isNotification:', data.isNotification);
                    console.log('  - isGroupMsg:', data.isGroupMsg);
                    console.log('  - isStatusV3:', data.isStatusV3);
                    console.log('  - star:', data.star);
                    console.log('  - broadcast:', data.broadcast);
                    console.log('  - mentionedJidList:', data.mentionedJidList);
                    console.log('  - isForwarded:', data.isForwarded);
                    console.log('  - labels:', data.labels);
                    
                    // 撤回相关属性
                    console.log('%c 🗑️ 撤回/删除相关属性:', 'color: #e74c3c; font-weight: bold;');
                    console.log('  - isRevoked:', data.isRevoked);
                    console.log('  - revokeTimestamp:', data.revokeTimestamp);
                    console.log('  - protocolMessageKey:', data.protocolMessageKey);
                    console.log('  - messageStubType:', data.messageStubType);
                    console.log('  - messageStubParameters:', data.messageStubParameters);
                }
            }
            
            console.log('📦 当前缓存消息数量:', window.WUPE_MessageCache ? window.WUPE_MessageCache.size : 0);
            console.log('🔧 功能状态:', this.features.restoreDeletedMessages ? '已启用' : '未启用');
            console.log('%c ========================================', 'color: #ff6b6b; font-size: 14px; font-weight: bold;');
        },
        
        /**
         * 获取 ack 状态描述
         * @param {number} ack - ack 值
         * @returns {string} 描述
         */
        getAckDescription(ack) {
            const ackMap = {
                '-1': '错误',
                '0': '待发送',
                '1': '已发送到服务器',
                '2': '已送达',
                '3': '已读',
                '4': '已播放'
            };
            return ackMap[String(ack)] || '未知';
        },
        
        /**
         * 分析消息类型
         * @param {Object} msg - 消息对象
         * @returns {Object} 分析结果
         */
        analyzeMessageType(msg) {
            const result = {
                actionType: 'unknown',      // 操作类型: send, revoke, delete, receive
                messageType: 'unknown',     // 消息类型: text, image, video, audio, document, sticker, etc.
                isRevoked: false,           // 是否被撤回
                isDeleted: false,           // 是否被删除
                fromMe: false,              // 是否自己发送
                direction: 'unknown'        // 方向: incoming, outgoing
            };
            
            if (!msg) return result;
            
            // 判断是否自己发送
            result.fromMe = msg.fromMe === true;
            result.direction = result.fromMe ? 'outgoing (发出)' : 'incoming (收到)';
            
            // 判断消息类型
            result.messageType = msg.type || 'unknown';
            if (msg.isMedia) {
                result.messageType = msg.type || 'media';
            }
            
            // 判断是否撤回
            result.isRevoked = msg.isRevoked === true || msg.type === 'revoked';
            
            // 判断操作类型
            if (result.isRevoked) {
                result.actionType = result.fromMe ? 'revoke_sent (撤回自己发送的消息)' : 'revoke_received (对方撤回了消息)';
                result.isDeleted = true;
            } else if (msg.type === 'protocol' && msg.subtype === 'revoke') {
                result.actionType = 'protocol_revoke (协议撤回)';
                result.isDeleted = true;
            } else if (msg.messageStubType) {
                // messageStubType 可以指示各种系统消息类型
                result.actionType = 'stub_message (系统消息): ' + msg.messageStubType;
            } else {
                result.actionType = result.fromMe ? 'send (发送消息)' : 'receive (接收消息)';
            }
            
            return result;
        },
        
        /**
         * 启动撤回消息扫描器 - 定期检测已撤回的消息
         */
        startRevokeScanner() {
            if (this.intervals.revokeScanner) return;
            
            const self = this;
            let lastScannedRevoked = new Set();
            
            this.intervals.revokeScanner = setInterval(() => {
                if (!self.features.restoreDeletedMessages) return;
                if (!window.Store || !window.Store.Msg) return;
                
                try {
                    const msgs = window.Store.Msg.getModelsArray ? 
                        window.Store.Msg.getModelsArray() : 
                        (window.Store.Msg.models || []);
                    
                    msgs.forEach(msg => {
                        if (msg.isRevoked || msg.type === 'revoked') {
                            const msgId = msg.id ? (msg.id._serialized || msg.id.toString()) : null;
                            if (msgId && !lastScannedRevoked.has(msgId)) {
                                lastScannedRevoked.add(msgId);
                                console.log('%c 🔍 [扫描器] 发现撤回消息!', 'color: #e67e22; font-weight: bold;');
                                console.log('消息ID:', msgId);
                                self.handleMessageRevoked(msg);
                            }
                        }
                    });
                    
                    // 限制集合大小
                    if (lastScannedRevoked.size > 500) {
                        const arr = Array.from(lastScannedRevoked);
                        lastScannedRevoked = new Set(arr.slice(-200));
                    }
                } catch (e) {
                    // 静默处理
                }
            }, 3000);
            
            console.log('🔄 [方法6] 已启动撤回消息扫描器 (每3秒)');
        },
        
        /**
         * 处理消息被撤回
         */
        handleMessageRevoked(msg) {
            console.log('%c 📥 handleMessageRevoked 被调用', 'color: #3498db; font-weight: bold;');
            
            if (!msg || !msg.id) {
                console.log('%c ❌ 消息对象无效或没有ID', 'color: #e74c3c;');
                return;
            }
            
            const msgId = msg.id._serialized || msg.id.toString();
            console.log('🔍 正在查找消息ID:', msgId);
            
            // 从缓存中获取原始消息
            const cachedMsg = window.WUPE_MessageCache.get(msgId);
            
            console.log('%c ========== 缓存查找结果 ==========', 'color: #2ecc71; font-weight: bold;');
            if (cachedMsg) {
                console.log('%c ✅ 在缓存中找到原始消息!', 'color: #2ecc71; font-size: 14px; font-weight: bold;');
                console.log('📝 原始内容:', cachedMsg.body);
                console.log('📋 完整缓存数据:', cachedMsg);
                
                if (cachedMsg.body) {
                    // 保存到已删除消息列表
                    cachedMsg.savedAt = Date.now();
                    window.WUPE_DeletedMessages.set(msgId, cachedMsg);
                    console.log('%c 💾 已保存到已删除消息列表', 'color: #2ecc71; font-weight: bold;');
                    console.log('📊 已删除消息列表大小:', window.WUPE_DeletedMessages.size);
                }
            } else {
                console.log('%c ❌ 未在缓存中找到该消息', 'color: #e74c3c; font-size: 14px; font-weight: bold;');
                console.log('💡 可能原因: 消息在功能启用前就已存在，或缓存已被清理');
                console.log('📊 当前缓存大小:', window.WUPE_MessageCache ? window.WUPE_MessageCache.size : 0);
                
                // 输出缓存中的所有消息ID用于调试
                if (window.WUPE_MessageCache && window.WUPE_MessageCache.size > 0) {
                    console.log('📋 缓存中的消息ID列表 (最近10条):');
                    const keys = Array.from(window.WUPE_MessageCache.keys()).slice(-10);
                    keys.forEach(key => console.log('  -', key));
                }
            }
            console.log('%c ====================================', 'color: #2ecc71; font-weight: bold;');
        },
        
        /**
         * 设置撤回消息UI观察器
         */
        setupRevokedMessageObserver() {
            if (this.observers.revokedMsg) return;
            
            const self = this;
            
            const observer = new MutationObserver((mutations) => {
                if (!self.features.restoreDeletedMessages) return;
                
                mutations.forEach((mutation) => {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType !== Node.ELEMENT_NODE) return;
                        
                        // 检测撤回消息提示 - 多种选择器
                        self.findAndRestoreDeletedMessages(node);
                    });
                });
            });
            
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
            
            this.observers.revokedMsg = observer;
            
            // 立即扫描现有的撤回消息
            setTimeout(() => this.scanExistingRevokedMessages(), 2000);
        },
        
        /**
         * 扫描现有的撤回消息
         */
        scanExistingRevokedMessages() {
            if (!this.features.restoreDeletedMessages) return;
            
            // 查找所有撤回消息提示
            const revokedTexts = [
                '此消息已被删除',
                '这条消息已删除',
                'This message was deleted',
                'Esta mensagem foi apagada',
                'Ce message a été supprimé'
            ];
            
            document.querySelectorAll('[data-testid="msg-container"]').forEach(container => {
                const text = container.textContent || '';
                if (revokedTexts.some(t => text.includes(t))) {
                    this.showRestoredMessage(container);
                }
            });
        },
        
        /**
         * 查找并恢复删除的消息
         */
        findAndRestoreDeletedMessages(node) {
            // 撤回消息的各种选择器
            const selectors = [
                '[data-testid="recalled-message"]',
                '[data-icon="recalled"]',
                '[data-testid="msg-revoked"]',
                'span[data-testid="recalled"]'
            ];
            
            // 撤回消息的文本
            const revokedTexts = [
                '此消息已被删除',
                '这条消息已删除', 
                'This message was deleted',
                'Esta mensagem foi apagada',
                'Ce message a été supprimé'
            ];
            
            // 检查选择器匹配
            selectors.forEach(selector => {
                const elements = node.querySelectorAll ? node.querySelectorAll(selector) : [];
                elements.forEach(el => this.showRestoredMessage(el));
                
                // 检查节点本身
                if (node.matches && node.matches(selector)) {
                    this.showRestoredMessage(node);
                }
            });
            
            // 检查文本内容
            const text = node.textContent || '';
            if (revokedTexts.some(t => text.includes(t))) {
                this.showRestoredMessage(node);
            }
        },
        
        /**
         * 显示恢复的消息内容
         */
        showRestoredMessage(element) {
            if (!element || element.dataset.wupeRestored) return;
            element.dataset.wupeRestored = 'true';
            
            // 找到消息容器
            const msgContainer = element.closest('[data-id]') || 
                                 element.closest('[data-testid="msg-container"]') ||
                                 element.closest('.message-in, .message-out');
            
            if (!msgContainer) return;
            
            // 尝试获取消息ID
            const msgId = msgContainer.dataset.id || this.extractMessageId(msgContainer);
            
            let restoredContent = null;
            
            if (msgId && window.WUPE_DeletedMessages.has(msgId)) {
                restoredContent = window.WUPE_DeletedMessages.get(msgId);
            } else {
                // 尝试从最近的删除消息中匹配
                const recentDeleted = Array.from(window.WUPE_DeletedMessages.values())
                    .sort((a, b) => b.savedAt - a.savedAt)[0];
                if (recentDeleted && Date.now() - recentDeleted.savedAt < 60000) {
                    restoredContent = recentDeleted;
                }
            }
            
            if (restoredContent && restoredContent.body) {
                // 创建恢复内容显示
                const restoredDiv = document.createElement('div');
                restoredDiv.className = 'wupe-restored-message';
                restoredDiv.style.cssText = `
                    background: linear-gradient(135deg, rgba(0, 168, 132, 0.15) 0%, rgba(0, 168, 132, 0.05) 100%);
                    border-left: 3px solid #00a884;
                    padding: 8px 12px;
                    margin-top: 6px;
                    border-radius: 6px;
                    font-size: 13px;
                    box-shadow: 0 1px 2px rgba(0,0,0,0.1);
                `;
                restoredDiv.innerHTML = `
                    <div style="color: #00a884; font-weight: 600; margin-bottom: 4px; font-size: 11px;">
                        🔓 原始消息已恢复
                    </div>
                    <div style="color: #111b21; word-break: break-word;">
                        ${this.escapeHtml(restoredContent.body)}
                    </div>
                    ${restoredContent.isMedia ? '<div style="color: #667781; font-size: 11px; margin-top: 4px;">📎 包含媒体文件</div>' : ''}
                `;
                
                // 找到合适的插入位置
                const parent = element.parentElement || msgContainer;
                if (parent && !parent.querySelector('.wupe-restored-message')) {
                    parent.appendChild(restoredDiv);
                    console.log('✅ 已显示恢复的消息');
                }
            } else {
                // 如果没有找到缓存的消息，显示提示
                console.log('⚠️ 未找到该消息的缓存内容，消息ID:', msgId);
            }
        },
        
        /**
         * 从消息容器中提取消息ID
         */
        extractMessageId(container) {
            if (!container) return null;
            
            // 尝试从 data-id 属性获取
            if (container.dataset && container.dataset.id) {
                return container.dataset.id;
            }
            
            // 尝试从父元素获取
            const parent = container.closest('[data-id]');
            if (parent && parent.dataset.id) {
                return parent.dataset.id;
            }
            
            // 尝试从 React 内部属性获取
            try {
                const reactKey = Object.keys(container).find(key => key.startsWith('__reactFiber'));
                if (reactKey) {
                    const fiber = container[reactKey];
                    if (fiber && fiber.memoizedProps && fiber.memoizedProps.id) {
                        return fiber.memoizedProps.id;
                    }
                }
            } catch (e) {}
            
            return null;
        },
        
        /**
         * HTML转义
         */
        escapeHtml(text) {
            if (!text) return '';
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        },

        /**
         * 联系人上线通知 - 完善版
         * 使用独立的 ContactOnlineNotifyManager
         */
        applyContactOnlineNotify(enabled) {
            this.features.contactOnlineNotify = enabled;
            
            // 使用独立的管理器
            if (window.WUPE_ContactOnlineNotify) {
                if (enabled) {
                    window.WUPE_ContactOnlineNotify.enable();
                    console.log('🔔 联系人上线通知已启用 (使用独立管理器)');
                } else {
                    window.WUPE_ContactOnlineNotify.disable();
                    console.log('🔕 联系人上线通知已禁用');
                }
            } else {
                // 降级方案：使用简单的轮询
                if (enabled) {
                    this.startPresenceMonitoring();
                    console.log('🔔 联系人上线通知已启用 (降级方案)');
                } else {
                    this.stopPresenceMonitoring();
                    console.log('🔕 联系人上线通知已禁用');
                }
            }
        },
        
        /**
         * 开始监控联系人在线状态（降级方案）
         */
        startPresenceMonitoring() {
            if (this.intervals.presenceMonitor) return;
            
            // 存储上次的在线状态
            if (!this.lastPresenceState) {
                this.lastPresenceState = new Map();
            }
            
            this.intervals.presenceMonitor = setInterval(() => {
                this.checkPresenceChanges();
            }, 10000); // 10秒检查一次
        },
        
        /**
         * 停止监控联系人在线状态
         */
        stopPresenceMonitoring() {
            if (this.intervals.presenceMonitor) {
                clearInterval(this.intervals.presenceMonitor);
                this.intervals.presenceMonitor = null;
            }
        },
        
        /**
         * 检查在线状态变化（降级方案）
         */
        checkPresenceChanges() {
            if (!this.features.contactOnlineNotify) return;
            if (!window.Store || !window.Store.Contact) return;
            
            try {
                const contacts = window.Store.Contact.getModelsArray ? 
                    window.Store.Contact.getModelsArray() : 
                    (window.Store.Contact.models || []);
                
                contacts.forEach(contact => {
                    if (!contact.isUser || contact.isMe) return;
                    
                    const id = contact.id._serialized || contact.id.toString();
                    const isOnline = contact.isOnline || contact.presence === 'available';
                    const wasOnline = this.lastPresenceState.get(id);
                    
                    if (isOnline && !wasOnline) {
                        // 联系人刚上线
                        this.notifyContactOnline(contact);
                    }
                    
                    this.lastPresenceState.set(id, isOnline);
                });
            } catch (e) {}
        },
        
        /**
         * 发送联系人上线通知（降级方案）
         */
        notifyContactOnline(contact) {
            // 🔴 关键检查：如果功能未启用，直接返回
            if (!this.features.contactOnlineNotify) {
                return;
            }
            
            const name = contact.pushname || contact.name || contact.formattedName || '联系人';
            
            // 发送自定义事件
            window.dispatchEvent(new CustomEvent('WUPE_CONTACT_ONLINE', {
                detail: {
                    id: contact.id._serialized,
                    name: name,
                    timestamp: Date.now()
                }
            }));
            
            // 尝试显示浏览器通知
            if (Notification.permission === 'granted') {
                new Notification('WhatsUp+ 联系人上线', {
                    body: `${name} 已上线`,
                    icon: contact.profilePicThumb || '/img/icon128.png',
                    tag: 'contact-online-' + contact.id._serialized
                });
            }
            
            console.log(`🟢 ${name} 已上线`);
        },
        
        // ==================== 隐私功能 ====================
        
        handleOnlineStatus(enabled) {
            if (!window.Store) {
                setTimeout(() => this.handleOnlineStatus(enabled), 1000);
                return;
            }
            
            if (enabled) {
                // 方法1: Store.Presence
                if (window.Store.Presence) {
                    if (window.Store.Presence.setPresenceAvailable) {
                        if (!window.Store.Presence._originalSetPresenceAvailable) {
                            window.Store.Presence._originalSetPresenceAvailable = window.Store.Presence.setPresenceAvailable;
                        }
                        window.Store.Presence.setPresenceAvailable = () => Promise.resolve();
                    }
                    
                    if (window.Store.Presence.setPresenceUnavailable) {
                        if (!window.Store.Presence._originalSetPresenceUnavailable) {
                            window.Store.Presence._originalSetPresenceUnavailable = window.Store.Presence.setPresenceUnavailable;
                        }
                        window.Store.Presence.setPresenceUnavailable = () => Promise.resolve();
                    }
                }
                
                // 方法2: 拦截 WebSocket
                this.interceptPresenceWebSocket(true);
                
                console.log('🔒 隐藏在线状态已启用');
            } else {
                if (window.Store.Presence) {
                    if (window.Store.Presence._originalSetPresenceAvailable) {
                        window.Store.Presence.setPresenceAvailable = window.Store.Presence._originalSetPresenceAvailable;
                    }
                    if (window.Store.Presence._originalSetPresenceUnavailable) {
                        window.Store.Presence.setPresenceUnavailable = window.Store.Presence._originalSetPresenceUnavailable;
                    }
                }
                this.interceptPresenceWebSocket(false);
                console.log('🔓 隐藏在线状态已禁用');
            }
        },
        
        /**
         * 拦截 WebSocket 在线状态消息
         */
        interceptPresenceWebSocket(enabled) {
            this.features.blockPresence = enabled;
            
            if (enabled && !this._wsIntercepted) {
                const originalSend = WebSocket.prototype.send;
                WebSocket.prototype.send = function(data) {
                    if (FeatureManager.features.blockPresence) {
                        try {
                            const str = typeof data === 'string' ? data : new TextDecoder().decode(data);
                            if (str.includes('presence') || str.includes('available') || str.includes('unavailable')) {
                                console.log('🔒 已阻止在线状态消息');
                                return;
                            }
                        } catch (e) {}
                    }
                    return originalSend.call(this, data);
                };
                this._wsIntercepted = true;
            }
        },
        
        handleTypingStatus(enabled) {
            if (!window.Store) {
                setTimeout(() => this.handleTypingStatus(enabled), 1000);
                return;
            }
            
            if (enabled) {
                // 方法1: ChatState
                if (window.Store.ChatState) {
                    const methods = ['sendChatStateComposing', 'sendChatStatePaused', 'sendChatStateRecording'];
                    methods.forEach(method => {
                        if (window.Store.ChatState[method]) {
                            if (!window.Store.ChatState['_original_' + method]) {
                                window.Store.ChatState['_original_' + method] = window.Store.ChatState[method];
                            }
                            window.Store.ChatState[method] = () => Promise.resolve();
                        }
                    });
                }
                
                console.log('🔒 隐藏正在输入状态已启用');
            } else {
                if (window.Store.ChatState) {
                    const methods = ['sendChatStateComposing', 'sendChatStatePaused', 'sendChatStateRecording'];
                    methods.forEach(method => {
                        if (window.Store.ChatState['_original_' + method]) {
                            window.Store.ChatState[method] = window.Store.ChatState['_original_' + method];
                        }
                    });
                }
                console.log('🔓 隐藏正在输入状态已禁用');
            }
        },
        
        handleReadReceipts(enabled) {
            if (!window.Store) {
                setTimeout(() => this.handleReadReceipts(enabled), 1000);
                return;
            }
            
            if (enabled) {
                // 方法1: ReadSeen
                if (window.Store.ReadSeen) {
                    if (window.Store.ReadSeen.sendSeen) {
                        if (!window.Store.ReadSeen._originalSendSeen) {
                            window.Store.ReadSeen._originalSendSeen = window.Store.ReadSeen.sendSeen;
                        }
                        window.Store.ReadSeen.sendSeen = () => Promise.resolve();
                    }
                    
                    if (window.Store.ReadSeen.markSeen) {
                        if (!window.Store.ReadSeen._originalMarkSeen) {
                            window.Store.ReadSeen._originalMarkSeen = window.Store.ReadSeen.markSeen;
                        }
                        window.Store.ReadSeen.markSeen = () => Promise.resolve();
                    }
                }
                
                // 方法2: Cmd
                if (window.Store.Cmd && window.Store.Cmd.markSeen) {
                    if (!window.Store.Cmd._originalMarkSeen) {
                        window.Store.Cmd._originalMarkSeen = window.Store.Cmd.markSeen;
                    }
                    window.Store.Cmd.markSeen = () => Promise.resolve();
                }
                
                console.log('🔒 已读回执已禁用');
            } else {
                if (window.Store.ReadSeen) {
                    if (window.Store.ReadSeen._originalSendSeen) {
                        window.Store.ReadSeen.sendSeen = window.Store.ReadSeen._originalSendSeen;
                    }
                    if (window.Store.ReadSeen._originalMarkSeen) {
                        window.Store.ReadSeen.markSeen = window.Store.ReadSeen._originalMarkSeen;
                    }
                }
                if (window.Store.Cmd && window.Store.Cmd._originalMarkSeen) {
                    window.Store.Cmd.markSeen = window.Store.Cmd._originalMarkSeen;
                }
                console.log('🔓 已读回执已启用');
            }
            
            // 发送就绪事件
            window.dispatchEvent(new CustomEvent('WUPE_PRIVACY_READY'));
        },
        
        /**
         * 清理资源
         */
        cleanup() {
            // 清理定时器
            Object.values(this.intervals).forEach(interval => {
                if (interval) clearInterval(interval);
            });
            this.intervals = {};
            
            // 清理观察器
            Object.values(this.observers).forEach(observer => {
                if (observer && observer.disconnect) observer.disconnect();
            });
            this.observers = {};
        }
    };
    
    // 初始化
    FeatureManager.init();
    
    // 暴露到全局
    window.WUPE_FeatureManager = FeatureManager;
    
    // 页面卸载时清理
    window.addEventListener('beforeunload', () => {
        FeatureManager.cleanup();
    });
    
})();
