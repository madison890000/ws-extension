/**
 * 消息自动化模块 - 主入口
 * 统一的模块初始化和导出
 * 
 * @module AutomationModule
 * @version 1.0.0
 */

(function(window) {
    'use strict';

    /**
     * 自动化模块主类
     */
    class AutomationModule {
        constructor() {
            this.version = '1.0.0';
            this.name = 'Message Automation';
            this.core = null;
            this.ui = null;
            this.isLoaded = false;
        }

        /**
         * 初始化模块
         * @returns {Promise<boolean>} 是否成功
         */
        async init() {
            try {
                // 检查是否已初始化
                if (this.isLoaded) {
                    console.log('⚠️ [AutomationModule] 模块已初始化');
                    return true;
                }

                // 等待 WA-JS 就绪
                await this.waitForWAJS();

                // 初始化核心
                this.core = new window.AutomationCore();
                const coreInitSuccess = await this.core.init();

                if (!coreInitSuccess) {
                    throw new Error('Core initialization failed');
                }

                // 标记为已加载
                this.isLoaded = true;
                
                // 触发初始化完成事件
                window.dispatchEvent(new CustomEvent('automationModuleReady', {
                    detail: { module: this }
                }));

                return true;
                
            } catch (error) {
                console.error('❌ [AutomationModule] 初始化失败:', error);
                return false;
            }
        }

        /**
         * 等待 WA-JS 就绪
         * @returns {Promise<void>}
         */
        async waitForWAJS() {
            let attempts = 0;
            const maxAttempts = 30; // 30秒超时

            while (attempts < maxAttempts) {
                if (window.WPP && window.WPP.whatsapp && window.WPP.whatsapp.MsgStore) {
                    return;
                }

                await new Promise(resolve => setTimeout(resolve, 1000));
                attempts++;

                if (attempts % 5 === 0) {
                    console.log(`⏳ [AutomationModule] 仍在等待 WA-JS... (${attempts}/${maxAttempts})`);
                }
            }

            throw new Error('WA-JS not available after 30 seconds');
        }

        /**
         * 显示管理界面
         */
        show() {
            if (!this.isLoaded) {
                console.error('❌ [AutomationModule] 模块未初始化');
                return;
            }

            try {
                // 如果 UI 未加载，懒加载
                if (!this.ui && window.AutomationUI) {
                    this.ui = new window.AutomationUI(this.core);
                }

                if (this.ui) {
                    this.ui.show();
                } else {
                    console.warn('⚠️ [AutomationModule] UI模块未加载，使用简化界面');
                    this.showSimpleInterface();
                }

            } catch (error) {
                console.error('❌ [AutomationModule] 显示界面失败:', error);
            }
        }

        /**
         * 显示简化界面（当UI模块未加载时）
         */
        showSimpleInterface() {
            const stats = this.core.getStatus();
            const message = `
消息自动化系统
━━━━━━━━━━━━━━━━━━━━━━━━━━━

状态: ${stats.running ? '✅ 运行中' : '⏸️ 已停止'}
规则数: ${stats.ruleEngine?.rulesCount || 0}
启用规则: ${stats.ruleEngine?.enabledRules || 0}

操作:
• 启动: window.AutomationModule.start()
• 停止: window.AutomationModule.stop()
• 添加规则: window.AutomationModule.addRule(rule)
• 查看规则: window.AutomationModule.getRules()

━━━━━━━━━━━━━━━━━━━━━━━━━━━
            `.trim();

            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    title: '消息自动化',
                    html: `<pre style="text-align: left; font-size: 12px;">${message}</pre>`,
                    icon: 'info',
                    confirmButtonText: '确定'
                });
            } else if (typeof alertify !== 'undefined') {
                alertify.alert('消息自动化', message);
            } else {
                alert(message);
            }
        }

        /**
         * 启动自动化
         * @returns {Promise<boolean>} 是否成功
         */
        async start() {
            if (!this.isLoaded) {
                console.error('❌ [AutomationModule] 模块未初始化');
                return false;
            }

            return await this.core.start();
        }

        /**
         * 停止自动化
         * @returns {boolean} 是否成功
         */
        stop() {
            if (!this.isLoaded) {
                console.error('❌ [AutomationModule] 模块未初始化');
                return false;
            }

            return this.core.stop();
        }

        /**
         * 添加规则
         * @param {Object} rule - 规则对象
         * @returns {Promise<boolean>} 是否成功
         */
        async addRule(rule) {
            if (!this.isLoaded) {
                console.error('❌ [AutomationModule] 模块未初始化');
                return false;
            }

            return await this.core.addRule(rule);
        }

        /**
         * 更新规则
         * @param {string} ruleId - 规则ID
         * @param {Object} updates - 更新内容
         * @returns {Promise<boolean>} 是否成功
         */
        async updateRule(ruleId, updates) {
            if (!this.isLoaded) {
                console.error('❌ [AutomationModule] 模块未初始化');
                return false;
            }

            return await this.core.updateRule(ruleId, updates);
        }

        /**
         * 删除规则
         * @param {string} ruleId - 规则ID
         * @returns {Promise<boolean>} 是否成功
         */
        async deleteRule(ruleId) {
            if (!this.isLoaded) {
                console.error('❌ [AutomationModule] 模块未初始化');
                return false;
            }

            return await this.core.deleteRule(ruleId);
        }

        /**
         * 获取所有规则
         * @returns {Promise<Array>} 规则列表
         */
        async getRules() {
            if (!this.isLoaded) {
                console.error('❌ [AutomationModule] 模块未初始化');
                return [];
            }

            return await this.core.getRules();
        }

        /**
         * 获取历史记录
         * @param {Object} options - 查询选项
         * @returns {Promise<Array>} 历史记录列表
         */
        async getHistory(options = {}) {
            if (!this.isLoaded) {
                console.error('❌ [AutomationModule] 模块未初始化');
                return [];
            }

            return await this.core.getHistory(options);
        }

        /**
         * 获取统计数据
         * @returns {Promise<Object>} 统计对象
         */
        async getStats() {
            if (!this.isLoaded) {
                console.error('❌ [AutomationModule] 模块未初始化');
                return null;
            }

            return await this.core.getStats();
        }

        /**
         * 获取系统状态
         * @returns {Object} 状态信息
         */
        getStatus() {
            if (!this.isLoaded) {
                return {
                    loaded: false,
                    message: 'Module not initialized'
                };
            }

            return {
                loaded: true,
                version: this.version,
                ...this.core.getStatus()
            };
        }

        /**
         * 导出数据
         * @returns {Promise<Object>} 导出的数据
         */
        async exportData() {
            if (!this.isLoaded) {
                console.error('❌ [AutomationModule] 模块未初始化');
                return null;
            }

            return await this.core.exportData();
        }

        /**
         * 导入数据
         * @param {Object} data - 导入的数据
         * @returns {Promise<boolean>} 是否成功
         */
        async importData(data) {
            if (!this.isLoaded) {
                console.error('❌ [AutomationModule] 模块未初始化');
                return false;
            }

            return await this.core.importData(data);
        }

        /**
         * 测试规则
         * @param {Object} rule - 规则对象
         * @param {string} testMessage - 测试消息
         * @returns {boolean} 是否匹配
         */
        testRule(rule, testMessage) {
            if (!this.isLoaded) {
                console.error('❌ [AutomationModule] 模块未初始化');
                return false;
            }

            return this.core.testRule(rule, testMessage);
        }

        /**
         * 重新加载规则
         * @returns {Promise<boolean>} 是否成功
         */
        async reloadRules() {
            if (!this.isLoaded) {
                console.error('❌ [AutomationModule] 模块未初始化');
                return false;
            }

            try {
                await this.core.ruleEngine.loadRules();
                console.log('✅ [AutomationModule] 规则已重新加载');
                return true;
            } catch (error) {
                console.error('❌ [AutomationModule] 重新加载规则失败:', error);
                return false;
            }
        }

        /**
         * 清理资源
         */
        cleanup() {
            if (this.core) {
                this.core.cleanup();
            }

            if (this.ui) {
                this.ui.cleanup && this.ui.cleanup();
            }

            this.isLoaded = false;

            console.log('✅ [AutomationModule] 模块资源已清理');
        }

        /**
         * 获取模块信息
         * @returns {Object} 模块信息
         */
        getInfo() {
            return {
                name: this.name,
                version: this.version,
                loaded: this.isLoaded,
                author: 'WhatsUp+ Team',
                description: '智能消息自动化回复系统'
            };
        }
    }

    // 创建全局实例
    const automationModule = new AutomationModule();

    // 暴露到全局
    window.AutomationModule = automationModule;

    // 自动初始化（延迟5秒，确保页面完全加载）
    setTimeout(async () => {
        console.log('🚀 [AutomationModule] 开始自动初始化...');
        await automationModule.init();
    }, 5000);

    console.log('✅ [AutomationModule] 模块入口已加载');

})(window);
