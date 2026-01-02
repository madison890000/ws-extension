/**
 * 群组链接自动加入 - 优化版测试脚本
 * 用于快速测试和调试功能
 */

(function() {
    'use strict';
    
    console.log('========================================');
    console.log('群组链接自动加入 - 优化版测试脚本');
    console.log('========================================');
    
    // 测试配置
    const TEST_CONFIG = {
        // 测试用的群组链接（请替换为真实链接）
        testLink: 'https://chat.whatsapp.com/XXXXXXXXXXXXXXXXXXXXXX',
        
        // 是否启用详细日志
        verbose: true
    };
    
    /**
     * 测试1: 检查模块是否已加载
     */
    function test1_checkModuleLoaded() {
        console.log('\n📋 测试1: 检查模块是否已加载');
        console.log('─────────────────────────────────────');
        
        if (typeof window.AutoJoinOptimized === 'undefined') {
            console.error('❌ 模块未加载');
            console.log('💡 解决方案: 确保在 manifest.json 中添加了模块');
            return false;
        }
        
        console.log('✅ 模块已加载');
        return true;
    }
    
    /**
     * 测试2: 检查初始化状态
     */
    function test2_checkInitialization() {
        console.log('\n📋 测试2: 检查初始化状态');
        console.log('─────────────────────────────────────');
        
        const isInitialized = window.AutoJoinOptimized.isInitialized;
        
        if (!isInitialized) {
            console.warn('⚠️ 模块未初始化');
            console.log('💡 解决方案: 等待3秒后自动初始化，或手动调用 window.AutoJoinOptimized.init()');
            return false;
        }
        
        console.log('✅ 模块已初始化');
        return true;
    }
    
    /**
     * 测试3: 检查功能配置
     */
    function test3_checkConfiguration() {
        console.log('\n📋 测试3: 检查功能配置');
        console.log('─────────────────────────────────────');
        
        const chatbotEnabled = window.AutoJoinOptimized.isChatbotEnabled();
        const autoJoinEnabled = window.AutoJoinOptimized.isAutoJoinEnabled();
        
        console.log('聊天机器人功能:', chatbotEnabled ? '✅ 已启用' : '❌ 未启用');
        console.log('群组链接自动加入:', autoJoinEnabled ? '✅ 已启用' : '❌ 未启用');
        
        if (!autoJoinEnabled) {
            console.warn('⚠️ 群组链接自动加入功能未启用');
            console.log('💡 解决方案: 执行 localStorage.setItem("entralinksgrupos", "true")');
            return false;
        }
        
        console.log('✅ 配置正确');
        return true;
    }
    
    /**
     * 测试4: 检查消息监听器
     */
    function test4_checkMessageListener() {
        console.log('\n📋 测试4: 检查消息监听器');
        console.log('─────────────────────────────────────');
        
        const observer = window.AutoJoinOptimized.observer;
        
        if (!observer) {
            console.warn('⚠️ 消息监听器未设置');
            console.log('💡 解决方案: 等待聊天容器加载完成');
            return false;
        }
        
        console.log('✅ 消息监听器已设置');
        return true;
    }
    
    /**
     * 测试5: 检查API可用性
     */
    function test5_checkAPIAvailability() {
        console.log('\n📋 测试5: 检查API可用性');
        console.log('─────────────────────────────────────');
        
        const apis = {
            'WPP.group.join': !!(window.WPP && window.WPP.group && window.WPP.group.join),
            'WUPE.group.joinViaLink': !!(window.WUPE && window.WUPE.group && window.WUPE.group.joinViaLink),
            'WPPBridgeClient.joinGroup': !!(window.WPPBridgeClient && window.WPPBridgeClient.joinGroup)
        };
        
        let hasAPI = false;
        
        for (const [name, available] of Object.entries(apis)) {
            console.log(`${name}:`, available ? '✅ 可用' : '❌ 不可用');
            if (available) hasAPI = true;
        }
        
        if (!hasAPI) {
            console.error('❌ 没有可用的加入群组API');
            console.log('💡 解决方案: 确保 WPP 或 WUPE 库已加载');
            return false;
        }
        
        console.log('✅ 至少有一个API可用');
        return true;
    }
    
    /**
     * 测试6: 测试链接提取
     */
    function test6_testLinkExtraction() {
        console.log('\n📋 测试6: 测试链接提取');
        console.log('─────────────────────────────────────');
        
        const testMessages = [
            'https://chat.whatsapp.com/ABC123DEF456GHI789JKL0',
            '加入我们的群组: https://chat.whatsapp.com/ABC123DEF456GHI789JKL0',
            'chat.whatsapp.com/ABC123DEF456GHI789JKL0',
            '多个链接: https://chat.whatsapp.com/ABC123DEF456GHI789JKL0 和 https://chat.whatsapp.com/XYZ987UVW654TSR321PON0'
        ];
        
        testMessages.forEach((msg, index) => {
            console.log(`\n测试消息 ${index + 1}:`, msg.substring(0, 50) + '...');
            
            const contains = window.AutoJoinOptimized.containsGroupLink(msg);
            console.log('  包含群组链接:', contains ? '✅ 是' : '❌ 否');
            
            if (contains) {
                const codes = window.AutoJoinOptimized.extractAllInviteCodes(msg);
                console.log('  提取的邀请码:', codes);
            }
        });
        
        console.log('\n✅ 链接提取测试完成');
        return true;
    }
    
    /**
     * 测试7: 查看统计信息
     */
    function test7_viewStatistics() {
        console.log('\n📋 测试7: 查看统计信息');
        console.log('─────────────────────────────────────');
        
        const stats = window.AutoJoinOptimized.getStats();
        
        console.log('统计信息:');
        console.log('  - 已初始化:', stats.isInitialized);
        console.log('  - 聊天机器人功能:', stats.chatbotEnabled ? '✅ 已启用' : '❌ 未启用');
        console.log('  - 群组链接自动加入:', stats.autoJoinEnabled ? '✅ 已启用' : '❌ 未启用');
        console.log('  - 已处理链接数:', stats.processedLinksCount);
        console.log('  - 已处理消息数:', stats.processedMessagesCount);
        console.log('  - 历史记录数:', stats.historyCount);
        
        if (stats.historyCount > 0) {
            console.log('\n最近的加入记录:');
            console.table(stats.history.slice(-5));
        }
        
        console.log('\n✅ 统计信息查看完成');
        return true;
    }
    
    /**
     * 测试8: 手动测试加入群组
     */
    async function test8_manualJoinTest() {
        console.log('\n📋 测试8: 手动测试加入群组');
        console.log('─────────────────────────────────────');
        
        if (TEST_CONFIG.testLink === 'https://chat.whatsapp.com/XXXXXXXXXXXXXXXXXXXXXX') {
            console.warn('⚠️ 请先设置真实的测试链接');
            console.log('💡 修改 TEST_CONFIG.testLink 为真实的群组链接');
            return false;
        }
        
        console.log('测试链接:', TEST_CONFIG.testLink);
        console.log('准备加入群组...');
        
        try {
            await testAutoJoinOptimized(TEST_CONFIG.testLink);
            console.log('✅ 加入测试完成');
            return true;
        } catch (error) {
            console.error('❌ 加入测试失败:', error);
            return false;
        }
    }
    
    /**
     * 测试9: 测试消息事件触发
     */
    function test9_testMessageEvent() {
        console.log('\n📋 测试9: 测试消息事件触发');
        console.log('─────────────────────────────────────');
        
        console.log('触发 message-received 事件...');
        
        const testEvent = new CustomEvent('message-received', {
            detail: {
                from: '1234567890',
                message: '测试消息: https://chat.whatsapp.com/ABC123DEF456GHI789JKL0',
                type: 'text',
                timestamp: Date.now()
            }
        });
        
        window.dispatchEvent(testEvent);
        
        console.log('✅ 事件已触发，请查看控制台日志');
        console.log('💡 如果看到 [AutoJoinOptimized] 的日志，说明事件监听正常');
        
        return true;
    }
    
    /**
     * 运行所有测试
     */
    async function runAllTests() {
        console.log('\n🚀 开始运行所有测试...\n');
        
        const tests = [
            { name: '模块加载', fn: test1_checkModuleLoaded },
            { name: '初始化状态', fn: test2_checkInitialization },
            { name: '功能配置', fn: test3_checkConfiguration },
            { name: '消息监听器', fn: test4_checkMessageListener },
            { name: 'API可用性', fn: test5_checkAPIAvailability },
            { name: '链接提取', fn: test6_testLinkExtraction },
            { name: '统计信息', fn: test7_viewStatistics },
            { name: '消息事件', fn: test9_testMessageEvent }
        ];
        
        const results = [];
        
        for (const test of tests) {
            try {
                const result = await test.fn();
                results.push({ name: test.name, passed: result });
            } catch (error) {
                console.error(`❌ 测试 "${test.name}" 出错:`, error);
                results.push({ name: test.name, passed: false });
            }
        }
        
        // 打印测试结果摘要
        console.log('\n========================================');
        console.log('📊 测试结果摘要');
        console.log('========================================');
        
        const passed = results.filter(r => r.passed).length;
        const total = results.length;
        
        results.forEach(result => {
            console.log(`${result.passed ? '✅' : '❌'} ${result.name}`);
        });
        
        console.log('\n总计:', `${passed}/${total} 通过`);
        
        if (passed === total) {
            console.log('\n🎉 所有测试通过！功能正常工作。');
        } else {
            console.log('\n⚠️ 部分测试未通过，请检查上面的详细信息。');
        }
        
        console.log('\n========================================');
    }
    
    /**
     * 快速诊断
     */
    function quickDiagnose() {
        console.log('\n🔍 快速诊断');
        console.log('========================================');
        
        const checks = [
            {
                name: '模块已加载',
                check: () => typeof window.AutoJoinOptimized !== 'undefined',
                fix: '确保在 manifest.json 中添加了模块'
            },
            {
                name: '模块已初始化',
                check: () => window.AutoJoinOptimized && window.AutoJoinOptimized.isInitialized,
                fix: '等待3秒或手动调用 window.AutoJoinOptimized.init()'
            },
            {
                name: '功能已启用',
                check: () => localStorage.getItem('entralinksgrupos') === 'true',
                fix: '执行 localStorage.setItem("entralinksgrupos", "true")'
            },
            {
                name: 'API可用',
                check: () => {
                    return !!(
                        (window.WPP && window.WPP.group && window.WPP.group.join) ||
                        (window.WUPE && window.WUPE.group && window.WUPE.group.joinViaLink) ||
                        (window.WPPBridgeClient && window.WPPBridgeClient.joinGroup)
                    );
                },
                fix: '确保 WPP 或 WUPE 库已加载'
            }
        ];
        
        let allPassed = true;
        
        checks.forEach(check => {
            const passed = check.check();
            console.log(`${passed ? '✅' : '❌'} ${check.name}`);
            
            if (!passed) {
                console.log(`   💡 ${check.fix}`);
                allPassed = false;
            }
        });
        
        console.log('========================================');
        
        if (allPassed) {
            console.log('✅ 所有检查通过！功能应该正常工作。');
        } else {
            console.log('⚠️ 发现问题，请按照上面的提示修复。');
        }
        
        return allPassed;
    }
    
    // 暴露测试函数到全局
    window.testAutoJoinOptimizedSuite = {
        runAll: runAllTests,
        quickDiagnose: quickDiagnose,
        test1: test1_checkModuleLoaded,
        test2: test2_checkInitialization,
        test3: test3_checkConfiguration,
        test4: test4_checkMessageListener,
        test5: test5_checkAPIAvailability,
        test6: test6_testLinkExtraction,
        test7: test7_viewStatistics,
        test8: test8_manualJoinTest,
        test9: test9_testMessageEvent
    };
    
    // 打印使用说明
    console.log('\n💡 使用说明:');
    console.log('─────────────────────────────────────');
    console.log('1. 运行所有测试:');
    console.log('   testAutoJoinOptimizedSuite.runAll()');
    console.log('');
    console.log('2. 快速诊断:');
    console.log('   testAutoJoinOptimizedSuite.quickDiagnose()');
    console.log('');
    console.log('3. 运行单个测试:');
    console.log('   testAutoJoinOptimizedSuite.test1()  // 检查模块加载');
    console.log('   testAutoJoinOptimizedSuite.test2()  // 检查初始化');
    console.log('   testAutoJoinOptimizedSuite.test3()  // 检查配置');
    console.log('   ... 等等');
    console.log('');
    console.log('4. 手动测试加入群组:');
    console.log('   testAutoJoinOptimized("https://chat.whatsapp.com/...")');
    console.log('');
    console.log('5. 查看统计信息:');
    console.log('   getAutoJoinStats()');
    console.log('');
    console.log('========================================\n');
    
    // 自动运行快速诊断
    setTimeout(() => {
        quickDiagnose();
    }, 1000);
    
})();
