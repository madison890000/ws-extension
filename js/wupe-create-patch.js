/**
 * WUPE 创建补丁
 * 应该添加到 wupe-core-page.js 的末尾
 * 或者作为单独文件在 mainscript.js 中注入
 */

(function createWUPEInPageContext() {
    'use strict';
    
    console.log('[WUPE-Create] 🚀 在页面上下文创建 window.WUPE');
    
    /**
     * 等待 Store 加载完成
     */
    function waitForStore() {
        return new Promise((resolve) => {
            const check = () => {
                if (window.Store && 
                    window.Store.Contact && 
                    window.Store.Chat && 
                    window.Store.Cmd) {
                    console.log('[WUPE-Create] ✅ window.Store 已就绪');
                    resolve();
                } else {
                    setTimeout(check, 1000);
                }
            };
            check();
        });
    }
    
    /**
     * 创建完整的 WUPE 对象
     */
    waitForStore().then(() => {
        console.log('[WUPE-Create] 开始创建 window.WUPE...');
        
        window.WUPE = {
            version: '2.0.0-page-context',
            _createdAt: new Date().toISOString(),
            _context: 'page',
            
            /**
             * wa 命名空间 - 主要 API
             */
            wa: {
                /**
                 * 获取当前用户
                 */
                getMaybeMeUser: function() {
                    try {
                        return window.Store.Conn?.wid || null;
                    } catch (e) {
                        console.error('[WUPE] getMaybeMeUser error:', e);
                        return null;
                    }
                },
                
                /**
                 * 获取所有联系人
                 */
                allContacts: function() {
                    try {
                        if (window.Store && window.Store.Contact) {
                            const all = window.Store.Contact.getModelsArray();
                            // 过滤掉群组
                            return all.filter(c => {
                                const id = c.id._serialized || '';
                                return !id.includes('@g.us') && c.id.server !== 'g.us';
                            });
                        }
                    } catch (e) {
                        console.error('[WUPE] allContacts error:', e);
                    }
                    return [];
                },
                
                /**
                 * 获取所有群组
                 */
                allGroups: function() {
                    try {
                        if (window.Store && window.Store.Chat) {
                            const all = window.Store.Chat.getModelsArray();
                            // 只保留群组
                            return all.filter(c => {
                                const id = c.id._serialized || '';
                                return id.includes('@g.us') || c.id.server === 'g.us';
                            });
                        }
                    } catch (e) {
                        console.error('[WUPE] allGroups error:', e);
                    }
                    return [];
                },
                
                /**
                 * 获取所有聊天
                 */
                allChats: function() {
                    try {
                        if (window.Store && window.Store.Chat) {
                            return window.Store.Chat.getModelsArray();
                        }
                    } catch (e) {
                        console.error('[WUPE] allChats error:', e);
                    }
                    return [];
                },
                
                /**
                 * 根据 ID 获取聊天
                 */
                getChat: async function(chatId) {
                    try {
                        if (window.Store && window.Store.Chat) {
                            return window.Store.Chat.get(chatId);
                        }
                    } catch (e) {
                        console.error('[WUPE] getChat error:', e);
                    }
                    return null;
                },
                
                /**
                 * 根据 ID 获取联系人
                 */
                getContact: function(contactId) {
                    try {
                        if (window.Store && window.Store.Contact) {
                            return window.Store.Contact.get(contactId);
                        }
                    } catch (e) {
                        console.error('[WUPE] getContact error:', e);
                    }
                    return null;
                },
                
                /**
                 * 获取群组元数据
                 */
                gmd: function(groupId) {
                    try {
                        if (window.Store && window.Store.GroupMetadata) {
                            return window.Store.GroupMetadata.get(groupId);
                        }
                    } catch (e) {
                        console.error('[WUPE] gmd error:', e);
                    }
                    return null;
                }
            },
            
            /**
             * 消息操作
             */
            messages: {
                /**
                 * 发送文本消息
                 */
                sendText: async function(chatId, text) {
                    try {
                        if (window.Store && window.Store.Cmd) {
                            const chat = window.Store.Chat.get(chatId);
                            if (!chat) {
                                throw new Error(`找不到聊天: ${chatId}`);
                            }
                            await window.Store.Cmd.sendMsgText(chat, text);
                            return { success: true };
                        }
                    } catch (e) {
                        console.error('[WUPE] sendText error:', e);
                        return { success: false, error: e.message };
                    }
                }
            },
            
            /**
             * 聊天操作
             */
            chat: {
                /**
                 * 打开聊天
                 */
                openChat: async function(chat) {
                    try {
                        if (window.Store && window.Store.Cmd) {
                            await window.Store.Cmd.openChatAt(chat);
                            return { success: true };
                        }
                    } catch (e) {
                        console.error('[WUPE] openChat error:', e);
                        return { success: false, error: e.message };
                    }
                }
            }
        };
        
        console.log('[WUPE-Create] ✅ window.WUPE 创建成功！');
        console.log('[WUPE-Create] 版本:', window.WUPE.version);
        console.log('[WUPE-Create] 上下文:', window.WUPE._context);
        
        // 测试功能
        try {
            const contacts = window.WUPE.wa.allContacts();
            const groups = window.WUPE.wa.allGroups();
            console.log(`[WUPE-Create] 测试: ${contacts.length} 个联系人, ${groups.length} 个群组`);
        } catch (e) {
            console.error('[WUPE-Create] 测试失败:', e);
        }
        
        // 触发就绪事件
        window.dispatchEvent(new CustomEvent('wupeReady', {
            detail: {
                version: window.WUPE.version,
                context: 'page',
                timestamp: Date.now()
            }
        }));
        
    }).catch(error => {
        console.error('[WUPE-Create] ❌ 创建失败:', error);
    });
    
})();

