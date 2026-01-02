/**
 * Scheduled Messages Module - Integration
 * Integrate with WhatsApp Web and extension
 */

(function() {
    'use strict';

    class ScheduledMessagesIntegration {
        constructor() {
            this.core = window.ScheduledMessagesCore;
            this.initialized = false;
        }

        /**
         * Initialize integration
         */
        async init() {
            if (this.initialized) return;
            
            try {
                // Set up event listeners
                this.setupEventListeners();
                
                // Set up message sending handlers
                this.setupMessageHandlers();
                
                this.initialized = true;
            } catch (error) {
                console.error('❌ Failed to initialize integration:', error);
                throw error;
            }
        }

        /**
         * Set up event listeners
         */
        setupEventListeners() {
            // Listen for alarm triggers from background
            window.addEventListener('scheduled-message-alarm', async (event) => {
                const scheduleId = event.detail.scheduleId;
                console.log('⏰ Alarm triggered for schedule:', scheduleId);
                
                try {
                    await this.core.sendScheduledMessage(scheduleId);
                } catch (error) {
                    console.error('❌ Failed to send scheduled message:', error);
                }
            });

            // Listen for background messages
            if (typeof chrome !== 'undefined' && chrome.runtime) {
                chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
                    if (request.type === 'scheduled-message-alarm-triggered') {
                        this.handleAlarmTriggered(request.scheduleId);
                        sendResponse({ received: true });
                    }
                    return true;
                });
            }
        }

        /**
         * Handle alarm triggered from background
         */
        async handleAlarmTriggered(scheduleId) {
            try {
                console.log('⏰ Processing scheduled message:', scheduleId);
                await this.core.sendScheduledMessage(scheduleId);
            } catch (error) {
                console.error('❌ Error processing scheduled message:', error);
            }
        }

        /**
         * Set up message sending handlers
         */
        setupMessageHandlers() {
            // Text message handler
            window.addEventListener('send-scheduled-text-message', async (event) => {
                const { recipientId, message } = event.detail;
                await this.sendTextMessage(recipientId, message);
            });

            // Media message handler
            window.addEventListener('send-scheduled-media-message', async (event) => {
                const { recipientId, message, mediaUrl, mediaType } = event.detail;
                await this.sendMediaMessage(recipientId, message, mediaUrl, mediaType);
            });
        }

        /**
         * Send text message via WhatsApp Web
         */
        async sendTextMessage(recipientId, message) {
            try {
                console.log('📤 Sending text message to:', recipientId);
                
                // Method 1: Try to find and click the chat
                const chatFound = await this.openChat(recipientId);
                
                if (!chatFound) {
                    throw new Error('Chat not found');
                }

                // Wait for chat to load
                await this.sleep(1000);

                // Find message input and send
                await this.typeAndSendMessage(message);
                
                console.log('✅ Text message sent successfully');
            } catch (error) {
                console.error('❌ Failed to send text message:', error);
                throw error;
            }
        }

        /**
         * Send media message via WhatsApp Web
         */
        async sendMediaMessage(recipientId, message, mediaUrl, mediaType) {
            try {
                console.log('📤 Sending media message to:', recipientId);
                
                // Open chat
                const chatFound = await this.openChat(recipientId);
                
                if (!chatFound) {
                    throw new Error('Chat not found');
                }

                await this.sleep(1000);

                // For media, we need to trigger file upload
                // This is a placeholder - actual implementation depends on how media is stored
                if (mediaUrl) {
                    await this.attachMedia(mediaUrl, mediaType);
                }

                if (message) {
                    await this.typeAndSendMessage(message);
                }
                
                console.log('✅ Media message sent successfully');
            } catch (error) {
                console.error('❌ Failed to send media message:', error);
                throw error;
            }
        }

        /**
         * Open chat by recipient ID
         */
        async openChat(recipientId) {
            try {
                // Try to find chat in the chat list
                const chatSelector = `[data-id="${recipientId}"]`;
                const chatElement = document.querySelector(chatSelector);
                
                if (chatElement) {
                    chatElement.click();
                    return true;
                }

                // Alternative: Use search to find contact
                await this.searchAndSelectContact(recipientId);
                return true;
            } catch (error) {
                console.error('❌ Failed to open chat:', error);
                return false;
            }
        }

        /**
         * Search and select contact
         */
        async searchAndSelectContact(query) {
            try {
                // Find search box
                const searchBox = document.querySelector('[data-testid="chat-list-search"]') ||
                                document.querySelector('div[contenteditable="true"][data-tab="3"]');
                
                if (!searchBox) {
                    throw new Error('Search box not found');
                }

                // Click and type in search box
                searchBox.click();
                await this.sleep(300);
                
                // Type search query
                searchBox.textContent = query;
                searchBox.dispatchEvent(new InputEvent('input', { bubbles: true }));
                
                await this.sleep(1000);

                // Click first result
                const firstResult = document.querySelector('[data-testid="cell-frame-container"]');
                if (firstResult) {
                    firstResult.click();
                    return true;
                }

                return false;
            } catch (error) {
                console.error('❌ Failed to search contact:', error);
                return false;
            }
        }

        /**
         * Type message and send
         */
        async typeAndSendMessage(message) {
            try {
                // Find message input box
                const messageBox = document.querySelector('[data-testid="conversation-compose-box-input"]') ||
                                 document.querySelector('div[contenteditable="true"][data-tab="10"]');
                
                if (!messageBox) {
                    throw new Error('Message box not found');
                }

                // Focus and type message
                messageBox.focus();
                await this.sleep(200);
                
                // Set text content
                messageBox.textContent = message;
                messageBox.dispatchEvent(new InputEvent('input', { bubbles: true }));
                
                await this.sleep(300);

                // Find and click send button
                const sendButton = document.querySelector('[data-testid="send"]') ||
                                 document.querySelector('button[aria-label*="Send"]');
                
                if (sendButton) {
                    sendButton.click();
                    return true;
                }

                // Alternative: Press Enter
                const enterEvent = new KeyboardEvent('keydown', {
                    key: 'Enter',
                    code: 'Enter',
                    keyCode: 13,
                    which: 13,
                    bubbles: true
                });
                messageBox.dispatchEvent(enterEvent);
                
                return true;
            } catch (error) {
                console.error('❌ Failed to type and send message:', error);
                throw error;
            }
        }

        /**
         * Attach media file
         */
        async attachMedia(mediaUrl, mediaType) {
            try {
                // Find attach button
                const attachButton = document.querySelector('[data-testid="clip"]') ||
                                    document.querySelector('span[data-icon="clip"]');
                
                if (!attachButton) {
                    throw new Error('Attach button not found');
                }

                attachButton.click();
                await this.sleep(500);

                // This is a placeholder - actual media attachment requires file handling
                // In a real implementation, you would:
                // 1. Download media from URL
                // 2. Create a File object
                // 3. Trigger file input with the File object
                
                console.warn('⚠️ Media attachment not fully implemented');
                
                return false;
            } catch (error) {
                console.error('❌ Failed to attach media:', error);
                throw error;
            }
        }

        /**
         * Sleep utility
         */
        sleep(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }
    }

    // Export as singleton
    window.ScheduledMessagesIntegration = new ScheduledMessagesIntegration();

})();

