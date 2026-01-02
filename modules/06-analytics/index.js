/**
 * WhatsUp+ Analytics Module Entry Point
 * 分析模块主入口文件
 */

class AnalyticsModule {
    constructor() {
        this.isInitialized = false;
        this.core = null;
        this.ui = null;
        this.version = '1.0.0';
    }

    /**
     * 初始化分析模块
     */
    async init() {
        try {

            // 等待核心模块加载
            if (!window.AnalyticsCore) {
                await this.loadCore();
            }

            // 等待UI模块加载
            if (!window.AnalyticsUI) {
                await this.loadUI();
            }

            // 初始化核心模块
            this.core = await window.AnalyticsCore.init();
            this.ui = window.AnalyticsUI;

            // 注册到全局
            this.registerGlobal();

            // 设置消息拦截
            this.setupMessageInterception();

            this.isInitialized = true;

            return this;

        } catch (error) {
            console.error('❌ Failed to initialize Analytics Module:', error);
            throw error;
        }
    }

    /**
     * 加载核心模块 (已通过manifest预加载)
     */
    async loadCore() {
        // 等待核心模块可用
        let attempts = 0;
        while (attempts < 20 && !window.AnalyticsCore) {
            await new Promise(resolve => setTimeout(resolve, 100));
            attempts++;
        }
        
        if (!window.AnalyticsCore) {
            throw new Error('AnalyticsCore not available after waiting');
        }
        
        return Promise.resolve();
    }

    /**
     * 加载UI模块 (已通过manifest预加载)
     */
    async loadUI() {
        // 等待UI模块可用
        let attempts = 0;
        while (attempts < 20 && !window.AnalyticsUI) {
            await new Promise(resolve => setTimeout(resolve, 100));
            attempts++;
        }
        
        if (!window.AnalyticsUI) {
            throw new Error('AnalyticsUI not available after waiting');
        }
        
        return Promise.resolve();
    }

    /**
     * 注册到全局
     */
    registerGlobal() {
        // 注册全局方法
        window.Analytics = {
            show: (forceShow = false) => this.show(forceShow),
            hide: () => this.hide(),
            recordMessage: (data) => this.recordMessage(data),
            getStats: () => this.getStats(),
            exportData: () => this.exportData(),
            clearData: () => this.clearData(),
            isInitialized: () => this.isInitialized,
            getInfo: () => this.getInfo(),
            // 开发者方法
            forceShow: () => this.show(true),
            dev: {
                show: () => this.show(true),
                checkPermissions: () => this.core ? this.core.checkPermissions() : false,
                getCore: () => this.core
            }
        };

        // 兼容原版调用
        window.Ie = () => this.show();

    }

    /**
     * 设置消息拦截
     */
    setupMessageInterception() {
        try {
            // 拦截消息发送事件
            this.interceptMessageSending();

            // 监听自定义事件
            this.listenToCustomEvents();


        } catch (error) {
            console.error('❌ Failed to setup message interception:', error);
        }
    }

    /**
     * 拦截消息发送
     * ⚠️ 已禁用：避免重复记录
     * 现在消息发送模块直接调用 recordMessage，不需要拦截
     */
    interceptMessageSending() {
        console.log('[Analytics] ⚠️ 消息拦截已禁用，使用直接调用方式');
        
        // ❌ 已禁用 WUPE.wa.sendMessage 拦截
        // ❌ 已禁用 whatsup-message-sent 事件监听
        // 
        // 原因：MessageBroadcastCore.recordToAnalytics() 已经直接调用
        // window.Analytics.recordMessage()，不需要通过拦截或事件
        // 
        // 如果启用拦截，会导致消息被记录多次
    }

    /**
     * 监听自定义事件
     * ⚠️ 已禁用：避免重复记录
     */
    listenToCustomEvents() {
        console.log('[Analytics] ⚠️ 自定义事件监听已禁用');
        
        // ❌ 已禁用 message-sent-success 事件监听
        // ❌ 已禁用 bulk-send-complete 事件监听
        //
        // 原因：MessageBroadcastCore 已经在发送成功后直接调用
        // this.recordToAnalytics()，不需要通过事件通知
        //
        // 如果启用事件监听，会导致每条消息被记录多次
    }

    /**
     * 从参数记录消息
     */
    recordMessageFromArgs(args) {
        try {
            if (args.length > 0) {
                const messageData = {
                    to: args[0] || '',
                    type: this.detectMessageType(args),
                    method: 'direct',
                    scheduled: false
                };
                this.recordMessage(messageData);
            }
        } catch (error) {
            console.warn('⚠️ Failed to record message from args:', error);
        }
    }

    /**
     * 检测消息类型
     */
    detectMessageType(args) {
        // 简单的类型检测逻辑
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
            }
        }
        return 'texto';
    }

    /**
     * 显示分析界面
     */
    show(forceShow = false) {
        if (!this.isInitialized) {
            console.warn('⚠️ Analytics module not initialized');
            return;
        }

        try {
            this.core.show(forceShow);
        } catch (error) {
            console.error('❌ Failed to show analytics:', error);
        }
    }

    /**
     * 隐藏分析界面
     */
    hide() {
        if (!this.isInitialized) return;

        try {
            this.core.hide();
        } catch (error) {
            console.error('❌ Failed to hide analytics:', error);
        }
    }

    /**
     * 记录消息
     */
    recordMessage(data) {
        if (!this.isInitialized) return;

        try {
            return this.core.recordMessage(data);
        } catch (error) {
            console.error('❌ Failed to record message:', error);
        }
    }

    /**
     * 获取统计数据
     */
    getStats() {
        if (!this.isInitialized) return {};

        try {
            return this.core.getStats();
        } catch (error) {
            console.error('❌ Failed to get stats:', error);
            return {};
        }
    }

    /**
     * 导出数据
     */
    exportData() {
        if (!this.isInitialized) return;

        try {
            this.core.exportData();
        } catch (error) {
            console.error('❌ Failed to export data:', error);
        }
    }

    /**
     * 清空数据
     */
    clearData() {
        if (!this.isInitialized) return;

        try {
            this.core.clearData();
        } catch (error) {
            console.error('❌ Failed to clear data:', error);
        }
    }

    /**
     * 获取模块信息
     */
    getInfo() {
        return {
            name: 'Analytics Module',
            version: this.version,
            initialized: this.isInitialized,
            core: this.core ? this.core.getInfo() : null
        };
    }

    /**
     * 销毁模块
     */
    destroy() {
        try {
            // 隐藏界面
            this.hide();

            // 清理全局注册
            if (window.Analytics) {
                delete window.Analytics;
            }
            if (window.Ie) {
                delete window.Ie;
            }

            // 移除事件监听器
            document.removeEventListener('whatsup-message-sent', this.recordMessage);
            document.removeEventListener('message-sent-success', this.recordMessage);
            document.removeEventListener('bulk-send-complete', this.recordMessage);

            this.isInitialized = false;
            this.core = null;
            this.ui = null;

            console.log('🗑️ Analytics module destroyed');

        } catch (error) {
            console.error('❌ Failed to destroy analytics module:', error);
        }
    }
}

// 自动初始化
(function() {
    // 等待DOM准备后初始化
    const initializeWhenReady = async () => {
        try {
            // 等待一段时间确保其他模块加载完成
            await new Promise(resolve => setTimeout(resolve, 1500));

            // 创建并初始化模块
            const analyticsModule = new AnalyticsModule();
            await analyticsModule.init();

            // 保存到全局
            window.AnalyticsModule = analyticsModule;
            
            // ⚠️ 注意：不要覆盖window.Analytics，它已经在registerGlobal()中正确设置了
            // registerGlobal()已经暴露了完整的API: show, recordMessage, getStats等
            
            console.log('[Analytics] ✅ Analytics模块初始化完成');
            console.log('[Analytics] 📊 可用方法:', Object.keys(window.Analytics || {}));

        } catch (error) {
            console.error('❌ Analytics Module auto-initialization failed:', error);
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeWhenReady);
    } else {
        // DOM已准备好，延迟一点执行
        setTimeout(initializeWhenReady, 100);
    }
})();

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AnalyticsModule;
}

