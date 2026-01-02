/**
 * WhatsUp+ Clone Group Core - 克隆群组核心模块
 * 一比一复刻 WhatsAppNew 的克隆群组功能
 * 
 * WhatsAppNew 核心流程:
 * 1. WUPE.wa.getLinkInfo(groupCode) - 获取群组信息
 * 2. WUPE.wa.createGrp(groupName, [currentUser]) - 创建新群组
 * 3. WUPE.wa.setDesc(groupId, description) - 设置群组描述
 * 4. WUPE.wa.setPic(groupId, image96, imageFull) - 设置群组图片
 * 
 * 更新: 添加直接 API 支持，通过注入脚本直接调用 WhatsApp 内部模块
 */

(function() {
    'use strict';

    console.log('[CloneGroupCore] 🚀 初始化克隆群组核心模块...');

    /**
     * 直接 API 通信层
     * 用于与注入到页面上下文的脚本通信
     */
    class DirectAPIClient {
        constructor() {
            this.pendingRequests = new Map();
            this.isReady = false;
            this.setupMessageListener();
        }

        /**
         * 设置消息监听器
         */
        setupMessageListener() {
            window.addEventListener('message', (event) => {
                if (event.source !== window) return;
                
                const data = event.data;
                if (data?.type !== 'WUPE_DIRECT_API_RESPONSE') return;

                const pending = this.pendingRequests.get(data.requestId);
                if (pending) {
                    this.pendingRequests.delete(data.requestId);
                    if (data.success) {
                        pending.resolve(data.data);
                    } else {
                        pending.reject(new Error(data.error || '未知错误'));
                    }
                }
            });

            // 监听 API 就绪事件
            window.addEventListener('WUPE_DIRECT_API_READY', (event) => {
                this.isReady = event.detail?.available || false;
                console.log('[DirectAPIClient] API 就绪状态:', this.isReady);
            });
        }

        /**
         * 生成请求 ID
         */
        generateRequestId() {
            return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }

        /**
         * 发送请求到注入脚本
         */
        async sendRequest(action, params = {}, timeout = 30000) {
            return new Promise((resolve, reject) => {
                const requestId = this.generateRequestId();
                
                // 设置超时
                const timeoutId = setTimeout(() => {
                    this.pendingRequests.delete(requestId);
                    reject(new Error(`请求超时: ${action}`));
                }, timeout);

                // 保存待处理请求
                this.pendingRequests.set(requestId, {
                    resolve: (data) => {
                        clearTimeout(timeoutId);
                        resolve(data);
                    },
                    reject: (error) => {
                        clearTimeout(timeoutId);
                        reject(error);
                    }
                });

                // 发送请求
                window.postMessage({
                    type: 'WUPE_DIRECT_API_REQUEST',
                    requestId,
                    action,
                    params
                }, '*');
            });
        }

        /**
         * 检查 API 是否可用
         */
        async checkAvailable() {
            try {
                const result = await this.sendRequest('isAvailable', {}, 5000);
                this.isReady = result?.available || false;
                return this.isReady;
            } catch (e) {
                this.isReady = false;
                return false;
            }
        }

        /**
         * 获取群组信息
         */
        async getGroupInfo(inviteCode) {
            return await this.sendRequest('getGroupInfo', { inviteCode });
        }

        /**
         * 创建群组
         */
        async createGroup(name, options = {}) {
            return await this.sendRequest('createGroup', { name, options });
        }

        /**
         * 设置群组描述
         */
        async setGroupDescription(groupId, description, prevDescId = '') {
            return await this.sendRequest('setDescription', { groupId, description, prevDescId });
        }

        /**
         * 设置群组图片
         */
        async setGroupPicture(groupId, thumbnail, fullImage) {
            return await this.sendRequest('setPicture', { groupId, thumbnail, fullImage });
        }

        /**
         * 设置群组属性
         */
        async setGroupProperty(groupId, property, value) {
            return await this.sendRequest('setProperty', { groupId, property, value });
        }

        /**
         * 获取群组元数据
         */
        async getGroupMetadata(groupId) {
            return await this.sendRequest('getMetadata', { groupId });
        }

        /**
         * 获取群组图片 URL
         */
        async getGroupPictureUrl(inviteCode, groupId) {
            return await this.sendRequest('getGroupPictureUrl', { inviteCode, groupId });
        }

        /**
         * 打开群组编辑界面
         */
        async openGroupDraw(groupId) {
            return await this.sendRequest('openGroupDraw', { groupId });
        }
    }

    // 创建直接 API 客户端实例
    const directAPIClient = new DirectAPIClient();

    /**
     * 链接解析器
     * 负责从各种格式的邀请链接中提取邀请码
     */
    class LinkParser {
        /**
         * 从邀请链接提取邀请码
         * 支持格式:
         * - https://chat.whatsapp.com/ABC123
         * - https://wa.me/ABC123
         * - chat.whatsapp.com/ABC123
         * - wa.me/ABC123
         * - ABC123 (纯邀请码)
         * 
         * @param {string} link - 邀请链接或邀请码
         * @returns {string|null} 邀请码，如果无法解析则返回 null
         */
        static extractInviteCode(link) {
            if (!link || typeof link !== 'string') {
                return null;
            }

            // 去除首尾空白
            link = link.trim();

            if (!link) {
                return null;
            }

            // 模式1: 完整 URL - https://chat.whatsapp.com/XXXXX
            const chatWhatsappPattern = /(?:https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9]+)/i;
            let match = link.match(chatWhatsappPattern);
            if (match && match[1]) {
                return match[1];
            }

            // 模式2: 短链接 - https://wa.me/XXXXX (群组邀请)
            const waMePattern = /(?:https?:\/\/)?wa\.me\/([A-Za-z0-9]+)/i;
            match = link.match(waMePattern);
            if (match && match[1]) {
                return match[1];
            }

            // 模式3: 纯邀请码 - 只包含字母数字的字符串
            // WhatsApp 邀请码通常是 22 个字符，但我们放宽限制
            const pureCodePattern = /^[A-Za-z0-9]{10,30}$/;
            if (pureCodePattern.test(link)) {
                return link;
            }

            // 无法解析
            return null;
        }
    }

    /**
     * 命名生成器
     * 负责按照 WhatsAppNew 的规则生成新群组名称
     */
    class NameGenerator {
        /**
         * 解析群组名称中的基础名和序号
         * 
         * @param {string} name - 群组名称
         * @returns {{ baseName: string, number: number }} 基础名和序号
         */
        static parseGroupName(name) {
            if (!name || typeof name !== 'string') {
                return { baseName: '', number: 0 };
            }

            // 匹配格式: "群组名 #数字" 或 "群组名#数字"
            const match = name.match(/^(.+?)\s*#(\d+)$/);
            if (match) {
                return {
                    baseName: match[1].trim(),
                    number: parseInt(match[2], 10)
                };
            }

            // 没有序号
            return {
                baseName: name.trim(),
                number: 0
            };
        }

        /**
         * 生成克隆群组名称
         * 规则:
         * - "群组名" + 克隆序号 1 -> "群组名 #1"
         * - "群组名 #3" + 克隆序号 2 -> "群组名 #5"
         * 
         * @param {string} originalName - 原始群组名称
         * @param {number} cloneIndex - 克隆序号 (从 1 开始)
         * @returns {string} 新群组名称
         */
        static generateCloneName(originalName, cloneIndex) {
            const { baseName, number } = this.parseGroupName(originalName);
            
            if (!baseName) {
                return `群组 #${cloneIndex}`;
            }

            const newNumber = number + cloneIndex;
            return `${baseName} #${newNumber}`;
        }
    }

    /**
     * 图片处理器
     * 负责下载和处理群组图片
     */
    class ImageProcessor {
        /**
         * 从邀请码获取图片 URL
         * 
         * @param {string} inviteCode - 邀请码
         * @returns {string} 图片 URL
         */
        static getImageUrl(inviteCode) {
            return `https://web.whatsapp.com/invite/icon/${inviteCode}`;
        }

        /**
         * 下载图片并转换为 base64
         * 
         * @param {string} url - 图片 URL
         * @returns {Promise<string|null>} base64 编码的图片数据
         */
        static async fetchImageAsBase64(url) {
            try {
                const response = await fetch(url);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                const blob = await response.blob();
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });
            } catch (error) {
                console.error('[ImageProcessor] 下载图片失败:', error);
                return null;
            }
        }

        /**
         * 调整图片大小
         * 
         * @param {string} base64 - base64 编码的图片
         * @param {number} width - 目标宽度
         * @param {number} height - 目标高度
         * @returns {Promise<string>} 调整后的 base64 图片
         */
        static async resizeImage(base64, width, height) {
            return new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);
                    resolve(canvas.toDataURL('image/jpeg'));
                };
                img.onerror = reject;
                img.src = base64;
            });
        }
    }

    // 导出工具类到全局
    window.LinkParser = LinkParser;
    window.NameGenerator = NameGenerator;
    window.ImageProcessor = ImageProcessor;

    /**
     * 克隆群组核心类
     */
    class CloneGroupCore {
        constructor() {
            this.isCloning = false;
            this.cloneTimers = [];
            this.currentUser = null;
            this.directAPI = directAPIClient;
            this.useDirectAPI = true; // 默认启用直接 API
        }

        /**
         * 初始化
         */
        async init() {
            console.log('[CloneGroupCore] 📋 初始化...');
            
            // 获取当前用户
            await this.getCurrentUser();
            
            // 检查直接 API 是否可用
            await this.checkDirectAPIAvailable();
            
            console.log('[CloneGroupCore] ✅ 初始化完成');
        }

        /**
         * 检查直接 API 是否可用
         */
        async checkDirectAPIAvailable() {
            try {
                // 等待一小段时间让注入脚本初始化
                await new Promise(resolve => setTimeout(resolve, 1000));
                
                const available = await this.directAPI.checkAvailable();
                this.useDirectAPI = available;
                console.log('[CloneGroupCore] 直接 API 可用:', available);
                return available;
            } catch (e) {
                console.warn('[CloneGroupCore] 直接 API 检查失败:', e.message);
                this.useDirectAPI = false;
                return false;
            }
        }

        /**
         * 获取当前用户 ID
         */
        async getCurrentUser() {
            try {
                // 方法1: WPP.conn.getMyUserId
                if (window.WPP?.conn?.getMyUserId) {
                    const wid = window.WPP.conn.getMyUserId();
                    if (wid) {
                        this.currentUser = wid._serialized || `${wid.user}@${wid.server}`;
                        console.log('[CloneGroupCore] ✅ 获取当前用户 (WPP):', this.currentUser);
                        return this.currentUser;
                    }
                }

                // 方法2: Store.User
                if (window.Store?.User?.getMaybeMeUser) {
                    const me = window.Store.User.getMaybeMeUser();
                    if (me) {
                        this.currentUser = me._serialized || `${me.user}@${me.server}`;
                        console.log('[CloneGroupCore] ✅ 获取当前用户 (Store):', this.currentUser);
                        return this.currentUser;
                    }
                }

                // 方法3: WPPBridgeClient
                if (window.WPPBridgeClient?.getMyUserId) {
                    const result = await window.WPPBridgeClient.getMyUserId();
                    if (result) {
                        this.currentUser = result._serialized || result;
                        console.log('[CloneGroupCore] ✅ 获取当前用户 (Bridge):', this.currentUser);
                        return this.currentUser;
                    }
                }

                console.warn('[CloneGroupCore] ⚠️ 无法获取当前用户');
                return null;
            } catch (error) {
                console.error('[CloneGroupCore] ❌ 获取当前用户失败:', error);
                return null;
            }
        }

        /**
         * 从邀请链接获取群组信息
         * 复刻 WhatsAppNew: WUPE.wa.getLinkInfo(groupCode)
         */
        async getGroupInfoFromLink(groupCode) {
            // 使用 LinkParser 提取邀请码
            const inviteCode = LinkParser.extractInviteCode(groupCode);
            if (!inviteCode) {
                throw new Error('无效的群组邀请链接');
            }
            
            console.log('[CloneGroupCore] 🔍 获取群组信息:', inviteCode);

            try {
                // 🔑 方法0: 使用直接 API (最推荐) - 直接调用 WhatsApp 内部模块
                if (this.useDirectAPI) {
                    try {
                        console.log('[CloneGroupCore] 尝试直接 API (WhatsApp 内部模块)...');
                        const info = await this.directAPI.getGroupInfo(inviteCode);
                        if (info && info.subject) {
                            console.log('[CloneGroupCore] ✅ 直接 API 获取成功:', info);
                            return {
                                subject: info.subject,
                                id: info.id,
                                desc: info.desc || '',
                                size: info.size || 0,
                                inviteCode: inviteCode,
                                announce: info.announce,
                                restrict: info.restrict,
                                descId: info.descId || '',
                                _raw: info._raw
                            };
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] 直接 API 方法失败:', e.message);
                    }
                }

                // 🔑 方法1: 使用 WPPBridgeClient (跨上下文桥接) - 备用方法
                // 这是解决 Chrome Extension 上下文隔离问题的关键方法
                if (window.WPPBridgeClient?.getGroupInfoFromInviteCode) {
                    try {
                        console.log('[CloneGroupCore] 尝试 WPPBridgeClient.getGroupInfoFromInviteCode (桥接方法)...');
                        const info = await window.WPPBridgeClient.getGroupInfoFromInviteCode(inviteCode);
                        if (info && info.subject) {
                            console.log('[CloneGroupCore] ✅ WPPBridgeClient 获取成功:', info);
                            return {
                                subject: info.subject,
                                id: info.id,
                                desc: info.desc || '',
                                size: info.size || 0,
                                inviteCode: inviteCode,
                                _raw: info
                            };
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] WPPBridgeClient 方法失败:', e.message);
                    }
                }

                // 方法2: 使用 WhatsAppNew 的底层方法 (WAComms.sendSmaxStanza)
                // 注意: 这个方法在 content script 中可能无法访问 window.require
                try {
                    console.log('[CloneGroupCore] 尝试 WAComms.sendSmaxStanza (WhatsAppNew 方法)...');
                    const WAComms = window.require?.('WAComms');
                    const WAWap = window.require?.('WAWap');
                    
                    if (WAComms?.sendSmaxStanza && WAWap?.wap && WAWap?.G_US && WAWap?.generateId) {
                        const result = await WAComms.sendSmaxStanza(WAWap.wap("iq", {
                            type: "get",
                            xmlns: "w:g2",
                            to: WAWap.G_US,
                            id: WAWap.generateId()
                        }, WAWap.wap("invite", {
                            code: inviteCode
                        })));
                        
                        if (result && result.content && result.content[0]?.attrs) {
                            const attrs = result.content[0].attrs;
                            console.log('[CloneGroupCore] ✅ WAComms 获取成功:', attrs);
                            return {
                                subject: attrs.subject || '未知群组',
                                id: attrs.id ? `${attrs.id}@g.us` : `${inviteCode}@g.us`,
                                desc: result.groupMetadata?.__x_desc || result.groupMetadata?.desc || '',
                                size: attrs.size || result.groupMetadata?.__x_size || 0,
                                inviteCode: inviteCode,
                                _raw: result
                            };
                        }
                    }
                } catch (e) {
                    console.warn('[CloneGroupCore] WAComms 方法失败:', e.message);
                }

                // 方法0.5: 使用 WUPE.wa.getLinkInfo (如果 WhatsAppNew 已加载)
                if (window.WUPE?.wa?.getLinkInfo) {
                    try {
                        console.log('[CloneGroupCore] 尝试 WUPE.wa.getLinkInfo...');
                        const result = await window.WUPE.wa.getLinkInfo(inviteCode);
                        if (result && result.content && result.content[0]?.attrs) {
                            const attrs = result.content[0].attrs;
                            console.log('[CloneGroupCore] ✅ WUPE.wa.getLinkInfo 获取成功:', attrs);
                            return {
                                subject: attrs.subject || '未知群组',
                                id: attrs.id ? `${attrs.id}@g.us` : `${inviteCode}@g.us`,
                                desc: result.groupMetadata?.__x_desc || result.groupMetadata?.desc || '',
                                size: attrs.size || result.groupMetadata?.__x_size || 0,
                                inviteCode: inviteCode,
                                _raw: result
                            };
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] WUPE.wa.getLinkInfo 方法失败:', e.message);
                    }
                }

                // 方法0.6: 使用 WUPE.infoGroup.queryGroupInviteInfo
                if (window.WUPE?.infoGroup?.queryGroupInviteInfo) {
                    try {
                        console.log('[CloneGroupCore] 尝试 WUPE.infoGroup.queryGroupInviteInfo...');
                        const result = await window.WUPE.infoGroup.queryGroupInviteInfo(inviteCode);
                        if (result) {
                            console.log('[CloneGroupCore] ✅ WUPE.infoGroup 获取成功:', result);
                            return {
                                subject: result.subject || result.groupMetadata?.subject || '未知群组',
                                id: result.groupMetadata?.id?._serialized || `${inviteCode}@g.us`,
                                desc: result.groupMetadata?.__x_desc || result.groupMetadata?.desc || '',
                                size: result.groupMetadata?.__x_size || result.groupMetadata?.size || 0,
                                inviteCode: inviteCode,
                                _raw: result
                            };
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] WUPE.infoGroup 方法失败:', e.message);
                    }
                }

                // 方法1: WPP.group.getGroupInfoFromInviteCode (推荐)
                if (window.WPP?.group?.getGroupInfoFromInviteCode) {
                    try {
                        console.log('[CloneGroupCore] 尝试 WPP.group.getGroupInfoFromInviteCode...');
                        const info = await window.WPP.group.getGroupInfoFromInviteCode(inviteCode);
                        if (info) {
                            console.log('[CloneGroupCore] ✅ WPP 获取成功:', info);
                            return this.normalizeGroupInfo(info, inviteCode);
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] WPP 方法失败:', e.message);
                    }
                }

                // 方法2: Store.GroupInvite.queryGroupInvite
                if (window.Store?.GroupInvite?.queryGroupInvite) {
                    try {
                        console.log('[CloneGroupCore] 尝试 Store.GroupInvite.queryGroupInvite...');
                        const info = await window.Store.GroupInvite.queryGroupInvite(inviteCode);
                        if (info) {
                            console.log('[CloneGroupCore] ✅ Store 获取成功:', info);
                            return this.normalizeGroupInfo(info, inviteCode);
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] Store 方法失败:', e.message);
                    }
                }

                // 方法3: WPPBridgeClient
                if (window.WPPBridgeClient?.getGroupInfoFromInviteCode) {
                    try {
                        console.log('[CloneGroupCore] 尝试 WPPBridgeClient...');
                        const info = await window.WPPBridgeClient.getGroupInfoFromInviteCode(inviteCode);
                        if (info) {
                            console.log('[CloneGroupCore] ✅ Bridge 获取成功:', info);
                            return this.normalizeGroupInfo(info, inviteCode);
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] Bridge 方法失败:', e.message);
                    }
                }

                // 方法4: 使用 window.require 直接调用 WAWebGroupInviteJob
                try {
                    console.log('[CloneGroupCore] 尝试 WAWebGroupInviteJob...');
                    const GroupInviteJob = window.require?.('WAWebGroupInviteJob');
                    if (GroupInviteJob?.queryGroupInvite) {
                        const info = await GroupInviteJob.queryGroupInvite(inviteCode);
                        if (info) {
                            console.log('[CloneGroupCore] ✅ WAWebGroupInviteJob 获取成功:', info);
                            return this.normalizeGroupInfo(info, inviteCode);
                        }
                    }
                } catch (e) {
                    console.warn('[CloneGroupCore] WAWebGroupInviteJob 方法失败:', e.message);
                }

                throw new Error('无法获取群组信息，所有方法都失败了');

            } catch (error) {
                console.error('[CloneGroupCore] ❌ 获取群组信息失败:', error);
                throw error;
            }
        }

        /**
         * 标准化群组信息
         */
        normalizeGroupInfo(info, inviteCode) {
            // WhatsAppNew 格式: { subject, id, desc, size, ... }
            return {
                subject: info.subject || info.name || info.groupName || '未知群组',
                id: info.id?._serialized || info.id || `${inviteCode}@g.us`,
                desc: info.desc || info.description || info.descriptionText || '',
                size: info.size || info.participants?.length || 0,
                inviteCode: inviteCode,
                // 原始数据
                _raw: info
            };
        }

        /**
         * 创建新群组
         * 只使用 WPPBridgeClient - 通过桥接调用 WhatsApp 内部模块
         */
        async createGroup(groupName) {
            console.log('[CloneGroupCore] 📝 创建群组:', groupName);

            if (!window.WPPBridgeClient?.createGroup) {
                throw new Error('WPPBridgeClient.createGroup 不可用');
            }

            console.log('[CloneGroupCore] 使用 WPPBridgeClient.createGroup...');
            const result = await window.WPPBridgeClient.createGroup(groupName, []);
            
            if (!result || !result.success) {
                throw new Error(result?.error || '创建群组失败');
            }
            
            if (!result.groupId) {
                console.error('[CloneGroupCore] 创建结果:', result);
                throw new Error('无法从创建结果中获取群组 ID');
            }
            
            console.log('[CloneGroupCore] ✅ 创建群组成功:', result.groupId);
            return result.groupId;
        }

        /**
         * 设置群组描述
         * 复刻 WhatsAppNew: WUPE.wa.setDesc(groupId, description)
         */
        async setGroupDescription(groupId, description) {
            if (!description) {
                console.log('[CloneGroupCore] ⏭️ 跳过设置描述（无描述）');
                return true;
            }

            console.log('[CloneGroupCore] 📝 设置群组描述:', groupId);

            try {
                // 🔑 方法0: 使用直接 API (最推荐) - 直接调用 WhatsApp 内部模块
                if (this.useDirectAPI) {
                    try {
                        console.log('[CloneGroupCore] 尝试直接 API 设置描述...');
                        // 先获取群组元数据以获取 descId
                        let prevDescId = '';
                        try {
                            const metadata = await this.directAPI.getGroupMetadata(groupId);
                            prevDescId = metadata?.descId || '';
                        } catch (e) {
                            console.warn('[CloneGroupCore] 获取群组元数据失败:', e.message);
                        }
                        
                        const result = await this.directAPI.setGroupDescription(groupId, description, prevDescId);
                        if (result) {
                            console.log('[CloneGroupCore] ✅ 直接 API 设置描述成功');
                            return true;
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] 直接 API 设置描述失败:', e.message);
                    }
                }

                // 方法1: 使用 WhatsAppNew 的 WUPE.wa.setDesc
                if (window.WUPE?.wa?.setDesc) {
                    try {
                        console.log('[CloneGroupCore] 尝试 WUPE.wa.setDesc...');
                        const chat = window.WUPE?.chat?.chat?.()?.get?.(groupId);
                        if (chat) {
                            const metadata = window.WUPE?.wa?.gmd?.(groupId);
                            const newId = window.WUPE?.wa?.getNewId?.() || Date.now().toString();
                            const descId = metadata?.descId || '';
                            await window.WUPE.wa.setDesc(chat.id, description, newId, descId);
                            console.log('[CloneGroupCore] ✅ WUPE.wa.setDesc 设置描述成功');
                            return true;
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] WUPE.wa.setDesc 失败:', e.message);
                    }
                }

                // 方法0.5: 使用 WUPE.GroupDesc.setGroupDesc
                if (window.WUPE?.GroupDesc?.setGroupDesc) {
                    try {
                        console.log('[CloneGroupCore] 尝试 WUPE.GroupDesc.setGroupDesc...');
                        const contact = window.WUPE?.wa?.getContact?.(groupId);
                        if (contact) {
                            await window.WUPE.GroupDesc.setGroupDesc(contact.id, description);
                            console.log('[CloneGroupCore] ✅ WUPE.GroupDesc.setGroupDesc 设置描述成功');
                            return true;
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] WUPE.GroupDesc.setGroupDesc 失败:', e.message);
                    }
                }

                // 方法0.6: 使用 WAWebGroupModifyInfoJob
                try {
                    console.log('[CloneGroupCore] 尝试 WAWebGroupModifyInfoJob...');
                    const GroupModifyInfoJob = window.require?.('WAWebGroupModifyInfoJob');
                    if (GroupModifyInfoJob?.setGroupDescription) {
                        const newId = Date.now().toString();
                        await GroupModifyInfoJob.setGroupDescription(groupId, description, newId, '');
                        console.log('[CloneGroupCore] ✅ WAWebGroupModifyInfoJob 设置描述成功');
                        return true;
                    }
                } catch (e) {
                    console.warn('[CloneGroupCore] WAWebGroupModifyInfoJob 失败:', e.message);
                }

                // 方法1: WPP.group.setDescription
                if (window.WPP?.group?.setDescription) {
                    try {
                        console.log('[CloneGroupCore] 尝试 WPP.group.setDescription...');
                        await window.WPP.group.setDescription(groupId, description);
                        console.log('[CloneGroupCore] ✅ WPP 设置描述成功');
                        return true;
                    } catch (e) {
                        console.warn('[CloneGroupCore] WPP.group.setDescription 失败:', e.message);
                    }
                }

                // 方法2: Store.GroupMetadata + Wap.setGroupDescription
                if (window.Store?.Wap?.setGroupDescription) {
                    try {
                        console.log('[CloneGroupCore] 尝试 Store.Wap.setGroupDescription...');
                        const chat = window.Store?.Chat?.get(groupId);
                        if (chat) {
                            const metadata = await window.Store.GroupMetadata?.find(groupId);
                            const descId = metadata?.descId || '';
                            const newId = window.Store?.MsgKey?.newId?.() || Date.now().toString();
                            await window.Store.Wap.setGroupDescription(groupId, description, newId, descId);
                            console.log('[CloneGroupCore] ✅ Store 设置描述成功');
                            return true;
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] Store.Wap.setGroupDescription 失败:', e.message);
                    }
                }

                // 方法3: WPPBridgeClient
                if (window.WPPBridgeClient?.setGroupDescription) {
                    try {
                        console.log('[CloneGroupCore] 尝试 WPPBridgeClient.setGroupDescription...');
                        await window.WPPBridgeClient.setGroupDescription(groupId, description);
                        console.log('[CloneGroupCore] ✅ Bridge 设置描述成功');
                        return true;
                    } catch (e) {
                        console.warn('[CloneGroupCore] WPPBridgeClient.setGroupDescription 失败:', e.message);
                    }
                }

                console.warn('[CloneGroupCore] ⚠️ 无法设置群组描述');
                return false;

            } catch (error) {
                console.error('[CloneGroupCore] ❌ 设置群组描述失败:', error);
                return false;
            }
        }

        /**
         * 设置群组图片
         * 复刻 WhatsAppNew: WUPE.wa.setPic(groupId, image96, imageFull)
         * @param {string} groupId - 新群组 ID
         * @param {string} inviteCode - 源群组邀请码
         * @param {string} sourceGroupId - 源群组 ID (用于获取图片)
         */
        async setGroupPicture(groupId, inviteCode, sourceGroupId = null) {
            console.log('[CloneGroupCore] 🖼️ 设置群组图片:', groupId);

            try {
                let imageUrl = null;
                
                // 🔑 方法0: 使用直接 API 获取图片 URL (WhatsAppNew 方法)
                if (this.useDirectAPI && sourceGroupId) {
                    try {
                        console.log('[CloneGroupCore] 尝试直接 API 获取图片 URL...');
                        const picResult = await this.directAPI.getGroupPictureUrl(inviteCode, sourceGroupId);
                        if (picResult?.url) {
                            imageUrl = picResult.url;
                            console.log('[CloneGroupCore] ✅ 直接 API 获取图片 URL 成功:', imageUrl);
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] 直接 API 获取图片 URL 失败:', e.message);
                    }
                }
                
                // 备用方法: 使用默认 URL 格式
                if (!imageUrl) {
                    imageUrl = ImageProcessor.getImageUrl(inviteCode);
                    console.log('[CloneGroupCore] 使用备用图片 URL:', imageUrl);
                }

                // 下载图片并转换为 base64
                const imageData = await ImageProcessor.fetchImageAsBase64(imageUrl);
                if (!imageData) {
                    console.warn('[CloneGroupCore] ⚠️ 无法获取群组图片');
                    return false;
                }

                // 生成 96x96 缩略图
                const thumbnail = await ImageProcessor.resizeImage(imageData, 96, 96);
                
                // 提取 base64 数据（去掉 data:image/xxx;base64, 前缀）
                const base64Full = imageData.split(',')[1] || imageData;
                const base64Thumb = thumbnail.split(',')[1] || thumbnail;

                // 🔑 方法0: 使用直接 API (最推荐) - 直接调用 WhatsApp 内部模块
                if (this.useDirectAPI) {
                    try {
                        console.log('[CloneGroupCore] 尝试直接 API 设置图片...');
                        const result = await this.directAPI.setGroupPicture(groupId, base64Thumb, base64Full);
                        if (result) {
                            console.log('[CloneGroupCore] ✅ 直接 API 设置图片成功');
                            return true;
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] 直接 API 设置图片失败:', e.message);
                    }
                }

                // 🔑 方法1: 使用 WPPBridgeClient (跨上下文桥接) - 备用方法
                if (window.WPPBridgeClient?.setGroupIcon) {
                    try {
                        console.log('[CloneGroupCore] 尝试 WPPBridgeClient.setGroupIcon (桥接方法)...');
                        const result = await window.WPPBridgeClient.setGroupIcon(groupId, imageData, thumbnail);
                        if (result && result.success) {
                            console.log('[CloneGroupCore] ✅ WPPBridgeClient 设置图片成功');
                            return true;
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] WPPBridgeClient.setGroupIcon 失败:', e.message);
                    }
                }

                // 方法2: 使用 WhatsAppNew 的 WUPE.wa.setPic
                if (window.WUPE?.wa?.setPic) {
                    try {
                        console.log('[CloneGroupCore] 尝试 WUPE.wa.setPic...');
                        const contact = window.WUPE?.wa?.getContact?.(groupId);
                        if (contact) {
                            await window.WUPE.wa.setPic(contact.id, base64Thumb, base64Full);
                            console.log('[CloneGroupCore] ✅ WUPE.wa.setPic 设置图片成功');
                            return true;
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] WUPE.wa.setPic 失败:', e.message);
                    }
                }

                // 方法2: 使用 WUPE.Wap.sendSetPicture
                if (window.WUPE?.Wap?.sendSetPicture) {
                    try {
                        console.log('[CloneGroupCore] 尝试 WUPE.Wap.sendSetPicture...');
                        await window.WUPE.Wap.sendSetPicture(groupId, thumbnail, imageData);
                        console.log('[CloneGroupCore] ✅ WUPE.Wap.sendSetPicture 设置图片成功');
                        return true;
                    } catch (e) {
                        console.warn('[CloneGroupCore] WUPE.Wap.sendSetPicture 失败:', e.message);
                    }
                }

                // 方法3: WPP.group.setIcon
                if (window.WPP?.group?.setIcon) {
                    try {
                        console.log('[CloneGroupCore] 尝试 WPP.group.setIcon...');
                        await window.WPP.group.setIcon(groupId, imageData);
                        console.log('[CloneGroupCore] ✅ WPP 设置图片成功');
                        return true;
                    } catch (e) {
                        console.warn('[CloneGroupCore] WPP.group.setIcon 失败:', e.message);
                    }
                }

                // 方法4: Store.Wap.sendSetPicture
                if (window.Store?.Wap?.sendSetPicture) {
                    try {
                        console.log('[CloneGroupCore] 尝试 Store.Wap.sendSetPicture...');
                        await window.Store.Wap.sendSetPicture(groupId, thumbnail, imageData);
                        console.log('[CloneGroupCore] ✅ Store 设置图片成功');
                        return true;
                    } catch (e) {
                        console.warn('[CloneGroupCore] Store.Wap.sendSetPicture 失败:', e.message);
                    }
                }

                // 方法5: 旧的 WPPBridgeClient (备用)
                if (window.WPPBridgeClient?.setGroupPicture) {
                    try {
                        console.log('[CloneGroupCore] 尝试 WPPBridgeClient.setGroupIcon...');
                        await window.WPPBridgeClient.setGroupIcon(groupId, imageData);
                        console.log('[CloneGroupCore] ✅ Bridge 设置图片成功');
                        return true;
                    } catch (e) {
                        console.warn('[CloneGroupCore] WPPBridgeClient.setGroupIcon 失败:', e.message);
                    }
                }

                console.warn('[CloneGroupCore] ⚠️ 无法设置群组图片');
                return false;

            } catch (error) {
                console.error('[CloneGroupCore] ❌ 设置群组图片失败:', error);
                return false;
            }
        }

        /**
         * 执行单个群组克隆
         * 复刻 WhatsAppNew 的 Uf 函数
         * 
         * 完整流程:
         * 1. 获取源群组信息
         * 2. 创建新群组（使用 NameGenerator 生成名称）
         * 3. 等待 1500ms 后设置描述
         * 4. 等待 1500ms 后设置图片
         * 5. 等待 1500ms 后设置属性 (restrict=1)
         * 6. 打开群组编辑界面
         */
        async cloneSingleGroup(sourceInfo, index, onStepProgress) {
            console.log(`[CloneGroupCore] 🔄 克隆群组 #${index}:`, sourceInfo.subject);

            try {
                // 使用 NameGenerator 生成新群组名称
                const newGroupName = NameGenerator.generateCloneName(sourceInfo.subject, index);
                console.log('[CloneGroupCore] 新群组名称:', newGroupName);

                // 步骤1: 创建群组
                if (onStepProgress) onStepProgress('creating', '正在创建群组...');
                const newGroupId = await this.createGroup(newGroupName);
                if (!newGroupId) {
                    throw new Error('创建群组失败');
                }
                console.log('[CloneGroupCore] ✅ 群组创建成功:', newGroupId);

                // 等待群组创建完成
                await this.sleep(1500);

                // 步骤2: 设置群组描述（如果源群组有描述）
                if (sourceInfo.desc) {
                    if (onStepProgress) onStepProgress('description', '正在设置群组描述...');
                    const descResult = await this.setGroupDescription(newGroupId, sourceInfo.desc);
                    if (descResult) {
                        console.log('[CloneGroupCore] ✅ 群组描述设置成功');
                        // 显示 Toast 通知
                        this.showToast('已设置群组描述');
                    }
                    await this.sleep(1500);
                } else {
                    console.log('[CloneGroupCore] ⏭️ 跳过描述设置（源群组无描述）');
                }

                // 步骤3: 设置群组图片（如果源群组有图片）
                if (sourceInfo.inviteCode) {
                    if (onStepProgress) onStepProgress('picture', '正在设置群组图片...');
                    // 传入源群组 ID 以便使用 WAWebGroupInviteProfilePicJob 获取图片
                    const picResult = await this.setGroupPicture(newGroupId, sourceInfo.inviteCode, sourceInfo.id);
                    if (picResult) {
                        console.log('[CloneGroupCore] ✅ 群组图片设置成功');
                        // 显示 Toast 通知
                        this.showToast('已设置群组图片');
                    }
                    await this.sleep(1500);
                } else {
                    console.log('[CloneGroupCore] ⏭️ 跳过图片设置（无邀请码）');
                }

                // 步骤4: 设置群组属性 (restrict=1，仅管理员可编辑)
                if (onStepProgress) onStepProgress('property', '正在设置群组属性...');
                const propResult = await this.setGroupProperty(newGroupId, 'restrict', 1);
                if (propResult) {
                    console.log('[CloneGroupCore] ✅ 群组属性设置成功');
                }
                await this.sleep(1500);

                // 步骤5: 打开群组编辑界面
                if (onStepProgress) onStepProgress('openDraw', '正在打开群组编辑界面...');
                const openResult = await this.openGroupDraw(newGroupId);
                if (openResult) {
                    console.log('[CloneGroupCore] ✅ 群组编辑界面已打开');
                }

                console.log(`[CloneGroupCore] ✅ 群组克隆完成: ${newGroupName}`);
                
                // 显示完成通知
                this.showToast(`克隆成功: ${newGroupName}`);

                return {
                    success: true,
                    groupId: newGroupId,
                    groupName: newGroupName
                };

            } catch (error) {
                console.error(`[CloneGroupCore] ❌ 克隆群组 #${index} 失败:`, error);
                throw error;
            }
        }

        /**
         * 设置群组属性
         * 只使用 WPPBridgeClient - 直接 API 方式不稳定
         * @param {string} groupId - 群组 ID
         * @param {string} property - 属性名 ('restrict' | 'announce')
         * @param {number} value - 属性值
         */
        async setGroupProperty(groupId, property, value) {
            console.log('[CloneGroupCore] ⚙️ 设置群组属性:', groupId, property, value);

            try {
                // 只使用 WPPBridgeClient - 最稳定的方式
                if (window.WPPBridgeClient?.setGroupProperty) {
                    try {
                        await window.WPPBridgeClient.setGroupProperty(groupId, property, value);
                        console.log('[CloneGroupCore] ✅ 设置属性成功');
                        return true;
                    } catch (e) {
                        console.warn('[CloneGroupCore] 设置属性失败:', e.message);
                    }
                }

                console.warn('[CloneGroupCore] ⚠️ WPPBridgeClient.setGroupProperty 不可用');
                return false;
            } catch (error) {
                console.error('[CloneGroupCore] ❌ 设置群组属性失败:', error);
                return false;
            }
        }

        /**
         * 打开群组编辑界面
         * @param {string} groupId - 群组 ID
         */
        async openGroupDraw(groupId) {
            console.log('[CloneGroupCore] 📝 打开群组编辑界面:', groupId);

            try {
                // 使用直接 API
                if (this.useDirectAPI) {
                    try {
                        const result = await this.directAPI.openGroupDraw(groupId);
                        if (result) {
                            console.log('[CloneGroupCore] ✅ 直接 API 打开编辑界面成功');
                            return true;
                        }
                    } catch (e) {
                        console.warn('[CloneGroupCore] 直接 API 打开编辑界面失败:', e.message);
                    }
                }

                // 备用方法: WPPBridgeClient
                if (window.WPPBridgeClient?.openChat) {
                    try {
                        await window.WPPBridgeClient.openChat(groupId);
                        console.log('[CloneGroupCore] ✅ Bridge 打开聊天成功');
                        return true;
                    } catch (e) {
                        console.warn('[CloneGroupCore] Bridge 打开聊天失败:', e.message);
                    }
                }

                console.warn('[CloneGroupCore] ⚠️ 无法打开群组编辑界面');
                return false;
            } catch (error) {
                console.error('[CloneGroupCore] ❌ 打开群组编辑界面失败:', error);
                return false;
            }
        }

        /**
         * 显示 Toast 通知
         * @param {string} message - 通知消息
         */
        showToast(message) {
            try {
                // 尝试使用 toastr
                if (window.toastr?.success) {
                    window.toastr.success(message);
                    return;
                }
                
                // 尝试使用 WUPE.toast
                if (window.WUPE?.toast) {
                    window.WUPE.toast(message);
                    return;
                }

                // 备用: 使用 console.log
                console.log('[CloneGroupCore] 📢', message);
            } catch (e) {
                console.log('[CloneGroupCore] 📢', message);
            }
        }

        /**
         * 执行批量克隆
         * @param {string} groupCode - 群组邀请码
         * @param {number} count - 克隆数量
         * @param {object} timeRange - 时间间隔 { from, to }
         * @param {function} onProgress - 进度回调
         */
        async cloneGroups(groupCode, count, timeRange, onProgress) {
            if (this.isCloning) {
                throw new Error('已在克隆中，请等待完成');
            }

            this.isCloning = true;
            console.log(`[CloneGroupCore] 🚀 开始批量克隆: ${count} 个群组`);
            console.log(`[CloneGroupCore] ⏱️ 时间间隔设置:`, timeRange);

            try {
                // 获取源群组信息
                const sourceInfo = await this.getGroupInfoFromLink(groupCode);
                console.log('[CloneGroupCore] 源群组信息:', sourceInfo);

                const results = [];

                for (let i = 0; i < count; i++) {
                    if (!this.isCloning) {
                        console.log('[CloneGroupCore] ⏹️ 克隆已停止');
                        break;
                    }

                    // 🔑 关键修复：在每次克隆前等待（除了第一个）
                    if (i > 0 && this.isCloning) {
                        const delay = this.calculateDelay(timeRange);
                        const delaySeconds = Math.round(delay / 1000);
                        console.log(`[CloneGroupCore] ⏰ 第 ${i + 1} 个克隆前等待 ${delaySeconds} 秒...`);
                        
                        if (onProgress) {
                            onProgress({
                                current: i,
                                total: count,
                                status: 'waiting',
                                message: `等待 ${delaySeconds} 秒后克隆第 ${i + 1} 个群组...`
                            });
                        }

                        await this.sleep(delay);
                    }

                    try {
                        // 更新进度
                        if (onProgress) {
                            onProgress({
                                current: i + 1,
                                total: count,
                                status: 'cloning',
                                message: `正在克隆第 ${i + 1}/${count} 个群组...`
                            });
                        }

                        // 执行克隆，传递步骤进度回调
                        const onStepProgress = (step, message) => {
                            if (onProgress) {
                                onProgress({
                                    current: i + 1,
                                    total: count,
                                    status: 'cloning',
                                    step: step,
                                    message: `[${i + 1}/${count}] ${message}`
                                });
                            }
                        };
                        
                        const result = await this.cloneSingleGroup(sourceInfo, i + 1, onStepProgress);
                        results.push(result);

                    } catch (error) {
                        console.error(`[CloneGroupCore] 克隆第 ${i + 1} 个失败:`, error);
                        results.push({
                            success: false,
                            error: error.message,
                            index: i + 1
                        });
                    }
                }

                // 完成
                if (onProgress) {
                    onProgress({
                        current: count,
                        total: count,
                        status: 'completed',
                        message: '克隆完成！',
                        results: results
                    });
                }

                return results;

            } finally {
                this.isCloning = false;
            }
        }

        /**
         * 计算随机延迟时间
         * @param {object|number} timeRange - 时间范围 { from, to } 或单个数值（秒）
         * @returns {number} 延迟时间（毫秒）
         */
        calculateDelay(timeRange) {
            let min = 10, max = 60;

            if (typeof timeRange === 'object' && timeRange !== null) {
                min = parseInt(timeRange.from) || 10;
                max = parseInt(timeRange.to) || 60;
            } else if (typeof timeRange === 'number') {
                min = max = timeRange;
            }

            // 确保 min <= max
            if (min > max) {
                [min, max] = [max, min];
            }

            const delay = Math.floor(Math.random() * (max - min + 1) + min);
            const delayMs = delay * 1000;
            
            console.log(`[CloneGroupCore] 📊 延迟计算: 范围 ${min}-${max} 秒, 随机选择 ${delay} 秒 (${delayMs} 毫秒)`);
            
            return delayMs;
        }

        /**
         * 停止克隆
         */
        stopCloning() {
            console.log('[CloneGroupCore] ⏹️ 停止克隆');
            this.isCloning = false;
            this.cloneTimers.forEach(timer => clearTimeout(timer));
            this.cloneTimers = [];
        }

        /**
         * 睡眠函数
         */
        sleep(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }
    }

    // 创建全局实例
    window.CloneGroupCore = new CloneGroupCore();

    // 初始化
    window.CloneGroupCore.init().catch(console.error);

    console.log('[CloneGroupCore] ✅ 模块加载完成');

})();
