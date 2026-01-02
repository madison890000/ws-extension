/**
 * 自动删除和克隆群组功能 - 测试脚本
 * 
 * 使用方法：
 * 1. 在浏览器控制台粘贴此脚本
 * 2. 运行测试命令
 */

(function() {
    'use strict';
    
    console.log('🧪 [测试脚本] 自动删除和克隆群组功能测试工具已加载');
    
    // ========================================
    // 测试工具类
    // ========================================
    
    class GroupFeaturesTest {
        constructor() {
            this.testResults = [];
        }
        
        /**
         * 运行所有测试
         */
        async runAllTests() {
            console.log('🚀 [测试] 开始运行所有测试...\n');
            
            await this.testAutoDeleteFeature();
            await this.testCloneFeature();
            
            this.printTestResults();
        }
        
        /**
         * 测试自动删除功能
         */
        async testAutoDeleteFeature() {
            console.log('📋 [测试] 自动删除功能测试\n');
            console.log('='.repeat(60));
            
            // 测试1: 检查功能是否启用
            const test1 = this.checkAutoDeleteEnabled();
            this.testResults.push(test1);
            
            // 测试2: 检查事件监听器
            const test2 = this.checkEventListeners();
            this.testResults.push(test2);
            
            // 测试3: 检查API可用性
            const test3 = this.checkDeleteAPIs();
            this.testResults.push(test3);
            
            // 测试4: 检查当前用户信息
            const test4 = await this.checkCurrentUserInfo();
            this.testResults.push(test4);
            
            console.log('='.repeat(60) + '\n');
        }
        
        /**
         * 测试克隆功能
         */
        async testCloneFeature() {
            console.log('📋 [测试] 克隆群组功能测试\n');
            console.log('='.repeat(60));
            
            // 测试1: 检查克隆API可用性
            const test1 = this.checkCloneAPIs();
            this.testResults.push(test1);
            
            // 测试2: 检查UI元素
            const test2 = this.checkCloneUIElements();
            this.testResults.push(test2);
            
            console.log('='.repeat(60) + '\n');
        }
        
        /**
         * 检查自动删除功能是否启用
         */
        checkAutoDeleteEnabled() {
            const apagaexcluido = localStorage.getItem('apagaexcluido') === 'true';
            const apagaeusai = localStorage.getItem('apagaeusai') === 'true';
            
            const passed = apagaexcluido || apagaeusai;
            
            console.log('✓ 测试: 自动删除功能启用状态');
            console.log(`  - 删除被踢出消息: ${apagaexcluido ? '✅ 已启用' : '❌ 未启用'}`);
            console.log(`  - 删除退出消息: ${apagaeusai ? '✅ 已启用' : '❌ 未启用'}`);
            console.log(`  结果: ${passed ? '✅ 通过' : '⚠️ 警告 - 功能未启用'}\n`);
            
            return {
                name: '自动删除功能启用状态',
                passed,
                details: { apagaexcluido, apagaeusai }
            };
        }
        
        /**
         * 检查事件监听器
         */
        checkEventListeners() {
            const handler = window.GroupEventsHandlerWAJS;
            
            if (!handler) {
                console.log('✗ 测试: 事件监听器');
                console.log('  结果: ❌ 失败 - GroupEventsHandlerWAJS 未找到\n');
                return {
                    name: '事件监听器',
                    passed: false,
                    details: { error: 'Handler not found' }
                };
            }
            
            const stats = handler.getStats();
            const passed = stats.isInitialized && stats.eventListenersCount > 0;
            
            console.log('✓ 测试: 事件监听器');
            console.log(`  - 已初始化: ${stats.isInitialized ? '✅' : '❌'}`);
            console.log(`  - WPP就绪: ${stats.isWPPReady ? '✅' : '❌'}`);
            console.log(`  - 监听器数量: ${stats.eventListenersCount}`);
            console.log(`  结果: ${passed ? '✅ 通过' : '❌ 失败'}\n`);
            
            return {
                name: '事件监听器',
                passed,
                details: stats
            };
        }
        
        /**
         * 检查删除API可用性
         */
        checkDeleteAPIs() {
            const apis = {
                'WPPBridgeClient.deleteChat': !!window.WPPBridgeClient?.deleteChat,
                'WPP.chat.delete': !!window.WPP?.chat?.delete,
                'WPP.chat.deleteChat': !!window.WPP?.chat?.deleteChat,
                'WUPE.chat.deleteChat': !!window.WUPE?.chat?.deleteChat,
                'WUPE.deleteChat': !!window.WUPE?.deleteChat,
                'Store.Cmd.deleteChat': !!window.Store?.Cmd?.deleteChat,
                'WPP.chat.sendClear': !!window.WPP?.chat?.sendClear,
                'WPP.chat.archive': !!window.WPP?.chat?.archive
            };
            
            const availableCount = Object.values(apis).filter(v => v).length;
            const passed = availableCount > 0;
            
            console.log('✓ 测试: 删除API可用性');
            Object.entries(apis).forEach(([name, available]) => {
                console.log(`  - ${name}: ${available ? '✅' : '❌'}`);
            });
            console.log(`  可用API数量: ${availableCount}/8`);
            console.log(`  结果: ${passed ? '✅ 通过' : '❌ 失败'}\n`);
            
            return {
                name: '删除API可用性',
                passed,
                details: { apis, availableCount }
            };
        }
        
        /**
         * 检查当前用户信息
         */
        async checkCurrentUserInfo() {
            const handler = window.GroupEventsHandlerWAJS;
            
            if (!handler) {
                console.log('✗ 测试: 当前用户信息');
                console.log('  结果: ❌ 失败 - Handler未找到\n');
                return {
                    name: '当前用户信息',
                    passed: false,
                    details: { error: 'Handler not found' }
                };
            }
            
            const hasUserId = !!handler.currentUserId;
            const hasLidUser = !!handler.currentLidUser;
            const passed = hasUserId || hasLidUser;
            
            console.log('✓ 测试: 当前用户信息');
            console.log(`  - 用户ID: ${hasUserId ? '✅ ' + handler.currentUserId : '❌ 未获取'}`);
            console.log(`  - 用户号码: ${handler.currentUserNumber || '未获取'}`);
            console.log(`  - LID用户: ${hasLidUser ? '✅ 已获取' : '❌ 未获取'}`);
            console.log(`  结果: ${passed ? '✅ 通过' : '❌ 失败'}\n`);
            
            return {
                name: '当前用户信息',
                passed,
                details: {
                    userId: handler.currentUserId,
                    userNumber: handler.currentUserNumber,
                    hasLidUser
                }
            };
        }
        
        /**
         * 检查克隆API可用性
         */
        checkCloneAPIs() {
            const apis = {
                'WPPBridgeClient.createGroup': !!window.WPPBridgeClient?.createGroup,
                'WPPBridgeClient.getGroupInfoFromInviteCode': !!window.WPPBridgeClient?.getGroupInfoFromInviteCode,
                'WPP.group.create': !!window.WPP?.group?.create,
                'WPP.group.getGroupInfoFromInviteCode': !!window.WPP?.group?.getGroupInfoFromInviteCode,
                'WUPE.group.create': !!window.WUPE?.group?.create,
                'WUPE.group.getGroupInfoFromInviteCode': !!window.WUPE?.group?.getGroupInfoFromInviteCode
            };
            
            const availableCount = Object.values(apis).filter(v => v).length;
            const passed = availableCount >= 2; // 至少需要create和getInfo各一个
            
            console.log('✓ 测试: 克隆API可用性');
            Object.entries(apis).forEach(([name, available]) => {
                console.log(`  - ${name}: ${available ? '✅' : '❌'}`);
            });
            console.log(`  可用API数量: ${availableCount}/6`);
            console.log(`  结果: ${passed ? '✅ 通过' : '⚠️ 警告 - API不完整'}\n`);
            
            return {
                name: '克隆API可用性',
                passed,
                details: { apis, availableCount }
            };
        }
        
        /**
         * 检查克隆UI元素
         */
        checkCloneUIElements() {
            const elements = {
                'link-clonar': !!document.getElementById('link-clonar'),
                'corpoautoclona': !!document.getElementById('corpoautoclona'),
                'clonando': !!document.getElementById('clonando'),
                'myB4r': !!document.getElementById('myB4r')
            };
            
            const availableCount = Object.values(elements).filter(v => v).length;
            const passed = availableCount === Object.keys(elements).length;
            
            console.log('✓ 测试: 克隆UI元素');
            Object.entries(elements).forEach(([name, available]) => {
                console.log(`  - ${name}: ${available ? '✅' : '❌'}`);
            });
            console.log(`  可用元素: ${availableCount}/${Object.keys(elements).length}`);
            console.log(`  结果: ${passed ? '✅ 通过' : '⚠️ 警告 - UI未完全加载'}\n`);
            
            return {
                name: '克隆UI元素',
                passed,
                details: { elements, availableCount }
            };
        }
        
        /**
         * 打印测试结果摘要
         */
        printTestResults() {
            console.log('\n' + '='.repeat(60));
            console.log('📊 测试结果摘要');
            console.log('='.repeat(60));
            
            const totalTests = this.testResults.length;
            const passedTests = this.testResults.filter(t => t.passed).length;
            const failedTests = totalTests - passedTests;
            
            console.log(`\n总测试数: ${totalTests}`);
            console.log(`✅ 通过: ${passedTests}`);
            console.log(`❌ 失败: ${failedTests}`);
            console.log(`成功率: ${((passedTests / totalTests) * 100).toFixed(1)}%\n`);
            
            if (failedTests > 0) {
                console.log('失败的测试:');
                this.testResults
                    .filter(t => !t.passed)
                    .forEach(t => {
                        console.log(`  ❌ ${t.name}`);
                    });
            }
            
            console.log('\n' + '='.repeat(60));
            
            // 返回结果对象
            return {
                total: totalTests,
                passed: passedTests,
                failed: failedTests,
                successRate: (passedTests / totalTests) * 100,
                details: this.testResults
            };
        }
    }
    
    // ========================================
    // 便捷测试函数
    // ========================================
    
    /**
     * 运行完整测试
     */
    window.testGroupFeatures = async function() {
        const tester = new GroupFeaturesTest();
        return await tester.runAllTests();
    };
    
    /**
     * 快速诊断
     */
    window.diagnoseGroupFeatures = function() {
        console.log('🔍 [诊断] 快速诊断群组功能\n');
        
        // 1. 自动删除功能
        console.log('1️⃣ 自动删除功能:');
        const apagaexcluido = localStorage.getItem('apagaexcluido') === 'true';
        const apagaeusai = localStorage.getItem('apagaeusai') === 'true';
        console.log(`   删除被踢出: ${apagaexcluido ? '✅ 启用' : '❌ 禁用'}`);
        console.log(`   删除退出: ${apagaeusai ? '✅ 启用' : '❌ 禁用'}`);
        
        // 2. 事件处理器
        console.log('\n2️⃣ 事件处理器:');
        if (window.GroupEventsHandlerWAJS) {
            const stats = window.GroupEventsHandlerWAJS.getStats();
            console.log(`   初始化: ${stats.isInitialized ? '✅' : '❌'}`);
            console.log(`   监听器: ${stats.eventListenersCount} 个`);
        } else {
            console.log('   ❌ 未找到');
        }
        
        // 3. 克隆功能
        console.log('\n3️⃣ 克隆功能:');
        const hasCreateAPI = !!(window.WPPBridgeClient?.createGroup || window.WPP?.group?.create);
        const hasInfoAPI = !!(window.WPPBridgeClient?.getGroupInfoFromInviteCode || window.WPP?.group?.getGroupInfoFromInviteCode);
        console.log(`   创建API: ${hasCreateAPI ? '✅ 可用' : '❌ 不可用'}`);
        console.log(`   信息API: ${hasInfoAPI ? '✅ 可用' : '❌ 不可用'}`);
        
        console.log('\n✅ 诊断完成\n');
    };
    
    /**
     * 测试删除聊天（模拟）
     */
    window.testDeleteChat = async function(chatId) {
        if (!chatId) {
            console.log('❌ 请提供聊天ID');
            console.log('用法: testDeleteChat("123456789@g.us")');
            return;
        }
        
        console.log(`🧪 [测试] 测试删除聊天: ${chatId}\n`);
        
        try {
            if (window.GroupEventsHandlerWAJS) {
                await window.GroupEventsHandlerWAJS.deleteChat(chatId);
                console.log('✅ 删除成功');
            } else {
                console.log('❌ GroupEventsHandlerWAJS 未找到');
            }
        } catch (error) {
            console.error('❌ 删除失败:', error.message);
        }
    };
    
    /**
     * 测试获取群组信息
     */
    window.testGetGroupInfo = async function(inviteCode) {
        if (!inviteCode) {
            console.log('❌ 请提供邀请码');
            console.log('用法: testGetGroupInfo("ABC123XYZ456789")');
            return;
        }
        
        console.log(`🧪 [测试] 获取群组信息: ${inviteCode}\n`);
        
        try {
            let info = null;
            
            if (window.WPPBridgeClient?.getGroupInfoFromInviteCode) {
                console.log('尝试: WPPBridgeClient.getGroupInfoFromInviteCode');
                info = await window.WPPBridgeClient.getGroupInfoFromInviteCode(inviteCode);
            } else if (window.WPP?.group?.getGroupInfoFromInviteCode) {
                console.log('尝试: WPP.group.getGroupInfoFromInviteCode');
                info = await window.WPP.group.getGroupInfoFromInviteCode(inviteCode);
            } else {
                throw new Error('没有可用的API');
            }
            
            console.log('✅ 获取成功:');
            console.log(info);
            return info;
        } catch (error) {
            console.error('❌ 获取失败:', error.message);
        }
    };
    
    // ========================================
    // 打印使用说明
    // ========================================
    
    console.log('\n📖 可用的测试命令:');
    console.log('  - testGroupFeatures()           运行完整测试');
    console.log('  - diagnoseGroupFeatures()       快速诊断');
    console.log('  - testDeleteChat(chatId)        测试删除聊天');
    console.log('  - testGetGroupInfo(code)        测试获取群组信息');
    console.log('\n示例:');
    console.log('  testGroupFeatures()');
    console.log('  diagnoseGroupFeatures()');
    console.log('  testDeleteChat("123456789@g.us")');
    console.log('  testGetGroupInfo("ABC123XYZ456789")');
    console.log('\n');
    
})();
