/**
 * 01-message-broadcast - 消息群发模块
 * WhatsApp Web 集成
 */

(function(window) {
    'use strict';

    window.MessageBroadcastIntegration = {
        /**
         * 初始化集成
         * 注意：菜单注册已移至lazy-loader.js，这里只初始化其他集成功能
         */
        init: function() {
            console.log('[MessageBroadcast] Integration initialized (lazy-load mode)');
            // 菜单项由lazy-loader.js注册，这里不再重复注册
        },

        /**
         * 获取所有联系人
         * @returns {Array} 联系人列表
         */
        getAllContacts: function() {
            try {
                return WUPE.wa.allContacts()
                    .filter(c => !c.id.includes('@g.us') && !c.isMe)
                    .map(c => ({
                        id: c.id._serialized,
                        name: c.name || c.pushname || c.id.user,
                        realName: c.verifiedName || c.name,
                        isContact: true
                    }));
            } catch (error) {
                console.error('[MessageBroadcast] Get contacts error:', error);
                return [];
            }
        },

        /**
         * 获取所有群组
         * @returns {Array} 群组列表
         */
        getAllGroups: function() {
            try {
                return WUPE.wa.allGroups()
                    .filter(g => g.groupType === 'DEFAULT' || g.groupType === 'ANNOUNCEMENT')
                    .map(g => ({
                        id: g.id._serialized,
                        name: g.subject || g.name,
                        isGroup: true,
                        participantCount: g.participants ? g.participants.length : 0
                    }));
            } catch (error) {
                console.error('[MessageBroadcast] Get groups error:', error);
                return [];
            }
        },

        /**
         * 验证电话号码
         * @param {string} number - 电话号码
         * @returns {Promise<boolean>} 是否有效
         */
        validatePhoneNumber: async function(number) {
            try {
                const result = await WUPE.wa.checkPhone(number);
                return result && result.status === 200;
            } catch (error) {
                console.error('[MessageBroadcast] Validate number error:', error);
                return false;
            }
        },

        /**
         * 格式化电话号码
         * @param {string} number - 原始号码
         * @param {string} countryCode - 国家代码
         * @returns {string} 格式化后的号码
         */
        formatPhoneNumber: function(number, countryCode = '') {
            // 移除所有非数字字符
            let cleaned = number.replace(/\D/g, '');

            // 如果没有国家代码前缀，添加它
            if (countryCode && !cleaned.startsWith(countryCode)) {
                cleaned = countryCode + cleaned;
            }

            return cleaned + '@c.us';
        },

        /**
         * 获取聊天对象
         * @param {string} id - 聊天ID
         * @returns {Promise<Object|null>} 聊天对象
         */
        getChat: async function(id) {
            try {
                return await WUPE.wa.getChat(id);
            } catch (error) {
                console.error('[MessageBroadcast] Get chat error:', error);
                return null;
            }
        },

        /**
         * 发送文本消息
         * @param {string} chatId - 聊天ID
         * @param {string} message - 消息内容
         * @param {Object} options - 选项
         * @returns {Promise<boolean>} 是否成功
         */
        sendTextMessage: async function(chatId, message, options = {}) {
            try {
                await WUPE.chat.stm(chatId, message, options);
                return true;
            } catch (error) {
                console.error('[MessageBroadcast] Send text error:', error);
                return false;
            }
        },

        /**
         * 发送媒体消息
         * @param {string} chatId - 聊天ID
         * @param {string} file - 文件Base64或Blob
         * @param {Object} options - 选项
         * @returns {Promise<boolean>} 是否成功
         */
        sendMediaMessage: async function(chatId, file, options = {}) {
            try {
                await WUPE.chat.sfm(chatId, file, options);
                return true;
            } catch (error) {
                console.error('[MessageBroadcast] Send media error:', error);
                return false;
            }
        },

        /**
         * 设置聊天状态
         * @param {string} chatId - 聊天ID
         * @param {number} state - 状态 (0=输入, 1=录音, 2=停止)
         */
        setChatState: function(chatId, state) {
            try {
                const contact = WUPE.wa.getContact(chatId);
                if (contact) {
                    WUPE.chat.state(state, contact.id);
                }
            } catch (error) {
                console.error('[MessageBroadcast] Set chat state error:', error);
            }
        }
    };

    // 初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            MessageBroadcastIntegration.init();
        });
    } else {
        MessageBroadcastIntegration.init();
    }


})(window);

