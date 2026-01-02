/**
 * 群组链接自动加入功能测试工具
 * 
 * 使用方法：
 * 1. 在浏览器控制台运行此脚本
 * 2. 或者直接调用全局函数
 * 
 * @version 1.0.0
 */

(function() {
    'use strict';
    
    console.log('🧪 ========================================');
    console.log('🧪 群组链接自动加入功能测试工具');
    console.log('🧪 ========================================');
    
    /**
     * 测试1: 检查功能状态
     */
    function test1_checkStatus() {
        console.log('\n📋 测试1: 检查功能状态');
        console.log('----------------------------------------');
        
        // 检查 localStorage 设置
        const enabled = localStorage.getItem('entralinksgrupos') === 'true';
        console.log('✓ localStorage.entralinksgrupos:', enabled ? '✅ 已启用' : '❌ 未启用');
        
        // 检查处理器是否存在
        const handlerExists = !!window.GroupEventsHandlerWAJS;
        console.log('✓ GroupEventsHandlerWAJS:', handlerExists ? '✅ 已加载' : '❌ 未加载');
        
        if (handlerExists) {
            const stats = window.GroupEventsHandlerWAJS.getStats();
            console.log('✓ 处理器状态:', stats);
        }
        
        // 检查 WPP API
        console.log('✓ WPP:', !!window.WPP ? '✅' : '❌');
        console.log('✓ WPP.ev:', !!window.WPP?.ev ? '✅' : '❌');
        console.log('✓ WPP.group:', !!window.WPP?.group ? '✅' : '❌');
        console.log('✓ WPP.group.join:', !!window.WPP?.group?.join ? '✅' : '❌');
        console.log('✓ WPP.whatsapp.MsgStore:', !!window.WPP?.whatsapp?.MsgStore ? '✅' : '❌');
        
        return {
            enabled,
            handlerExists,
            wppReady: !!window.WPP?.group?.join
        };
    }
    
    /**
     * 测试2: 启用自动加入功能
     */
    function test2_enableAutoJoin() {
        console.log('\n🔧 测试2: 启用自动加入功能');
        console.log('----------------------------------------');
        
        localStorage.setItem('entralinksgrupos', 'true');
        console.log('✓ 已设置 localStorage.entralinksgrupos = true');
        
        const enabled = localStorage.getItem('entralinksgrupos') === 'true';
        console.log('✓ 验证设置:', enabled ? '✅ 成功' : '❌ 失败');
        
        return enabled;
    }
    
    /**
     * 测试3: 测试链接提取
     */
    function test3_testLinkExtraction() {
        console.log('\n🔍 测试3: 测试链接提取');
        console.log('----------------------------------------');
        
        const testMessages = [
            'https://chat.whatsapp.com/G6ZSw2BbqwV01e9sNIJnqw',
            'chat.whatsapp.com/G6ZSw2BbqwV01e9sNIJnqw',
            'Join: https://chat.whatsapp.com/G6ZSw2BbqwV01e9sNIJnqw',
            'Multiple: https://chat.whatsapp.com/ABC123456789012345678 and https://chat.whatsapp.com/XYZ987654321098765432'
        ];
        
        testMessages.forEach((msg, index) => {
            console.log(`\n测试消息 ${index + 1}:`, msg);
            
            const regex = /(?:https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9]{22})/g;
            const matches = [];
            let match;
            
            while ((match = regex.exec(msg)) !== null) {
                matches.push(match[1]);
            }
            
            console.log('  提取到的邀请码:', matches);
        });
    }
    
    /**
     * 测试4: 手动触发消息事件
     */
    function test4_triggerMessageEvent() {
        console.log('\n📨 测试4: 手动触发消息事件');
        console.log('----------------------------------------');
        
        if (!window.GroupEventsHandlerWAJS) {
            console.error('❌ GroupEventsHandlerWAJS 未加载');
            return false;
        }
        
        const testMessage = {
            body: 'https://chat.whatsapp.com/G6ZSw2BbqwV01e9sNIJnqw',
            id: 'test_' + Date.now(),
            type: 'chat'
        };
        
        console.log('✓ 测试消息:', testMessage);
        
        try {
            window.GroupEventsHandlerWAJS.checkForGroupLinks(testMessage);
            console.log('✅ 消息处理完成');
            return true;
        } catch (error) {
            console.error('❌ 消息处理失败:', error);
            return false;
        }
    }
    
    /**
     * 测试5: 直接测试加入群组
     */
    async function test5_directJoinTest(link) {
        console.log('\n🚀 测试5: 直接测试加入群组');
        console.log('----------------------------------------');
        
        if (!link) {
            link = prompt('请输入群组链接:');
            if (!link) {
                console.log('❌ 未提供链接');
                return;
            }
        }
        
        console.log('✓ 测试链接:', link);
        
        // 提取邀请码
        const match = link.match(/chat\.whatsapp\.com\/([A-Za-z0-9]{22})/);
        if (!match) {
            console.error('❌ 无效的群组链接');
            return;
        }
        
        const inviteCode = match[1];
        console.log('✓ 邀请码:', inviteCode);
        
        // 方法1: 使用测试函数
        if (window.testAutoJoinGroup) {
            console.log('\n方法1: 使用 testAutoJoinGroup()');
            try {
                const result = await window.testAutoJoinGroup(link);
                console.log('✓ 结果:', result);
            } catch (error) {
                console.error('❌ 失败:', error);
            }
        }
        
        // 方法2: 直接使用 WPP API
        if (window.WPP?.group?.join) {
            console.log('\n方法2: 直接使用 WPP.group.join()');
            try {
                const result = await window.WPP.group.join(inviteCode);
                console.log('✅ 成功加入群组:', result);
            } catch (error) {
                console.error('❌ 加入失败:', error);
            }
        }
    }
    
    /**
     * 测试6: 监听器状态检查
     */
    function test6_checkListeners() {
        console.log('\n🎧 测试6: 监听器状态检查');
        console.log('----------------------------------------');
        
        if (!window.GroupEventsHandlerWAJS) {
            console.error('❌ GroupEventsHandlerWAJS 未加载');
            return;
        }
        
        if (typeof window.GroupEventsHandlerWAJS.checkListenerStatus === 'function') {
            return window.GroupEventsHandlerWAJS.checkListenerStatus();
        } else {
            console.log('⚠️ checkListenerStatus 方法不可用');
            return window.GroupEventsHandlerWAJS.getStats();
        }
    }
    
    /**
     * 运行所有测试
     */
    async function runAllTests(testLink) {
        console.log('\n🧪 ========================================');
        console.log('🧪 开始运行所有测试');
        console.log('🧪 ========================================');
        
        const results = {
            test1: test1_checkStatus(),
            test2: test2_enableAutoJoin(),
            test3: test3_testLinkExtraction(),
            test4: test4_triggerMessageEvent(),
            test6: test6_checkListeners()
        };
        
        if (testLink) {
            results.test5 = await test5_directJoinTest(testLink);
        }
        
        console.log('\n🧪 ========================================');
        console.log('🧪 测试完成');
        console.log('🧪 ========================================');
        console.log('结果:', results);
        
        return results;
    }
    
    // 暴露到全局
    window.testAutoJoinFeature = {
        test1_checkStatus,
        test2_enableAutoJoin,
        test3_testLinkExtraction,
        test4_triggerMessageEvent,
        test5_directJoinTest,
        test6_checkListeners,
        runAllTests
    };
    
    console.log('\n💡 使用方法:');
    console.log('  testAutoJoinFeature.runAllTests() - 运行所有测试');
    console.log('  testAutoJoinFeature.runAllTests("链接") - 运行所有测试并测试加入指定群组');
    console.log('  testAutoJoinFeature.test1_checkStatus() - 检查功能状态');
    console.log('  testAutoJoinFeature.test5_directJoinTest("链接") - 直接测试加入群组');
    console.log('  testAutoJoinFeature.test6_checkListeners() - 检查监听器状态');
    
    // 自动运行基础检查
    console.log('\n🔍 自动运行基础检查...\n');
    test1_checkStatus();
    
})();
