/**
 * 测试上线/下线通知功能
 * Test Online/Offline Notification Feature
 * 
 * 使用方法：
 * 1. 在浏览器控制台中运行此脚本
 * 2. 按照提示进行测试
 */

(function() {
    'use strict';
    
    console.log('='.repeat(60));
    console.log('📋 上线/下线通知功能测试工具 v1.0.4');
    console.log('='.repeat(60));
    
    // 检查管理器是否存在
    if (!window.WUPE_ContactOnlineNotify) {
        console.error('❌ 错误：ContactOnlineNotify 管理器未找到');
        console.log('请确保：');
        console.log('1. 扩展已正确加载');
        console.log('2. contact-online-notify.js 已加载');
        console.log('3. 刷新页面后重试');
        return;
    }
    
    const manager = window.WUPE_ContactOnlineNotify;
    
    console.log('\n✅ 管理器已找到');
    console.log('状态：', {
        已初始化: manager.isInitialized,
        已启用: manager.isEnabled,
        已订阅聊天数: manager.subscribedChats.size,
        日志条数: manager.presenceLog.length,
        冷却队列: manager.notificationQueue.length
    });
    
    // 测试函数
    const tests = {
        /**
         * 测试1：查看最近的日志
         */
        viewLogs: function(limit = 10) {
            console.log('\n' + '='.repeat(60));
            console.log('📝 测试1：查看最近的日志');
            console.log('='.repeat(60));
            
            const logs = manager.getLogs(limit);
            
            if (logs.length === 0) {
                console.log('⚠️ 暂无日志记录');
                console.log('提示：等待联系人状态变化，或手动触发测试');
                return;
            }
            
            console.log(`\n找到 ${logs.length} 条日志记录：\n`);
            
            logs.forEach((log, index) => {
                const icon = log.newState ? '🟢' : '🔴';
                const status = log.newState ? '上线' : '下线';
                console.log(`${index + 1}. ${icon} [${log.time}] ${log.contactName}`);
                console.log(`   状态: ${status} | 事件: ${log.eventType}`);
                console.log(`   ID: ${log.contactId}`);
                console.log('');
            });
        },
        
        /**
         * 测试2：查看统计信息
         */
        viewStats: function() {
            console.log('\n' + '='.repeat(60));
            console.log('📊 测试2：查看统计信息');
            console.log('='.repeat(60));
            
            const stats = manager.showLogStats();
            
            console.log('\n详细统计：');
            console.log(`总日志数: ${stats.totalLogs}`);
            console.log(`上线事件: ${stats.onlineEvents} (${(stats.onlineEvents/stats.totalLogs*100).toFixed(1)}%)`);
            console.log(`下线事件: ${stats.offlineEvents} (${(stats.offlineEvents/stats.totalLogs*100).toFixed(1)}%)`);
            console.log(`独立联系人: ${stats.uniqueContacts}`);
            console.log('\n事件类型分布：');
            Object.entries(stats.eventTypes).forEach(([type, count]) => {
                console.log(`  ${type}: ${count}`);
            });
        },
        
        /**
         * 测试3：检查冷却队列
         */
        checkCooldown: function() {
            console.log('\n' + '='.repeat(60));
            console.log('⏰ 测试3：检查冷却队列');
            console.log('='.repeat(60));
            
            const queue = manager.notificationQueue;
            const now = Date.now();
            
            if (queue.length === 0) {
                console.log('✅ 冷却队列为空');
                return;
            }
            
            console.log(`\n当前冷却队列中有 ${queue.length} 个项目：\n`);
            
            queue.forEach((item, index) => {
                const elapsed = now - item.timestamp;
                const remaining = manager.notificationCooldown - elapsed;
                const icon = item.eventType === 'online' ? '🟢' : '🔴';
                
                console.log(`${index + 1}. ${icon} ${item.contactId}`);
                console.log(`   事件类型: ${item.eventType}`);
                console.log(`   已过时间: ${(elapsed/1000).toFixed(1)}秒`);
                console.log(`   剩余时间: ${(remaining/1000).toFixed(1)}秒`);
                console.log('');
            });
        },
        
        /**
         * 测试4：模拟通知（使用测试联系人）
         */
        simulateNotification: function(isOnline = true) {
            console.log('\n' + '='.repeat(60));
            console.log(`🔔 测试4：模拟${isOnline ? '上线' : '下线'}通知`);
            console.log('='.repeat(60));
            
            // 创建测试联系人对象
            const testContact = {
                id: {
                    _serialized: 'test@c.us',
                    toString: () => 'test@c.us'
                },
                pushname: '测试联系人',
                name: '测试联系人',
                isUser: true,
                isMe: false
            };
            
            console.log('\n使用测试联系人：', testContact.pushname);
            console.log('状态：', isOnline ? '上线 🟢' : '下线 🔴');
            
            try {
                if (isOnline) {
                    manager.notifyContactOnline(testContact);
                } else {
                    manager.notifyContactOffline(testContact);
                }
                console.log('✅ 通知已发送');
                console.log('💡 提示：查看屏幕右上角的通知');
            } catch (e) {
                console.error('❌ 发送通知失败:', e);
            }
        },
        
        /**
         * 测试5：测试独立冷却时间
         */
        testIndependentCooldown: async function() {
            console.log('\n' + '='.repeat(60));
            console.log('🧪 测试5：测试独立冷却时间');
            console.log('='.repeat(60));
            
            const testContact = {
                id: {
                    _serialized: 'cooldown-test@c.us',
                    toString: () => 'cooldown-test@c.us'
                },
                pushname: '冷却测试',
                name: '冷却测试',
                isUser: true,
                isMe: false
            };
            
            console.log('\n步骤1：发送上线通知');
            manager.notifyContactOnline(testContact);
            console.log('✅ 上线通知已发送');
            
            console.log('\n等待2秒...');
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            console.log('\n步骤2：发送下线通知（应该成功，因为是不同事件类型）');
            manager.notifyContactOffline(testContact);
            console.log('✅ 下线通知已发送');
            
            console.log('\n等待2秒...');
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            console.log('\n步骤3：再次发送上线通知（应该被冷却阻止）');
            manager.notifyContactOnline(testContact);
            console.log('⏳ 如果没有看到通知，说明冷却时间正常工作');
            
            console.log('\n步骤4：再次发送下线通知（应该被冷却阻止）');
            manager.notifyContactOffline(testContact);
            console.log('⏳ 如果没有看到通知，说明冷却时间正常工作');
            
            console.log('\n✅ 测试完成');
            console.log('💡 提示：检查冷却队列确认结果');
            this.checkCooldown();
        },
        
        /**
         * 测试6：清除日志
         */
        clearLogs: function() {
            console.log('\n' + '='.repeat(60));
            console.log('🗑️ 测试6：清除日志');
            console.log('='.repeat(60));
            
            const count = manager.presenceLog.length;
            manager.clearLogs();
            console.log(`✅ 已清除 ${count} 条日志`);
        },
        
        /**
         * 测试7：导出日志
         */
        exportLogs: function() {
            console.log('\n' + '='.repeat(60));
            console.log('📤 测试7：导出日志');
            console.log('='.repeat(60));
            
            try {
                manager.exportLogs();
                console.log('✅ 日志已导出为 JSON 文件');
                console.log('💡 提示：检查浏览器下载文件夹');
            } catch (e) {
                console.error('❌ 导出失败:', e);
            }
        },
        
        /**
         * 测试8：完整功能测试
         */
        fullTest: async function() {
            console.log('\n' + '='.repeat(60));
            console.log('🎯 测试8：完整功能测试');
            console.log('='.repeat(60));
            
            console.log('\n这将执行一系列测试来验证所有功能...\n');
            
            // 1. 查看当前状态
            console.log('1️⃣ 查看当前状态');
            this.viewStats();
            
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // 2. 模拟上线通知
            console.log('\n2️⃣ 模拟上线通知');
            this.simulateNotification(true);
            
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            // 3. 模拟下线通知
            console.log('\n3️⃣ 模拟下线通知');
            this.simulateNotification(false);
            
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            // 4. 检查冷却队列
            console.log('\n4️⃣ 检查冷却队列');
            this.checkCooldown();
            
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // 5. 查看日志
            console.log('\n5️⃣ 查看最新日志');
            this.viewLogs(5);
            
            console.log('\n✅ 完整测试完成');
        }
    };
    
    // 暴露测试函数到全局
    window.testOnlineOfflineNotify = tests;
    
    // 显示使用说明
    console.log('\n' + '='.repeat(60));
    console.log('📖 使用说明');
    console.log('='.repeat(60));
    console.log('\n在控制台中运行以下命令进行测试：\n');
    console.log('// 查看最近10条日志');
    console.log('testOnlineOfflineNotify.viewLogs(10);\n');
    console.log('// 查看统计信息');
    console.log('testOnlineOfflineNotify.viewStats();\n');
    console.log('// 检查冷却队列');
    console.log('testOnlineOfflineNotify.checkCooldown();\n');
    console.log('// 模拟上线通知');
    console.log('testOnlineOfflineNotify.simulateNotification(true);\n');
    console.log('// 模拟下线通知');
    console.log('testOnlineOfflineNotify.simulateNotification(false);\n');
    console.log('// 测试独立冷却时间');
    console.log('testOnlineOfflineNotify.testIndependentCooldown();\n');
    console.log('// 清除日志');
    console.log('testOnlineOfflineNotify.clearLogs();\n');
    console.log('// 导出日志');
    console.log('testOnlineOfflineNotify.exportLogs();\n');
    console.log('// 运行完整测试');
    console.log('testOnlineOfflineNotify.fullTest();\n');
    console.log('='.repeat(60));
    
    // 自动运行基础测试
    console.log('\n🚀 自动运行基础测试...\n');
    tests.viewStats();
    tests.checkCooldown();
    
})();
