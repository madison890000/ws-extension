/**
 * Webhook Integration Module - Storage
 * Webhook集成模块 - 数据存储
 */

(function() {
    'use strict';

    class WebhookStorage {
        constructor() {
            this.storageKey = 'webhook_configs';
            this.logsKey = 'webhook_logs';
            this.maxLogs = 1000; // 最多保存1000条日志
        }

        /**
         * Get all webhook configurations
         */
        async getConfigs() {
            try {
                const result = await chrome.storage.local.get(this.storageKey);
                return result[this.storageKey] || {
                    incoming: [],
                    outgoing: [],
                    settings: this.getDefaultSettings()
                };
            } catch (error) {
                console.error('Failed to get webhook configs:', error);
                return {
                    incoming: [],
                    outgoing: [],
                    settings: this.getDefaultSettings()
                };
            }
        }

        /**
         * Save webhook configurations
         */
        async saveConfigs(configs) {
            try {
                await chrome.storage.local.set({
                    [this.storageKey]: configs
                });
                return { success: true };
            } catch (error) {
                console.error('Failed to save webhook configs:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Add incoming webhook
         */
        async addIncomingWebhook(webhook) {
            try {
                const configs = await this.getConfigs();
                
                // Generate ID
                webhook.id = webhook.id || this.generateId();
                webhook.createdAt = new Date().toISOString();
                webhook.updatedAt = new Date().toISOString();
                
                configs.incoming.push(webhook);
                await this.saveConfigs(configs);
                
                return { success: true, webhook };
            } catch (error) {
                console.error('Failed to add incoming webhook:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Update incoming webhook
         */
        async updateIncomingWebhook(id, updates) {
            try {
                const configs = await this.getConfigs();
                const index = configs.incoming.findIndex(w => w.id === id);
                
                if (index === -1) {
                    return { success: false, error: 'Webhook not found' };
                }
                
                configs.incoming[index] = {
                    ...configs.incoming[index],
                    ...updates,
                    updatedAt: new Date().toISOString()
                };
                
                await this.saveConfigs(configs);
                return { success: true, webhook: configs.incoming[index] };
            } catch (error) {
                console.error('Failed to update incoming webhook:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Delete incoming webhook
         */
        async deleteIncomingWebhook(id) {
            try {
                const configs = await this.getConfigs();
                configs.incoming = configs.incoming.filter(w => w.id !== id);
                await this.saveConfigs(configs);
                return { success: true };
            } catch (error) {
                console.error('Failed to delete incoming webhook:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Add outgoing webhook
         */
        async addOutgoingWebhook(webhook) {
            try {
                const configs = await this.getConfigs();
                
                webhook.id = webhook.id || this.generateId();
                webhook.createdAt = new Date().toISOString();
                webhook.updatedAt = new Date().toISOString();
                
                configs.outgoing.push(webhook);
                await this.saveConfigs(configs);
                
                return { success: true, webhook };
            } catch (error) {
                console.error('Failed to add outgoing webhook:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Update outgoing webhook
         */
        async updateOutgoingWebhook(id, updates) {
            try {
                const configs = await this.getConfigs();
                const index = configs.outgoing.findIndex(w => w.id === id);
                
                if (index === -1) {
                    return { success: false, error: 'Webhook not found' };
                }
                
                configs.outgoing[index] = {
                    ...configs.outgoing[index],
                    ...updates,
                    updatedAt: new Date().toISOString()
                };
                
                await this.saveConfigs(configs);
                return { success: true, webhook: configs.outgoing[index] };
            } catch (error) {
                console.error('Failed to update outgoing webhook:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Delete outgoing webhook
         */
        async deleteOutgoingWebhook(id) {
            try {
                const configs = await this.getConfigs();
                configs.outgoing = configs.outgoing.filter(w => w.id !== id);
                await this.saveConfigs(configs);
                return { success: true };
            } catch (error) {
                console.error('Failed to delete outgoing webhook:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Update webhook settings
         */
        async updateSettings(settings) {
            try {
                const configs = await this.getConfigs();
                configs.settings = {
                    ...configs.settings,
                    ...settings
                };
                await this.saveConfigs(configs);
                return { success: true, settings: configs.settings };
            } catch (error) {
                console.error('Failed to update settings:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Get webhook logs
         */
        async getLogs(filter = {}) {
            try {
                const result = await chrome.storage.local.get(this.logsKey);
                let logs = result[this.logsKey] || [];
                
                // Apply filters
                if (filter.status) {
                    logs = logs.filter(log => log.status === filter.status);
                }
                if (filter.webhookId) {
                    logs = logs.filter(log => log.webhookId === filter.webhookId);
                }
                if (filter.startDate) {
                    logs = logs.filter(log => new Date(log.timestamp) >= new Date(filter.startDate));
                }
                if (filter.endDate) {
                    logs = logs.filter(log => new Date(log.timestamp) <= new Date(filter.endDate));
                }
                
                // Sort by timestamp (newest first)
                logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
                
                return logs;
            } catch (error) {
                console.error('Failed to get logs:', error);
                return [];
            }
        }

        /**
         * Add log entry
         */
        async addLog(log) {
            try {
                const result = await chrome.storage.local.get(this.logsKey);
                let logs = result[this.logsKey] || [];
                
                // Add timestamp and ID
                log.id = this.generateId();
                log.timestamp = new Date().toISOString();
                
                logs.unshift(log); // Add to beginning
                
                // Keep only max logs
                if (logs.length > this.maxLogs) {
                    logs = logs.slice(0, this.maxLogs);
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
         * Clear all logs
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

        /**
         * Export logs as JSON
         */
        async exportLogs() {
            try {
                const logs = await this.getLogs();
                const data = JSON.stringify(logs, null, 2);
                const blob = new Blob([data], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                
                const a = document.createElement('a');
                a.href = url;
                a.download = `webhook-logs-${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                
                return { success: true };
            } catch (error) {
                console.error('Failed to export logs:', error);
                return { success: false, error: error.message };
            }
        }

        /**
         * Get default settings
         */
        getDefaultSettings() {
            return {
                retry: true,
                retryAttempts: 3,
                timeout: 30,
                validateSSL: true,
                format: 'json',
                headers: {},
                logRetention: 7 // days
            };
        }

        /**
         * Generate unique ID
         */
        generateId() {
            return Date.now().toString(36) + Math.random().toString(36).substr(2);
        }

        /**
         * Get statistics
         */
        async getStats() {
            try {
                const configs = await this.getConfigs();
                const logs = await this.getLogs();
                
                const stats = {
                    totalWebhooks: configs.incoming.length + configs.outgoing.length,
                    activeWebhooks: [...configs.incoming, ...configs.outgoing].filter(w => w.active).length,
                    totalRequests: logs.length,
                    successfulRequests: logs.filter(l => l.status === 'success').length,
                    failedRequests: logs.filter(l => l.status === 'failed').length,
                    pendingRequests: logs.filter(l => l.status === 'pending').length,
                    retryingRequests: logs.filter(l => l.status === 'retrying').length,
                    lastRequest: logs[0]?.timestamp || null
                };
                
                return stats;
            } catch (error) {
                console.error('Failed to get stats:', error);
                return null;
            }
        }
    }

    // Export to global scope
    window.WebhookStorage = WebhookStorage;


})();

