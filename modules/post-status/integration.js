/**
 * Post Status Module - WhatsApp Web Integration
 * 与WhatsApp Web的集成逻辑
 */

class PostStatusIntegration {
    constructor() {
        this.isIntegrated = false;
        this.menuButton = null;
        this.currentLanguage = getCurrentLanguage();
    }

    /**
     * 初始化集成
     */
    init() {
        if (this.isIntegrated) return;

        this.waitForWhatsAppReady(() => {
            this.addToWhatsUpDropdown();
            this.addMenuButton();
            this.setupEventListeners();
            this.isIntegrated = true;
        });
    }

    /**
     * 等待WhatsApp Web准备就绪
     */
    waitForWhatsAppReady(callback) {
        const checkReady = () => {
            // 检查WhatsApp Web是否已加载
            const sidePanel = document.querySelector('#side');
            const headerPanel = document.querySelector('header');
            
            if (sidePanel && headerPanel) {
                callback();
                return;
            }

            // 继续等待
            setTimeout(checkReady, 1000);
        };

        checkReady();
    }

    /**
     * 添加到 WhatsUp+ 下拉菜单
     */
    addToWhatsUpDropdown() {
        // 等待 WhatsUp+ 菜单创建完成
        const checkWhatsUpMenu = () => {
            const whatsupMenu = document.getElementById('whatsup-dropdown-menu');
            if (whatsupMenu) {
                this.addToWhatsUpMenu(whatsupMenu);
                return true;
            }
            return false;
        };

        // 如果菜单已存在，直接添加
        if (checkWhatsUpMenu()) {
            return;
        }

        // 否则等待菜单创建
        let attempts = 0;
        const maxAttempts = 20;
        
        const checkInterval = setInterval(() => {
            attempts++;
            
            if (checkWhatsUpMenu()) {
                clearInterval(checkInterval);
            } else if (attempts >= maxAttempts) {
                console.warn('WhatsUp+ dropdown menu not found after 20 seconds');
                clearInterval(checkInterval);
                // 创建独立按钮作为后备方案
                this.addMenuButton();
            }
        }, 1000);
    }

    /**
     * 添加到 WhatsUp+ 菜单
     */
    addToWhatsUpMenu(menuContainer) {
        // 检查是否已存在
        if (menuContainer.querySelector('#cria-status')) {
            return;
        }

        // 查找插入位置 - 在 "privacidade" 之后
        const privacyItem = menuContainer.querySelector('#privacidade');
        const insertAfter = privacyItem || menuContainer.children[2]; // 第3个位置

        // 创建菜单项
        const menuItem = document.createElement('a');
        menuItem.className = 'dropdown-item text-dark';
        menuItem.id = 'cria-status';
        menuItem.href = '#';

        // 创建图标
        const icon = document.createElement('i');
        icon.className = 'mdi mdi-medal mr-1 pr-2';

        // 创建文本
        const textNode = document.createTextNode(getPostStatusText('postarstatus'));

        // 创建 "New" 徽章
        const badge = document.createElement('div');
        badge.className = 'badge badge-success ml-2';
        badge.style.backgroundColor = '#9c6aff';
        badge.textContent = 'New!';

        // 组装菜单项
        menuItem.appendChild(icon);
        menuItem.appendChild(textNode);
        menuItem.appendChild(badge);

        // 添加点击事件
        menuItem.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.openPostStatus();
        });

        // 插入到指定位置
        if (insertAfter && insertAfter.nextSibling) {
            menuContainer.insertBefore(menuItem, insertAfter.nextSibling);
        } else {
            menuContainer.appendChild(menuItem);
        }

        console.log('✅ Post Status added to WhatsUp+ dropdown menu');
    }

    /**
     * 添加菜单按钮（独立按钮作为后备方案）
     */
    addMenuButton() {
        // 查找菜单容器
        const menuContainer = this.findMenuContainer();
        if (!menuContainer) {
            // 静默处理，不产生警告（菜单位置可能因 WhatsApp 更新而变化）
            if (window.WupeDebug) {
                WupeDebug.log('[PostStatus] Menu container not found, using independent button');
            }
            this.createIndependentButton();
            return;
        }

        // 创建菜单项
        this.createMenuItem(menuContainer);
    }

    /**
     * 查找菜单容器（改进版，静默处理）
     */
    findMenuContainer() {
        // 基本检查：WhatsApp 是否加载
        if (!document.querySelector('#app') || !document.querySelector('#pane-side')) {
            return null; // WhatsApp 还未加载完成
        }
        
        // 尝试找到合适的位置放置菜单
        const containerCandidates = [
            '#pane-side header',  // 侧边栏顶部
            'header[data-testid="chatlist-header"]',  // 聊天列表头部
            '#side header',  // 侧边栏任意头部
            '#app > div > div',  // App 主容器
        ];
        
        for (const selector of containerCandidates) {
            const element = document.querySelector(selector);
            if (element) {
                // 直接返回找到的容器，让 createMenuItem 处理具体创建
                return element;
            }
        }

        // 静默返回null，避免产生警告
        return null;
    }

    /**
     * 创建独立按钮
     */
    createIndependentButton() {
        const header = document.querySelector('#side header') || 
                      document.querySelector('header[data-testid="chatlist-header"]');
        
        if (!header) return false;
        
        // 检查是否已存在
        if (header.querySelector('.post-status-button')) return true;
        
        const button = document.createElement('button');
        button.className = 'post-status-button';
        button.setAttribute('aria-label', 'Post Status');
        button.setAttribute('title', 'Post Status - 发布状态');
        button.style.cssText = `
            background: none;
            border: none;
            padding: 8px;
            margin: 0 4px;
            cursor: pointer;
            border-radius: 50%;
            color: var(--icon, #8696a0);
            transition: all 0.2s ease;
            display: flex;
            align-items: center;
            justify-content: center;
        `;
        
        button.innerHTML = `
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/>
                <path d="M12 6c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm0 10c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z"/>
                <circle cx="12" cy="12" r="2"/>
            </svg>
        `;
        
        button.addEventListener('mouseenter', () => {
            button.style.backgroundColor = 'var(--background-default-hover, rgba(255,255,255,0.1))';
        });
        
        button.addEventListener('mouseleave', () => {
            button.style.backgroundColor = 'transparent';
        });
        
        button.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.openPostStatus();
        });
        
        // 添加到header的按钮组
        const buttonGroup = header.querySelector('[role="button"]')?.parentNode;
        if (buttonGroup) {
            buttonGroup.appendChild(button);
        } else {
            header.appendChild(button);
        }
        
        console.log('✅ Post Status independent button created');
        return true;
    }

    /**
     * 如果需要则创建菜单
     */
    createMenuIfNeeded() {
        // 这个方法现在主要用于后备方案
        return this.createIndependentButton();
    }

    /**
     * 创建菜单项
     */
    createMenuItem(menuContainer) {
        // 检查是否已存在
        if (menuContainer.querySelector('#post-status-menu-item')) {
            return;
        }

        const menuItem = document.createElement('a');
        menuItem.id = 'post-status-menu-item';
        menuItem.className = 'dropdown-item text-dark';
        menuItem.href = '#';
        menuItem.innerHTML = `
            <i class="mdi mdi-medal mr-1 pr-2"></i>
            ${getPostStatusText('postarstatus')}
            <div class="badge badge-success ml-2" style="background-color:#9c6aff; font-size: 0.7rem; padding: 2px 6px;">
                New
            </div>
        `;

        // 添加点击事件
        menuItem.addEventListener('click', (e) => {
            e.preventDefault();
            this.openPostStatus();
        });

        // 添加到菜单
        menuContainer.appendChild(menuItem);

        // 保存引用
        this.menuButton = menuItem;

        console.log('Post Status menu item added');
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 监听菜单按钮点击
        document.addEventListener('click', (e) => {
            // 处理自定义菜单按钮
            if (e.target.closest('.post-status-menu-button')) {
                e.preventDefault();
                this.toggleCustomMenu();
            }
            
            // 点击其他地方关闭菜单
            if (!e.target.closest('.post-status-menu-wrapper')) {
                this.closeCustomMenu();
            }
        });

        // 监听键盘快捷键
        document.addEventListener('keydown', (e) => {
            // Ctrl+Shift+S 打开Post Status
            if (e.ctrlKey && e.shiftKey && e.key === 'S') {
                e.preventDefault();
                this.openPostStatus();
            }
        });

        // 监听WhatsApp状态变化
        this.observeWhatsAppChanges();
    }

    /**
     * 切换自定义菜单
     */
    toggleCustomMenu() {
        const menu = document.querySelector('.post-status-dropdown-menu');
        if (!menu) return;

        if (menu.style.display === 'none' || !menu.style.display) {
            this.showCustomMenu();
        } else {
            this.closeCustomMenu();
        }
    }

    /**
     * 显示自定义菜单
     */
    showCustomMenu() {
        const menu = document.querySelector('.post-status-dropdown-menu');
        if (!menu) return;

        // 清空并重新填充菜单
        menu.innerHTML = '';
        this.populateCustomMenu(menu);
        
        menu.style.display = 'block';
        
        // 添加动画效果
        menu.style.opacity = '0';
        menu.style.transform = 'translateY(-10px)';
        
        requestAnimationFrame(() => {
            menu.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
            menu.style.opacity = '1';
            menu.style.transform = 'translateY(0)';
        });
    }

    /**
     * 填充自定义菜单
     */
    populateCustomMenu(menu) {
        const menuItems = [
            {
                id: 'post-status',
                icon: 'mdi-medal',
                text: getPostStatusText('postarstatus'),
                badge: 'New',
                badgeColor: '#9c6aff',
                action: () => this.openPostStatus()
            }
        ];

        menuItems.forEach(item => {
            const menuItem = document.createElement('a');
            menuItem.className = 'dropdown-item';
            menuItem.href = '#';
            menuItem.style.cssText = `
                display: flex;
                align-items: center;
                padding: 8px 16px;
                color: var(--primary, #eee);
                text-decoration: none;
                transition: background-color 0.2s ease;
            `;
            
            menuItem.innerHTML = `
                <i class="mdi ${item.icon}" style="margin-right: 8px; font-size: 16px;"></i>
                <span style="flex: 1;">${item.text}</span>
                ${item.badge ? `<span style="background: ${item.badgeColor}; color: white; padding: 2px 6px; border-radius: 10px; font-size: 0.7rem;">${item.badge}</span>` : ''}
            `;

            menuItem.addEventListener('mouseenter', () => {
                menuItem.style.backgroundColor = 'var(--background-default-hover, #2a2f39)';
            });

            menuItem.addEventListener('mouseleave', () => {
                menuItem.style.backgroundColor = 'transparent';
            });

            menuItem.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeCustomMenu();
                item.action();
            });

            menu.appendChild(menuItem);
        });
    }

    /**
     * 关闭自定义菜单
     */
    closeCustomMenu() {
        const menu = document.querySelector('.post-status-dropdown-menu');
        if (!menu || menu.style.display === 'none') return;

        menu.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
        menu.style.opacity = '0';
        menu.style.transform = 'translateY(-10px)';

        setTimeout(() => {
            menu.style.display = 'none';
        }, 200);
    }

    /**
     * 打开Post Status功能
     */
    openPostStatus() {
        console.log('Opening Post Status...');
        
        // 确保UI已初始化
        if (typeof window.postStatusUI !== 'undefined') {
            window.postStatusUI.show();
        } else {
            console.error('Post Status UI not available');
            this.showError('功能暂时不可用，请刷新页面后重试');
        }

        // 跟踪事件
        this.trackEvent('Open-Post-Status');
    }

    /**
     * 监听WhatsApp变化
     */
    observeWhatsAppChanges() {
        // 监听DOM变化，确保菜单始终存在
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                // 检查是否有新的header元素
                if (mutation.type === 'childList') {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType === Node.ELEMENT_NODE && 
                            (node.matches('header') || node.querySelector('header'))) {
                            // 延迟重新添加菜单按钮
                            setTimeout(() => {
                                if (!document.querySelector('#post-status-menu-item')) {
                                    this.addMenuButton();
                                }
                            }, 1000);
                        }
                    });
                }
            });
        });

        // 开始观察
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        // 保存observer引用以便后续清理
        this.domObserver = observer;
    }

    /**
     * 检查WhatsApp Web状态
     */
    checkWhatsAppStatus() {
        return {
            isReady: typeof WUPE !== 'undefined',
            hasStatusAPI: typeof WUPE !== 'undefined' && !!WUPE.status,
            hasChatAPI: typeof WUPE !== 'undefined' && !!WUPE.chat,
            isLoggedIn: document.querySelector('#side') !== null
        };
    }

    /**
     * 显示错误消息
     */
    showError(message) {
        if (typeof toastr !== 'undefined') {
            toastr.error(message);
        } else if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'error',
                title: '错误',
                text: message
            });
        } else {
            alert(message);
        }
    }

    /**
     * 显示成功消息
     */
    showSuccess(message) {
        if (typeof toastr !== 'undefined') {
            toastr.success(message);
        } else if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'success',
                title: '成功',
                text: message,
                timer: 2000
            });
        } else {
            alert(message);
        }
    }

    /**
     * 跟踪事件
     */
    trackEvent(eventName, data = {}) {
        console.log('Post Status Integration Event:', eventName, data);
        
        // 发送自定义事件
        if (typeof window !== 'undefined') {
            const customEvent = new CustomEvent('postStatusIntegrationEvent', {
                detail: {
                    event: eventName,
                    data: data,
                    timestamp: Date.now()
                }
            });
            window.dispatchEvent(customEvent);
        }
    }

    /**
     * 获取集成状态
     */
    getStatus() {
        return {
            isIntegrated: this.isIntegrated,
            menuButtonExists: !!this.menuButton,
            whatsappStatus: this.checkWhatsAppStatus(),
            language: this.currentLanguage
        };
    }

    /**
     * 销毁集成
     */
    destroy() {
        // 移除菜单按钮
        if (this.menuButton) {
            this.menuButton.remove();
            this.menuButton = null;
        }

        // 移除自定义菜单
        const customMenu = document.querySelector('.post-status-menu-wrapper');
        if (customMenu) {
            customMenu.remove();
        }

        // 停止DOM观察
        if (this.domObserver) {
            this.domObserver.disconnect();
            this.domObserver = null;
        }

        this.isIntegrated = false;
        console.log('Post Status integration destroyed');
    }
}

// 创建全局实例
if (typeof window !== 'undefined') {
    window.postStatusIntegration = new PostStatusIntegration();
}
