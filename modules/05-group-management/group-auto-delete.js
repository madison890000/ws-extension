/**
 * 群组自动删除聊天功能 - 重新设计版本
 * 
 * 功能:
 * 1. 自动删除被踢出的群组聊天 (apagaexcluido)
 * 2. 自动删除退出的群组聊天 (apagaeusai)
 * 
 * 设计原理:
 * - 使用 WPP.on('group.participant_changed') 监听群组成员变动
 * - 当 action 为 'remove' 且当前用户在 participants 列表中时，表示被踢出
 * - 当 action 为 'leave' 且当前用户在 participants 列表中时，表示主动退出
 * - 检测到后，延迟3秒删除聊天
 * 
 * @version 2.0.0
 * @author WhatsUp+ Team
 */

(function() {
    'use strict';
    
    console.log('[GroupAutoDelete] 📦 加载群组自动删除功能 v2.0.0...');
    
    class GroupAutoDelete {
        constructor() {
            this.isInitialized = false;
            this.currentUserId = null;
            this.currentUserNumber = null;
            this.pendingDeletions = new Map();
            this.processedEvents = new Set();
        }
        
        /**
         * 初始化
         */
        async init() {
            if (this.isInitialized) {
                console.log('[GroupAutoDelete] ⚠️ 已初始化，跳过');
                return true;
            }
            
            console.log('[GroupAutoDelete] 🚀 开始初始化...');
            
            try {
                // 等待 WPP 就绪
                await this.waitForWPP();
                
                // 获取当前用户信息
                await this.getCurrentUserInfo();
                
                // 设置事件监听
                this.setupEventListener();
                
                this.isInitialized = true;
                console.log('[GroupAutoDelete] ✅ 初始化完成');
                
                // 打印状态
                this.printStatus();
                
                return true;
            } catch (error) {
                console.error('[GroupAutoDelete] ❌ 初始化失败:', error);
                return false;
            }
        }
        
        /**
         * 等待 WPP 就绪
         */
        async waitForWPP() {
            console.log('[GroupAutoDelete] ⏳ 等待 WPP 就绪...');
            
            return new Promise((resolve, reject) => {
                let attempts = 0;
                const maxAttempts = 100; // 最多等待30秒
                
                const check = () => {
                    attempts++;
                    
                    if (window.WPP && window.WPP.isReady) {
                        console.log('[GroupAutoDelete] ✅ WPP 已就绪');
                        resolve(true);
                        return;
                    }
                    
                    // 备用检查：WPP.whatsapp 存在
                    if (window.WPP && window.WPP.whatsapp && window.WPP.ev) {
                        console.log('[GroupAutoDelete] ✅ WPP 基础 API 可用');
                        resolve(true);
                        return;
                    }
                    
                    if (attempts >= maxAttempts) {
                        reject(new Error('WPP 等待超时'));
                        return;
                    }
                    
                    setTimeout(check, 300);
                };
                
                check();
            });
        }
        
        /**
         * 获取当前用户信息
         */
        async getCurrentUserInfo() {
            try {
                // 方法1: WPP.whatsapp.UserPrefs.getMaybeMeLidUser
                if (window.WPP?.whatsapp?.UserPrefs?.getMaybeMeLidUser) {
                    const lidUser = await window.WPP.whatsapp.UserPrefs.getMaybeMeLidUser();
                    if (lidUser) {
                        this.currentUserId = lidUser._serialized;
                        this.currentUserNumber = lidUser.user;
                        console.log('[GroupAutoDelete] 👤 当前用户 (LID):', this.currentUserId);
                        return;
                    }
                }
                
                // 方法2: WPP.conn.getMyUserId
                if (window.WPP?.conn?.getMyUserId) {
                    this.currentUserId = await window.WPP.conn.getMyUserId();
                    this.currentUserNumber = this.extractNumber(this.currentUserId);
                    console.log('[GroupAutoDelete] 👤 当前用户 (conn):', this.currentUserId);
                    return;
                }
                
                console.warn('[GroupAutoDelete] ⚠️ 无法获取当前用户信息');
            } catch (error) {
                console.error('[GroupAutoDelete] ❌ 获取用户信息失败:', error);
            }
        }
        
        /**
         * 提取用户号码
         */
        extractNumber(userId) {
            if (!userId) return null;
            const str = typeof userId === 'string' ? userId : (userId._serialized || userId.user || String(userId));
            const match = str.match(/^(\d+)@/);
            return match ? match[1] : null;
        }
        
        /**
         * 检查是否是当前用户
         */
        isCurrentUser(participantId) {
            if (!this.currentUserId && !this.currentUserNumber) return false;
            
            const participantNumber = this.extractNumber(participantId);
            
            // 比较号码
            if (participantNumber && this.currentUserNumber && participantNumber === this.currentUserNumber) {
                return true;
            }
            
            // 比较完整ID
            const participantStr = typeof participantId === 'string' ? participantId : (participantId._serialized || String(participantId));
            if (this.currentUserId && participantStr === this.currentUserId) {
                return true;
            }
            
            return false;
        }
        
        /**
         * 设置事件监听器
         */
        setupEventListener() {
            console.log('[GroupAutoDelete] 🎧 设置事件监听器...');
            
            if (!window.WPP || !window.WPP.on) {
                console.error('[GroupAutoDelete] ❌ WPP.on 不可用');
                return;
            }
            
            // 监听群组成员变动事件
            window.WPP.on('group.participant_changed', (event) => {
                this.handleParticipantChanged(event);
            });
            
            console.log('[GroupAutoDelete] ✅ 事件监听器已设置: group.participant_changed');
        }
        
        /**
         * 处理群组成员变动事件
         */
        handleParticipantChanged(event) {
            console.log('[GroupAutoDelete] 👥 ========================================');
            console.log('[GroupAutoDelete] 👥 群组成员变动事件!');
            console.log('[GroupAutoDelete] 👥 事件数据:', JSON.stringify(event, null, 2));
            console.log('[GroupAutoDelete] 👥 ========================================');
            
            try {
                const { groupId, action, operation, participants, author, authorPushName } = event;
                
                // 生成事件唯一ID，防止重复处理
                const eventId = `${groupId}_${action}_${participants.join('_')}_${Date.now()}`;
                if (this.processedEvents.has(eventId)) {
                    console.log('[GroupAutoDelete] ⏭️ 事件已处理，跳过');
                    return;
                }
                
                // 检查当前用户是否在参与者列表中
                const isCurrentUserAffected = participants.some(p => this.isCurrentUser(p));
                
                console.log('[GroupAutoDelete] 🔍 当前用户是否受影响:', isCurrentUserAffected);
                console.log('[GroupAutoDelete] 🔍 操作类型 (action):', action);
                console.log('[GroupAutoDelete] 🔍 操作 (operation):', operation);
                
                if (!isCurrentUserAffected) {
                    console.log('[GroupAutoDelete] ⏭️ 当前用户未受影响，跳过');
                    return;
                }
                
                // 标记为已处理
                this.processedEvents.add(eventId);
                
                // 清理旧的事件ID（保留最近100个）
                if (this.processedEvents.size > 100) {
                    const arr = Array.from(this.processedEvents);
                    this.processedEvents = new Set(arr.slice(-50));
                }
                
                // 根据操作类型处理
                if (action === 'remove' || operation === 'remove') {
                    // 被踢出
                    console.log('[GroupAutoDelete] 🎯 检测到被踢出!');
                    this.handleKicked(groupId, authorPushName || author || '管理员');
                } else if (action === 'leave' || action === 'leaver') {
                    // 主动退出
                    console.log('[GroupAutoDelete] 🎯 检测到主动退出!');
                    this.handleLeft(groupId);
                }
                
            } catch (error) {
                console.error('[GroupAutoDelete] ❌ 处理事件失败:', error);
            }
        }
        
        /**
         * 处理被踢出
         */
        async handleKicked(groupId, authorName) {
            const enabled = localStorage.getItem('apagaexcluido') === 'true';
            console.log('[GroupAutoDelete] 📤 自动删除被踢出聊天功能:', enabled ? '✅ 已启用' : '❌ 未启用');
            
            if (!enabled) {
                console.log('[GroupAutoDelete] ⏭️ 功能未启用，跳过删除');
                return;
            }
            
            const groupName = await this.getGroupName(groupId);
            console.log(`[GroupAutoDelete] 📤 被 ${authorName} 踢出群组: ${groupName}`);
            
            this.showNotification(`被踢出群组: ${groupName}，3秒后删除聊天`, 'warning');
            this.scheduleDelete(groupId, groupName, '被踢出');
        }
        
        /**
         * 处理主动退出
         */
        async handleLeft(groupId) {
            const enabled = localStorage.getItem('apagaeusai') === 'true';
            console.log('[GroupAutoDelete] 🚪 自动删除退出聊天功能:', enabled ? '✅ 已启用' : '❌ 未启用');
            
            if (!enabled) {
                console.log('[GroupAutoDelete] ⏭️ 功能未启用，跳过删除');
                return;
            }
            
            const groupName = await this.getGroupName(groupId);
            console.log(`[GroupAutoDelete] 🚪 退出群组: ${groupName}`);
            
            this.showNotification(`退出群组: ${groupName}，3秒后删除聊天`, 'info');
            this.scheduleDelete(groupId, groupName, '退出');
        }
        
        /**
         * 安排延迟删除
         */
        scheduleDelete(groupId, groupName, reason) {
            console.log(`[GroupAutoDelete] ⏰ 安排删除聊天 (3秒后): ${groupName}`);
            
            // 取消之前的删除任务
            if (this.pendingDeletions.has(groupId)) {
                clearTimeout(this.pendingDeletions.get(groupId));
            }
            
            const timeoutId = setTimeout(async () => {
                try {
                    console.log(`[GroupAutoDelete] 🗑️ 开始删除聊天: ${groupName}`);
                    await this.deleteChat(groupId);
                    console.log(`[GroupAutoDelete] ✅ 聊天已删除: ${groupName}`);
                    this.showNotification(`${reason}群组 ${groupName} - 聊天已删除`, 'success');
                } catch (error) {
                    console.error('[GroupAutoDelete] ❌ 删除聊天失败:', error);
                    this.showNotification(`删除聊天失败: ${error.message}`, 'error');
                } finally {
                    this.pendingDeletions.delete(groupId);
                }
            }, 3000);
            
            this.pendingDeletions.set(groupId, timeoutId);
        }
        
        /**
         * 删除聊天
         */
        async deleteChat(chatId) {
            console.log('[GroupAutoDelete] 🗑️ 尝试删除聊天:', chatId);
            
            // 方法1: WPP.chat.delete (推荐)
            if (window.WPP?.chat?.delete) {
                try {
                    console.log('[GroupAutoDelete] 🔧 使用 WPP.chat.delete');
                    const result = await window.WPP.chat.delete(chatId);
                    console.log('[GroupAutoDelete] ✅ WPP.chat.delete 成功:', result);
                    return true;
                } catch (error) {
                    console.warn('[GroupAutoDelete] ⚠️ WPP.chat.delete 失败:', error.message);
                }
            }
            
            // 方法2: WPPBridgeClient.deleteChat
            if (window.WPPBridgeClient?.deleteChat) {
                try {
                    console.log('[GroupAutoDelete] 🔧 使用 WPPBridgeClient.deleteChat');
                    const result = await window.WPPBridgeClient.deleteChat(chatId);
                    console.log('[GroupAutoDelete] ✅ WPPBridgeClient.deleteChat 成功:', result);
                    return true;
                } catch (error) {
                    console.warn('[GroupAutoDelete] ⚠️ WPPBridgeClient.deleteChat 失败:', error.message);
                }
            }
            
            // 方法3: 清空并归档
            if (window.WPP?.chat?.clear && window.WPP?.chat?.archive) {
                try {
                    console.log('[GroupAutoDelete] 🔧 使用 clear + archive');
                    await window.WPP.chat.clear(chatId, true);
                    await window.WPP.chat.archive(chatId, true);
                    console.log('[GroupAutoDelete] ✅ clear + archive 成功');
                    return true;
                } catch (error) {
                    console.warn('[GroupAutoDelete] ⚠️ clear + archive 失败:', error.message);
                }
            }
            
            throw new Error('所有删除方法都失败了');
        }
        
        /**
         * 获取群组名称
         */
        async getGroupName(groupId) {
            try {
                if (window.WPP?.chat?.get) {
                    const chat = await window.WPP.chat.get(groupId);
                    return chat?.name || chat?.formattedTitle || '未知群组';
                }
            } catch (error) {
                console.warn('[GroupAutoDelete] ⚠️ 获取群组名称失败:', error);
            }
            return '未知群组';
        }
        
        /**
         * 显示通知
         */
        showNotification(message, type = 'info') {
            console.log(`[GroupAutoDelete] [${type.toUpperCase()}] ${message}`);
            
            try {
                if (typeof toastr !== 'undefined') {
                    toastr[type](message);
                } else if (typeof alertify !== 'undefined') {
                    alertify.notify(message, type, 3);
                }
            } catch (e) {
                // 忽略通知错误
            }
        }
        
        /**
         * 打印状态
         */
        printStatus() {
            console.log('[GroupAutoDelete] 📊 ========================================');
            console.log('[GroupAutoDelete] 📊 功能状态:');
            console.log('[GroupAutoDelete] 📊   - 已初始化:', this.isInitialized);
            console.log('[GroupAutoDelete] 📊   - 当前用户ID:', this.currentUserId);
            console.log('[GroupAutoDelete] 📊   - 当前用户号码:', this.currentUserNumber);
            console.log('[GroupAutoDelete] 📊   - 自动删除被踢出:', localStorage.getItem('apagaexcluido') === 'true' ? '✅' : '❌');
            console.log('[GroupAutoDelete] 📊   - 自动删除退出:', localStorage.getItem('apagaeusai') === 'true' ? '✅' : '❌');
            console.log('[GroupAutoDelete] 📊 ========================================');
        }
        
        /**
         * 获取统计信息
         */
        getStats() {
            return {
                isInitialized: this.isInitialized,
                currentUserId: this.currentUserId,
                currentUserNumber: this.currentUserNumber,
                pendingDeletionsCount: this.pendingDeletions.size,
                processedEventsCount: this.processedEvents.size,
                settings: {
                    apagaexcluido: localStorage.getItem('apagaexcluido') === 'true',
                    apagaeusai: localStorage.getItem('apagaeusai') === 'true'
                },
                version: '2.0.0'
            };
        }
        
        /**
         * 手动测试删除
         */
        async testDelete(chatId) {
            console.log('[GroupAutoDelete] 🧪 手动测试删除:', chatId);
            try {
                await this.deleteChat(chatId);
                console.log('[GroupAutoDelete] ✅ 测试删除成功');
                return { success: true };
            } catch (error) {
                console.error('[GroupAutoDelete] ❌ 测试删除失败:', error);
                return { success: false, error: error.message };
            }
        }
    }
    
    // 创建实例
    const groupAutoDelete = new GroupAutoDelete();
    
    // 全局暴露
    window.GroupAutoDelete = groupAutoDelete;
    
    // 自动初始化
    async function autoInit() {
        // 等待页面加载完成
        if (document.readyState === 'loading') {
            await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve));
        }
        
        // 延迟初始化，确保 WPP 已加载
        setTimeout(async () => {
            try {
                await groupAutoDelete.init();
            } catch (error) {
                console.error('[GroupAutoDelete] ❌ 自动初始化失败:', error);
            }
        }, 3000);
    }
    
    autoInit();
    
    // 便捷函数
    window.enableGroupAutoDelete = function() {
        localStorage.setItem('apagaexcluido', 'true');
        localStorage.setItem('apagaeusai', 'true');
        console.log('✅ 群组自动删除功能已启用');
        groupAutoDelete.printStatus();
    };
    
    window.disableGroupAutoDelete = function() {
        localStorage.setItem('apagaexcluido', 'false');
        localStorage.setItem('apagaeusai', 'false');
        console.log('✅ 群组自动删除功能已禁用');
        groupAutoDelete.printStatus();
    };
    
    window.testGroupAutoDelete = async function(chatId) {
        if (!chatId) {
            console.log('用法: testGroupAutoDelete("群组ID@g.us")');
            return;
        }
        return await groupAutoDelete.testDelete(chatId);
    };
    
    console.log('[GroupAutoDelete] ✅ 模块已加载');
    console.log('[GroupAutoDelete] 💡 命令:');
    console.log('  - enableGroupAutoDelete() - 启用功能');
    console.log('  - disableGroupAutoDelete() - 禁用功能');
    console.log('  - window.GroupAutoDelete.getStats() - 查看状态');
    console.log('  - testGroupAutoDelete("chatId") - 测试删除');
    
})();
