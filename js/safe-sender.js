/**
 * 安全消息发送器
 * 完全绕过可能有递归问题的 WhatsApp API，直接操作 DOM 和底层对象
 */

(function() {
    'use strict';
    
    console.log('[SafeSender] 🚀 安全消息发送器加载中...');
    
    /**
     * 直接通过 DOM 操作发送消息（最安全的方法）
     */
    async function sendMessageViaDom(chatId, text) {
        console.log('[SafeSender] 🎯 使用 DOM 操作发送消息');
        
        try {
            // 1. 首先确保聊天已打开
            const chatSelector = `[data-id="${chatId}"]`;
            let chatElement = document.querySelector(chatSelector);
            
            if (!chatElement) {
                // 尝试通过搜索打开聊天
                console.log('[SafeSender] 🔍 搜索并打开聊天:', chatId);
                
                // 点击搜索框
                const searchBox = document.querySelector('[data-testid="chat-list-search"]') || 
                                document.querySelector('div[contenteditable="true"][data-tab="3"]');
                
                if (searchBox) {
                    searchBox.click();
                    searchBox.focus();
                    
                    // 输入聊天ID或电话号码
                    const searchText = chatId.replace('@c.us', '').replace('@g.us', '');
                    searchBox.textContent = searchText;
                    
                    // 触发输入事件
                    const inputEvent = new Event('input', { bubbles: true });
                    searchBox.dispatchEvent(inputEvent);
                    
                    // 等待搜索结果
                    await new Promise(resolve => setTimeout(resolve, 1000));
                    
                    // 点击第一个搜索结果
                    const firstResult = document.querySelector('[data-testid="cell-frame-container"]');
                    if (firstResult) {
                        firstResult.click();
                        await new Promise(resolve => setTimeout(resolve, 500));
                    }
                }
            }
            
            // 2. 找到消息输入框
            const messageBox = document.querySelector('[data-testid="conversation-compose-box-input"]') ||
                             document.querySelector('div[contenteditable="true"][data-tab="10"]') ||
                             document.querySelector('div[contenteditable="true"][role="textbox"]');
            
            if (!messageBox) {
                throw new Error('找不到消息输入框');
            }
            
            // 3. 输入消息文本
            console.log('[SafeSender] ✏️ 输入消息文本');
            messageBox.focus();
            messageBox.textContent = text;
            
            // 触发输入事件
            const inputEvent = new Event('input', { bubbles: true });
            messageBox.dispatchEvent(inputEvent);
            
            // 4. 找到发送按钮并点击
            await new Promise(resolve => setTimeout(resolve, 100));
            
            const sendButton = document.querySelector('[data-testid="send"]') ||
                             document.querySelector('span[data-testid="send"]') ||
                             document.querySelector('button[aria-label*="发送"]') ||
                             document.querySelector('button[aria-label*="Send"]');
            
            if (!sendButton) {
                // 尝试按 Enter 键发送
                console.log('[SafeSender] ⌨️ 使用 Enter 键发送');
                const enterEvent = new KeyboardEvent('keydown', {
                    key: 'Enter',
                    code: 'Enter',
                    keyCode: 13,
                    which: 13,
                    bubbles: true
                });
                messageBox.dispatchEvent(enterEvent);
            } else {
                console.log('[SafeSender] 🖱️ 点击发送按钮');
                sendButton.click();
            }
            
            console.log('[SafeSender] ✅ DOM 操作发送完成');
            return { success: true, method: 'dom' };
            
        } catch (error) {
            console.error('[SafeSender] ❌ DOM 操作发送失败:', error.message);
            throw error;
        }
    }
    
    /**
     * 使用底层 Store API 发送消息（绕过 WPP 包装）
     */
    async function sendMessageViaStore(chatId, text) {
        console.log('[SafeSender] 🏪 使用底层 Store API 发送消息');
        
        try {
            // 确保 Store 可用
            if (!window.Store) {
                throw new Error('Store 不可用');
            }
            
            // 获取聊天对象
            let chat = null;
            if (window.Store.Chat) {
                chat = window.Store.Chat.get(chatId);
                if (!chat && window.Store.Chat.find) {
                    chat = await window.Store.Chat.find(chatId);
                }
            }
            
            if (!chat) {
                throw new Error('找不到聊天对象');
            }
            
            // 创建消息对象
            const messageId = 'SAFE_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            const timestamp = Math.floor(Date.now() / 1000);
            
            const messageData = {
                id: {
                    fromMe: true,
                    remote: chat.id,
                    id: messageId,
                    _serialized: `true_${chat.id._serialized}_${messageId}`
                },
                body: text,
                type: 'chat',
                t: timestamp,
                notifyName: window.Store.Me?.attributes?.pushname || 'Me',
                from: window.Store.Me?.wid || window.Store.Me?.id,
                to: chat.id,
                self: 'out',
                ack: 0,
                local: true,
                isNewMsg: true
            };
            
            // 尝试不同的发送方法
            let result = null;
            
            // 方法1: 直接添加到聊天
            if (chat.msgs && typeof chat.msgs.add === 'function') {
                console.log('[SafeSender] 📝 添加消息到聊天');
                const msg = new window.Store.Msg.constructor(messageData);
                chat.msgs.add(msg);
                
                // 发送消息
                if (window.Store.SendMessage) {
                    result = await window.Store.SendMessage(chat, messageData);
                } else if (typeof msg.send === 'function') {
                    result = await msg.send();
                }
            }
            
            // 方法2: 使用 addAndSendMsgToChat
            if (!result && window.Store.addAndSendMsgToChat) {
                console.log('[SafeSender] 📤 使用 addAndSendMsgToChat');
                result = await window.Store.addAndSendMsgToChat(chat, messageData);
            }
            
            // 方法3: 直接调用聊天的发送方法
            if (!result && typeof chat.sendMessage === 'function') {
                console.log('[SafeSender] 💬 使用 chat.sendMessage');
                result = await chat.sendMessage(text);
            }
            
            if (result) {
                console.log('[SafeSender] ✅ Store API 发送成功');
                return { success: true, method: 'store', result };
            } else {
                throw new Error('所有 Store 方法都失败');
            }
            
        } catch (error) {
            console.error('[SafeSender] ❌ Store API 发送失败:', error.message);
            throw error;
        }
    }
    
    /**
     * 主发送函数 - 尝试多种安全方法
     */
    async function safeSendMessage(chatId, text) {
        console.log(`[SafeSender] 🚀 开始安全发送消息到: ${chatId}`);
        console.log(`[SafeSender] 📝 消息内容: ${text.substring(0, 50)}${text.length > 50 ? '...' : ''}`);
        
        const methods = [
            { name: 'Store API', func: sendMessageViaStore },
            { name: 'DOM 操作', func: sendMessageViaDom }
        ];
        
        for (const method of methods) {
            try {
                console.log(`[SafeSender] 🔄 尝试方法: ${method.name}`);
                const result = await method.func(chatId, text);
                console.log(`[SafeSender] ✅ ${method.name} 发送成功!`);
                return result;
            } catch (error) {
                console.warn(`[SafeSender] ⚠️ ${method.name} 失败:`, error.message);
                continue;
            }
        }
        
        throw new Error('所有安全发送方法都失败');
    }
    
    /**
     * 批量发送消息
     */
    async function safeSendBatch(messages, delay = 1000) {
        console.log(`[SafeSender] 📦 开始批量发送 ${messages.length} 条消息`);
        
        const results = [];
        
        for (let i = 0; i < messages.length; i++) {
            const { chatId, text } = messages[i];
            
            try {
                console.log(`[SafeSender] 📤 发送第 ${i + 1}/${messages.length} 条消息`);
                const result = await safeSendMessage(chatId, text);
                results.push({ success: true, chatId, result });
                
                // 延迟避免被限制
                if (i < messages.length - 1) {
                    console.log(`[SafeSender] ⏳ 等待 ${delay}ms...`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            } catch (error) {
                console.error(`[SafeSender] ❌ 发送到 ${chatId} 失败:`, error.message);
                results.push({ success: false, chatId, error: error.message });
            }
        }
        
        const successCount = results.filter(r => r.success).length;
        console.log(`[SafeSender] 📊 批量发送完成: ${successCount}/${messages.length} 成功`);
        
        return results;
    }
    
    // 暴露到全局
    window.SafeSender = {
        send: safeSendMessage,
        sendBatch: safeSendBatch,
        sendViaDOM: sendMessageViaDom,
        sendViaStore: sendMessageViaStore
    };
    
    console.log('[SafeSender] ✅ 安全消息发送器已加载');
    console.log('[SafeSender] 💡 使用方法:');
    console.log('  - window.SafeSender.send(chatId, text) - 安全发送单条消息');
    console.log('  - window.SafeSender.sendBatch([{chatId, text}]) - 批量发送消息');
    console.log('  - window.SafeSender.sendViaDOM(chatId, text) - 通过 DOM 操作发送');
    console.log('  - window.SafeSender.sendViaStore(chatId, text) - 通过 Store API 发送');
    
})();
