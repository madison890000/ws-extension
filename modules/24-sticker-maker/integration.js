/**
 * Sticker Maker Module - Integration
 * 贴纸制作工具 - 系统集成
 */

(function() {
    'use strict';

    class StickerMakerIntegration {
        constructor() {
            this.ui = null;
            this.initialized = false;
        }

        /**
         * Initialize module
         */
        async init() {
            if (this.initialized) {
                console.log('⚠️ Sticker Maker already initialized');
                return;
            }

            try {

                // Wait for DOM ready
                await this.waitForDOM();

                // Wait for WUPE
                await this.waitForWUPE();

                // Initialize UI
                this.ui = new window.StickerMakerUI();

                // Add menu item
                this.addMenuItem();

                // Add context menu
                this.addContextMenu();

                // Setup keyboard shortcuts
                this.setupKeyboardShortcuts();

                this.initialized = true;

            } catch (error) {
                console.error('❌ Failed to initialize Sticker Maker Module:', error);
            }
        }

        /**
         * Wait for DOM ready
         */
        async waitForDOM() {
            return new Promise((resolve) => {
                if (document.readyState === 'loading') {
                    document.addEventListener('DOMContentLoaded', resolve);
                } else {
                    resolve();
                }
            });
        }

        /**
         * Wait for WUPE
         */
        async waitForWUPE() {
            let attempts = 0;
            const maxAttempts = 50;

            while (!window.WUPE && attempts < maxAttempts) {
                await new Promise(resolve => setTimeout(resolve, 200));
                attempts++;
            }

            if (!window.WUPE) {
                throw new Error('WUPE not available');
            }
        }

        /**
         * Add menu item to WhatsApp Web
         */
        addMenuItem() {
            try {
                // Wait for extension menu to be available
                setTimeout(() => {
                    const extensionMenu = document.querySelector('#wupe-extension-menu');
                    if (!extensionMenu) {
                        console.warn('⚠️ Extension menu not found');
                        return;
                    }

                    // Check if menu item already exists
                    if (document.querySelector('#stickerMakerMenuItem')) {
                        return;
                    }

                    const locale = window.getStickerMakerLocale();

                    // Create menu item
                    const menuItem = document.createElement('div');
                    menuItem.id = 'stickerMakerMenuItem';
                    menuItem.className = 'wupe-menu-item';
                    menuItem.innerHTML = `
                        <i class="material-icons">photo_library</i>
                        <span>${locale.menuTitle}</span>
                        <span class="badge bg-success ms-2">NEW</span>
                    `;

                    // Add click event
                    menuItem.addEventListener('click', () => {
                        this.openStickerMaker();
                    });

                    // Add to menu
                    extensionMenu.appendChild(menuItem);

                    console.log('✅ Sticker Maker menu item added');

                }, 2000);

            } catch (error) {
                console.error('❌ Failed to add menu item:', error);
            }
        }

        /**
         * Add context menu for images
         */
        addContextMenu() {
            try {
                // Add right-click context menu for images
                document.addEventListener('contextmenu', (e) => {
                    const target = e.target;
                    
                    // Check if clicked on an image
                    if (target.tagName === 'IMG' || target.closest('img')) {
                        // We could add a context menu option here in the future
                        // For now, we'll skip to keep it simple
                    }
                });

            } catch (error) {
                console.error('❌ Failed to add context menu:', error);
            }
        }

        /**
         * Setup keyboard shortcuts
         */
        setupKeyboardShortcuts() {
            try {
                document.addEventListener('keydown', (e) => {
                    // Ctrl/Cmd + Shift + S: Open Sticker Maker
                    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 's') {
                        e.preventDefault();
                        this.openStickerMaker();
                    }
                });


            } catch (error) {
                console.error('❌ Failed to setup keyboard shortcuts:', error);
            }
        }

        /**
         * Open sticker maker
         */
        openStickerMaker() {
            try {
                if (!this.ui) {
                    this.ui = new window.StickerMakerUI();
                }

                this.ui.showModal();

            } catch (error) {
                console.error('❌ Failed to open Sticker Maker:', error);
                toastr.error('Failed to open Sticker Maker');
            }
        }

        /**
         * Handle image conversion from URL
         */
        async convertImageFromURL(imageUrl) {
            try {
                // Fetch image
                const response = await fetch(imageUrl);
                const blob = await response.blob();

                // Convert to File
                const file = new File([blob], 'image.png', { type: blob.type });

                // Open sticker maker with this file
                this.openStickerMaker();

                // Wait for modal to be ready
                setTimeout(() => {
                    if (this.ui && this.ui.loadImageFile) {
                        this.ui.loadImageFile(file);
                    }
                }, 500);

            } catch (error) {
                console.error('❌ Failed to convert image:', error);
                toastr.error('Failed to convert image to sticker');
            }
        }

        /**
         * Export public API
         */
        getAPI() {
            return {
                open: () => this.openStickerMaker(),
                convertFromURL: (url) => this.convertImageFromURL(url),
                isInitialized: () => this.initialized
            };
        }
    }

    // Create global instance
    window.stickerMakerIntegration = new StickerMakerIntegration();

    // Export API
    window.StickerMakerAPI = window.stickerMakerIntegration.getAPI();


})();

