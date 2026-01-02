/**
 * 快捷消息模板测试工具
 * 用于测试和诊断快捷消息发送问题
 */

(function() {
    'use strict';
    
    console.log('[QuickMessageTest] 🧪 快捷消息测试工具加载中...');
    
    /**
     * 测试快捷消息发送
     */
    async function testQuickMessageSend(chatId, message) {
        console.log('\n[QuickMessageTest] 🎯 开始测试快捷消息发送...');
        console.log('[QuickMessageTest] 📍 目标聊天:', chatId);
        console.log('[QuickMessageTest] 📝 消息内容:', message);
        
        const testResult = {
            success: false,
            method: null,
            error: null,
            result: null
        };
        
        try {
            // 格式化 chatId
            let formattedChatId = chatId;
            if (!chatId.includes('@')) {
                formattedChatId = chatId + '@c.us';
            }
            console.log('[QuickMessageTest] 📍 格式化后的 chatId:', formattedChatId);
            
            // 方法1: 使用 WPPBridgeClient
            if (window.WPPBridgeClient) {
                console.log('[QuickMessageTest] 🚀 尝试使用 WPPBridgeClient');
                
                try {
                    const result = await window.WPPBridgeClient.sendTextMessage(formattedChatId, message);
                    testResult.success = true;
                    testResult.method = 'WPPBridgeClient';
                    testResult.result = result;
                    console.log('[QuickMessageTest] ✅ WPPBridgeClient 发送成功');
                    return testResult;
                } catch (bridgeError) {
                    console.warn('[QuickMessageTest] ❌ WPPBridgeClient 失败:', bridgeError.message);
                }
            }
            
            // 方法2: 使用 ReplySender
            if (window.ReplySender) {
                console.log('[QuickMessageTest] 🚀 尝试使用 ReplySender');
                
                try {
                    const sender = new window.ReplySender();
                    await sender.send({
                        chatId: formattedChatId,
                        text: message,
                        quoteMessageId: null,
                        mentions: [],
                        simulateTyping: false
                    });
                    
                    testResult.success = true;
                    testResult.method = 'ReplySender';
                    console.log('[QuickMessageTest] ✅ ReplySender 发送成功');
                    return testResult;
                } catch (replyError) {
                    console.warn('[QuickMessageTest] ❌ ReplySender 失败:', replyError.message);
                }
            }
            
            // 方法3: 使用 WAComposer
            if (window.WAComposer && window.WAComposer.sendViaNativeComposer) {
                console.log('[QuickMessageTest] 🚀 尝试使用 WAComposer');
                
                try {
                    const result = await window.WAComposer.sendViaNativeComposer(message);
                    if (result.ok) {
                        testResult.success = true;
                        testResult.method = 'WAComposer';
                        testResult.result = result;
                        console.log('[QuickMessageTest] ✅ WAComposer 发送成功');
                        return testResult;
                    } else {
                        throw new Error(result.reason || 'WAComposer 发送失败');
                    }
                } catch (composerError) {
                    console.warn('[QuickMessageTest] ❌ WAComposer 失败:', composerError.message);
                }
            }
            
            // 方法4: 使用简化发送测试
            if (window.SimpleSendTest) {
                console.log('[QuickMessageTest] 🚀 尝试使用 SimpleSendTest');
                
                try {
                    const result = await window.SimpleSendTest.test(formattedChatId, message);
                    if (result.success) {
                        testResult.success = true;
                        testResult.method = 'SimpleSendTest';
                        testResult.result = result;
                        console.log('[QuickMessageTest] ✅ SimpleSendTest 发送成功');
                        return testResult;
                    } else {
                        throw new Error(result.error || 'SimpleSendTest 发送失败');
                    }
                } catch (simpleError) {
                    console.warn('[QuickMessageTest] ❌ SimpleSendTest 失败:', simpleError.message);
                }
            }
            
            throw new Error('所有发送方法都失败');
            
        } catch (error) {
            testResult.success = false;
            testResult.error = error.message;
            console.error('[QuickMessageTest] ❌ 测试失败:', error.message);
        }
        
        return testResult;
    }
    
    /**
     * 诊断快捷消息环境
     */
    function diagnoseQuickMessageEnvironment() {
        console.log('\n[QuickMessageTest] 🔍 诊断快捷消息环境...');
        
        const diagnosis = {
            wppBridgeClient: {
                available: !!window.WPPBridgeClient,
                isReady: window.WPPBridgeClient?.isReady || false
            },
            replySender: {
                available: !!window.ReplySender,
                canInstantiate: false
            },
            waComposer: {
                available: !!window.WAComposer,
                sendViaNativeComposer: typeof window.WAComposer?.sendViaNativeComposer === 'function'
            },
            simpleSendTest: {
                available: !!window.SimpleSendTest,
                testMethod: typeof window.SimpleSendTest?.test === 'function'
            },
            toastr: {
                available: typeof toastr !== 'undefined',
                type: typeof toastr
            },
            swal: {
                available: !!window.Swal,
                type: typeof window.Swal
            },
            templates: {
                localStorage: !!localStorage.getItem('msgBroadcast_templates'),
                count: 0
            }
        };
        
        // 测试 ReplySender 实例化
        if (window.ReplySender) {
            try {
                const testSender = new window.ReplySender();
                diagnosis.replySender.canInstantiate = true;
            } catch (e) {
                diagnosis.replySender.canInstantiate = false;
            }
        }
        
        // 获取模板数量
        try {
            const templatesData = localStorage.getItem('msgBroadcast_templates');
            if (templatesData) {
                const templates = JSON.parse(templatesData);
                diagnosis.templates.count = Array.isArray(templates) ? templates.length : 0;
            }
        } catch (e) {
            diagnosis.templates.count = 0;
        }
        
        console.log('[QuickMessageTest] 📊 环境诊断结果:', diagnosis);
        return diagnosis;
    }
    
    /**
     * 测试模板变量替换
     */
    function testVariableReplacement(message, contactName = 'TestUser', greeting = '你好') {
        console.log('\n[QuickMessageTest] 🔄 测试变量替换...');
        console.log('[QuickMessageTest] 📝 原始消息:', message);
        
        let processedMessage = message;
        
        // %nc = 联系人名称
        if (processedMessage.includes('%nc')) {
            processedMessage = processedMessage.replace(/%nc/g, contactName);
            console.log('[QuickMessageTest] ✅ 替换 %nc → ' + contactName);
        }
        
        // %nr = 联系人真实名称
        if (processedMessage.includes('%nr')) {
            processedMessage = processedMessage.replace(/%nr/g, contactName);
            console.log('[QuickMessageTest] ✅ 替换 %nr → ' + contactName);
        }
        
        // %sa = 智能问候语
        if (processedMessage.includes('%sa')) {
            processedMessage = processedMessage.replace(/%sa/g, greeting);
            console.log('[QuickMessageTest] ✅ 替换 %sa → ' + greeting);
        }
        
        console.log('[QuickMessageTest] 📄 处理后消息:', processedMessage);
        return processedMessage;
    }
    
    /**
     * 获取当前活动聊天（用于测试）
     */
    async function getCurrentActiveChat() {
        console.log('\n[QuickMessageTest] 🔍 获取当前活动聊天...');
        
        try {
            if (window.WPPBridgeClient) {
                const activeChat = await window.WPPBridgeClient.getActiveChat();
                console.log('[QuickMessageTest] ✅ 活动聊天:', activeChat);
                return activeChat;
            } else {
                console.warn('[QuickMessageTest] ❌ WPPBridgeClient 不可用');
                return null;
            }
        } catch (error) {
            console.error('[QuickMessageTest] ❌ 获取活动聊天失败:', error.message);
            return null;
        }
    }
    
    // 暴露到全局
    window.QuickMessageTest = {
        test: testQuickMessageSend,
        diagnose: diagnoseQuickMessageEnvironment,
        testVariables: testVariableReplacement,
        getCurrentChat: getCurrentActiveChat
    };
    
    // 自动诊断
    setTimeout(() => {
        diagnoseQuickMessageEnvironment();
    }, 1000);
    
    console.log('[QuickMessageTest] ✅ 快捷消息测试工具已加载');
    console.log('[QuickMessageTest] 💡 使用方法:');
    console.log('  - window.QuickMessageTest.diagnose() - 诊断环境');
    console.log('  - window.QuickMessageTest.test(chatId, message) - 测试发送');
    console.log('  - window.QuickMessageTest.testVariables(message) - 测试变量替换');
    console.log('  - window.QuickMessageTest.getCurrentChat() - 获取当前聊天');
    
})();
