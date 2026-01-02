/**
 * 联系人上线通知 - 实时测试脚本
 * 
 * 使用方法：
 * 1. 打开 WhatsApp Web
 * 2. 打开控制台
 * 3. 复制粘贴这段代码并运行
 * 4. 等待联系人上线，观察控制台输出
 */

(async function() {
    'use strict';
    
    console.log('='.repeat(80));
    console.log('🧪 联系人上线通知 - 实时测试');
    console.log('='.repeat(80));
    
    // 检查环境
    console.log('\n📋 1. 环境检查:');
    
    if (!window.Store) {
        console.error('❌ window.Store 不存在，请等待页面加载完成');
        return;
    }
    console.log('✅ window.Store 存在');
    
    if (!window.Store.Chat) {
        console.error('❌ window.Store.Chat 不存在');
        return;
    }
    console.log('✅ window.Store.Chat 存在');
    
    // 检查管理器
    console.log('\n📋 2. 管理器检查:');
    
    if (!window.WUPE_ContactOnlineNotify) {
        console.error('❌ window.WUPE_ContactOnlineNotify 不存在');
        console.log('💡 提示：请确保扩展已加载');
        return;
    }
    console.log('✅ window.WUPE_ContactOnlineNotify 存在');
    
    const manager = window.WUPE_ContactOnlineNotify;
    
    console.log('  - 是否启用:', manager.isEnabled);
    console.log('  - 是否初始化:', manager.isInitialized);
    console.log('  - 订阅数量:', manager.subscribedChats.size);
    console.log('  - 监听器数量:', manager.presenceListeners.size);
    
    // 如果未启用，启用它
    if (!manager.isEnabled) {
        console.log('\n⚙️ 启用管理器...');
        await manager.enable();
        console.log('✅ 管理器已启用');
    }
    
    // 如果订阅数量为 0，重新订阅
    if (manager.subscribedChats.size === 0) {
        console.log('\n📡 重新订阅联系人...');
        await manager.subscribeAllContacts();
        console.log('✅ 订阅完成，数量:', manager.subscribedChats.size);
    }
    
    // 获取测试用的聊天
    console.log('\n📋 3. 获取测试聊天:');
    
    const chats = window.Store.Chat.getModelsArray();
    const userChats = chats.filter(c => c.isUser && !c.isMe);
    
    console.log(`  - 总聊天数: ${chats.length}`);
    console.log(`  - 用户聊天数: ${userChats.length}`);
    
    if (userChats.length === 0) {
        console.error('❌ 没有找到用户聊天');
        return;
    }
    
    const testChat = userChats[0];
    const testChatId = testChat.id._serialized || testChat.id.toString();
    const testChatName = testChat.contact?.pushname || testChat.name || 'Unknown';
    
    console.log(`  - 测试聊天: ${testChatName} (${testChatId})`);
    console.log(`  - 有 presence: ${!!testChat.presence}`);
    
    if (testChat.presence) {
        console.log(`  - presence.subscribe: ${typeof testChat.presence.subscribe}`);
        console.log(`  - presence.on: ${typeof testChat.presence.on}`);
        console.log(`  - presence.isOnline: ${testChat.presence.isOnline}`);
        console.log(`  - presence.chatstate: ${testChat.presence.chatstate}`);
    }
    
    // 设置测试监听器
    console.log('\n📋 4. 设置测试监听器:');
    
    let eventCount = 0;
    const events = ['change:isOnline', 'change:chatstate', 'change'];
    
    if (testChat.presence && testChat.presence.on) {
        // 先订阅
        if (typeof testChat.presence.subscribe === 'function') {
            try {
                await testChat.presence.subscribe();
                console.log('✅ 已订阅 presence');
            } catch (e) {
                console.warn('⚠️ 订阅失败:', e.message);
            }
        }
        
        // 设置监听器
        events.forEach(eventName => {
            try {
                testChat.presence.on(eventName, (model, value) => {
                    eventCount++;
                    console.log(`\n🔔 [${eventCount}] 事件触发: ${eventName}`);
                    console.log('  - 聊天:', testChatName);
                    console.log('  - model:', model);
                    console.log('  - value:', value);
                    console.log('  - isOnline:', model?.isOnline || value);
                    console.log('  - chatstate:', model?.chatstate);
                    console.log('  - 时间:', new Date().toLocaleTimeString());
                });
                console.log(`✅ 已监听: ${eventName}`);
            } catch (e) {
                console.error(`❌ 监听失败 (${eventName}):`, e.message);
            }
        });
    } else {
        console.error('❌ presence.on 不可用');
    }
    
    // 监听自定义事件
    console.log('\n📋 5. 监听自定义事件:');
    
    window.addEventListener('WUPE_CONTACT_ONLINE', (event) => {
        console.log('\n🎉 收到 WUPE_CONTACT_ONLINE 事件:');
        console.log('  - ID:', event.detail.id);
        console.log('  - 名称:', event.detail.name);
        console.log('  - 时间:', new Date(event.detail.timestamp).toLocaleTimeString());
    });
    console.log('✅ 已监听 WUPE_CONTACT_ONLINE 事件');
    
    // 监听日志事件
    window.addEventListener('WUPE_PRESENCE_LOG', (event) => {
        const log = event.detail;
        const stateIcon = log.newState ? '🟢' : '🔴';
        console.log(`\n📝 [日志] ${stateIcon} ${log.contactName}:`, {
            时间: log.time,
            事件类型: log.eventType,
            状态变化: `${log.oldState ? '在线' : '离线'} → ${log.newState ? '在线' : '离线'}`,
            详细信息: log.details
        });
    });
    console.log('✅ 已监听 WUPE_PRESENCE_LOG 事件');
    
    // 尝试 WPP API
    console.log('\n📋 6. 尝试 WPP API:');
    
    if (window.WPP && window.WPP.whatsapp && window.WPP.whatsapp.PresenceStore) {
        try {
            window.WPP.whatsapp.PresenceStore.on('change:chatstate', (model) => {
                console.log('\n🔔 [WPP] PresenceStore 事件:');
                console.log('  - ID:', model.id);
                console.log('  - chatstate:', model.chatstate);
                console.log('  - 时间:', new Date().toLocaleTimeString());
            });
            console.log('✅ WPP.PresenceStore 监听器已设置');
        } catch (e) {
            console.error('❌ WPP 监听器设置失败:', e.message);
        }
    } else {
        console.log('⚠️ WPP API 不可用');
    }
    
    // 显示监控信息
    console.log('\n📋 7. 实时监控:');
    console.log('  正在监控联系人上线状态...');
    console.log('  请等待联系人上线，观察控制台输出。');
    console.log('  提示：可以让朋友发送消息来触发在线状态。');
    
    // 定期显示状态
    let statusCount = 0;
    const statusInterval = setInterval(() => {
        statusCount++;
        console.log(`\n⏰ [${statusCount}] 状态更新 (${new Date().toLocaleTimeString()})`);
        console.log('  - 管理器启用:', manager.isEnabled);
        console.log('  - 订阅数量:', manager.subscribedChats.size);
        console.log('  - 事件触发次数:', eventCount);
        console.log('  - 冷却队列:', manager.notificationQueue.length);
        
        // 检查测试聊天的当前状态
        if (testChat.presence) {
            console.log('  - 测试聊天状态:');
            console.log('    - isOnline:', testChat.presence.isOnline);
            console.log('    - chatstate:', testChat.presence.chatstate);
        }
        
        // 10 次后停止
        if (statusCount >= 10) {
            clearInterval(statusInterval);
            console.log('\n✅ 监控已停止（10 次更新后自动停止）');
            console.log('💡 如需继续监控，请重新运行此脚本');
        }
    }, 30000); // 每 30 秒更新一次
    
    // 创建测试按钮
    console.log('\n📋 8. 创建测试按钮:');
    
    const createTestButtons = () => {
        // 移除旧按钮
        const oldContainer = document.getElementById('presence-test-buttons');
        if (oldContainer) oldContainer.remove();
        
        const container = document.createElement('div');
        container.id = 'presence-test-buttons';
        container.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            display: flex;
            flex-direction: column;
            gap: 8px;
            z-index: 99999;
        `;
        
        const createButton = (text, onclick, color = '#00a884') => {
            const button = document.createElement('button');
            button.textContent = text;
            button.style.cssText = `
                background: linear-gradient(135deg, ${color} 0%, ${color}dd 100%);
                color: white;
                border: none;
                padding: 12px 24px;
                border-radius: 8px;
                font-size: 14px;
                font-weight: bold;
                cursor: pointer;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                transition: transform 0.2s;
                white-space: nowrap;
            `;
            
            button.onmouseover = () => {
                button.style.transform = 'scale(1.05)';
            };
            
            button.onmouseout = () => {
                button.style.transform = 'scale(1)';
            };
            
            button.onclick = onclick;
            return button;
        };
        
        // 模拟上线按钮
        container.appendChild(createButton('🧪 模拟上线', () => {
            console.log('\n🧪 模拟上线通知...');
            manager.handlePresenceChange(testChat, true, 'manual-test', { source: '手动测试' });
            console.log('✅ 已触发，请查看通知');
        }));
        
        // 查看日志按钮
        container.appendChild(createButton('📋 查看日志', () => {
            // 加载日志查看器
            const script = document.createElement('script');
            script.textContent = document.querySelector('script[src*="view-presence-logs"]')?.textContent || 
                                 fetch(chrome.runtime.getURL('tools/view-presence-logs.js')).then(r => r.text()).then(eval);
            if (!window.viewPresenceLogs) {
                console.log('📋 加载日志查看器...');
                fetch(chrome.runtime.getURL('tools/view-presence-logs.js'))
                    .then(r => r.text())
                    .then(code => {
                        eval(code);
                    })
                    .catch(() => {
                        // 如果加载失败，直接显示日志
                        const logs = manager.getLogs(20);
                        console.log('📋 最近 20 条日志:');
                        console.table(logs);
                    });
            } else {
                window.viewPresenceLogs();
            }
        }, '#2196f3'));
        
        // 显示统计按钮
        container.appendChild(createButton('📊 统计', () => {
            manager.showLogStats();
        }, '#ff9800'));
        
        document.body.appendChild(container);
        console.log('✅ 测试按钮已创建（右下角）');
    };
    
    createTestButtons();
    
    // 完成
    console.log('\n' + '='.repeat(80));
    console.log('✅ 测试环境已准备就绪！');
    console.log('='.repeat(80));
    console.log('\n💡 提示：');
    console.log('  1. 等待联系人上线，观察控制台输出');
    console.log('  2. 点击右下角的"模拟上线通知"按钮测试通知');
    console.log('  3. 每 30 秒会显示一次状态更新');
    console.log('  4. 过滤控制台日志：ContactOnlineNotify');
    console.log('\n📊 当前状态：');
    console.log('  - 管理器: ' + (manager.isEnabled ? '✅ 启用' : '❌ 禁用'));
    console.log('  - 订阅: ' + manager.subscribedChats.size + ' 个联系人');
    console.log('  - 监听器: ' + manager.presenceListeners.size + ' 个');
    console.log('\n🎯 等待联系人上线中...\n');
    
    // 暴露到全局
    window.presenceTest = {
        manager: manager,
        testChat: testChat,
        testChatId: testChatId,
        testChatName: testChatName,
        eventCount: () => eventCount,
        stopMonitoring: () => {
            clearInterval(statusInterval);
            console.log('✅ 监控已停止');
        },
        simulateOnline: () => {
            console.log('🧪 模拟上线...');
            manager.handlePresenceChange(testChat, true);
        },
        checkStatus: () => {
            console.log('📊 当前状态:');
            console.log('  - 启用:', manager.isEnabled);
            console.log('  - 订阅:', manager.subscribedChats.size);
            console.log('  - 监听器:', manager.presenceListeners.size);
            console.log('  - 事件次数:', eventCount);
            console.log('  - 测试聊天在线:', testChat.presence?.isOnline);
        }
    };
    
    console.log('💡 可用命令：');
    console.log('  - window.presenceTest.simulateOnline() - 模拟上线');
    console.log('  - window.presenceTest.checkStatus() - 检查状态');
    console.log('  - window.presenceTest.stopMonitoring() - 停止监控');
    
})();
