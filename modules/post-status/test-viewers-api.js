/**
 * 状态浏览和互动数据获取 API 测试文件
 *
 * 使用方法：
 * 1. 在浏览器控制台中运行此文件
 * 2. 调用 testViewersAPI() 进行完整测试
 * 3. 或者调用单独的测试函数
 *
 * @author WhatsUp-Tool
 * @date 2025-12-20
 */

(function() {
    'use strict';

    /**
     * 测试 StatusViewersAPI 初始化
     */
    async function testAPIInitialization() {
        console.log('\n========== 测试 1: API 初始化 ==========');

        try {
            if (!window.StatusViewersAPI) {
                console.error('❌ StatusViewersAPI 未加载');
                return false;
            }

            const success = await window.StatusViewersAPI.initialize();

            if (success) {
                console.log('✅ StatusViewersAPI 初始化成功');
                console.log('   - WUPE 可用:', window.StatusViewersAPI.wupeAvailable);
                return true;
            } else {
                console.error('❌ StatusViewersAPI 初始化失败');
                return false;
            }
        } catch (error) {
            console.error('❌ 测试异常:', error);
            return false;
        }
    }

    /**
     * 测试获取状态消息列表
     */
    async function testGetStatusMessages() {
        console.log('\n========== 测试 2: 获取状态消息列表 ==========');

        try {
            if (!window.StatusMessagesManager) {
                console.error('❌ StatusMessagesManager 未加载');
                return null;
            }

            // 初始化
            await window.StatusMessagesManager.initialize();

            // 获取状态消息
            const messages = window.StatusMessagesManager.getStatusMessages();

            console.log(`✅ 找到 ${messages.length} 条状态消息`);

            if (messages.length > 0) {
                console.log('   第一条状态消息:');
                console.log('   - ID:', messages[0].id?._serialized || messages[0].id?.id);
                console.log('   - 类型:', messages[0].type);
                console.log('   - 时间:', new Date(messages[0].t * 1000).toLocaleString());
            }

            return messages;
        } catch (error) {
            console.error('❌ 测试异常:', error);
            return null;
        }
    }

    /**
     * 测试获取单个状态的浏览和回复统计
     */
    async function testGetStatusStats() {
        console.log('\n========== 测试 3: 获取状态统计 ==========');

        try {
            // 先获取状态消息
            const messages = await testGetStatusMessages();

            if (!messages || messages.length === 0) {
                console.warn('⚠️ 没有状态消息可测试');
                return null;
            }

            // 测试第一条状态
            const firstStatus = messages[0];
            console.log('\n测试状态:', firstStatus.id?._serialized || firstStatus.id?.id);

            // 获取统计信息
            const stats = await window.StatusMessagesManager.getStatusViewersAndReplies(firstStatus);

            console.log('✅ 统计信息:');
            console.log('   - 浏览人数:', stats.viewersCount);
            console.log('   - 回复数量:', stats.repliesCount);
            console.log('   - 有浏览:', stats.hasViewers);
            console.log('   - 有回复:', stats.hasReplies);

            return stats;
        } catch (error) {
            console.error('❌ 测试异常:', error);
            return null;
        }
    }

    /**
     * 测试获取浏览者详细信息
     */
    async function testGetViewersDetails() {
        console.log('\n========== 测试 4: 获取浏览者详细信息 ==========');

        try {
            // 先获取状态消息
            const messages = await testGetStatusMessages();

            if (!messages || messages.length === 0) {
                console.warn('⚠️ 没有状态消息可测试');
                return null;
            }

            // 测试第一条状态
            const firstStatus = messages[0];
            console.log('\n测试状态:', firstStatus.id?._serialized || firstStatus.id?.id);

            // 获取浏览者详细信息
            const viewers = await window.StatusMessagesManager.getStatusViewersDetails(firstStatus);

            console.log(`✅ 找到 ${viewers.length} 个浏览者`);

            if (viewers.length > 0) {
                console.log('\n前 3 个浏览者:');
                viewers.slice(0, 3).forEach((viewer, index) => {
                    console.log(`   ${index + 1}. ${viewer.name}`);
                    console.log(`      - ID: ${viewer.id}`);
                    console.log(`      - 电话: ${viewer.phone}`);
                    console.log(`      - 浏览时间: ${new Date(viewer.viewTime).toLocaleString()}`);
                    console.log(`      - 是联系人: ${viewer.isContact}`);
                });
            }

            return viewers;
        } catch (error) {
            console.error('❌ 测试异常:', error);
            return null;
        }
    }

    /**
     * 测试批量获取所有状态的统计信息
     */
    async function testGetAllStatusStats() {
        console.log('\n========== 测试 5: 批量获取所有状态统计 ==========');

        try {
            if (!window.StatusMessagesManager) {
                console.error('❌ StatusMessagesManager 未加载');
                return null;
            }

            console.log('开始批量获取...');
            const allStats = await window.StatusMessagesManager.getAllStatusStats();

            console.log(`✅ 获取到 ${allStats.length} 个状态的统计信息`);

            // 计算总计
            const totalViewers = allStats.reduce((sum, stat) => sum + stat.viewersCount, 0);
            const totalReplies = allStats.reduce((sum, stat) => sum + stat.repliesCount, 0);

            console.log('\n总计:');
            console.log('   - 总浏览数:', totalViewers);
            console.log('   - 总回复数:', totalReplies);
            console.log('   - 平均浏览数:', (totalViewers / allStats.length).toFixed(2));
            console.log('   - 平均回复数:', (totalReplies / allStats.length).toFixed(2));

            // 显示前 5 个状态
            if (allStats.length > 0) {
                console.log('\n前 5 个状态:');
                allStats.slice(0, 5).forEach((stat, index) => {
                    console.log(`   ${index + 1}. ${stat.type} - 浏览: ${stat.viewersCount}, 回复: ${stat.repliesCount}`);
                });
            }

            return allStats;
        } catch (error) {
            console.error('❌ 测试异常:', error);
            return null;
        }
    }

    /**
     * 测试 ViewerList 组件
     */
    async function testViewerListComponent() {
        console.log('\n========== 测试 6: ViewerList 组件 ==========');

        try {
            if (!window.ViewerList) {
                console.error('❌ ViewerList 未加载');
                return false;
            }

            // 创建测试容器
            const container = document.createElement('div');
            container.id = 'test-viewer-list-container';
            container.style.cssText = 'position: fixed; top: 50px; right: 50px; width: 400px; max-height: 600px; background: white; border: 2px solid #ccc; border-radius: 8px; padding: 20px; z-index: 10000; overflow-y: auto; box-shadow: 0 4px 12px rgba(0,0,0,0.15);';
            document.body.appendChild(container);

            // 创建 ViewerList 实例
            const viewerList = new window.ViewerList({ container });

            // 获取第一条状态消息
            const messages = window.StatusMessagesManager.getStatusMessages();

            if (messages.length === 0) {
                console.warn('⚠️ 没有状态消息可测试');
                container.innerHTML = '<p>没有状态消息</p>';
                return false;
            }

            const firstStatus = messages[0];
            console.log('测试状态:', firstStatus.id?._serialized || firstStatus.id?.id);

            // 加载并渲染浏览者列表
            await viewerList.loadAndRender(container, firstStatus);

            console.log('✅ ViewerList 组件渲染成功');
            console.log('   - 容器已添加到页面右上角');
            console.log('   - 5秒后自动关闭');

            // 5秒后自动关闭
            setTimeout(() => {
                container.remove();
                console.log('✅ 测试容器已关闭');
            }, 5000);

            return true;
        } catch (error) {
            console.error('❌ 测试异常:', error);
            return false;
        }
    }

    /**
     * 测试直接使用 StatusViewersAPI
     */
    async function testDirectAPI() {
        console.log('\n========== 测试 7: 直接使用 StatusViewersAPI ==========');

        try {
            // 获取第一条状态消息
            const messages = window.StatusMessagesManager.getStatusMessages();

            if (messages.length === 0) {
                console.warn('⚠️ 没有状态消息可测试');
                return null;
            }

            const firstStatus = messages[0];
            const statusId = firstStatus.id._serialized || firstStatus.id.id;
            const statusIdShort = firstStatus.id.id || statusId;

            console.log('测试状态:', statusId);

            // 测试 getStatusAck
            console.log('\n1. 测试 getStatusAck:');
            const ackData = await window.StatusViewersAPI.getStatusAck(statusId);
            console.log('   - 浏览记录:', ackData);
            console.log('   - 浏览人数:', ackData?.read?.length || 0);

            // 测试 getStatusRepliesStats
            console.log('\n2. 测试 getStatusRepliesStats:');
            const repliesStats = await window.StatusViewersAPI.getStatusRepliesStats(statusIdShort);
            console.log('   - 回复统计:', repliesStats);
            console.log('   - 回复数量:', repliesStats?.total || 0);

            // 测试 getViewersDetails
            console.log('\n3. 测试 getViewersDetails:');
            const viewers = await window.StatusViewersAPI.getViewersDetails(statusId);
            console.log('   - 浏览者数量:', viewers.length);
            if (viewers.length > 0) {
                console.log('   - 第一个浏览者:', viewers[0]);
            }

            return {
                ackData,
                repliesStats,
                viewers
            };
        } catch (error) {
            console.error('❌ 测试异常:', error);
            return null;
        }
    }

    /**
     * 运行所有测试
     */
    async function runAllTests() {
        console.log('╔════════════════════════════════════════════════════════╗');
        console.log('║   状态浏览和互动数据获取 API - 完整测试套件           ║');
        console.log('╚════════════════════════════════════════════════════════╝');

        const results = {
            initialization: false,
            getMessages: false,
            getStats: false,
            getViewers: false,
            getAllStats: false,
            viewerList: false,
            directAPI: false
        };

        try {
            // 测试 1: API 初始化
            results.initialization = await testAPIInitialization();

            if (!results.initialization) {
                console.error('\n❌ API 初始化失败，停止后续测试');
                return results;
            }

            // 测试 2: 获取状态消息
            const messages = await testGetStatusMessages();
            results.getMessages = messages && messages.length > 0;

            if (!results.getMessages) {
                console.warn('\n⚠️ 没有状态消息，跳过后续测试');
                return results;
            }

            // 测试 3: 获取状态统计
            const stats = await testGetStatusStats();
            results.getStats = stats !== null;

            // 测试 4: 获取浏览者详细信息
            const viewers = await testGetViewersDetails();
            results.getViewers = viewers !== null;

            // 测试 5: 批量获取所有状态统计
            const allStats = await testGetAllStatusStats();
            results.getAllStats = allStats !== null;

            // 测试 6: ViewerList 组件
            results.viewerList = await testViewerListComponent();

            // 测试 7: 直接使用 API
            const directAPIResult = await testDirectAPI();
            results.directAPI = directAPIResult !== null;

        } catch (error) {
            console.error('\n❌ 测试过程中发生异常:', error);
        }

        // 输出测试结果摘要
        console.log('\n╔════════════════════════════════════════════════════════╗');
        console.log('║                    测试结果摘要                        ║');
        console.log('╚════════════════════════════════════════════════════════╝');
        console.log('1. API 初始化:', results.initialization ? '✅ 通过' : '❌ 失败');
        console.log('2. 获取状态消息:', results.getMessages ? '✅ 通过' : '❌ 失败');
        console.log('3. 获取状态统计:', results.getStats ? '✅ 通过' : '❌ 失败');
        console.log('4. 获取浏览者详情:', results.getViewers ? '✅ 通过' : '❌ 失败');
        console.log('5. 批量获取统计:', results.getAllStats ? '✅ 通过' : '❌ 失败');
        console.log('6. ViewerList 组件:', results.viewerList ? '✅ 通过' : '❌ 失败');
        console.log('7. 直接使用 API:', results.directAPI ? '✅ 通过' : '❌ 失败');

        const passedCount = Object.values(results).filter(r => r).length;
        const totalCount = Object.keys(results).length;
        console.log(`\n总计: ${passedCount}/${totalCount} 测试通过`);

        return results;
    }

    // 导出测试函数到全局
    window.testViewersAPI = {
        runAllTests,
        testAPIInitialization,
        testGetStatusMessages,
        testGetStatusStats,
        testGetViewersDetails,
        testGetAllStatusStats,
        testViewerListComponent,
        testDirectAPI
    };

    console.log('[TestViewersAPI] ✅ 测试模块已加载');
    console.log('使用方法:');
    console.log('  - testViewersAPI.runAllTests() - 运行所有测试');
    console.log('  - testViewersAPI.testAPIInitialization() - 测试 API 初始化');
    console.log('  - testViewersAPI.testGetStatusMessages() - 测试获取状态消息');
    console.log('  - testViewersAPI.testGetStatusStats() - 测试获取状态统计');
    console.log('  - testViewersAPI.testGetViewersDetails() - 测试获取浏览者详情');
    console.log('  - testViewersAPI.testGetAllStatusStats() - 测试批量获取统计');
    console.log('  - testViewersAPI.testViewerListComponent() - 测试 ViewerList 组件');
    console.log('  - testViewersAPI.testDirectAPI() - 测试直接使用 API');

})();
