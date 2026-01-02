/**
 * 递归问题诊断和调试工具
 * 用于检测和分析 WhatsApp API 中的递归调用问题
 */

(function() {
    'use strict';
    
    console.log('[RecursionDebugger] 🔍 递归调试工具加载中...');
    
    // 调用栈跟踪
    const callStacks = new Map();
    const maxStackDepth = 50;
    
    /**
     * 包装函数以检测递归
     */
    function wrapFunctionForRecursionDetection(obj, funcName, context = '') {
        if (!obj || typeof obj[funcName] !== 'function') {
            return false;
        }
        
        const originalFunc = obj[funcName];
        const stackKey = `${context}.${funcName}`;
        
        obj[funcName] = function(...args) {
            // 检查调用栈深度
            if (!callStacks.has(stackKey)) {
                callStacks.set(stackKey, 0);
            }
            
            const currentDepth = callStacks.get(stackKey) + 1;
            callStacks.set(stackKey, currentDepth);
            
            console.log(`[RecursionDebugger] 📞 ${stackKey} 调用深度: ${currentDepth}`);
            
            if (currentDepth > maxStackDepth) {
                console.error(`[RecursionDebugger] ❌ 检测到递归！${stackKey} 调用深度超过 ${maxStackDepth}`);
                console.trace('递归调用栈:');
                callStacks.set(stackKey, 0);
                throw new Error(`递归检测: ${stackKey} 调用深度超过限制`);
            }
            
            try {
                const result = originalFunc.apply(this, args);
                
                // 如果是 Promise，在完成后减少计数
                if (result && typeof result.then === 'function') {
                    return result.finally(() => {
                        const newDepth = Math.max(0, callStacks.get(stackKey) - 1);
                        callStacks.set(stackKey, newDepth);
                        console.log(`[RecursionDebugger] 📞 ${stackKey} 完成，深度: ${newDepth}`);
                    });
                } else {
                    const newDepth = Math.max(0, callStacks.get(stackKey) - 1);
                    callStacks.set(stackKey, newDepth);
                    console.log(`[RecursionDebugger] 📞 ${stackKey} 完成，深度: ${newDepth}`);
                    return result;
                }
            } catch (error) {
                const newDepth = Math.max(0, callStacks.get(stackKey) - 1);
                callStacks.set(stackKey, newDepth);
                console.log(`[RecursionDebugger] 📞 ${stackKey} 错误，深度: ${newDepth}`);
                throw error;
            }
        };
        
        console.log(`[RecursionDebugger] ✅ 已包装 ${stackKey} 进行递归检测`);
        return true;
    }
    
    /**
     * 诊断 WhatsApp API 状态
     */
    function diagnoseWhatsAppAPI() {
        console.log('\n[RecursionDebugger] 🔍 诊断 WhatsApp API 状态...');
        
        const diagnosis = {
            wpp: {
                available: !!window.WPP,
                isReady: window.WPP?.isReady,
                chat: !!window.WPP?.chat,
                sendTextMessage: typeof window.WPP?.chat?.sendTextMessage,
                ev: !!window.WPP?.ev,
                conn: !!window.WPP?.conn
            },
            store: {
                available: !!window.Store,
                chat: !!window.Store?.Chat,
                msg: !!window.Store?.Msg,
                me: !!window.Store?.Me,
                contact: !!window.Store?.Contact,
                addAndSendMsgToChat: typeof window.Store?.addAndSendMsgToChat,
                sendMessage: typeof window.Store?.SendMessage
            },
            listeners: {
                messageUpsert: window.WPP?.ev?._events?.['messages.upsert']?.length || 0
            }
        };
        
        console.log('[RecursionDebugger] 📊 API 诊断结果:', diagnosis);
        return diagnosis;
    }
    
    /**
     * 安装递归检测
     */
    function installRecursionDetection() {
        console.log('\n[RecursionDebugger] 🛡️ 安装递归检测...');
        
        let installed = 0;
        
        // 检测 WPP API
        if (window.WPP?.chat) {
            if (wrapFunctionForRecursionDetection(window.WPP.chat, 'sendTextMessage', 'WPP.chat')) {
                installed++;
            }
        }
        
        if (window.WPP?.conn) {
            if (wrapFunctionForRecursionDetection(window.WPP.conn, 'sendMessage', 'WPP.conn')) {
                installed++;
            }
        }
        
        // 检测 Store API
        if (window.Store) {
            if (wrapFunctionForRecursionDetection(window.Store, 'addAndSendMsgToChat', 'Store')) {
                installed++;
            }
            if (wrapFunctionForRecursionDetection(window.Store, 'SendMessage', 'Store')) {
                installed++;
            }
        }
        
        console.log(`[RecursionDebugger] ✅ 已安装 ${installed} 个递归检测器`);
        return installed;
    }
    
    /**
     * 测试发送消息（安全模式）
     */
    async function testSendMessage(chatId, text = '🧪 递归测试消息') {
        console.log('\n[RecursionDebugger] 🧪 开始安全发送测试...');
        
        const testResults = {
            storeChat: false,
            storeAddAndSend: false,
            storeSendMessage: false,
            wppConn: false,
            wppChatSend: false
        };
        
        // 测试 1: Store.Chat 直接发送
        try {
            if (window.Store?.Chat) {
                const chat = window.Store.Chat.get(chatId);
                if (chat && typeof chat.sendMessage === 'function') {
                    console.log('[RecursionDebugger] 🧪 测试 Store.Chat.sendMessage...');
                    await chat.sendMessage(text);
                    testResults.storeChat = true;
                    console.log('[RecursionDebugger] ✅ Store.Chat.sendMessage 成功');
                    return testResults;
                }
            }
        } catch (error) {
            console.warn('[RecursionDebugger] ❌ Store.Chat.sendMessage 失败:', error.message);
        }
        
        // 测试 2: Store.addAndSendMsgToChat
        try {
            if (window.Store?.addAndSendMsgToChat && window.Store?.Chat) {
                const chat = window.Store.Chat.get(chatId);
                if (chat) {
                    console.log('[RecursionDebugger] 🧪 测试 Store.addAndSendMsgToChat...');
                    const msgData = {
                        body: text,
                        type: 'chat',
                        t: Math.floor(Date.now() / 1000)
                    };
                    await window.Store.addAndSendMsgToChat(chat, msgData);
                    testResults.storeAddAndSend = true;
                    console.log('[RecursionDebugger] ✅ Store.addAndSendMsgToChat 成功');
                    return testResults;
                }
            }
        } catch (error) {
            console.warn('[RecursionDebugger] ❌ Store.addAndSendMsgToChat 失败:', error.message);
        }
        
        // 测试 3: WPP.conn.sendMessage
        try {
            if (window.WPP?.conn?.sendMessage) {
                console.log('[RecursionDebugger] 🧪 测试 WPP.conn.sendMessage...');
                await window.WPP.conn.sendMessage(chatId, {
                    type: 'chat',
                    body: text
                });
                testResults.wppConn = true;
                console.log('[RecursionDebugger] ✅ WPP.conn.sendMessage 成功');
                return testResults;
            }
        } catch (error) {
            console.warn('[RecursionDebugger] ❌ WPP.conn.sendMessage 失败:', error.message);
        }
        
        console.log('[RecursionDebugger] 📊 测试结果:', testResults);
        return testResults;
    }
    
    // 暴露到全局
    window.RecursionDebugger = {
        diagnose: diagnoseWhatsAppAPI,
        install: installRecursionDetection,
        test: testSendMessage,
        getCallStacks: () => Object.fromEntries(callStacks),
        reset: () => callStacks.clear()
    };
    
    // 自动诊断
    setTimeout(() => {
        diagnoseWhatsAppAPI();
        installRecursionDetection();
    }, 1000);
    
    console.log('[RecursionDebugger] ✅ 递归调试工具已加载');
    console.log('[RecursionDebugger] 💡 使用方法:');
    console.log('  - window.RecursionDebugger.diagnose() - 诊断 API 状态');
    console.log('  - window.RecursionDebugger.install() - 安装递归检测');
    console.log('  - window.RecursionDebugger.test(chatId) - 测试发送消息');
    console.log('  - window.RecursionDebugger.getCallStacks() - 查看调用栈');
    
})();
