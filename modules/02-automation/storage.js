/**
 * 数据存储管理器
 * 负责规则、历史记录和统计数据的持久化存储
 * 
 * @module AutomationStorage
 * @version 1.0.0
 */

(function(window) {
    'use strict';

    /**
     * 数据存储管理类
     */
    class AutomationStorage {
        constructor() {
            this.storageKeys = {
                rules: 'automation_rules',
                history: 'automation_history',
                stats: 'automation_stats',
                settings: 'automation_settings'
            };
        }

        /**
         * 获取所有规则
         * @returns {Promise<Array>} 规则列表
         */
        async getRules() {
            try {
                const result = await chrome.storage.local.get(this.storageKeys.rules);
                const rules = result[this.storageKeys.rules] || [];
                
                console.log(`✅ [Storage] 加载了 ${rules.length} 条规则`);
                return rules;
            } catch (error) {
                console.error('❌ [Storage] 获取规则失败:', error);
                return [];
            }
        }

        /**
         * 保存单个规则
         * @param {Object} rule - 规则对象
         * @returns {Promise<boolean>} 是否成功
         */
        async saveRule(rule) {
            try {
                const rules = await this.getRules();
                
                // 确保规则有唯一ID
                if (!rule.id) {
                    rule.id = 'rule_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                }
                
                // 添加创建时间
                if (!rule.createdAt) {
                    rule.createdAt = new Date().toISOString();
                }
                
                // 更新时间
                rule.updatedAt = new Date().toISOString();
                
                // 初始化统计信息
                if (!rule.stats) {
                    rule.stats = {
                        triggered: 0,
                        success: 0,
                        failed: 0,
                        lastTriggered: null
                    };
                }
                
                // 查找是否已存在
                const index = rules.findIndex(r => r.id === rule.id);
                
                if (index >= 0) {
                    // 更新现有规则
                    rules[index] = rule;
                    console.log(`✅ [Storage] 更新规则: ${rule.name}`);
                } else {
                    // 添加新规则
                    rules.push(rule);
                    console.log(`✅ [Storage] 新增规则: ${rule.name}`);
                }
                
                // 保存到存储
                await chrome.storage.local.set({
                    [this.storageKeys.rules]: rules
                });
                
                return true;
            } catch (error) {
                console.error('❌ [Storage] 保存规则失败:', error);
                return false;
            }
        }

        /**
         * 批量保存规则
         * @param {Array} rules - 规则列表
         * @returns {Promise<boolean>} 是否成功
         */
        async saveRules(rules) {
            try {
                await chrome.storage.local.set({
                    [this.storageKeys.rules]: rules
                });
                
                console.log(`✅ [Storage] 批量保存了 ${rules.length} 条规则`);
                return true;
            } catch (error) {
                console.error('❌ [Storage] 批量保存规则失败:', error);
                return false;
            }
        }

        /**
         * 删除规则
         * @param {string} ruleId - 规则ID
         * @returns {Promise<boolean>} 是否成功
         */
        async deleteRule(ruleId) {
            try {
                const rules = await this.getRules();
                const filtered = rules.filter(r => r.id !== ruleId);
                
                await chrome.storage.local.set({
                    [this.storageKeys.rules]: filtered
                });
                
                console.log(`✅ [Storage] 删除规则: ${ruleId}`);
                return true;
            } catch (error) {
                console.error('❌ [Storage] 删除规则失败:', error);
                return false;
            }
        }

        /**
         * 获取单个规则
         * @param {string} ruleId - 规则ID
         * @returns {Promise<Object|null>} 规则对象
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
         * @param {Object} record - 历史记录对象
         * @returns {Promise<boolean>} 是否成功
         */
        async addHistory(record) {
            try {
                const result = await chrome.storage.local.get(this.storageKeys.history);
                const history = result[this.storageKeys.history] || [];
                
                // 添加时间戳
                record.timestamp = record.timestamp || new Date().toISOString();
                record.id = 'history_' + Date.now();
                
                // 限制历史记录数量（最多保留1000条）
                if (history.length >= 1000) {
                    history.shift(); // 删除最旧的记录
                }
                
                history.push(record);
                
                await chrome.storage.local.set({
                    [this.storageKeys.history]: history
                });
                
                return true;
            } catch (error) {
                console.error('❌ [Storage] 添加历史记录失败:', error);
                return false;
            }
        }

        /**
         * 获取历史记录
         * @param {Object} options - 查询选项
         * @returns {Promise<Array>} 历史记录列表
         */
        async getHistory(options = {}) {
            try {
                const result = await chrome.storage.local.get(this.storageKeys.history);
                let history = result[this.storageKeys.history] || [];
                
                // 过滤
                if (options.ruleId) {
                    history = history.filter(h => h.ruleId === options.ruleId);
                }
                
                if (options.from) {
                    history = history.filter(h => h.from === options.from);
                }
                
                if (options.success !== undefined) {
                    history = history.filter(h => h.success === options.success);
                }
                
                // 限制数量
                if (options.limit) {
                    history = history.slice(-options.limit);
                }
                
                // 按时间倒序
                history.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
                
                return history;
            } catch (error) {
                console.error('❌ [Storage] 获取历史记录失败:', error);
                return [];
            }
        }

        /**
         * 清空历史记录
         * @returns {Promise<boolean>} 是否成功
         */
        async clearHistory() {
            try {
                await chrome.storage.local.set({
                    [this.storageKeys.history]: []
                });
                
                console.log('✅ [Storage] 历史记录已清空');
                return true;
            } catch (error) {
                console.error('❌ [Storage] 清空历史记录失败:', error);
                return false;
            }
        }

        /**
         * 获取统计数据
         * @returns {Promise<Object>} 统计对象
         */
        async getStats() {
            try {
                const result = await chrome.storage.local.get(this.storageKeys.stats);
                return result[this.storageKeys.stats] || {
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
         * @param {Object} updates - 更新的字段
         * @returns {Promise<boolean>} 是否成功
         */
        async updateStats(updates) {
            try {
                const stats = await this.getStats();
                const newStats = {
                    ...stats,
                    ...updates,
                    lastUpdated: new Date().toISOString()
                };
                
                await chrome.storage.local.set({
                    [this.storageKeys.stats]: newStats
                });
                
                return true;
            } catch (error) {
                console.error('❌ [Storage] 更新统计数据失败:', error);
                return false;
            }
        }

        /**
         * 获取设置
         * @returns {Promise<Object>} 设置对象
         */
        async getSettings() {
            try {
                const result = await chrome.storage.local.get(this.storageKeys.settings);
                return result[this.storageKeys.settings] || {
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
         * @param {Object} settings - 设置对象
         * @returns {Promise<boolean>} 是否成功
         */
        async saveSettings(settings) {
            try {
                await chrome.storage.local.set({
                    [this.storageKeys.settings]: settings
                });
                
                console.log('✅ [Storage] 设置已保存');
                return true;
            } catch (error) {
                console.error('❌ [Storage] 保存设置失败:', error);
                return false;
            }
        }

        /**
         * 导出所有数据
         * @returns {Promise<Object>} 所有数据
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
         * @param {Object} data - 导入的数据
         * @returns {Promise<boolean>} 是否成功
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
         * @returns {Promise<boolean>} 是否成功
         */
        async clearAll() {
            try {
                await chrome.storage.local.remove([
                    this.storageKeys.rules,
                    this.storageKeys.history,
                    this.storageKeys.stats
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
    
    console.log('✅ [Storage] 数据存储模块已加载');

})(window);

