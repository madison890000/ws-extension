/**
 * Group Commands Module - Core Logic
 * 群组命令系统 - 核心逻辑
 */

(function() {
    'use strict';

    class GroupCommandsCore {
        constructor() {
            this.storage = new window.GroupCommandsStorage();
            this.config = null;
            this.isListening = false;
        }

        /**
         * Initialize
         */
        async init() {
            try {
                this.config = await this.storage.getConfig();
                
                if (this.config.enabled) {
                    this.startListening();
                }
                
                return { success: true };
            } catch (error) {
                console.error('❌ Failed to initialize:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Start listening for messages
         */
        startListening() {
            if (this.isListening) return;

            // Listen for new messages
            window.addEventListener('message:new', (event) => {
                this.handleMessage(event.detail);
            });

            // Listen for WUPE messages
            if (window.WUPE && window.WUPE.on) {
                window.WUPE.on('message', (message) => {
                    this.handleMessage(message);
                });
            }

            this.isListening = true;
            console.log('✅ Group Commands listening started');
        }

        /**
         * Stop listening
         */
        stopListening() {
            this.isListening = false;
            console.log('⏹️ Group Commands listening stopped');
        }

        /**
         * Handle incoming message
         */
        async handleMessage(message) {
            try {
                // 🔧 修复：安全判断群组消息，避免触发getter递归
                // Only process group messages
                const messageId = message.id?._serialized || message.id || message.from;
                const isGroupMessage = String(messageId).includes('@g.us') || 
                                     (message.hasOwnProperty('isGroupMsg') && message.isGroupMsg === true);
                if (!isGroupMessage) return;
                
                // Check if it's a command
                if (!this.isCommand(message.body)) return;
                
                // Parse command
                const commandData = this.parseCommand(message.body);
                if (!commandData) return;
                
                // Check if command is enabled
                const commandConfig = this.config.commands[commandData.name];
                if (!commandConfig || !commandConfig.enabled) return;
                
                // Execute command
                await this.executeCommand(commandData, message);
                
            } catch (error) {
                console.error('Failed to handle message:', error);
            }
        }

        /**
         * Check if message is a command
         */
        isCommand(text) {
            if (!text) return false;
            return text.startsWith(this.config.commandPrefix);
        }

        /**
         * Parse command from message
         */
        parseCommand(text) {
            const parts = text.trim().split(/\s+/);
            const commandText = parts[0];
            const args = parts.slice(1);
            
            // Find matching command
            for (const [name, config] of Object.entries(this.config.commands)) {
                if (commandText === config.command) {
                    return { name, command: commandText, args };
                }
            }
            
            return null;
        }

        /**
         * Execute command
         */
        async executeCommand(commandData, message) {
            try {
                // Check permissions
                const hasPermission = await this.checkPermission(message);
                if (!hasPermission) {
                    return;
                }
                
                // Get chat
                const chat = await window.WUPE.chat.getChat(message.from);
                if (!chat) return;
                
                // Execute specific command
                let result;
                switch (commandData.name) {
                    case 'ban':
                        result = await this.executeBan(message, chat);
                        break;
                    case 'promote':
                        result = await this.executePromote(message, chat);
                        break;
                    case 'demote':
                        result = await this.executeDemote(message, chat);
                        break;
                    case 'info':
                        result = await this.executeInfo(message, chat);
                        break;
                    case 'mentionAll':
                        result = await this.executeMentionAll(message, chat);
                        break;
                    case 'welcome':
                        result = await this.executeWelcome(message, chat);
                        break;
                    case 'rules':
                        result = await this.executeRules(message, chat);
                        break;
                    case 'stats':
                        result = await this.executeStats(message, chat);
                        break;
                    default:
                        return;
                }
                
                // Delete command message if configured
                if (this.config.deleteCommandMsg) {
                    await this.deleteMessage(message);
                }
                
                // Log command execution
                await this.storage.addLog({
                    groupId: message.from,
                    command: commandData.name,
                    executor: message.author || message.from,
                    success: result?.success || false,
                    error: result?.error
                });
                
            } catch (error) {
                console.error('Failed to execute command:', error);
            }
        }

        /**
         * Check if user has permission
         */
        async checkPermission(message) {
            try {
                const chat = await window.WUPE.chat.getChat(message.from);
                // 🔧 修复：安全判断群组，避免触发getter递归
                const chatId = chat?.id?._serialized || chat?.id;
                const isGroupChat = String(chatId).includes('@g.us');
                
                if (!chat || !isGroupChat) return false;
                
                // Get current user
                const meUser = window.WUPE.wa.getMaybeMeUser();
                
                // Check if current user is admin
                const participants = await window.WUPE.wa.getParticipants(chat.id);
                const meParticipant = participants.find(p => p.id._serialized === meUser.user);
                
                if (!meParticipant || !meParticipant.isAdmin) return false;
                
                // Check if message sender is admin
                const senderParticipant = participants.find(p => p.id._serialized === message.author);
                
                if (this.config.allowOtherAdmins) {
                    return senderParticipant && senderParticipant.isAdmin;
                } else {
                    return message.author === meUser.user;
                }
                
            } catch (error) {
                console.error('Failed to check permission:', error);
                return false;
            }
        }

        /**
         * Execute ban command
         */
        async executeBan(message, chat) {
            try {
                if (!message.quotedMsg) {
                    return { success: false, error: 'No quoted message' };
                }
                
                const targetUser = message.quotedMsg.author || message.quotedMsg.from;
                await window.WUPE.group.removeParticipant(chat.id, targetUser);
                
                return { success: true };
            } catch (error) {
                return { success: false, error: error.message };
            }
        }

        /**
         * Execute promote command
         */
        async executePromote(message, chat) {
            try {
                if (!message.quotedMsg) {
                    return { success: false, error: 'No quoted message' };
                }
                
                const targetUser = message.quotedMsg.author || message.quotedMsg.from;
                await window.WUPE.group.promoteParticipant(chat.id, targetUser);
                
                return { success: true };
            } catch (error) {
                return { success: false, error: error.message };
            }
        }

        /**
         * Execute demote command
         */
        async executeDemote(message, chat) {
            try {
                if (!message.quotedMsg) {
                    return { success: false, error: 'No quoted message' };
                }
                
                const targetUser = message.quotedMsg.author || message.quotedMsg.from;
                await window.WUPE.group.demoteParticipant(chat.id, targetUser);
                
                return { success: true };
            } catch (error) {
                return { success: false, error: error.message };
            }
        }

        /**
         * Execute info command
         */
        async executeInfo(message, chat) {
            try {
                const inviteCode = await window.WUPE.group.getInviteCode(chat.id);
                const participants = await window.WUPE.wa.getParticipants(chat.id);
                
                const info = `
📊 *Group Information*

👥 Members: ${participants.length}
🔗 Invite Link: https://chat.whatsapp.com/${inviteCode}
📝 Description: ${chat.description || 'No description'}
                `.trim();
                
                await window.WUPE.chat.sendMessage(chat, info);
                
                return { success: true };
            } catch (error) {
                return { success: false, error: error.message };
            }
        }

        /**
         * Execute mention all command
         */
        async executeMentionAll(message, chat) {
            try {
                const participants = await window.WUPE.wa.getParticipants(chat.id);
                
                let text = '📢 *Mention All*\n\n';
                const mentions = [];
                
                participants.forEach(participant => {
                    if (!participant.isAdmin) {
                        text += `@${participant.id.user} `;
                        mentions.push(participant.id._serialized);
                    }
                });
                
                await window.WUPE.chat.sendMessage(chat, text, {
                    mentions: mentions
                });
                
                return { success: true };
            } catch (error) {
                return { success: false, error: error.message };
            }
        }

        /**
         * Execute welcome command
         */
        async executeWelcome(message, chat) {
            try {
                const welcomeMsg = this.config.commands.welcome.message || 'Welcome!';
                await window.WUPE.chat.sendMessage(chat, welcomeMsg);
                return { success: true };
            } catch (error) {
                return { success: false, error: error.message };
            }
        }

        /**
         * Execute rules command
         */
        async executeRules(message, chat) {
            try {
                const rulesMsg = this.config.commands.rules.message || 'Group rules...';
                await window.WUPE.chat.sendMessage(chat, rulesMsg);
                return { success: true };
            } catch (error) {
                return { success: false, error: error.message };
            }
        }

        /**
         * Execute stats command
         */
        async executeStats(message, chat) {
            try {
                const participants = await window.WUPE.wa.getParticipants(chat.id);
                const admins = participants.filter(p => p.isAdmin);
                
                const stats = `
📊 *Group Statistics*

👥 Total Members: ${participants.length}
👑 Admins: ${admins.length}
👤 Regular Members: ${participants.length - admins.length}
                `.trim();
                
                await window.WUPE.chat.sendMessage(chat, stats);
                
                return { success: true };
            } catch (error) {
                return { success: false, error: error.message };
            }
        }

        /**
         * Delete message
         */
        async deleteMessage(message) {
            try {
                await window.WUPE.chat.deleteMessage(message.id);
                return { success: true };
            } catch (error) {
                console.error('Failed to delete message:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Enable commands
         */
        async enable() {
            this.config.enabled = true;
            await this.storage.saveConfig(this.config);
            this.startListening();
        }

        /**
         * Disable commands
         */
        async disable() {
            this.config.enabled = false;
            await this.storage.saveConfig(this.config);
            this.stopListening();
        }
    }

    // Export to global scope
    window.GroupCommandsCore = GroupCommandsCore;


})();

