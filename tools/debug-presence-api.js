/**
 * 调试工具：检查 WhatsApp Web 的 Presence API
 * 
 * 使用方法：
 * 1. 打开 WhatsApp Web
 * 2. 打开控制台
 * 3. 复制粘贴这段代码并运行
 */

(function() {
    'use strict';
    
    console.log('='.repeat(60));
    console.log('🔍 WhatsApp Web Presence API 调试工具');
    console.log('='.repeat(60));
    
    // 检查 Store 对象
    if (!window.Store) {
        console.error('❌ window.Store 不存在');
        return;
    }
    
    console.log('✅ window.Store 存在');
    
    // 1. 检查 Store.Chat
    console.log('\n📋 1. Store.Chat:');
    if (window.Store.Chat) {
        console.log('  ✅ Store.Chat 存在');
        
        const chats = window.Store.Chat.getModelsArray ? 
            window.Store.Chat.getModelsArray() : 
            (window.Store.Chat.models || []);
        
        console.log(`  📊 聊天数量: ${chats.length}`);
        
        if (chats.length > 0) {
            const firstChat = chats.find(c => c.isUser && !c.isMe);
            if (firstChat) {
                console.log('  📱 第一个用户聊天:');
                console.log('    - ID:', firstChat.id._serialized || firstChat.id);
                console.log('    - isUser:', firstChat.isUser);
                console.log('    - isMe:', firstChat.isMe);
                console.log('    - presence 对象:', firstChat.presence);
                
                if (firstChat.presence) {
                    console.log('    - presence 属性:');
                    console.log('      - subscribe:', typeof firstChat.presence.subscribe);
                    console.log('      - on:', typeof firstChat.presence.on);
                    console.log('      - off:', typeof firstChat.presence.off);
                    console.log('      - isOnline:', firstChat.presence.isOnline);
                    console.log('      - chatstate:', firstChat.presence.chatstate);
                    
                    // 列出所有属性
                    console.log('      - 所有属性:', Object.keys(firstChat.presence));
                    
                    // 尝试订阅
                    console.log('\n  🧪 测试订阅:');
                    if (typeof firstChat.presence.subscribe === 'function') {
                        firstChat.presence.subscribe()
                            .then(() => {
                                console.log('    ✅ 订阅成功');
                                
                                // 尝试监听
                                if (typeof firstChat.presence.on === 'function') {
                                    const listener = (model, value) => {
                                        console.log('    🔔 Presence 变化:', {
                                            model: model,
                                            value: value,
                                            isOnline: model?.isOnline || value
                                        });
                                    };
                                    
                                    firstChat.presence.on('change:isOnline', listener);
                                    console.log('    ✅ 监听器已设置 (change:isOnline)');
                                    
                                    // 也尝试其他事件
                                    firstChat.presence.on('change', listener);
                                    console.log('    ✅ 监听器已设置 (change)');
                                    
                                    firstChat.presence.on('change:chatstate', listener);
                                    console.log('    ✅ 监听器已设置 (change:chatstate)');
                                }
                            })
                            .catch(e => {
                                console.error('    ❌ 订阅失败:', e);
                            });
                    } else {
                        console.log('    ⚠️ presence.subscribe 不是函数');
                    }
                }
            }
        }
    } else {
        console.error('  ❌ Store.Chat 不存在');
    }
    
    // 2. 检查 Store.Contact
    console.log('\n📋 2. Store.Contact:');
    if (window.Store.Contact) {
        console.log('  ✅ Store.Contact 存在');
        
        const contacts = window.Store.Contact.getModelsArray ? 
            window.Store.Contact.getModelsArray() : 
            (window.Store.Contact.models || []);
        
        console.log(`  📊 联系人数量: ${contacts.length}`);
        
        if (contacts.length > 0) {
            const firstContact = contacts.find(c => c.isUser && !c.isMe);
            if (firstContact) {
                console.log('  👤 第一个联系人:');
                console.log('    - ID:', firstContact.id._serialized || firstContact.id);
                console.log('    - pushname:', firstContact.pushname);
                console.log('    - isOnline:', firstContact.isOnline);
                console.log('    - presence:', firstContact.presence);
            }
        }
    } else {
        console.error('  ❌ Store.Contact 不存在');
    }
    
    // 3. 检查 Store.Presence
    console.log('\n📋 3. Store.Presence:');
    if (window.Store.Presence) {
        console.log('  ✅ Store.Presence 存在');
        console.log('  📊 属性:', Object.keys(window.Store.Presence));
        
        // 检查常用方法
        const methods = [
            'subscribe',
            'unsubscribe',
            'setPresenceAvailable',
            'setPresenceUnavailable',
            'sendPresenceAvailable',
            'sendPresenceUnavailable'
        ];
        
        methods.forEach(method => {
            if (window.Store.Presence[method]) {
                console.log(`    ✅ ${method}:`, typeof window.Store.Presence[method]);
            }
        });
    } else {
        console.error('  ❌ Store.Presence 不存在');
    }
    
    // 4. 检查 Store.PresenceUtils
    console.log('\n📋 4. Store.PresenceUtils:');
    if (window.Store.PresenceUtils) {
        console.log('  ✅ Store.PresenceUtils 存在');
        console.log('  📊 属性:', Object.keys(window.Store.PresenceUtils));
    } else {
        console.error('  ❌ Store.PresenceUtils 不存在');
    }
    
    // 5. 检查 WPP API
    console.log('\n📋 5. WPP API:');
    if (window.WPP) {
        console.log('  ✅ WPP 存在');
        
        if (window.WPP.whatsapp && window.WPP.whatsapp.PresenceStore) {
            console.log('  ✅ WPP.whatsapp.PresenceStore 存在');
            console.log('  📊 属性:', Object.keys(window.WPP.whatsapp.PresenceStore));
        }
        
        if (window.WPP.chat && window.WPP.chat.subscribePresence) {
            console.log('  ✅ WPP.chat.subscribePresence 存在');
        }
    } else {
        console.log('  ⚠️ WPP 不存在');
    }
    
    // 6. 实时监听测试
    console.log('\n📋 6. 实时监听测试:');
    console.log('  设置全局监听器，等待联系人上线...');
    
    // 方法1: 通过 Chat.presence
    if (window.Store && window.Store.Chat) {
        const chats = window.Store.Chat.getModelsArray ? 
            window.Store.Chat.getModelsArray() : 
            (window.Store.Chat.models || []);
        
        let subscribed = 0;
        chats.forEach(chat => {
            if (chat.isUser && !chat.isMe && chat.presence) {
                try {
                    if (typeof chat.presence.subscribe === 'function') {
                        chat.presence.subscribe().catch(() => {});
                    }
                    
                    if (typeof chat.presence.on === 'function') {
                        // 监听多个事件
                        ['change:isOnline', 'change', 'change:chatstate'].forEach(event => {
                            chat.presence.on(event, (model, value) => {
                                const name = chat.contact?.pushname || chat.name || 'Unknown';
                                console.log(`  🔔 [${event}] ${name}:`, {
                                    model: model,
                                    value: value,
                                    isOnline: model?.isOnline || value,
                                    chatstate: model?.chatstate
                                });
                            });
                        });
                        subscribed++;
                    }
                } catch (e) {
                    // 忽略错误
                }
            }
        });
        
        console.log(`  ✅ 已设置 ${subscribed} 个监听器`);
    }
    
    // 方法2: 通过 WPP API
    if (window.WPP && window.WPP.whatsapp && window.WPP.whatsapp.PresenceStore) {
        try {
            window.WPP.whatsapp.PresenceStore.on('change:chatstate', (model) => {
                console.log('  🔔 [WPP.PresenceStore] chatstate 变化:', {
                    id: model.id,
                    chatstate: model.chatstate,
                    isOnline: model.chatstate === 'composing' || model.chatstate === 'available'
                });
            });
            console.log('  ✅ WPP.PresenceStore 监听器已设置');
        } catch (e) {
            console.error('  ❌ WPP.PresenceStore 监听器设置失败:', e);
        }
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ 调试完成！现在请等待联系人上线，查看控制台输出。');
    console.log('='.repeat(60));
    
    // 暴露到全局，方便后续调用
    window.debugPresenceAPI = {
        checkChat: (chatId) => {
            const chat = window.Store.Chat.get(chatId);
            console.log('Chat:', chat);
            console.log('Presence:', chat?.presence);
            return chat;
        },
        subscribeChat: async (chatId) => {
            const chat = window.Store.Chat.get(chatId);
            if (chat && chat.presence && chat.presence.subscribe) {
                await chat.presence.subscribe();
                console.log('✅ 已订阅:', chatId);
            }
        },
        listAllChats: () => {
            const chats = window.Store.Chat.getModelsArray();
            return chats.filter(c => c.isUser && !c.isMe).map(c => ({
                id: c.id._serialized,
                name: c.contact?.pushname || c.name,
                hasPresence: !!c.presence,
                isOnline: c.presence?.isOnline
            }));
        }
    };
    
    console.log('\n💡 提示：可以使用以下命令进行进一步调试：');
    console.log('  - window.debugPresenceAPI.checkChat("联系人ID")');
    console.log('  - window.debugPresenceAPI.subscribeChat("联系人ID")');
    console.log('  - window.debugPresenceAPI.listAllChats()');
    
})();
