/**
 * Group Commands Module - Main Entry Point
 */

(function() {
    'use strict';


    async function initializeGroupCommands() {
        try {
            // Check dependencies
            if (typeof jQuery === 'undefined') {
                throw new Error('jQuery is required');
            }

            // Wait for components
            let attempts = 0;
            while (attempts < 50) {
                if (window.GroupCommandsCore && 
                    window.GroupCommandsUI && 
                    window.GroupCommandsStorage &&
                    window.groupCommandsIntegration) {
                    break;
                }
                await new Promise(resolve => setTimeout(resolve, 100));
                attempts++;
            }

            if (!window.GroupCommandsCore) {
                throw new Error('Failed to load Group Commands components');
            }

            await window.groupCommandsIntegration.init();


            const event = new CustomEvent('groupCommandsReady', {
                detail: {
                    api: window.GroupCommandsAPI,
                    version: '1.0.0'
                }
            });
            window.dispatchEvent(event);

        } catch (error) {
            console.error('❌ Failed to initialize Group Commands:', error);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeGroupCommands);
    } else {
        initializeGroupCommands();
    }

    window.GroupCommandsModule = {
        name: 'Group Commands',
        version: '1.0.0',
        description: 'Manage groups with powerful commands',
        author: 'WhatsUp+ Team',
        status: 'active'
    };

})();

