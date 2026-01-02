/**
 * Send to Non Contact - Main Module
 * 发送消息到非联系人 - 主模块
 * 
 * 这个模块复刻了WhatsUp扩展中的"Send message to non contact"功能
 * 提供了完整的UI界面和核心逻辑实现
 */

if (window.WupeDebug) {
    WupeDebug.log('[SendToNonContact] index.js 开始执行');
}

// 立即注册全局函数（必须在 class 定义之前！）
window.openNonContactDialog = function() {
    if (window.WupeDebug) {
        WupeDebug.log('[openNonContactDialog] 调用');
    }
    
    // 延迟初始化模块
    if (!window._sendToNonContactModule) {
        try {
            if (window.WupeDebug) {
                WupeDebug.log('[openNonContactDialog] 初始化模块...');
            }
            window._sendToNonContactModule = new SendToNonContactModule();
        } catch (error) {
            console.error('[openNonContactDialog] 初始化失败:', error);
            toastr.error('模块初始化失败: ' + error.message);
            return;
        }
    }
    
    // 调用显示方法
    window._sendToNonContactModule.openDialog();
};

if (window.WupeDebug) {
    WupeDebug.log('[SendToNonContact] ✅ openNonContactDialog 已注册');
}

class SendToNonContactModule {
    constructor() {
        this.ui = null;
        this.isInitialized = false;
        this.currentLanguage = typeof getCurrentLanguage === 'function' ? getCurrentLanguage() : 'en';
        
        this.init();
    }

    /**
     * 初始化模块
     */
    init() {
        if (this.isInitialized) {
            return;
        }

        try {
            // 检查依赖项
            if (typeof SendToNonContactUI === 'undefined') {
                throw new Error('SendToNonContactUI class not found');
            }
            
            // 加载样式文件
            this.loadStyles();
            
            // 初始化UI管理器
            this.ui = new SendToNonContactUI();
            
            // 注册到全局
            this.registerGlobal();
            
            this.isInitialized = true;
            if (window.WupeDebug) {
                WupeDebug.log('[SendToNonContact] ✅ 模块初始化完成');
            }
            
        } catch (error) {
            console.error('[SendToNonContact] ❌ 初始化失败:', error);
            throw error; // 向上抛出错误，让调用者知道
        }
    }

    /**
     * 加载样式文件
     */
    loadStyles() {
        const styleId = 'send-to-non-contact-styles';
        
        // 检查样式是否已经加载
        if (document.getElementById(styleId)) {
            return;
        }

        // 创建样式链接
        const link = document.createElement('link');
        link.id = styleId;
        link.rel = 'stylesheet';
        link.type = 'text/css';
        link.href = this.getModulePath() + '/styles.css';
        
        // 添加到页面头部
        document.head.appendChild(link);
    }

    /**
     * 获取模块路径
     */
    getModulePath() {
        // 尝试从当前脚本获取路径
        const scripts = document.querySelectorAll('script[src*="send-to-non-contact"]');
        if (scripts.length > 0) {
            const scriptSrc = scripts[scripts.length - 1].src;
            return scriptSrc.substring(0, scriptSrc.lastIndexOf('/'));
        }
        
        // 备用路径
        return chrome?.runtime?.getURL ? 
            chrome.runtime.getURL('modules/send-to-non-contact') : 
            './modules/send-to-non-contact';
    }

    /**
     * 注册到全局作用域
     */
    registerGlobal() {
        // 注册到window对象
        if (typeof window !== 'undefined') {
            window.SendToNonContactModule = this;
            window.sendToNonContactUI = this.ui;
            
            // 注册快捷方法
            window.openNonContactDialog = () => this.openDialog();
        }
    }

    /**
     * 打开发送消息对话框
     */
    openDialog() {
        if (!this.isInitialized) {
            console.error('[SendToNonContact] Module not initialized');
            return;
        }

        try {
            // 记录使用统计
            this.trackUsage();
            
            // 显示对话框
            this.ui.showDialog();
            
        } catch (error) {
            console.error('[SendToNonContact] Failed to open dialog:', error);
            this.showErrorNotification('Failed to open dialog');
        }
    }

    /**
     * 验证电话号码
     */
    validatePhoneNumber(countryCode, phoneNumber) {
        if (!countryCode || !phoneNumber) {
            return {
                isValid: false,
                error: 'Country code and phone number are required'
            };
        }

        // 移除所有非数字字符
        const cleanNumber = phoneNumber.replace(/\D/g, '');
        
        // 基本验证
        if (cleanNumber.length < 4) {
            return {
                isValid: false,
                error: 'Phone number is too short'
            };
        }

        if (cleanNumber.length > 15) {
            return {
                isValid: false,
                error: 'Phone number is too long'
            };
        }

        // 构造完整号码
        const fullNumber = `${countryCode}${cleanNumber}`;

        return {
            isValid: true,
            phoneNumber: cleanNumber,
            fullNumber: fullNumber,
            formattedNumber: `+${countryCode} ${this.formatPhoneNumber(cleanNumber)}`
        };
    }

    /**
     * 格式化电话号码显示
     */
    formatPhoneNumber(phoneNumber) {
        // 简单的格式化逻辑
        if (phoneNumber.length <= 4) {
            return phoneNumber;
        }
        
        if (phoneNumber.length <= 7) {
            return `${phoneNumber.slice(0, 3)} ${phoneNumber.slice(3)}`;
        }
        
        return `${phoneNumber.slice(0, 3)} ${phoneNumber.slice(3, 6)} ${phoneNumber.slice(6)}`;
    }


    /**
     * 记录使用统计
     */
    trackUsage() {
        try {
            // 记录使用次数
            const usageKey = 'send_to_non_contact_usage';
            const currentCount = parseInt(localStorage.getItem(usageKey) || '0');
            localStorage.setItem(usageKey, (currentCount + 1).toString());
            
            // 记录使用时间
            const lastUsedKey = 'send_to_non_contact_last_used';
            localStorage.setItem(lastUsedKey, Date.now().toString());
            
            if (window.WupeDebug) {
                WupeDebug.log(`[SendToNonContact] Usage tracked: ${currentCount + 1} times`);
            }
            
        } catch (error) {
            console.warn('[SendToNonContact] Failed to track usage:', error);
        }
    }

    /**
     * 获取使用统计
     */
    getUsageStats() {
        try {
            return {
                totalUsage: parseInt(localStorage.getItem('send_to_non_contact_usage') || '0'),
                lastUsed: parseInt(localStorage.getItem('send_to_non_contact_last_used') || '0')
            };
        } catch (error) {
            return { totalUsage: 0, lastUsed: 0 };
        }
    }

    /**
     * 显示错误通知
     */
    showErrorNotification(message) {
        if (typeof toastr !== 'undefined') {
            toastr.error(message);
        } else if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: message,
                timer: 3000
            });
        } else {
            alert(`Error: ${message}`);
        }
    }

    /**
     * 显示成功通知
     */
    showSuccessNotification(message) {
        if (typeof toastr !== 'undefined') {
            toastr.success(message);
        } else if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'success',
                title: 'Success',
                text: message,
                timer: 2000
            });
        } else {
            alert(`Success: ${message}`);
        }
    }

    /**
     * 销毁模块
     */
    destroy() {
        try {
            // 清理UI
            if (this.ui) {
                this.ui.cleanup();
                this.ui = null;
            }
            
            // 移除样式
            const styleElement = document.getElementById('send-to-non-contact-styles');
            if (styleElement) {
                styleElement.remove();
            }
            
            // 清理全局注册
            if (typeof window !== 'undefined') {
                delete window.SendToNonContactModule;
                delete window.openNonContactDialog;
            }
            
            this.isInitialized = false;
            
            if (window.WupeDebug) {
                WupeDebug.log('[SendToNonContact] Module destroyed successfully');
            }
            
        } catch (error) {
            console.error('[SendToNonContact] Failed to destroy module:', error);
        }
    }

    /**
     * 重新初始化模块
     */
    reinitialize() {
        this.destroy();
        setTimeout(() => {
            this.init();
        }, 100);
    }

    /**
     * 获取模块信息
     */
    getModuleInfo() {
        return {
            name: 'Send to Non Contact',
            version: '1.0.0',
            description: 'Send messages to non-contacts by phone number',
            author: 'WhatsUp+ Clone',
            initialized: this.isInitialized,
            language: this.currentLanguage,
            usageStats: this.getUsageStats()
        };
    }
}

// 模块实例（已在文件开头注册函数）

// 与原版WhatsUp完全一致的AbreConversaCom2函数（一比一复刻）
window.AbreConversaCom2 = function(phoneNumber) {
    if (window.WupeDebug) {
        WupeDebug.log('[AbreConversaCom2] Opening WhatsApp with phone:', phoneNumber);
    }
    
    if (phoneNumber) {
        // 与原版WhatsUp完全相同的实现
        const link = document.createElement("a");
        link.setAttribute("href", "whatsapp://send?phone=" + phoneNumber);
        document.body.appendChild(link);
        link.click();
        link.outerHTML = "";
        
        if (window.WupeDebug) {
            WupeDebug.log('[AbreConversaCom2] WhatsApp link clicked:', "whatsapp://send?phone=" + phoneNumber);
        }
    } else {
        console.error('[AbreConversaCom2] No phone number provided');
    }
};

// 全局访问函数已在registerGlobal()中设置

// 暴露类到全局（必须，供懒加载器使用）
if (typeof window !== 'undefined') {
    window.SendToNonContactModule = SendToNonContactModule;
}

// Node.js 环境导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SendToNonContactModule;
}

