/**
 * Webhook Integration Module - Core Logic
 * Webhook集成模块 - 核心逻辑
 */

(function() {
    'use strict';

    class WebhookCore {
        constructor() {
            this.storage = new window.WebhookStorage();
            this.activeWebhooks = [];
            this.messageListeners = [];
            this.isListening = false;
        }

        /**
         * Initialize webhook core
         */
        async init() {
            try {

                // Load configurations
                const configs = await this.storage.getConfigs();
                this.activeWebhooks = [...configs.incoming, ...configs.outgoing].filter(w => w.active);

                // Start listening for messages
                if (this.activeWebhooks.length > 0) {
                    this.startListening();
                }

                return { success: true };
            } catch (error) {
                console.error('❌ Failed to initialize Webhook Core:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Start listening for WhatsApp messages
         */
        startListening() {
            if (this.isListening) return;

            try {
                // Listen for new messages
                window.addEventListener('message:new', (event) => {
                    this.handleNewMessage(event.detail);
                });

                // Listen for WUPE events
                if (window.WUPE && window.WUPE.on) {
                    window.WUPE.on('message', (message) => {
                        this.handleNewMessage(message);
                    });
                }

                this.isListening = true;
                console.log('✅ Webhook listening started');
            } catch (error) {
                console.error('❌ Failed to start listening:', error);
            }
        }

        /**
         * Stop listening for messages
         */
        stopListening() {
            this.isListening = false;
            console.log('⏹️ Webhook listening stopped');
        }

        /**
         * Handle new message
         */
        async handleNewMessage(message) {
            try {
                const configs = await this.storage.getConfigs();
                const incomingWebhooks = configs.incoming.filter(w => w.active);

                for (const webhook of incomingWebhooks) {
                    // Check if message matches webhook filters
                    if (this.shouldTriggerWebhook(message, webhook)) {
                        await this.triggerWebhook(webhook, message);
                    }
                }
            } catch (error) {
                console.error('Failed to handle new message:', error);
            }
        }

        /**
         * Check if message should trigger webhook
         */
        shouldTriggerWebhook(message, webhook) {
            // Check event type
            if (webhook.events && webhook.events.length > 0) {
                const messageType = this.getMessageType(message);
                if (!webhook.events.includes(messageType)) {
                    return false;
                }
            }

            // Check filters
            if (webhook.filters) {
                // 🔧 修复：安全判断群组消息，避免触发getter递归
                // Group filter
                const messageId = message.id?._serialized || message.id || message.from;
                const isGroupMessage = String(messageId).includes('@g.us') || 
                                     (message.hasOwnProperty('isGroupMsg') && message.isGroupMsg === true);
                
                if (webhook.filters.groupOnly && !isGroupMessage) {
                    return false;
                }
                if (webhook.filters.privateOnly && isGroupMessage) {
                    return false;
                }

                // Contact filter
                if (webhook.filters.contactsOnly && !message.isContact) {
                    return false;
                }
                if (webhook.filters.nonContactsOnly && message.isContact) {
                    return false;
                }

                // Keywords filter
                if (webhook.filters.keywords && webhook.filters.keywords.length > 0) {
                    const hasKeyword = webhook.filters.keywords.some(keyword => 
                        message.body && message.body.toLowerCase().includes(keyword.toLowerCase())
                    );
                    if (!hasKeyword) {
                        return false;
                    }
                }
            }

            return true;
        }

        /**
         * Get message type
         */
        getMessageType(message) {
            if (message.type === 'image') return 'imageMessage';
            if (message.type === 'video') return 'videoMessage';
            if (message.type === 'audio' || message.type === 'ptt') return 'audioMessage';
            if (message.type === 'document') return 'documentMessage';
            if (message.type === 'vcard') return 'contactMessage';
            if (message.type === 'location') return 'locationMessage';
            // 🔧 修复：安全判断群组消息
            const messageId = message.id?._serialized || message.id || message.from;
            const isGroupMessage = String(messageId).includes('@g.us') || 
                                 (message.hasOwnProperty('isGroupMsg') && message.isGroupMsg === true);
            if (isGroupMessage) return 'groupMessage';
            return 'newMessage';
        }

        /**
         * Trigger webhook
         */
        async triggerWebhook(webhook, message) {
            const configs = await this.storage.getConfigs();
            const settings = configs.settings;

            try {
                const payload = this.buildPayload(webhook, message);
                const logEntry = {
                    webhookId: webhook.id,
                    url: webhook.url,
                    event: this.getMessageType(message),
                    payload: payload,
                    status: 'pending'
                };

                // Send request
                const result = await this.sendWebhookRequest(webhook.url, payload, settings);

                // Update log
                logEntry.status = result.success ? 'success' : 'failed';
                logEntry.response = result.response;
                logEntry.statusCode = result.statusCode;
                logEntry.error = result.error;

                await this.storage.addLog(logEntry);

                // Retry if failed and retry is enabled
                if (!result.success && settings.retry) {
                    await this.retryWebhook(webhook, payload, settings, logEntry);
                }

                return result;
            } catch (error) {
                console.error('Failed to trigger webhook:', error);
                await this.storage.addLog({
                    webhookId: webhook.id,
                    url: webhook.url,
                    status: 'failed',
                    error: error.message
                });
                return { success: false, error: error.message };
            }
        }

        /**
         * Build webhook payload
         */
        buildPayload(webhook, message) {
            const payload = {
                event: this.getMessageType(message),
                timestamp: new Date().toISOString(),
                message: {
                    id: message.id?._serialized || message.id,
                    from: message.from?._serialized || message.from,
                    to: message.to?._serialized || message.to,
                    body: message.body,
                    type: message.type,
                    timestamp: message.t,
                    isGroupMsg: isGroupMessage,
                    author: message.author?._serialized || message.author
                }
            };

            // Add media info if available
            if (message.type !== 'chat') {
                payload.message.media = {
                    mimetype: message.mimetype,
                    filename: message.filename,
                    size: message.size
                };
            }

            // Add chat info
            if (message.chat) {
                // 🔧 修复：安全判断群组，避免触发getter递归
                const chatId = message.chat.id?._serialized || message.chat.id;
                const isGroupChat = String(chatId).includes('@g.us');
                
                payload.chat = {
                    id: chatId,
                    name: message.chat.name,
                    isGroup: isGroupChat
                };
            }

            return payload;
        }

        /**
         * Send webhook request
         */
        async sendWebhookRequest(url, payload, settings) {
            try {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), settings.timeout * 1000);

                const headers = {
                    'Content-Type': 'application/json',
                    ...settings.headers
                };

                const response = await fetch(url, {
                    method: 'POST',
                    headers: headers,
                    body: JSON.stringify(payload),
                    signal: controller.signal
                });

                clearTimeout(timeout);

                const responseText = await response.text();
                let responseData;
                try {
                    responseData = JSON.parse(responseText);
                } catch {
                    responseData = responseText;
                }

                return {
                    success: response.ok,
                    statusCode: response.status,
                    response: responseData
                };
            } catch (error) {
                if (error.name === 'AbortError') {
                    return {
                        success: false,
                        error: 'Request timeout',
                        statusCode: 0
                    };
                }
                return {
                    success: false,
                    error: error.message,
                    statusCode: 0
                };
            }
        }

        /**
         * Retry failed webhook
         */
        async retryWebhook(webhook, payload, settings, originalLog) {
            const maxAttempts = settings.retryAttempts || 3;
            
            for (let attempt = 1; attempt <= maxAttempts; attempt++) {
                // Wait before retry (exponential backoff)
                await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));

                const result = await this.sendWebhookRequest(webhook.url, payload, settings);

                await this.storage.addLog({
                    webhookId: webhook.id,
                    url: webhook.url,
                    status: result.success ? 'success' : 'retrying',
                    attempt: attempt,
                    response: result.response,
                    statusCode: result.statusCode,
                    error: result.error,
                    originalLogId: originalLog.id
                });

                if (result.success) {
                    return result;
                }
            }

            return { success: false, error: 'Max retry attempts reached' };
        }

        /**
         * Test webhook
         */
        async testWebhook(webhook) {
            const testPayload = {
                event: 'test',
                timestamp: new Date().toISOString(),
                message: {
                    id: 'test-' + Date.now(),
                    from: 'test@c.us',
                    to: 'test@c.us',
                    body: 'This is a test message from WhatsUp+ Webhook Integration',
                    type: 'chat',
                    timestamp: Date.now()
                }
            };

            const configs = await this.storage.getConfigs();
            const result = await this.sendWebhookRequest(webhook.url, testPayload, configs.settings);

            await this.storage.addLog({
                webhookId: webhook.id,
                url: webhook.url,
                event: 'test',
                payload: testPayload,
                status: result.success ? 'success' : 'failed',
                response: result.response,
                statusCode: result.statusCode,
                error: result.error
            });

            return result;
        }

        /**
         * Send message via outgoing webhook
         */
        async sendMessage(to, message, options = {}) {
            try {
                if (!window.WUPE || !window.WUPE.chat) {
                    throw new Error('WhatsApp Web API not available');
                }

                // Find chat
                let chat = await window.WUPE.chat.getChat(to);
                if (!chat) {
                    throw new Error('Chat not found');
                }

                // Send message
                let result;
                if (options.type === 'image' && options.media) {
                    result = await window.WUPE.chat.sendImage(chat, options.media, message);
                } else if (options.type === 'video' && options.media) {
                    result = await window.WUPE.chat.sendVideo(chat, options.media, message);
                } else if (options.type === 'document' && options.media) {
                    result = await window.WUPE.chat.sendDocument(chat, options.media, message);
                } else {
                    result = await window.WUPE.chat.sendMessage(chat, message);
                }

                return {
                    success: true,
                    messageId: result.id,
                    message: result
                };
            } catch (error) {
                console.error('Failed to send message:', error);
                return {
                    success: false,
                    error: error.message
                };
            }
        }
    }

    // Export to global scope
    window.WebhookCore = WebhookCore;


})();

