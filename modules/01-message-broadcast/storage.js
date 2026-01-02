/**
 * 01-message-broadcast - 消息群发模块
 * 数据存储管理
 */

(function(window) {
    'use strict';

    window.MessageBroadcastStorage = {
        // 存储键名
        KEYS: {
            TEMPLATES: 'msgBroadcast_templates',
            HISTORY: 'msgBroadcast_history',
            SETTINGS: 'msgBroadcast_settings',
            CONTACTS_LIST: 'msgBroadcast_contactsList',
            SENDING_STATE: 'msgBroadcast_sendingState'
        },

        /**
         * 保存消息模板
         * @param {Object} template - 模板对象
         */
        saveTemplate: function(template) {
            console.log('[Storage] ========================================');
            console.log('[Storage] 💾 开始保存模板到LocalStorage');
            console.log('[Storage] ========================================');
            
            try {
                // 步骤1: 验证输入参数
                console.log('[Storage] 📝 步骤1: 验证输入参数');
                console.log('[Storage]   - template参数:', template);
                console.log('[Storage]   - template类型:', typeof template);
                
                if (!template) {
                    console.error('[Storage] ❌ 错误: template参数为空');
                    return null;
                }
                
                if (!template.name) {
                    console.error('[Storage] ❌ 错误: template.name为空');
                    return null;
                }
                
                if (!template.content) {
                    console.error('[Storage] ❌ 错误: template.content为空');
                    return null;
                }
                
                console.log('[Storage] ✅ 输入参数验证通过');
                
                // 步骤2: 检查WupeUtils
                console.log('[Storage] 📝 步骤2: 检查WupeUtils');
                console.log('[Storage]   - WupeUtils存在:', typeof WupeUtils !== 'undefined');
                console.log('[Storage]   - generateId函数存在:', typeof WupeUtils?.generateId === 'function');
                
                if (typeof WupeUtils === 'undefined' || typeof WupeUtils.generateId !== 'function') {
                    console.error('[Storage] ❌ 错误: WupeUtils或generateId不可用');
                    return null;
                }
                
                // 步骤3: 获取现有模板列表
                console.log('[Storage] 📝 步骤3: 获取现有模板列表');
                const templates = this.getTemplates();
                console.log('[Storage]   - 现有模板数量:', templates.length);
                console.log('[Storage]   - 现有模板:', templates);
                
                // 步骤4: 生成ID和时间戳
                console.log('[Storage] 📝 步骤4: 生成ID和时间戳');
                template.id = template.id || WupeUtils.generateId();
                template.timestamp = template.timestamp || Date.now();
                console.log('[Storage]   - 模板ID:', template.id);
                console.log('[Storage]   - 时间戳:', template.timestamp);
                console.log('[Storage]   - 完整模板对象:', template);
                
                // 步骤5: 检查是否存在同ID模板（更新）
                console.log('[Storage] 📝 步骤5: 检查是否为更新操作');
                const index = templates.findIndex(t => t.id === template.id);
                console.log('[Storage]   - 查找索引:', index);
                
                if (index >= 0) {
                    console.log('[Storage]   - 更新现有模板，索引:', index);
                    templates[index] = template;
                } else {
                    console.log('[Storage]   - 添加新模板');
                    templates.push(template);
                }
                
                console.log('[Storage]   - 更新后模板总数:', templates.length);
                
                // 步骤6: 保存到localStorage
                console.log('[Storage] 📝 步骤6: 保存到localStorage');
                console.log('[Storage]   - 存储键:', this.KEYS.TEMPLATES);
                
                const jsonString = JSON.stringify(templates);
                console.log('[Storage]   - JSON字符串长度:', jsonString.length);
                
                localStorage.setItem(this.KEYS.TEMPLATES, jsonString);
                console.log('[Storage] ✅ 已保存到localStorage');
                
                // 步骤7: 验证保存结果
                console.log('[Storage] 📝 步骤7: 验证保存结果');
                const savedData = localStorage.getItem(this.KEYS.TEMPLATES);
                console.log('[Storage]   - 读取到的数据长度:', savedData ? savedData.length : 0);
                
                if (savedData) {
                    const parsedData = JSON.parse(savedData);
                    console.log('[Storage]   - 解析后模板数量:', parsedData.length);
                    console.log('[Storage] ✅ 保存验证成功');
                } else {
                    console.error('[Storage] ❌ 保存验证失败: 无法读取数据');
                }
                
                console.log('[Storage] ========================================');
                console.log('[Storage] ✅ 模板保存完成');
                console.log('[Storage] ========================================');
                
                return template;
            } catch (error) {
                console.error('[Storage] ========================================');
                console.error('[Storage] ❌ 保存模板异常');
                console.error('[Storage] ========================================');
                console.error('[Storage] 错误对象:', error);
                console.error('[Storage] 错误消息:', error.message);
                console.error('[Storage] 错误堆栈:', error.stack);
                console.error('[Storage] 输入模板:', template);
                return null;
            }
        },

        /**
         * 获取所有模板
         * @returns {Array} 模板列表
         */
        getTemplates: function() {
            try {
                const data = localStorage.getItem(this.KEYS.TEMPLATES);
                return data ? JSON.parse(data) : [];
            } catch (error) {
                console.error('[MessageBroadcast] Error getting templates:', error);
                return [];
            }
        },

        /**
         * 删除模板
         * @param {string} templateId - 模板ID
         */
        deleteTemplate: function(templateId) {
            try {
                const templates = this.getTemplates();
                const filtered = templates.filter(t => t.id !== templateId);
                localStorage.setItem(this.KEYS.TEMPLATES, JSON.stringify(filtered));
            } catch (error) {
                console.error('[MessageBroadcast] Error deleting template:', error);
            }
        },

        /**
         * 保存发送历史
         * @param {Object} history - 历史记录对象
         */
        saveHistory: function(history) {
            try {
                const histories = this.getHistory();
                history.id = history.id || WupeUtils.generateId();
                history.timestamp = history.timestamp || Date.now();
                
                histories.unshift(history); // 添加到开头
                
                // 限制历史记录数量（最多保存100条）
                if (histories.length > 100) {
                    histories.splice(100);
                }
                
                localStorage.setItem(this.KEYS.HISTORY, JSON.stringify(histories));
            } catch (error) {
                console.error('[MessageBroadcast] Error saving history:', error);
            }
        },

        /**
         * 获取发送历史
         * @returns {Array} 历史记录列表
         */
        getHistory: function() {
            try {
                const data = localStorage.getItem(this.KEYS.HISTORY);
                return data ? JSON.parse(data) : [];
            } catch (error) {
                console.error('[MessageBroadcast] Error getting history:', error);
                return [];
            }
        },

        /**
         * 清空历史记录
         */
        clearHistory: function() {
            try {
                localStorage.removeItem(this.KEYS.HISTORY);
            } catch (error) {
                console.error('[MessageBroadcast] Error clearing history:', error);
            }
        },

        /**
         * 保存设置
         * @param {Object} settings - 设置对象
         */
        saveSettings: function(settings) {
            try {
                localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify(settings));
            } catch (error) {
                console.error('[MessageBroadcast] Error saving settings:', error);
            }
        },

        /**
         * 获取设置
         * @returns {Object} 设置对象
         */
        getSettings: function() {
            try {
                const data = localStorage.getItem(this.KEYS.SETTINGS);
                return data ? JSON.parse(data) : {
                    defaultDelay: 5, // 默认延迟5秒
                    randomizeDelay: true, // 随机化延迟
                    minDelay: 3,
                    maxDelay: 7,
                    showNotifications: true,
                    playSound: false
                };
            } catch (error) {
                console.error('[MessageBroadcast] Error getting settings:', error);
                return {};
            }
        },

        /**
         * 保存联系人列表
         * @param {string} name - 列表名称
         * @param {Array} contacts - 联系人列表
         */
        saveContactsList: function(name, contacts) {
            console.log('[Storage] ========================================');
            console.log('[Storage] 💾 开始保存联系人群组到LocalStorage');
            console.log('[Storage] ========================================');
            
            try {
                // 步骤1: 验证输入参数
                console.log('[Storage] 📝 步骤1: 验证输入参数');
                console.log('[Storage]   - name参数:', name);
                console.log('[Storage]   - name类型:', typeof name);
                console.log('[Storage]   - contacts参数:', contacts);
                console.log('[Storage]   - contacts类型:', typeof contacts);
                console.log('[Storage]   - contacts是数组:', Array.isArray(contacts));
                console.log('[Storage]   - contacts长度:', contacts ? contacts.length : 0);
                
                if (!name) {
                    console.error('[Storage] ❌ 错误: name参数为空');
                    return null;
                }
                
                if (!Array.isArray(contacts)) {
                    console.error('[Storage] ❌ 错误: contacts不是数组');
                    return null;
                }
                
                if (contacts.length === 0) {
                    console.error('[Storage] ❌ 错误: contacts数组为空');
                    return null;
                }
                
                console.log('[Storage] ✅ 输入参数验证通过');
                
                // 步骤2: 检查WupeUtils
                console.log('[Storage] 📝 步骤2: 检查WupeUtils');
                console.log('[Storage]   - WupeUtils存在:', typeof WupeUtils !== 'undefined');
                console.log('[Storage]   - generateId函数存在:', typeof WupeUtils?.generateId === 'function');
                
                if (typeof WupeUtils === 'undefined' || typeof WupeUtils.generateId !== 'function') {
                    console.error('[Storage] ❌ 错误: WupeUtils或generateId不可用');
                    return null;
                }
                
                // 步骤3: 获取现有联系人群组列表
                console.log('[Storage] 📝 步骤3: 获取现有联系人群组列表');
                const lists = this.getContactsLists();
                console.log('[Storage]   - 现有群组数量:', lists.length);
                console.log('[Storage]   - 现有群组:', lists);
                
                // 步骤4: 创建新的联系人群组对象
                console.log('[Storage] 📝 步骤4: 创建新的联系人群组对象');
                const list = {
                    id: WupeUtils.generateId(),
                    name: name,
                    contacts: contacts,
                    timestamp: Date.now()
                };
                console.log('[Storage]   - 群组ID:', list.id);
                console.log('[Storage]   - 群组名称:', list.name);
                console.log('[Storage]   - 联系人数量:', list.contacts.length);
                console.log('[Storage]   - 时间戳:', list.timestamp);
                console.log('[Storage]   - 完整群组对象:', list);
                
                // 步骤5: 添加到列表
                console.log('[Storage] 📝 步骤5: 添加到列表');
                lists.push(list);
                console.log('[Storage]   - 更新后群组总数:', lists.length);
                
                // 步骤6: 保存到localStorage
                console.log('[Storage] 📝 步骤6: 保存到localStorage');
                console.log('[Storage]   - 存储键:', this.KEYS.CONTACTS_LIST);
                
                const jsonString = JSON.stringify(lists);
                console.log('[Storage]   - JSON字符串长度:', jsonString.length);
                
                localStorage.setItem(this.KEYS.CONTACTS_LIST, jsonString);
                console.log('[Storage] ✅ 已保存到localStorage');
                
                // 步骤7: 验证保存结果
                console.log('[Storage] 📝 步骤7: 验证保存结果');
                const savedData = localStorage.getItem(this.KEYS.CONTACTS_LIST);
                console.log('[Storage]   - 读取到的数据长度:', savedData ? savedData.length : 0);
                
                if (savedData) {
                    const parsedData = JSON.parse(savedData);
                    console.log('[Storage]   - 解析后群组数量:', parsedData.length);
                    console.log('[Storage] ✅ 保存验证成功');
                } else {
                    console.error('[Storage] ❌ 保存验证失败: 无法读取数据');
                }
                
                console.log('[Storage] ========================================');
                console.log('[Storage] ✅ 联系人群组保存完成');
                console.log('[Storage] ========================================');
                
                return list;
            } catch (error) {
                console.error('[Storage] ========================================');
                console.error('[Storage] ❌ 保存联系人群组异常');
                console.error('[Storage] ========================================');
                console.error('[Storage] 错误对象:', error);
                console.error('[Storage] 错误消息:', error.message);
                console.error('[Storage] 错误堆栈:', error.stack);
                console.error('[Storage] 输入name:', name);
                console.error('[Storage] 输入contacts:', contacts);
                return null;
            }
        },

        /**
         * 获取所有联系人列表
         * @returns {Array} 联系人列表
         */
        getContactsLists: function() {
            try {
                const data = localStorage.getItem(this.KEYS.CONTACTS_LIST);
                return data ? JSON.parse(data) : [];
            } catch (error) {
                console.error('[MessageBroadcast] Error getting contacts lists:', error);
                return [];
            }
        },

        /**
         * 删除联系人列表
         * @param {string} listId - 列表ID
         */
        deleteContactsList: function(listId) {
            try {
                const lists = this.getContactsLists();
                const filtered = lists.filter(l => l.id !== listId);
                localStorage.setItem(this.KEYS.CONTACTS_LIST, JSON.stringify(filtered));
            } catch (error) {
                console.error('[MessageBroadcast] Error deleting contacts list:', error);
            }
        },

        /**
         * 保存发送状态（用于恢复中断的发送）
         * @param {Object} state - 发送状态对象
         */
        saveSendingState: function(state) {
            try {
                if (state) {
                    localStorage.setItem(this.KEYS.SENDING_STATE, JSON.stringify(state));
                } else {
                    localStorage.removeItem(this.KEYS.SENDING_STATE);
                }
            } catch (error) {
                console.error('[MessageBroadcast] Error saving sending state:', error);
            }
        },

        /**
         * 获取发送状态
         * @returns {Object|null} 发送状态对象
         */
        getSendingState: function() {
            try {
                const data = localStorage.getItem(this.KEYS.SENDING_STATE);
                return data ? JSON.parse(data) : null;
            } catch (error) {
                console.error('[MessageBroadcast] Error getting sending state:', error);
                return null;
            }
        },

        /**
         * 清除发送状态
         */
        clearSendingState: function() {
            try {
                localStorage.removeItem(this.KEYS.SENDING_STATE);
            } catch (error) {
                console.error('[MessageBroadcast] Error clearing sending state:', error);
            }
        },

        /**
         * 导出所有数据
         * @returns {Object} 所有数据
         */
        exportAll: function() {
            return {
                templates: this.getTemplates(),
                history: this.getHistory(),
                settings: this.getSettings(),
                contactsLists: this.getContactsLists()
            };
        },

        /**
         * 导入所有数据
         * @param {Object} data - 数据对象
         */
        importAll: function(data) {
            try {
                if (data.templates) {
                    localStorage.setItem(this.KEYS.TEMPLATES, JSON.stringify(data.templates));
                }
                if (data.history) {
                    localStorage.setItem(this.KEYS.HISTORY, JSON.stringify(data.history));
                }
                if (data.settings) {
                    localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify(data.settings));
                }
                if (data.contactsLists) {
                    localStorage.setItem(this.KEYS.CONTACTS_LIST, JSON.stringify(data.contactsLists));
                }
                return true;
            } catch (error) {
                console.error('[MessageBroadcast] Error importing data:', error);
                return false;
            }
        }
    };


})(window);

