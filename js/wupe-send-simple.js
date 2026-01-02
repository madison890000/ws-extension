/**
 * WUPE 简化发送方法 - 参考原版WUPE核心逻辑
 * 
 * 核心原则：
 * 1. 只使用 Store.Cmd.sendTextMsgToChat（原版WUPE核心方法）
 * 2. 不使用复杂的DOM模拟
 * 3. 明确失败，不降级
 * 4. 简单、直接、可靠
 */

(function() {
    'use strict';
    
    console.log('[WUPE-Send-Simple] 🚀 初始化简化发送方法');
    
    /**
     * 等待 Store 加载完成
     * @param {number} timeout - 超时时间（毫秒）
     * @returns {Promise<boolean>} 是否成功加载
     */
    async function waitForStore(timeout = 10000) {
        const startTime = Date.now();
        
        while (Date.now() - startTime < timeout) {
            if (window.Store && window.Store.Chat && window.Store.Cmd) {
                console.log('[WUPE-Send] ✅ Store 已就绪');
                return true;
            }
            
            // 每100ms检查一次
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        console.error('[WUPE-Send] ⏱️ 等待 Store 超时');
        return false;
    }
    
    /**
     * ⭐⭐⭐ 核心发送方法（参考原版WUPE）
     * @param {string} chatId - 聊天ID（格式：123456789@c.us 或 123456789@g.us）
     * @param {string} message - 消息内容
     * @returns {Promise<Object>} 发送结果 {success: boolean, method?: string, error?: string}
     */
    window.wupeSendMessage = async function(chatId, message) {
        console.log(`[WUPE-Send] 📤 开始发送`);
        console.log(`[WUPE-Send] 目标: ${chatId.substring(0, 20)}...`);
        console.log(`[WUPE-Send] 消息: ${message.substring(0, 50)}...`);
        
        try {
            // ====== 步骤1: 等待并验证 Store API ======
            if (!window.Store || !window.Store.Chat || !window.Store.Cmd) {
                console.log('[WUPE-Send] ⏳ Store 未就绪，等待加载...');
                const storeReady = await waitForStore(10000);
                
                if (!storeReady) {
                    console.error('[WUPE-Send] ❌ WhatsApp Store API 不可用');
                    console.error('[WUPE-Send] 请确保：');
                    console.error('[WUPE-Send]   1. 已登录 WhatsApp Web');
                    console.error('[WUPE-Send]   2. 页面已完全加载');
                    console.error('[WUPE-Send]   3. 等待聊天列表显示');
                    console.error('[WUPE-Send] 调试提示：在控制台运行 test-store-debug.js 检查问题');
                    return { 
                        success: false, 
                        error: 'WhatsApp Store API not available (未登录或未加载完成)'
                    };
                }
            }
            
            // ====== 步骤2: 获取聊天对象 ======
            let chat = null;
            
            // 方法1: 使用 getModelsArray（最可靠）
            if (typeof window.Store.Chat.getModelsArray === 'function') {
                console.log('[WUPE-Send] 🔍 使用 getModelsArray 查找聊天...');
                const chats = window.Store.Chat.getModelsArray();
                console.log(`[WUPE-Send] 总聊天数: ${chats.length}`);
                
                chat = chats.find(c => {
                    try {
                        const id = c.id._serialized || c.id;
                        return id === chatId;
                    } catch (e) {
                        return false;
                    }
                });
            }
            
            // 方法2: 使用 _models（备用）
            if (!chat && window.Store.Chat._models) {
                console.log('[WUPE-Send] 🔍 使用 _models 查找聊天...');
                const chats = Object.values(window.Store.Chat._models);
                chat = chats.find(c => {
                    try {
                        const id = c.id._serialized || c.id;
                        return id === chatId;
                    } catch (e) {
                        return false;
                    }
                });
            }
            
            // 方法3: 使用 get（直接获取）
            if (!chat && typeof window.Store.Chat.get === 'function') {
                console.log('[WUPE-Send] 🔍 使用 Chat.get...');
                try {
                    chat = window.Store.Chat.get(chatId);
                } catch (e) {
                    console.warn('[WUPE-Send] Chat.get 失败:', e.message);
                }
            }
            
            if (!chat) {
                console.error('[WUPE-Send] ❌ 找不到聊天对象');
                console.error('[WUPE-Send] chatId:', chatId);
                console.error('[WUPE-Send] 可能原因：');
                console.error('[WUPE-Send]   1. chatId 格式不正确（应为: 123456789@c.us 或 123456789@g.us）');
                console.error('[WUPE-Send]   2. 该聊天不存在于当前账号');
                console.error('[WUPE-Send]   3. 聊天已被删除或归档');
                return { 
                    success: false, 
                    error: 'Chat not found: ' + chatId 
                };
            }
            
            const chatName = chat.name || chat.formattedTitle || chatId;
            console.log(`[WUPE-Send] ✅ 找到聊天: ${chatName}`);
            
            // ====== 步骤3: 发送消息（只使用原版WUPE核心方法）======
            
            if (!window.Store.Cmd.sendTextMsgToChat) {
                console.error('[WUPE-Send] ❌ Store.Cmd.sendTextMsgToChat 不可用！');
                console.error('[WUPE-Send] WhatsApp API 可能已更新');
                console.error('[WUPE-Send] Store.Cmd 可用方法:', Object.keys(window.Store.Cmd));
                return { 
                    success: false, 
                    error: 'Store.Cmd.sendTextMsgToChat method not available'
                };
            }
            
            console.log('[WUPE-Send] 🚀 调用 Store.Cmd.sendTextMsgToChat (原版核心方法)');
            
            // ⭐⭐⭐ 核心：调用 WhatsApp 原生发送方法
            await window.Store.Cmd.sendTextMsgToChat(chat, message);
            
            console.log('[WUPE-Send] ✅ 发送成功！');
            
            return { 
                success: true, 
                method: 'Store.Cmd.sendTextMsgToChat',
                chatId: chatId,
                chatName: chatName
            };
            
        } catch (error) {
            console.error('[WUPE-Send] ❌ 发送失败:', error.message);
            console.error('[WUPE-Send] 错误类型:', error.name);
            console.error('[WUPE-Send] 错误堆栈:', error.stack);
            
            return { 
                success: false, 
                error: error.message,
                errorType: error.name
            };
        }
    };
    
    /**
     * 批量发送消息
     * @param {Array<{chatId: string, message: string}>} messages - 消息列表
     * @param {number} delayMs - 每条消息之间的延迟（毫秒）
     * @returns {Promise<Object>} 发送结果统计
     */
    window.wupeSendBatch = async function(messages, delayMs = 3000) {
        console.log(`[WUPE-Send-Batch] 开始批量发送 ${messages.length} 条消息`);
        console.log(`[WUPE-Send-Batch] 延迟设置: ${delayMs}ms`);
        
        const results = {
            total: messages.length,
            success: 0,
            failed: 0,
            errors: []
        };
        
        for (let i = 0; i < messages.length; i++) {
            const {chatId, message} = messages[i];
            
            console.log(`[WUPE-Send-Batch] 发送进度: ${i + 1}/${messages.length}`);
            
            try {
                const result = await window.wupeSendMessage(chatId, message);
                
                if (result.success) {
                    results.success++;
                    console.log(`[WUPE-Send-Batch] ✅ 成功 (${i + 1}/${messages.length})`);
                } else {
                    results.failed++;
                    results.errors.push({
                        index: i,
                        chatId: chatId,
                        error: result.error
                    });
                    console.error(`[WUPE-Send-Batch] ❌ 失败 (${i + 1}/${messages.length}):`, result.error);
                }
                
            } catch (error) {
                results.failed++;
                results.errors.push({
                    index: i,
                    chatId: chatId,
                    error: error.message
                });
                console.error(`[WUPE-Send-Batch] ❌ 异常 (${i + 1}/${messages.length}):`, error.message);
            }
            
            // 延迟（最后一条消息不需要延迟）
            if (i < messages.length - 1) {
                console.log(`[WUPE-Send-Batch] ⏳ 等待 ${delayMs}ms...`);
                await new Promise(resolve => setTimeout(resolve, delayMs));
            }
        }
        
        console.log('[WUPE-Send-Batch] 📊 批量发送完成');
        console.log(`[WUPE-Send-Batch]   成功: ${results.success}`);
        console.log(`[WUPE-Send-Batch]   失败: ${results.failed}`);
        
        return results;
    };
    
    console.log('[WUPE-Send-Simple] ✅ 简化发送方法已注册');
    console.log('[WUPE-Send-Simple] 💡 使用方法:');
    console.log('[WUPE-Send-Simple]   单条: await wupeSendMessage("123456789@c.us", "Hello!")');
    console.log('[WUPE-Send-Simple]   批量: await wupeSendBatch([{chatId: "...", message: "..."}], 3000)');
    
    // ========================================================================
    // 监听来自 Content Script 的调用请求（解决上下文隔离问题）
    // ========================================================================
    
    window.addEventListener('wupeSendMessageRequest', async function(event) {
        const { requestId, chatId, message } = event.detail || {};
        
        console.log('[WUPE-Send] 📥 收到来自 Content Script 的请求:', {
            requestId,
            chatId,
            messageLength: message?.length
        });
        
        try {
            // 调用真实的 wupeSendMessage 方法
            const result = await window.wupeSendMessage(chatId, message);
            
            // 发送响应事件回 Content Script
            const responseEvent = new CustomEvent('wupeSendMessageResponse', {
                detail: {
                    requestId: requestId,
                    success: result.success,
                    method: result.method,
                    chatId: result.chatId,
                    chatName: result.chatName,
                    error: result.error
                },
                bubbles: true
            });
            window.dispatchEvent(responseEvent);
            
            console.log('[WUPE-Send] ✅ 请求处理完成，已发送响应');
            
        } catch (error) {
            console.error('[WUPE-Send] ❌ 请求处理失败:', error);
            
            // 发送错误响应
            const responseEvent = new CustomEvent('wupeSendMessageResponse', {
                detail: {
                    requestId: requestId,
                    success: false,
                    error: error.message
                },
                bubbles: true
            });
            window.dispatchEvent(responseEvent);
        }
    });
    
    console.log('[WUPE-Send-Simple] 📡 已注册 Content Script 桥接监听器');
    
})();
