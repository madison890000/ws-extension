/**
 * 群组命令消息监听器
 * 监听群组消息，检测并执行群组管理命令
 */

(function() {
    'use strict';

    class GroupCommandsMessageListener {
        constructor() {
            this.isListening = false;
            this.currentUserId = null;
            // 从 localStorage 加载自定义命令，或使用默认值
            this.loadCommands();
            // 自动加入群组链接功能
            this.processedInviteCodes = new Set();
        }

        /**
         * 加载命令配置
         */
        loadCommands() {
            this.commands = {
                [localStorage.getItem('comandoban') || 'ban']: 'remove',
                [localStorage.getItem('comandoadm') || 'adm']: 'promote',
                [localStorage.getItem('comandodeadm') || 'deadm']: 'demote',
                [localStorage.getItem('comandoinfo') || 'infog']: 'info',
                [localStorage.getItem('comandotagall') || 'tagall']: 'mentionAll'
            };
            console.log('[GroupCommands] 📋 已加载命令配置:', this.commands);
        }

        /**
         * 初始化监听器
         */
        async init() {
            try {
                console.log('[GroupCommands] 🎧 初始化消息监听器...');
                
                // 等待 WPP 就绪
                await this.waitForWPP();
                
                // 获取当前用户信息
                await this.getCurrentUserInfo();
                
                // 开始监听消息
                this.startListening();
                
                console.log('[GroupCommands] ✅ 消息监听器初始化完成');
                return true;
                
            } catch (error) {
                console.error('[GroupCommands] ❌ 初始化失败:', error);
                return false;
            }
        }

        /**
         * 等待 WPP 就绪
         */
        async waitForWPP() {
            return new Promise((resolve) => {
                const checkInterval = setInterval(() => {
                    if (window.WPP && window.WPP.whatsapp && window.WPP.ev) {
                        clearInterval(checkInterval);
                        console.log('[GroupCommands] ✅ WPP 已就绪');
                        resolve(true);
                    }
                }, 300);
            });
        }

        /**
         * 获取当前用户信息
         */
        async getCurrentUserInfo() {
            try {
                if (window.WPP?.whatsapp?.UserPrefs?.getMaybeMeLidUser) {
                    const lidUser = await window.WPP.whatsapp.UserPrefs.getMaybeMeLidUser();
                    if (lidUser) {
                        this.currentUserId = lidUser._serialized;
                        console.log('[GroupCommands] 👤 当前用户ID:', this.currentUserId);
                    }
                }
            } catch (error) {
                console.error('[GroupCommands] ❌ 获取用户信息失败:', error);
            }
        }

        /**
         * 开始监听消息
         */
        startListening() {
            if (this.isListening) return;

            console.log('[GroupCommands] 🔧 设置输入框监听器...');

            // 监听输入框的回车键和发送按钮
            this.setupInputListener();
            
            // 使用 MutationObserver 监听 DOM 变化，确保输入框存在时绑定事件
            this.setupMutationObserver();
            
            // 设置群组链接自动加入监听器
            this.setupAutoJoinListener();
                
            this.isListening = true;
            console.log('[GroupCommands] 🎧 输入框监听器设置完成');
        }

        /**
         * 设置输入框监听器
         */
        setupInputListener() {
            // 查找输入框
            const inputSelectors = [
                'div[contenteditable="true"][data-tab="10"]',
                'div[contenteditable="true"][data-tab="1"]',
                'footer div[contenteditable="true"]',
                '#main footer div[contenteditable="true"]'
            ];

            let inputBox = null;
            for (const selector of inputSelectors) {
                inputBox = document.querySelector(selector);
                if (inputBox) break;
            }

            if (!inputBox) {
                setTimeout(() => this.setupInputListener(), 2000);
                return;
            }

            // 避免重复绑定
            if (inputBox.dataset.groupCommandsBound) return;
            inputBox.dataset.groupCommandsBound = 'true';

            console.log('[GroupCommands] ✅ 找到输入框，绑定事件...');

            // 监听回车键
            inputBox.addEventListener('keydown', async (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    const text = inputBox.textContent?.trim() || inputBox.innerText?.trim();
                    console.log('[GroupCommands] ⌨️ 检测到回车，文本:', text);
                    
                    const commandInfo = this.parseCommand(text);
                    if (commandInfo) {
                        console.log('[GroupCommands] 🎯 检测到命令:', commandInfo);
                        e.preventDefault();
                        e.stopPropagation();
                        e.stopImmediatePropagation();
                        
                        // 先清空输入框（防止命令被发送）
                        await this.clearInputBox(inputBox);
                        
                        // 然后执行命令
                        await this.executeCommandFromInput(commandInfo);
                        
                        return false;
                    }
                    
                    // 检查是否需要添加姓名前缀 - 参考tagall模式
                    if (this.shouldAddNamePrefix(text)) {
                        console.log('[GroupCommands] 👤 检测到需要添加姓名前缀');
                        e.preventDefault();
                        e.stopPropagation();
                        e.stopImmediatePropagation();
                        
                        // 先清空输入框
                        await this.clearInputBox(inputBox);
                        
                        // 添加姓名前缀并发送
                        await this.addNamePrefixAndSend(text, inputBox);
                        
                        return false;
                    }
                }
            }, true);

            // 监听发送按钮点击
            this.setupSendButtonListener();
        }

        /**
         * 设置发送按钮监听器
         */
        setupSendButtonListener() {
            // 使用事件委托监听发送按钮
            document.addEventListener('click', async (e) => {
                const target = e.target;
                const sendButton = target.closest('button[data-tab="11"]') || 
                                   target.closest('span[data-icon="send"]')?.parentElement;
                
                if (sendButton) {
                    // 获取输入框文本
                    const inputBox = document.querySelector('div[contenteditable="true"][data-tab="10"]') ||
                                     document.querySelector('div[contenteditable="true"][data-tab="1"]') ||
                                     document.querySelector('footer div[contenteditable="true"]');
                    
                    if (inputBox) {
                        const text = inputBox.textContent?.trim() || inputBox.innerText?.trim();
                        console.log('[GroupCommands] 🖱️ 检测到发送按钮点击，文本:', text);
                        
                        const commandInfo = this.parseCommand(text);
                        if (commandInfo) {
                            console.log('[GroupCommands] 🎯 检测到命令:', commandInfo);
                            e.preventDefault();
                            e.stopPropagation();
                            e.stopImmediatePropagation();
                            
                            // 先清空输入框（防止命令被发送）
                            await this.clearInputBox(inputBox);
                            
                            // 然后执行命令
                            await this.executeCommandFromInput(commandInfo);
                            
                            return false;
                        }
                    }
                }
            }, true);

            console.log('[GroupCommands] ✅ 发送按钮监听器已设置');
        }

        /**
         * 清空输入框
         */
        async clearInputBox(inputBox) {
            try {
                console.log('[GroupCommands] 🧹 开始清空输入框...');
                
                // 方法1: 使用 WPP.chat.setInputText (WA-JS API)
                if (window.WPP?.chat?.setInputText) {
                    try {
                        await window.WPP.chat.setInputText('');
                        console.log('[GroupCommands] ✅ 使用 WPP.chat.setInputText 清空成功');
                        return;
                    } catch (e) {
                        console.log('[GroupCommands] WPP.chat.setInputText 失败:', e);
                    }
                }
                
                // 方法2: 使用 WAComposer.setComposerText (mainscript.js 中定义)
                if (window.WAComposer?.setComposerText) {
                    try {
                        window.WAComposer.setComposerText('');
                        console.log('[GroupCommands] ✅ 使用 WAComposer.setComposerText 清空成功');
                        return;
                    } catch (e) {
                        console.log('[GroupCommands] WAComposer.setComposerText 失败:', e);
                    }
                }
                
                // 方法3: 直接操作 DOM
                if (!inputBox) {
                    inputBox = document.querySelector('div[contenteditable="true"][data-tab="10"]') ||
                               document.querySelector('div[contenteditable="true"][data-tab="1"]') ||
                               document.querySelector('footer div[contenteditable="true"]');
                }
                
                if (inputBox) {
                    // 聚焦并选中所有
                    inputBox.focus();
                    document.execCommand('selectAll', false, null);
                    document.execCommand('delete', false, null);
                    
                    // 清空内容
                    inputBox.textContent = '';
                    inputBox.innerHTML = '';
                    
                    // 触发事件
                    inputBox.dispatchEvent(new Event('input', { bubbles: true }));
                    
                    console.log('[GroupCommands] ✅ 使用 DOM 操作清空');
                }
            } catch (error) {
                console.error('[GroupCommands] ❌ 清空输入框失败:', error);
            }
        }

        /**
         * 设置 MutationObserver 监听 DOM 变化
         */
        setupMutationObserver() {
            const observer = new MutationObserver((mutations) => {
                // 检查是否有新的输入框
                const inputBox = document.querySelector('div[contenteditable="true"][data-tab="10"]') ||
                                 document.querySelector('div[contenteditable="true"][data-tab="1"]');
                
                if (inputBox && !inputBox.dataset.groupCommandsBound) {
                    this.setupInputListener();
                }
            });

            observer.observe(document.body, {
                childList: true,
                subtree: true
            });

            console.log('[GroupCommands] ✅ MutationObserver 已设置');
        }

        /**
         * 从输入框执行命令
         */
        async executeCommandFromInput(commandInfo) {
            try {
                // 获取当前聊天ID
                const chatId = await this.getCurrentChatId();
                if (!chatId) {
                    console.error('[GroupCommands] ❌ 无法获取当前聊天ID');
                    return;
                }

                // 检查是否是群组
                if (!chatId.endsWith('@g.us')) {
                    console.log('[GroupCommands] ⏭️ 不是群组聊天，跳过');
                    this.showNotification('此命令只能在群组中使用', 'warning');
                    return;
                }

                console.log('[GroupCommands] ⚡ 执行命令:', commandInfo, '群组:', chatId);

                switch (commandInfo.action) {
                    case 'remove':
                        await this.executeRemove(chatId, commandInfo, null);
                        break;
                    case 'promote':
                        await this.executePromote(chatId, commandInfo, null);
                        break;
                    case 'demote':
                        await this.executeDemote(chatId, commandInfo, null);
                        break;
                    case 'info':
                        await this.executeInfo(chatId, null);
                        break;
                    case 'mentionAll':
                        await this.executeMentionAll(chatId, commandInfo, null);
                        break;
                }

            } catch (error) {
                console.error('[GroupCommands] ❌ 执行命令失败:', error);
                this.showNotification(`执行命令失败: ${error.message}`, 'error');
            }
        }

        /**
         * 获取当前聊天ID
         */
        async getCurrentChatId() {
            try {
                // 方法1: 使用 WPP API
                if (window.WPP?.chat?.getActiveChat) {
                    const activeChat = await window.WPP.chat.getActiveChat();
                    if (activeChat?.id?._serialized) {
                        return activeChat.id._serialized;
                    }
                }

                // 方法2: 从 URL 获取
                const url = window.location.href;
                const match = url.match(/\/([0-9]+@g\.us)/);
                if (match) {
                    return match[1];
                }

                // 方法3: 从 DOM 获取
                const chatHeader = document.querySelector('#main header');
                if (chatHeader) {
                    const chatId = chatHeader.getAttribute('data-id');
                    if (chatId) return chatId;
                }

                // 方法4: 使用 Store
                if (window.WPP?.whatsapp?.ChatStore) {
                    const activeChat = window.WPP.whatsapp.ChatStore.getActive();
                    if (activeChat?.id?._serialized) {
                        return activeChat.id._serialized;
                    }
                }

                return null;
            } catch (error) {
                console.error('[GroupCommands] ❌ 获取聊天ID失败:', error);
                return null;
            }
        }

        /**
         * 处理消息
         */
        async handleMessages(data) {
            try {
                if (!data.messages || !Array.isArray(data.messages)) return;

                for (const message of data.messages) {
                    await this.processMessage(message);
                }
            } catch (error) {
                console.error('[GroupCommands] ❌ 处理消息失败:', error);
            }
        }

        /**
         * 处理单个消息
         */
        async processMessage(message) {
            try {
                // 只处理群组消息
                if (!message.key?.remoteJid?.endsWith('@g.us')) return;
                
                // 跳过系统消息
                if (!message.message) return;
                
                // 获取消息文本
                const messageText = this.getMessageText(message);
                if (!messageText) return;

                console.log('[GroupCommands] 📝 收到群组消息:', messageText);

                // 检查是否是命令
                const commandInfo = this.parseCommand(messageText);
                if (!commandInfo) return;

                console.log('[GroupCommands] 🎯 检测到命令:', commandInfo);

                // 检查权限
                const hasPermission = await this.checkPermission(message);
                if (!hasPermission) {
                    console.log('[GroupCommands] ❌ 权限不足');
                    return;
                }

                // 执行命令
                await this.executeCommand(commandInfo, message);

            } catch (error) {
                console.error('[GroupCommands] ❌ 处理消息失败:', error);
            }
        }

        /**
         * 获取消息文本
         */
        getMessageText(message) {
            try {
                const msg = message.message;
                
                // 文本消息
                if (msg.conversation) {
                    return msg.conversation;
                }
                
                // 扩展文本消息
                if (msg.extendedTextMessage?.text) {
                    return msg.extendedTextMessage.text;
                }
                
                return null;
            } catch (error) {
                return null;
            }
        }

        /**
         * 解析命令
         * 支持格式: deadm @用户名, ban @用户名, adm @用户名, tagall 消息, infog 等
         */
        parseCommand(text) {
            try {
                const trimmedText = text.trim().toLowerCase();
                
                console.log('[GroupCommands] 🔍 解析命令:', trimmedText, '可用命令:', this.commands);
                
                // 检查每个命令
                for (const [cmd, action] of Object.entries(this.commands)) {
                    const cmdLower = cmd.toLowerCase();
                    
                    // 特殊处理 info 和 mentionAll (不需要@用户)
                    if (action === 'info' || action === 'mentionAll') {
                        if (trimmedText === cmdLower || trimmedText.startsWith(cmdLower + ' ')) {
                            console.log('[GroupCommands] ✅ 匹配到命令:', cmd, '->', action);
                            return {
                                command: cmd,
                                action: action,
                                targetUser: null,
                                fullText: text.trim()
                            };
                        }
                    } else {
                        // 匹配格式: 命令 + @用户 或 命令 + 空格 + @用户
                        // 使用 .+ 匹配任意字符（包括中文、emoji等）
                        const regex = new RegExp(`^${cmdLower}\\s*@(.+)$`, 'i');
                        const match = text.trim().match(regex);
                        
                        if (match) {
                            console.log('[GroupCommands] ✅ 匹配到命令:', cmd, '->', action, '目标:', match[1]);
                            return {
                                command: cmd,
                                action: action,
                                targetUser: match[1].trim(),
                                fullText: text.trim()
                            };
                        }
                    }
                }
                
                return null;
            } catch (error) {
                console.error('[GroupCommands] ❌ 解析命令失败:', error);
                return null;
            }
        }

        /**
         * 检查权限
         */
        async checkPermission(message) {
            try {
                const groupId = message.key.remoteJid;
                
                // 获取群组成员
                const participants = await window.WPP.group.getParticipants(groupId);
                if (!participants || participants.length === 0) return false;

                // 检查发送者是否是管理员
                const senderId = message.key.participant || message.key.remoteJid;
                const senderNumber = senderId.split('@')[0];
                
                // 查找发送者在群组中的角色
                const participant = participants.find(p => 
                    p.id._serialized.includes(senderNumber)
                );
                
                if (!participant) return false;
                
                // 检查是否是管理员或群主
                const isAdmin = participant.isAdmin || participant.isSuperAdmin;
                
                console.log('[GroupCommands] 🔐 权限检查:', {
                    senderId,
                    senderNumber,
                    isAdmin,
                    participant
                });
                
                return isAdmin;
                
            } catch (error) {
                console.error('[GroupCommands] ❌ 权限检查失败:', error);
                return false;
            }
        }

        /**
         * 执行命令
         */
        async executeCommand(commandInfo, message) {
            try {
                const groupId = message.key.remoteJid;
                
                console.log('[GroupCommands] ⚡ 执行命令:', commandInfo);

                switch (commandInfo.action) {
                    case 'remove':
                        await this.executeRemove(groupId, commandInfo, message);
                        break;
                    case 'promote':
                        await this.executePromote(groupId, commandInfo, message);
                        break;
                    case 'demote':
                        await this.executeDemote(groupId, commandInfo, message);
                        break;
                    case 'info':
                        await this.executeInfo(groupId, message);
                        break;
                    case 'mentionAll':
                        await this.executeMentionAll(groupId, commandInfo, message);
                        break;
                }

                // 删除命令消息（可选）
                const deleteCommands = localStorage.getItem('apagarcomando') === 'true';
                if (deleteCommands) {
                    await this.deleteMessage(message);
                }

            } catch (error) {
                console.error('[GroupCommands] ❌ 执行命令失败:', error);
            }
        }

        /**
         * 执行踢出命令
         */
        async executeRemove(groupId, commandInfo, message) {
            try {
                // 查找目标用户
                const targetUserId = await this.findUserByName(groupId, commandInfo.targetUser);
                if (!targetUserId) {
                    console.log('[GroupCommands] ❌ 未找到目标用户:', commandInfo.targetUser);
                    this.showNotification(`未找到用户: ${commandInfo.targetUser}`, 'warning');
                    return;
                }

                // 执行踢出
                await window.WPP.group.removeParticipants(groupId, [targetUserId]);
                
                console.log('[GroupCommands] ✅ 用户已被踢出:', targetUserId);
                this.showNotification(`已踢出用户: ${commandInfo.targetUser}`, 'success');

            } catch (error) {
                console.error('[GroupCommands] ❌ 踢出用户失败:', error);
                // 友好的错误提示
                let errorMsg = error.message;
                if (error.message.includes('not a group member')) {
                    errorMsg = `${commandInfo.targetUser} 不是群组成员`;
                } else if (error.message.includes('permission')) {
                    errorMsg = `没有权限踢出 ${commandInfo.targetUser}`;
                }
                this.showNotification(errorMsg, 'error');
            }
        }

        /**
         * 执行提升管理员命令
         */
        async executePromote(groupId, commandInfo, message) {
            try {
                const targetUserId = await this.findUserByName(groupId, commandInfo.targetUser);
                if (!targetUserId) {
                    console.log('[GroupCommands] ❌ 未找到目标用户:', commandInfo.targetUser);
                    this.showNotification(`未找到用户: ${commandInfo.targetUser}`, 'warning');
                    return;
                }

                await window.WPP.group.promoteParticipants(groupId, [targetUserId]);
                
                console.log('[GroupCommands] ✅ 用户已提升为管理员:', targetUserId);
                this.showNotification(`已提升 ${commandInfo.targetUser} 为管理员`, 'success');

            } catch (error) {
                console.error('[GroupCommands] ❌ 提升管理员失败:', error);
                // 友好的错误提示
                let errorMsg = error.message;
                if (error.message.includes('already a group admin')) {
                    errorMsg = `${commandInfo.targetUser} 已经是管理员了`;
                }
                this.showNotification(errorMsg, 'error');
            }
        }

        /**
         * 执行移除管理员命令
         */
        async executeDemote(groupId, commandInfo, message) {
            try {
                const targetUserId = await this.findUserByName(groupId, commandInfo.targetUser);
                if (!targetUserId) {
                    console.log('[GroupCommands] ❌ 未找到目标用户:', commandInfo.targetUser);
                    this.showNotification(`未找到用户: ${commandInfo.targetUser}`, 'warning');
                    return;
                }

                await window.WPP.group.demoteParticipants(groupId, [targetUserId]);
                
                console.log('[GroupCommands] ✅ 用户管理员权限已移除:', targetUserId);
                this.showNotification(`已移除 ${commandInfo.targetUser} 的管理员权限`, 'success');

            } catch (error) {
                console.error('[GroupCommands] ❌ 移除管理员失败:', error);
                // 友好的错误提示
                let errorMsg = error.message;
                if (error.message.includes('not a group admin')) {
                    errorMsg = `${commandInfo.targetUser} 不是管理员`;
                }
                this.showNotification(errorMsg, 'error');
            }
        }

        /**
         * 执行群组信息命令
         */
        async executeInfo(groupId, message) {
            try {
                // 使用 WPP.group.getParticipants 获取成员
                const participants = await window.WPP.group.getParticipants(groupId);
                if (!participants || participants.length === 0) {
                    console.log('[GroupCommands] ❌ 获取群组成员失败');
                    this.showNotification('获取群组成员失败', 'error');
                    return;
                }

                const admins = participants.filter(p => p.isAdmin || p.isSuperAdmin);
                const owner = participants.find(p => p.isSuperAdmin);
                
                // 尝试获取群组名称
                let groupName = '未知';
                let groupDesc = '无描述';
                try {
                    if (window.WPP?.whatsapp?.ChatStore) {
                        const chat = await window.WPP.whatsapp.ChatStore.get(groupId);
                        if (chat) {
                            groupName = chat.name || chat.formattedTitle || '未知';
                            groupDesc = chat.groupMetadata?.desc || '无描述';
                        }
                    }
                } catch (e) {
                    console.log('[GroupCommands] 获取群组名称失败:', e);
                }
                
                // 构建群组信息文本
                const infoText = `📋 *群组信息*

📛 *名称:* ${groupName}
📝 *描述:* ${groupDesc}
👥 *成员数:* ${participants.length}
👑 *管理员数:* ${admins.length}
🔑 *群主:* @${owner ? owner.id.user : '未知'}`;

                // 发送消息
                await window.WPP.chat.sendTextMessage(groupId, infoText, {
                    mentionedList: owner ? [owner.id._serialized] : []
                });
                
                console.log('[GroupCommands] ✅ 群组信息已发送');
                this.showNotification('群组信息已发送', 'success');

            } catch (error) {
                console.error('[GroupCommands] ❌ 获取群组信息失败:', error);
                this.showNotification(`获取群组信息失败: ${error.message}`, 'error');
            }
        }

        /**
         * 执行@所有人命令
         */
        async executeMentionAll(groupId, commandInfo, message) {
            try {
                // 使用 WPP.group.getParticipants 获取成员
                const participants = await window.WPP.group.getParticipants(groupId);
                if (!participants || participants.length === 0) {
                    console.log('[GroupCommands] ❌ 获取群组成员失败');
                    this.showNotification('获取群组成员失败', 'error');
                    return;
                }

                // 获取所有成员ID
                const mentionList = participants.map(p => p.id._serialized);
                
                // 获取命令后面的附加消息（支持自定义命令）
                const cmdLower = commandInfo.command.toLowerCase();
                const extraMessage = commandInfo.fullText.replace(new RegExp(`^${cmdLower}\\s*`, 'i'), '').trim();
                
                // 构建@所有人的文本（只显示用户输入的消息和@列表）
                let mentionText = '';
                
                // 如果有附加消息，先显示消息
                if (extraMessage) {
                    mentionText += extraMessage + '\n\n';
                }
                
                // 添加所有成员的@
                participants.forEach(p => {
                    mentionText += `@${p.id.user} `;
                });

                // 发送消息
                await window.WPP.chat.sendTextMessage(groupId, mentionText, {
                    mentionedList: mentionList
                });
                
                console.log('[GroupCommands] ✅ @所有人消息已发送，共@了', participants.length, '人');
                this.showNotification(`已@所有人 (${participants.length}人)`, 'success');

            } catch (error) {
                console.error('[GroupCommands] ❌ @所有人失败:', error);
                this.showNotification(`@所有人失败: ${error.message}`, 'error');
            }
        }

        /**
         * 根据用户名查找用户ID
         */
        async findUserByName(groupId, userName) {
            try {
                const participants = await window.WPP.group.getParticipants(groupId);
                if (!participants || participants.length === 0) {
                    console.log('[GroupCommands] ❌ 获取群组成员列表为空');
                    return null;
                }

                console.log('[GroupCommands] 🔍 搜索用户:', userName, '在', participants.length, '个成员中');
                
                // 打印所有成员信息用于调试
                participants.forEach((p, index) => {
                    const contact = p.contact || {};
                    console.log(`[GroupCommands] 成员${index + 1}:`, {
                        id: p.id?._serialized || p.id,
                        pushName: p.pushName,
                        name: p.name,
                        shortName: p.shortName,
                        verifiedName: p.verifiedName,
                        displayName: p.displayName,
                        formattedName: p.formattedName,
                        contactName: contact.name || contact.pushname || contact.formattedName
                    });
                });

                const userNameLower = userName.toLowerCase();
                
                // 查找匹配的参与者 - 扩展匹配范围
                const participant = participants.find(p => {
                    const contact = p.contact || {};
                    
                    // 收集所有可能的名称
                    const possibleNames = [
                        p.pushName,
                        p.name,
                        p.shortName,
                        p.verifiedName,
                        p.displayName,
                        p.formattedName,
                        contact.name,
                        contact.pushname,
                        contact.formattedName,
                        contact.shortName,
                        contact.verifiedName,
                        // 也尝试匹配电话号码
                        p.id?.user,
                        p.id?._serialized?.split('@')[0]
                    ].filter(Boolean); // 过滤掉空值
                    
                    // 检查是否有任何名称匹配
                    const matched = possibleNames.some(name => 
                        name.toLowerCase().includes(userNameLower)
                    );
                    
                    if (matched) {
                        console.log('[GroupCommands] ✅ 找到匹配用户:', possibleNames[0], '-> ID:', p.id?._serialized);
                    }
                    
                    return matched;
                });

                return participant ? (participant.id._serialized || participant.id) : null;

            } catch (error) {
                console.error('[GroupCommands] ❌ 查找用户失败:', error);
                return null;
            }
        }

        /**
         * 显示通知
         */
        showNotification(message, type = 'info') {
            try {
                if (typeof toastr !== 'undefined') {
                    toastr[type](message);
                } else {
                    console.log(`[GroupCommands] [${type.toUpperCase()}] ${message}`);
                }
            } catch (error) {
                console.log(`[GroupCommands] [${type.toUpperCase()}] ${message}`);
            }
        }

        /**
         * 删除消息
         */
        async deleteMessage(message) {
            try {
                await window.WPP.chat.deleteMessage(message.key.remoteJid, [message.key.id]);
            } catch (error) {
                console.error('[GroupCommands] ❌ 删除消息失败:', error);
            }
        }

        /**
         * 设置群组链接自动加入监听器
         */
        setupAutoJoinListener() {
            console.log('[GroupCommands] 🔗 设置群组链接自动加入监听器...');
            
            // 等待聊天容器加载完成
            this.waitForChatContainer().then(chatContainer => {
                // 监听 DOM 变化，检测新消息中的群组链接
                const observer = new MutationObserver((mutations) => {
                    // 检查是否启用了自动加入功能
                    const autoJoinEnabled = localStorage.getItem('entralinksgrupos') === 'true';
                    if (!autoJoinEnabled) return;
                    
                    mutations.forEach(mutation => {
                        mutation.addedNodes.forEach(node => {
                            if (node.nodeType === 1) { // Element node
                                // 检查新添加的节点中是否包含群组链接
                                const text = node.textContent || node.innerText || '';
                                
                                if (text.includes('chat.whatsapp.com/')) {
                                    console.log('[GroupCommands] 🔗 检测到群组链接');
                                    this.extractAndJoinGroupLinks(text);
                                }
                            }
                        });
                    });
                });
                
                observer.observe(chatContainer, {
                    childList: true,
                    subtree: true
                });
                console.log('[GroupCommands] ✅ 群组链接监听器已设置');
                
                // 定时检查现有消息中的群组链接
                setInterval(() => {
                    const autoJoinEnabled = localStorage.getItem('entralinksgrupos') === 'true';
                    if (!autoJoinEnabled) return;
                    
                    this.checkExistingMessagesForLinks();
                }, 5000);
            }).catch(error => {
                console.error('[GroupCommands] ❌ 设置群组链接监听器失败:', error);
            });
        }

        /**
         * 等待聊天容器加载完成
         */
        async waitForChatContainer() {
            return new Promise((resolve) => {
                // 先检查是否已经存在
                const existingContainer = document.querySelector('#main');
                if (existingContainer) {
                    resolve(existingContainer);
                    return;
                }
                
                // 使用 MutationObserver 等待容器出现
                const observer = new MutationObserver((mutations, obs) => {
                    const chatContainer = document.querySelector('#main');
                    if (chatContainer) {
                        obs.disconnect();
                        resolve(chatContainer);
                    }
                });
                
                observer.observe(document.body, {
                    childList: true,
                    subtree: true
                });
                
                // 设置超时（30秒）
                setTimeout(() => {
                    observer.disconnect();
                    // 如果超时仍未找到，尝试再次查找
                    const chatContainer = document.querySelector('#main');
                    if (chatContainer) {
                        resolve(chatContainer);
                    } else {
                        console.warn('[GroupCommands] ⚠️ 等待聊天容器超时，将在后台继续尝试');
                        // 继续尝试
                        setTimeout(() => {
                            const retryContainer = document.querySelector('#main');
                            if (retryContainer) {
                                resolve(retryContainer);
                            }
                        }, 5000);
                    }
                }, 30000);
            });
        }

        /**
         * 检查现有消息中的群组链接
         */
        checkExistingMessagesForLinks() {
            try {
                // 查找所有消息气泡
                const messages = document.querySelectorAll('[data-id]');
                
                messages.forEach(msg => {
                    // 获取消息文本
                    const textElements = msg.querySelectorAll('span.selectable-text');
                    
                    textElements.forEach(el => {
                        const text = el.textContent || el.innerText;
                        
                        if (text && text.includes('chat.whatsapp.com/')) {
                            this.extractAndJoinGroupLinks(text);
                        }
                    });
                });
            } catch (error) {
                console.error('[GroupCommands] ❌ 检查现有消息失败:', error);
            }
        }

        /**
         * 提取并加入群组链接
         */
        extractAndJoinGroupLinks(text) {
            const regex = /(?:https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9]{22})/g;
            let match;
            
            while ((match = regex.exec(text)) !== null) {
                const inviteCode = match[1];
                
                // 检查是否已处理过
                if (this.processedInviteCodes.has(inviteCode)) {
                    console.log('[GroupCommands] ⏭️ 邀请码已处理过:', inviteCode);
                    continue;
                }
                
                // 标记为已处理
                this.processedInviteCodes.add(inviteCode);
                
                // 加入群组
                this.autoJoinGroup(inviteCode);
            }
        }

        /**
         * 自动加入群组
         */
        async autoJoinGroup(inviteCode) {
            console.log('[GroupCommands] 🔗 准备自动加入群组:', inviteCode);
            
            try {
                let result = null;
                let method = '';
                
                // 尝试多种方法加入群组
                // 方法1: WPPBridgeClient.joinGroup (推荐，跨上下文)
                if (window.WPPBridgeClient && window.WPPBridgeClient.joinGroup) {
                    method = 'WPPBridgeClient.joinGroup';
                    console.log('[GroupCommands] 使用方法:', method);
                    result = await window.WPPBridgeClient.joinGroup(inviteCode);
                }
                // 方法2: WUPE.group.joinViaLink
                else if (window.WUPE && window.WUPE.group && window.WUPE.group.joinViaLink) {
                    method = 'WUPE.group.joinViaLink';
                    console.log('[GroupCommands] 使用方法:', method);
                    result = await window.WUPE.group.joinViaLink(inviteCode);
                }
                // 方法3: WPP.group.join
                else if (window.WPP && window.WPP.group && window.WPP.group.join) {
                    method = 'WPP.group.join';
                    console.log('[GroupCommands] 使用方法:', method);
                    result = await window.WPP.group.join(inviteCode);
                }
                // 方法4: Store.GroupInvite
                else if (window.Store && window.Store.GroupInvite) {
                    method = 'Store.GroupInvite.sendJoinGroupViaInvite';
                    console.log('[GroupCommands] 使用方法:', method);
                    result = await window.Store.GroupInvite.sendJoinGroupViaInvite(inviteCode);
                }
                else {
                    throw new Error('没有可用的加入群组 API');
                }
                
                console.log('[GroupCommands] ✅ 成功自动加入群组:', result);
                this.showNotification('已自动加入群组', 'success');
                
                // 记录历史
                this.recordAutoJoinHistory(inviteCode);
                
            } catch (error) {
                console.error('[GroupCommands] ❌ 自动加入群组失败:', error);
                
                // 从已处理列表移除，允许重试
                this.processedInviteCodes.delete(inviteCode);
                
                // 显示错误通知
                this.showNotification(`自动加入群组失败: ${error.message}`, 'error');
            }
        }

        /**
         * 记录自动加入历史
         */
        recordAutoJoinHistory(inviteCode) {
            try {
                const history = JSON.parse(localStorage.getItem('autoJoinHistory') || '[]');
                
                history.push({
                    inviteCode,
                    timestamp: Date.now(),
                    date: new Date().toISOString()
                });
                
                // 只保留最近50条
                if (history.length > 50) {
                    history.splice(0, history.length - 50);
                }
                
                localStorage.setItem('autoJoinHistory', JSON.stringify(history));
                
            } catch (error) {
                console.warn('[GroupCommands] ⚠️ 记录历史失败:', error);
            }
        }

        /**
         * 检查是否需要添加姓名前缀 - 参考tagall命令模式
         */
        shouldAddNamePrefix(text) {
            console.log('[GroupCommands] 🔍 检查是否需要添加姓名前缀:', text);
            
            if (!text || !text.trim()) {
                console.log('[GroupCommands] ❌ 文本为空');
                return false;
            }
            
            // 检查姓名功能是否启用
            const nameFeatureEnabled = localStorage.getItem('showNameInMessage') === 'true';
            console.log('[GroupCommands] 🔍 姓名功能启用状态:', nameFeatureEnabled);
            if (!nameFeatureEnabled) {
                console.log('[GroupCommands] ❌ 姓名功能未启用');
                return false;
            }
            
            // 检查是否设置了姓名 - 使用正确的localStorage键
            const nameFromStorage = localStorage.getItem('showNameInMessage_customName') || localStorage.getItem('meu_nome');
            console.log('[GroupCommands] 🔍 最终获取的姓名:', nameFromStorage);
            if (!nameFromStorage || !nameFromStorage.trim()) {
                console.log('[GroupCommands] ❌ 姓名未设置');
                console.log('[GroupCommands] 💡 提示：使用 setCustomName("你的名字") 设置姓名');
                return false;
            }
            
            // 检查是否已经包含姓名前缀（避免重复添加）
            const namePrefix = `${nameFromStorage.trim()}:`;
            if (text.startsWith(namePrefix)) {
                console.log('[GroupCommands] ❌ 已包含姓名前缀');
                return false;
            }
            
            console.log('[GroupCommands] ✅ 需要添加姓名前缀:', nameFromStorage);
            return true;
        }

        /**
         * 添加姓名前缀并发送消息 - 参考tagall执行模式
         */
        async addNamePrefixAndSend(originalText, inputBox) {
            try {
                console.log('[GroupCommands] 🎯 开始添加姓名前缀并发送');
                
                const nameFromStorage = localStorage.getItem('showNameInMessage_customName') || localStorage.getItem('meu_nome');
                if (!nameFromStorage || !nameFromStorage.trim()) {
                    console.error('[GroupCommands] ❌ 姓名未设置');
                    return;
                }

                // 构建带姓名前缀的消息 - 移除星号格式
                const namePrefix = `${nameFromStorage.trim()}:\n\n`;
                const finalMessage = namePrefix + originalText;
                
                console.log('[GroupCommands] 📝 原文:', originalText);
                console.log('[GroupCommands] 📝 处理后:', finalMessage);

                // 设置新内容到输入框
                inputBox.focus();
                
                // 使用多种方法确保内容正确设置
                inputBox.textContent = finalMessage;
                inputBox.innerHTML = finalMessage.replace(/\n/g, '<br>');
                
                // 使用 execCommand 作为备用
                try {
                    document.execCommand('insertText', false, finalMessage);
                } catch (e) {
                    console.log('[GroupCommands] 📝 execCommand 方法不可用，使用DOM方法');
                }
                
                // 触发输入事件
                inputBox.dispatchEvent(new Event('input', { bubbles: true }));
                inputBox.dispatchEvent(new Event('change', { bubbles: true }));
                
                // 等待内容更新
                await new Promise(resolve => setTimeout(resolve, 100));
                
                // 触发发送 - 参考tagall的发送方式
                const sendBtn = document.querySelector('[data-testid="send"]') ||
                               document.querySelector('span[data-icon="send"]')?.closest('button') ||
                               document.querySelector('button[data-tab="11"]');
                
                if (sendBtn) {
                    console.log('[GroupCommands] 🚀 触发发送按钮');
                    sendBtn.click();
                } else {
                    console.error('[GroupCommands] ❌ 找不到发送按钮');
                    
                    // 备用方案：模拟回车键
                    console.log('[GroupCommands] 🔄 尝试模拟回车键发送');
                    const enterEvent = new KeyboardEvent('keydown', {
                        key: 'Enter',
                        code: 'Enter',
                        which: 13,
                        keyCode: 13,
                        bubbles: true
                    });
                    inputBox.dispatchEvent(enterEvent);
                }

                console.log('[GroupCommands] ✅ 姓名前缀添加并发送完成');
                
            } catch (error) {
                console.error('[GroupCommands] ❌ 添加姓名前缀并发送失败:', error);
            }
        }
    }

    // 创建全局实例
    window.GroupCommandsMessageListener = GroupCommandsMessageListener;

    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', async () => {
            const listener = new GroupCommandsMessageListener();
            await listener.init();
        });
    } else {
        setTimeout(async () => {
            const listener = new GroupCommandsMessageListener();
            await listener.init();
        }, 2000);
    }

})();
