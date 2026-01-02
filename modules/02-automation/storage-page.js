/**
 * 数据存储管理器 - 页面上下文版本
 * 通过 postMessage 桥接访问 Chrome Storage
 * 
 * @module AutomationStorage
 * @version 1.0.0
 */

(function(window) {
    'use strict';

    /**
     * 存储客户端 - 通过 postMessage 访问 Chrome Storage
     */
    class StorageClient {
        constructor() {
            this.pendingRequests = new Map();
            this.requestIdCounter = 0;
            this.setupMessageListener();
        }

        setupMessageListener() {
            window.addEventListener('message', (event) => {
                if (event.source !== window) return;
                if (!event.data || event.data.type !== 'AUTOMATION_STORAGE_RESPONSE') return;

                const { requestId, success, result, error } = event.data;
                const pending = this.pendingRequests.get(requestId);

                if (pending) {
                    this.pendingRequests.delete(requestId);
                    if (success) {
                        pending.resolve(result);
                    } else {
                        pending.reject(new Error(error));
                    }
                }
            });
        }

        sendRequest(action, data = {}) {
            return new Promise((resolve, reject) => {
                const requestId = ++this.requestIdCounter;
                
                this.pendingRequests.set(requestId, { resolve, reject });

                // 设置超时
                setTimeout(() => {
                    if (this.pendingRequests.has(requestId)) {
                        this.pendingRequests.delete(requestId);
                        reject(new Error('Storage request timeout'));
                    }
                }, 5000);

                // 发送请求
                window.postMessage({
                    type: 'AUTOMATION_STORAGE_REQUEST',
                    requestId,
                    action,
                    ...data
                }, '*');
            });
        }

        async get(key) {
            const result = await this.sendRequest('get', { key });
            return result[key];
        }

        async set(key, value) {
            return await this.sendRequest('set', { key, value });
        }

        async remove(key) {
            return await this.sendRequest('remove', { key });
        }

        async clear() {
            return await this.sendRequest('clear');
        }
    }

    /**
     * 数据存储管理类 - 页面上下文版本
     */
    class AutomationStorage {
        constructor() {
            this.client = new StorageClient();
            this.storageKeys = {
                rules: 'automation_rules',
                history: 'automation_history',
                stats: 'automation_stats',
                settings: 'automation_settings'
            };
        }

        /**
         * 获取所有规则
         */
        async getRules() {
            try {
                const rules = await this.client.get(this.storageKeys.rules) || [];
                console.log(`✅ [Storage] 加载了 ${rules.length} 条规则`);
                return rules;
            } catch (error) {
                console.error('❌ [Storage] 获取规则失败:', error);
                return [];
            }
        }

        /**
         * 保存单个规则
         */
        async saveRule(rule) {
            try {
                const rules = await this.getRules();
                
                if (!rule.id) {
                    rule.id = 'rule_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                }
                
                if (!rule.createdAt) {
                    rule.createdAt = new Date().toISOString();
                }
                
                rule.updatedAt = new Date().toISOString();
                
                if (!rule.stats) {
                    rule.stats = {
                        triggered: 0,
                        success: 0,
                        failed: 0,
                        lastTriggered: null
                    };
                }
                
                const index = rules.findIndex(r => r.id === rule.id);
                
                if (index >= 0) {
                    rules[index] = rule;
                    console.log(`✅ [Storage] 更新规则: ${rule.name}`);
                } else {
                    rules.push(rule);
                    console.log(`✅ [Storage] 新增规则: ${rule.name}`);
                }
                
                await this.client.set(this.storageKeys.rules, rules);
                return true;
            } catch (error) {
                console.error('❌ [Storage] 保存规则失败:', error);
                return false;
            }
        }

        /**
         * 批量保存规则
         */
        async saveRules(rules) {
            try {
                await this.client.set(this.storageKeys.rules, rules);
                console.log(`✅ [Storage] 批量保存了 ${rules.length} 条规则`);
                return true;
            } catch (error) {
                console.error('❌ [Storage] 批量保存规则失败:', error);
                return false;
            }
        }

        /**
         * 删除规则
         */
        async deleteRule(ruleId) {
            try {
                const rules = await this.getRules();
                const filtered = rules.filter(r => r.id !== ruleId);
                await this.client.set(this.storageKeys.rules, filtered);
                console.log(`✅ [Storage] 删除规则: ${ruleId}`);
                return true;
            } catch (error) {
                console.error('❌ [Storage] 删除规则失败:', error);
                return false;
            }
        }

        /**
         * 获取单个规则
         */
        async getRule(ruleId) {
            try {
                const rules = await this.getRules();
                return rules.find(r => r.id === ruleId) || null;
            } catch (error) {
                console.error('❌ [Storage] 获取规则失败:', error);
                return null;
            }
        }

        /**
         * 添加历史记录
         */
        async addHistory(record) {
            try {
                const history = await this.client.get(this.storageKeys.history) || [];
                
                record.timestamp = record.timestamp || new Date().toISOString();
                record.id = 'history_' + Date.now();
                
                if (history.length >= 1000) {
                    history.shift();
                }
                
                history.push(record);
                await this.client.set(this.storageKeys.history, history);
                return true;
            } catch (error) {
                console.error('❌ [Storage] 添加历史记录失败:', error);
                return false;
            }
        }

        /**
         * 获取历史记录
         */
        async getHistory(options = {}) {
            try {
                let history = await this.client.get(this.storageKeys.history) || [];
                
                if (options.ruleId) {
                    history = history.filter(h => h.ruleId === options.ruleId);
                }
                
                if (options.from) {
                    history = history.filter(h => h.from === options.from);
                }
                
                if (options.success !== undefined) {
                    history = history.filter(h => h.success === options.success);
                }
                
                if (options.limit) {
                    history = history.slice(-options.limit);
                }
                
                history.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
                return history;
            } catch (error) {
                console.error('❌ [Storage] 获取历史记录失败:', error);
                return [];
            }
        }

        /**
         * 清空历史记录
         */
        async clearHistory() {
            try {
                await this.client.set(this.storageKeys.history, []);
                console.log('✅ [Storage] 历史记录已清空');
                return true;
            } catch (error) {
                console.error('❌ [Storage] 清空历史记录失败:', error);
                return false;
            }
        }

        /**
         * 获取统计数据
         */
        async getStats() {
            try {
                const stats = await this.client.get(this.storageKeys.stats);
                return stats || {
                    totalTriggered: 0,
                    totalSuccess: 0,
                    totalFailed: 0,
                    rulesCount: 0,
                    lastUpdated: null
                };
            } catch (error) {
                console.error('❌ [Storage] 获取统计数据失败:', error);
                return {
                    totalTriggered: 0,
                    totalSuccess: 0,
                    totalFailed: 0,
                    rulesCount: 0,
                    lastUpdated: null
                };
            }
        }

        /**
         * 更新统计数据
         */
        async updateStats(updates) {
            try {
                const stats = await this.getStats();
                const newStats = {
                    ...stats,
                    ...updates,
                    lastUpdated: new Date().toISOString()
                };
                await this.client.set(this.storageKeys.stats, newStats);
                return true;
            } catch (error) {
                console.error('❌ [Storage] 更新统计数据失败:', error);
                return false;
            }
        }

        /**
         * 获取设置
         */
        async getSettings() {
            try {
                const settings = await this.client.get(this.storageKeys.settings);
                return settings || {
                    enabled: true,
                    globalDelay: 2000,
                    enableLogs: true,
                    enableStats: true,
                    maxHistoryRecords: 1000
                };
            } catch (error) {
                console.error('❌ [Storage] 获取设置失败:', error);
                return {
                    enabled: true,
                    globalDelay: 2000,
                    enableLogs: true,
                    enableStats: true,
                    maxHistoryRecords: 1000
                };
            }
        }

        /**
         * 保存设置
         */
        async saveSettings(settings) {
            try {
                await this.client.set(this.storageKeys.settings, settings);
                console.log('✅ [Storage] 设置已保存');
                return true;
            } catch (error) {
                console.error('❌ [Storage] 保存设置失败:', error);
                return false;
            }
        }

        /**
         * 导出所有数据
         */
        async exportAll() {
            try {
                const [rules, history, stats, settings] = await Promise.all([
                    this.getRules(),
                    this.getHistory(),
                    this.getStats(),
                    this.getSettings()
                ]);
                
                return {
                    rules,
                    history,
                    stats,
                    settings,
                    exportedAt: new Date().toISOString(),
                    version: '1.0.0'
                };
            } catch (error) {
                console.error('❌ [Storage] 导出数据失败:', error);
                return null;
            }
        }

        /**
         * 导入数据
         */
        async importAll(data) {
            try {
                if (data.rules) {
                    await this.saveRules(data.rules);
                }
                
                if (data.settings) {
                    await this.saveSettings(data.settings);
                }
                
                console.log('✅ [Storage] 数据导入成功');
                return true;
            } catch (error) {
                console.error('❌ [Storage] 导入数据失败:', error);
                return false;
            }
        }

        /**
         * 清空所有数据
         */
        async clearAll() {
            try {
                await Promise.all([
                    this.client.remove(this.storageKeys.rules),
                    this.client.remove(this.storageKeys.history),
                    this.client.remove(this.storageKeys.stats)
                ]);
                console.log('✅ [Storage] 所有数据已清空');
                return true;
            } catch (error) {
                console.error('❌ [Storage] 清空数据失败:', error);
                return false;
            }
        }
    }

    // 暴露到全局
    window.AutomationStorage = AutomationStorage;
    
    console.log('✅ [Storage-Page] 数据存储模块已加载（页面上下文）');

})(window);

