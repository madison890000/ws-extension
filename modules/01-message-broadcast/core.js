/**
 * 01-message-broadcast - 消息群发模块
 * 核心业务逻辑
 */

(function(window) {
    'use strict';

    window.MessageBroadcastCore = {
        // 发送状态
        isSending: false,
        isPaused: false,
        currentProgress: 0,
        totalRecipients: 0,
        successCount: 0,
        failedCount: 0,
        
        // 当前发送的配置
        currentConfig: null,
        currentRecipients: [],
        currentIndex: 0,
        
        // 定时器
        sendTimers: [],
        stateTimers: {},
        
        // 发送结果记录（记录每个收件人的发送状态）
        sendResults: [],

        /**
         * 初始化模块
         */
        init: function() {
            
            // 检查是否有中断的发送任务
            const savedState = MessageBroadcastStorage.getSendingState();
            if (savedState && savedState.isPending) {
                this.promptResumeSending(savedState);
            }
        },

        /**
         * 提示恢复发送
         * @param {Object} state - 保存的状态
         */
        promptResumeSending: function(state) {
            Swal.fire({
                title: getMessageBroadcastText('resumeSending'),
                text: getMessageBroadcastText('resumeSendingText'),
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: getMessageBroadcastText('resume'),
                cancelButtonText: getMessageBroadcastText('cancel')
            }).then((result) => {
                if (result.isConfirmed) {
                    this.resumeSending(state);
                } else {
                    MessageBroadcastStorage.clearSendingState();
                }
            });
        },

        /**
         * 开始发送消息
         * @param {Object} config - 发送配置
         * 
         * 🚀 发送引擎: WA-JS (统一)
         * 通过 window.callWaJsApi 调用 WPP API
         */
        startSending: async function(config) {
            // 验证配置
            if (!this.validateConfig(config)) {
                return false;
            }

            // 检查是否正在发送
            if (this.isSending) {
                toastr.warning(getMessageBroadcastText('alreadySending'));
                return false;
            }

            try {
                // 确保config有sendMethod字段（如果没有，默认为bulk_send）
                if (!config.sendMethod) {
                    config.sendMethod = 'bulk_send';
                }
                
                console.log('[MessageBroadcast] ========================================');
                console.log('[MessageBroadcast] 🚀 开始群发消息');
                console.log('[MessageBroadcast] 📊 收件人数量:', config.recipients.length);
                console.log('[MessageBroadcast] 🔧 发送引擎: WA-JS (统一)');
                console.log('[MessageBroadcast] 💬 消息类型:', config.file ? '文件消息' : '文本消息');
                console.log('[MessageBroadcast] 📤 发送方式:', config.sendMethod);
                console.log('[MessageBroadcast] ========================================');
                
                // 初始化发送状态
                this.isSending = true;
                this.isPaused = false;
                this.currentProgress = 0;
                this.successCount = 0;
                this.failedCount = 0;
                this.currentConfig = config;
                this.currentRecipients = config.recipients;
                this.totalRecipients = config.recipients.length;
                this.currentIndex = 0;
                this.sendResults = []; // 清空上次发送记录

                // 保存发送状态
                this.saveSendingState();

                // 触发发送开始事件
                this.triggerEvent('sendingStarted', {
                    totalRecipients: this.totalRecipients,
                    config: config
                });

                // 开始逐个发送
                await this.sendNextMessage();

                return true;
            } catch (error) {
                console.error('[MessageBroadcast] Error starting send:', error);
                this.stopSending();
                return false;
            }
        },

        /**
         * 发送下一条消息
         */
        sendNextMessage: async function() {
            // 检查是否应该停止
            if (!this.isSending || this.isPaused) {
                return;
            }

            // 检查是否已完成
            if (this.currentIndex >= this.currentRecipients.length) {
                this.completeSending();
                return;
            }

            const recipient = this.currentRecipients[this.currentIndex];
            const config = this.currentConfig;

            try {
                // 发送消息前的状态显示
                if (this.stateTimers[recipient.id]) {
                    clearInterval(this.stateTimers[recipient.id]);
                }

                // 显示"正在输入"状态
                this.showTypingState(recipient.id, config);

                // 计算延迟时间
                const delay = this.calculateDelay(config);
                
                console.log('[MessageBroadcast] ⏰ 准备发送消息 ' + (this.currentIndex + 1) + '/' + this.totalRecipients);
                console.log('[MessageBroadcast] 📋 收件人: ' + recipient.name + ' (' + recipient.id + ')');
                console.log('[MessageBroadcast] ⏱️ 延迟时间: ' + (delay / 1000).toFixed(1) + ' 秒');
                console.log('[MessageBroadcast] ⏳ 预计发送时间: ' + new Date(Date.now() + delay).toLocaleTimeString());

                // 触发正在发送事件，更新UI显示当前收件人
                this.triggerEvent('messageSending', {
                    recipient: recipient,
                    index: this.currentIndex,
                    total: this.totalRecipients,
                    message: config.message
                });

                // 设置延迟发送
                const timer = setTimeout(async () => {
                    // 🔧 在发送前再次检查暂停/停止状态
                    if (!this.isSending) {
                        console.log('[MessageBroadcast] ⏹️ 发送已停止，跳过当前消息');
                        return;
                    }
                    if (this.isPaused) {
                        console.log('[MessageBroadcast] ⏸️ 发送已暂停，等待恢复...');
                        // 不发送，等待恢复时重新调用sendNextMessage
                        return;
                    }
                    
                    console.log('[MessageBroadcast] 🚀 开始发送 (延迟已结束)...');
                    try {
                        // 替换消息中的变量
                        const message = this.replaceVariables(config.message, recipient);

                        // 发送消息（新版逻辑：成功返回true，失败抛出异常）
                        await this.sendMessage(recipient.id, message, config);

                        // ✅ 发送成功
                        this.successCount++;
                        
                        // 🤖 如果启用了聊天机器人流程，为该联系人激活流程
                        if (config.funnelEnabled && config.funnelData) {
                            this.activateChatbotFlowForRecipient(recipient.id, config.funnelData);
                        }
                        
                        // 记录发送成功
                        this.sendResults.push({
                            id: recipient.id,
                            name: recipient.name || recipient.id,
                            number: recipient.id.replace(/@c\.us$/, ''),
                            status: 'success',
                            funnelActivated: config.funnelEnabled || false,
                            timestamp: Date.now()
                        });
                        
                        this.triggerEvent('messageSent', {
                            recipient: recipient,
                            index: this.currentIndex,
                            total: this.totalRecipients
                        });
                        
                        console.log(`[MessageBroadcast] ✅ 成功 ${this.currentIndex + 1}/${this.totalRecipients}`);

                    } catch (error) {
                        // ❌ 发送失败（新版逻辑：直接捕获异常）
                        console.error('[MessageBroadcast] ❌ 发送失败:', error.message);
                        this.failedCount++;
                        
                        // 记录发送失败
                        this.sendResults.push({
                            id: recipient.id,
                            name: recipient.name || recipient.id,
                            number: recipient.id.replace(/@c\.us$/, ''),
                            status: 'failed',
                            error: error.message,
                            timestamp: Date.now()
                        });
                        
                        this.triggerEvent('messageFailed', {
                            recipient: recipient,
                            index: this.currentIndex,
                            total: this.totalRecipients,
                            error: error.message
                        });
                    } finally {
                        // 无论成功失败，都要执行这些步骤
                        
                        // 清除状态显示
                        this.clearTypingState(recipient.id);

                        // 更新进度
                        this.currentIndex++;
                        this.currentProgress = Math.round((this.currentIndex / this.totalRecipients) * 100);

                        // 触发进度更新事件
                        this.triggerEvent('progressUpdated', {
                            progress: this.currentProgress,
                            current: this.currentIndex,
                            total: this.totalRecipients,
                            success: this.successCount,
                            failed: this.failedCount
                        });

                        // 保存当前状态
                        this.saveSendingState();

                        // 继续发送下一条
                        this.sendNextMessage();
                    }
                }, delay);

                this.sendTimers.push(timer);

            } catch (error) {
                console.error('[MessageBroadcast] Error in sendNextMessage:', error);
                this.currentIndex++;
                this.sendNextMessage();
            }
        },

        /**
         * 发送单条消息（统一使用 WA-JS 引擎）
         *
         * 🚀 发送引擎: 多层降级策略（参考快捷消息）
         * - 优先使用 WPPBridgeClient（最快最稳定）
         * - 降级到 ReplySender
         * - 最后降级到 WAComposer
         *
         * @param {string} recipientId - 收件人ID
         * @param {string} message - 消息内容
         * @param {Object} config - 配置
         * @returns {Promise<boolean>} 是否成功
         */
        sendMessage: async function(recipientId, message, config) {
            try {
                console.log('[MessageBroadcast] ----------------------------------------');
                console.log('[MessageBroadcast] 🚀 发送引擎: 多层降级策略');
                console.log('[MessageBroadcast] 📬 收件人:', recipientId);
                console.log('[MessageBroadcast] 💬 消息:', message ? message.substring(0, 50) + (message.length > 50 ? '...' : '') : '(无文本)');
                console.log('[MessageBroadcast] 📎 附件:', config?.file ? `是 (${config.fileType})` : '否');

                // 判断消息类型
                if (config && config.file) {
                    // 发送多媒体消息 - 使用 WPPBridgeClient（解决上下文隔离问题）
                    console.log('[MessageBroadcast] 📎 发送文件消息，类型:', config.fileType);

                    // 检查 WPPBridgeClient 是否可用
                    if (!window.WPPBridgeClient) {
                        throw new Error('WPPBridgeClient 未加载，文件发送需要桥接支持');
                    }

                    // 确保 WPPBridgeClient 已初始化
                    if (!window.WPPBridgeClient.isReady) {
                        console.log('[MessageBroadcast] ⏳ 等待 WPPBridgeClient 初始化...');
                        await window.WPPBridgeClient.init();
                    }

                    const result = await window.WPPBridgeClient.sendFileMessage(
                        recipientId,
                        config.file,
                        {
                            type: config.fileType || 'document',
                            caption: message || '',  // 文本作为图片说明
                            filename: config.filename || config.file.name || 'file'
                        }
                    );

                    console.log('[MessageBroadcast] ✅ 文件消息发送成功!', result.messageId);

                    // 记录到Analytics - 使用配置中的发送方式
                    this.recordToAnalytics(recipientId, config.fileType || 'document', config.sendMethod || 'bulk_send', config.scheduled || false);

                    return true;

                } else {
                    // 发送文本消息 - 使用多层降级策略（参考快捷消息）
                    console.log('[MessageBroadcast] 📤 发送文本消息');
                    
                    // 🔔 处理@所有群成员功能
                    let mentionedList = [];
                    let finalMessage = message;
                    
                    // 🎲 处理消息变体 (Spintax)
                    // 语法: {选项1|选项2|选项3} - 每次发送随机选择一个选项
                    if (finalMessage && /{[^{}]+\|[^{}]+}/.test(finalMessage)) {
                        console.log('[MessageBroadcast] 🎲 检测到消息变体，处理 Spintax...');
                        finalMessage = this.processSpintax(finalMessage);
                        console.log('[MessageBroadcast] 🎲 变体处理后:', finalMessage.substring(0, 50) + (finalMessage.length > 50 ? '...' : ''));
                    }
                    
                    if (config && config.mentionAll && recipientId.includes('@g.us')) {
                        console.log('[MessageBroadcast] 📢 启用@所有群成员功能');
                        try {
                            // 获取群成员列表
                            const participants = await this.getGroupParticipants(recipientId);
                            if (participants && participants.length > 0) {
                                console.log('[MessageBroadcast] 👥 获取到', participants.length, '个群成员');
                                
                                // 🔧 兼容不同的数据结构
                                // WPP.group.getParticipants 返回: {id: {_serialized, user}, ...}
                                // WPPBridgeClient 返回: {id: "xxx@c.us", number: "xxx", ...}
                                mentionedList = participants.map(p => {
                                    if (typeof p.id === 'object' && p.id._serialized) {
                                        return p.id._serialized;
                                    } else if (typeof p.id === 'string') {
                                        return p.id;
                                    } else if (p.number) {
                                        return p.number + '@c.us';
                                    }
                                    return null;
                                }).filter(id => id !== null);
                                
                                console.log('[MessageBroadcast] 📋 mentionedList:', mentionedList.length, '人');
                                
                                // 在消息末尾添加@所有人的文本
                                let mentionText = '\n\n';
                                participants.forEach(p => {
                                    let userId = '';
                                    if (typeof p.id === 'object' && p.id.user) {
                                        userId = p.id.user;
                                    } else if (typeof p.id === 'string') {
                                        userId = p.id.split('@')[0];
                                    } else if (p.number) {
                                        userId = p.number;
                                    }
                                    if (userId) {
                                        mentionText += `@${userId} `;
                                    }
                                });
                                finalMessage = message + mentionText.trimEnd();
                            } else {
                                console.warn('[MessageBroadcast] ⚠️ 无法获取群成员，将发送普通消息');
                            }
                        } catch (mentionError) {
                            console.warn('[MessageBroadcast] ⚠️ 获取群成员失败:', mentionError.message);
                            // 继续发送普通消息
                        }
                    }

                    // 策略1: 优先使用 WPPBridgeClient（解决上下文隔离问题）
                    if (window.WPPBridgeClient) {
                        console.log('[MessageBroadcast] 🚀 使用 WPPBridgeClient.sendTextMessage 直接发送');

                        try {
                            const sendOptions = mentionedList.length > 0 ? { mentionedList } : {};
                            const result = await window.WPPBridgeClient.sendTextMessage(recipientId, finalMessage, sendOptions);
                            console.log('[MessageBroadcast] ✅ WPPBridgeClient 发送成功:', result);

                            // 记录到Analytics
                            this.recordToAnalytics(recipientId, 'texto', config.sendMethod || 'bulk_send', config.scheduled || false);

                            return true;
                        } catch (bridgeError) {
                            console.warn('[MessageBroadcast] ⚠️ WPPBridgeClient 发送失败，尝试降级:', bridgeError);
                            // 继续尝试下一个策略
                        }
                    }

                    // 策略2: 使用 SimpleSendEngine（页面上下文发送引擎，避免递归问题）
                    console.log('[MessageBroadcast] 🔍 检查 SimpleSendEngine 可用性:', {
                        globalSendEngine: !!window.globalSendEngine,
                        SimpleSendEngine: !!window.SimpleSendEngine,
                        type: typeof window.globalSendEngine
                    });
                    
                    if (window.globalSendEngine || window.SimpleSendEngine) {
                        console.log('[MessageBroadcast] 🚀 使用 SimpleSendEngine 直接发送');

                        try {
                            // 如果全局实例不存在，创建一个新的
                            if (!window.globalSendEngine && window.SimpleSendEngine) {
                                console.log('[MessageBroadcast] 🔧 创建新的 SimpleSendEngine 实例');
                                window.globalSendEngine = new window.SimpleSendEngine();
                            }
                            
                            // 确保发送引擎已初始化
                            if (!window.globalSendEngine.isReady) {
                                await window.globalSendEngine.init();
                            }
                            
                            const result = await window.globalSendEngine.sendTextMessage(recipientId, finalMessage, {
                                waitForAck: true,
                                mentionedList: mentionedList  // 🔔 支持@所有群成员
                            });

                            if (result.success) {
                                console.log('[MessageBroadcast] ✅ SimpleSendEngine 发送成功');
                                // 记录到Analytics
                                this.recordToAnalytics(recipientId, 'texto', config.sendMethod || 'bulk_send', config.scheduled || false);
                                return true;
                            } else {
                                throw new Error(result.error || 'SimpleSendEngine 发送失败');
                            }
                        } catch (engineError) {
                            console.warn('[MessageBroadcast] ⚠️ SimpleSendEngine 发送失败，尝试降级:', engineError);
                            // 继续尝试下一个策略
                        }
                    }

                    // 策略3: 降级到 ReplySender（自动回复模块使用的发送器）
                    if (window.ReplySender) {
                        console.log('[MessageBroadcast] 🚀 使用 ReplySender 直接发送');

                        try {
                            const sender = new window.ReplySender();
                            await sender.send({
                                chatId: recipientId,
                                text: finalMessage,
                                quoteMessageId: null,
                                mentions: mentionedList,  // 🔔 支持@所有群成员
                                simulateTyping: false  // 不模拟输入（快速发送）
                            });

                            console.log('[MessageBroadcast] ✅ ReplySender 发送成功');

                            // 记录到Analytics
                            this.recordToAnalytics(recipientId, 'texto', config.sendMethod || 'bulk_send', config.scheduled || false);

                            return true;
                        } catch (replyError) {
                            console.warn('[MessageBroadcast] ⚠️ ReplySender 发送失败，尝试降级:', replyError);
                            // 继续尝试下一个策略
                        }
                    }

                    // 策略4: 降级到 WAComposer（填充输入框 + 点击发送）
                    if (window.WAComposer && window.WAComposer.sendViaNativeComposer) {
                        console.log('[MessageBroadcast] ⚠️ 降级使用 WAComposer（填充输入框）');

                        try {
                            // 首先确保打开了正确的聊天窗口
                            if (window.WPP?.chat?.openChat) {
                                console.log('[MessageBroadcast] 🔄 确保聊天窗口已打开:', recipientId);
                                await window.WPP.chat.openChat(recipientId);
                                // 等待聊天窗口加载
                                await new Promise(resolve => setTimeout(resolve, 500));
                            }

                            // 注意：WAComposer 不支持 mentions，但仍使用包含@文本的消息
                            const result = await window.WAComposer.sendViaNativeComposer(finalMessage);
                            if (result.ok) {
                                console.log('[MessageBroadcast] ✅ WAComposer 发送成功（不支持真正的@功能）');

                                // 记录到Analytics
                                this.recordToAnalytics(recipientId, 'texto', config.sendMethod || 'bulk_send', config.scheduled || false);

                                return true;
                            } else {
                                throw new Error(result.reason || 'WAComposer 发送失败');
                            }
                        } catch (composerError) {
                            console.warn('[MessageBroadcast] ⚠️ WAComposer 发送失败:', composerError.message);
                            throw composerError;
                        }
                    }

                    // 策略5: 最后的备用策略 - 直接使用 Store API
                    if (window.Store?.addAndSendMsgToChat && window.Store?.Chat) {
                        console.log('[MessageBroadcast] 🆘 最后备用策略：直接使用 Store API');

                        try {
                            const chat = await window.Store.Chat.find(recipientId);
                            if (chat) {
                                const msgData = {
                                    body: finalMessage,  // 使用包含@文本的消息
                                    type: 'chat',
                                    t: Math.floor(Date.now() / 1000),
                                    self: 'out',
                                    isNewMsg: true,
                                    local: true,
                                    ack: 0,
                                    mentionedJidList: mentionedList  // 🔔 支持@所有群成员
                                };
                                
                                await window.Store.addAndSendMsgToChat(chat, msgData);
                                console.log('[MessageBroadcast] ✅ Store API 发送成功');

                                // 记录到Analytics
                                this.recordToAnalytics(recipientId, 'texto', config.sendMethod || 'bulk_send', config.scheduled || false);

                                return true;
                            } else {
                                throw new Error('找不到聊天对象');
                            }
                        } catch (storeError) {
                            console.warn('[MessageBroadcast] ⚠️ Store API 发送失败:', storeError.message);
                            // 继续到最终错误
                        }
                    }

                    // 所有策略都失败
                    throw new Error('所有发送策略都失败：WPPBridgeClient、SimpleSendEngine、ReplySender、WAComposer 和 Store API 都不可用');
                }

            } catch (error) {
                console.error('[MessageBroadcast] ❌ 发送失败:', error);
                console.error('[MessageBroadcast] 错误详情:', {
                    recipientId,
                    message: message ? message.substring(0, 50) : '',
                    error: error.message,
                    stack: error.stack
                });
                throw error;
            }
        },

        /**
         * [已废弃] 发送多媒体消息
         * 此方法已被 sendMessage() 中的 WA-JS 实现取代
         * 保留此注释仅供参考
         */
        // sendMediaMessage: 已移除，统一使用 sendMessage() + WA-JS

        /**
         * 显示"正在输入"状态
         * @param {string} recipientId - 收件人ID
         * @param {Object} config - 配置
         */
        showTypingState: async function(recipientId, config) {
            try {
                // 状态显示功能暂时禁用
                // DOM模拟发送不需要显示状态（会在打开聊天时自然显示）
                console.log('[MessageBroadcast] 💡 状态显示已跳过（DOM模拟不需要）');
            } catch (error) {
                // 忽略错误
            }
        },

        /**
         * 清除"正在输入"状态
         * @param {string} recipientId - 收件人ID
         */
        clearTypingState: async function(recipientId) {
            try {
                // 清除定时器
                if (this.stateTimers[recipientId]) {
                    clearInterval(this.stateTimers[recipientId]);
                    delete this.stateTimers[recipientId];
                }
                // DOM模拟不需要清除状态
            } catch (error) {
                // 忽略错误
            }
        },

        /**
         * 替换消息中的变量
         * @param {string} message - 原始消息
         * @param {Object} recipient - 收件人信息
         * @returns {string} 替换后的消息
         */
        replaceVariables: function(message, recipient) {
            try {
                let result = message;

                // 替换联系人名称
                result = result.replace(/%nc/g, recipient.name || recipient.id);

                // 替换真实名称
                result = result.replace(/%nr/g, recipient.realName || recipient.name || recipient.id);

                // 替换问候语
                result = result.replace(/%sa/g, WupeUtils.getGreeting());

                // 替换Excel列变量
                if (recipient.excelData) {
                    for (let [key, value] of Object.entries(recipient.excelData)) {
                        const regex = new RegExp(`%${key}`, 'g');
                        result = result.replace(regex, value);
                    }
                }

                // 处理消息变体（Spintax）
                result = this.processSpintax(result);

                return result;
            } catch (error) {
                console.error('[MessageBroadcast] Replace variables error:', error);
                return message;
            }
        },

        /**
         * 处理Spintax变体
         * @param {string} text - 原始文本
         * @returns {string} 处理后的文本
         */
        processSpintax: function(text) {
            try {
                let result = text;
                const regex = /{([^{}]+)}/;
                let match;

                while ((match = regex.exec(result)) !== null) {
                    const variants = match[1].split('|');
                    const randomIndex = Math.floor(Math.random() * variants.length);
                    result = result.replace(match[0], variants[randomIndex]);
                }

                return result;
            } catch (error) {
                console.error('[MessageBroadcast] Process spintax error:', error);
                return text;
            }
        },

        /**
         * 计算发送延迟
         * @param {Object} config - 配置
         * @returns {number} 延迟毫秒数
         */
        calculateDelay: function(config) {
            // 优先使用滑块延迟范围
            if (config.delayRange && config.delayRange.from !== undefined && config.delayRange.to !== undefined) {
                const minDelay = config.delayRange.from * 1000; // 转换为毫秒
                const maxDelay = config.delayRange.to * 1000;   // 转换为毫秒
                
                // 在范围内随机选择延迟
                const randomDelay = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;
                console.log('[MessageBroadcast] ⏱️ 延迟范围: ' + config.delayRange.from + '-' + config.delayRange.to + '秒, 随机选择: ' + (randomDelay/1000).toFixed(1) + '秒');
                return randomDelay;
            }
            
            // 降级：使用旧的配置格式
            if (config.baseDelay !== undefined && config.randomize !== undefined) {
                const baseDelayMs = config.baseDelay * 1000;
                
                if (config.randomize) {
                    const randomOffset = (Math.random() * 4 - 2) * 1000;
                    const finalDelay = Math.max(1000, baseDelayMs + randomOffset);
                    console.log('[MessageBroadcast] ⏱️ 延迟: ' + baseDelayMs/1000 + '秒 (随机偏移: ' + (randomOffset/1000).toFixed(1) + '秒) = ' + (finalDelay/1000).toFixed(1) + '秒');
                    return finalDelay;
                } else {
                    console.log('[MessageBroadcast] ⏱️ 延迟: ' + baseDelayMs/1000 + '秒 (固定)');
                    return baseDelayMs;
                }
            }
            
            // 降级：从存储的设置中读取（向后兼容）
            const settings = MessageBroadcastStorage.getSettings();
            
            if (config.delay !== undefined && config.delay !== null) {
                return config.delay * 1000;
            }

            if (settings.randomizeDelay) {
                const min = (settings.minDelay || 3) * 1000;
                const max = (settings.maxDelay || 7) * 1000;
                return Math.floor(Math.random() * (max - min + 1)) + min;
            }

            return (settings.defaultDelay || 5) * 1000;
        },

        /**
         * 验证发送配置
         * @param {Object} config - 配置对象
         * @returns {boolean} 是否有效
         */
        validateConfig: function(config) {
            if (!config) {
                toastr.error('Invalid configuration');
                return false;
            }

            if (!config.recipients || config.recipients.length === 0) {
                toastr.warning(getMessageBroadcastText('pleaseSelectRecipients'));
                return false;
            }

            if (!config.message && !config.file) {
                toastr.warning(getMessageBroadcastText('pleaseEnterMessage'));
                return false;
            }

            return true;
        },

        /**
         * 暂停发送
         */
        pauseSending: function() {
            this.isPaused = true;
            
            // 🔧 清除所有待执行的定时器，防止暂停后继续发送
            this.sendTimers.forEach(timer => clearTimeout(timer));
            this.sendTimers = [];
            
            this.triggerEvent('sendingPaused');
            console.log('[MessageBroadcast] Sending paused');
        },

        /**
         * 恢复发送
         */
        resumeSending: function(state) {
            if (state) {
                // 从保存的状态恢复
                this.isSending = state.isSending;
                this.currentProgress = state.currentProgress;
                this.successCount = state.successCount;
                this.failedCount = state.failedCount;
                this.currentConfig = state.currentConfig;
                this.currentRecipients = state.currentRecipients;
                this.currentIndex = state.currentIndex;
                this.totalRecipients = state.totalRecipients;
            }

            this.isPaused = false;
            this.triggerEvent('sendingResumed');
            this.sendNextMessage();
        },

        /**
         * 停止发送
         */
        stopSending: function() {
            // 清除所有定时器
            this.sendTimers.forEach(timer => clearTimeout(timer));
            this.sendTimers = [];

            // 清除状态定时器
            for (let id in this.stateTimers) {
                clearInterval(this.stateTimers[id]);
            }
            this.stateTimers = {};

            // 重置状态
            this.isSending = false;
            this.isPaused = false;

            // 清除保存的状态
            MessageBroadcastStorage.clearSendingState();

            this.triggerEvent('sendingStopped');
        },

        /**
         * 完成发送
         */
        completeSending: function() {
            // 保存历史记录
            const history = {
                timestamp: Date.now(),
                totalRecipients: this.totalRecipients,
                successCount: this.successCount,
                failedCount: this.failedCount,
                config: {
                    message: this.currentConfig.message,
                    hasFile: !!this.currentConfig.file
                }
            };
            MessageBroadcastStorage.saveHistory(history);
            
            // 保存详细的发送结果记录（只保留最近一次）
            this.saveLastSendResults();

            // 触发完成事件
            this.triggerEvent('sendingCompleted', {
                total: this.totalRecipients,
                success: this.successCount,
                failed: this.failedCount
            });

            // 显示完成消息 - 使用toastr样式
            const successMessage = `
                <div style="font-size: 14px; line-height: 1.8;">
                    <div style="font-weight: bold; margin-bottom: 8px; font-size: 15px;">
                        ✅ ${getMessageBroadcastText('messagesSentSuccessfully')}
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 4px 0;">
                        <span>📊 ${getMessageBroadcastText('totalSent')}:</span>
                        <strong style="color: #00d084;">${this.successCount}</strong>
                    </div>
                    ${this.failedCount > 0 ? `
                    <div style="display: flex; justify-content: space-between; padding: 4px 0;">
                        <span>❌ ${getMessageBroadcastText('totalFailed')}:</span>
                        <strong style="color: #f44336;">${this.failedCount}</strong>
                    </div>
                    ` : ''}
                </div>
            `;
            
            toastr.success(successMessage, '', {
                timeOut: 5000,
                extendedTimeOut: 2000,
                positionClass: 'toast-top-right',
                closeButton: true,
                progressBar: true,
                escapeHtml: false,
                tapToDismiss: true,
                newestOnTop: true
            });

            // 重置状态
            this.stopSending();
        },

        /**
         * 保存当前发送状态
         */
        saveSendingState: function() {
            const state = {
                isPending: this.isSending && !this.isPaused,
                isSending: this.isSending,
                currentProgress: this.currentProgress,
                successCount: this.successCount,
                failedCount: this.failedCount,
                currentConfig: this.currentConfig,
                currentRecipients: this.currentRecipients,
                currentIndex: this.currentIndex,
                totalRecipients: this.totalRecipients,
                timestamp: Date.now()
            };

            MessageBroadcastStorage.saveSendingState(state);
        },

        /**
         * 保存最近一次发送结果记录
         */
        saveLastSendResults: function() {
            try {
                const results = {
                    timestamp: Date.now(),
                    totalRecipients: this.totalRecipients,
                    successCount: this.successCount,
                    failedCount: this.failedCount,
                    message: this.currentConfig?.message?.substring(0, 100) || '',
                    results: this.sendResults
                };
                localStorage.setItem('messageBroadcast_lastResults', JSON.stringify(results));
                console.log('[MessageBroadcast] ✅ 发送结果已保存，共', this.sendResults.length, '条记录');
            } catch (error) {
                console.error('[MessageBroadcast] 保存发送结果失败:', error);
            }
        },

        /**
         * 获取最近一次发送结果记录
         */
        getLastSendResults: function() {
            try {
                const data = localStorage.getItem('messageBroadcast_lastResults');
                if (data) {
                    return JSON.parse(data);
                }
            } catch (error) {
                console.error('[MessageBroadcast] 获取发送结果失败:', error);
            }
            return null;
        },

        /**
         * 清除发送结果记录
         */
        clearLastSendResults: function() {
            try {
                localStorage.removeItem('messageBroadcast_lastResults');
                console.log('[MessageBroadcast] 发送结果已清除');
            } catch (error) {
                console.error('[MessageBroadcast] 清除发送结果失败:', error);
            }
        },

        /**
         * 为收件人激活聊天机器人流程
         * @param {string} recipientId - 收件人ID
         * @param {Object} flowData - 流程数据
         */
        activateChatbotFlowForRecipient: function(recipientId, flowData) {
            try {
                // 检查 chatbotFlowCore 是否可用
                if (!window.chatbotFlowCore) {
                    console.warn('[MessageBroadcast] chatbotFlowCore 不可用，无法激活流程');
                    return false;
                }
                
                // 确保流程核心已加载数据
                if (!window.chatbotFlowCore.flowData) {
                    window.chatbotFlowCore.flowData = flowData;
                    window.chatbotFlowCore.isActive = true;
                    console.log('[MessageBroadcast] 🤖 已加载流程数据到 chatbotFlowCore');
                }
                
                // 查找开始节点
                const startNode = window.chatbotFlowCore.findStartNode();
                if (!startNode) {
                    console.warn('[MessageBroadcast] 找不到流程开始节点');
                    return false;
                }
                
                // 为该联系人创建初始状态，使其进入流程
                // 当联系人回复消息时，流程会自动触发
                window.chatbotFlowCore.userStates.set(recipientId, {
                    currentNode: startNode,
                    data: {},
                    history: [],
                    activatedBy: 'message-broadcast',
                    activatedAt: Date.now()
                });
                
                console.log('[MessageBroadcast] 🤖 已为联系人激活聊天机器人流程:', recipientId);
                return true;
                
            } catch (error) {
                console.error('[MessageBroadcast] 激活聊天机器人流程失败:', error);
                return false;
            }
        },
        
        /**
         * 获取群组成员列表
         * @param {string} groupId - 群组ID
         * @returns {Promise<Array>} 群成员列表
         */
        getGroupParticipants: async function(groupId) {
            try {
                // 优先使用 WPP.group.getParticipants（直接返回数组）
                if (window.WPP && window.WPP.group && window.WPP.group.getParticipants) {
                    const participants = await window.WPP.group.getParticipants(groupId);
                    console.log('[MessageBroadcast] 📋 通过 WPP.group.getParticipants 获取到', participants.length, '个成员');
                    return participants;
                }
                
                // 备用方案：使用 WPPBridgeClient（返回 {groupId, groupName, participants} 对象）
                if (window.WPPBridgeClient && window.WPPBridgeClient.getGroupParticipants) {
                    const result = await window.WPPBridgeClient.getGroupParticipants(groupId);
                    // 🔧 修复：WPPBridgeClient 返回的是对象，需要提取 participants 数组
                    const participants = result.participants || result;
                    if (Array.isArray(participants)) {
                        console.log('[MessageBroadcast] 📋 通过 WPPBridgeClient 获取到', participants.length, '个成员');
                        return participants;
                    }
                }
                
                // 备用方案：使用 Store.GroupMetadata
                if (window.Store && window.Store.GroupMetadata) {
                    const groupMetadata = await window.Store.GroupMetadata.find(groupId);
                    if (groupMetadata && groupMetadata.participants) {
                        const participants = groupMetadata.participants.getModelsArray();
                        console.log('[MessageBroadcast] 📋 通过 Store.GroupMetadata 获取到', participants.length, '个成员');
                        return participants;
                    }
                }
                
                console.warn('[MessageBroadcast] ⚠️ 无法获取群成员：没有可用的API');
                return [];
            } catch (error) {
                console.error('[MessageBroadcast] ❌ 获取群成员失败:', error);
                return [];
            }
        },
        
        /**
        /**
         * 处理 Spintax 语法，随机选择变体
         * 语法: {选项1|选项2|选项3}
         * @param {string} text - 包含 Spintax 语法的文本
         * @returns {string} 处理后的文本
         */
        processSpintax: function(text) {
            if (!text) return text;
            const regex = /{([^{}]+)}/g;
            return text.replace(regex, (match, group) => {
                const options = group.split('|');
                const randomIndex = Math.floor(Math.random() * options.length);
                return options[randomIndex];
            });
        },
        
        /**
         * 记录消息到Analytics模块
         * @param {string} recipientId - 收件人ID
         * @param {string} messageType - 消息类型 (texto, image, video, audio, document)
         * @param {string} sendMethod - 发送方式 (bulk_send, direct, scheduled等)
         * @param {boolean} scheduled - 是否为定时消息
         */
        recordToAnalytics: function(recipientId, messageType, sendMethod, scheduled) {
            try {
                // 只使用直接调用，不使用事件触发，避免重复记录
                if (window.Analytics && typeof window.Analytics.recordMessage === 'function') {
                    const messageData = {
                        to: recipientId,
                        type: messageType || 'texto',
                        method: sendMethod || 'bulk_send',
                        scheduled: scheduled || false
                    };
                    
                    window.Analytics.recordMessage(messageData);
                    console.log('[MessageBroadcast] 📊 消息已记录到Analytics:', messageData);
                } else if (window.AnalyticsModule && window.AnalyticsModule.recordMessage) {
                    // 备用方案：直接调用AnalyticsModule
                    const messageData = {
                        to: recipientId,
                        type: messageType || 'texto',
                        method: sendMethod || 'bulk_send',
                        scheduled: scheduled || false
                    };
                    
                    window.AnalyticsModule.recordMessage(messageData);
                    console.log('[MessageBroadcast] 📊 消息已记录到AnalyticsModule:', messageData);
                } else {
                    // ⚠️ Analytics模块未加载，但不触发事件，避免重复记录
                    console.warn('[MessageBroadcast] ⚠️ Analytics模块未就绪，消息未记录');
                }
            } catch (error) {
                console.warn('[MessageBroadcast] ⚠️ 记录Analytics失败:', error);
                // 不抛出错误，避免影响消息发送
            }
        },

        /**
         * 触发事件
         * @param {string} eventName - 事件名称
         * @param {Object} detail - 事件详情
         */
        triggerEvent: function(eventName, detail) {
            try {
                const event = new CustomEvent(`messageBroadcast:${eventName}`, {
                    detail: detail
                });
                window.dispatchEvent(event);
            } catch (error) {
                console.error('[MessageBroadcast] Trigger event error:', error);
            }
        }
    };

    // 初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            MessageBroadcastCore.init();
        });
    } else {
        MessageBroadcastCore.init();
    }


})(window);

