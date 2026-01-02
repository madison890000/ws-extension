/**
 * 状态消息获取功能测试脚本
 *
 * 使用方法：
 * 1. 在 WhatsApp Web 页面打开控制台 (F12)
 * 2. 复制并粘贴此脚本到控制台
 * 3. 按 Enter 执行
 *
 * 或者在扩展加载后，在控制台输入：
 * testStatusMessages()
 */

(function() {
    'use strict';

    // 测试配置
    const TEST_CONFIG = {
        maxWaitTime: 30000, // 最大等待时间（毫秒）
        retryInterval: 1000, // 重试间隔（毫秒）
        verbose: true // 详细日志
    };

    // 日志工具
    const Logger = {
        info: (msg) => console.log(`%c[INFO] ${msg}`, 'color: #4fc3f7'),
        success: (msg) => console.log(`%c[SUCCESS] ✅ ${msg}`, 'color: #81c784; font-weight: bold'),
        error: (msg) => console.error(`%c[ERROR] ❌ ${msg}`, 'color: #e57373; font-weight: bold'),
        warn: (msg) => console.warn(`%c[WARN] ⚠️ ${msg}`, 'color: #ffb74d'),
        debug: (msg) => TEST_CONFIG.verbose && console.log(`%c[DEBUG] ${msg}`, 'color: #999'),
        group: (title) => console.group(`%c${title}`, 'color: #667eea; font-weight: bold; font-size: 14px'),
        groupEnd: () => console.groupEnd()
    };

    // 测试结果
    const testResults = {
        passed: 0,
        failed: 0,
        total: 0,
        details: []
    };

    // 添加测试结果
    function addTestResult(name, passed, message = '') {
        testResults.total++;
        if (passed) {
            testResults.passed++;
            Logger.success(`${name}: PASSED ${message}`);
        } else {
            testResults.failed++;
            Logger.error(`${name}: FAILED ${message}`);
        }
        testResults.details.push({ name, passed, message });
    }

    // 等待管理器加载
    async function waitForManager() {
        Logger.info('等待 StatusMessagesManager 加载...');

        const startTime = Date.now();

        while (Date.now() - startTime < TEST_CONFIG.maxWaitTime) {
            if (window.StatusMessagesManager) {
                Logger.success('StatusMessagesManager 已加载');
                return window.StatusMessagesManager;
            }

            await new Promise(resolve => setTimeout(resolve, TEST_CONFIG.retryInterval));
            Logger.debug(`等待中... (${Math.floor((Date.now() - startTime) / 1000)}s)`);
        }

        throw new Error('StatusMessagesManager 加载超时');
    }

    // 测试 1: 检查管理器是否存在
    async function test1_CheckManager() {
        Logger.group('测试 1: 检查管理器是否存在');

        try {
            const manager = await waitForManager();
            addTestResult('管理器存在性检查', !!manager);

            // 检查必要的方法
            const methods = [
                'initialize',
                'waitForModules',
                'getMyStatus',
                'getStatusMessages',
                'getStatusById',
                'getStatusDetails',
                'getAllStatusDetails',
                'getStatusStatistics'
            ];

            Logger.info('检查必要的方法...');
            methods.forEach(method => {
                const exists = typeof manager[method] === 'function';
                Logger.debug(`  - ${method}: ${exists ? '✅' : '❌'}`);
                if (!exists) {
                    addTestResult(`方法 ${method}`, false, '方法不存在');
                }
            });

            addTestResult('管理器方法完整性', methods.every(m => typeof manager[m] === 'function'));

        } catch (error) {
            addTestResult('管理器存在性检查', false, error.message);
        }

        Logger.groupEnd();
    }

    // 测试 2: 初始化管理器
    async function test2_InitializeManager() {
        Logger.group('测试 2: 初始化管理器');

        try {
            const manager = window.StatusMessagesManager;

            if (!manager) {
                throw new Error('管理器不存在');
            }

            Logger.info('开始初始化...');
            const success = await manager.waitForModules();

            addTestResult('管理器初始化', success, success ? '初始化成功' : '初始化失败');

            if (success) {
                Logger.info('检查初始化状态...');
                Logger.debug(`  - initialized: ${manager.initialized}`);
                addTestResult('初始化状态标志', manager.initialized === true);
            }

        } catch (error) {
            addTestResult('管理器初始化', false, error.message);
        }

        Logger.groupEnd();
    }

    // 测试 3: 获取状态对象
    async function test3_GetMyStatus() {
        Logger.group('测试 3: 获取状态对象');

        try {
            const manager = window.StatusMessagesManager;

            if (!manager || !manager.initialized) {
                throw new Error('管理器未初始化');
            }

            Logger.info('获取我的状态对象...');
            const myStatus = manager.getMyStatus();

            addTestResult('获取状态对象', !!myStatus, myStatus ? '状态对象存在' : '状态对象为空');

            if (myStatus) {
                Logger.info('状态对象结构:');
                Logger.debug(`  - 类型: ${typeof myStatus}`);
                Logger.debug(`  - 构造函数: ${myStatus.constructor?.name || 'unknown'}`);
                Logger.debug(`  - msgs 属性: ${!!myStatus.msgs}`);

                if (myStatus.msgs) {
                    Logger.debug(`  - msgs._models: ${!!myStatus.msgs._models}`);
                    Logger.debug(`  - msgs.models: ${!!myStatus.msgs.models}`);
                    Logger.debug(`  - msgs.getModelsArray: ${typeof myStatus.msgs.getModelsArray}`);
                }
            }

        } catch (error) {
            addTestResult('获取状态对象', false, error.message);
        }

        Logger.groupEnd();
    }

    // 测试 4: 获取状态消息列表
    async function test4_GetStatusMessages() {
        Logger.group('测试 4: 获取状态消息列表');

        try {
            const manager = window.StatusMessagesManager;

            if (!manager || !manager.initialized) {
                throw new Error('管理器未初始化');
            }

            Logger.info('获取状态消息列表...');
            const messages = manager.getStatusMessages();

            addTestResult('获取消息列表', Array.isArray(messages), `返回类型: ${typeof messages}`);

            Logger.success(`找到 ${messages.length} 条状态消息`);

            if (messages.length > 0) {
                Logger.info('第一条消息结构:');
                const firstMsg = messages[0];
                Logger.debug(`  - id: ${firstMsg.id?._serialized || firstMsg.id?.id || 'unknown'}`);
                Logger.debug(`  - type: ${firstMsg.type || 'unknown'}`);
                Logger.debug(`  - timestamp: ${firstMsg.t || 'unknown'}`);
                Logger.debug(`  - body: ${firstMsg.body ? '(有内容)' : '(无)'}`);

                addTestResult('消息结构完整性', !!(firstMsg.id && firstMsg.type));
            } else {
                Logger.warn('没有找到状态消息（这可能是正常的，如果你还没有发布状态）');
            }

        } catch (error) {
            addTestResult('获取消息列表', false, error.message);
        }

        Logger.groupEnd();
    }

    // 测试 5: 获取格式化的状态详情
    async function test5_GetStatusDetails() {
        Logger.group('测试 5: 获取格式化的状态详情');

        try {
            const manager = window.StatusMessagesManager;

            if (!manager || !manager.initialized) {
                throw new Error('管理器未初始化');
            }

            Logger.info('获取所有状态详情...');
            const details = manager.getAllStatusDetails();

            addTestResult('获取状态详情', Array.isArray(details), `返回类型: ${typeof details}`);

            Logger.success(`获取到 ${details.length} 条格式化的状态详情`);

            if (details.length > 0) {
                Logger.info('第一条详情结构:');
                const firstDetail = details[0];
                Logger.debug(`  - id: ${firstDetail.id}`);
                Logger.debug(`  - type: ${firstDetail.type}`);
                Logger.debug(`  - timestamp: ${new Date(firstDetail.timestamp).toLocaleString()}`);
                Logger.debug(`  - body: ${firstDetail.body || '(无)'}`);
                Logger.debug(`  - caption: ${firstDetail.caption || '(无)'}`);
                Logger.debug(`  - hasMedia: ${firstDetail.hasMedia}`);

                addTestResult('详情格式化', !!(firstDetail.id && firstDetail.type && firstDetail.timestamp));
            }

        } catch (error) {
            addTestResult('获取状态详情', false, error.message);
        }

        Logger.groupEnd();
    }

    // 测试 6: 获取统计信息
    async function test6_GetStatistics() {
        Logger.group('测试 6: 获取统计信息');

        try {
            const manager = window.StatusMessagesManager;

            if (!manager || !manager.initialized) {
                throw new Error('管理器未初始化');
            }

            Logger.info('获取统计信息...');
            const stats = manager.getStatusStatistics();

            addTestResult('获取统计信息', !!stats && typeof stats === 'object');

            if (stats) {
                Logger.info('统计信息:');
                Logger.debug(`  - 总消息数: ${stats.total}`);
                Logger.debug(`  - 文本消息: ${stats.text}`);
                Logger.debug(`  - 图片消息: ${stats.image}`);
                Logger.debug(`  - 视频消息: ${stats.video}`);
                Logger.debug(`  - 音频消息: ${stats.audio}`);
                Logger.debug(`  - 其他消息: ${stats.other}`);
                Logger.debug(`  - 有消息: ${stats.hasMessages}`);

                addTestResult('统计信息完整性',
                    typeof stats.total === 'number' &&
                    typeof stats.hasMessages === 'boolean'
                );
            }

        } catch (error) {
            addTestResult('获取统计信息', false, error.message);
        }

        Logger.groupEnd();
    }

    // 测试 7: 按类型分组
    async function test7_GetMessagesByType() {
        Logger.group('测试 7: 按类型分组消息');

        try {
            const manager = window.StatusMessagesManager;

            if (!manager || !manager.initialized) {
                throw new Error('管理器未初始化');
            }

            Logger.info('按类型分组消息...');
            const grouped = manager.getStatusMessagesByType();

            addTestResult('按类型分组', !!grouped && typeof grouped === 'object');

            if (grouped) {
                Logger.info('分组结果:');
                Object.keys(grouped).forEach(type => {
                    Logger.debug(`  - ${type}: ${grouped[type].length} 条`);
                });

                addTestResult('分组结构',
                    grouped.hasOwnProperty('text') &&
                    grouped.hasOwnProperty('image') &&
                    grouped.hasOwnProperty('video')
                );
            }

        } catch (error) {
            addTestResult('按类型分组', false, error.message);
        }

        Logger.groupEnd();
    }

    // 测试 8: 获取最近的消息
    async function test8_GetRecentMessages() {
        Logger.group('测试 8: 获取最近的消息');

        try {
            const manager = window.StatusMessagesManager;

            if (!manager || !manager.initialized) {
                throw new Error('管理器未初始化');
            }

            Logger.info('获取最近 5 条消息...');
            const recent = manager.getRecentStatusMessages(5);

            addTestResult('获取最近消息', Array.isArray(recent));

            Logger.success(`获取到 ${recent.length} 条最近的消息`);

            if (recent.length > 0) {
                Logger.info('最近的消息:');
                recent.forEach((msg, index) => {
                    const time = new Date(msg.t * 1000).toLocaleString();
                    Logger.debug(`  ${index + 1}. [${msg.type}] ${time}`);
                });
            }

        } catch (error) {
            addTestResult('获取最近消息', false, error.message);
        }

        Logger.groupEnd();
    }

    // 显示测试结果摘要
    function showTestSummary() {
        console.log('\n');
        Logger.group('📊 测试结果摘要');

        console.log(`%c总测试数: ${testResults.total}`, 'font-size: 14px; font-weight: bold');
        console.log(`%c✅ 通过: ${testResults.passed}`, 'color: #81c784; font-size: 14px; font-weight: bold');
        console.log(`%c❌ 失败: ${testResults.failed}`, 'color: #e57373; font-size: 14px; font-weight: bold');

        const passRate = testResults.total > 0
            ? ((testResults.passed / testResults.total) * 100).toFixed(1)
            : 0;

        console.log(`%c通过率: ${passRate}%`,
            `color: ${passRate >= 80 ? '#81c784' : '#ffb74d'}; font-size: 14px; font-weight: bold`
        );

        if (testResults.failed > 0) {
            console.log('\n失败的测试:');
            testResults.details
                .filter(t => !t.passed)
                .forEach(t => {
                    Logger.error(`  - ${t.name}: ${t.message}`);
                });
        }

        Logger.groupEnd();

        // 返回测试结果
        return {
            success: testResults.failed === 0,
            passed: testResults.passed,
            failed: testResults.failed,
            total: testResults.total,
            passRate: passRate
        };
    }

    // 主测试函数
    async function runAllTests() {
        console.clear();
        console.log('%c╔═══════════════════════════════════════════════════════════╗', 'color: #667eea');
        console.log('%c║   状态消息获取功能 - 自动化测试套件                      ║', 'color: #667eea; font-weight: bold; font-size: 16px');
        console.log('%c╚═══════════════════════════════════════════════════════════╝', 'color: #667eea');
        console.log('\n');

        Logger.info('开始运行测试套件...');
        Logger.info(`测试配置: 最大等待时间 ${TEST_CONFIG.maxWaitTime}ms, 重试间隔 ${TEST_CONFIG.retryInterval}ms`);
        console.log('\n');

        const startTime = Date.now();

        try {
            // 运行所有测试
            await test1_CheckManager();
            await test2_InitializeManager();
            await test3_GetMyStatus();
            await test4_GetStatusMessages();
            await test5_GetStatusDetails();
            await test6_GetStatistics();
            await test7_GetMessagesByType();
            await test8_GetRecentMessages();

        } catch (error) {
            Logger.error(`测试套件执行失败: ${error.message}`);
            console.error(error);
        }

        const duration = ((Date.now() - startTime) / 1000).toFixed(2);
        Logger.info(`测试完成，耗时: ${duration}秒`);

        console.log('\n');
        const result = showTestSummary();
        console.log('\n');

        return result;
    }

    // 导出到全局
    window.testStatusMessages = runAllTests;

    // 自动运行测试
    Logger.info('测试脚本已加载！');
    Logger.info('输入 testStatusMessages() 开始测试');

    // 如果在 WhatsApp Web 页面，自动运行
    if (window.location.href.includes('web.whatsapp.com')) {
        Logger.info('检测到 WhatsApp Web 页面，3秒后自动开始测试...');
        setTimeout(() => {
            runAllTests();
        }, 3000);
    }

})();
