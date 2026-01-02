/**
 * Sticker Maker Module - Main Entry Point
 * 贴纸制作工具 - 主入口文件
 */

(function() {
    'use strict';


    /**
     * Initialize Sticker Maker Module
     */
    async function initializeStickerMaker() {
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
                if (window.StickerMaker && 
                    window.StickerManager && 
                    window.StickerMakerUI && 
                    window.stickerMakerIntegration) {
                    break;
                }
                await new Promise(resolve => setTimeout(resolve, 100));
                attempts++;
            }

            if (!window.StickerMaker || !window.StickerManager || !window.StickerMakerUI) {
                throw new Error('Failed to load Sticker Maker components');
            }

            // Initialize integration
            await window.stickerMakerIntegration.init();


            // Dispatch ready event
            const event = new CustomEvent('stickerMakerReady', {
                detail: {
                    api: window.StickerMakerAPI,
                    version: '1.0.0'
                }
            });
            window.dispatchEvent(event);

        } catch (error) {
            console.error('❌ Failed to initialize Sticker Maker Module:', error);
        }
    }

    // Start initialization when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeStickerMaker);
    } else {
        initializeStickerMaker();
    }

    // Export module info
    window.StickerMakerModule = {
        name: 'Sticker Maker',
        version: '1.0.0',
        description: 'Create and send WhatsApp stickers',
        author: 'WhatsUp+ Team',
        status: 'active'
    };

})();

