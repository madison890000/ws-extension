/**
 * 自动化模块与主扩展集成
 * Automation Module Integration with Main Extension
 */

window.AutomationIntegration = {
    // 集成状态
    state: {
        isInitialized: false,
        menuItemAdded: false
    },

    /**
     * 初始化集成
     */
    async init() {
        if (this.state.isInitialized) {
            console.log('AutomationIntegration already initialized');
            return;
        }

        try {
            
            // 等待主扩展准备就绪
            await this._waitForMainExtension();
            
            // 添加菜单项
            this._addMenuItem();
            
            // 监听相关事件
            this._bindEvents();
            
            this.state.isInitialized = true;
        } catch (error) {
            console.error('❌ Failed to initialize AutomationIntegration:', error);
            throw error;
        }
    },

    /**
     * 等待主扩展准备就绪
     */
    async _waitForMainExtension() {
        return new Promise((resolve) => {
            const checkReady = () => {
                // 检查WhatsApp Web是否加载完成
                const sidePanel = document.querySelector('#pane-side');
                const header = document.querySelector('header');
                
                if (sidePanel && header) {
                    resolve();
                } else {
                    setTimeout(checkReady, 500);
                }
            };
            checkReady();
        });
    },

    /**
     * 劫持现有菜单项的处理函数
     */
    _addMenuItem() {
        try {
            // 检查是否已经劫持过
            if (this.state.menuItemAdded) {
                return;
            }

            // 等待主扩展初始化完成
            this._waitForMainExtensionMenu().then(() => {
                this._hijackExistingMenuItem();
            });
            
        } catch (error) {
            console.error('Error hijacking menu item:', error);
            // 延迟重试
            setTimeout(() => this._addMenuItem(), 2000);
        }
    },

    /**
     * 等待主扩展菜单初始化完成
     */
    async _waitForMainExtensionMenu() {
        return new Promise((resolve) => {
            const checkMenu = () => {
                const menuItem = document.getElementById('cria-msgauto');
                
                if (menuItem) {
                    resolve();
                } else {
                    setTimeout(checkMenu, 500);
                }
            };
            checkMenu();
        });
    },

    /**
     * 劫持现有的自动消息菜单项
     */
    _hijackExistingMenuItem() {
        try {
            // 查找现有的 cria-msgauto 菜单项
            const existingMenuItem = document.getElementById('cria-msgauto');
            
            if (!existingMenuItem) {
                console.warn('Existing auto message menu item not found, retrying...');
                setTimeout(() => this._addMenuItem(), 1000);
                return;
            }

            // 劫持现有菜单项的点击事件
            this._hijackClickHandler(existingMenuItem);
            
            this.state.menuItemAdded = true;
            
        } catch (error) {
            console.error('Error hijacking menu item:', error);
            // 延迟重试
            setTimeout(() => this._addMenuItem(), 2000);
        }
    },

    /**
     * 劫持点击处理函数
     */
    _hijackClickHandler(menuItem) {
        // 移除现有的点击事件监听器
        const newMenuItem = menuItem.cloneNode(true);
        menuItem.parentNode.replaceChild(newMenuItem, menuItem);
        
        // 添加我们的点击处理函数
        newMenuItem.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this._handleSendMessageClick();
        });

        // 同时劫持主扩展的处理函数
        if (window.WhatsUpMainExtension && window.WhatsUpMainExtension.handleAutoMessage) {
            window.WhatsUpMainExtension.handleAutoMessage = () => {
                this._handleSendMessageClick();
            };
        }
    },


    /**
     * 获取菜单文本
     */
    _getMenuText(key, lang) {
        const texts = {
            msgauto: {
                en: "Send automatic message",
                fr: "Envoyer message automatique",
                es: "Enviar mensaje automático", 
                pt: "Mensagens automáticas"
            }
        };
        
        return texts[key] ? (texts[key][lang] || texts[key].en) : key;
    },

    /**
     * 绑定事件
     */
    _bindEvents() {
        // 事件处理已经在劫持函数中完成，这里不需要额外的事件监听器

        // 监听WhatsApp Web的导航变化
        this._observePageChanges();
    },

    /**
     * 处理发送自动消息点击
     */
    async _handleSendMessageClick() {
        try {
            // 确保UI模块已加载
            if (!window.AutomationUI) {
                await this._loadUIModule();
            }

            // 显示自动消息发送界面
            await window.AutomationUI.showAutomaticMessageDialog();
            
        } catch (error) {
            console.error('Error handling send message click:', error);
            this._showNotification('error', 'Failed to open automatic message dialog');
        }
    },


    /**
     * 加载UI模块
     */
    async _loadUIModule() {
        if (window.AutomationUI && window.AutomationUI.state.isInitialized) {
            return;
        }

        // 确保依赖模块已加载
        const modules = [
            'AutomationLocales',
            'AutomationCore', 
            'AutomationUI'
        ];

        for (const module of modules) {
            if (!window[module]) {
                throw new Error(`${module} not loaded`);
            }
            
            if (window[module].init && !window[module].state?.isInitialized) {
                await window[module].init();
            }
        }
    },

    /**
     * 监听页面变化
     */
    _observePageChanges() {
        // 监听DOM变化，以防WhatsApp Web重新加载
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'childList') {
                    // 检查菜单是否还存在
                    if (!document.getElementById('cria-msgauto') && 
                        document.getElementById('whatsup-dropdown-menu')) {
                        this.state.menuItemAdded = false;
                        // 延迟重新劫持菜单
                        setTimeout(() => this._addMenuItem(), 1000);
                    }
                }
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    },

    /**
     * 显示通知
     */
    _showNotification(type, message) {
        if (window.toastr) {
            window.toastr[type](message);
        } else if (window.Swal) {
            window.Swal.fire({
                title: type === 'error' ? 'Error' : 'Info',
                text: message,
                icon: type === 'error' ? 'error' : 'info',
                confirmButtonColor: '#3051d3'
            });
        } else {
            console.log(`[${type.toUpperCase()}] ${message}`);
        }
    },

    /**
     * 检查扩展权限
     */
    _checkPermissions() {
        // 检查是否在WhatsApp Web页面
        if (!window.location.href.includes('web.whatsapp.com')) {
            console.warn('Not on WhatsApp Web, automation features disabled');
            return false;
        }

        return true;
    },

    /**
     * 销毁集成
     */
    destroy() {
        // 恢复原始的菜单项处理函数
        if (window.WhatsUpMainExtension && window.WhatsUpMainExtension.handleAutoMessage) {
            // 恢复原始的处理函数（如果有备份的话）
            window.WhatsUpMainExtension.handleAutoMessage = function() {
                console.log('Send automatic message');
                this.showNotification('自动消息', '发送自动消息功能');
            };
        }

        // 重置状态
        this.state.isInitialized = false;
        this.state.menuItemAdded = false;
        
        console.log('AutomationIntegration destroyed');
    }
};
