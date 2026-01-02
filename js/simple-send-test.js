/**
 * 简化发送测试 - 只测试单一发送方式
 */

(function() {
    'use strict';
    
    console.log('[SimpleSendTest] 🧪 简化发送测试加载中...');
    
    /**
     * 测试单一发送方式
     */
    async function testSimpleSend(chatId, text = '🧪 简化发送测试') {
        console.log('\n[SimpleSendTest] 🎯 开始测试单一发送方式...');
        
        const testResult = {
            success: false,
            method: 'WPP.chat.sendTextMessage',
            error: null,
            result: null
        };
        
        try {
            // 检测并恢复原始函数
            if (window.WPPRestore) {
                console.log('[SimpleSendTest] 🔄 检测并恢复原始 WPP 函数');
                
                const detection = window.WPPRestore.detect();
                if (detection.isOverridden) {
                    console.log('[SimpleSendTest] ⚠️ 检测到函数被重写，正在恢复...');
                    await window.WPPRestore.restore();
                }
            }
            
            // 使用单一方式发送
            console.log('[SimpleSendTest] 📤 使用 WPP.chat.sendTextMessage 发送');
            const sendOptions = {
                createChat: true,
                waitForAck: true
            };
            
            const result = await window.WPP.chat.sendTextMessage(chatId, text, sendOptions);
            
            testResult.success = true;
            testResult.result = result;
            console.log('[SimpleSendTest] ✅ 单一发送方式测试成功');
            
        } catch (error) {
            testResult.success = false;
            testResult.error = error.message;
            console.error('[SimpleSendTest] ❌ 单一发送方式测试失败:', error.message);
        }
        
        return testResult;
    }
    
    /**
     * 批量测试发送
     */
    async function testBatchSend(messages, delay = 1000) {
        console.log(`\n[SimpleSendTest] 📦 开始批量发送测试 (${messages.length} 条消息)`);
        
        const results = [];
        
        for (let i = 0; i < messages.length; i++) {
            const { chatId, text } = messages[i];
            
            console.log(`[SimpleSendTest] 📤 发送第 ${i + 1}/${messages.length} 条消息`);
            
            const result = await testSimpleSend(chatId, text);
            results.push({
                index: i + 1,
                chatId,
                ...result
            });
            
            // 延迟避免被限制
            if (i < messages.length - 1) {
                console.log(`[SimpleSendTest] ⏳ 等待 ${delay}ms...`);
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
        
        const successCount = results.filter(r => r.success).length;
        console.log(`\n[SimpleSendTest] 📊 批量发送完成: ${successCount}/${messages.length} 成功`);
        
        return results;
    }
    
    /**
     * 验证发送配置
     */
    function validateSendConfig() {
        console.log('\n[SimpleSendTest] 🔍 验证发送配置...');
        
        const config = {
            wppAvailable: !!window.WPP,
            chatAvailable: !!window.WPP?.chat,
            sendTextMessageAvailable: typeof window.WPP?.chat?.sendTextMessage === 'function',
            wppRestoreAvailable: !!window.WPPRestore,
            isReady: window.WPP?.isReady
        };
        
        console.log('[SimpleSendTest] 📋 发送配置状态:', config);
        
        const isValid = config.wppAvailable && 
                       config.chatAvailable && 
                       config.sendTextMessageAvailable;
        
        if (isValid) {
            console.log('[SimpleSendTest] ✅ 发送配置验证通过');
        } else {
            console.warn('[SimpleSendTest] ⚠️ 发送配置验证失败');
        }
        
        return { isValid, config };
    }
    
    // 暴露到全局
    window.SimpleSendTest = {
        test: testSimpleSend,
        testBatch: testBatchSend,
        validate: validateSendConfig
    };
    
    // 自动验证配置
    setTimeout(() => {
        validateSendConfig();
    }, 1000);
    
    console.log('[SimpleSendTest] ✅ 简化发送测试已加载');
    console.log('[SimpleSendTest] 💡 使用方法:');
    console.log('  - window.SimpleSendTest.test(chatId, text) - 测试单一发送');
    console.log('  - window.SimpleSendTest.testBatch([{chatId, text}]) - 批量测试');
    console.log('  - window.SimpleSendTest.validate() - 验证配置');
    
})();
