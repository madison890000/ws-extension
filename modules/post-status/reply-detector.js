/**
 * StatusReplyDetector - 状态回复检测器
 *
 * 功能:
 * - 实时监听 WhatsApp 消息
 * - 检测对状态的回复 (quotedRemoteJid === "status@broadcast")
 * - 自动保存互动数据到数据库
 * - 通知监听器
 *
 * 复刻自 WhatsAppNew 的核心检测逻辑
 * 参考: WhatsAppNew/js/public/in.js 第 24190 行
 *
 * **Feature: status-feature-optimization**
 */

(function(window) {
    'use strict';

    class StatusReplyDetector {
        constructor() {
            this.listeners = new Set();
            this.isInitialized = false;
            this.messageHandler = null;
            this.currentUserId = null;
        }

        /**
         * 初始化检测器
         */
        async init() {
            if (this.isInitialized) {
                console.log('[StatusReplyDetector] 已初始化，跳过');
                return;
            }

            try {
                console.log('[StatusReplyDetector] 初始化中...');

                // 获取当前用户ID
                await this.getCurrentUserId();

                // 监听消息事件
                this.setupMessageListener();

                this.isInitialized = true;
                console.log('[StatusReplyDetector] ✅ 初始化成功');
            } catch (error) {
                console.error('[StatusReplyDetector] ❌ 初始化失败:', error);
                throw error;
            }
        }

        /**
         * 获取当前用户ID
         */
        async getCurrentUserId() {
            try {
                // 尝试从 mEandMe 获取
                if (typeof mEandMe !== 'undefined' && mEandMe?._serialized) {
                    this.currentUserId = mEandMe._serialized;
                    console.log('[StatusReplyDetector] 当前用户ID:', this.currentUserId);
                    return this.currentUserId;
                }

                // 尝试从 WPP 获取
                if (window.WPP?.conn?.wid?._serialized) {
                    this.currentUserId = window.WPP.conn.wid._serialized;
                    console.log('[StatusReplyDetector] 当前用户ID (WPP):', this.currentUserId);
                    return this.currentUserId;
                }

                // 尝试从 WUPE 获取
                if (window.WUPE?.wa?.me?._serialized) {
                    this.currentUserId = window.WUPE.wa.me._serialized;
                    console.log('[StatusReplyDetector] 当前用户ID (WUPE):', this.currentUserId);
                    return this.currentUserId;
                }

                console.warn('[StatusReplyDetector] ⚠️ 无法获取当前用户ID');
                return null;
            } catch (error) {
                console.error('[StatusReplyDetector] 获取用户ID失败:', error);
                return null;
            }
        }

        /**
         * 设置消息监听器
         */
        setupMessageListener() {
            try {
                // 方法1: 监听 WPP.whatsapp.Msg 的 add 事件
                if (window.WPP?.whatsapp?.Msg) {
                    console.log('[StatusReplyDetector] 使用 WPP.whatsapp.Msg 监听');

                    this.messageHandler = this.handleMessage.bind(this);
                    window.WPP.whatsapp.Msg.on('add', this.messageHandler);

                    console.log('[StatusReplyDetector] ✅ WPP 消息监听器已设置');
                    return;
                }

                // 方法2: 监听 WUPE.chat 事件
                if (window.WUPE?.chat) {
                    console.log('[StatusReplyDetector] 使用 WUPE.chat 监听');

                    // 创建自定义事件监听
                    const originalGetMsg = window.WUPE.chat.getMsg;
                    if (originalGetMsg) {
                        window.WUPE.chat.getMsg = async (...args) => {
                            const result = await originalGetMsg.apply(window.WUPE.chat, args);
                            if (result) {
                                this.handleMessage(result);
                            }
                            return result;
                        };
                        console.log('[StatusReplyDetector] ✅ WUPE 消息监听器已设置');
                        return;
                    }
                }

                // 方法3: 使用 MutationObserver 监听 DOM 变化
                console.log('[StatusReplyDetector] 使用 MutationObserver 监听');
                this.setupDOMObserver();

            } catch (error) {
                console.error('[StatusReplyDetector] 设置监听器失败:', error);
            }
        }

        /**
         * 设置 DOM 观察器（备用方案）
         */
        setupDOMObserver() {
            const observer = new MutationObserver((mutations) => {
                for (const mutation of mutations) {
                    if (mutation.addedNodes.length > 0) {
                        // 检测新消息节点
                        mutation.addedNodes.forEach(node => {
                            if (node.nodeType === 1 && node.classList?.contains('message-in')) {
                                // 尝试从 DOM 提取消息数据
                                this.extractMessageFromDOM(node);
                            }
                        });
                    }
                }
            });

            // 观察消息容器
            const messageContainer = document.querySelector('#main');
            if (messageContainer) {
                observer.observe(messageContainer, {
                    childList: true,
                    subtree: true
                });
                console.log('[StatusReplyDetector] ✅ DOM 观察器已设置');
            }
        }

        /**
         * 从 DOM 提取消息数据（备用方案）
         */
        async extractMessageFromDOM(node) {
            try {
                const messageId = node.getAttribute('data-id');
                if (!messageId) return;

                // 尝试通过 API 获取完整消息
                if (window.WUPE?.chat?.getMsg) {
                    const message = await window.WUPE.chat.getMsg(messageId);
                    if (message) {
                        this.handleMessage(message);
                    }
                } else if (window.WPP?.chat?.getMessageById) {
                    const message = await window.WPP.chat.getMessageById(messageId);
                    if (message) {
                        this.handleMessage(message);
                    }
                }
            } catch (error) {
                console.error('[StatusReplyDetector] 从 DOM 提取消息失败:', error);
            }
        }

        /**
         * 处理消息
         * 🔑 核心检测逻辑 - 复刻自 WhatsAppNew
         */
        async handleMessage(message) {
            try {
                // ⭐ 核心判断：quotedRemoteJid 必须是 "status@broadcast"
                if (message?.quotedRemoteJid?._serialized !== "status@broadcast") {
                    return false; // 不是状态回复
                }

                console.log('📩 检测到状态回复！');

                // 提取回复数据
                const replyData = {
                    statusId: message.quotedStanzaID,        // 原始状态ID
                    replyMessageId: message.id?._serialized || message.id?.id,  // 回复消息ID
                    userId: message.from?._serialized || message.from,        // 回复者ID
                    content: message.body || '',             // 回复内容
                    timestamp: (message.t || message.timestamp) * 1000,  // 时间戳
                    statusAuthor: message.quotedParticipant?._serialized || message.quotedParticipant, // 状态作者
                    type: message.type || message.__x_type || 'text'  // 消息类型
                };

                console.log('   状态ID (quotedStanzaID):', replyData.statusId);
                console.log('   回复消息ID:', replyData.replyMessageId);
                console.log('   回复者:', replyData.userId);
                console.log('   回复内容:', replyData.content);
                console.log('   状态作者:', replyData.statusAuthor);

                // 判断是否是对自己状态的回复
                const isMyStatus = replyData.statusAuthor === this.currentUserId;
                const isFromOther = replyData.userId !== this.currentUserId;

                if (isMyStatus && isFromOther) {
                    console.log('   ✅ 这是对我的状态的回复！');

                    // 保存互动数据
                    const saved = await this.trackStatusReply(replyData);

                    if (saved) {
                        console.log('   ✅ 互动数据保存成功！');

                        // 通知监听器
                        this.notifyListeners('reply', replyData);

                        return true;
                    } else {
                        console.log('   ⏭️ 重复互动，已忽略');
                    }
                } else {
                    if (!isMyStatus) {
                        console.log('   ⏭️ 不是对我的状态的回复');
                    }
                    if (!isFromOther) {
                        console.log('   ⏭️ 是我自己的回复');
                    }
                }

                return false;
            } catch (error) {
                console.error('❌ 处理回复时出错:', error);
                return false;
            }
        }

        /**
         * 追踪状态回复
         * @param {Object} replyData - 回复数据
         * @returns {Promise<boolean>} 是否保存成功
         */
        async trackStatusReply(replyData) {
            try {
                // 确保数据库可用
                if (!window.postStatusDB) {
                    console.error('[StatusReplyDetector] postStatusDB 不可用');
                    return false;
                }

                // 保存到数据库
                const result = await window.postStatusDB.trackEngagement({
                    statusId: replyData.statusId,
                    userId: replyData.userId,
                    type: 'reply',
                    content: replyData.content,
                    timestamp: replyData.timestamp,
                    replyMessageId: replyData.replyMessageId,
                    extra: {
                        statusAuthor: replyData.statusAuthor,
                        messageType: replyData.type
                    }
                });

                return result?.success || false;
            } catch (error) {
                console.error('[StatusReplyDetector] 追踪回复失败:', error);
                return false;
            }
        }

        /**
         * 添加监听器
         * @param {Function} callback - 回调函数 (event, data) => void
         */
        addListener(callback) {
            if (typeof callback === 'function') {
                this.listeners.add(callback);
                console.log('[StatusReplyDetector] 监听器已添加，当前数量:', this.listeners.size);
            }
        }

        /**
         * 移除监听器
         * @param {Function} callback - 回调函数
         */
        removeListener(callback) {
            this.listeners.delete(callback);
            console.log('[StatusReplyDetector] 监听器已移除，当前数量:', this.listeners.size);
        }

        /**
         * 通知所有监听器
         * @param {string} event - 事件类型
         * @param {any} data - 数据
         */
        notifyListeners(event, data) {
            for (const listener of this.listeners) {
                try {
                    listener(event, data);
                } catch (error) {
                    console.error('[StatusReplyDetector] 监听器执行失败:', error);
                }
            }
        }

        /**
         * 销毁检测器
         */
        destroy() {
            // 移除消息监听器
            if (this.messageHandler && window.WPP?.whatsapp?.Msg) {
                window.WPP.whatsapp.Msg.off('add', this.messageHandler);
            }

            // 清空监听器
            this.listeners.clear();

            this.isInitialized = false;
            console.log('[StatusReplyDetector] 已销毁');
        }
    }

    // 导出到全局
    window.StatusReplyDetector = StatusReplyDetector;

    /**
     * 初始化 StatusReplyDetector 实例
     */
    async function initStatusReplyDetector() {
        if (window.statusReplyDetector) {
            console.log('[StatusReplyDetector] 实例已存在，跳过初始化');
            return;
        }

        try {
            window.statusReplyDetector = new StatusReplyDetector();

            // 等待 WhatsApp 加载完成
            if (typeof mEandMe !== 'undefined' || window.WPP || window.WUPE) {
                await window.statusReplyDetector.init();
            } else {
                console.log('[StatusReplyDetector] 等待 WhatsApp 加载...');

                // 延迟初始化
                setTimeout(async () => {
                    try {
                        await window.statusReplyDetector.init();
                    } catch (error) {
                        console.error('[StatusReplyDetector] 延迟初始化失败:', error);
                    }
                }, 3000);
            }
        } catch (error) {
            console.error('[StatusReplyDetector] 初始化失败:', error);
        }
    }

    // 立即尝试初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initStatusReplyDetector);
    } else {
        initStatusReplyDetector();
    }

    // 监听 WPP 就绪事件
    document.addEventListener('wppBridgeClientReady', () => {
        if (!window.statusReplyDetector?.isInitialized) {
            initStatusReplyDetector();
        }
    });

})(window);
