/**
 * Platform Indicator - 显示联系人使用的平台类型
 * 复刻WhatsAppNew的whatsup-plataform-conversation功能
 */

class PlatformIndicator {
    constructor() {
        this.currentHeader = null;
        this.platformCache = new Map();
        this.isChecking = false;
    }

    // 检测平台图标
    async checkAndShowPlatform() {
        if (this.isChecking) {
            return;
        }
        
        try {
            this.isChecking = true;
            console.log('[Platform Indicator] 开始检测聊天平台...');
            
            // 移除旧图标
            this.removePlatformIndicator();
            
            // 获取当前聊天
            const activeChat = await this.getActiveChat();
            if (!activeChat || !activeChat.id || activeChat.isGroup) {
                console.log('[Platform Indicator] 无效聊天或群组，跳过');
                return;
            }
            
            const chatId = activeChat.id._serialized || activeChat.id;
            
            // 检查缓存
            if (this.platformCache.has(chatId)) {
                const platform = this.platformCache.get(chatId);
                console.log(`[Platform Indicator] 使用缓存平台: ${platform}`);
                this.showPlatformIndicator(platform);
                return;
            }
            
            // 获取最后一条非本人消息
            const lastMessage = await this.getLastNonSelfMessage(activeChat);
            if (!lastMessage) {
                console.log('[Platform Indicator] 未找到有效消息');
                return;
            }
            
            // 检测平台
            const platform = this.detectPlatform(lastMessage.id.id);
            if (platform && platform !== 'unknown') {
                console.log(`[Platform Indicator] 检测到平台: ${platform}`);
                this.platformCache.set(chatId, platform);
                this.showPlatformIndicator(platform);
            }
            
        } catch (error) {
            console.log('[Platform Indicator] 检测错误:', error);
        } finally {
            this.isChecking = false;
        }
    }
    
    // 使用MutationObserver监听聊天切换（参考Quick Messages）
    initHeaderObserver() {
        const headerObserver = new MutationObserver(() => {
            try {
                // 查找header元素
                const headerEl = document.querySelector('#main header');
                
                if (!headerEl) {
                    return;
                }
                
                // 如果是新的header（新聊天）
                if (headerEl !== this.currentHeader) {
                    console.log('[Platform Indicator] 检测到新聊天');
                    this.currentHeader = headerEl;
                    
                    // 延迟检测，确保聊天数据加载完成
                    setTimeout(() => {
                        this.checkAndShowPlatform();
                    }, 800);
                }
                
            } catch (error) {
                console.log('[Platform Indicator] Observer错误:', error);
            }
        });
        
        // 开始观察#main的变化
        const mainEl = document.querySelector('#main');
        if (mainEl) {
            headerObserver.observe(mainEl, {
                childList: true,
                subtree: true
            });
            console.log('[Platform Indicator] Header Observer已启动');
        }
    }
    
    // 初始化
    init() {
        console.log('[Platform Indicator] 开始初始化...');
        
        // 延迟启动，确保页面加载完成
        setTimeout(() => {
            this.initHeaderObserver();
        }, 1000);
    }

    async getActiveChat() {
        return new Promise((resolve) => {
            let attempts = 0;
            const maxAttempts = 3;
            
            const tryGetActiveChat = () => {
                attempts++;
                
                // 使用消息传递机制获取当前活跃聊天
                window.postMessage({
                    type: 'PLATFORM_INDICATOR_GET_ACTIVE_CHAT',
                    source: 'whatsup-tool-content',
                    attempt: attempts
                }, '*');

                const messageHandler = (event) => {
                    if (event.data?.type === 'PLATFORM_INDICATOR_ACTIVE_CHAT_RESPONSE' &&
                        event.data?.source === 'whatsup-tool-inject') {
                        window.removeEventListener('message', messageHandler);
                        
                        if (event.data.data) {
                            resolve(event.data.data);
                        } else if (attempts < maxAttempts) {
                            // 重试机制
                            setTimeout(tryGetActiveChat, 1000);
                        } else {
                            resolve(null);
                        }
                    }
                };

                window.addEventListener('message', messageHandler);

                // 超时处理 - 根据尝试次数调整超时时间
                const timeout = 2000 + (attempts * 1000);
                setTimeout(() => {
                    window.removeEventListener('message', messageHandler);
                    if (attempts < maxAttempts) {
                        tryGetActiveChat();
                    } else {
                        console.log('⚠️ [Platform Indicator] 获取活跃聊天超时，已达到最大重试次数');
                        resolve(null);
                    }
                }, timeout);
            };

            tryGetActiveChat();
        });
    }

    async getLastNonSelfMessage(chat) {
        return new Promise((resolve) => {
            window.postMessage({
                type: 'PLATFORM_INDICATOR_GET_LAST_MESSAGE',
                source: 'whatsup-tool-content',
                data: { chatId: chat.id._serialized || chat.id }
            }, '*');

            const messageHandler = (event) => {
                if (event.data?.type === 'PLATFORM_INDICATOR_LAST_MESSAGE_RESPONSE' &&
                    event.data?.source === 'whatsup-tool-inject') {
                    window.removeEventListener('message', messageHandler);
                    resolve(event.data.data);
                }
            };

            window.addEventListener('message', messageHandler);

            setTimeout(() => {
                window.removeEventListener('message', messageHandler);
                resolve(null);
            }, 3000);
        });
    }

    isMyself(contactId) {
        const userId = contactId.user || contactId._serialized?.split('@')[0];
        // 这里需要通过桥接获取当前用户ID，暂时使用简单判断
        return false;
    }

    /**
     * 检测平台类型 - 复刻WhatsAppNew的Rg函数逻辑
     * @param {string} messageId 消息ID
     * @returns {string} 平台类型: android, iphone, web, desktop, unknown
     */
    detectPlatform(messageId) {
        if (!messageId) return 'unknown';

        // 复刻原版的正则表达式逻辑
        if (/^3A.{18}$/.test(messageId) || /^5E.{18}$/.test(messageId)) {
            return 'iphone';
        }
        
        if (/^3E.{20}$/.test(messageId)) {
            return 'web';
        }
        
        if (/^(.{21}|.{32})$/.test(messageId)) {
            return 'android';
        }
        
        if (/^.{18}$/.test(messageId)) {
            return 'desktop';
        }

        return 'unknown';
    }

    showPlatformIndicator(platform) {
        try {
            console.log(`🔍 [Platform Indicator] 开始显示${platform}平台图标`);
            
            // 检查是否已存在图标
            const existingIcon = document.getElementById('whatsup-plataform-conversation');
            if (existingIcon) {
                console.log('✅ [Platform Indicator] 图标已存在，移除旧图标');
                existingIcon.remove();
            }

            // 使用更精确的选择器查找插入位置（在线状态附近）
            let titleContainer = this.findTitleContainer();
            
            if (!titleContainer) {
                console.log('⚠️ [Platform Indicator] 未找到合适的标题容器');
                return false;
            }

            console.log('✅ [Platform Indicator] 找到标题容器:', titleContainer);

            const platformConfig = this.getPlatformConfig(platform);
            if (!platformConfig) {
                console.log('⚠️ [Platform Indicator] 未找到平台配置:', platform);
                return false;
            }

            // 创建平台图标元素 - 完全复刻原版的HTML结构和样式
            const iconElement = document.createElement('img');
            iconElement.className = 'rounded-circle tooltipinfo3 ml-2';
            iconElement.id = 'whatsup-plataform-conversation';
            iconElement.draggable = false;
            iconElement.title = `连接via ${platformConfig.title}`;
            iconElement.style.cssText = platformConfig.style;
            iconElement.src = platformConfig.iconUrl;

            // 图标加载事件处理
            iconElement.onerror = () => {
                console.log('⚠️ [Platform Indicator] 图标加载失败:', platformConfig.iconUrl);
            };

            iconElement.onload = () => {
                console.log(`✅ [Platform Indicator] ${platform}图标加载成功`);
            };

            // 安全插入DOM
            try {
                titleContainer.appendChild(iconElement);
                
                // 添加鼠标悬停效果
                this.addTooltipEffect(iconElement);
                
                console.log(`✅ [Platform Indicator] 成功显示${platform}平台图标`);
                return true;
                
            } catch (appendError) {
                console.log('⚠️ [Platform Indicator] DOM插入失败:', appendError);
                return false;
            }

        } catch (error) {
            console.log('⚠️ [Platform Indicator] 显示平台图标时出错:', error);
            return false;
        }
    }

    findTitleContainer() {
        // 简单查找标题容器，使用最常见的选择器
        const selectors = [
            '#main header [data-testid="conversation-header"] span[dir="auto"]:first-child',
            '#main header span[dir="auto"]:first-child',
            '#main header span:first-child'
        ];
        
        for (const selector of selectors) {
            try {
                const element = document.querySelector(selector);
                if (element && element.offsetParent !== null) {
                    return element;
                }
            } catch (error) {
                continue;
            }
        }
        
        return null;
    }

    getPlatformConfig(platform) {
        const modulePath = this.getModulePath();
        
        const configs = {
            android: {
                title: 'Android',
                iconUrl: `${modulePath}/icons/android.png`,
                style: 'height: 25px; width: 25px; margin-bottom: -6px;'
            },
            iphone: {
                title: 'iPhone',
                iconUrl: `${modulePath}/icons/iphone.png`,
                style: 'height: 25px; width: 25px; margin-bottom: -6px;'
            },
            web: {
                title: 'WhatsApp Web',
                iconUrl: `${modulePath}/icons/web.png`,
                style: 'height: 21px; width: 21px; margin-bottom: -6px;'
            },
            desktop: {
                title: 'WhatsApp Desktop',
                iconUrl: `${modulePath}/icons/web.png`,
                style: 'height: 21px; width: 21px; margin-bottom: -6px;'
            }
        };

        return configs[platform];
    }

    getModulePath() {
        // 获取扩展ID和模块路径
        const extensionId = this.getExtensionId();
        return `chrome-extension://${extensionId}/modules/platform-indicator`;
    }

    getExtensionId() {
        // 尝试从已知位置获取扩展ID
        const scripts = document.querySelectorAll('script[src*="chrome-extension://"]');
        for (let script of scripts) {
            const match = script.src.match(/chrome-extension:\/\/([a-z]{32})\//);
            if (match) {
                return match[1];
            }
        }
        
        // 尝试从WhatsUp-Tool的已知扩展ID获取
        if (window.WhatsUpTool && window.WhatsUpTool.extensionId) {
            return window.WhatsUpTool.extensionId;
        }
        
        // 回退到默认ID（应该从WhatsUp-Tool配置中获取）
        return 'lpbkofhnclhhlaibcklkgaonbbmhjeco';
    }

    addTooltipEffect(element) {
        let timeout;
        
        element.addEventListener('mouseenter', () => {
            timeout = setTimeout(() => {
                element.style.opacity = '0.8';
            }, 100);
        });

        element.addEventListener('mouseleave', () => {
            clearTimeout(timeout);
            element.style.opacity = '1';
        });
    }

    removePlatformIndicator() {
        const existingIcon = document.getElementById('whatsup-plataform-conversation');
        if (existingIcon) {
            existingIcon.remove();
        }
    }

    init() {
        // 初始化逻辑
    }
}
