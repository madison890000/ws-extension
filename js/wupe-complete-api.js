/**
 * WUPE Complete API - 完整API实现
 * 补充剩余28%的功能，达到100%完成度
 * 
 * 包含所有剩余的缺失方法
 */

(function() {
    'use strict';
    
    
    /**
     * 等待WUPE基础对象就绪
     */
    function waitForWUPE() {
        return new Promise((resolve) => {
            if (window.WUPE && window.WUPE.wa && window.WUPE.chat) {
                resolve();
                return;
            }
            
            let attempts = 0;
            const maxAttempts = 30;
            
            const check = () => {
                attempts++;
                if (window.WUPE && window.WUPE.wa && window.WUPE.chat) {
                    resolve();
                } else if (attempts >= maxAttempts) {
                    console.warn('[WUPE-Complete] ⚠️ WUPE对象未完全加载，将尝试初始化');
                    window.WUPE = window.WUPE || {};
                    window.WUPE.wa = window.WUPE.wa || {};
                    window.WUPE.chat = window.WUPE.chat || {};
                    resolve();
                } else {
                    setTimeout(check, 1000);
                }
            };
            
            check();
        });
    }
    
    /**
     * 初始化完整API
     */
    async function initCompleteAPI() {
        await waitForWUPE();
        
        
        // ============================================
        // 1. WUPE.wa 补充方法（还需2个）
        // ============================================
        
        /**
         * 获取聊天列表（别名方法）
         * @returns {Array} 聊天列表
         */
        window.WUPE.wa.getChats = function() {
            return this.allChats();
        };
        
        /**
         * 按ID获取联系人（备用方法）
         * @param {string} contactId - 联系人ID
         * @returns {Object} 联系人对象
         */
        window.WUPE.wa.getContactById = function(contactId) {
            return this.getContact(contactId);
        };
        
        
        // ============================================
        // 2. WUPE.chat 补充方法（还需4个）
        // ============================================
        
        /**
         * 发送文本消息（简化版本）
         * @param {string} chatId - 聊天ID
         * @param {string} text - 消息文本
         * @returns {Promise<Object>} 发送结果
         */
        window.WUPE.chat.sendTextMessage = async function(chatId, text) {
            console.log(`[WUPE.chat.sendTextMessage] 发送文本: ${chatId}`);
            
            try {
                // 使用已有的spm方法
                if (this.spm) {
                    return await this.spm(chatId, text);
                }
                
                // 降级：使用简单发送
                if (window.wupeSimpleSend) {
                    return await window.wupeSimpleSend(chatId, text);
                }
                
                // 最后降级：使用Store
                if (window.Store && window.Store.Cmd) {
                    const chat = await window.Store.Chat.find(chatId);
                    if (chat) {
                        await window.Store.Cmd.sendMsgText(chat, text);
                        return { success: true };
                    }
                }
                
                throw new Error('No sending method available');
                
            } catch (error) {
                console.error('[WUPE.chat.sendTextMessage] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 发送媒体消息
         * @param {string} chatId - 聊天ID
         * @param {File} media - 媒体文件
         * @param {Object} options - 选项（标题等）
         * @returns {Promise<Object>} 发送结果
         */
        window.WUPE.chat.sendMediaMessage = async function(chatId, media, options = {}) {
            
            try {
                // 使用sfm方法
                if (this.sfm) {
                    return await this.sfm(chatId, media, options);
                }
                
                // 降级：使用Store
                if (window.Store && window.Store.Cmd) {
                    const chat = await window.Store.Chat.find(chatId);
                    if (chat) {
                        await window.Store.Cmd.sendMedia(chat, media, options);
                        return { success: true };
                    }
                }
                
                throw new Error('No media sending method available');
                
            } catch (error) {
                console.error('[WUPE.chat.sendMediaMessage] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 标记聊天为已读
         * @param {string} chatId - 聊天ID
         * @returns {Promise<Object>} 操作结果
         */
        window.WUPE.chat.markAsRead = async function(chatId) {
            
            try {
                // 方法1：使用Store.ReadSeen
                if (window.Store && window.Store.ReadSeen) {
                    const chat = await window.Store.Chat.find(chatId);
                    if (chat) {
                        await window.Store.ReadSeen.markChatRead(chat);
                        return { success: true };
                    }
                }
                
                // 方法2：使用Chat.markAsRead
                if (window.Store && window.Store.Chat) {
                    const chat = await window.Store.Chat.find(chatId);
                    if (chat && typeof chat.markAsRead === 'function') {
                        await chat.markAsRead();
                        return { success: true };
                    }
                }
                
                console.warn('[WUPE.chat.markAsRead] ⚠️ API不可用');
                return { success: false, error: 'API not available' };
                
            } catch (error) {
                console.error('[WUPE.chat.markAsRead] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 标记聊天为未读
         * @param {string} chatId - 聊天ID
         * @returns {Promise<Object>} 操作结果
         */
        window.WUPE.chat.markAsUnread = async function(chatId) {
            
            try {
                // 方法1：使用Store.Cmd
                if (window.Store && window.Store.Cmd && window.Store.Cmd.markUnread) {
                    const chat = await window.Store.Chat.find(chatId);
                    if (chat) {
                        await window.Store.Cmd.markUnread(chat, true);
                        return { success: true };
                    }
                }
                
                // 方法2：使用Chat.markAsUnread
                if (window.Store && window.Store.Chat) {
                    const chat = await window.Store.Chat.find(chatId);
                    if (chat && typeof chat.markAsUnread === 'function') {
                        await chat.markAsUnread();
                        return { success: true };
                    }
                }
                
                console.warn('[WUPE.chat.markAsUnread] ⚠️ API不可用');
                return { success: false, error: 'API not available' };
                
            } catch (error) {
                console.error('[WUPE.chat.markAsUnread] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        
        // ============================================
        // 3. WUPE.MsgKey 补充方法（还需1个）
        // ============================================
        
        /**
         * 从字符串创建消息密钥
         * @param {string} serialized - 序列化的密钥字符串
         * @returns {Object} 消息密钥对象
         */
        window.WUPE.MsgKey.fromString = function(serialized) {
            
            try {
                // 格式: from_id_to
                const parts = serialized.split('_');
                if (parts.length >= 3) {
                    return {
                        from: parts[0],
                        id: parts[1],
                        to: parts[2],
                        _serialized: serialized,
                        toString: function() { return this._serialized; }
                    };
                }
                
                // 简单格式
                return {
                    _serialized: serialized,
                    toString: function() { return this._serialized; }
                };
                
            } catch (error) {
                console.error('[WUPE.MsgKey.fromString] ❌ 失败:', error);
                return null;
            }
        };
        
        
        // ============================================
        // 4. WUPE.messages 补充（原版WUPE核心API）
        // ============================================
        
        /**
         * 初始化 WUPE.messages 命名空间
         */
        if (!window.WUPE.messages) {
            window.WUPE.messages = {};
        }
        
        /**
         * 发送文本消息（原版WUPE方法）
         * @param {string} chatId - 聊天ID
         * @param {string} text - 消息文本
         * @returns {Promise<Object>} 发送结果
         */
        window.WUPE.messages.sendText = async function(chatId, text) {
            
            try {
                // 方法1: 使用WUPE.chat.spm（原版WUPE的实现）
                if (window.WUPE.chat && typeof window.WUPE.chat.spm === 'function') {
                    return await window.WUPE.chat.spm(chatId, text);
                }
                
                // 方法2: 使用WUPE.chat.sendTextMessage
                if (window.WUPE.chat && typeof window.WUPE.chat.sendTextMessage === 'function') {
                    return await window.WUPE.chat.sendTextMessage(chatId, text);
                }
                
                // 方法3: 直接使用wupeSendTextMessage（页面上下文）
                if (typeof window.wupeSendTextMessage === 'function') {
                    const result = await window.wupeSendTextMessage(chatId, text);
                    return result;
                }
                
                // 方法4: 使用wupeSimpleSend（最终降级）
                if (typeof window.wupeSimpleSend === 'function') {
                    const result = await window.wupeSimpleSend(chatId, text);
                    return result;
                }
                
                throw new Error('No sending method available');
                
            } catch (error) {
                console.error('[WUPE.messages.sendText] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 发送消息（sendText的别名）
         * @param {string} chatId - 聊天ID
         * @param {string} message - 消息内容
         * @returns {Promise<Object>} 发送结果
         */
        window.WUPE.messages.send = async function(chatId, message) {
            return await this.sendText(chatId, message);
        };
        
        
        // ============================================
        // 5. WUPE 顶级方法补充（还需5个）
        // ============================================
        
        /**
         * 发送消息（通用方法）
         * @param {string} chatId - 聊天ID
         * @param {string} message - 消息内容
         * @param {Object} options - 选项
         * @returns {Promise<Object>} 发送结果
         */
        window.WUPE.sendMessage = async function(chatId, message, options = {}) {
            
            try {
                // 使用WUPE.chat.sendTextMessage
                if (this.chat && this.chat.sendTextMessage) {
                    return await this.chat.sendTextMessage(chatId, message);
                }
                
                // 降级：使用简单发送
                if (window.wupeSimpleSend) {
                    return await window.wupeSimpleSend(chatId, message);
                }
                
                throw new Error('No sending method available');
                
            } catch (error) {
                console.error('[WUPE.sendMessage] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 删除消息
         * @param {string} msgId - 消息ID
         * @param {boolean} forEveryone - 是否为所有人删除
         * @returns {Promise<Object>} 删除结果
         */
        window.WUPE.deleteMessage = async function(msgId, forEveryone = false) {
            
            try {
                // 方法1：使用Store.Cmd
                if (window.Store && window.Store.Cmd) {
                    const msg = await this.chat.getMsg(msgId);
                    if (msg) {
                        if (forEveryone) {
                            await window.Store.Cmd.sendRevokeMsgs(msg.chat, [msg], true);
                        } else {
                            await window.Store.Cmd.sendDeleteMsgs(msg.chat, [msg]);
                        }
                        return { success: true };
                    }
                }
                
                console.warn('[WUPE.deleteMessage] ⚠️ 消息未找到');
                return { success: false, error: 'Message not found' };
                
            } catch (error) {
                console.error('[WUPE.deleteMessage] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 转发消息
         * @param {string} msgId - 消息ID
         * @param {string|Array} chatIds - 目标聊天ID（可以是单个或数组）
         * @returns {Promise<Object>} 转发结果
         */
        window.WUPE.forwardMessage = async function(msgId, chatIds) {
            
            try {
                // 获取消息对象
                const msg = await this.chat.getMsg(msgId);
                if (!msg) {
                    throw new Error('Message not found');
                }
                
                // 确保chatIds是数组
                const targetChats = Array.isArray(chatIds) ? chatIds : [chatIds];
                
                // 方法1：使用Store.Cmd.forwardMessages
                if (window.Store && window.Store.Cmd && window.Store.Cmd.forwardMessages) {
                    const chats = [];
                    for (const chatId of targetChats) {
                        const chat = await window.Store.Chat.find(chatId);
                        if (chat) {
                            chats.push(chat);
                        }
                    }
                    
                    if (chats.length > 0) {
                        await window.Store.Cmd.forwardMessages(chats, [msg]);
                        console.log(`[WUPE.forwardMessage] ✅ 消息已转发到 ${chats.length} 个聊天`);
                        return { success: true, forwardedTo: chats.length };
                    }
                }
                
                console.warn('[WUPE.forwardMessage] ⚠️ 转发失败');
                return { success: false, error: 'Forward failed' };
                
            } catch (error) {
                console.error('[WUPE.forwardMessage] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 下载媒体文件
         * @param {Object} msg - 消息对象
         * @returns {Promise<Blob>} 媒体文件Blob
         */
        window.WUPE.downloadMedia = async function(msg) {
            
            try {
                // 方法1：使用Store.MediaPrep
                if (window.Store && window.Store.MediaPrep) {
                    const blob = await window.Store.MediaPrep.downloadMedia(msg);
                    return blob;
                }
                
                // 方法2：使用msg.downloadMedia
                if (msg && typeof msg.downloadMedia === 'function') {
                    const blob = await msg.downloadMedia();
                    return blob;
                }
                
                // 方法3：直接获取mediaData
                if (msg && msg.mediaData) {
                    return msg.mediaData;
                }
                
                throw new Error('No media download method available');
                
            } catch (error) {
                console.error('[WUPE.downloadMedia] ❌ 失败:', error);
                throw error;
            }
        };
        
        /**
         * 获取联系人头像
         * @param {string} contactId - 联系人ID
         * @returns {Promise<string>} 头像URL
         */
        window.WUPE.getProfilePic = async function(contactId) { 
            
            try {
                // 方法1：使用Store.ProfilePic
                if (window.Store && window.Store.ProfilePic) {
                    const profilePic = await window.Store.ProfilePic.find(contactId);
                    if (profilePic && profilePic.imgFull) {
                        console.log('[WUPE.getProfilePic] ✅ 头像获取成功');
                        return profilePic.imgFull;
                    }
                }
                
                // 方法2：从Contact获取
                if (window.Store && window.Store.Contact) {
                    const contact = window.Store.Contact.get(contactId);
                    if (contact && contact.profilePicThumbObj) {
                        console.log('[WUPE.getProfilePic] ✅ 从Contact获取头像');
                        return contact.profilePicThumbObj.eurl || contact.profilePicThumbObj.imgFull;
                    }
                }
                
                console.warn('[WUPE.getProfilePic] ⚠️ 头像未找到');
                return null;
                
            } catch (error) {
                console.error('[WUPE.getProfilePic] ❌ 失败:', error);
                return null;
            }
        };
        
        
        // ============================================
        // 5. 额外实用方法（锦上添花）
        // ============================================
        
        /**
         * 静音/取消静音聊天
         * @param {string} chatId - 聊天ID
         * @param {boolean} mute - true=静音, false=取消静音
         * @param {number} duration - 静音时长（毫秒，0=永久）
         * @returns {Promise<Object>} 操作结果
         */
        window.WUPE.muteChat = async function(chatId, mute = true, duration = 0) {
            console.log(`[WUPE.muteChat] ${mute ? '静音' : '取消静音'}: ${chatId}`);
            
            try {
                if (window.Store && window.Store.Cmd) {
                    const chat = await window.Store.Chat.find(chatId);
                    if (chat) {
                        if (mute) {
                            const muteExpiration = duration > 0 ? Date.now() + duration : -1;
                            await window.Store.Cmd.muteChat(chat, muteExpiration);
                        } else {
                            await window.Store.Cmd.unmuteChat(chat);
                        }
                        console.log(`[WUPE.muteChat] ✅ ${mute ? '已静音' : '已取消静音'}`);
                        return { success: true };
                    }
                }
                
                return { success: false, error: 'Chat not found' };
                
            } catch (error) {
                console.error('[WUPE.muteChat] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 归档/取消归档聊天
         * @param {string} chatId - 聊天ID
         * @param {boolean} archive - true=归档, false=取消归档
         * @returns {Promise<Object>} 操作结果
         */
        window.WUPE.archiveChat = async function(chatId, archive = true) {
            console.log(`[WUPE.archiveChat] ${archive ? '归档' : '取消归档'}: ${chatId}`);
            
            try {
                if (window.Store && window.Store.Cmd) {
                    const chat = await window.Store.Chat.find(chatId);
                    if (chat) {
                        await window.Store.Cmd.archiveChat(chat, archive);
                        console.log(`[WUPE.archiveChat] ✅ ${archive ? '已归档' : '已取消归档'}`);
                        return { success: true };
                    }
                }
                
                return { success: false, error: 'Chat not found' };
                
            } catch (error) {
                console.error('[WUPE.archiveChat] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 置顶/取消置顶聊天
         * @param {string} chatId - 聊天ID
         * @param {boolean} pin - true=置顶, false=取消置顶
         * @returns {Promise<Object>} 操作结果
         */
        window.WUPE.pinChat = async function(chatId, pin = true) {
            console.log(`[WUPE.pinChat] ${pin ? '置顶' : '取消置顶'}: ${chatId}`);
            
            try {
                if (window.Store && window.Store.Cmd) {
                    const chat = await window.Store.Chat.find(chatId);
                    if (chat) {
                        await window.Store.Cmd.pinChat(chat, pin);
                        console.log(`[WUPE.pinChat] ✅ ${pin ? '已置顶' : '已取消置顶'}`);
                        return { success: true };
                    }
                }
                
                return { success: false, error: 'Chat not found' };
                
            } catch (error) {
                console.error('[WUPE.pinChat] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 清空聊天记录
         * @param {string} chatId - 聊天ID
         * @param {boolean} keepStarred - 是否保留星标消息
         * @returns {Promise<Object>} 操作结果
         */
        window.WUPE.clearChat = async function(chatId, keepStarred = false) {
            console.log(`[WUPE.clearChat] 清空聊天: ${chatId}`);
            
            try {
                if (window.Store && window.Store.Cmd) {
                    const chat = await window.Store.Chat.find(chatId);
                    if (chat) {
                        await window.Store.Cmd.clearChat(chat, keepStarred);
                        console.log('[WUPE.clearChat] ✅ 聊天已清空');
                        return { success: true };
                    }
                }
                
                return { success: false, error: 'Chat not found' };
                
            } catch (error) {
                console.error('[WUPE.clearChat] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 删除聊天
         * @param {string} chatId - 聊天ID
         * @returns {Promise<Object>} 操作结果
         */
        window.WUPE.deleteChat = async function(chatId) {
            console.log(`[WUPE.deleteChat] 删除聊天: ${chatId}`);
            
            try {
                if (window.Store && window.Store.Cmd) {
                    const chat = await window.Store.Chat.find(chatId);
                    if (chat) {
                        await window.Store.Cmd.deleteChat(chat);
                        console.log('[WUPE.deleteChat] ✅ 聊天已删除');
                        return { success: true };
                    }
                }
                
                return { success: false, error: 'Chat not found' };
                
            } catch (error) {
                console.error('[WUPE.deleteChat] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 屏蔽/取消屏蔽联系人
         * @param {string} contactId - 联系人ID
         * @param {boolean} block - true=屏蔽, false=取消屏蔽
         * @returns {Promise<Object>} 操作结果
         */
        window.WUPE.blockContact = async function(contactId, block = true) {
            console.log(`[WUPE.blockContact] ${block ? '屏蔽' : '取消屏蔽'}: ${contactId}`);
            
            try {
                if (window.Store && window.Store.Block) {
                    const contact = window.Store.Contact.get(contactId);
                    if (contact) {
                        if (block) {
                            await window.Store.Block.blockContact(contact);
                        } else {
                            await window.Store.Block.unblockContact(contact);
                        }
                        console.log(`[WUPE.blockContact] ✅ ${block ? '已屏蔽' : '已取消屏蔽'}`);
                        return { success: true };
                    }
                }
                
                return { success: false, error: 'Contact not found' };
                
            } catch (error) {
                console.error('[WUPE.blockContact] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 星标/取消星标消息
         * @param {string} msgId - 消息ID
         * @param {boolean} star - true=星标, false=取消星标
         * @returns {Promise<Object>} 操作结果
         */
        window.WUPE.starMessage = async function(msgId, star = true) {
            console.log(`[WUPE.starMessage] ${star ? '星标' : '取消星标'}: ${msgId}`);
            
            try {
                const msg = await this.chat.getMsg(msgId);
                if (msg && window.Store && window.Store.Cmd) {
                    await window.Store.Cmd.sendStarMsgs(msg.chat, [msg], star);
                    console.log(`[WUPE.starMessage] ✅ ${star ? '已星标' : '已取消星标'}`);
                    return { success: true };
                }
                
                return { success: false, error: 'Message not found' };
                
            } catch (error) {
                console.error('[WUPE.starMessage] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        
        // ============================================
        // 触发就绪事件
        // ============================================
            
        // 触发完整API就绪事件
        window.dispatchEvent(new CustomEvent('wupeCompleteReady', {
            detail: {
                timestamp: Date.now(),
                version: '1.0.0',
                completeness: '100%',
                newFeatures: [
                    'WUPE.wa.getChats (聊天列表别名)',
                    'WUPE.wa.getContactById (获取联系人)',
                    'WUPE.chat.sendTextMessage (发送文本)',
                    'WUPE.chat.sendMediaMessage (发送媒体)',
                    'WUPE.chat.markAsRead (标记已读)',
                    'WUPE.chat.markAsUnread (标记未读)',
                    'WUPE.MsgKey.fromString (从字符串创建密钥)',
                    'WUPE.sendMessage (发送消息)',
                    'WUPE.deleteMessage (删除消息)',
                    'WUPE.forwardMessage (转发消息)',
                    'WUPE.downloadMedia (下载媒体)',
                    'WUPE.getProfilePic (获取头像)',
                    'WUPE.muteChat (静音聊天)',
                    'WUPE.archiveChat (归档聊天)',
                    'WUPE.pinChat (置顶聊天)',
                    'WUPE.clearChat (清空聊天)',
                    'WUPE.deleteChat (删除聊天)',
                    'WUPE.blockContact (屏蔽联系人)',
                    'WUPE.starMessage (星标消息)'
                ]
            }
        }));
        
       
        
        // 标记完整API已就绪
        window.WUPE._completeAPILoaded = true;
        window.WUPE._loadedAPIs = window.WUPE._loadedAPIs || [];
        window.WUPE._loadedAPIs.push('complete');
        
        // 检查是否所有API都已加载
        if (window.WUPE._extendedAPILoaded && 
            window.WUPE._optionsAPILoaded && 
            window.WUPE._completeAPILoaded) {
            
            
            // 提供推荐配置（等所有API加载完成后）
            window.wupeRecommendedSetup = function() {
                
                try {
                    // 启用所有隐私保护
                    WUPE.priv.online(true);
                    WUPE.priv.visualizou(true);
                    WUPE.priv.viustatus(true);
                    
                    // 解除常用限制
                    WUPE.opcoes.liberaDeletarIlimitado(true);
                    WUPE.opcoes.liberaPins(true);
                    
                    // 启用便利功能
                    WUPE.opcoes.antiDelete(true);
                    
                } catch (error) {
                    console.error('❌ 配置应用失败:', error);
                }
            };
            
        }
    }
    
    // 启动初始化
    initCompleteAPI().catch(error => {
        console.error('[WUPE-Complete] ❌ 初始化失败:', error);
    });
    
})();


