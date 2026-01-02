/**
 * 群组链接自动加入 - 优化版本（页面上下文）
 * 参考聊天机器人流程，实现完整的消息监听和事件处理
 * 运行在 MAIN world，可以直接访问 WPP API
 * 
 * 功能流程:
 * 1. 监听消息事件（WPP.whatsapp.MsgStore）
 * 2. 检查是否启用聊天机器人功能
 * 3. 检查是否启用群组链接自动加入功能
 * 4. 判断消息是否包含群组链接
 * 5. 自动加入群组
 * 
 * @version 2.1.0
 */

(function(window) {
    'use strict';
    
    console.log('[AutoJoinOptimized] 🚀 加载优化版群组链接自动加入（页面上下文）...');
    
    class AutoJoinOptimized {
        constructor() {
            this.isInitialized = false;
            this.isListening = false;
            this.processedLinks = new Set();
            this.processedMessages = new Set();
            this.maxCacheSize = 100;
            this.eventHandlers = [];
            this.autoJoinHistory = this.loadHistory();
            this.processingLock = false; // 防止重入
        }
        
        /**
         * 初始化
         */
        async init() {
            if (this.isInitialized) {
                console.warn('[AutoJoinOptimized] ⚠️ 已经初始化，跳过');
                return;
            }
            
            console.log('[AutoJoinOptimized] 🚀 开始初始化...');
            
            try {
                // 等待 WPP 就绪
                await this.waitForWPP();
                
                // 1. 设置 WPP 消息监听器（参考 MessageListener）
                await this.setupWPPMessageListener();
                
                // 2. 监听配置变化
                this.setupConfigListener();
                
                this.isInitialized = true;
                console.log('[AutoJoinOptimized] ✅ 初始化完成');
                
                // 打印当前状态
                this.printStatus();
                
            } catch (error) {
                console.error('[AutoJoinOptimized] ❌ 初始化失败:', error);
                throw error;
            }
        }
        
        /**
         * 等待 WPP 就绪
         */
        async waitForWPP() {
            console.log('[AutoJoinOptimized] ⏳ 等待 WPP 就绪...');
            
            return new Promise((resolve) => {
                const checkInterval = setInterval(() => {
                    if (window.WPP && window.WPP.whatsapp && window.WPP.whatsapp.MsgStore) {
                        clearInterval(checkInterval);
                        console.log('[AutoJoinOptimized] ✅ WPP 已就绪');
                        resolve(true);
                    }
                }, 300);
                
                // 30秒超时
                setTimeout(() => {
                    clearInterval(checkInterval);
                    console.warn('[AutoJoinOptimized] ⚠️ 等待 WPP 超时，尝试继续');
                    resolve(false);
                }, 30000);
            });
        }
        
        /**
         * 设置 WPP 消息监听器（参考 MessageListener.js）
         */
        async setupWPPMessageListener() {
            if (this.isListening) {
                console.log('[AutoJoinOptimized] ⚠️ 监听器已在运行');
                return false;
            }
            
            try {
                // 检查 WPP 是否可用
                if (!window.WPP || !window.WPP.whatsapp || !window.WPP.whatsapp.MsgStore) {
                    throw new Error('WPP.whatsapp.MsgStore not available');
                }
                
                console.log('[AutoJoinOptimized] 📡 设置 WPP 消息监听器...');
                
                // 监听新消息（与 MessageListener 相同的方式）
                const handler = window.WPP.whatsapp.MsgStore.on('add', (msg) => {
                    this.onMessage(msg);
                });
                
                this.eventHandlers.push(handler);
                this.isListening = true;
                
                console.log('[AutoJoinOptimized] ✅ WPP 消息监听器已设置');
                return true;
                
            } catch (error) {
                console.error('[AutoJoinOptimized] ❌ 设置消息监听器失败:', error);
                throw error;
            }
        }
        
        /**
         * 消息处理回调（参考 MessageListener.onMessage）
         */
        onMessage(msg) {
            // 重入保护
            if (this.processingLock) {
                return;
            }
            
            try {
                // 设置处理锁
                this.processingLock = true;
                
                // 基本过滤
                if (!this.shouldProcessMessage(msg)) {
                    return;
                }
                
                // 避免重复处理
                const messageId = msg.id?.id || msg.id;
                if (this.processedMessages.has(messageId)) {
                    return;
                }
                
                // 记录已处理的消息
                this.processedMessages.add(messageId);
                this.cleanCache(this.processedMessages);
                
                // 提取消息数据
                const messageData = this.extractMessageData(msg);

                
                // 处理消息
                this.handleMessage(messageData);
                
            } catch (error) {
                console.error('[AutoJoinOptimized] ❌ 处理消息失败:', error);
            } finally {
                // 释放锁
                this.processingLock = false;
            }
        }
        
        /**
         * 检查是否应该处理该消息（参考 MessageListener.shouldProcessMessage）
         */
        shouldProcessMessage(msg) {
            try {
                // 忽略自己发送的消息
                const isFromMe = msg.hasOwnProperty('isFromMe') ? msg.isFromMe : false;
                if (isFromMe) {
                    return false;
                }
                
                // 忽略系统通知
                const isNotification = msg.hasOwnProperty('isNotification') ? msg.isNotification : false;
                if (isNotification) {
                    return false;
                }
                
                // 忽略状态消息
                if (msg.type === 'e2e_notification' || msg.type === 'gp2') {
                    return false;
                }
                
                return true;
            } catch (e) {
                return false;
            }
        }
        
        /**
         * 提取消息数据（参考 MessageListener.extractMessageData）
         */
        extractMessageData(msg) {
            try {
                const idObj = msg.id || {};
                let remote = idObj.remote || msg.from || '';
                
                if (typeof remote === 'object' && remote !== null) {
                    remote = remote._serialized || remote.user || '';
                }
                if (typeof remote !== 'string') {
                    remote = String(remote || '');
                }
                
                return {
                    id: idObj.id || msg.id || null,
                    from: this.extractUserId(msg.from),
                    fromName: msg.notifyName || msg.pushname || 'Unknown',
                    fromMe: msg.hasOwnProperty('isFromMe') ? msg.isFromMe : false,
                    chatId: remote ? remote.split('@')[0] : 'Unknown',
                    type: msg.type || 'chat',
                    isGroup: remote.includes('@g.us'),
                    body: msg.body || '',
                    timestamp: msg.t ? msg.t * 1000 : Date.now()
                };
            } catch (error) {
                console.error('[AutoJoinOptimized] ❌ 提取消息数据失败:', error);
                return {
                    id: null,
                    from: 'Unknown',
                    body: '',
                    timestamp: Date.now()
                };
            }
        }
        
        /**
         * 提取用户ID
         */
        extractUserId(from) {
            if (!from) return 'Unknown';
            
            if (typeof from === 'string') {
                return from;
            }
            
            if (from.user) {
                return from.user;
            }
            
            if (from._serialized) {
                return from._serialized.split('@')[0];
            }
            
            return 'Unknown';
        }
        
        /**
         * 处理消息（5步判断流程）
         */
        handleMessage(messageData) {
            
            // 步骤1: 已在 onMessage 中完成（监听消息事件）
            
            // 步骤2: 检查是否启用聊天机器人功能（可选）
            const chatbotEnabled = this.isChatbotEnabled();
            
            // 步骤3: 检查是否启用群组链接自动加入功能
            const autoJoinEnabled = this.isAutoJoinEnabled();
            
            if (!autoJoinEnabled) {
                return;
            }
            
            // 步骤4: 判断消息是否包含群组链接
            const messageText = messageData.body || '';
            if (!this.containsGroupLink(messageText)) {
                return;
            }
            
            
            // 步骤5: 自动加入群组
            this.processGroupLinks(messageText);
        }
        

        
        /**
         * 设置配置监听器
         */
        setupConfigListener() {
            // 监听 localStorage 变化
            window.addEventListener('storage', (e) => {
                if (e.key === 'entralinksgrupos') {
                    const enabled = e.newValue === 'true';
                    console.log('[AutoJoinOptimized] 📝 配置已更新:', enabled ? '✅ 已启用' : '❌ 未启用');
                }
            });
        }
        
        /**
         * 步骤2: 检查是否启用聊天机器人功能
         */
        isChatbotEnabled() {
            // 检查聊天机器人核心是否激活
            const coreActive = window.chatbotFlowCore && window.chatbotFlowCore.isActive;
            
            // 检查是否有流程数据
            const hasFlowData = window.chatbotFlowCore && window.chatbotFlowCore.flowData;
            
            return coreActive && hasFlowData;
        }
        
        /**
         * 步骤3: 检查是否启用群组链接自动加入功能
         */
        isAutoJoinEnabled() {
            return localStorage.getItem('entralinksgrupos') === 'true';
        }
        
        /**
         * 步骤4: 判断消息是否包含群组链接
         */
        containsGroupLink(text) {
            if (!text || typeof text !== 'string') {
                return false;
            }
            
            return text.includes('chat.whatsapp.com/');
        }
        
        /**
         * 步骤5: 处理群组链接
         */
        processGroupLinks(text) {
            console.log('[AutoJoinOptimized] 步骤5: 🔗 处理群组链接...');
            
            // 提取所有邀请码
            const inviteCodes = this.extractAllInviteCodes(text);
            
            if (inviteCodes.length === 0) {
                console.log('[AutoJoinOptimized] ⚠️ 未找到有效的邀请码');
                return;
            }
            
            console.log('[AutoJoinOptimized] 🔗 找到邀请码:', inviteCodes);
            
            // 逐个加入（带延迟，避免频率限制）
            inviteCodes.forEach((code, index) => {
                setTimeout(() => {
                    this.autoJoinGroup(code);
                }, index * 3000); // 每个链接间隔3秒
            });
        }
        
        /**
         * 停止监听
         */
        stop() {
            if (!this.isListening) {
                console.log('[AutoJoinOptimized] ⚠️ 监听器未运行');
                return;
            }
            
            // 移除所有事件监听器
            this.eventHandlers.forEach(handler => {
                if (handler && handler.remove) {
                    handler.remove();
                }
            });
            
            this.eventHandlers = [];
            this.isListening = false;
            
            console.log('[AutoJoinOptimized] ⏹️ 消息监听器已停止');
        }
        
        /**
         * 提取所有群组邀请码
         */
        extractAllInviteCodes(text) {
            const urlRegex = /(?:https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9]{22})/g;
            const codes = [];
            let match;
            
            while ((match = urlRegex.exec(text)) !== null) {
                if (match[1] && match[1].length === 22) {
                    codes.push(match[1]);
                }
            }
            
            // 去重
            return [...new Set(codes)];
        }
        
        /**
         * 自动加入群组
         */
        async autoJoinGroup(inviteCode) {
            // 检查是否已处理过
            if (this.processedLinks.has(inviteCode)) {
                console.log('[AutoJoinOptimized] ⏭️ 邀请码已处理过，跳过:', inviteCode);
                return;
            }
            
            // 标记为已处理
            this.processedLinks.add(inviteCode);
            this.cleanCache(this.processedLinks);
            
            console.log('[AutoJoinOptimized] 🔗 准备加入群组:', inviteCode);
            
            try {
                let groupName = '未知群组';
                let result = null;
                
                // 先获取群组信息
                try {
                    if (window.WPP && window.WPP.group && window.WPP.group.getGroupInfoFromInviteCode) {
                        const groupInfo = await window.WPP.group.getGroupInfoFromInviteCode(inviteCode);
                        groupName = groupInfo?.subject || groupInfo?.name || '未知群组';
                        console.log('[AutoJoinOptimized] 📋 群组信息:', groupName);
                    }
                } catch (infoError) {
                    console.warn('[AutoJoinOptimized] ⚠️ 获取群组信息失败:', infoError.message);
                }
                
                // 尝试加入群组
                // 方法1: WPP.group.join
                if (window.WPP && window.WPP.group && window.WPP.group.join) {
                    console.log('[AutoJoinOptimized] 🎯 使用 WPP.group.join');
                    result = await window.WPP.group.join(inviteCode);
                }
                // 方法2: WUPE.group.joinViaLink
                else if (window.WUPE && window.WUPE.group && window.WUPE.group.joinViaLink) {
                    console.log('[AutoJoinOptimized] 🎯 使用 WUPE.group.joinViaLink');
                    result = await window.WUPE.group.joinViaLink(inviteCode);
                }
                else {
                    throw new Error('没有可用的加入群组 API');
                }
                
                console.log('[AutoJoinOptimized] ✅ 成功加入群组:', result);
                this.showNotification(`已自动加入群组: ${groupName}`, 'success');
                
                // 记录历史
                this.recordHistory(inviteCode, groupName);
                
            } catch (error) {
                console.error('[AutoJoinOptimized] ❌ 加入群组失败:', error);
                this.showNotification(`加入群组失败: ${error.message}`, 'error');
                
                // 从已处理列表移除，允许重试
                this.processedLinks.delete(inviteCode);
            }
        }
        
        /**
         * 清理缓存
         */
        cleanCache(cache) {
            if (cache.size > this.maxCacheSize) {
                const entries = Array.from(cache);
                const deleteCount = Math.floor(this.maxCacheSize / 2);
                entries.slice(0, deleteCount).forEach(key => {
                    cache.delete(key);
                });
                console.log(`[AutoJoinOptimized] 🧹 清理缓存: 删除 ${deleteCount} 条旧记录`);
            }
        }
        
        /**
         * 显示通知
         */
        showNotification(message, type = 'info') {
            try {
                if (typeof toastr !== 'undefined') {
                    toastr[type](message);
                } else {
                    console.log(`[AutoJoinOptimized] [${type.toUpperCase()}] ${message}`);
                }
            } catch (error) {
                console.log(`[AutoJoinOptimized] [${type.toUpperCase()}] ${message}`);
            }
        }
        
        /**
         * 记录历史
         */
        recordHistory(inviteCode, groupName) {
            try {
                const record = {
                    inviteCode,
                    groupName,
                    timestamp: Date.now(),
                    date: new Date().toISOString()
                };
                
                this.autoJoinHistory.push(record);
                
                // 只保留最近50条
                if (this.autoJoinHistory.length > 50) {
                    this.autoJoinHistory = this.autoJoinHistory.slice(-50);
                }
                
                this.saveHistory();
                
                console.log('[AutoJoinOptimized] 📊 已记录历史:', record);
                
            } catch (error) {
                console.warn('[AutoJoinOptimized] ⚠️ 记录历史失败:', error);
            }
        }
        
        /**
         * 加载历史
         */
        loadHistory() {
            try {
                const data = localStorage.getItem('autoJoinHistory');
                return data ? JSON.parse(data) : [];
            } catch (error) {
                console.warn('[AutoJoinOptimized] ⚠️ 加载历史失败:', error);
                return [];
            }
        }
        
        /**
         * 保存历史
         */
        saveHistory() {
            try {
                localStorage.setItem('autoJoinHistory', JSON.stringify(this.autoJoinHistory));
            } catch (error) {
                console.warn('[AutoJoinOptimized] ⚠️ 保存历史失败:', error);
            }
        }
        
        /**
         * 打印当前状态
         */
        printStatus() {
            console.log('[AutoJoinOptimized] 📊 当前状态:');
            console.log('  - 已初始化:', this.isInitialized);
            console.log('  - 正在监听:', this.isListening);
            console.log('  - 聊天机器人功能:', this.isChatbotEnabled() ? '✅ 已启用' : '❌ 未启用');
            console.log('  - 群组链接自动加入:', this.isAutoJoinEnabled() ? '✅ 已启用' : '❌ 未启用');
            console.log('  - 已处理链接数:', this.processedLinks.size);
            console.log('  - 已处理消息数:', this.processedMessages.size);
            console.log('  - 历史记录数:', this.autoJoinHistory.length);
        }
        
        /**
         * 获取统计信息
         */
        getStats() {
            return {
                isInitialized: this.isInitialized,
                isListening: this.isListening,
                chatbotEnabled: this.isChatbotEnabled(),
                autoJoinEnabled: this.isAutoJoinEnabled(),
                processedLinksCount: this.processedLinks.size,
                processedMessagesCount: this.processedMessages.size,
                historyCount: this.autoJoinHistory.length,
                history: this.autoJoinHistory
            };
        }
        
        /**
         * 清空缓存和历史
         */
        clearAll() {
            console.log('[AutoJoinOptimized] 🧹 清空所有数据...');
            
            this.processedLinks.clear();
            this.processedMessages.clear();
            this.autoJoinHistory = [];
            this.saveHistory();
            
            console.log('[AutoJoinOptimized] ✅ 数据已清空');
        }
        
        /**
         * 销毁
         */
        destroy() {
            console.log('[AutoJoinOptimized] 🛑 销毁...');
            
            this.stop();
            this.processedLinks.clear();
            this.processedMessages.clear();
            this.isInitialized = false;
            
            console.log('[AutoJoinOptimized] ✅ 已销毁');
        }
    }
    
    // ========================================
    // 创建单例并全局暴露
    // ========================================
    
    const autoJoinOptimized = new AutoJoinOptimized();
    
    // 全局暴露（用于调试和手动控制）
    window.AutoJoinOptimized = autoJoinOptimized;
    
    // 便捷测试函数
    window.testAutoJoinOptimized = async function(link) {
        if (!link) {
            console.log('用法: testAutoJoinOptimized("https://chat.whatsapp.com/XXXXXX")');
            return;
        }
        
        const match = link.match(/chat\.whatsapp\.com\/([A-Za-z0-9]{22})/);
        if (!match) {
            console.error('无效的群组链接');
            return;
        }
        
        const inviteCode = match[1];
        
        // 清除已处理标记
        autoJoinOptimized.processedLinks.delete(inviteCode);
        
        // 加入群组
        await autoJoinOptimized.autoJoinGroup(inviteCode);
    };
    
    window.getAutoJoinStats = function() {
        return autoJoinOptimized.getStats();
    };
    
    window.clearAutoJoinData = function() {
        autoJoinOptimized.clearAll();
    };
    
    // 延迟初始化，确保 WPP 已加载
    setTimeout(() => {
        autoJoinOptimized.init();
    }, 5000); // 延迟5秒，确保 WPP 完全加载
    
    console.log('[AutoJoinOptimized] ✅ 模块已加载（页面上下文）');
    console.log('[AutoJoinOptimized] 💡 测试命令:');
    console.log('  - testAutoJoinOptimized("链接") - 手动测试加入群组');
    console.log('  - getAutoJoinStats() - 获取统计信息');
    console.log('  - clearAutoJoinData() - 清空所有数据');
    
})(window);
