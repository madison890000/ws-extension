/**
 * Send to Non Contact - Integration Script
 * 集成脚本 - 用于将模块集成到WhatsUp-Clone主应用中
 */

class SendToNonContactIntegration {
    constructor() {
        this.isIntegrated = false;
        this.menuItemId = 'send-to-non-contact-menu';
        this.moduleInstance = null;
        
        this.init();
    }

    /**
     * 初始化集成
     */
    async init() {
        try {
            // 等待页面和依赖加载完成
            await this.waitForDependencies();
            
            // 加载模块
            await this.loadModule();
            
            // 集成到主应用菜单
            this.integrateToMainMenu();
            
            // 设置快捷键
            this.setupKeyboardShortcuts();
            
            // 监听页面变化
            this.observePageChanges();
            
            this.isIntegrated = true;
            console.log('[SendToNonContact Integration] Successfully integrated to main app');
            
        } catch (error) {
            console.error('[SendToNonContact Integration] Failed to integrate:', error);
        }
    }

    /**
     * 等待依赖加载完成
     */
    waitForDependencies() {
        return new Promise((resolve) => {
            const checkDependencies = () => {
                // 检查必要的依赖是否已加载
                const hasJQuery = typeof $ !== 'undefined';
                const hasSwal = typeof Swal !== 'undefined';
                const hasWhatsAppWeb = document.querySelector('#app') !== null;
                
                if (hasJQuery && hasSwal && hasWhatsAppWeb) {
                    resolve();
                } else {
                    setTimeout(checkDependencies, 500);
                }
            };
            
            checkDependencies();
        });
    }

    /**
     * 加载模块
     */
    async loadModule() {
        // 如果模块已经加载，直接使用
        if (window.SendToNonContactModule) {
            this.moduleInstance = window.SendToNonContactModule;
            return;
        }

        // 动态加载模块文件
        const moduleFiles = [
            'locales.js',
            'countries.js', 
            'ui.js',
            'index.js'
        ];

        const basePath = this.getModulePath();
        
        for (const file of moduleFiles) {
            await this.loadScript(`${basePath}/${file}`);
        }
        
        // 等待模块初始化
        await this.waitForModule();
        
        this.moduleInstance = window.SendToNonContactModule;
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
     * 动态加载脚本
     */
    loadScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    /**
     * 等待模块加载完成
     */
    waitForModule() {
        return new Promise((resolve) => {
            const checkModule = () => {
                if (window.SendToNonContactModule && window.openNonContactDialog) {
                    resolve();
                } else {
                    setTimeout(checkModule, 100);
                }
            };
            
            checkModule();
        });
    }

    /**
     * 集成到主应用菜单
     */
    integrateToMainMenu() {
        // 方法1: 集成到现有的扩展菜单
        this.integrateToExtensionMenu();
        
        // 方法2: 创建独立的菜单项
        this.createStandaloneMenuItem();
        
        // 方法3: 添加到聊天界面的快捷按钮
        this.addChatShortcut();
    }

    /**
     * 集成到扩展菜单
     */
    integrateToExtensionMenu() {
        // 查找现有的扩展菜单
        const extensionMenu = document.querySelector('.dropdown-menu, [role="menu"]');
        
        if (extensionMenu) {
            // 创建菜单项
            const menuItem = this.createMenuItem();
            extensionMenu.appendChild(menuItem);
            
            console.log('[SendToNonContact Integration] Added to extension menu');
        } else {
            // 如果找不到现有菜单，监听菜单创建
            this.observeMenuCreation();
        }
    }

    /**
     * 创建菜单项
     */
    createMenuItem() {
        const currentLang = getCurrentLanguage();
        const texts = SendToNonContactLocales[currentLang];
        
        const menuItem = document.createElement('a');
        menuItem.id = this.menuItemId;
        menuItem.className = 'dropdown-item text-dark';
        menuItem.href = '#';
        menuItem.innerHTML = `
            <i class="mdi mdi-contact-phone-outline mr-1 pr-2"></i>
            ${texts.title}
        `;
        
        menuItem.addEventListener('click', (e) => {
            e.preventDefault();
            this.openDialog();
        });
        
        return menuItem;
    }

    /**
     * 创建独立菜单项
     */
    createStandaloneMenuItem() {
        // 在WhatsApp Web的头部区域添加按钮
        const header = document.querySelector('header[data-testid="chatlist-header"]') || 
                      document.querySelector('header') ||
                      document.querySelector('[data-testid="chatlist-header"]');
        
        if (header) {
            const button = document.createElement('button');
            button.id = 'send-to-non-contact-btn';
            button.className = 'send-to-non-contact-header-btn';
            button.title = getLocalizedText('title');
            button.innerHTML = '<i class="mdi mdi-contact-phone-outline"></i>';
            
            // 添加样式
            button.style.cssText = `
                background: transparent;
                border: none;
                color: #54656f;
                font-size: 20px;
                padding: 8px;
                border-radius: 50%;
                cursor: pointer;
                transition: all 0.2s ease;
                margin: 0 5px;
            `;
            
            button.addEventListener('mouseenter', () => {
                button.style.backgroundColor = '#f0f2f5';
            });
            
            button.addEventListener('mouseleave', () => {
                button.style.backgroundColor = 'transparent';
            });
            
            button.addEventListener('click', () => {
                this.openDialog();
            });
            
            // 插入到合适的位置
            const searchButton = header.querySelector('[data-testid="search"]') || 
                                header.querySelector('[title*="search"]') ||
                                header.querySelector('button');
            
            if (searchButton) {
                searchButton.parentNode.insertBefore(button, searchButton);
            } else {
                header.appendChild(button);
            }
            
            console.log('[SendToNonContact Integration] Added standalone menu item');
        }
    }

    /**
     * 添加聊天快捷方式
     */
    addChatShortcut() {
        // 在聊天列表上方添加快捷按钮
        const chatList = document.querySelector('[data-testid="chat-list"]') ||
                        document.querySelector('#pane-side');
        
        if (chatList) {
            const shortcut = document.createElement('div');
            shortcut.className = 'send-to-non-contact-shortcut';
            shortcut.innerHTML = `
                <div style="
                    padding: 10px 20px;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    cursor: pointer;
                    border-radius: 8px;
                    margin: 10px;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    transition: all 0.3s ease;
                    box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
                " onmouseover="this.style.transform='translateY(-2px)'" onmouseout="this.style.transform='translateY(0)'">
                    <i class="mdi mdi-contact-phone-outline" style="font-size: 18px;"></i>
                    <span style="font-weight: 500;">${getLocalizedText('title')}</span>
                </div>
            `;
            
            shortcut.addEventListener('click', () => {
                this.openDialog();
            });
            
            chatList.prepend(shortcut);
            
            console.log('[SendToNonContact Integration] Added chat shortcut');
        }
    }

    /**
     * 监听菜单创建
     */
    observeMenuCreation() {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        const menu = node.querySelector('.dropdown-menu, [role="menu"]') || 
                                    (node.classList && node.classList.contains('dropdown-menu')) ? node : null;
                        
                        if (menu && !document.getElementById(this.menuItemId)) {
                            const menuItem = this.createMenuItem();
                            menu.appendChild(menuItem);
                            console.log('[SendToNonContact Integration] Added to dynamically created menu');
                        }
                    }
                });
            });
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    /**
     * 设置键盘快捷键
     */
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl + Shift + N (或 Cmd + Shift + N on Mac)
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'N') {
                e.preventDefault();
                this.openDialog();
            }
        });
        
        console.log('[SendToNonContact Integration] Keyboard shortcut registered: Ctrl+Shift+N');
    }

    /**
     * 监听页面变化
     */
    observePageChanges() {
        // 监听路由变化
        let currentUrl = location.href;
        
        const observer = new MutationObserver(() => {
            if (location.href !== currentUrl) {
                currentUrl = location.href;
                
                // 页面变化时重新集成
                setTimeout(() => {
                    this.reintegrate();
                }, 1000);
            }
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    /**
     * 重新集成
     */
    reintegrate() {
        // 检查集成元素是否还存在
        const existingButton = document.getElementById('send-to-non-contact-btn');
        const existingMenuItem = document.getElementById(this.menuItemId);
        
        if (!existingButton) {
            this.createStandaloneMenuItem();
        }
        
        if (!existingMenuItem) {
            this.integrateToExtensionMenu();
        }
    }

    /**
     * 打开对话框
     */
    openDialog() {
        if (this.moduleInstance && typeof this.moduleInstance.openDialog === 'function') {
            this.moduleInstance.openDialog();
        } else if (typeof window.openNonContactDialog === 'function') {
            window.openNonContactDialog();
        } else {
            console.error('[SendToNonContact Integration] Module not available');
            
            // 显示错误提示
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    icon: 'error',
                    title: 'Module Error',
                    text: 'Send to Non Contact module is not available',
                    timer: 3000
                });
            }
        }
    }

    /**
     * 获取集成状态
     */
    getIntegrationStatus() {
        return {
            isIntegrated: this.isIntegrated,
            hasModule: !!this.moduleInstance,
            hasMenuItem: !!document.getElementById(this.menuItemId),
            hasStandaloneButton: !!document.getElementById('send-to-non-contact-btn'),
            hasShortcut: !!document.querySelector('.send-to-non-contact-shortcut')
        };
    }

    /**
     * 移除集成
     */
    removeIntegration() {
        // 移除菜单项
        const menuItem = document.getElementById(this.menuItemId);
        if (menuItem) {
            menuItem.remove();
        }
        
        // 移除独立按钮
        const button = document.getElementById('send-to-non-contact-btn');
        if (button) {
            button.remove();
        }
        
        // 移除快捷方式
        const shortcut = document.querySelector('.send-to-non-contact-shortcut');
        if (shortcut) {
            shortcut.remove();
        }
        
        this.isIntegrated = false;
        console.log('[SendToNonContact Integration] Integration removed');
    }
}

// 自动初始化集成
let sendToNonContactIntegration = null;

// 等待DOM加载完成后初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        sendToNonContactIntegration = new SendToNonContactIntegration();
    });
} else {
    sendToNonContactIntegration = new SendToNonContactIntegration();
}

// 导出集成类
if (typeof window !== 'undefined') {
    window.SendToNonContactIntegration = SendToNonContactIntegration;
}
