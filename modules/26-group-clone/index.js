/**
 * Group Clone Module - Main Entry Point
 */

(function() {
    'use strict';


    async function initializeGroupClone() {
        try {
            if (typeof jQuery === 'undefined') {
                throw new Error('jQuery is required');
            }

            let attempts = 0;
            while (attempts < 50) {
                if (window.GroupCloneCore && 
                    window.GroupCloneUI && 
                    window.groupCloneIntegration) {
                    break;
                }
                await new Promise(resolve => setTimeout(resolve, 100));
                attempts++;
            }

            if (!window.GroupCloneCore) {
                throw new Error('Failed to load Group Clone components');
            }

            await window.groupCloneIntegration.init();


            const event = new CustomEvent('groupCloneReady', {
                detail: {
                    api: window.GroupCloneAPI,
                    version: '1.0.0'
                }
            });
            window.dispatchEvent(event);

        } catch (error) {
            console.error('❌ Failed to initialize Group Clone:', error);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeGroupClone);
    } else {
        initializeGroupClone();
    }

    window.GroupCloneModule = {
        name: 'Group Clone & Batch Join',
        version: '1.0.0',
        description: 'Clone groups and join multiple groups',
        author: 'WhatsUp+ Team',
        status: 'active'
    };

})();

