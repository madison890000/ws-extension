/**
 * 联系人上线通知功能测试
 * Contact Online Notification Feature Tests
 * 
 * 测试场景：
 * 1. 初始化测试
 * 2. 订阅测试
 * 3. 通知测试
 * 4. 特定联系人过滤测试
 * 5. 冷却时间测试
 */

describe('ContactOnlineNotify', () => {
    let manager;
    
    beforeEach(() => {
        // 模拟 Store 对象
        window.Store = {
            Chat: {
                getModelsArray: () => [
                    {
                        id: { _serialized: '1234567890@c.us' },
                        isUser: true,
                        isMe: false,
                        presence: {
                            subscribe: jest.fn().mockResolvedValue(true),
                            on: jest.fn()
                        }
                    },
                    {
                        id: { _serialized: '0987654321@c.us' },
                        isUser: true,
                        isMe: false,
                        presence: {
                            subscribe: jest.fn().mockResolvedValue(true),
                            on: jest.fn()
                        }
                    }
                ],
                get: (id) => {
                    return window.Store.Chat.getModelsArray().find(
                        chat => chat.id._serialized === id
                    );
                }
            },
            Contact: {
                getModelsArray: () => [
                    {
                        id: { _serialized: '1234567890@c.us' },
                        isUser: true,
                        isMe: false,
                        pushname: 'Test User 1',
                        isOnline: false
                    },
                    {
                        id: { _serialized: '0987654321@c.us' },
                        isUser: true,
                        isMe: false,
                        pushname: 'Test User 2',
                        isOnline: false
                    }
                ]
            }
        };
        
        // 模拟 localStorage
        global.localStorage = {
            data: {},
            getItem(key) {
                return this.data[key] || null;
            },
            setItem(key, value) {
                this.data[key] = value;
            },
            removeItem(key) {
                delete this.data[key];
            }
        };
        
        // 模拟 Notification API
        global.Notification = {
            permission: 'granted',
            requestPermission: jest.fn().mockResolvedValue('granted')
        };
        
        // 加载管理器
        if (window.WUPE_ContactOnlineNotify) {
            manager = window.WUPE_ContactOnlineNotify;
        }
    });
    
    afterEach(() => {
        if (manager) {
            manager.cleanup();
        }
    });
    
    describe('初始化', () => {
        test('应该成功初始化', async () => {
            expect(manager).toBeDefined();
            await manager.init();
            expect(manager.isInitialized).toBe(true);
        });
        
        test('应该加载 localStorage 设置', async () => {
            localStorage.setItem('contactonlinenotify', 'true');
            await manager.init();
            expect(manager.isEnabled).toBe(true);
        });
    });
    
    describe('订阅功能', () => {
        test('应该订阅所有联系人的 presence', async () => {
            await manager.init();
            await manager.enable();
            
            const chats = window.Store.Chat.getModelsArray();
            chats.forEach(chat => {
                expect(chat.presence.subscribe).toHaveBeenCalled();
            });
        });
        
        test('应该设置 presence 监听器', async () => {
            await manager.init();
            await manager.enable();
            
            const chats = window.Store.Chat.getModelsArray();
            chats.forEach(chat => {
                expect(chat.presence.on).toHaveBeenCalledWith(
                    'change:isOnline',
                    expect.any(Function)
                );
            });
        });
        
        test('不应该重复订阅已订阅的联系人', async () => {
            await manager.init();
            await manager.enable();
            
            const chat = window.Store.Chat.getModelsArray()[0];
            const callCount = chat.presence.subscribe.mock.calls.length;
            
            // 再次订阅
            await manager.subscribeAllContacts();
            
            // 调用次数不应该增加
            expect(chat.presence.subscribe.mock.calls.length).toBe(callCount);
        });
    });
    
    describe('通知功能', () => {
        test('应该在联系人上线时发送通知', async () => {
            await manager.init();
            await manager.enable();
            
            const contact = window.Store.Contact.getModelsArray()[0];
            const eventSpy = jest.fn();
            window.addEventListener('WUPE_CONTACT_ONLINE', eventSpy);
            
            // 模拟联系人上线
            manager.handlePresenceChange({ ...contact, isOnline: true }, true);
            
            expect(eventSpy).toHaveBeenCalled();
            expect(eventSpy.mock.calls[0][0].detail.name).toBe('Test User 1');
        });
        
        test('不应该在联系人下线时发送通知', async () => {
            await manager.init();
            await manager.enable();
            
            const contact = window.Store.Contact.getModelsArray()[0];
            const eventSpy = jest.fn();
            window.addEventListener('WUPE_CONTACT_ONLINE', eventSpy);
            
            // 先设置为在线
            manager.lastPresenceState.set(contact.id._serialized, true);
            
            // 模拟联系人下线
            manager.handlePresenceChange(contact, false);
            
            expect(eventSpy).not.toHaveBeenCalled();
        });
    });
    
    describe('特定联系人过滤', () => {
        test('未启用过滤时应该通知所有联系人', async () => {
            await manager.init();
            await manager.enable();
            
            const contactId = '1234567890@c.us';
            expect(manager.shouldNotify(contactId)).toBe(true);
        });
        
        test('启用过滤时只通知特定联系人', async () => {
            localStorage.setItem('specificcontactnotify', 'true');
            localStorage.setItem('specificContactsForNotify', JSON.stringify([
                '1234567890@c.us'
            ]));
            
            await manager.init();
            await manager.enable();
            
            expect(manager.shouldNotify('1234567890@c.us')).toBe(true);
            expect(manager.shouldNotify('0987654321@c.us')).toBe(false);
        });
    });
    
    describe('冷却时间', () => {
        test('应该在冷却时间内阻止重复通知', async () => {
            await manager.init();
            await manager.enable();
            
            const contactId = '1234567890@c.us';
            
            // 第一次通知
            manager.addToCooldown(contactId);
            expect(manager.isInCooldown(contactId)).toBe(true);
            
            // 等待冷却时间过去
            jest.advanceTimersByTime(manager.notificationCooldown + 1000);
            expect(manager.isInCooldown(contactId)).toBe(false);
        });
        
        test('应该清理过期的冷却记录', async () => {
            await manager.init();
            await manager.enable();
            
            const contactId1 = '1234567890@c.us';
            const contactId2 = '0987654321@c.us';
            
            manager.addToCooldown(contactId1);
            
            // 等待冷却时间过去
            jest.advanceTimersByTime(manager.notificationCooldown + 1000);
            
            manager.addToCooldown(contactId2);
            
            // 应该只有 contactId2 在队列中
            expect(manager.notificationQueue.length).toBe(1);
            expect(manager.notificationQueue[0].contactId).toBe(contactId2);
        });
    });
    
    describe('启用/禁用', () => {
        test('应该能够启用功能', async () => {
            await manager.init();
            await manager.enable();
            
            expect(manager.isEnabled).toBe(true);
            expect(localStorage.getItem('contactonlinenotify')).toBe('true');
        });
        
        test('应该能够禁用功能', async () => {
            await manager.init();
            await manager.enable();
            manager.disable();
            
            expect(manager.isEnabled).toBe(false);
            expect(localStorage.getItem('contactonlinenotify')).toBe('false');
        });
        
        test('禁用时应该停止所有监听', async () => {
            await manager.init();
            await manager.enable();
            
            const listenerCount = manager.presenceListeners.size;
            expect(listenerCount).toBeGreaterThan(0);
            
            manager.disable();
            
            expect(manager.presenceListeners.size).toBe(0);
            expect(manager.checkInterval).toBeNull();
        });
    });
    
    describe('清理', () => {
        test('应该清理所有资源', async () => {
            await manager.init();
            await manager.enable();
            
            manager.cleanup();
            
            expect(manager.isInitialized).toBe(false);
            expect(manager.presenceListeners.size).toBe(0);
            expect(manager.subscribedChats.size).toBe(0);
            expect(manager.lastPresenceState.size).toBe(0);
            expect(manager.notificationQueue.length).toBe(0);
        });
    });
});

// 手动测试指南
console.log(`
===========================================
联系人上线通知功能 - 手动测试指南
===========================================

1. 启用功能:
   window.WUPE_ContactOnlineNotify.enable()

2. 禁用功能:
   window.WUPE_ContactOnlineNotify.disable()

3. 查看状态:
   console.log(window.WUPE_ContactOnlineNotify.isEnabled)
   console.log(window.WUPE_ContactOnlineNotify.subscribedChats.size)

4. 模拟联系人上线:
   const contact = window.Store.Contact.getModelsArray()[0]
   window.WUPE_ContactOnlineNotify.handlePresenceChange(contact, true)

5. 查看通知队列:
   console.log(window.WUPE_ContactOnlineNotify.notificationQueue)

6. 测试特定联系人过滤:
   localStorage.setItem('specificcontactnotify', 'true')
   localStorage.setItem('specificContactsForNotify', JSON.stringify(['联系人ID']))
   window.WUPE_ContactOnlineNotify.loadSettings()

7. 监听通知事件:
   window.addEventListener('WUPE_CONTACT_ONLINE', (e) => {
       console.log('联系人上线:', e.detail)
   })

===========================================
`);
