/**
 * Webhook Integration Module - Main Entry Point
 * Webhook集成模块 - 主入口文件
 */

(function() {
    'use strict';


    /**
     * Initialize Webhook Integration Module
     */
    async function initializeWebhookIntegration() {
        try {
            // Check dependencies
            if (typeof jQuery === 'undefined') {
                throw new Error('jQuery is required');
            }

            if (typeof Swal === 'undefined') {
                throw new Error('SweetAlert2 is required');
            }

            if (typeof toastr === 'undefined') {
                throw new Error('Toastr is required');
            }

            // Wait for all module components to load
            let attempts = 0;
            const maxAttempts = 50;

            while (attempts < maxAttempts) {
                if (window.WebhookCore && 
                    window.WebhookUI && 
                    window.WebhookStorage &&
                    window.webhookIntegration) {
                    break;
                }
                await new Promise(resolve => setTimeout(resolve, 100));
                attempts++;
            }

            if (!window.WebhookCore || !window.WebhookUI || !window.WebhookStorage) {
                throw new Error('Failed to load Webhook Integration components');
            }

            // Initialize integration
            await window.webhookIntegration.init();


            // Dispatch ready event
            const event = new CustomEvent('webhookReady', {
                detail: {
                    api: window.WebhookAPI,
                    version: '1.0.0'
                }
            });
            window.dispatchEvent(event);

        } catch (error) {
            console.error('❌ Failed to initialize Webhook Integration Module:', error);
        }
    }

    // Start initialization when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeWebhookIntegration);
    } else {
        initializeWebhookIntegration();
    }

    // Export module info
    window.WebhookModule = {
        name: 'Webhook Integration',
        version: '1.0.0',
        description: 'Integrate WhatsApp with external services via webhooks',
        author: 'WhatsUp+ Team',
        status: 'active'
    };

})();

