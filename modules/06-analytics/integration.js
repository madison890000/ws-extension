/**
 * WhatsUp+ Analytics Integration
 * 分析模块与主扩展的集成
 */

class AnalyticsIntegration {
    constructor() {
        this.isIntegrated = false;
        this.eventListeners = [];
    }

    /**
     * 集成到主扩展
     */
    async integrate() {
        try {

            // 等待主扩展准备就绪
            await this.waitForMainExtension();

            // 集成到主菜单
            this.integrateToMainMenu();

            // 设置事件监听
            this.setupEventListeners();

            // 集成到消息发送流程
            this.integrateToMessageFlow();

            // 集成到存储系统
            this.integrateToStorage();

            this.isIntegrated = true;

        } catch (error) {
            console.error('❌ Failed to integrate Analytics:', error);
            throw error;
        }
    }

    /**
     * 等待主扩展准备就绪
     */
    async waitForMainExtension() {
        let attempts = 0;
        const maxAttempts = 30;

        while (attempts < maxAttempts) {
            if (window.ExtensionUI && window.ExtensionUI.handleReports) {
                return;
            }
            await new Promise(resolve => setTimeout(resolve, 1000));
            attempts++;
        }

        throw new Error('Main extension not ready after 30 seconds');
    }

    /**
     * 集成到主菜单
     */
    integrateToMainMenu() {
        try {
            // 替换原版的handleReports方法
            if (window.ExtensionUI && typeof window.ExtensionUI.handleReports === 'function') {
                const originalHandler = window.ExtensionUI.handleReports;
                
                window.ExtensionUI.handleReports = () => {
                    console.log('📊 Reports menu clicked - using new Analytics');
                    
                    // 检查Analytics模块是否可用
                    if (window.Analytics && typeof window.Analytics.show === 'function') {
                        window.Analytics.show();
                    } else if (window.AnalyticsModule && window.AnalyticsModule.isInitialized) {
                        window.AnalyticsModule.show();
                    } else {
                        console.warn('⚠️ Analytics module not available, falling back to original');
                        originalHandler();
                    }
                };

            }

            // 也集成到原版的Ie函数
            if (typeof window.Ie === 'function') {
                const originalIe = window.Ie;
                
                window.Ie = () => {
                    console.log('📊 Original Ie function called - redirecting to new Analytics');
                    
                    if (window.Analytics && typeof window.Analytics.show === 'function') {
                        window.Analytics.show();
                    } else {
                        console.warn('⚠️ New Analytics not available, using original');
                        originalIe();
                    }
                };
            }

        } catch (error) {
            console.error('❌ Failed to integrate to main menu:', error);
        }
    }

    /**
     * 设置事件监听
     * ⚠️ 注意：现在消息发送模块使用直接调用recordMessage，不再使用事件触发
     * 这些监听器保留作为备用，但通常不会被触发
     */
    setupEventListeners() {
        // ❌ 已禁用：监听消息发送成功事件 (避免与直接调用重复)
        // 现在MessageBroadcastCore直接调用window.Analytics.recordMessage()
        // 不再需要通过事件监听
        
        console.log('[AnalyticsIntegration] ⚠️ 事件监听已禁用，使用直接调用方式记录消息');
        
        // 保留事件监听器数组，但不添加任何监听器
        // 如果将来需要为其他模块添加事件监听，可以在这里添加
    }

    /**
     * 集成到消息发送流程
     * ⚠️ 已完全禁用：避免重复记录
     */
    integrateToMessageFlow() {
        console.log('[AnalyticsIntegration] ⚠️ 消息流程拦截已完全禁用');
        
        // ❌ 已禁用所有拦截
        // this.interceptMessageSending();     // 不再拦截WUPE/Store发送
        // this.interceptBulkSending();        // 不再拦截批量发送
        // this.interceptScheduledSending();   // 不再拦截定时发送
        //
        // 原因：MessageBroadcastCore已经直接调用recordToAnalytics()
        // 如果启用这些拦截，会导致重复记录
    }

    /**
     * 拦截消息发送
     * ⚠️ 已完全禁用：避免重复记录
     */
    interceptMessageSending() {
        console.log('[AnalyticsIntegration] ⚠️ interceptMessageSending已禁用');
        
        // ❌ 不再拦截 WUPE.wa.sendMessage
        // ❌ 不再拦截 window.Store.SendMessage
        //
        // 这些拦截会导致每条消息被额外记录1-2次
    }

    /**
     * 拦截批量发送
     * ⚠️ 已完全禁用：避免重复记录
     */
    interceptBulkSending() {
        console.log('[AnalyticsIntegration] ⚠️ interceptBulkSending已禁用');
        
        // ❌ 不再拦截 window.rb
        //
        // MessageBroadcastCore已经在每条消息发送成功后
        // 调用recordToAnalytics()，不需要在这里再次记录
    }

    /**
     * 拦截定时发送
     * ⚠️ 已完全禁用：避免重复记录
     */
    interceptScheduledSending() {
        console.log('[AnalyticsIntegration] ⚠️ interceptScheduledSending已禁用');
        
        // ❌ 不再监听 scheduled-message-created 事件
        //
        // 定时消息模块应该在发送成功后直接调用
        // window.Analytics.recordMessage()
    }

    /**
     * 集成到存储系统
     */
    integrateToStorage() {
        try {
            // 监听存储事件
            const storageListener = (event) => {
                if (event.detail && event.detail.msg === 'analytics_data') {
                    // 处理分析数据的存储
                    console.log('📦 Analytics data stored');
                }
            };

            window.addEventListener('SalvaNoBd', storageListener);
            this.eventListeners.push(['SalvaNoBd', storageListener]);


        } catch (error) {
            console.error('❌ Failed to integrate to storage:', error);
        }
    }

    /**
     * 检测消息类型（从参数）
     */
    static detectMessageType(args) {
        if (args.length > 1) {
            const content = args[1];
            if (typeof content === 'object') {
                if (content.type) return content.type;
                if (content.mimetype) {
                    if (content.mimetype.startsWith('image/')) return 'image';
                    if (content.mimetype.startsWith('video/')) return 'video';
                    if (content.mimetype.startsWith('audio/')) return 'audio';
                    return 'document';
                }
                if (content.caption || content.text) return 'texto';
            } else if (typeof content === 'string') {
                return 'texto';
            }
        }
        return 'texto';
    }

    /**
     * 检测WhatsApp消息类型
     */
    static detectWhatsAppMessageType(message) {
        if (message.type) return message.type;
        if (message.body) return 'texto';
        if (message.caption) return 'image'; // 通常带caption的是图片
        return 'texto';
    }

    /**
     * 检测批量消息类型
     */
    static detectBulkMessageType(arquivo, tipodoarquivo) {
        if (arquivo && tipodoarquivo) {
            if (tipodoarquivo.startsWith('image/')) return 'image';
            if (tipodoarquivo.startsWith('video/')) return 'video';
            if (tipodoarquivo.startsWith('audio/')) return 'audio';
            return 'document';
        }
        return 'texto';
    }

    /**
     * 清理集成
     */
    cleanup() {
        try {
            // 移除事件监听器
            this.eventListeners.forEach(([event, listener]) => {
                document.removeEventListener(event, listener);
                window.removeEventListener(event, listener);
            });
            this.eventListeners = [];

            this.isIntegrated = false;
            console.log('🧹 Analytics integration cleaned up');

        } catch (error) {
            console.error('❌ Failed to cleanup integration:', error);
        }
    }

    /**
     * 获取集成状态
     */
    getStatus() {
        return {
            integrated: this.isIntegrated,
            listeners: this.eventListeners.length,
            timestamp: Date.now()
        };
    }
}

// 自动集成
(function() {
    const setupIntegration = async () => {
        try {
            // 等待Analytics模块初始化
            let attempts = 0;
            while (attempts < 30 && (!window.AnalyticsModule || !window.AnalyticsModule.isInitialized)) {
                await new Promise(resolve => setTimeout(resolve, 200));
                attempts++;
            }

            if (window.AnalyticsModule && window.AnalyticsModule.isInitialized) {
                // 创建并执行集成
                const integration = new AnalyticsIntegration();
                await integration.integrate();
                
                // 保存到全局
                window.AnalyticsIntegration = integration;
                
            } else {
                console.warn('⚠️ Analytics module not ready for integration after waiting');
            }

        } catch (error) {
            console.error('❌ Analytics integration auto-setup failed:', error);
        }
    };

    // 延迟执行集成，确保其他模块已加载
    setTimeout(setupIntegration, 2000);
})();

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AnalyticsIntegration;
}

