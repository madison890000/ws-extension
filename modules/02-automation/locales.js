/**
 * 多语言支持
 * 国际化文本定义
 * 
 * @module AutomationLocales
 * @version 1.0.0
 */

(function(window) {
    'use strict';

    /**
     * 多语言文本
     */
    const locales = {
        // 中文
        zh_CN: {
            // 通用
            common: {
                save: '保存',
                cancel: '取消',
                delete: '删除',
                edit: '编辑',
                add: '添加',
                close: '关闭',
                confirm: '确认',
                yes: '是',
                no: '否',
                ok: '确定',
                loading: '加载中...',
                success: '成功',
                error: '错误',
                warning: '警告',
                info: '信息'
            },

            // 模块名称
            module: {
                name: '消息自动化',
                description: '智能自动回复系统'
            },

            // 主界面
            main: {
                title: '消息自动化管理',
                enable: '启用',
                disable: '禁用',
                settings: '设置',
                newRule: '新建规则',
                importRules: '导入规则',
                exportRules: '导出规则',
                clearHistory: '清空历史',
                history: '历史记录',
                analytics: '数据分析',
                help: '帮助文档'
            },

            // 统计数据
            stats: {
                title: '统计数据',
                triggered: '触发次数',
                success: '成功',
                failed: '失败',
                activeRules: '活动规则',
                todayTriggered: '今日触发',
                total: '总计',
                rate: '成功率'
            },

            // 规则列表
            ruleList: {
                title: '规则列表',
                empty: '暂无规则',
                enabled: '已启用',
                disabled: '已禁用',
                priority: '优先级',
                lastTriggered: '最后触发',
                triggeredCount: '触发次数',
                successCount: '成功次数',
                failedCount: '失败次数'
            },

            // 规则编辑器
            ruleEditor: {
                title: '编辑规则',
                newTitle: '新建规则',
                basicInfo: '基本信息',
                ruleName: '规则名称',
                ruleNamePlaceholder: '请输入规则名称',
                enabled: '启用此规则',
                priority: '优先级',
                priorityHigh: '高',
                priorityMedium: '中',
                priorityLow: '低',

                // 触发条件
                triggers: '触发条件',
                triggerType: '匹配类型',
                triggerTypeKeyword: '关键词匹配',
                triggerTypeRegex: '正则表达式',
                triggerTypeContains: '包含文本',
                triggerTypeStartsWith: '开头匹配',
                triggerTypeEndsWith: '结尾匹配',
                triggerTypeExact: '精确匹配',
                keywords: '关键词',
                keywordsPlaceholder: '输入关键词后按回车',
                addKeyword: '添加关键词',
                regex: '正则表达式',
                regexPlaceholder: '输入正则表达式',
                matchText: '匹配文本',
                matchTextPlaceholder: '输入要匹配的文本',
                caseSensitive: '区分大小写',
                matchPosition: '匹配位置',
                matchPositionAnywhere: '任意位置',
                matchPositionStart: '开头',
                matchPositionEnd: '结尾',
                matchPositionWhole: '整个消息',

                // 过滤条件
                filters: '过滤条件（可选）',
                contactFilter: '联系人过滤',
                contactFilterAll: '所有联系人',
                contactFilterWhitelist: '仅允许列表中的联系人',
                contactFilterBlacklist: '排除列表中的联系人',
                contactList: '联系人列表',
                addContact: '添加联系人',
                chatType: '聊天类型',
                privateOnly: '仅私聊',
                groupsOnly: '仅群组',
                both: '两者都允许',
                timeRestriction: '时间限制',
                enableTimeRestriction: '仅在特定时间段生效',
                startHour: '开始时间',
                endHour: '结束时间',
                daysOfWeek: '星期',
                monday: '周一',
                tuesday: '周二',
                wednesday: '周三',
                thursday: '周四',
                friday: '周五',
                saturday: '周六',
                sunday: '周日',
                rateLimit: '频率限制',
                enableRateLimit: '限制触发频率',
                maxPerContact: '每个联系人最多触发',
                times: '次',
                periodMinutes: '时间窗口',
                minutes: '分钟',

                // 回复内容
                reply: '回复内容',
                replyType: '回复类型',
                replyTypeText: '文本消息',
                replyTypeImage: '图片消息',
                replyTypeVideo: '视频消息',
                replyTypeAudio: '音频消息',
                delay: '延迟发送',
                delayPlaceholder: '延迟时间（毫秒）',
                messageContent: '消息内容',
                messagePlaceholder: '输入回复内容',
                quoteOriginal: '引用原消息',
                availableVariables: '可用变量',
                variableName: '{name} - 发送者姓名',
                variableTime: '{time} - 当前时间',
                variableDate: '{date} - 当前日期',
                variableMessage: '{message} - 原消息内容',

                // 按钮
                saveRule: '保存规则',
                testRule: '测试规则',
                deleteRule: '删除规则',

                // 提示信息
                saveSuccess: '规则保存成功',
                saveError: '规则保存失败',
                deleteConfirm: '确定要删除这条规则吗？',
                deleteSuccess: '规则删除成功',
                deleteError: '规则删除失败',
                testSuccess: '规则测试通过',
                testError: '规则测试失败',
                required: '此项为必填项'
            },

            // 历史记录
            history: {
                title: '历史记录',
                empty: '暂无记录',
                time: '时间',
                rule: '触发规则',
                from: '发送者',
                message: '消息内容',
                action: '执行动作',
                result: '结果',
                success: '成功',
                failed: '失败',
                clearConfirm: '确定要清空所有历史记录吗？',
                clearSuccess: '历史记录已清空',
                clearError: '清空历史记录失败',
                export: '导出记录',
                exportSuccess: '导出成功',
                exportError: '导出失败'
            },

            // 设置
            settings: {
                title: '系统设置',
                generalSettings: '常规设置',
                enableModule: '启用消息自动化',
                globalDelay: '全局延迟（毫秒）',
                enableLogs: '启用日志记录',
                enableStats: '启用统计功能',
                maxHistoryRecords: '最大历史记录数',
                dataManagement: '数据管理',
                exportData: '导出所有数据',
                importData: '导入数据',
                clearAllData: '清空所有数据',
                clearConfirm: '警告：此操作将删除所有规则、历史记录和统计数据，且无法恢复！确定要继续吗？',
                saveSuccess: '设置保存成功',
                saveError: '设置保存失败'
            },

            // 错误消息
            errors: {
                waJsNotAvailable: 'WA-JS 未加载，请刷新页面',
                ruleNameRequired: '规则名称不能为空',
                keywordsRequired: '至少需要一个关键词',
                regexInvalid: '正则表达式格式不正确',
                sendFailed: '发送消息失败',
                loadRulesFailed: '加载规则失败',
                saveRuleFailed: '保存规则失败',
                deleteRuleFailed: '删除规则失败',
                networkError: '网络错误，请检查连接',
                unknownError: '未知错误'
            },

            // 成功消息
            success: {
                ruleSaved: '规则保存成功',
                ruleDeleted: '规则删除成功',
                messageSent: '消息发送成功',
                settingsSaved: '设置保存成功',
                dataExported: '数据导出成功',
                dataImported: '数据导入成功',
                historyCleared: '历史记录已清空'
            }
        },

        // English
        en: {
            common: {
                save: 'Save',
                cancel: 'Cancel',
                delete: 'Delete',
                edit: 'Edit',
                add: 'Add',
                close: 'Close',
                confirm: 'Confirm',
                yes: 'Yes',
                no: 'No',
                ok: 'OK',
                loading: 'Loading...',
                success: 'Success',
                error: 'Error',
                warning: 'Warning',
                info: 'Information'
            },

            module: {
                name: 'Message Automation',
                description: 'Intelligent Auto-Reply System'
            },

            main: {
                title: 'Message Automation Manager',
                enable: 'Enable',
                disable: 'Disable',
                settings: 'Settings',
                newRule: 'New Rule',
                importRules: 'Import Rules',
                exportRules: 'Export Rules',
                clearHistory: 'Clear History',
                history: 'History',
                analytics: 'Analytics',
                help: 'Help'
            },

            stats: {
                title: 'Statistics',
                triggered: 'Triggered',
                success: 'Success',
                failed: 'Failed',
                activeRules: 'Active Rules',
                todayTriggered: 'Today',
                total: 'Total',
                rate: 'Success Rate'
            },

            ruleList: {
                title: 'Rule List',
                empty: 'No rules yet',
                enabled: 'Enabled',
                disabled: 'Disabled',
                priority: 'Priority',
                lastTriggered: 'Last Triggered',
                triggeredCount: 'Triggered Count',
                successCount: 'Success Count',
                failedCount: 'Failed Count'
            }

            // ... 其他英文翻译
        }
    };

    /**
     * 多语言管理类
     */
    class AutomationLocales {
        constructor() {
            this.currentLang = 'zh_CN';
            this.locales = locales;
        }

        /**
         * 设置当前语言
         * @param {string} lang - 语言代码
         */
        setLanguage(lang) {
            if (this.locales[lang]) {
                this.currentLang = lang;
                console.log(`✅ [Locales] 语言已切换到: ${lang}`);
            } else {
                console.warn(`⚠️ [Locales] 不支持的语言: ${lang}`);
            }
        }

        /**
         * 获取翻译文本
         * @param {string} key - 键路径（如 'common.save'）
         * @param {string} defaultValue - 默认值
         * @returns {string} 翻译后的文本
         */
        t(key, defaultValue = '') {
            const keys = key.split('.');
            let value = this.locales[this.currentLang];

            for (const k of keys) {
                if (value && value[k]) {
                    value = value[k];
                } else {
                    return defaultValue || key;
                }
            }

            return value;
        }

        /**
         * 获取当前语言的所有文本
         * @returns {Object} 语言对象
         */
        getAll() {
            return this.locales[this.currentLang] || this.locales['zh_CN'];
        }

        /**
         * 获取支持的语言列表
         * @returns {Array<string>} 语言代码列表
         */
        getSupportedLanguages() {
            return Object.keys(this.locales);
        }
    }

    // 创建全局实例
    window.AutomationLocales = new AutomationLocales();

    console.log('✅ [Locales] 多语言模块已加载');

})(window);
