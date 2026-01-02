/**
 * 规则匹配引擎
 * 负责规则加载、匹配和执行
 * 
 * @module RuleEngine
 * @version 1.0.0
 */

(function(window) {
    'use strict';

    /**
     * 规则匹配引擎类
     */
    class RuleEngine {
        constructor() {
            this.rules = [];
            this.storage = null;
            this.rateLimitTracker = new Map(); // 频率限制追踪
            this.debug = false;
        }

        /**
         * 初始化引擎
         * @returns {Promise<boolean>} 是否成功
         */
        async init() {
            try {
                console.log('🚀 [RuleEngine] 初始化规则引擎...');

                // 初始化存储
                if (!this.storage) {
                    this.storage = new window.AutomationStorage();
                }

                // 加载规则
                await this.loadRules();

                console.log('✅ [RuleEngine] 规则引擎初始化完成');
                return true;

            } catch (error) {
                console.error('❌ [RuleEngine] 初始化失败:', error);
                return false;
            }
        }

        /**
         * 加载规则
         * @returns {Promise<Array>} 规则列表
         */
        async loadRules() {
            try {
                this.rules = await this.storage.getRules();

                // 按优先级排序（数字越小优先级越高）
                this.rules.sort((a, b) => (a.priority || 999) - (b.priority || 999));

                console.log(`✅ [RuleEngine] 已加载 ${this.rules.length} 条规则`);
                return this.rules;

            } catch (error) {
                console.error('❌ [RuleEngine] 加载规则失败:', error);
                return [];
            }
        }

        /**
         * 匹配消息
         * @param {Object} messageData - 消息数据
         * @returns {Promise<void>}
         */
        async match(messageData) {
            if (this.debug) {
                console.log('🔍 [RuleEngine] 开始匹配规则...', messageData);
            }

            let matchedCount = 0;

            for (const rule of this.rules) {
                // 跳过禁用的规则
                if (!rule.enabled) {
                    continue;
                }

                try {
                    // 检查是否匹配
                    if (await this.isMatch(rule, messageData)) {
                        matchedCount++;
                        
                        console.log(`✅ [RuleEngine] 规则匹配成功: ${rule.name}`);

                        // 执行动作
                        await this.executeActions(rule, messageData);

                        // 更新统计
                        rule.stats.triggered++;
                        rule.stats.lastTriggered = new Date().toISOString();

                        // 保存更新后的规则
                        await this.storage.saveRule(rule);

                        // 如果设置为匹配后停止，则跳出循环
                        if (rule.stopOnMatch) {
                            if (this.debug) {
                                console.log('⏹️ [RuleEngine] 规则设置了stopOnMatch，停止匹配');
                            }
                            break;
                        }
                    }
                } catch (error) {
                    console.error(`❌ [RuleEngine] 规则 "${rule.name}" 执行失败:`, error);
                    
                    // 更新失败统计
                    rule.stats.failed++;
                    await this.storage.saveRule(rule);
                }
            }

            if (this.debug && matchedCount === 0) {
                console.log('ℹ️ [RuleEngine] 没有匹配的规则');
            }
        }

        /**
         * 检查规则是否匹配
         * @param {Object} rule - 规则对象
         * @param {Object} messageData - 消息数据
         * @returns {Promise<boolean>} 是否匹配
         */
        async isMatch(rule, messageData) {
            // 1. 检查过滤条件
            if (!this.checkFilters(rule, messageData)) {
                return false;
            }

            // 2. 检查触发条件
            return this.checkTriggers(rule, messageData);
        }

        /**
         * 检查过滤条件
         * @param {Object} rule - 规则对象
         * @param {Object} messageData - 消息数据
         * @returns {boolean} 是否通过过滤
         */
        checkFilters(rule, messageData) {
            const filters = rule.filters || {};

            // 联系人白名单
            if (filters.allowedContacts && filters.allowedContacts.length > 0) {
                if (!filters.allowedContacts.includes(messageData.from)) {
                    if (this.debug) {
                        console.log('❌ [RuleEngine] 不在白名单中:', messageData.from);
                    }
                    return false;
                }
            }

            // 联系人黑名单
            if (filters.blockedContacts && filters.blockedContacts.includes(messageData.from)) {
                if (this.debug) {
                    console.log('❌ [RuleEngine] 在黑名单中:', messageData.from);
                }
                return false;
            }

            // 仅群组
            if (filters.groupsOnly && !messageData.isGroup) {
                if (this.debug) {
                    console.log('❌ [RuleEngine] 仅群组规则，当前为私聊');
                }
                return false;
            }

            // 仅私聊
            if (filters.privateOnly && messageData.isGroup) {
                if (this.debug) {
                    console.log('❌ [RuleEngine] 仅私聊规则，当前为群组');
                }
                return false;
            }

            // 允许的群组列表
            if (filters.allowedGroups && filters.allowedGroups.length > 0) {
                if (!messageData.isGroup || !filters.allowedGroups.includes(messageData.chatId)) {
                    if (this.debug) {
                        console.log('❌ [RuleEngine] 不在允许的群组列表中');
                    }
                    return false;
                }
            }

            // 时间限制
            if (filters.timeRestriction && filters.timeRestriction.enabled) {
                if (!this.checkTimeRestriction(filters.timeRestriction)) {
                    if (this.debug) {
                        console.log('❌ [RuleEngine] 不在允许的时间段内');
                    }
                    return false;
                }
            }

            // 频率限制
            if (filters.rateLimit && filters.rateLimit.enabled) {
                if (!this.checkRateLimit(rule.id, messageData.from, filters.rateLimit)) {
                    if (this.debug) {
                        console.log('❌ [RuleEngine] 触发频率限制');
                    }
                    return false;
                }
            }

            return true;
        }

        /**
         * 检查时间限制
         * @param {Object} timeRestriction - 时间限制配置
         * @returns {boolean} 是否在允许的时间内
         */
        checkTimeRestriction(timeRestriction) {
            const now = new Date();
            const hour = now.getHours();
            const dayOfWeek = now.getDay();

            // 检查小时范围
            if (hour < timeRestriction.startHour || hour >= timeRestriction.endHour) {
                return false;
            }

            // 检查星期几
            if (timeRestriction.daysOfWeek && timeRestriction.daysOfWeek.length > 0) {
                if (!timeRestriction.daysOfWeek.includes(dayOfWeek)) {
                    return false;
                }
            }

            return true;
        }

        /**
         * 检查频率限制
         * @param {string} ruleId - 规则ID
         * @param {string} contactId - 联系人ID
         * @param {Object} rateLimit - 频率限制配置
         * @returns {boolean} 是否允许触发
         */
        checkRateLimit(ruleId, contactId, rateLimit) {
            const key = `${ruleId}_${contactId}`;
            const now = Date.now();
            const periodMs = rateLimit.periodMinutes * 60 * 1000;

            if (!this.rateLimitTracker.has(key)) {
                this.rateLimitTracker.set(key, []);
            }

            const timestamps = this.rateLimitTracker.get(key);

            // 清理过期的时间戳
            const validTimestamps = timestamps.filter(t => now - t < periodMs);
            this.rateLimitTracker.set(key, validTimestamps);

            // 检查是否超过限制
            if (validTimestamps.length >= rateLimit.maxPerContact) {
                return false;
            }

            // 记录本次触发
            validTimestamps.push(now);
            this.rateLimitTracker.set(key, validTimestamps);

            return true;
        }

        /**
         * 检查触发条件
         * @param {Object} rule - 规则对象
         * @param {Object} messageData - 消息数据
         * @returns {boolean} 是否触发
         */
        checkTriggers(rule, messageData) {
            const triggers = rule.triggers || {};
            const messageBody = triggers.caseSensitive
                ? messageData.body
                : messageData.body.toLowerCase();

            switch (triggers.type) {
                case 'keyword':
                    return this.matchKeywords(triggers.keywords, messageBody, triggers.caseSensitive);

                case 'regex':
                    return this.matchRegex(triggers.regex, messageBody);

                case 'contains':
                    const text = triggers.caseSensitive ? triggers.text : triggers.text.toLowerCase();
                    return messageBody.includes(text);

                case 'startsWith':
                    const startText = triggers.caseSensitive ? triggers.text : triggers.text.toLowerCase();
                    return messageBody.startsWith(startText);

                case 'endsWith':
                    const endText = triggers.caseSensitive ? triggers.text : triggers.text.toLowerCase();
                    return messageBody.endsWith(endText);

                case 'exact':
                    const exactText = triggers.caseSensitive ? triggers.exactMatch : triggers.exactMatch.toLowerCase();
                    return messageBody === exactText;

                default:
                    console.warn('⚠️ [RuleEngine] 未知的触发类型:', triggers.type);
                    return false;
            }
        }

        /**
         * 关键词匹配
         * @param {Array} keywords - 关键词列表
         * @param {string} messageBody - 消息内容
         * @param {boolean} caseSensitive - 是否区分大小写
         * @returns {boolean} 是否匹配
         */
        matchKeywords(keywords, messageBody, caseSensitive) {
            if (!keywords || keywords.length === 0) {
                return false;
            }

            return keywords.some(keyword => {
                const normalizedKeyword = caseSensitive ? keyword : keyword.toLowerCase();
                return messageBody.includes(normalizedKeyword);
            });
        }

        /**
         * 正则表达式匹配
         * @param {string} regexPattern - 正则表达式
         * @param {string} messageBody - 消息内容
         * @returns {boolean} 是否匹配
         */
        matchRegex(regexPattern, messageBody) {
            try {
                const regex = new RegExp(regexPattern, 'i');
                return regex.test(messageBody);
            } catch (error) {
                console.error('❌ [RuleEngine] 正则表达式错误:', error);
                return false;
            }
        }

        /**
         * 执行规则动作
         * @param {Object} rule - 规则对象
         * @param {Object} messageData - 消息数据
         * @returns {Promise<void>}
         */
        async executeActions(rule, messageData) {
            const actions = rule.actions || [];

            for (const action of actions) {
                try {
                    // 延迟执行（模拟人工）
                    if (action.delay && action.delay > 0) {
                        await this.sleep(action.delay);
                    }

                    // 根据动作类型执行
                    switch (action.type) {
                        case 'reply':
                            await this.sendReply(action, messageData);
                            rule.stats.success++;
                            break;

                        case 'mark_read':
                            await this.markAsRead(messageData);
                            break;

                        default:
                            console.warn('⚠️ [RuleEngine] 未知的动作类型:', action.type);
                    }

                    // 记录历史
                    await this.storage.addHistory({
                        ruleId: rule.id,
                        ruleName: rule.name,
                        from: messageData.from,
                        fromName: messageData.fromName,
                        message: messageData.body,
                        actionType: action.type,
                        success: true
                    });

                } catch (error) {
                    console.error('❌ [RuleEngine] 执行动作失败:', error);
                    rule.stats.failed++;

                    // 记录失败历史
                    await this.storage.addHistory({
                        ruleId: rule.id,
                        ruleName: rule.name,
                        from: messageData.from,
                        fromName: messageData.fromName,
                        message: messageData.body,
                        actionType: action.type,
                        success: false,
                        error: error.message
                    });
                }
            }
        }

        /**
         * 发送回复
         * @param {Object} action - 动作配置
         * @param {Object} messageData - 消息数据
         * @returns {Promise<void>}
         */
        async sendReply(action, messageData) {
            if (!window.ReplySender) {
                throw new Error('ReplySender not available');
            }

            // 变量替换
            let replyText = action.content.text;

            if (action.variables) {
                replyText = this.replaceVariables(replyText, action.variables, messageData);
            }

            // 调用回复发送器
            const sender = new window.ReplySender();
            await sender.send({
                chatId: messageData.chatId,
                text: replyText,
                quoteMessageId: action.content.quoteOriginal ? messageData.id : null
            });

            console.log('✅ [RuleEngine] 自动回复已发送');
        }

        /**
         * 变量替换
         * @param {string} text - 原始文本
         * @param {Object} variables - 变量映射
         * @param {Object} messageData - 消息数据
         * @returns {string} 替换后的文本
         */
        replaceVariables(text, variables, messageData) {
            let result = text;

            for (const [placeholder, field] of Object.entries(variables)) {
                let value = '';

                switch (field) {
                    case 'fromName':
                        value = messageData.fromName;
                        break;
                    case 'currentTime':
                        value = new Date().toLocaleTimeString();
                        break;
                    case 'currentDate':
                        value = new Date().toLocaleDateString();
                        break;
                    case 'message':
                        value = messageData.body;
                        break;
                    default:
                        value = messageData[field] || '';
                }

                result = result.replace(new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), value);
            }

            return result;
        }

        /**
         * 标记为已读
         * @param {Object} messageData - 消息数据
         * @returns {Promise<void>}
         */
        async markAsRead(messageData) {
            if (!window.WPP || !window.WPP.chat) {
                throw new Error('WPP.chat not available');
            }

            await WPP.chat.markIsRead(messageData.chatId);
            console.log('✅ [RuleEngine] 消息已标记为已读');
        }

        /**
         * 睡眠函数
         * @param {number} ms - 毫秒
         * @returns {Promise<void>}
         */
        sleep(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }

        /**
         * 获取引擎状态
         * @returns {Object} 状态信息
         */
        getStatus() {
            return {
                rulesCount: this.rules.length,
                enabledRules: this.rules.filter(r => r.enabled).length,
                rateLimitTrackerSize: this.rateLimitTracker.size
            };
        }

        /**
         * 清理资源
         */
        cleanup() {
            this.rules = [];
            this.rateLimitTracker.clear();
            console.log('✅ [RuleEngine] 资源已清理');
        }
    }

    // 暴露到全局
    window.RuleEngine = RuleEngine;

    console.log('✅ [RuleEngine] 规则匹配引擎已加载');

})(window);

