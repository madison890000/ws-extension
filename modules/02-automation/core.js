/**
 * 消息自动化核心逻辑
 * 整合所有子模块
 * 
 * @module AutomationCore
 * @version 1.0.0
 */

(function(window) {
    'use strict';

    /**
     * 自动化核心类
     */
    class AutomationCore {
        constructor() {
            // 子模块实例
            this.storage = null;
            this.listener = null;
            this.ruleEngine = null;
            this.locales = null;

            // 状态
            this.isInitialized = false;
            this.isRunning = false;

            // 设置
            this.settings = {
                enabled: true,
                globalDelay: 2000,
                enableLogs: true,
                enableStats: true,
                maxHistoryRecords: 1000
            };
        }

        /**
         * 初始化核心
         * @returns {Promise<boolean>} 是否成功
         */
        async init() {
            try {
                console.log('🚀 [AutomationCore] 初始化消息自动化核心...');

                // 检查依赖
                if (!this.checkDependencies()) {
                    throw new Error('Missing dependencies');
                }

                // 初始化子模块
                await this.initModules();

                // 加载设置
                await this.loadSettings();

                // 标记为已初始化
                this.isInitialized = true;

                console.log('✅ [AutomationCore] 核心初始化完成');

                // 如果设置为启用，自动启动
                if (this.settings.enabled) {
                    await this.start();
                }

                return true;

            } catch (error) {
                console.error('❌ [AutomationCore] 初始化失败:', error);
                return false;
            }
        }

        /**
         * 检查依赖
         * @returns {boolean} 是否满足依赖
         */
        checkDependencies() {
            const required = [
                'AutomationStorage',
                'MessageListener',
                'RuleEngine',
                'ReplySender',
                'AutomationLocales'
            ];

            for (const dep of required) {
                if (!window[dep]) {
                    console.error(`❌ [AutomationCore] 缺少依赖: ${dep}`);
                    return false;
                }
            }

            // 检查 WA-JS
            if (!window.WPP || !window.WPP.whatsapp) {
                console.error('❌ [AutomationCore] WA-JS 未加载');
                return false;
            }

            console.log('✅ [AutomationCore] 所有依赖满足');
            return true;
        }

        /**
         * 初始化子模块
         * @returns {Promise<void>}
         */
        async initModules() {
            console.log('🔧 [AutomationCore] 初始化子模块...');

            // 1. 数据存储
            this.storage = new window.AutomationStorage();
            console.log('✅ [AutomationCore] 存储模块已初始化');

            // 2. 多语言
            this.locales = window.AutomationLocales;
            console.log('✅ [AutomationCore] 多语言模块已初始化');

            // 3. 规则引擎
            this.ruleEngine = new window.RuleEngine();
            await this.ruleEngine.init();
            console.log('✅ [AutomationCore] 规则引擎已初始化');

            // 4. 消息监听器
            this.listener = new window.MessageListener();
            // 设置消息回调
            this.listener.setOnMessageCallback((messageData) => {
                this.onMessage(messageData);
            });
            console.log('✅ [AutomationCore] 消息监听器已初始化');
        }

        /**
         * 加载设置
         * @returns {Promise<void>}
         */
        async loadSettings() {
            try {
                const settings = await this.storage.getSettings();
                this.settings = { ...this.settings, ...settings };
                
                console.log('✅ [AutomationCore] 设置已加载', this.settings);
            } catch (error) {
                console.error('❌ [AutomationCore] 加载设置失败:', error);
            }
        }

        /**
         * 保存设置
         * @param {Object} newSettings - 新设置
         * @returns {Promise<boolean>} 是否成功
         */
        async saveSettings(newSettings) {
            try {
                this.settings = { ...this.settings, ...newSettings };
                await this.storage.saveSettings(this.settings);
                
                console.log('✅ [AutomationCore] 设置已保存');
                return true;
            } catch (error) {
                console.error('❌ [AutomationCore] 保存设置失败:', error);
                return false;
            }
        }

        /**
         * 启动自动化
         * @returns {Promise<boolean>} 是否成功
         */
        async start() {
            if (!this.isInitialized) {
                console.error('❌ [AutomationCore] 核心未初始化');
                return false;
            }

            if (this.isRunning) {
                console.log('⚠️ [AutomationCore] 自动化已在运行');
                return false;
            }

            try {
                console.log('🚀 [AutomationCore] 启动消息自动化...');

                // 启动消息监听器
                await this.listener.start();

                this.isRunning = true;

                console.log('✅ [AutomationCore] 消息自动化已启动');
                return true;

            } catch (error) {
                console.error('❌ [AutomationCore] 启动失败:', error);
                return false;
            }
        }

        /**
         * 停止自动化
         * @returns {boolean} 是否成功
         */
        stop() {
            if (!this.isRunning) {
                console.log('⚠️ [AutomationCore] 自动化未运行');
                return false;
            }

            try {
                console.log('⏹️ [AutomationCore] 停止消息自动化...');

                // 停止消息监听器
                this.listener.stop();

                this.isRunning = false;

                console.log('✅ [AutomationCore] 消息自动化已停止');
                return true;

            } catch (error) {
                console.error('❌ [AutomationCore] 停止失败:', error);
                return false;
            }
        }

        /**
         * 消息处理回调
         * @param {Object} messageData - 消息数据
         */
        async onMessage(messageData) {
            if (!this.settings.enabled) {
                return;
            }

            try {
                // 1. 传递给规则引擎处理（自动化规则）
                await this.ruleEngine.match(messageData);

                // 2. 触发事件给聊天机器人流程模块
                this.dispatchToChatbotFlow(messageData);

                // 3. 更新统计
                if (this.settings.enableStats) {
                    await this.updateStats();
                }

            } catch (error) {
                console.error('❌ [AutomationCore] 处理消息失败:', error);
            }
        }
        
        /**
         * 将消息分发给聊天机器人流程模块
         * @param {Object} messageData - 消息数据
         */
        dispatchToChatbotFlow(messageData) {
            try {
                // 跳过自己发送的消息
                if (messageData.fromMe === true) {
                    return;
                }
                
                // 触发 automation-message 事件
                const event = new CustomEvent('automation-message', {
                    detail: {
                        id: messageData.id, // 传递消息 ID 用于去重
                        messageId: messageData.id, // 备用字段
                        from: messageData.from || messageData.chatId,
                        message: messageData.body || messageData.message || '',
                        body: messageData.body,
                        type: messageData.type || 'chat',
                        chatId: messageData.chatId,
                        isGroup: messageData.isGroup || false,
                        fromMe: messageData.fromMe || false,
                        timestamp: messageData.timestamp || Date.now()
                    }
                });
                window.dispatchEvent(event);
            } catch (error) {
                console.error('❌ [AutomationCore] 分发消息到ChatbotFlow失败:', error);
            }
        }

        /**
         * 更新统计数据
         * @returns {Promise<void>}
         */
        async updateStats() {
            try {
                const rules = await this.storage.getRules();
                const stats = {
                    totalTriggered: 0,
                    totalSuccess: 0,
                    totalFailed: 0,
                    rulesCount: rules.length
                };

                rules.forEach(rule => {
                    if (rule.stats) {
                        stats.totalTriggered += rule.stats.triggered || 0;
                        stats.totalSuccess += rule.stats.success || 0;
                        stats.totalFailed += rule.stats.failed || 0;
                    }
                });

                await this.storage.updateStats(stats);

            } catch (error) {
                console.error('❌ [AutomationCore] 更新统计失败:', error);
            }
        }

        /**
         * 添加规则
         * @param {Object} rule - 规则对象
         * @returns {Promise<boolean>} 是否成功
         */
        async addRule(rule) {
            try {
                const success = await this.storage.saveRule(rule);
                
                if (success) {
                    // 重新加载规则
                    await this.ruleEngine.loadRules();
                    console.log('✅ [AutomationCore] 规则已添加');
                }
                
                return success;
            } catch (error) {
                console.error('❌ [AutomationCore] 添加规则失败:', error);
                return false;
            }
        }

        /**
         * 更新规则
         * @param {string} ruleId - 规则ID
         * @param {Object} updates - 更新内容
         * @returns {Promise<boolean>} 是否成功
         */
        async updateRule(ruleId, updates) {
            try {
                const rule = await this.storage.getRule(ruleId);
                
                if (!rule) {
                    console.error('❌ [AutomationCore] 规则不存在:', ruleId);
                    return false;
                }

                const updatedRule = { ...rule, ...updates };
                const success = await this.storage.saveRule(updatedRule);

                if (success) {
                    // 重新加载规则
                    await this.ruleEngine.loadRules();
                    console.log('✅ [AutomationCore] 规则已更新');
                }

                return success;
            } catch (error) {
                console.error('❌ [AutomationCore] 更新规则失败:', error);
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
                const success = await this.storage.deleteRule(ruleId);

                if (success) {
                    // 重新加载规则
                    await this.ruleEngine.loadRules();
                    console.log('✅ [AutomationCore] 规则已删除');
                }

                return success;
            } catch (error) {
                console.error('❌ [AutomationCore] 删除规则失败:', error);
                return false;
            }
        }

        /**
         * 获取所有规则
         * @returns {Promise<Array>} 规则列表
         */
        async getRules() {
            return await this.storage.getRules();
        }

        /**
         * 获取单个规则
         * @param {string} ruleId - 规则ID
         * @returns {Promise<Object|null>} 规则对象
         */
        async getRule(ruleId) {
            return await this.storage.getRule(ruleId);
        }

        /**
         * 获取历史记录
         * @param {Object} options - 查询选项
         * @returns {Promise<Array>} 历史记录列表
         */
        async getHistory(options = {}) {
            return await this.storage.getHistory(options);
        }

        /**
         * 清空历史记录
         * @returns {Promise<boolean>} 是否成功
         */
        async clearHistory() {
            return await this.storage.clearHistory();
        }

        /**
         * 获取统计数据
         * @returns {Promise<Object>} 统计对象
         */
        async getStats() {
            return await this.storage.getStats();
        }

        /**
         * 导出所有数据
         * @returns {Promise<Object>} 所有数据
         */
        async exportData() {
            return await this.storage.exportAll();
        }

        /**
         * 导入数据
         * @param {Object} data - 导入的数据
         * @returns {Promise<boolean>} 是否成功
         */
        async importData(data) {
            try {
                const success = await this.storage.importAll(data);

                if (success) {
                    // 重新加载规则
                    await this.ruleEngine.loadRules();
                    console.log('✅ [AutomationCore] 数据导入成功');
                }

                return success;
            } catch (error) {
                console.error('❌ [AutomationCore] 导入数据失败:', error);
                return false;
            }
        }

        /**
         * 获取系统状态
         * @returns {Object} 状态信息
         */
        getStatus() {
            return {
                initialized: this.isInitialized,
                running: this.isRunning,
                settings: this.settings,
                listener: this.listener ? this.listener.getStatus() : null,
                ruleEngine: this.ruleEngine ? this.ruleEngine.getStatus() : null
            };
        }

        /**
         * 测试规则
         * @param {Object} rule - 规则对象
         * @param {string} testMessage - 测试消息
         * @returns {boolean} 是否匹配
         */
        testRule(rule, testMessage) {
            try {
                const testData = {
                    from: 'test_user',
                    fromName: '测试用户',
                    chatId: 'test_chat',
                    type: 'chat',
                    isGroup: false,
                    body: testMessage,
                    timestamp: Date.now()
                };

                return this.ruleEngine.checkTriggers(rule, testData);
            } catch (error) {
                console.error('❌ [AutomationCore] 测试规则失败:', error);
                return false;
            }
        }

        /**
         * 清理资源
         */
        cleanup() {
            if (this.isRunning) {
                this.stop();
            }

            if (this.listener) {
                this.listener.cleanup();
            }

            if (this.ruleEngine) {
                this.ruleEngine.cleanup();
            }

            this.isInitialized = false;

            console.log('✅ [AutomationCore] 资源已清理');
        }
    }

    // 暴露到全局
    window.AutomationCore = AutomationCore;

    console.log('✅ [AutomationCore] 核心模块已加载');

})(window);
