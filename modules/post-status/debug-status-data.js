/**
 * 状态数据获取调试工具
 * 用于诊断为什么无法获取浏览和评论数据
 */

(function() {
    'use strict';

    console.log('=== 状态数据获取调试工具 ===');

    // 1. 检查 WPPBridgeClient 是否可用
    console.log('\n1. 检查 WPPBridgeClient:');
    if (window.WPPBridgeClient) {
        console.log('✅ WPPBridgeClient 可用');
        console.log('   方法列表:', Object.keys(window.WPPBridgeClient));
    } else {
        console.log('❌ WPPBridgeClient 不可用');
    }

    // 2. 检查 WUPE API
    console.log('\n2. 检查 WUPE API:');
    if (window.WUPE) {
        console.log('✅ WUPE 可用');
        if (window.WUPE.status) {
            console.log('✅ WUPE.status 可用');
            console.log('   方法列表:', Object.keys(window.WUPE.status));
        } else {
            console.log('❌ WUPE.status 不可用');
        }
    } else {
        console.log('❌ WUPE 不可用');
    }

    // 3. 检查 WPP 模块
    console.log('\n3. 检查 WPP 模块:');
    if (window.WPP) {
        console.log('✅ WPP 可用');
        if (window.WPP.status) {
            console.log('✅ WPP.status 可用');
        }
        if (window.WPP.whatsapp) {
            console.log('✅ WPP.whatsapp 可用');
            if (window.WPP.whatsapp.Msg) {
                console.log('✅ WPP.whatsapp.Msg 可用');
            }
        }
    } else {
        console.log('❌ WPP 不可用');
    }

    // 4. 检查 StatusAnalytics
    console.log('\n4. 检查 StatusAnalytics:');
    if (window.statusAnalytics) {
        console.log('✅ statusAnalytics 实例存在');
        console.log('   wppBridgeClient:', window.statusAnalytics.wppBridgeClient ? '✅' : '❌');
        console.log('   replyDetector:', window.statusAnalytics.replyDetector ? '✅' : '❌');
    } else {
        console.log('❌ statusAnalytics 实例不存在');
    }

    // 5. 检查 StatusReplyDetector
    console.log('\n5. 检查 StatusReplyDetector:');
    if (window.StatusReplyDetector) {
        console.log('✅ StatusReplyDetector 类存在');
        if (window.statusReplyDetector) {
            console.log('✅ statusReplyDetector 实例存在');
            console.log('   isInitialized:', window.statusReplyDetector.isInitialized);
            console.log('   currentUserId:', window.statusReplyDetector.currentUserId);
        } else {
            console.log('❌ statusReplyDetector 实例不存在');
        }
    } else {
        console.log('❌ StatusReplyDetector 类不存在');
    }

    // 6. 检查数据库
    console.log('\n6. 检查数据库:');
    if (window.postStatusDB) {
        console.log('✅ postStatusDB 实例存在');
        console.log('   isReady:', window.postStatusDB.isReady);
        console.log('   dbVersion:', window.postStatusDB.dbVersion);
    } else {
        console.log('❌ postStatusDB 实例不存在');
    }

    // 7. 测试获取状态数据
    console.log('\n7. 测试获取状态数据:');

    async function testGetStatusData() {
        try {
            // 测试 getStatusV2
            if (window.WPPBridgeClient && window.WPPBridgeClient.getStatusV2) {
                console.log('\n测试 WPPBridgeClient.getStatusV2():');
                try {
                    const result = await window.WPPBridgeClient.getStatusV2();
                    console.log('✅ 成功获取数据:', result);
                    console.log('   readCount:', result.readCount);
                    console.log('   totalCount:', result.totalCount);
                    console.log('   readKeys 数量:', result.readKeys?.length || 0);
                } catch (error) {
                    console.log('❌ 获取失败:', error.message);
                }
            }

            // 测试 getStatusAck
            if (window.WPPBridgeClient && window.WPPBridgeClient.getStatusAck) {
                console.log('\n测试 WPPBridgeClient.getStatusAck():');
                try {
                    const result = await window.WPPBridgeClient.getStatusAck();
                    console.log('✅ 成功获取数据:', result);
                    console.log('   readCount:', result.readCount);
                    console.log('   read 数量:', result.read?.length || 0);
                    console.log('   played 数量:', result.played?.length || 0);
                } catch (error) {
                    console.log('❌ 获取失败:', error.message);
                }
            }

            // 测试 WUPE.status
            if (window.WUPE?.status?.getAck) {
                console.log('\n测试 WUPE.status.getAck():');
                try {
                    const result = await window.WUPE.status.getAck();
                    console.log('✅ 成功获取数据:', result);
                } catch (error) {
                    console.log('❌ 获取失败:', error.message);
                }
            }

            // 测试 StatusAnalytics
            if (window.statusAnalytics) {
                console.log('\n测试 statusAnalytics.getStatusViewers():');
                try {
                    const result = await window.statusAnalytics.getStatusViewers(true);
                    console.log('✅ 成功获取数据:', result);
                    console.log('   readCount:', result.readCount);
                    console.log('   readKeys 数量:', result.readKeys?.length || 0);
                } catch (error) {
                    console.log('❌ 获取失败:', error.message);
                }

                console.log('\n测试 statusAnalytics.getCompleteStats():');
                try {
                    const result = await window.statusAnalytics.getCompleteStats();
                    console.log('✅ 成功获取完整统计:', result);
                } catch (error) {
                    console.log('❌ 获取失败:', error.message);
                }
            }

            // 测试数据库
            if (window.postStatusDB && window.postStatusDB.isReady) {
                console.log('\n测试 postStatusDB.getEngagementStats():');
                try {
                    const result = await window.postStatusDB.getEngagementStats();
                    console.log('✅ 成功获取互动统计:', result);
                } catch (error) {
                    console.log('❌ 获取失败:', error.message);
                }
            }

        } catch (error) {
            console.error('测试过程出错:', error);
        }
    }

    // 延迟执行测试，确保所有模块都已加载
    setTimeout(() => {
        testGetStatusData();
    }, 2000);

    // 8. 提供手动测试函数
    window.debugStatusData = {
        // 测试获取状态浏览者
        async testGetViewers() {
            console.log('\n=== 手动测试：获取状态浏览者 ===');
            if (window.statusAnalytics) {
                const result = await window.statusAnalytics.getStatusViewers(true);
                console.log('结果:', result);
                return result;
            } else {
                console.log('❌ statusAnalytics 不可用');
            }
        },

        // 测试获取完整统计
        async testGetStats() {
            console.log('\n=== 手动测试：获取完整统计 ===');
            if (window.statusAnalytics) {
                const result = await window.statusAnalytics.getCompleteStats();
                console.log('结果:', result);
                return result;
            } else {
                console.log('❌ statusAnalytics 不可用');
            }
        },

        // 测试数据库
        async testDatabase() {
            console.log('\n=== 手动测试：数据库 ===');
            if (window.postStatusDB) {
                await window.postStatusDB.init();
                const stats = await window.postStatusDB.getEngagementStats();
                console.log('互动统计:', stats);

                const engagements = await window.postStatusDB.getAllEngagements();
                console.log('所有互动:', engagements);

                return { stats, engagements };
            } else {
                console.log('❌ postStatusDB 不可用');
            }
        },

        // 测试回复检测器
        testReplyDetector() {
            console.log('\n=== 手动测试：回复检测器 ===');
            if (window.statusReplyDetector) {
                console.log('isInitialized:', window.statusReplyDetector.isInitialized);
                console.log('currentUserId:', window.statusReplyDetector.currentUserId);
                console.log('listeners 数量:', window.statusReplyDetector.listeners.size);
            } else {
                console.log('❌ statusReplyDetector 不可用');
            }
        },

        // 查看所有可用的 API
        listAPIs() {
            console.log('\n=== 可用的 API 列表 ===');

            if (window.WPPBridgeClient) {
                console.log('\nWPPBridgeClient 方法:');
                Object.keys(window.WPPBridgeClient).forEach(key => {
                    if (typeof window.WPPBridgeClient[key] === 'function') {
                        console.log('  -', key);
                    }
                });
            }

            if (window.WUPE?.status) {
                console.log('\nWUPE.status 方法:');
                Object.keys(window.WUPE.status).forEach(key => {
                    if (typeof window.WUPE.status[key] === 'function') {
                        console.log('  -', key);
                    }
                });
            }

            if (window.WPP?.status) {
                console.log('\nWPP.status 方法:');
                Object.keys(window.WPP.status).forEach(key => {
                    if (typeof window.WPP.status[key] === 'function') {
                        console.log('  -', key);
                    }
                });
            }
        }
    };

    console.log('\n=== 调试工具已加载 ===');
    console.log('使用方法:');
    console.log('  debugStatusData.testGetViewers()  - 测试获取浏览者');
    console.log('  debugStatusData.testGetStats()    - 测试获取统计');
    console.log('  debugStatusData.testDatabase()    - 测试数据库');
    console.log('  debugStatusData.testReplyDetector() - 测试回复检测器');
    console.log('  debugStatusData.listAPIs()        - 查看所有可用API');

})();
