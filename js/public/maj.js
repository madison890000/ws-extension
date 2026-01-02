/**
 * WhatsUp+ Majordomo Communication Handler
 * Handles communication between different parts of the extension
 */

// Communication handler for extension components
(function() {
    'use strict';

    // Initialize communication system
    var CommunicationHandler = {
        // Message queue for handling async operations
        messageQueue: [],
        
        // Active listeners
        listeners: {},
        
        // Initialize the handler
        init: function() {
            this.setupEventListeners();
            this.processMessageQueue();
        },
        
        // Setup event listeners for different message types
        setupEventListeners: function() {
            // Listen for contact-related events
            this.registerListener('contacts', this.handleContactEvents.bind(this));
            
            // Listen for message-related events
            this.registerListener('messages', this.handleMessageEvents.bind(this));
            
            // Listen for automation events
            this.registerListener('automation', this.handleAutomationEvents.bind(this));
            
            // Listen for settings events
            this.registerListener('settings', this.handleSettingsEvents.bind(this));
        },
        
        // Register a new event listener
        registerListener: function(eventType, handler) {
            if (!this.listeners[eventType]) {
                this.listeners[eventType] = [];
            }
            this.listeners[eventType].push(handler);
        },
        
        // Send message to background script
        sendToBackground: function(message, callback) {
            if (chrome.runtime && chrome.runtime.sendMessage) {
                chrome.runtime.sendMessage(message, callback);
            } else {
                console.warn('Chrome runtime not available');
                if (callback) callback({error: 'Runtime not available'});
            }
        },
        
        // Send message to content script
        sendToContent: function(message, tabId) {
            if (chrome.tabs && chrome.tabs.sendMessage) {
                chrome.tabs.sendMessage(tabId, message);
            } else {
                console.warn('Chrome tabs API not available');
            }
        },
        
        // Handle contact-related events
        handleContactEvents: function(data) {
            switch(data.action) {
                case 'load':
                    this.loadContacts(data.params);
                    break;
                case 'save':
                    this.saveContact(data.params);
                    break;
                case 'delete':
                    this.deleteContact(data.params);
                    break;
                case 'sync':
                    this.syncContacts(data.params);
                    break;
                default:
                    console.log('Unknown contact action:', data.action);
            }
        },
        
        // Handle message-related events
        handleMessageEvents: function(data) {
            switch(data.action) {
                case 'send':
                    this.sendMessage(data.params);
                    break;
                case 'schedule':
                    this.scheduleMessage(data.params);
                    break;
                case 'template':
                    this.handleMessageTemplate(data.params);
                    break;
                default:
                    console.log('Unknown message action:', data.action);
            }
        },
        
        // Handle automation events
        handleAutomationEvents: function(data) {
            switch(data.action) {
                case 'start':
                    this.startAutomation(data.params);
                    break;
                case 'stop':
                    this.stopAutomation(data.params);
                    break;
                case 'configure':
                    this.configureAutomation(data.params);
                    break;
                default:
                    console.log('Unknown automation action:', data.action);
            }
        },
        
        // Handle settings events
        handleSettingsEvents: function(data) {
            switch(data.action) {
                case 'load':
                    this.loadSettings(data.params);
                    break;
                case 'save':
                    this.saveSettings(data.params);
                    break;
                case 'reset':
                    this.resetSettings(data.params);
                    break;
                default:
                    console.log('Unknown settings action:', data.action);
            }
        },
        
        // Load contacts from storage
        loadContacts: function(params) {
            this.sendToBackground({
                type: 'storage',
                action: 'get',
                key: 'contacts'
            }, function(response) {
                if (response && response.data) {
                    this.notifyListeners('contacts', {
                        action: 'loaded',
                        data: response.data
                    });
                }
            }.bind(this));
        },
        
        // Save contact to storage
        saveContact: function(params) {
            this.sendToBackground({
                type: 'storage',
                action: 'set',
                key: 'contacts',
                data: params.contact
            }, function(response) {
                this.notifyListeners('contacts', {
                    action: 'saved',
                    data: params.contact
                });
            }.bind(this));
        },
        
        // Delete contact from storage
        deleteContact: function(params) {
            this.sendToBackground({
                type: 'storage',
                action: 'remove',
                key: 'contact_' + params.id
            }, function(response) {
                this.notifyListeners('contacts', {
                    action: 'deleted',
                    id: params.id
                });
            }.bind(this));
        },
        
        // Sync contacts with Google
        syncContacts: function(params) {
            this.sendToBackground({
                type: 'google_contacts',
                action: 'sync'
            }, function(response) {
                this.notifyListeners('contacts', {
                    action: 'synced',
                    data: response.contacts
                });
            }.bind(this));
        },
        
        // Send message
        sendMessage: function(params) {
            this.sendToBackground({
                type: 'message',
                action: 'send',
                data: params
            }, function(response) {
                this.notifyListeners('messages', {
                    action: 'sent',
                    result: response
                });
            }.bind(this));
        },
        
        // Schedule message
        scheduleMessage: function(params) {
            this.sendToBackground({
                type: 'message',
                action: 'schedule',
                data: params
            }, function(response) {
                this.notifyListeners('messages', {
                    action: 'scheduled',
                    result: response
                });
            }.bind(this));
        },
        
        // Handle message template
        handleMessageTemplate: function(params) {
            this.sendToBackground({
                type: 'template',
                action: params.templateAction,
                data: params
            }, function(response) {
                this.notifyListeners('messages', {
                    action: 'template_processed',
                    result: response
                });
            }.bind(this));
        },
        
        // Start automation
        startAutomation: function(params) {
            this.sendToBackground({
                type: 'automation',
                action: 'start',
                config: params
            }, function(response) {
                this.notifyListeners('automation', {
                    action: 'started',
                    result: response
                });
            }.bind(this));
        },
        
        // Stop automation
        stopAutomation: function(params) {
            this.sendToBackground({
                type: 'automation',
                action: 'stop',
                id: params.id
            }, function(response) {
                this.notifyListeners('automation', {
                    action: 'stopped',
                    result: response
                });
            }.bind(this));
        },
        
        // Configure automation
        configureAutomation: function(params) {
            this.sendToBackground({
                type: 'automation',
                action: 'configure',
                config: params
            }, function(response) {
                this.notifyListeners('automation', {
                    action: 'configured',
                    result: response
                });
            }.bind(this));
        },
        
        // Load settings
        loadSettings: function(params) {
            this.sendToBackground({
                type: 'settings',
                action: 'load'
            }, function(response) {
                this.notifyListeners('settings', {
                    action: 'loaded',
                    data: response.settings
                });
            }.bind(this));
        },
        
        // Save settings
        saveSettings: function(params) {
            this.sendToBackground({
                type: 'settings',
                action: 'save',
                data: params
            }, function(response) {
                this.notifyListeners('settings', {
                    action: 'saved',
                    result: response
                });
            }.bind(this));
        },
        
        // Reset settings
        resetSettings: function(params) {
            this.sendToBackground({
                type: 'settings',
                action: 'reset'
            }, function(response) {
                this.notifyListeners('settings', {
                    action: 'reset',
                    result: response
                });
            }.bind(this));
        },
        
        // Notify all listeners of an event
        notifyListeners: function(eventType, data) {
            if (this.listeners[eventType]) {
                this.listeners[eventType].forEach(function(listener) {
                    try {
                        listener(data);
                    } catch (error) {
                        console.error('Error in listener:', error);
                    }
                });
            }
        },
        
        // Process message queue
        processMessageQueue: function() {
            while (this.messageQueue.length > 0) {
                var message = this.messageQueue.shift();
                this.processMessage(message);
            }
        },
        
        // Process a single message
        processMessage: function(message) {
            if (message.type && this.listeners[message.type]) {
                this.notifyListeners(message.type, message.data);
            }
        },
        
        // Add message to queue
        queueMessage: function(message) {
            this.messageQueue.push(message);
        }
    };

    // WhatsApp specific integration
    var WhatsAppIntegration = {
        // Check if WhatsApp Web is loaded
        isWhatsAppLoaded: function() {
            return document.querySelector('#pane-side') !== null;
        },
        
        // Wait for WhatsApp to load
        waitForWhatsApp: function(callback, timeout = 30000) {
            var startTime = Date.now();
            var checkInterval = setInterval(function() {
                if (this.isWhatsAppLoaded()) {
                    clearInterval(checkInterval);
                    callback(true);
                } else if (Date.now() - startTime > timeout) {
                    clearInterval(checkInterval);
                    callback(false);
                }
            }.bind(this), 1000);
        },
        
        // Get current chat
        getCurrentChat: function() {
            var chatHeader = document.querySelector('[data-testid="conversation-header"]');
            if (chatHeader) {
                var titleElement = chatHeader.querySelector('[data-testid="conversation-title"]');
                return titleElement ? titleElement.textContent : null;
            }
            return null;
        },
        
        // Get contact list
        getContactList: function() {
            var contacts = [];
            var contactElements = document.querySelectorAll('[data-testid="chat-list"] [data-testid="cell-frame-title"]');
            
            contactElements.forEach(function(element) {
                contacts.push({
                    name: element.textContent,
                    element: element
                });
            });
            
            return contacts;
        },
        
        // Send message to current chat
        sendMessageToCurrentChat: function(message) {
            var messageBox = document.querySelector('[data-testid="conversation-compose-box-input"]');
            var sendButton = document.querySelector('[data-testid="send"]');
            
            if (messageBox && sendButton) {
                messageBox.textContent = message;
                messageBox.dispatchEvent(new Event('input', {bubbles: true}));
                
                setTimeout(function() {
                    sendButton.click();
                }, 100);
                
                return true;
            }
            
            return false;
        }
    };

    // Export to global scope
    window.CommunicationHandler = CommunicationHandler;
    window.WhatsAppIntegration = WhatsAppIntegration;
    
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            CommunicationHandler.init();
        });
    } else {
        CommunicationHandler.init();
    }

})();



