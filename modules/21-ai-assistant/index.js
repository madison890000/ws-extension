/**
 * A.I. Assistant Module - Main Entry
 * 主入口文件
 */

const AIAssistant = {
    initialized: false,

    /**
     * 初始化模块
     */
    async init() {
        if (this.initialized) {
            return;
        }

        try {

            // 加载必要的模块
            await this.loadModules();

            // 初始化UI
            AIAssistantUI.init();

            // 初始化WhatsApp集成
            AIAssistantIntegration.init();

            // 初始化设备管理
            if (typeof AIAssistantDevice !== 'undefined') {
                AIAssistantDevice.init();
            }

            try {
                const license = await AIAssistantCore.checkLicense();
            } catch (error) {
            }

            this.initialized = true;

            // 触发初始化完成事件
            window.dispatchEvent(new CustomEvent('aiAssistantInitialized', {
                detail: { success: true }
            }));

        } catch (error) {
            console.error('Failed to initialize AI Assistant:', error);
            
            // 触发初始化失败事件
            window.dispatchEvent(new CustomEvent('aiAssistantInitialized', {
                detail: { success: false, error: error.message }
            }));
        }
    },

    /**
     * 加载必要的模块
     * 注意：所有模块已在manifest.json中预加载，此方法仅用于验证
     */
    async loadModules() {
        // 验证必需的模块是否已加载
        const requiredModules = {
            'AIAssistantLocales': 'locales.js',
            'AIAssistantStorage': 'storage.js',
            'AIAssistantCore': 'core.js',
            'AIAssistantUI': 'ui.js',
            'AIAssistantIntegration': 'integration.js',
            'AIAssistantVoice': 'voice.js',
            'AIAssistantDevice': 'device.js',
            'AIAssistantAPI': 'api.js'
        };

        const missing = [];
        for (const [moduleName, fileName] of Object.entries(requiredModules)) {
            if (typeof window[moduleName] === 'undefined') {
                missing.push(fileName);
                console.warn(`[AI Assistant] Module ${moduleName} not loaded from ${fileName}`);
            }
        }

        if (missing.length > 0) {
            throw new Error(`Missing required modules: ${missing.join(', ')}`);
        }

        console.log('[AI Assistant] All required modules loaded successfully');
    },

    /**
     * 动态加载脚本
     */
    loadScript(src) {
        return new Promise((resolve, reject) => {
            if (document.querySelector(`script[src*="${src}"]`)) {
                resolve();
                return;
            }

            const script = document.createElement('script');
            script.src = chrome.runtime.getURL(src);
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    },

    /**
     * 打开AI助手界面
     */
    open() {
        AIAssistantUI.open();
    },

    /**
     * 获取模块状态
     */
    async getStatus() {
        const enabled = await AIAssistantStorage.isEnabled();
        const stats = await AIAssistantStorage.getStats();
        const trainingStats = await AIAssistantCore.getTrainingStats();

        return {
            initialized: this.initialized,
            enabled,
            stats,
            trainingStats
        };
    },

    /**
     * 启用/禁用AI助手
     */
    async setEnabled(enabled) {
        return await AIAssistantStorage.setEnabled(enabled);
    },

    /**
     * 处理消息（供外部调用）
     */
    async processMessage(message, chatId) {
        return await AIAssistantCore.processMessage(message, chatId);
    },

    /**
     * 清理模块
     */
    cleanup() {
        AIAssistantIntegration.cleanup();
        this.initialized = false;
        console.log('AI Assistant module cleaned up');
    }
};

// 自动初始化（如果在content script环境中）
if (typeof window !== 'undefined' && window.location.href.includes('web.whatsapp.com')) {
    // 等待DOM加载完成
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            AIAssistant.init();
        });
    } else {
        AIAssistant.init();
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIAssistant;
}

// 全局导出
if (typeof window !== 'undefined') {
    window.AIAssistant = AIAssistant;
}


