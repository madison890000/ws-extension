/**
 * 群组单链接 - 缓存清理工具
 * 用于调试和测试
 */

(function() {
    'use strict';

    class GroupSingleLinkCacheTool {
        constructor() {
            this.storage = new GroupSingleLinkStorage();
        }

        /**
         * 清除所有缓存
         */
        async clearAllCache() {
            try {
                console.log('🗑️ 开始清除所有缓存...');
                await this.storage.clearAll();
                console.log('✅ 所有缓存已清除');
                alert('缓存已清除！请刷新页面。');
            } catch (error) {
                console.error('❌ 清除缓存失败:', error);
                alert('清除缓存失败: ' + error.message);
            }
        }

        /**
         * 查看缓存数据
         */
        async viewCache() {
            try {
                console.log('📊 查看缓存数据...');
                
                const userInfo = await this.storage.getUserInfo();
                const cachedLinks = await this.storage.getAllCachedLinks();
                const settings = await this.storage.getSettings();
                const recentGroups = await this.storage.getRecentGroups();
                const usage = await this.storage.getStorageUsage();
                
                const cacheData = {
                    用户信息: userInfo,
                    缓存链接数量: cachedLinks.length,
                    缓存链接: cachedLinks,
                    设置: settings,
                    最近群组: recentGroups,
                    存储占用: usage
                };
                
                console.log('📊 缓存数据:', cacheData);
                console.table(cachedLinks);
                
                return cacheData;
            } catch (error) {
                console.error('❌ 查看缓存失败:', error);
                return null;
            }
        }

        /**
         * 添加测试数据到缓存（用于测试离线模式）
         */
        async addTestData() {
            try {
                console.log('➕ 添加测试数据...');
                
                // 获取或创建用户信息
                let userInfo = await this.storage.getUserInfo();
                if (!userInfo) {
                    userInfo = {
                        user_id: '85251079158@c.us',
                        cellphone: '85251079158',
                        name: 'Test User',
                        source: 'test'
                    };
                    await this.storage.saveUserInfo(userInfo);
                }
                
                // 创建测试链接
                const testLinks = [
                    {
                        link_id: 'test-link-1',
                        user_id: userInfo.user_id,
                        cellphone: userInfo.cellphone,
                        title: '测试链接 1',
                        description: '这是第一个测试链接',
                        single_link_url: 'https://wa.me/test1',
                        distribution_strategy: 'least_members',
                        max_members_per_group: 256,
                        total_groups: 3,
                        active_groups: 2,
                        total_clicks: 15,
                        total_joins: 8,
                        is_active: true,
                        created_at: new Date().toISOString()
                    },
                    {
                        link_id: 'test-link-2',
                        user_id: userInfo.user_id,
                        cellphone: userInfo.cellphone,
                        title: '测试链接 2',
                        description: '这是第二个测试链接',
                        single_link_url: 'https://wa.me/test2',
                        distribution_strategy: 'round_robin',
                        max_members_per_group: 256,
                        total_groups: 5,
                        active_groups: 4,
                        total_clicks: 32,
                        total_joins: 20,
                        is_active: true,
                        created_at: new Date().toISOString()
                    },
                    {
                        link_id: 'test-link-3',
                        user_id: userInfo.user_id,
                        cellphone: userInfo.cellphone,
                        title: '测试链接 3（已禁用）',
                        description: '这是第三个测试链接（已禁用）',
                        single_link_url: 'https://wa.me/test3',
                        distribution_strategy: 'random',
                        max_members_per_group: 256,
                        total_groups: 2,
                        active_groups: 0,
                        total_clicks: 5,
                        total_joins: 3,
                        is_active: false,
                        created_at: new Date().toISOString()
                    }
                ];
                
                // 保存测试链接到缓存
                for (const link of testLinks) {
                    await this.storage.saveLinkToCache(link);
                }
                
                console.log('✅ 测试数据已添加:', testLinks.length + ' 个链接');
                alert(`测试数据已添加！\n- ${testLinks.length} 个测试链接\n请刷新界面查看。`);
                
                return testLinks;
            } catch (error) {
                console.error('❌ 添加测试数据失败:', error);
                alert('添加测试数据失败: ' + error.message);
                return null;
            }
        }

        /**
         * 显示工具菜单
         */
        showMenu() {
            const menu = `
═══════════════════════════════════════════
   群组单链接 - 缓存工具
═══════════════════════════════════════════

可用命令:
1. cacheTool.viewCache()        - 查看缓存数据
2. cacheTool.clearAllCache()    - 清除所有缓存
3. cacheTool.addTestData()      - 添加测试数据
4. cacheTool.showMenu()         - 显示此菜单

═══════════════════════════════════════════
            `;
            console.log(menu);
        }
    }

    // 创建并暴露工具实例
    window.groupSingleLinkCacheTool = new GroupSingleLinkCacheTool();
    window.cacheTool = window.groupSingleLinkCacheTool; // 简写

    // 自动显示菜单
    console.log('\n✨ 群组单链接缓存工具已加载！');
    console.log('💡 输入 cacheTool.showMenu() 查看可用命令\n');

})();
