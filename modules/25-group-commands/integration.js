/**
 * Group Commands Module - Integration
 */

(function() {
    'use strict';

    class GroupCommandsIntegration {
        constructor() {
            this.ui = null;
            this.core = null;
            this.initialized = false;
        }

        async init() {
            if (this.initialized) return;

            try {

                await this.waitForDependencies();

                this.core = new window.GroupCommandsCore();
                await this.core.init();

                this.ui = new window.GroupCommandsUI();

                this.addMenuItem();

                this.initialized = true;

            } catch (error) {
                console.error('❌ Failed to initialize Group Commands:', error);
            }
        }

        async waitForDependencies() {
            let attempts = 0;
            while (attempts < 50) {
                if (window.GroupCommandsCore && 
                    window.GroupCommandsUI && 
                    window.GroupCommandsStorage &&
                    window.WUPE) {
                    break;
                }
                await new Promise(resolve => setTimeout(resolve, 200));
                attempts++;
            }
        }

        addMenuItem() {
            setTimeout(() => {
                const menu = document.querySelector('#wupe-extension-menu');
                if (!menu || document.querySelector('#groupCommandsMenuItem')) return;

                const locale = window.getGroupCommandsLocale();
                const menuItem = document.createElement('div');
                menuItem.id = 'groupCommandsMenuItem';
                menuItem.className = 'wupe-menu-item';
                menuItem.innerHTML = `
                    <i class="material-icons">sports_esports</i>
                    <span>${locale.menuTitle}</span>
                `;

                menuItem.addEventListener('click', () => this.openConfig());
                menu.appendChild(menuItem);

                console.log('✅ Group Commands menu item added');
            }, 2000);
        }

        openConfig() {
            if (!this.ui) {
                this.ui = new window.GroupCommandsUI();
            }
            this.ui.showModal();
        }

        getAPI() {
            return {
                open: () => this.openConfig(),
                isInitialized: () => this.initialized,
                core: this.core,
                ui: this.ui
            };
        }
    }

    window.groupCommandsIntegration = new GroupCommandsIntegration();
    window.GroupCommandsAPI = window.groupCommandsIntegration.getAPI();


})();

