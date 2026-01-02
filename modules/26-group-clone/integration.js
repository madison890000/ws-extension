/**
 * Group Clone Module - Integration
 */

(function() {
    'use strict';

    class GroupCloneIntegration {
        constructor() {
            this.ui = null;
            this.core = null;
            this.initialized = false;
        }

        async init() {
            if (this.initialized) return;

            try {

                await this.waitForDependencies();

                this.core = new window.GroupCloneCore();
                await this.core.init();

                this.ui = new window.GroupCloneUI();

                this.addMenuItem();

                this.initialized = true;

            } catch (error) {
                console.error('❌ Failed to initialize Group Clone:', error);
            }
        }

        async waitForDependencies() {
            let attempts = 0;
            while (attempts < 50) {
                if (window.GroupCloneCore && 
                    window.GroupCloneUI && 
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
                if (!menu || document.querySelector('#groupCloneMenuItem')) return;

                const locale = window.getGroupCloneLocale();
                const menuItem = document.createElement('div');
                menuItem.id = 'groupCloneMenuItem';
                menuItem.className = 'wupe-menu-item';
                menuItem.innerHTML = `
                    <i class="material-icons">content_copy</i>
                    <span>${locale.menuTitle}</span>
                `;

                menuItem.addEventListener('click', () => this.openModal());
                menu.appendChild(menuItem);

                console.log('✅ Group Clone menu item added');
            }, 2000);
        }

        openModal() {
            if (!this.ui) {
                this.ui = new window.GroupCloneUI();
            }
            this.ui.showModal();
        }

        getAPI() {
            return {
                open: () => this.openModal(),
                isInitialized: () => this.initialized,
                core: this.core,
                ui: this.ui
            };
        }
    }

    window.groupCloneIntegration = new GroupCloneIntegration();
    window.GroupCloneAPI = window.groupCloneIntegration.getAPI();


})();

