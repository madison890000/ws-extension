/**
 * 调试被踢出消息格式
 * 
 * 在 WhatsApp Web 控制台中运行此脚本
 * 然后让别人把你踢出一个群组，观察消息格式
 * 
 * 更新: 增强版调试，支持更多消息类型检测
 */

(function() {
    console.log('========================================');
    console.log('🔍 被踢出消息调试器 v2.0');
    console.log('========================================');
    console.log('此脚本会监听所有消息并打印详细信息');
    console.log('请让别人把你踢出一个群组，然后观察控制台输出');
    console.log('========================================');
    
    // 检查功能状态
    console.log('\n📋 功能状态检查:');
    console.log('  - 自动删除被踢出消息:', localStorage.getItem('apagaexcluido') === 'true' ? '✅ 已启用' : '❌ 未启用');
    console.log('  - 自动删除退群消息:', localStorage.getItem('apagaeusai') === 'true' ? '✅ 已启用' : '❌ 未启用');
    
    // 检查处理器状态
    if (window.GroupEventsHandlerWAJS) {
        console.log('\n📋 处理器状态:');
        const stats = window.GroupEventsHandlerWAJS.getStats();
        console.log('  - 已初始化:', stats.isInitialized ? '✅' : '❌');
        console.log('  - WPP就绪:', stats.isWPPReady ? '✅' : '❌');
        console.log('  - 监听器数量:', stats.eventListenersCount);
    } else {
        console.log('\n⚠️ GroupEventsHandlerWAJS 未找到，请确保脚本已加载');
    }
    
    // 被踢出关键词
    const kickKeywords = ['移除', 'removed', 'kicked', '踢出', '移除了你', 'removeu', 'expulsou'];
    const leaveKeywords = ['退出', 'left', '离开', 'quit', 'saiu', '退群'];
    
    // 监听 MsgStore
    if (window.WPP?.whatsapp?.MsgStore) {
        window.WPP.whatsapp.MsgStore.on('add', (msg) => {
            // 打印所有消息的基本信息
            const msgType = msg?.type || msg?.__x_type;
            const msgSubtype = msg?.subtype || msg?.__x_subtype;
            const chatId = msg?.chatId?._serialized || msg?.from?._serialized || msg?.chat?.id?._serialized;
            const body = msg?.body || msg?.content || '';
            
            // 检查是否包含关键词
            const hasKickKeyword = kickKeywords.some(kw => body.toLowerCase().includes(kw.toLowerCase()));
            const hasLeaveKeyword = leaveKeywords.some(kw => body.toLowerCase().includes(kw.toLowerCase()));
            
            // 只关注群组相关的消息
            if (chatId?.includes('@g.us') || msgType === 'gp2' || msgType === 'notification' || 
                msgType === 'notification_template' || msgType === 'e2e_notification' ||
                hasKickKeyword || hasLeaveKeyword) {
                
                console.log('\n========================================');
                console.log('📨 检测到可能的群组通知消息!');
                console.log('========================================');
                console.log('消息类型 (type):', msgType);
                console.log('消息子类型 (subtype):', msgSubtype);
                console.log('聊天ID:', chatId);
                console.log('消息内容 (body):', body);
                console.log('消息ID:', msg?.id?._serialized || msg?.id);
                console.log('包含踢出关键词:', hasKickKeyword);
                console.log('包含退出关键词:', hasLeaveKeyword);
                
                // 打印完整的消息对象（关键属性）
                console.log('\n📋 消息关键属性:');
                console.log('  - from:', msg?.from?._serialized || msg?.from);
                console.log('  - to:', msg?.to?._serialized || msg?.to);
                console.log('  - author:', msg?.author?._serialized || msg?.author);
                console.log('  - recipients:', msg?.recipients);
                console.log('  - recipientIds:', msg?.recipientIds);
                console.log('  - templateParams:', msg?.templateParams || msg?.__x_templateParams);
                console.log('  - protocolMessageKey:', msg?.protocolMessageKey);
                console.log('  - isNotification:', msg?.isNotification);
                console.log('  - isGroupMsg:', msg?.isGroupMsg);
                console.log('  - isMe:', msg?.isMe);
                console.log('  - isSentByMe:', msg?.isSentByMe);
                
                // 打印完整对象（用于深入分析）
                console.log('\n📋 完整消息对象:');
                try {
                    // 尝试提取可序列化的属性
                    const safeMsg = {};
                    for (const key in msg) {
                        if (msg.hasOwnProperty(key) && !key.startsWith('_')) {
                            try {
                                const value = msg[key];
                                if (typeof value !== 'function' && !(value instanceof Promise)) {
                                    safeMsg[key] = value;
                                }
                            } catch (e) {
                                // 跳过无法访问的属性
                            }
                        }
                    }
                    console.log(JSON.stringify(safeMsg, null, 2));
                } catch (e) {
                    console.log('无法序列化消息对象:', e.message);
                    console.log(msg);
                }
                
                console.log('========================================\n');
            }
        });
        
        console.log('✅ MsgStore 监听器已设置');
    } else {
        console.log('❌ WPP.whatsapp.MsgStore 不可用');
    }
    
    // 监听 group.participant_changed 事件
    if (window.WPP?.ev) {
        window.WPP.ev.on('group.participant_changed', (data) => {
            console.log('\n========================================');
            console.log('👥 群组成员变动事件!');
            console.log('========================================');
            console.log('事件数据:', JSON.stringify(data, null, 2));
            console.log('========================================\n');
        });
        
        console.log('✅ group.participant_changed 监听器已设置');
    }
    
    // 提供手动检查函数
    window.checkLastMessages = function(count = 10) {
        if (!window.WPP?.whatsapp?.MsgStore) {
            console.log('❌ MsgStore 不可用');
            return;
        }
        
        const msgs = window.WPP.whatsapp.MsgStore.getModelsArray().slice(-count);
        console.log(`\n最近 ${count} 条消息:`);
        msgs.forEach((msg, i) => {
            const msgType = msg?.type || msg?.__x_type;
            const chatId = msg?.chatId?._serialized || msg?.from?._serialized;
            const body = (msg?.body || '').substring(0, 50);
            console.log(`${i + 1}. [${msgType}] ${chatId}: ${body}`);
        });
    };
    
    // 快速启用功能
    window.enableAutoDelete = function() {
        localStorage.setItem('apagaexcluido', 'true');
        localStorage.setItem('apagaeusai', 'true');
        console.log('✅ 自动删除功能已启用');
        console.log('  - 自动删除被踢出消息: ✅');
        console.log('  - 自动删除退群消息: ✅');
    };
    
    // 初始化处理器
    window.initHandler = async function() {
        if (window.GroupEventsHandlerWAJS) {
            if (!window.GroupEventsHandlerWAJS.isInitialized) {
                await window.GroupEventsHandlerWAJS.init();
                console.log('✅ 处理器已初始化');
            } else {
                console.log('⏭️ 处理器已经初始化');
            }
            console.log('📊 状态:', window.GroupEventsHandlerWAJS.getStats());
        } else {
            console.log('❌ GroupEventsHandlerWAJS 未找到');
        }
    };
    
    console.log('\n💡 可用命令:');
    console.log('  - checkLastMessages(20) - 查看最近20条消息');
    console.log('  - enableAutoDelete() - 启用自动删除功能');
    console.log('  - initHandler() - 初始化处理器');
})();
