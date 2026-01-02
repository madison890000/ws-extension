/**
 * Group Commands Module - Storage
 * 群组命令系统 - 数据存储
 */

(function() {
    'use strict';

    class GroupCommandsStorage {
        constructor() {
            this.storageKey = 'group_commands_config';
            this.logsKey = 'group_commands_logs';
        }

        /**
         * Get command configuration
         */
        async getConfig() {
            try {
                const result = await chrome.storage.local.get(this.storageKey);
                return result[this.storageKey] || this.getDefaultConfig();
            } catch (error) {
                console.error('Failed to get config:', error);
                return this.getDefaultConfig();
            }
        }

        /**
         * Save command configuration
         */
        async saveConfig(config) {
            try {
                await chrome.storage.local.set({
                    [this.storageKey]: config
                });
                return { success: true };
            } catch (error) {
                console.error('Failed to save config:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Get default configuration
         */
        getDefaultConfig() {
            return {
                enabled: false,
                allowOtherAdmins: true,
                deleteCommandMsg: true,
                commandPrefix: '/',
                commands: {
                    ban: { enabled: true, command: '/ban' },
                    promote: { enabled: true, command: '/promote' },
                    demote: { enabled: true, command: '/demote' },
                    info: { enabled: true, command: '/info' },
                    mentionAll: { enabled: true, command: '/all' },
                    welcome: { enabled: false, command: '/welcome', message: 'Welcome to the group!' },
                    rules: { enabled: false, command: '/rules', message: 'Group rules...' },
                    stats: { enabled: true, command: '/stats' }
                },
                groups: {} // Group-specific settings
            };
        }

        /**
         * Update command settings
         */
        async updateCommand(commandName, settings) {
            try {
                const config = await this.getConfig();
                config.commands[commandName] = {
                    ...config.commands[commandName],
                    ...settings
                };
                return await this.saveConfig(config);
            } catch (error) {
                console.error('Failed to update command:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Add command log
         */
        async addLog(log) {
            try {
                const result = await chrome.storage.local.get(this.logsKey);
                let logs = result[this.logsKey] || [];
                
                log.id = Date.now().toString(36) + Math.random().toString(36).substr(2);
                log.timestamp = new Date().toISOString();
                
                logs.unshift(log);
                
                // Keep only last 500 logs
                if (logs.length > 500) {
                    logs = logs.slice(0, 500);
                }
                
                await chrome.storage.local.set({
                    [this.logsKey]: logs
                });
                
                return { success: true, log };
            } catch (error) {
                console.error('Failed to add log:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Get command logs
         */
        async getLogs(filter = {}) {
            try {
                const result = await chrome.storage.local.get(this.logsKey);
                let logs = result[this.logsKey] || [];
                
                // Apply filters
                if (filter.groupId) {
                    logs = logs.filter(log => log.groupId === filter.groupId);
                }
                if (filter.command) {
                    logs = logs.filter(log => log.command === filter.command);
                }
                
                return logs;
            } catch (error) {
                console.error('Failed to get logs:', error);
                return [];
            }
        }

        /**
         * Clear logs
         */
        async clearLogs() {
            try {
                await chrome.storage.local.set({
                    [this.logsKey]: []
                });
                return { success: true };
            } catch (error) {
                console.error('Failed to clear logs:', error);
                return { success: false, error: error.message };
            }
        }
    }

    // Export to global scope
    window.GroupCommandsStorage = GroupCommandsStorage;


})();

