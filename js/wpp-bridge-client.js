/**
 * WPP Bridge Client - Content Script 端桥接客户端
 * 
 * 功能:
 * - 从 Content Script 上下文调用页面上下文中的 window.WPP
 * - 通过 postMessage 与页面上下文通信
 * - 提供 Promise 接口，便于使用
 * 
 * 超时设置:
 * - 媒体上传操作（图片/视频/音频/文档）: 60秒
 * - 其他操作: 15秒
 */

(function(window) {
    'use strict';
    
    console.log('[WPP-Bridge-Client] 🔌 初始化桥接客户端...');
    
    class WPPBridgeClient {
        constructor() {
            this.requestId = 0;
            this.pendingRequests = new Map();
            this.isReady = false;
            this.bridgeInjected = false;
            
            // 监听来自页面上下文的响应
            window.addEventListener('message', (event) => {
                this._handleResponse(event);
            });
        }
        
        /**
         * 初始化桥接
         */
        async init() {
            if (this.isReady) {
                return true;
            }
            
            console.log('[WPP-Bridge-Client] 📡 注入页面上下文桥接...');
            
            try {
                // 注入桥接脚本到页面上下文
                await this._injectBridge();
                
                // 等待桥接就绪
                await this._waitForBridge();
                
                this.isReady = true;
                console.log('[WPP-Bridge-Client] ✅ 桥接初始化完成');
                
                return true;
            } catch (error) {
                console.error('[WPP-Bridge-Client] ❌ 桥接初始化失败:', error);
                return false;
            }
        }
        
        /**
         * 注入桥接脚本到页面上下文
         * @private
         */
        _injectBridge() {
            return new Promise((resolve, reject) => {
                // 检查是否已注入
                const existingScript = document.querySelector('script[data-wpp-bridge]');
                if (existingScript) {
                    console.log('[WPP-Bridge-Client] 桥接脚本已存在');
                    this.bridgeInjected = true;
                    resolve();
                    return;
                }
                
                // 创建 script 标签
                const script = document.createElement('script');
                script.setAttribute('data-wpp-bridge', 'true');
                script.src = chrome.runtime.getURL('js/wpp-bridge.js');
                
                script.onload = () => {
                    console.log('[WPP-Bridge-Client] ✅ 桥接脚本已注入');
                    this.bridgeInjected = true;
                    resolve();
                };
                
                script.onerror = () => {
                    reject(new Error('桥接脚本注入失败'));
                };
                
                // 注入到页面
                (document.head || document.documentElement).appendChild(script);
            });
        }
        
        /**
         * 等待桥接就绪
         * @private
         */
        _waitForBridge() {
            return new Promise((resolve) => {
                // 等待一小段时间确保桥接脚本执行
                setTimeout(() => {
                    resolve();
                }, 100);
            });
        }
        
        /**
         * 发送请求到页面上下文
         * @private
         * @param {string} action - 操作类型
         * @param {Object} params - 参数
         * @returns {Promise} 结果
         */
        _sendRequest(action, params = {}) {
            return new Promise((resolve, reject) => {
                const requestId = ++this.requestId;
                
                // 保存请求回调
                this.pendingRequests.set(requestId, { resolve, reject });
                
                // 发送请求
                window.postMessage({
                    type: 'WPP_BRIDGE_REQUEST',
                    requestId: requestId,
                    action: action,
                    params: params
                }, '*');
                
                // 根据操作类型设置不同的超时时间
                const timeout = this._getTimeoutForAction(action);
                
                setTimeout(() => {
                    if (this.pendingRequests.has(requestId)) {
                        this.pendingRequests.delete(requestId);
                        reject(new Error(`请求超时: ${action}`));
                    }
                }, timeout);
            });
        }
        
        /**
         * 获取操作的超时时间
         * @private
         * @param {string} action - 操作类型
         * @returns {number} 超时时间（毫秒）
         */
        _getTimeoutForAction(action) {
            // 媒体上传操作需要更长的超时时间（60秒）
            const mediaActions = [
                'SEND_IMAGE_STATUS',
                'SEND_VIDEO_STATUS',
                'SEND_AUDIO_STATUS',
                'SEND_IMAGE_MESSAGE',
                'SEND_VIDEO_MESSAGE',
                'SEND_AUDIO_MESSAGE',
                'SEND_DOCUMENT_MESSAGE',
                'SEND_FILE_MESSAGE'  // 通用文件发送
            ];
            
            if (mediaActions.includes(action)) {
                return 60000; // 60秒
            }
            
            // 其他操作使用默认超时（15秒）
            return 15000;
        }
        
        /**
         * 处理来自页面上下文的响应
         * @private
         */
        _handleResponse(event) {
            // 只处理来自同源的消息
            if (event.source !== window) return;
            
            const message = event.data;
            
            // 只处理桥接响应
            if (!message || message.type !== 'WPP_BRIDGE_RESPONSE') return;
            
            const { requestId, success, result, error } = message;
            
            // 查找对应的请求
            const request = this.pendingRequests.get(requestId);
            if (!request) return;
            
            // 删除请求记录
            this.pendingRequests.delete(requestId);
            
            // 处理响应
            if (success) {
                request.resolve(result);
            } else {
                request.reject(new Error(error.message));
            }
        }
        
        // ========================================
        // API 方法
        // ========================================
        
        /**
         * 检查 WPP 是否可用
         */
        async checkWPP() {
            return await this._sendRequest('CHECK_WPP');
        }
        
        /**
         * 获取当前用户 ID
         */
        async getMyUserId() {
            return await this._sendRequest('GET_MY_USER_ID');
        }
        
        /**
         * 获取当前用户名
         */
        async getMyProfileName() {
            return await this._sendRequest('GET_MY_PROFILE_NAME');
        }
        
        /**
         * 获取当前用户状态（个人简介）
         */
        async getMyStatus() {
            return await this._sendRequest('GET_MY_STATUS');
        }
        
        /**
         * 获取状态查看记录（排行榜功能）
         * @returns {Promise<Object>} 状态查看记录，包含 readKeys, readCount 等
         */
        async getStatusV2() {
            return await this._sendRequest('GET_STATUS_V2');
        }
        
        /**
         * 获取状态浏览者详细信息
         * @param {string} statusId - 可选，指定状态ID，不传则获取所有状态的浏览者
         * @returns {Promise<Object>} 浏览者详细信息，包含 viewers 数组和 totalCount
         */
        async getStatusViewers(statusId = null) {
            return await this._sendRequest('GET_STATUS_VIEWERS', { statusId });
        }
        
        /**
         * 获取状态回复
         * @param {string} statusId - 可选，指定状态ID，不传则获取所有状态的回复
         * @returns {Promise<Object>} 回复信息，包含 replies 数组和 totalCount
         */
        async getStatusReplies(statusId = null) {
            return await this._sendRequest('GET_STATUS_REPLIES', { statusId });
        }
        
        /**
         * 获取状态已读回执（复刻 WhatsAppNew 的 WUPE.status.getAck）
         * @param {string} statusId - 可选，指定状态ID，不传则获取所有状态的已读回执
         * @returns {Promise<Object>} 已读回执信息，包含 read 数组、played 数组和 readCount
         * 
         * 返回格式:
         * {
         *   read: [{id: "1234567890@c.us", t: 1703001234}, ...],  // 已读用户列表
         *   played: [{id: "1234567890@c.us", t: 1703001234}, ...], // 已播放用户列表（视频/音频）
         *   readCount: number  // 总浏览人数 (read.length + played.length)
         * }
         */
        async getStatusAck(statusId = null) {
            return await this._sendRequest('GET_STATUS_ACK', { statusId });
        }
        
        /**
         * 检查是否已认证
         */
        async isAuthenticated() {
            return await this._sendRequest('IS_AUTHENTICATED');
        }
        
        /**
         * 检查是否已注册
         */
        async isRegistered() {
            return await this._sendRequest('IS_REGISTERED');
        }
        
        /**
         * 获取联系人信息
         */
        async getContact(contactId) {
            return await this._sendRequest('GET_CONTACT', { contactId });
        }
        
        /**
         * 获取所有群组
         */
        async getAllGroups() {
            return await this._sendRequest('GET_ALL_GROUPS');
        }
        
        /**
         * 获取所有联系人
         * @returns {Promise<Array>} 联系人列表
         */
        async getAllContacts() {
            return await this._sendRequest('GET_ALL_CONTACTS');
        }
        
        /**
         * 获取所有聊天（非群组）
         * @returns {Promise<Array>} 聊天列表
         */
        async getAllChats() {
            return await this._sendRequest('GET_ALL_CHATS');
        }
        
        /**
         * 获取未保存的联系人
         * @returns {Promise<Array>} 未保存联系人列表
         */
        async getUnsavedContacts() {
            return await this._sendRequest('GET_UNSAVED_CONTACTS');
        }
        
        // ========================================
        // Status API
        // ========================================
        
        /**
         * 发送文本状态
         * @param {string} text - 文本内容
         * @param {Object} options - 选项 {backgroundColor, font}
         * @returns {Promise} 发送结果
         */
        async sendTextStatus(text, options = {}) {
            return await this._sendRequest('SEND_TEXT_STATUS', { text, options });
        }
        
        /**
         * 发送图片状态
         * @param {File} file - 图片文件
         * @param {Object} options - 选项 {caption}
         * @returns {Promise} 发送结果
         */
        async sendImageStatus(file, options = {}) {
            // 读取文件数据
            const fileData = await this._readFileAsArrayBuffer(file);
            
            return await this._sendRequest('SEND_IMAGE_STATUS', {
                fileData: fileData,
                fileName: file.name,
                fileType: file.type,
                options
            });
        }
        
        /**
         * 发送视频状态
         * @param {File} file - 视频文件
         * @param {Object} options - 选项 {caption}
         * @returns {Promise} 发送结果
         */
        async sendVideoStatus(file, options = {}) {
            // 读取文件数据
            const fileData = await this._readFileAsArrayBuffer(file);
            
            return await this._sendRequest('SEND_VIDEO_STATUS', {
                fileData: fileData,
                fileName: file.name,
                fileType: file.type,
                options
            });
        }
        
        // ========================================
        // Chat API
        // ========================================

        /**
         * 获取当前活动聊天
         * @returns {Promise<Object|null>} 活动聊天对象，包含 chatId, name, isGroup 等信息
         */
        async getActiveChat() {
            return await this._sendRequest('GET_ACTIVE_CHAT');
        }

        /**
         * 获取聊天消息
         * @param {string} chatId - 聊天ID
         * @param {number} limit - 消息数量限制（默认20）
         * @returns {Promise<Array>} 消息数组
         */
        async getChatMessages(chatId, limit = 20) {
            return await this._sendRequest('GET_CHAT_MESSAGES', { chatId, limit });
        }

        /**
         * 发送文本消息
         * @param {string} chatId - 聊天ID
         * @param {string} text - 文本内容
         * @param {Object} options - 可选参数 {mentionedList: []}
         * @returns {Promise} 发送结果
         */
        async sendTextMessage(chatId, text, options = {}) {
            return await this._sendRequest('SEND_TEXT_MESSAGE', { chatId, text, options });
        }
        
        /**
         * 发送文件消息（图片、视频、音频、文档）
         * @param {string} chatId - 聊天ID
         * @param {File} file - 文件对象
         * @param {Object} options - 选项 {type, caption, filename}
         * @returns {Promise} 发送结果
         */
        async sendFileMessage(chatId, file, options = {}) {
            console.log('[WPP-Bridge-Client] 📎 发送文件消息:', {
                chatId,
                fileName: file.name,
                fileType: file.type,
                fileSize: file.size,
                options
            });
            
            // 读取文件为 ArrayBuffer（可以跨上下文传递）
            const fileData = await this._readFileAsArrayBuffer(file);
            
            return await this._sendRequest('SEND_FILE_MESSAGE', {
                chatId,
                fileData: fileData,
                fileName: file.name,
                fileType: file.type,
                fileSize: file.size,
                options: {
                    type: options.type || this._detectFileType(file),
                    caption: options.caption || '',
                    filename: options.filename || file.name,
                    ...options
                }
            });
        }
        
        /**
         * 检测文件类型
         * @private
         * @param {File} file - 文件对象
         * @returns {string} 文件类型 (image/video/audio/document)
         */
        _detectFileType(file) {
            const mimeType = file.type.toLowerCase();
            if (mimeType.startsWith('image/')) return 'image';
            if (mimeType.startsWith('video/')) return 'video';
            if (mimeType.startsWith('audio/')) return 'audio';
            return 'document';
        }
        
        /**
         * 读取文件为 ArrayBuffer
         * @private
         * @param {File} file - 文件对象
         * @returns {Promise<ArrayBuffer>}
         */
        _readFileAsArrayBuffer(file) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = () => reject(reader.error);
                reader.readAsArrayBuffer(file);
            });
        }
        
        /**
         * 获取群组参与者
         * @param {string} groupId - 群组ID
         * @returns {Promise<Object>} 包含群组信息和参与者列表
         */
        async getGroupParticipants(groupId) {
            return await this._sendRequest('GET_GROUP_PARTICIPANTS', { groupId });
        }
        
        /**
         * 获取联系人详细信息
         * @param {string} contactId - 联系人ID
         * @returns {Promise<Object>} 联系人信息
         */
        async getContactInfo(contactId) {
            return await this._sendRequest('GET_CONTACT_INFO', { contactId });
        }
        
        // ========================================
        // Group Edit API - 群组编辑
        // ========================================
        
        /**
         * 修改群组名称
         * @param {string} groupId - 群组ID
         * @param {string} subject - 新名称
         */
        async setGroupSubject(groupId, subject) {
            return await this._sendRequest('SET_GROUP_SUBJECT', { groupId, subject });
        }
        
        /**
         * 修改群组描述
         * @param {string} groupId - 群组ID
         * @param {string} description - 新描述
         */
        async setGroupDescription(groupId, description) {
            return await this._sendRequest('SET_GROUP_DESCRIPTION', { groupId, description });
        }
        
        /**
         * 修改群组头像
         * @param {string} groupId - 群组ID
         * @param {string} base64Image - Base64编码的图片
         */
        async setGroupPicture(groupId, base64Image) {
            return await this._sendRequest('SET_GROUP_PICTURE', { groupId, base64Image });
        }
        
        /**
         * 修改群组属性
         * @param {string} groupId - 群组ID
         * @param {string} property - 属性名
         * @param {any} value - 属性值
         */
        async setGroupProperty(groupId, property, value) {
            return await this._sendRequest('SET_GROUP_PROPERTY', { groupId, property, value });
        }
        
        /**
         * 添加群组成员
         * @param {string} groupId - 群组ID
         * @param {Array<string>} participants - 成员ID数组
         */
        async addGroupParticipants(groupId, participants) {
            return await this._sendRequest('ADD_GROUP_PARTICIPANTS', { groupId, participants });
        }
        
        /**
         * 提升群组管理员
         * @param {string} groupId - 群组ID
         * @param {Array<string>} participants - 成员ID数组
         */
        async promoteGroupParticipants(groupId, participants) {
            return await this._sendRequest('PROMOTE_GROUP_PARTICIPANTS', { groupId, participants });
        }
        
        /**
         * 退出群组
         * @param {string} groupId - 群组ID
         */
        async leaveGroup(groupId) {
            return await this._sendRequest('LEAVE_GROUP', { groupId });
        }
        
        /**
         * 通过邀请码加入群组
         * @param {string} inviteCode - 群组邀请码（22位字符）
         * @returns {Promise<Object>} 加入结果
         */
        async joinGroup(inviteCode) {
            return await this._sendRequest('JOIN_GROUP', { inviteCode });
        }
        
        /**
         * 获取群组邀请链接信息 - 复刻 WhatsAppNew 的 WUPE.wa.getLinkInfo
         * @param {string} inviteCode - 群组邀请码（22位字符，不含 https://chat.whatsapp.com/ 前缀）
         * @returns {Promise<Object>} 群组信息 { subject, id, desc, size, inviteCode }
         */
        async getGroupInfoFromInviteCode(inviteCode) {
            return await this._sendRequest('GET_GROUP_INFO_FROM_INVITE_CODE', { inviteCode });
        }
        
        /**
         * 创建群组 - 复刻 WhatsAppNew 的 WUPE.wa.createGrp
         * @param {string} groupName - 群组名称
         * @param {Array<string>} participants - 可选，初始成员ID数组
         * @returns {Promise<Object>} 创建结果 { success, groupId }
         */
        async createGroup(groupName, participants = []) {
            return await this._sendRequest('CREATE_GROUP', { groupName, participants });
        }
        
        /**
         * 设置群组图片 - 复刻 WhatsAppNew 的 WUPE.wa.setPic
         * @param {string} groupId - 群组ID
         * @param {string} imageData - Base64 图片数据
         * @param {string} thumbnail - 可选，缩略图 Base64 数据
         * @returns {Promise<Object>} 结果 { success }
         */
        async setGroupIcon(groupId, imageData, thumbnail = null) {
            return await this._sendRequest('SET_GROUP_ICON', { groupId, imageData, thumbnail });
        }
        
        /**
         * 执行自定义代码（高级用法）
         */
        async executeCustom(code, args = {}) {
            return await this._sendRequest('EXECUTE_CUSTOM', { code, args });
        }
        
        /**
         * 设置主题 - 复刻 WhatsAppNew 的 WUPE.opcoes.temaEscuro
         * @param {boolean|string} theme - true/'dark' 为深色, false/'light' 为浅色
         * @returns {Promise<Object>} 结果对象 { success, method, theme, isDark, methods }
         */
        async setTheme(theme) {
            // 支持布尔值和字符串两种格式
            // WhatsAppNew 使用布尔值: WUPE.opcoes.temaEscuro(!0) = dark, WUPE.opcoes.temaEscuro(!1) = light
            return await this._sendRequest('SET_THEME', { theme });
        }
    }
    
    // 创建全局单例
    window.WPPBridgeClient = new WPPBridgeClient();
    
    // 自动初始化
    window.WPPBridgeClient.init().then(() => {
        console.log('[WPP-Bridge-Client] ✅ 桥接客户端就绪');
        
        // 触发就绪事件
        document.dispatchEvent(new CustomEvent('wppBridgeClientReady'));
    }).catch(error => {
        console.error('[WPP-Bridge-Client] ❌ 桥接客户端初始化失败:', error);
    });
    
})(window);

