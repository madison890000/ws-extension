/**
 * Webhook Integration Module - Integration
 * Webhook集成模块 - 系统集成
 */

(function() {
    'use strict';

    class WebhookIntegration {
        constructor() {
            this.ui = null;
            this.core = null;
            this.initialized = false;
        }

        /**
         * Initialize module
         */
        async init() {
            if (this.initialized) {
                console.log('⚠️ Webhook Integration already initialized');
                return;
            }

            try {

                // Wait for dependencies
                await this.waitForDependencies();

                // Initialize core
                this.core = new window.WebhookCore();
                await this.core.init();

                // Initialize UI
                this.ui = new window.WebhookUI();

                // Add menu item
                this.addMenuItem();

                // Setup API endpoints from background
                this.setupBackgroundIntegration();

                this.initialized = true;

            } catch (error) {
                console.error('❌ Failed to initialize Webhook Integration Module:', error);
            }
        }

        /**
         * Wait for dependencies
         */
        async waitForDependencies() {
            let attempts = 0;
            const maxAttempts = 50;

            while (attempts < maxAttempts) {
                if (window.WebhookCore && 
                    window.WebhookUI && 
                    window.WebhookStorage &&
                    window.WUPE) {
                    break;
                }
                await new Promise(resolve => setTimeout(resolve, 200));
                attempts++;
            }

            if (!window.WebhookCore || !window.WebhookUI || !window.WebhookStorage) {
                throw new Error('Required dependencies not loaded');
            }
        }

        /**
         * Add menu item to WhatsApp Web
         */
        addMenuItem() {
            try {
                setTimeout(() => {
                    const extensionMenu = document.querySelector('#wupe-extension-menu');
                    if (!extensionMenu) {
                        console.warn('⚠️ Extension menu not found');
                        return;
                    }

                    if (document.querySelector('#webhookMenuItem')) {
                        return;
                    }

                    const locale = window.getWebhookLocale();

                    const menuItem = document.createElement('div');
                    menuItem.id = 'webhookMenuItem';
                    menuItem.className = 'wupe-menu-item';
                    menuItem.innerHTML = `
                        <i class="material-icons">webhook</i>
                        <span>${locale.menuTitle}</span>
                    `;

                    menuItem.addEventListener('click', () => {
                        this.openWebhookConfig();
                    });

                    extensionMenu.appendChild(menuItem);

                    console.log('✅ Webhook menu item added');

                }, 2000);

            } catch (error) {
                console.error('❌ Failed to add menu item:', error);
            }
        }

        /**
         * Setup background integration for API calls
         */
        setupBackgroundIntegration() {
            // Listen for webhook-related messages from background
            chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
                if (message.type === 'webhook-trigger') {
                    this.handleWebhookTrigger(message.data)
                        .then(result => sendResponse(result))
                        .catch(error => sendResponse({ success: false, error: error.message }));
                    return true; // Keep channel open for async response
                }

                if (message.type === 'webhook-send-message') {
                    this.handleOutgoingMessage(message.data)
                        .then(result => sendResponse(result))
                        .catch(error => sendResponse({ success: false, error: error.message }));
                    return true;
                }
            });

            // Integrate with existing webhook API calls from bg.js
            this.integrateWithBackgroundAPIs();
        }

        /**
         * Integrate with background webhook APIs
         */
        integrateWithBackgroundAPIs() {
            // Listen for events that should trigger webhooks
            const events = [
                'criawebhook',
                'verificawebhook',
                'deletawebhook',
                'enviawebhook',
                'criawebhookpersonal',
                'verificawebhookpersonal',
                'deletawebhookpersonal',
                'criawebhookpersonal2',
                'verificawebhookpersonal2',
                'deletawebhookpersonal2'
            ];

            events.forEach(eventType => {
                window.addEventListener(eventType, async (event) => {
                    await this.handleBackgroundEvent(eventType, event.detail);
                });
            });
        }

        /**
         * Handle webhook trigger
         */
        async handleWebhookTrigger(data) {
            try {
                const { webhook, message } = data;
                const result = await this.core.triggerWebhook(webhook, message);
                return result;
            } catch (error) {
                console.error('Failed to handle webhook trigger:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Handle outgoing message
         */
        async handleOutgoingMessage(data) {
            try {
                const { to, message, options } = data;
                const result = await this.core.sendMessage(to, message, options);
                return result;
            } catch (error) {
                console.error('Failed to handle outgoing message:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Handle background event
         */
        async handleBackgroundEvent(eventType, data) {
            try {
                console.log('Webhook event:', eventType, data);
                
                // Map old API events to new webhook system
                switch(eventType) {
                    case 'criawebhook':
                        // Create webhook (legacy support)
                        break;
                    case 'verificawebhook':
                        // Verify webhook status
                        break;
                    case 'deletawebhook':
                        // Delete webhook
                        break;
                    default:
                        console.log('Unhandled webhook event:', eventType);
                }
            } catch (error) {
                console.error('Failed to handle background event:', error);
            }
        }

        /**
         * Open webhook configuration
         */
        openWebhookConfig() {
            try {
                if (!this.ui) {
                    this.ui = new window.WebhookUI();
                }

                this.ui.showModal();

            } catch (error) {
                console.error('❌ Failed to open Webhook Config:', error);
                toastr.error('Failed to open Webhook configuration');
            }
        }

        /**
         * Export public API
         */
        getAPI() {
            return {
                open: () => this.openWebhookConfig(),
                isInitialized: () => this.initialized,
                core: this.core,
                ui: this.ui
            };
        }
    }

    // Create global instance
    window.webhookIntegration = new WebhookIntegration();

    // Export API
    window.WebhookAPI = window.webhookIntegration.getAPI();


})();

