/**
 * Group Automation - 群组自动化功能
 * 包含欢迎消息、内容过滤和垃圾信息检测
 */

(function() {
    'use strict';

    class GroupAutomation {
        constructor() {
            this.welcomeMessages = {};
            this.contentFilters = [];
            this.initialized = false;
        }

        async init() {
            if (this.initialized) return;
            
            await this.loadConfiguration();
            this.setupEventListeners();
            
            this.initialized = true;
            console.log('[GroupAutomation] ✅ Initialized');
        }

        // ========================================
        // 欢迎消息功能
        // ========================================

        /**
         * 设置群组欢迎消息
         * @param {string} groupId - 群组ID
         * @param {Object} config - 配置
         */
        setWelcomeMessage(groupId, config) {
            this.welcomeMessages[groupId] = {
                enabled: config.enabled !== false,
                message: config.message || 'Welcome to the group! 👋',
                mentionUser: config.mentionUser !== false,
                delay: config.delay || 2000, // 2秒延迟
                template: config.template || null
            };
            this.saveConfiguration();
            console.log('[GroupAutomation] Welcome message set for group:', groupId);
        }

        /**
         * 发送欢迎消息
         * @param {string} groupId - 群组ID
         * @param {Array} newMembers - 新成员列表
         */
        async sendWelcomeMessage(groupId, newMembers) {
            const config = this.welcomeMessages[groupId];
            if (!config || !config.enabled) return;

            try {
                await new Promise(resolve => setTimeout(resolve, config.delay));

                for (const member of newMembers) {
                    let message = config.message;
                    
                    // 替换模板变量
                    if (config.mentionUser) {
                        message = `@${member.id.user} ${message}`;
                    }
                    
                    // 使用WPP发送消息
                    if (window.WPP && window.WPP.chat) {
                        await window.WPP.chat.sendTextMessage(groupId, message, {
                            mentions: config.mentionUser ? [member.id] : []
                        });
                        console.log('[GroupAutomation] Welcome message sent to:', member.id.user);
                    }
                }
            } catch (error) {
                console.error('[GroupAutomation] Failed to send welcome message:', error);
            }
        }

        // ========================================
        // 内容过滤功能
        // ========================================

        /**
         * 添加内容过滤规则
         * @param {Object} filter - 过滤规则
         */
        addContentFilter(filter) {
            const rule = {
                id: Date.now().toString(),
                pattern: filter.pattern,
                type: filter.type || 'keyword', // keyword, regex, spam
                action: filter.action || 'delete', // delete, warn, ban
                groupIds: filter.groupIds || [], // 空数组表示所有群组
                enabled: filter.enabled !== false
            };
            
            this.contentFilters.push(rule);
            this.saveConfiguration();
            console.log('[GroupAutomation] Content filter added:', rule.id);
            return rule.id;
        }

        /**
         * 检查消息是否违规
         * @param {Object} message - 消息对象
         * @returns {Object|null} 违规规则或null
         */
        checkMessage(message) {
            if (!message.body) return null;

            for (const filter of this.contentFilters) {
                if (!filter.enabled) continue;
                
                // 检查是否适用于此群组
                if (filter.groupIds.length > 0 && !filter.groupIds.includes(message.from)) {
                    continue;
                }

                // 检查内容
                if (filter.type === 'keyword') {
                    if (message.body.toLowerCase().includes(filter.pattern.toLowerCase())) {
                        return filter;
                    }
                } else if (filter.type === 'regex') {
                    const regex = new RegExp(filter.pattern, 'i');
                    if (regex.test(message.body)) {
                        return filter;
                    }
                } else if (filter.type === 'spam') {
                    if (this.isSpam(message)) {
                        return filter;
                    }
                }
            }

            return null;
        }

        /**
         * 垃圾信息检测
         * @param {Object} message - 消息对象
         * @returns {boolean} 是否是垃圾信息
         */
        isSpam(message) {
            const spamPatterns = [
                /赚钱|兼职|刷单|点赞|投资|理财/i,
                /http[s]?:\/\/.*(\.tk|\.ml|\.ga|\.cf|\.gq)/i, // 可疑域名
                /(\d{11,})/g, // 长数字串
            ];

            for (const pattern of spamPatterns) {
                if (pattern.test(message.body)) {
                    return true;
                }
            }

            return false;
        }

        /**
         * 执行过滤动作
         * @param {Object} message - 消息对象
         * @param {Object} filter - 过滤规则
         */
        async executeFilterAction(message, filter) {
            try {
                switch (filter.action) {
                    case 'delete':
                        await this.deleteMessage(message);
                        console.log('[GroupAutomation] Message deleted:', message.id._serialized);
                        break;
                        
                    case 'warn':
                        await this.warnUser(message);
                        console.log('[GroupAutomation] Warning sent:', message.author);
                        break;
                        
                    case 'ban':
                        await this.banUser(message);
                        console.log('[GroupAutomation] User banned:', message.author);
                        break;
                }
            } catch (error) {
                console.error('[GroupAutomation] Failed to execute action:', error);
            }
        }

        async deleteMessage(message) {
            if (window.WPP && window.WPP.chat) {
                await window.WPP.chat.deleteMessage(message.from, [message.id._serialized], true);
            }
        }

        async warnUser(message) {
            if (window.WPP && window.WPP.chat) {
                const warning = `⚠️ Warning: Your message violated group rules.`;
                await window.WPP.chat.sendTextMessage(message.from, warning, {
                    quotedMsg: message.id._serialized
                });
            }
        }

        async banUser(message) {
            if (window.WPP && window.WPP.group) {
                await window.WPP.group.removeParticipants(message.from, [message.author]);
            }
        }

        // ========================================
        // 事件监听
        // ========================================

        setupEventListeners() {
            if (!window.WPP || !window.WPP.ev) {
                console.warn('[GroupAutomation] WPP not available');
                return;
            }

            // 监听群组成员变动
            window.WPP.ev.on('group.participant_changed', (data) => {
                if (data.action === 'add') {
                    this.sendWelcomeMessage(data.groupId, data.participants || []);
                }
            });

            // 监听消息
            window.WPP.ev.on('messages.upsert', (data) => {
                if (data.messages) {
                    data.messages.forEach(msg => {
                        // 🔧 修复：安全判断群组消息，避免触发getter递归
                        const messageId = msg.id?._serialized || msg.id || msg.from;
                        const isGroupMessage = String(messageId).includes('@g.us') || 
                                             (msg.hasOwnProperty('isGroupMsg') && msg.isGroupMsg === true);
                        const isFromMe = msg.hasOwnProperty('fromMe') ? msg.fromMe : false;
                        
                        if (isGroupMessage && !isFromMe) {
                            const violation = this.checkMessage(msg);
                            if (violation) {
                                this.executeFilterAction(msg, violation);
                            }
                        }
                    });
                }
            });

            console.log('[GroupAutomation] Event listeners set up');
        }

        // ========================================
        // 配置管理
        // ========================================

        async loadConfiguration() {
            try {
                const saved = localStorage.getItem('groupAutomationConfig');
                if (saved) {
                    const config = JSON.parse(saved);
                    this.welcomeMessages = config.welcomeMessages || {};
                    this.contentFilters = config.contentFilters || [];
                }
            } catch (error) {
                console.error('[GroupAutomation] Failed to load config:', error);
            }
        }

        saveConfiguration() {
            try {
                const config = {
                    welcomeMessages: this.welcomeMessages,
                    contentFilters: this.contentFilters
                };
                localStorage.setItem('groupAutomationConfig', JSON.stringify(config));
            } catch (error) {
                console.error('[GroupAutomation] Failed to save config:', error);
            }
        }

        // ========================================
        // UI辅助方法
        // ========================================

        getWelcomeMessageUI(groupId) {
            const config = this.welcomeMessages[groupId] || {};
            return `
                <div class="form-group">
                    <label><i class="mdi mdi-message-text"></i> Welcome Message</label>
                    <div class="custom-control custom-switch mb-2">
                        <input type="checkbox" class="custom-control-input" id="welcome-enabled"
                               ${config.enabled ? 'checked' : ''}>
                        <label class="custom-control-label" for="welcome-enabled">Enable Welcome Message</label>
                    </div>
                    <textarea class="form-control" id="welcome-message" rows="3"
                              placeholder="Welcome to the group! 👋">${config.message || ''}</textarea>
                    <div class="custom-control custom-checkbox mt-2">
                        <input type="checkbox" class="custom-control-input" id="welcome-mention"
                               ${config.mentionUser !== false ? 'checked' : ''}>
                        <label class="custom-control-label" for="welcome-mention">Mention New Members</label>
                    </div>
                </div>
            `;
        }

        getContentFilterUI() {
            return `
                <div class="form-group">
                    <label><i class="mdi mdi-shield-check"></i> Content Filters</label>
                    <div id="filter-list" class="mb-2">
                        ${this.contentFilters.map(filter => `
                            <div class="alert alert-info d-flex justify-content-between align-items-center">
                                <span>${filter.pattern} (${filter.type})</span>
                                <button class="btn btn-sm btn-danger" onclick="removeFilter('${filter.id}')">
                                    <i class="mdi mdi-delete"></i>
                                </button>
                            </div>
                        `).join('')}
                    </div>
                    <button class="btn btn-primary btn-sm" onclick="showAddFilterDialog()">
                        <i class="mdi mdi-plus"></i> Add Filter
                    </button>
                </div>
            `;
        }
    }

    window.GroupAutomation = new GroupAutomation();
    console.log('[GroupAutomation] 📦 Module loaded');
})();
