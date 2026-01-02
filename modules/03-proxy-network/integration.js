/**
 * 代理网络模块 - 集成到WhatsApp Web
 */

(function() {
    'use strict';

    window.ProxyNetworkIntegration = {
        /**
         * 初始化集成
         */
        init: function() {
            console.log("代理网络集成初始化");
            
            // 等待WhatsApp Web加载完成
            this.waitForWhatsApp(() => {
                this.injectUI();
            });
        },
        
        /**
         * 等待WhatsApp Web加载
         */
        waitForWhatsApp: function(callback) {
            const checkInterval = setInterval(() => {
                const sidePane = document.querySelector('#pane-side, [data-testid="chat-list"]');
                if (sidePane) {
                    clearInterval(checkInterval);
                    setTimeout(callback, 1000);
                }
            }, 500);
        },
        
        /**
         * 注入UI元素
         */
        injectUI: function() {
            // 添加菜单项（如果存在扩展菜单）
            this.addToExtensionMenu();
            
            // 监听快捷键
            this.setupHotkeys();
        },
        
        /**
         * 添加到扩展菜单
         */
        addToExtensionMenu: function() {
            // 不在这里添加菜单项，因为mainscript.js已经有了
            // 这里只需要监听现有菜单项的点击事件
            console.log("代理网络模块集成完成，菜单项已由mainscript.js处理");
        },
        
        /**
         * 设置快捷键
         */
        setupHotkeys: function() {
            document.addEventListener('keydown', (e) => {
                // Ctrl/Cmd + Shift + P = 打开代理设置
                if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'P') {
                    e.preventDefault();
                    this.openProxyModal();
                }
            });
        },
        
        /**
         * 打开代理模态框
         */
        openProxyModal: function() {
            window.ProxyNetworkUI.showModal();
        },
        
        /**
         * 在页面上显示代理状态指示器
         */
        addStatusIndicator: function() {
            const indicator = document.createElement('div');
            indicator.id = 'proxyStatusIndicator';
            indicator.className = 'proxy-status-indicator';
            indicator.innerHTML = `
                <div class="proxy-status-dot"></div>
                <span class="proxy-status-text">Direct</span>
            `;
            
            indicator.addEventListener('click', () => {
                this.openProxyModal();
            });
            
            document.body.appendChild(indicator);
            
            // 监听代理状态更新
            window.addEventListener('proxyNetworkUpdate', (e) => {
                this.updateStatusIndicator(e.detail);
            });
        },
        
        /**
         * 更新状态指示器
         */
        updateStatusIndicator: function(status) {
            const indicator = document.getElementById('proxyStatusIndicator');
            if (!indicator) return;
            
            const dot = indicator.querySelector('.proxy-status-dot');
            const text = indicator.querySelector('.proxy-status-text');
            
            if (status.isConnected) {
                dot.className = 'proxy-status-dot active';
                text.textContent = `Proxy: ${status.currentProxy || 'Connected'}`;
            } else {
                dot.className = 'proxy-status-dot';
                text.textContent = 'Direct';
            }
        }
    };

    // 模块加载完成
    console.log("✅ 代理网络集成模块已加载");
})();

