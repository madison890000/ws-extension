/**
 * 消息自动化模块 - 测试脚本
 * 用于验证模块功能是否正常
 * 
 * 使用方法: 在浏览器控制台复制运行此脚本
 */

(async function testAutomationModule() {
    console.log('');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('%c🧪 消息自动化模块测试', 'color: #00a884; font-weight: bold; font-size: 16px;');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');

    const tests = {
        passed: 0,
        failed: 0,
        total: 0
    };

    /**
     * 测试辅助函数
     */
    function test(name, fn) {
        tests.total++;
        console.log(`\n🔬 测试 ${tests.total}: ${name}`);
        
        try {
            const result = fn();
            if (result === false) {
                throw new Error('Test returned false');
            }
            tests.passed++;
            console.log(`✅ 通过`);
            return true;
        } catch (error) {
            tests.failed++;
            console.error(`❌ 失败:`, error.message);
            return false;
        }
    }

    async function asyncTest(name, fn) {
        tests.total++;
        console.log(`\n🔬 测试 ${tests.total}: ${name}`);
        
        try {
            const result = await fn();
            if (result === false) {
                throw new Error('Test returned false');
            }
            tests.passed++;
            console.log(`✅ 通过`);
            return true;
        } catch (error) {
            tests.failed++;
            console.error(`❌ 失败:`, error.message);
            return false;
        }
    }

    console.log('\n📋 第一部分: 基础环境检查');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    // 1. 检查 WA-JS
    test('WA-JS 可用性', () => {
        if (!window.WPP) {
            throw new Error('window.WPP 不存在');
        }
        if (!window.WPP.whatsapp) {
            throw new Error('window.WPP.whatsapp 不存在');
        }
        if (!window.WPP.whatsapp.MsgStore) {
            throw new Error('window.WPP.whatsapp.MsgStore 不存在');
        }
        if (!window.WPP.chat) {
            throw new Error('window.WPP.chat 不存在');
        }
        return true;
    });

    // 2. 检查模块文件加载
    test('存储模块加载', () => {
        if (!window.AutomationStorage) {
            throw new Error('AutomationStorage 未加载');
        }
        return true;
    });

    test('消息监听器加载', () => {
        if (!window.MessageListener) {
            throw new Error('MessageListener 未加载');
        }
        return true;
    });

    test('规则引擎加载', () => {
        if (!window.RuleEngine) {
            throw new Error('RuleEngine 未加载');
        }
        return true;
    });

    test('回复发送器加载', () => {
        if (!window.ReplySender) {
            throw new Error('ReplySender 未加载');
        }
        return true;
    });

    test('核心模块加载', () => {
        if (!window.AutomationCore) {
            throw new Error('AutomationCore 未加载');
        }
        return true;
    });

    test('主模块加载', () => {
        if (!window.AutomationModule) {
            throw new Error('AutomationModule 未加载');
        }
        return true;
    });

    console.log('\n📋 第二部分: 模块功能测试');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    // 3. 测试存储模块
    await asyncTest('存储模块 - 保存规则', async () => {
        const storage = new window.AutomationStorage();
        const testRule = {
            name: '测试规则',
            enabled: true,
            triggers: { type: 'keyword', keywords: ['test'] },
            actions: [{ type: 'reply', content: { text: 'test reply' } }]
        };
        
        const success = await storage.saveRule(testRule);
        if (!success) {
            throw new Error('保存规则失败');
        }
        
        // 验证保存
        const rules = await storage.getRules();
        if (rules.length === 0) {
            throw new Error('保存的规则未找到');
        }
        
        // 清理
        await storage.deleteRule(testRule.id);
        return true;
    });

    // 4. 测试消息监听器
    test('消息监听器 - 实例创建', () => {
        const listener = new window.MessageListener();
        if (!listener.isListening) {
            return true;
        }
        throw new Error('监听器状态异常');
    });

    // 5. 测试规则引擎
    await asyncTest('规则引擎 - 规则匹配', async () => {
        const engine = new window.RuleEngine();
        await engine.init();
        
        // 创建测试规则
        const testRule = {
            name: '测试规则',
            enabled: true,
            triggers: {
                type: 'keyword',
                keywords: ['hello'],
                caseSensitive: false
            },
            filters: {}
        };
        
        // 测试消息数据
        const testMessage = {
            from: 'test_user',
            body: 'hello world',
            isGroup: false
        };
        
        // 测试匹配
        const matches = engine.checkTriggers(testRule, testMessage);
        if (!matches) {
            throw new Error('规则匹配失败');
        }
        
        engine.cleanup();
        return true;
    });

    // 6. 测试回复发送器
    test('回复发送器 - 可用性检查', () => {
        const sender = new window.ReplySender();
        if (!sender.isAvailable()) {
            throw new Error('发送器不可用');
        }
        return true;
    });

    // 7. 测试主模块状态
    test('主模块 - 获取状态', () => {
        const status = window.AutomationModule.getStatus();
        if (!status) {
            throw new Error('无法获取状态');
        }
        console.log('   状态:', status);
        return true;
    });

    console.log('\n📋 第三部分: 集成测试');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    // 8. 测试添加规则
    await asyncTest('添加测试规则', async () => {
        const testRule = {
            name: '集成测试规则',
            enabled: true,
            priority: 1,
            triggers: {
                type: 'keyword',
                keywords: ['test123'],
                caseSensitive: false
            },
            filters: {
                rateLimit: {
                    enabled: true,
                    maxPerContact: 3,
                    periodMinutes: 60
                }
            },
            actions: [{
                type: 'reply',
                delay: 1000,
                content: {
                    type: 'text',
                    text: '这是自动回复测试',
                    quoteOriginal: true
                }
            }]
        };
        
        const success = await window.AutomationModule.addRule(testRule);
        if (!success) {
            throw new Error('添加规则失败');
        }
        
        return true;
    });

    // 9. 测试获取规则
    await asyncTest('获取所有规则', async () => {
        const rules = await window.AutomationModule.getRules();
        if (!Array.isArray(rules)) {
            throw new Error('规则列表格式错误');
        }
        console.log(`   找到 ${rules.length} 条规则`);
        return true;
    });

    // 10. 测试规则
    test('测试规则匹配', () => {
        const testRule = {
            triggers: {
                type: 'keyword',
                keywords: ['hello', 'hi'],
                caseSensitive: false
            }
        };
        
        const matches = window.AutomationModule.testRule(testRule, 'hello world');
        if (!matches) {
            throw new Error('规则测试失败');
        }
        return true;
    });

    // 11. 测试统计
    await asyncTest('获取统计数据', async () => {
        const stats = await window.AutomationModule.getStats();
        if (!stats) {
            throw new Error('无法获取统计数据');
        }
        console.log('   统计数据:', stats);
        return true;
    });

    console.log('\n');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('%c📊 测试结果汇总', 'color: #00a884; font-weight: bold; font-size: 16px;');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');
    console.log(`总计测试: ${tests.total}`);
    console.log(`%c✅ 通过: ${tests.passed}`, 'color: green; font-weight: bold;');
    console.log(`%c❌ 失败: ${tests.failed}`, 'color: red; font-weight: bold;');
    console.log(`成功率: ${((tests.passed / tests.total) * 100).toFixed(1)}%`);
    console.log('');

    if (tests.failed === 0) {
        console.log('%c🎉 所有测试通过！模块工作正常。', 'color: green; font-weight: bold; font-size: 14px;');
        console.log('');
        console.log('📌 下一步:');
        console.log('  1. 发送包含 "test123" 的消息测试自动回复');
        console.log('  2. 使用 window.AutomationModule.show() 打开管理界面（UI模块加载后）');
        console.log('  3. 查看文档了解更多功能');
    } else {
        console.log('%c⚠️ 部分测试失败，请检查错误信息。', 'color: orange; font-weight: bold; font-size: 14px;');
    }

    console.log('');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');

    // 返回测试结果
    return {
        total: tests.total,
        passed: tests.passed,
        failed: tests.failed,
        success: tests.failed === 0
    };
})();

