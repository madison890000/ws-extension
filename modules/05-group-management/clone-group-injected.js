/**
 * WhatsUp+ Clone Group Injected Script
 * 注入到页面上下文 (MAIN world) 的脚本
 * 直接调用 WhatsApp 内部模块实现群组克隆功能
 * 
 * 参考 WhatsAppNew 的实现方式：
 * - WAWebCreateGroupAction.createGroup - 创建群组
 * - WAWebGroupModifyInfoJob.setGroupDescription - 设置群组描述
 * - WAWebContactProfilePicThumbBridge.sendSetPicture - 设置群组图片
 * - WAWebSetPropertyGroupAction.setGroupProperty - 设置群组属性
 * - WAWebGroupInviteJob.queryGroupInvite - 获取群组信息
 */

(function() {
    'use strict';

    console.log('[CloneGroupInjected] 🚀 初始化注入脚本...');

    // 模块缓存
    let modules = {
        CreateGroupAction: null,
        GroupModifyInfoJob: null,
        ProfilePicThumbBridge: null,
        SetPropertyGroupAction: null,
        GroupInviteJob: null,
        Wap: null,
        WidFactory: null,
        MsgKey: null
    };

    // API 状态
    let apiReady = false;
    let initPromise = null;

    /**
     * 加载 WhatsApp 内部模块
     */
    async function loadModules() {
        if (typeof window.require !== 'function') {
            console.warn('[CloneGroupInjected] ⚠️ window.require 不可用');
            return false;
        }

        try {
            // 尝试加载各个模块
            const moduleNames = {
                CreateGroupAction: ['WAWebCreateGroupAction', 'WAWebGroupCreateAction'],
                GroupModifyInfoJob: ['WAWebGroupModifyInfoJob', 'WAWebGroupDescriptionJob'],
                ProfilePicThumbBridge: ['WAWebContactProfilePicThumbBridge', 'WAWebProfilePicThumbBridge'],
                SetPropertyGroupAction: ['WAWebSetPropertyGroupAction', 'WAWebGroupPropertyAction'],
                GroupInviteJob: ['WAWebGroupInviteJob', 'WAWebGroupInviteAction'],
                Wap: ['WAWap', 'WAWebWap'],
                WidFactory: ['WAWebWidFactory', 'WAWidFactory'],
                MsgKey: ['WAWebMsgKey', 'WAMsgKey']
            };

            for (const [key, names] of Object.entries(moduleNames)) {
                for (const name of names) {
                    try {
                        const mod = window.require(name);
                        if (mod) {
                            modules[key] = mod;
                            console.log(`[CloneGroupInjected] ✅ 加载模块 ${name}`);
                            break;
                        }
                    } catch (e) {
                        // 继续尝试下一个名称
                    }
                }
            }

            // 检查关键模块是否加载成功
            const criticalModules = ['CreateGroupAction', 'GroupModifyInfoJob'];
            const loadedCritical = criticalModules.filter(m => modules[m] !== null);
            
            if (loadedCritical.length > 0) {
                console.log(`[CloneGroupInjected] ✅ 加载了 ${loadedCritical.length}/${criticalModules.length} 个关键模块`);
                return true;
            }

            console.warn('[CloneGroupInjected] ⚠️ 未能加载任何关键模块');
            return false;

        } catch (error) {
            console.error('[CloneGroupInjected] ❌ 加载模块失败:', error);
            return false;
        }
    }

    /**
     * 生成新的消息 ID
     */
    function generateNewId() {
        if (modules.MsgKey?.newId) {
            return modules.MsgKey.newId();
        }
        // 备用方案：生成随机 ID
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
    }

    /**
     * 创建 Wid 对象
     */
    function createWid(id) {
        if (modules.WidFactory?.createWid) {
            return modules.WidFactory.createWid(id);
        }
        // 备用方案
        if (typeof id === 'string') {
            const [user, server] = id.split('@');
            return { user, server, _serialized: id };
        }
        return id;
    }


    /**
     * WhatsApp 直接 API 对象
     */
    const WhatsAppDirectAPI = {
        /**
         * 检查 API 是否可用
         */
        isAvailable() {
            return apiReady && (
                modules.CreateGroupAction !== null ||
                modules.GroupModifyInfoJob !== null
            );
        },

        /**
         * 获取已加载的模块信息
         */
        getLoadedModules() {
            const loaded = {};
            for (const [key, mod] of Object.entries(modules)) {
                loaded[key] = mod !== null;
            }
            return loaded;
        },

        /**
         * 获取群组信息
         * @param {string} inviteCode - 群组邀请码
         */
        async getGroupInfo(inviteCode) {
            console.log('[CloneGroupInjected] 📋 获取群组信息:', inviteCode);

            // 方法1: 使用 WAWebGroupInviteJob
            if (modules.GroupInviteJob?.queryGroupInvite) {
                try {
                    const result = await modules.GroupInviteJob.queryGroupInvite(inviteCode);
                    if (result) {
                        console.log('[CloneGroupInjected] ✅ GroupInviteJob 获取成功');
                        return this._normalizeGroupInfo(result, inviteCode);
                    }
                } catch (e) {
                    console.warn('[CloneGroupInjected] GroupInviteJob 失败:', e.message);
                }
            }

            // 方法2: 使用 WUPE.infoGroup (如果可用)
            if (window.WUPE?.infoGroup?.queryGroupInviteInfo) {
                try {
                    const result = await window.WUPE.infoGroup.queryGroupInviteInfo(inviteCode);
                    if (result) {
                        console.log('[CloneGroupInjected] ✅ WUPE.infoGroup 获取成功');
                        return this._normalizeGroupInfo(result, inviteCode);
                    }
                } catch (e) {
                    console.warn('[CloneGroupInjected] WUPE.infoGroup 失败:', e.message);
                }
            }

            // 方法3: 使用 WUPE.wa.getLinkInfo
            if (window.WUPE?.wa?.getLinkInfo) {
                try {
                    const result = await window.WUPE.wa.getLinkInfo(inviteCode);
                    if (result?.content?.[0]?.attrs) {
                        console.log('[CloneGroupInjected] ✅ WUPE.wa.getLinkInfo 获取成功');
                        const attrs = result.content[0].attrs;
                        return {
                            subject: attrs.subject || '未知群组',
                            id: attrs.id ? `${attrs.id}@g.us` : `${inviteCode}@g.us`,
                            desc: result.groupMetadata?.__x_desc || result.groupMetadata?.desc || '',
                            size: attrs.size || result.groupMetadata?.__x_size || 0,
                            inviteCode: inviteCode,
                            announce: result.groupMetadata?.__x_announce,
                            restrict: result.groupMetadata?.__x_restrict,
                            _raw: result
                        };
                    }
                } catch (e) {
                    console.warn('[CloneGroupInjected] WUPE.wa.getLinkInfo 失败:', e.message);
                }
            }

            throw new Error('无法获取群组信息');
        },

        /**
         * 标准化群组信息
         */
        _normalizeGroupInfo(info, inviteCode) {
            return {
                subject: info.subject || info.groupMetadata?.subject || '未知群组',
                id: info.id?._serialized || info.groupMetadata?.id?._serialized || `${inviteCode}@g.us`,
                desc: info.desc || info.groupMetadata?.__x_desc || info.groupMetadata?.desc || '',
                size: info.size || info.groupMetadata?.__x_size || info.groupMetadata?.size || 0,
                inviteCode: inviteCode,
                announce: info.announce || info.groupMetadata?.__x_announce,
                restrict: info.restrict || info.groupMetadata?.__x_restrict,
                descId: info.descId || info.groupMetadata?.descId || '',
                _raw: info
            };
        },

        /**
         * 创建群组
         * @param {string} name - 群组名称
         * @param {object} options - 选项
         */
        async createGroup(name, options = {}) {
            console.log('[CloneGroupInjected] 📝 创建群组:', name);

            const groupOptions = {
                announce: options.announce ?? true,
                restrict: options.restrict ?? true,
                ephemeralDuration: options.ephemeralDuration ?? 0,
                memberAddMode: true,
                membershipApprovalMode: false,
                title: name
            };

            // 方法1: 使用 WAWebCreateGroupAction
            if (modules.CreateGroupAction?.createGroup) {
                try {
                    console.log('[CloneGroupInjected] 尝试 WAWebCreateGroupAction.createGroup...');
                    const result = await modules.CreateGroupAction.createGroup(groupOptions, []);
                    if (result) {
                        const groupId = result.gid?._serialized || result.wid?._serialized || result.id;
                        console.log('[CloneGroupInjected] ✅ WAWebCreateGroupAction 创建成功:', groupId);
                        return groupId;
                    }
                } catch (e) {
                    console.warn('[CloneGroupInjected] WAWebCreateGroupAction 失败:', e.message);
                }
            }

            // 方法2: 使用 WUPE.sendCreateGroup
            if (window.WUPE?.sendCreateGroup) {
                try {
                    console.log('[CloneGroupInjected] 尝试 WUPE.sendCreateGroup...');
                    const currentUser = window.WUPE?.wa?.getMaybeMeUser?.();
                    const participants = currentUser ? [currentUser] : [];
                    const result = await window.WUPE.sendCreateGroup(name, participants);
                    if (result) {
                        const groupId = result.gid?._serialized || result._serialized;
                        console.log('[CloneGroupInjected] ✅ WUPE.sendCreateGroup 创建成功:', groupId);
                        return groupId;
                    }
                } catch (e) {
                    console.warn('[CloneGroupInjected] WUPE.sendCreateGroup 失败:', e.message);
                }
            }

            throw new Error('无法创建群组');
        },

        /**
         * 设置群组描述
         * @param {string} groupId - 群组 ID
         * @param {string} description - 描述
         * @param {string} prevDescId - 之前的描述 ID (可选)
         */
        async setGroupDescription(groupId, description, prevDescId = '') {
            if (!description) {
                console.log('[CloneGroupInjected] ⏭️ 跳过设置描述（无描述）');
                return true;
            }

            console.log('[CloneGroupInjected] 📝 设置群组描述:', groupId);
            const newId = generateNewId();

            // 方法1: 使用 WAWebGroupModifyInfoJob
            if (modules.GroupModifyInfoJob?.setGroupDescription) {
                try {
                    console.log('[CloneGroupInjected] 尝试 WAWebGroupModifyInfoJob.setGroupDescription...');
                    const wid = createWid(groupId);
                    await modules.GroupModifyInfoJob.setGroupDescription(wid, description, newId, prevDescId);
                    console.log('[CloneGroupInjected] ✅ WAWebGroupModifyInfoJob 设置描述成功');
                    return true;
                } catch (e) {
                    console.warn('[CloneGroupInjected] WAWebGroupModifyInfoJob 失败:', e.message);
                }
            }

            // 方法2: 使用 WUPE.Wap.setGroupDescription
            if (window.WUPE?.Wap?.setGroupDescription) {
                try {
                    console.log('[CloneGroupInjected] 尝试 WUPE.Wap.setGroupDescription...');
                    const wid = createWid(groupId);
                    await window.WUPE.Wap.setGroupDescription(wid, description, newId, prevDescId);
                    console.log('[CloneGroupInjected] ✅ WUPE.Wap.setGroupDescription 设置描述成功');
                    return true;
                } catch (e) {
                    console.warn('[CloneGroupInjected] WUPE.Wap.setGroupDescription 失败:', e.message);
                }
            }

            // 方法3: 使用 WUPE.GroupDesc.setGroupDesc
            if (window.WUPE?.GroupDesc?.setGroupDesc) {
                try {
                    console.log('[CloneGroupInjected] 尝试 WUPE.GroupDesc.setGroupDesc...');
                    const contact = window.WUPE?.wa?.getContact?.(groupId);
                    if (contact) {
                        await window.WUPE.GroupDesc.setGroupDesc(contact, description);
                        console.log('[CloneGroupInjected] ✅ WUPE.GroupDesc.setGroupDesc 设置描述成功');
                        return true;
                    }
                } catch (e) {
                    console.warn('[CloneGroupInjected] WUPE.GroupDesc.setGroupDesc 失败:', e.message);
                }
            }

            console.warn('[CloneGroupInjected] ⚠️ 无法设置群组描述');
            return false;
        },

        /**
         * 设置群组图片
         * @param {string} groupId - 群组 ID
         * @param {string} thumbnail - 缩略图 (base64)
         * @param {string} fullImage - 完整图片 (base64)
         */
        async setGroupPicture(groupId, thumbnail, fullImage) {
            console.log('[CloneGroupInjected] 🖼️ 设置群组图片:', groupId);

            // 方法1: 使用 WAWebContactProfilePicThumbBridge
            if (modules.ProfilePicThumbBridge?.sendSetPicture) {
                try {
                    console.log('[CloneGroupInjected] 尝试 WAWebContactProfilePicThumbBridge.sendSetPicture...');
                    const wid = createWid(groupId);
                    await modules.ProfilePicThumbBridge.sendSetPicture(wid, thumbnail, fullImage);
                    console.log('[CloneGroupInjected] ✅ ProfilePicThumbBridge 设置图片成功');
                    return true;
                } catch (e) {
                    console.warn('[CloneGroupInjected] ProfilePicThumbBridge 失败:', e.message);
                }
            }

            // 方法2: 使用 WUPE.Wap.sendSetPicture
            if (window.WUPE?.Wap?.sendSetPicture) {
                try {
                    console.log('[CloneGroupInjected] 尝试 WUPE.Wap.sendSetPicture...');
                    await window.WUPE.Wap.sendSetPicture(groupId, thumbnail, fullImage);
                    console.log('[CloneGroupInjected] ✅ WUPE.Wap.sendSetPicture 设置图片成功');
                    return true;
                } catch (e) {
                    console.warn('[CloneGroupInjected] WUPE.Wap.sendSetPicture 失败:', e.message);
                }
            }

            // 方法3: 使用 WUPE.sendSetPicture
            if (window.WUPE?.sendSetPicture) {
                try {
                    console.log('[CloneGroupInjected] 尝试 WUPE.sendSetPicture...');
                    await window.WUPE.sendSetPicture(groupId, thumbnail, fullImage);
                    console.log('[CloneGroupInjected] ✅ WUPE.sendSetPicture 设置图片成功');
                    return true;
                } catch (e) {
                    console.warn('[CloneGroupInjected] WUPE.sendSetPicture 失败:', e.message);
                }
            }

            console.warn('[CloneGroupInjected] ⚠️ 无法设置群组图片');
            return false;
        },

        /**
         * 设置群组属性 - 已弃用，使用 WPPBridgeClient 代替
         * 直接 API 方式不稳定，返回 undefined
         * @deprecated 使用 WPPBridgeClient.setGroupProperty 代替
         */
        async setGroupProperty(groupId, property, value) {
            console.log('[CloneGroupInjected] ⚠️ setGroupProperty 已弃用，请使用 WPPBridgeClient');
            return false;
        },

        /**
         * 获取群组元数据
         * @param {string} groupId - 群组 ID
         */
        async getGroupMetadata(groupId) {
            console.log('[CloneGroupInjected] 📋 获取群组元数据:', groupId);

            // 方法1: 使用 Store.GroupMetadata
            if (window.Store?.GroupMetadata?.find) {
                try {
                    const metadata = await window.Store.GroupMetadata.find(groupId);
                    if (metadata) {
                        return {
                            descId: metadata.descId || '',
                            announce: metadata.announce,
                            restrict: metadata.restrict,
                            _raw: metadata
                        };
                    }
                } catch (e) {
                    console.warn('[CloneGroupInjected] Store.GroupMetadata 失败:', e.message);
                }
            }

            // 方法2: 使用 WUPE.wa.gmd
            if (window.WUPE?.wa?.gmd) {
                try {
                    const metadata = window.WUPE.wa.gmd(groupId);
                    if (metadata) {
                        return {
                            descId: metadata.descId || '',
                            announce: metadata.announce,
                            restrict: metadata.restrict,
                            _raw: metadata
                        };
                    }
                } catch (e) {
                    console.warn('[CloneGroupInjected] WUPE.wa.gmd 失败:', e.message);
                }
            }

            return null;
        },

        /**
         * 获取群组图片 URL
         * 复刻 WhatsAppNew: WAWebGroupInviteProfilePicJob.queryGroupInviteLinkProfilePicJob
         * @param {string} inviteCode - 邀请码
         * @param {string} groupId - 群组 ID
         * @returns {Promise<{url: string, inviteCode: string}|null>} 图片 URL 信息
         */
        async getGroupPictureUrl(inviteCode, groupId) {
            console.log('[CloneGroupInjected] 🖼️ 获取群组图片 URL:', inviteCode, groupId);

            try {
                // 方法1: 使用 WAWebGroupInviteProfilePicJob (WhatsAppNew 方法)
                const ProfilePicJob = window.require?.('WAWebGroupInviteProfilePicJob');
                if (ProfilePicJob?.queryGroupInviteLinkProfilePicJob) {
                    try {
                        console.log('[CloneGroupInjected] 尝试 WAWebGroupInviteProfilePicJob...');
                        const WidFactory = window.require?.('WAWebWidFactory') || window.require?.('WAWidFactory');
                        let wid;
                        if (WidFactory?.createWid) {
                            wid = WidFactory.createWid(groupId);
                        } else {
                            // 备用方案：手动创建 Wid 对象
                            const WAWebWid = window.require?.('WAWebWid');
                            if (WAWebWid) {
                                wid = new WAWebWid(groupId, { intentionallyUsePrivateConstructor: true });
                            }
                        }
                        
                        if (wid) {
                            const result = await ProfilePicJob.queryGroupInviteLinkProfilePicJob(wid, inviteCode, { type: 'image', query: 'url' });
                            if (result?.url) {
                                console.log('[CloneGroupInjected] ✅ WAWebGroupInviteProfilePicJob 获取成功:', result.url);
                                return { url: result.url, inviteCode: inviteCode };
                            }
                        }
                    } catch (e) {
                        console.warn('[CloneGroupInjected] WAWebGroupInviteProfilePicJob 失败:', e.message);
                    }
                }

                // 方法2: 使用备用 URL 格式
                const fallbackUrl = `https://web.whatsapp.com/invite/icon/${inviteCode}`;
                console.log('[CloneGroupInjected] 使用备用 URL:', fallbackUrl);
                return { url: fallbackUrl, inviteCode: inviteCode };

            } catch (error) {
                console.error('[CloneGroupInjected] ❌ 获取群组图片 URL 失败:', error);
                return null;
            }
        },

        /**
         * 打开群组编辑界面
         * 复刻 WhatsAppNew: WUPE.wa.openGroupDraw
         * @param {string} groupId - 群组 ID
         */
        async openGroupDraw(groupId) {
            console.log('[CloneGroupInjected] 📝 打开群组编辑界面:', groupId);

            // 方法1: 使用 WUPE.wa.openGroupDraw (WhatsAppNew 方法)
            if (window.WUPE?.wa?.openGroupDraw) {
                try {
                    console.log('[CloneGroupInjected] 尝试 WUPE.wa.openGroupDraw...');
                    const chat = window.WUPE?.chat?.chat?.()?.get?.(groupId);
                    if (chat) {
                        await window.WUPE.wa.openGroupDraw(chat);
                        console.log('[CloneGroupInjected] ✅ WUPE.wa.openGroupDraw 打开成功');
                        return true;
                    }
                } catch (e) {
                    console.warn('[CloneGroupInjected] WUPE.wa.openGroupDraw 失败:', e.message);
                }
            }

            // 方法2: 使用 Store.Cmd.openDrawerRight (打开右侧抽屉)
            if (window.Store?.Cmd?.openDrawerRight) {
                try {
                    console.log('[CloneGroupInjected] 尝试 Store.Cmd.openDrawerRight...');
                    const chat = window.Store?.Chat?.get(groupId);
                    if (chat) {
                        await window.Store.Cmd.openDrawerRight(chat, 'group_info');
                        console.log('[CloneGroupInjected] ✅ Store.Cmd.openDrawerRight 打开成功');
                        return true;
                    }
                } catch (e) {
                    console.warn('[CloneGroupInjected] Store.Cmd.openDrawerRight 失败:', e.message);
                }
            }

            // 方法3: 使用 WPP.chat.openChatAt 然后打开群组信息
            if (window.WPP?.chat?.openChatAt) {
                try {
                    console.log('[CloneGroupInjected] 尝试 WPP.chat.openChatAt...');
                    await window.WPP.chat.openChatAt(groupId);
                    // 等待聊天打开后，尝试打开群组信息面板
                    await new Promise(resolve => setTimeout(resolve, 500));
                    
                    // 尝试点击群组头部打开信息面板
                    const headerElement = document.querySelector('[data-testid="conversation-header"]');
                    if (headerElement) {
                        headerElement.click();
                        console.log('[CloneGroupInjected] ✅ 通过点击头部打开群组信息');
                        return true;
                    }
                } catch (e) {
                    console.warn('[CloneGroupInjected] WPP.chat.openChatAt 失败:', e.message);
                }
            }

            // 方法4: 使用 Store.OpenChat 打开聊天
            if (window.Store?.OpenChat?.openChat) {
                try {
                    console.log('[CloneGroupInjected] 尝试 Store.OpenChat.openChat...');
                    const chat = window.Store?.Chat?.get(groupId);
                    if (chat) {
                        await window.Store.OpenChat.openChat(chat);
                        console.log('[CloneGroupInjected] ✅ Store.OpenChat.openChat 打开成功');
                        return true;
                    }
                } catch (e) {
                    console.warn('[CloneGroupInjected] Store.OpenChat.openChat 失败:', e.message);
                }
            }

            // 方法5: 使用 WUPE.openChat
            if (window.WUPE?.openChat) {
                try {
                    console.log('[CloneGroupInjected] 尝试 WUPE.openChat...');
                    await window.WUPE.openChat(groupId);
                    console.log('[CloneGroupInjected] ✅ WUPE.openChat 打开成功');
                    return true;
                } catch (e) {
                    console.warn('[CloneGroupInjected] WUPE.openChat 失败:', e.message);
                }
            }

            console.warn('[CloneGroupInjected] ⚠️ 无法打开群组编辑界面');
            return false;
        }
    };


    /**
     * 消息通信处理
     */
    function setupMessageHandler() {
        window.addEventListener('message', async (event) => {
            // 只处理来自同一窗口的消息
            if (event.source !== window) return;
            
            const data = event.data;
            if (data?.type !== 'WUPE_DIRECT_API_REQUEST') return;

            console.log('[CloneGroupInjected] 📨 收到请求:', data.action);

            let response = {
                type: 'WUPE_DIRECT_API_RESPONSE',
                requestId: data.requestId,
                success: false,
                data: null,
                error: null
            };

            try {
                switch (data.action) {
                    case 'isAvailable':
                        response.success = true;
                        response.data = {
                            available: WhatsAppDirectAPI.isAvailable(),
                            modules: WhatsAppDirectAPI.getLoadedModules()
                        };
                        break;

                    case 'getGroupInfo':
                        response.data = await WhatsAppDirectAPI.getGroupInfo(data.params.inviteCode);
                        response.success = true;
                        break;

                    case 'createGroup':
                        response.data = await WhatsAppDirectAPI.createGroup(
                            data.params.name,
                            data.params.options
                        );
                        response.success = true;
                        break;

                    case 'setDescription':
                        response.data = await WhatsAppDirectAPI.setGroupDescription(
                            data.params.groupId,
                            data.params.description,
                            data.params.prevDescId
                        );
                        response.success = true;
                        break;

                    case 'setPicture':
                        response.data = await WhatsAppDirectAPI.setGroupPicture(
                            data.params.groupId,
                            data.params.thumbnail,
                            data.params.fullImage
                        );
                        response.success = true;
                        break;

                    case 'setProperty':
                        response.data = await WhatsAppDirectAPI.setGroupProperty(
                            data.params.groupId,
                            data.params.property,
                            data.params.value
                        );
                        response.success = true;
                        break;

                    case 'getMetadata':
                        response.data = await WhatsAppDirectAPI.getGroupMetadata(data.params.groupId);
                        response.success = true;
                        break;

                    case 'getGroupPictureUrl':
                        response.data = await WhatsAppDirectAPI.getGroupPictureUrl(
                            data.params.inviteCode,
                            data.params.groupId
                        );
                        response.success = true;
                        break;

                    case 'openGroupDraw':
                        response.data = await WhatsAppDirectAPI.openGroupDraw(data.params.groupId);
                        response.success = true;
                        break;

                    default:
                        response.error = `未知操作: ${data.action}`;
                }
            } catch (error) {
                console.error('[CloneGroupInjected] ❌ 请求处理失败:', error);
                response.error = error.message;
            }

            // 发送响应
            window.postMessage(response, '*');
        });

        console.log('[CloneGroupInjected] ✅ 消息处理器已设置');
    }

    /**
     * 初始化
     */
    async function init() {
        if (initPromise) return initPromise;

        initPromise = (async () => {
            console.log('[CloneGroupInjected] 🔄 开始初始化...');

            // 等待 window.require 可用
            let attempts = 0;
            const maxAttempts = 50;
            
            while (typeof window.require !== 'function' && attempts < maxAttempts) {
                await new Promise(resolve => setTimeout(resolve, 200));
                attempts++;
            }

            if (typeof window.require !== 'function') {
                console.warn('[CloneGroupInjected] ⚠️ window.require 在超时后仍不可用');
                apiReady = false;
            } else {
                // 加载模块
                apiReady = await loadModules();
            }

            // 设置消息处理器
            setupMessageHandler();

            // 暴露全局 API
            window.WhatsAppDirectAPI = WhatsAppDirectAPI;

            // 发送就绪事件
            window.dispatchEvent(new CustomEvent('WUPE_DIRECT_API_READY', {
                detail: {
                    available: apiReady,
                    modules: WhatsAppDirectAPI.getLoadedModules()
                }
            }));

            console.log('[CloneGroupInjected] ✅ 初始化完成, API 可用:', apiReady);
            return apiReady;
        })();

        return initPromise;
    }

    // 启动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    console.log('[CloneGroupInjected] 📦 脚本已加载');

})();
