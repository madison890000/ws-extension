/**
 * WPP Bridge - 页面上下文桥接
 * 
 * 解决 Chrome Extension Manifest V3 上下文隔离问题
 * 允许 content scripts 访问页面上下文中的 window.WPP
 * 
 * 工作原理:
 * 1. 注入到页面上下文（MAIN world）
 * 2. 监听来自 content script 的请求
 * 3. 调用 window.WPP API
 * 4. 返回结果给 content script
 */

(function() {
    'use strict';
    
    console.log('[WPP-Bridge] 🌉 初始化页面上下文桥接...');
    
    // 检查是否已经注入
    if (window.__WPP_BRIDGE_INJECTED__) {
        console.log('[WPP-Bridge] ⚠️ 桥接已存在，跳过初始化');
        return;
    }
    
    window.__WPP_BRIDGE_INJECTED__ = true;
    
    /**
     * 已知的不可序列化属性黑名单
     * 这些是 WhatsApp 内部对象的私有属性，不需要序列化
     */
    const SKIP_PROPERTIES = new Set([
        '_models', '_index', 'collection', '__x_type', '__x_textStatusLastUpdateTime',
        '__x_isUsernameContact', '__x_syncToAddressbook', '__x_isContactBlocked',
        '__x_isContactOptedOut', '__x_isEverOptedOutOfMarketingMessages', '__x_isMarketingMessageThread',
        '__x_promises', '__x_isHosted', '__x_isOrHasBeenHosted', '__x_isFavorite',
        '__x_canSendMsgWhileTimelocked', '__x_id', 'mirror', '__x_status', '_listeningTo',
        '__x_profilePicThumb', '_events', '__x_stale', '_byteLength', '_buffer',
        '__x_pendingAction', '__x_isAddressBookContact', '__x_formattedUser',
        '__x_formattedName', '__x_formattedShortName', '__x_formattedShortNameWithNonBreakingSpaces',
        '__x_notifyName', '__x_displayName', '__x_searchName', '__x_mentionName',
        '__x_isMe', '__x_isMyContact', '__x_isWAContact', '__x_isGroup', '__x_isBroadcast',
        '__x_isEnterprise', '__x_isPSA', '__x_isUser', '__x_verifiedName', '__x_verifiedLevel',
        '__x_privacyMode', '__x_statusMute', '__x_disappearingModeDuration', '__x_disappearingModeInitiator',
        '__x_disappearingModeInitiatedByMe', '__x_disappearingModeTimestamp', '__x_disappearingModeSettingTimestamp',
        '__x_disappearingModeSettingInitiator', '__x_disappearingModeSettingInitiatedByMe',
        '__x_disappearingModeSettingTimestampMs', '__x_disappearingModeSettingInitiatorMs',
        '__x_disappearingModeSettingInitiatedByMeMs', '__x_disappearingModeSettingTimestampMsMs',
        'proxyHandler', '__x_contact', '__x_chat', '__x_groupMetadata', '__x_presence',
        '__x_profilePic', '__x_commonGroups', '__x_labels', '__x_productCatalog',
        '__x_businessProfile', '__x_liveLocation', '__x_statusV3', '__x_reactions',
        '__x_pollVotes', '__x_keepInChat', '__x_pinInChat', '__x_starred', '__x_quotedMsg',
        '__x_quotedStanzaID', '__x_quotedParticipant', '__x_quotedRemoteJid', '__x_quotedPaymentInfo',
        '__x_forwardingScore', '__x_isForwarded', '__x_labels', '__x_productHeaderImageRejected',
        '__x_isDynamicReplyButtonsMsg', '__x_dynamicReplyButtons', '__x_isMdHistoryMsg',
        '__x_stickerSentTs', '__x_isAvatar', '__x_lastPlaybackProgress', '__x_invokedBotWid',
        '__x_bizBotType', '__x_botResponseTargetId', '__x_botPluginType', '__x_botPluginReferenceIndex',
        '__x_botPluginSearchProvider', '__x_botPluginSearchUrl', '__x_botPluginMaybeParent',
        '__x_botReelPluginThumbnailCdnUrl', '__x_botMsgBodyType', '__x_encFilehash',
        '__x_encMediaKey', '__x_encMediaKeyTimestamp', '__x_mediaKeyTimestamp', '__x_filehash',
        '__x_uploadhash', '__x_directPath', '__x_mediaUrl', '__x_mimetype', '__x_height',
        '__x_width', '__x_mediaData', '__x_mediaObject', '__x_thumbnailDirectPath',
        '__x_thumbnailSha256', '__x_thumbnailEncSha256', '__x_thumbnailHeight', '__x_thumbnailWidth',
        '__x_isAnimated', '__x_isLottie', '__x_duration', '__x_isGif', '__x_gifAttribution',
        '__x_isViewOnce', '__x_viewOnceMessageInfo', '__x_isVcardOverMmsDocument',
        '__x_vcardFormattedName', '__x_vcardList', '__x_scansSidecar', '__x_scanLengths',
        '__x_waveform', '__x_streamingSidecar', '__x_ptt', '__x_audioAsDocument',
        '__x_lat', '__x_lng', '__x_loc', '__x_address', '__x_accuracyInMeters',
        '__x_speedInMps', '__x_degreesClockwiseFromMagneticNorth', '__x_comment',
        '__x_jpegThumbnail', '__x_isLive', '__x_sequenceNumber', '__x_timeOffset',
        '__x_caption', '__x_canonicalUrl', '__x_matchedText', '__x_richPreviewType',
        '__x_doNotPlayInline', '__x_title', '__x_description', '__x_businessOwnerJid',
        '__x_productId', '__x_currencyCode', '__x_priceAmount1000', '__x_salePriceAmount1000',
        '__x_retailerId', '__x_url', '__x_productImageCount', '__x_firstImageId',
        '__x_body', '__x_footer', '__x_contextInfo', '__x_hydratedButtons', '__x_headerType',
        '__x_nativeFlowName', '__x_nativeFlowResponseMessage', '__x_interactiveAnnotations',
        '__x_ctwaContext', '__x_pollName', '__x_pollOptions', '__x_pollSelectableOptionsCount',
        '__x_pollInvalidated', '__x_pollUpdateParentKey', '__x_encPollVote', '__x_pollCreationTime',
        '__x_pollEncKey', '__x_pollVoteSnapshotAtCreation', '__x_pollVoteSnapshotAtCreationMsgKey',
        '__x_pollVoteSnapshotAtCreationMsgKeyTimestamp', '__x_pollVoteSnapshotAtCreationMsgKeyFromMe',
        '__x_pollVoteSnapshotAtCreationMsgKeyRemoteJid', '__x_pollVoteSnapshotAtCreationMsgKeyParticipant',
        '__x_pollVoteSnapshotAtCreationMsgKeyId', '__x_pollVoteSnapshotAtCreationMsgKeyIsStatus',
        '__x_pollVoteSnapshotAtCreationMsgKeyIsStatusV3', '__x_pollVoteSnapshotAtCreationMsgKeyIsStatusV3Msg',
        '__x_pollVoteSnapshotAtCreationMsgKeyIsStatusV3MsgKey', '__x_pollVoteSnapshotAtCreationMsgKeyIsStatusV3MsgKeyTimestamp'
    ]);

    /**
     * 序列化结果，确保可以通过 postMessage 传递
     * 移除不可克隆的对象（如 Promise、Function 等）
     */
    function serializeResult(obj, depth = 0) {
        // 防止无限递归
        if (depth > 10) {
            return { __type: 'TooDeep', __note: 'Object nesting too deep' };
        }

        // 如果是 null 或 undefined，直接返回
        if (obj === null || obj === undefined) {
            return obj;
        }
        
        // 如果是基本类型，直接返回
        if (typeof obj !== 'object') {
            return obj;
        }
        
        // 如果是 Promise，返回标识
        if (obj instanceof Promise) {
            return { __type: 'Promise', __note: 'Promise objects cannot be cloned' };
        }
        
        // 如果是 Function，返回标识
        if (typeof obj === 'function') {
            return { __type: 'Function', __note: 'Function objects cannot be cloned' };
        }
        
        // 如果是数组
        if (Array.isArray(obj)) {
            return obj.map(item => serializeResult(item, depth + 1));
        }
        
        // 如果是普通对象
        if (Object.prototype.toString.call(obj) === '[object Object]') {
            const serialized = {};
            for (const key in obj) {
                if (obj.hasOwnProperty(key)) {
                    // 跳过黑名单中的属性（静默跳过，不打印警告）
                    if (SKIP_PROPERTIES.has(key) || key.startsWith('__x_') || key.startsWith('_')) {
                        continue;
                    }
                    try {
                        const value = obj[key];
                        // 跳过 function 和 Promise
                        if (typeof value === 'function') {
                            continue;
                        }
                        if (value instanceof Promise) {
                            continue;
                        }
                        serialized[key] = serializeResult(value, depth + 1);
                    } catch (e) {
                        // 静默跳过无法序列化的属性，不再打印警告
                        // console.warn(`[WPP-Bridge] 跳过无法序列化的属性: ${key}`);
                    }
                }
            }
            return serialized;
        }
        
        // 其他类型（如 Date、RegExp 等），尝试转换为字符串或简单对象
        try {
            // 尝试 JSON 序列化和反序列化
            return JSON.parse(JSON.stringify(obj));
        } catch (e) {
            console.warn('[WPP-Bridge] 无法序列化对象，返回简化版本:', e);
            return {
                __type: obj.constructor?.name || 'Unknown',
                __note: 'Could not serialize this object',
                __string: String(obj)
            };
        }
    }
    
    /**
     * 处理来自 content script 的请求
     */
    window.addEventListener('message', async function(event) {
        // 只处理来自同源的消息
        if (event.source !== window) return;
        
        const message = event.data;
        
        // 只处理 WPP 桥接消息
        if (!message || message.type !== 'WPP_BRIDGE_REQUEST') return;
        
        const { requestId, action, params } = message;
        
        console.log(`[WPP-Bridge] 📨 收到请求:`, action, params);
        
        try {
            let result;
            
            // 根据请求的 action 执行相应的操作
            switch (action) {
                case 'CHECK_WPP':
                    const wppExists = typeof window.WPP !== 'undefined';
                    result = {
                        available: wppExists,  // ✅ 修正字段名
                        exists: wppExists,
                        isReady: window.WPP?.isReady || false,
                        version: window.WPP?.version || 'unknown'
                    };
                    console.log('[WPP-Bridge] 📋 WPP 状态:', result);
                    break;
                    
                case 'GET_MY_USER_ID':
                    if (!window.WPP?.conn?.getMyUserId) {
                        throw new Error('WPP.conn.getMyUserId 不可用');
                    }
                    const myWid = window.WPP.conn.getMyUserId();
                    result = myWid ? {
                        user: myWid.user,
                        server: myWid.server,
                        _serialized: myWid._serialized,
                        toString: myWid.toString()
                    } : null;
                    break;
                    
                case 'GET_MY_PROFILE_NAME':
                    if (!window.WPP?.profile?.getMyProfileName) {
                        throw new Error('WPP.profile.getMyProfileName 不可用');
                    }
                    result = window.WPP.profile.getMyProfileName();
                    break;
                    
                case 'GET_MY_STATUS':
                    if (!window.WPP?.profile?.getMyStatus) {
                        throw new Error('WPP.profile.getMyStatus 不可用');
                    }
                    result = await window.WPP.profile.getMyStatus();
                    break;
                    
                // 获取状态查看记录（排行榜功能）
                // 🔑 核心实现：完全复制 WhatsAppNew 的 WUPE.status.getAck 方法
                // WhatsAppNew 源码: const c=(0,o.WhatsUpLoad)("WAWebApiMessageInfoStore");
                //                  async function l(e){ let t=(0,r.q)(e); let n=await c.queryMsgInfo(t?.id); return n; }
                case 'GET_STATUS_V2':
                    console.log('[WPP-Bridge] 📱 获取状态查看记录 (WhatsAppNew 方法)...');
                    
                    try {
                        const viewerMap = new Map();
                        let statusCount = 0;
                        
                        // 🔑 核心方法：使用 window.require 加载 WhatsApp 内部模块
                        // 这是 WhatsAppNew 的 WUPE.status.getAck 的实现方式
                        const loadWAModule = (moduleName) => {
                            try {
                                if (typeof window.require === 'function') {
                                    return window.require(moduleName);
                                }
                            } catch (e) {
                                console.warn(`[WPP-Bridge] 加载模块 ${moduleName} 失败:`, e);
                            }
                            return null;
                        };
                        
                        // 🚀 核心方案: 使用 WAWebApiMessageInfoStore.queryMsgInfo (WhatsAppNew 的核心方法)
                        const ApiMsgInfoStore = loadWAModule('WAWebApiMessageInfoStore');
                        const StatusCollectionModule = loadWAModule('WAWebStatusCollection');
                        const MsgCollectionModule = loadWAModule('WAWebMsgCollection');
                        
                        console.log('[WPP-Bridge] WAWebApiMessageInfoStore:', ApiMsgInfoStore ? '已加载' : '未找到');
                        console.log('[WPP-Bridge] WAWebStatusCollection:', StatusCollectionModule ? '已加载' : '未找到');
                        console.log('[WPP-Bridge] WAWebMsgCollection:', MsgCollectionModule ? '已加载' : '未找到');
                        
                        // 检查核心模块是否可用
                        if (!ApiMsgInfoStore?.queryMsgInfo) {
                            throw new Error('WAWebApiMessageInfoStore.queryMsgInfo 不可用');
                        }
                        
                        if (!StatusCollectionModule?.StatusCollection) {
                            throw new Error('WAWebStatusCollection 模块不可用');
                        }
                        
                        const StatusCollection = StatusCollectionModule.StatusCollection;
                        const myStatus = StatusCollection.getMyStatus?.();
                        
                        if (!myStatus) {
                            console.log('[WPP-Bridge] ⚠️ 没有找到我的状态');
                            result = { readCount: 0, totalCount: 0, readKeys: [] };
                            break;
                        }
                        
                        console.log('[WPP-Bridge] ✅ 获取到 myStatus');
                        
                        // 获取状态消息列表
                        const msgs = myStatus.msgs?.getModelsArray?.() || 
                                    myStatus.msgs?.models || 
                                    (myStatus.msgs instanceof Map ? Array.from(myStatus.msgs.values()) : []);
                        
                        console.log(`[WPP-Bridge] 找到 ${msgs.length} 条状态消息`);
                        
                        // 🔑 WhatsAppNew 的核心逻辑：对每条状态调用 queryMsgInfo
                        for (const msg of msgs) {
                            try {
                                // 获取消息 ID - WhatsAppNew 使用 msg.id
                                const msgId = msg.id;
                                console.log(`[WPP-Bridge] 查询消息 ${msgId?.id || msgId?._serialized || msgId} 的已读回执...`);
                                
                                // 🔑 核心调用：await c.queryMsgInfo(t?.id)
                                const info = await ApiMsgInfoStore.queryMsgInfo(msgId);
                                
                                if (!info) {
                                    console.log(`[WPP-Bridge] 消息 ${msgId?.id || msgId} 没有已读回执信息`);
                                    continue;
                                }
                                
                                console.log(`[WPP-Bridge] 消息 ${msgId?.id || msgId} 的 info:`, {
                                    hasRead: !!info.read,
                                    hasPlayed: !!info.played,
                                    readType: info.read ? (Array.isArray(info.read) ? 'array' : typeof info.read) : 'null',
                                    readLength: info.read?.length ?? 'N/A'
                                });
                                
                                // 🔑 WhatsAppNew 直接使用 info.read 作为数组
                                // 代码: if(ra?.read && 0!==ra.read.length){ Ca = ra.read.sort((y,n)=>n.t-y.t); }
                                if (info.read && info.read.length > 0) {
                                    console.log(`[WPP-Bridge] ✅ 找到 ${info.read.length} 个已读回执`);
                                    
                                    info.read.forEach(p => {
                                        // WhatsAppNew 使用 p.id 和 p.t
                                        const id = p.id?._serialized || p.id?.user + '@' + p.id?.server || String(p.id);
                                        const t = p.t || Date.now();
                                        
                                        if (id && id !== 'undefined' && !viewerMap.has(id)) {
                                            viewerMap.set(id, { id, t });
                                        }
                                    });
                                    
                                    statusCount++;
                                }
                                
                                // 处理 played 列表（视频/音频状态）
                                if (info.played && info.played.length > 0) {
                                    console.log(`[WPP-Bridge] ✅ 找到 ${info.played.length} 个已播放回执`);
                                    
                                    info.played.forEach(p => {
                                        const id = p.id?._serialized || p.id?.user + '@' + p.id?.server || String(p.id);
                                        const t = p.t || Date.now();
                                        
                                        if (id && id !== 'undefined' && !viewerMap.has(id)) {
                                            viewerMap.set(id, { id, t });
                                        }
                                    });
                                }
                            } catch (e) {
                                console.warn('[WPP-Bridge] 获取消息已读回执失败:', e.message);
                            }
                        }
                        
                        // 返回结果
                        result = {
                            readCount: viewerMap.size,
                            totalCount: statusCount || msgs.length,
                            readKeys: Array.from(viewerMap.values())
                        };
                        
                        console.log('[WPP-Bridge] ✅ 获取状态浏览者成功:', result.readCount, '人浏览了', result.totalCount, '条状态');
                        
                    } catch (error) {
                        console.error('[WPP-Bridge] ❌ 获取状态失败:', error);
                        // 不降级，直接抛出错误
                        throw error;
                    }
                    
                    break;
                
                // ===== 以下是被删除的降级方案，保留注释供参考 =====
                // 已删除: 方案0 - WPP.status.getMyStatus + MsgInfoStore
                // 已删除: 方案1 - WPP.status.getMyStatusJids
                // 已删除: 方案2 - Store.StatusV3
                // 已删除: 方案3 - Store.Status
                // 已删除: 方案4 - Store.Status 原始方法
                // 已删除: 方案5 - 直接遍历 StatusV3
                // 已删除: 方案6 - WPP.whatsapp.StatusStore
                // ===== 降级方案已全部删除 =====
                
                // 获取单条状态的详细浏览者信息
                case 'GET_STATUS_VIEWERS':
                    console.log('[WPP-Bridge] 📱 获取状态浏览者详细信息...');
                    
                    try {
                        const statusId = params.statusId;
                        const viewersResult = [];
                        let viewerIds = [];
                        
                        // 🚀 新方案：使用 MsgInfoStore 获取消息的已读回执
                        const getMsgReadReceiptsForViewers = async (msgId) => {
                            const viewers = [];
                            try {
                                const MsgInfoStore = window.WPP?.whatsapp?.MsgInfoStore || window.Store?.MsgInfo;
                                if (MsgInfoStore?.find) {
                                    const info = await MsgInfoStore.find(msgId);
                                    if (info?.read) {
                                        const readList = info.read.getModelsArray?.() || 
                                                        info.read.models || 
                                                        (info.read instanceof Map ? Array.from(info.read.values()) : []);
                                        readList.forEach(p => {
                                            const id = p.id?._serialized || p.id?.toString?.() || String(p.id);
                                            if (id) {
                                                viewers.push({ id, t: p.t || Date.now() });
                                            }
                                        });
                                    }
                                }
                            } catch (e) {
                                console.warn('[WPP-Bridge] MsgInfoStore.find 失败:', e);
                            }
                            return viewers;
                        };
                        
                        // 🚀 方案0: 使用 MsgInfoStore + getMyStatus
                        if (window.WPP?.status?.getMyStatus) {
                            console.log('[WPP-Bridge] 🎯 使用 MsgInfoStore + getMyStatus 获取浏览者');
                            try {
                                const myStatus = await window.WPP.status.getMyStatus();
                                if (myStatus) {
                                    const msgs = myStatus.msgs?.getModelsArray?.() || 
                                                myStatus.msgs?.models || 
                                                (myStatus.msgs instanceof Map ? Array.from(myStatus.msgs.values()) : []);
                                    
                                    for (const msg of msgs) {
                                        // 如果指定了 statusId，只获取该状态的浏览者
                                        const msgIdStr = msg.id?._serialized || msg.id;
                                        if (statusId && msgIdStr !== statusId) continue;
                                        
                                        const viewers = await getMsgReadReceiptsForViewers(msg.id);
                                        viewers.forEach(v => {
                                            if (!viewerIds.find(x => x.id === v.id)) {
                                                viewerIds.push(v);
                                            }
                                        });
                                    }
                                    
                                    if (viewerIds.length > 0) {
                                        console.log(`[WPP-Bridge] ✅ 通过 MsgInfoStore 获取到 ${viewerIds.length} 个浏览者`);
                                    }
                                }
                            } catch (e) {
                                console.warn('[WPP-Bridge] MsgInfoStore + getMyStatus 失败:', e);
                            }
                        }
                        
                        // 🚀 方案1: 使用 WPP.status API（降级）
                        if (viewerIds.length === 0 && window.WPP?.status?.getMyStatusJids && window.WPP?.status?.getStatusViewers) {
                            console.log('[WPP-Bridge] 🎯 使用 WPP.status API 获取浏览者');
                            try {
                                const statusJids = await window.WPP.status.getMyStatusJids();
                                
                                for (const jid of (statusJids || [])) {
                                    // 如果指定了 statusId，只获取该状态的浏览者
                                    if (statusId && jid !== statusId) continue;
                                    
                                    try {
                                        const viewers = await window.WPP.status.getStatusViewers(jid);
                                        if (viewers && viewers.length > 0) {
                                            viewers.forEach(v => {
                                                const viewerId = v._serialized || v.id?._serialized || v;
                                                if (viewerId && !viewerIds.find(x => x.id === viewerId)) {
                                                    viewerIds.push({ id: viewerId, t: Date.now() });
                                                }
                                            });
                                        }
                                    } catch (e) {
                                        console.warn(`[WPP-Bridge] 获取状态 ${jid} 浏览者失败:`, e);
                                    }
                                }
                            } catch (e) {
                                console.warn('[WPP-Bridge] WPP.status API 失败:', e);
                            }
                        }
                        
                        // 🚀 方案2: 使用 Store.Status（降级方案）
                        if (viewerIds.length === 0 && window.Store?.Status) {
                            console.log('[WPP-Bridge] 🎯 使用 Store.Status 获取浏览者');
                            const allStatuses = window.Store.Status.getModelsArray();
                            
                            const targetStatuses = statusId 
                                ? allStatuses.filter(s => s.id?._serialized === statusId)
                                : allStatuses.filter(s => s.__x_readKeys !== undefined || s.isMe);
                            
                            for (const status of targetStatuses) {
                                let readKeys = status.__x_readKeys;
                                
                                // 处理占位符
                                if (readKeys?.sentinel === 'DEFAULT VALUE PLACEHOLDER') {
                                    // 尝试从 msgs 获取
                                    if (status.msgs?.models?.length > 0) {
                                        for (const msg of status.msgs.models) {
                                            readKeys = msg.readReceipts || msg.ack || msg.__x_readReceipts || msg.readKeys;
                                            if (readKeys && !readKeys.sentinel) break;
                                        }
                                    }
                                    // 尝试从 status 其他属性获取
                                    if (!readKeys || readKeys.sentinel) {
                                        readKeys = status.readReceipts || status.viewers || status.ack;
                                    }
                                }
                                
                                // 处理 readKeys
                                if (readKeys) {
                                    if (typeof readKeys === 'function') {
                                        try { readKeys = readKeys(); } catch (e) { readKeys = null; }
                                    }
                                    if (readKeys instanceof Map) {
                                        readKeys = Array.from(readKeys.values());
                                    }
                                    if (readKeys && typeof readKeys === 'object' && !Array.isArray(readKeys) && !readKeys.sentinel) {
                                        readKeys = Object.values(readKeys);
                                    }
                                }
                                
                                if (Array.isArray(readKeys)) {
                                    readKeys.forEach(viewer => {
                                        const viewerId = viewer._serialized || viewer.id?._serialized || viewer.id || 
                                            (viewer.user && viewer.server ? `${viewer.user}@${viewer.server}` : null);
                                        const viewTime = viewer.t || viewer.timestamp || status.t || Date.now();
                                        
                                        if (viewerId && typeof viewerId === 'string' && !viewerIds.find(v => v.id === viewerId)) {
                                            viewerIds.push({ id: viewerId, t: viewTime });
                                        }
                                    });
                                }
                            }
                        }
                        
                        console.log(`[WPP-Bridge] 找到 ${viewerIds.length} 个浏览者，开始获取详细信息...`);
                        
                        // 获取每个浏览者的详细信息
                        for (const viewer of viewerIds) {
                            try {
                                let name = '';
                                let pushname = '';
                                let profilePic = '';
                                let isContact = false;
                                
                                // 尝试获取联系人信息
                                if (window.WPP?.contact?.get) {
                                    try {
                                        const contact = await window.WPP.contact.get(viewer.id);
                                        if (contact) {
                                            name = contact.name || '';
                                            pushname = contact.pushname || '';
                                            isContact = contact.isMyContact || false;
                                        }
                                    } catch (e) {
                                        // 忽略错误
                                    }
                                }
                                
                                // 尝试获取头像
                                if (window.WPP?.contact?.getProfilePictureUrl) {
                                    try {
                                        profilePic = await window.WPP.contact.getProfilePictureUrl(viewer.id) || '';
                                    } catch (e) {
                                        // 头像获取失败，使用空字符串
                                    }
                                }
                                
                                viewersResult.push({
                                    id: viewer.id,
                                    name: name,
                                    pushname: pushname,
                                    profilePic: profilePic,
                                    viewTime: viewer.t < 10000000000 ? viewer.t * 1000 : viewer.t, // 秒级转毫秒
                                    isContact: isContact
                                });
                            } catch (e) {
                                viewersResult.push({
                                    id: viewer.id,
                                    name: '',
                                    pushname: '',
                                    profilePic: '',
                                    viewTime: viewer.t < 10000000000 ? viewer.t * 1000 : viewer.t, // 秒级转毫秒
                                    isContact: false
                                });
                            }
                        }
                        
                        result = {
                            viewers: viewersResult,
                            totalCount: viewersResult.length
                        };
                        
                        console.log('[WPP-Bridge] ✅ 获取浏览者详细信息成功:', result.totalCount, '人');
                        
                    } catch (error) {
                        console.error('[WPP-Bridge] ❌ 获取浏览者详细信息失败:', error);
                        result = { viewers: [], totalCount: 0 };
                    }
                    
                    break;
                
                // 获取状态回复 (复刻 WhatsAppNew 的方式)
                case 'GET_STATUS_REPLIES':
                    console.log('[WPP-Bridge] 📱 获取状态回复...');
                    
                    try {
                        const targetStatusId = params.statusId;
                        let repliesResult = [];
                        
                        // 方法1: 优先从 StatusReplyDetectorMain 获取 (复刻 WhatsAppNew)
                        if (window.statusReplyDetectorMain) {
                            console.log('[WPP-Bridge] 使用 StatusReplyDetectorMain 获取回复');
                            const allReplies = window.statusReplyDetectorMain.getAllReplies();
                            
                            for (const reply of allReplies) {
                                // 如果指定了 statusId，只获取该状态的回复
                                if (targetStatusId) {
                                    const normalizedTarget = window.statusReplyDetectorMain._normalizeStatusId(targetStatusId);
                                    const normalizedReply = window.statusReplyDetectorMain._normalizeStatusId(reply.messageId || reply.extra?.statusId || '');
                                    if (normalizedReply !== normalizedTarget) {
                                        continue;
                                    }
                                }
                                
                                // 获取发送者名称
                                let senderName = '';
                                if (window.WPP?.contact?.get) {
                                    try {
                                        const contact = await window.WPP.contact.get(reply.contactId);
                                        senderName = contact?.name || contact?.pushname || '';
                                    } catch (e) {}
                                }
                                
                                repliesResult.push({
                                    statusId: reply.messageId || reply.extra?.statusId || '',
                                    replyId: reply.extra?.replyMessageId || reply.id || '',
                                    senderId: reply.contactId || '',
                                    senderName: senderName,
                                    content: reply.extra?.content || '',
                                    type: 'text',
                                    timestamp: reply.extra?.timestamp || reply.timestamp || Date.now(),
                                    chatId: reply.contactId || ''
                                });
                            }
                        }
                        
                        // 方法2: 从 localStorage 获取 (兼容 WhatsAppNew 格式)
                        if (repliesResult.length === 0) {
                            console.log('[WPP-Bridge] 从 localStorage 获取回复');
                            
                            // 获取当前用户ID
                            let userId = 'default';
                            if (typeof mEandMe !== 'undefined' && mEandMe?.user) {
                                userId = mEandMe.user;
                            } else if (window.WPP?.whatsapp?.Conn?.me?.user) {
                                userId = window.WPP.whatsapp.Conn.me.user;
                            }
                            
                            const storageKey = `${userId}_status_engagement`;
                            const stored = localStorage.getItem(storageKey);
                            
                            if (stored) {
                                try {
                                    const engagements = JSON.parse(stored);
                                    const replies = engagements.filter(e => e.subtype === 'reply');
                                    
                                    for (const reply of replies) {
                                        // 如果指定了 statusId，只获取该状态的回复
                                        if (targetStatusId) {
                                            const msgId = reply.messageId || '';
                                            const extraId = reply.extra?.statusId || '';
                                            if (!msgId.includes(targetStatusId) && !extraId.includes(targetStatusId)) {
                                                continue;
                                            }
                                        }
                                        
                                        // 获取发送者名称
                                        let senderName = '';
                                        if (window.WPP?.contact?.get) {
                                            try {
                                                const contact = await window.WPP.contact.get(reply.contactId);
                                                senderName = contact?.name || contact?.pushname || '';
                                            } catch (e) {}
                                        }
                                        
                                        repliesResult.push({
                                            statusId: reply.messageId || reply.extra?.statusId || '',
                                            replyId: reply.extra?.replyMessageId || reply.id || '',
                                            senderId: reply.contactId || '',
                                            senderName: senderName,
                                            content: reply.extra?.content || '',
                                            type: 'text',
                                            timestamp: reply.extra?.timestamp || reply.timestamp || Date.now(),
                                            chatId: reply.contactId || ''
                                        });
                                    }
                                } catch (e) {
                                    console.warn('[WPP-Bridge] 解析 localStorage 失败:', e);
                                }
                            }
                        }
                        
                        // 方法3: 实时扫描聊天消息 (备用方案)
                        if (repliesResult.length === 0 && window.WPP?.chat?.list) {
                            console.log('[WPP-Bridge] 实时扫描聊天消息获取回复');
                            
                            // 获取当前用户ID
                            let currentUserId = '';
                            if (typeof mEandMe !== 'undefined' && mEandMe?._serialized) {
                                currentUserId = mEandMe._serialized;
                            } else if (window.WPP?.whatsapp?.Conn?.me?._serialized) {
                                currentUserId = window.WPP.whatsapp.Conn.me._serialized;
                            }
                            
                            const chats = await window.WPP.chat.list();
                            
                            for (const chat of chats) {
                                const chatId = chat.id?._serialized || chat.id || '';
                                
                                // 只检查私聊
                                if (!chatId.includes('@c.us')) continue;
                                if (chatId === currentUserId) continue;
                                
                                // 检查聊天中是否有状态回复消息
                                const msgs = chat.msgs?.models || chat.msgs?.getModelsArray?.() || [];
                                
                                for (const msg of msgs) {
                                    // 只检查最近24小时的消息
                                    const msgTime = (msg.t || 0) * 1000;
                                    if (Date.now() - msgTime > 24 * 60 * 60 * 1000) continue;
                                    
                                    // 检查是否是状态回复
                                    const quotedRemoteJid = msg.quotedRemoteJid?._serialized || msg._data?.quotedRemoteJid;
                                    const quotedParticipant = msg.quotedParticipant?._serialized || msg._data?.quotedParticipant;
                                    
                                    const isStatusReply = quotedRemoteJid === 'status@broadcast' || 
                                                         (msg.quotedStanzaID && quotedParticipant === currentUserId);
                                    
                                    if (!isStatusReply) continue;
                                    
                                    const quotedId = msg.quotedStanzaID || '';
                                    
                                    // 如果指定了 statusId，只获取该状态的回复
                                    if (targetStatusId && quotedId !== targetStatusId) {
                                        continue;
                                    }
                                    
                                    const senderId = msg.from?._serialized || '';
                                    let senderName = '';
                                    
                                    if (window.WPP?.contact?.get) {
                                        try {
                                            const contact = await window.WPP.contact.get(senderId);
                                            senderName = contact?.name || contact?.pushname || '';
                                        } catch (e) {}
                                    }
                                    
                                    repliesResult.push({
                                        statusId: quotedId,
                                        replyId: msg.id?._serialized || '',
                                        senderId: senderId,
                                        senderName: senderName,
                                        content: msg.body || '',
                                        type: msg.type || 'text',
                                        timestamp: (msg.t || 0) * 1000,
                                        chatId: chatId
                                    });
                                }
                            }
                        }
                        
                        // 按时间排序（最新的在前）
                        repliesResult.sort((a, b) => b.timestamp - a.timestamp);
                        
                        result = {
                            replies: repliesResult,
                            totalCount: repliesResult.length
                        };
                        
                        console.log('[WPP-Bridge] ✅ 获取状态回复成功:', result.totalCount, '条');
                        
                    } catch (error) {
                        console.error('[WPP-Bridge] ❌ 获取状态回复失败:', error);
                        result = { replies: [], totalCount: 0 };
                    }
                    
                    break;
                
                // 🆕 获取状态已读回执（复刻 WhatsAppNew 的 WUPE.status.getAck）
                // 🔑 核心实现：使用 WAWebApiMessageInfoStore.queryMsgInfo (WhatsAppNew 的方法)
                // 返回格式: { read: [{id, t}, ...], played: [{id, t}, ...], readCount: number }
                case 'GET_STATUS_ACK':
                    console.log('[WPP-Bridge] 📱 获取状态已读回执 (getAck - WhatsAppNew 方法)...');
                    
                    try {
                        const statusId = params.statusId;
                        const readList = [];
                        const playedList = [];
                        
                        // 🔑 核心方法：使用 require 加载 WhatsApp 内部模块
                        // 这是 WhatsAppNew 的 WUPE.status.getAck 的实现方式
                        const loadModule = (moduleName) => {
                            try {
                                if (typeof window.require === 'function') {
                                    return window.require(moduleName);
                                }
                            } catch (e) {
                                console.warn(`[WPP-Bridge] 无法加载模块 ${moduleName}:`, e.message);
                            }
                            return null;
                        };
                        
                        // 🔑 核心: 使用 WAWebApiMessageInfoStore (WhatsAppNew 的方法)
                        const getApiMsgInfoStore = () => {
                            return loadModule('WAWebApiMessageInfoStore');
                        };
                        
                        // 使用 WAWebStatusCollection 获取状态
                        const getStatusCollection = () => {
                            const module = loadModule('WAWebStatusCollection');
                            if (!module?.StatusCollection) {
                                throw new Error('WAWebStatusCollection 模块不可用');
                            }
                            return module.StatusCollection;
                        };
                        
                        // 🔑 获取指定状态消息的已读回执 (只使用 queryMsgInfo，不降级)
                        const getAckForMsg = async (msgId) => {
                            const read = [];
                            const played = [];
                            
                            // 🔑 只使用 WAWebApiMessageInfoStore.queryMsgInfo (WhatsAppNew 的方法)
                            // 不使用任何降级方案
                            const ApiMsgInfoStore = getApiMsgInfoStore();
                            if (!ApiMsgInfoStore?.queryMsgInfo) {
                                throw new Error('WAWebApiMessageInfoStore.queryMsgInfo 不可用');
                            }
                            
                            console.log('[WPP-Bridge] 使用 WAWebApiMessageInfoStore.queryMsgInfo 获取已读回执...');
                            const info = await ApiMsgInfoStore.queryMsgInfo(msgId);
                                
                                if (info) {
                                    console.log('[WPP-Bridge] 获取到 info:', {
                                        hasRead: !!info.read,
                                        hasPlayed: !!info.played
                                    });
                                    
                                    // 处理 read 列表（已读）
                                    if (info.read) {
                                        const readModels = info.read.getModelsArray?.() || 
                                                          info.read.models || 
                                                          (info.read instanceof Map ? Array.from(info.read.values()) : 
                                                           Array.isArray(info.read) ? info.read : []);
                                        
                                        console.log(`[WPP-Bridge] read 列表长度: ${readModels.length}`);
                                        
                                        readModels.forEach(p => {
                                            const id = p.id?._serialized || p.id?.toString?.() || String(p.id);
                                            if (id && id !== 'undefined') {
                                                read.push({ id, t: p.t || Date.now() });
                                            }
                                        });
                                    }
                                    
                                    // 处理 played 列表（已播放，用于视频/音频状态）
                                    if (info.played) {
                                        const playedModels = info.played.getModelsArray?.() || 
                                                            info.played.models || 
                                                            (info.played instanceof Map ? Array.from(info.played.values()) : 
                                                             Array.isArray(info.played) ? info.played : []);
                                        
                                        console.log(`[WPP-Bridge] played 列表长度: ${playedModels.length}`);
                                        
                                        playedModels.forEach(p => {
                                            const id = p.id?._serialized || p.id?.toString?.() || String(p.id);
                                            if (id && id !== 'undefined') {
                                                played.push({ id, t: p.t || Date.now() });
                                            }
                                        });
                                    }
                                }
                            
                            return { read, played };
                        };
                        
                        // 如果提供了 statusId，获取该状态的已读回执
                        if (statusId) {
                            console.log(`[WPP-Bridge] 获取状态 ${statusId} 的已读回执...`);
                            
                            // 尝试解析 statusId 获取消息 ID
                            let msgId = statusId;
                            
                            // 如果 statusId 是字符串，尝试创建 MsgKey
                            if (typeof statusId === 'string') {
                                try {
                                    const MsgCollection = getMsgCollection();
                                    if (MsgCollection?.get) {
                                        const msg = MsgCollection.get(statusId);
                                        if (msg) {
                                            msgId = msg.id;
                                        }
                                    }
                                } catch (e) {
                                    // 使用原始 statusId
                                }
                            }
                            
                            const ack = await getAckForMsg(msgId);
                            readList.push(...ack.read);
                            playedList.push(...ack.played);
                        } else {
                            // 获取所有我的状态的已读回执
                            console.log('[WPP-Bridge] 获取所有状态的已读回执...');
                            
                            // 尝试获取我的状态
                            let myStatusMsgs = [];
                            
                            // 方案A: 使用 WPP.status.getMyStatus
                            if (window.WPP?.status?.getMyStatus) {
                                try {
                                    const myStatus = await window.WPP.status.getMyStatus();
                                    if (myStatus?.msgs) {
                                        myStatusMsgs = myStatus.msgs.getModelsArray?.() || 
                                                      myStatus.msgs.models || 
                                                      (myStatus.msgs instanceof Map ? Array.from(myStatus.msgs.values()) : []);
                                    }
                                } catch (e) {
                                    console.warn('[WPP-Bridge] WPP.status.getMyStatus 失败:', e);
                                }
                            }
                            
                            // 方案B: 使用 StatusCollection
                            if (myStatusMsgs.length === 0) {
                                const StatusCollection = getStatusCollection();
                                if (StatusCollection?.getMyStatus) {
                                    try {
                                        const myStatus = StatusCollection.getMyStatus();
                                        if (myStatus?.msgs) {
                                            myStatusMsgs = myStatus.msgs.getModelsArray?.() || 
                                                          myStatus.msgs.models || 
                                                          (myStatus.msgs instanceof Map ? Array.from(myStatus.msgs.values()) : []);
                                        }
                                    } catch (e) {
                                        console.warn('[WPP-Bridge] StatusCollection.getMyStatus 失败:', e);
                                    }
                                }
                            }
                            
                            console.log(`[WPP-Bridge] 找到 ${myStatusMsgs.length} 条状态消息`);
                            
                            // 获取每条状态的已读回执
                            for (const msg of myStatusMsgs) {
                                const ack = await getAckForMsg(msg.id);
                                
                                // 合并并去重
                                ack.read.forEach(r => {
                                    if (!readList.find(x => x.id === r.id)) {
                                        readList.push(r);
                                    }
                                });
                                ack.played.forEach(p => {
                                    if (!playedList.find(x => x.id === p.id)) {
                                        playedList.push(p);
                                    }
                                });
                            }
                        }
                        
                        // 按时间排序（最新的在前）
                        readList.sort((a, b) => (b.t || 0) - (a.t || 0));
                        playedList.sort((a, b) => (b.t || 0) - (a.t || 0));
                        
                        result = {
                            read: readList,
                            played: playedList,
                            readCount: readList.length + playedList.length
                        };
                        
                        console.log(`[WPP-Bridge] ✅ 获取已读回执成功: ${readList.length} 已读, ${playedList.length} 已播放`);
                        
                    } catch (error) {
                        console.error('[WPP-Bridge] ❌ 获取状态已读回执失败:', error);
                        result = { read: [], played: [], readCount: 0, error: error.message };
                    }
                    
                    break;
                    
                case 'IS_AUTHENTICATED':
                    if (!window.WPP?.conn?.isAuthenticated) {
                        throw new Error('WPP.conn.isAuthenticated 不可用');
                    }
                    result = await window.WPP.conn.isAuthenticated();
                    break;
                    
                case 'IS_REGISTERED':
                    if (!window.WPP?.conn?.isRegistered) {
                        throw new Error('WPP.conn.isRegistered 不可用');
                    }
                    result = window.WPP.conn.isRegistered();
                    break;
                    
                case 'GET_CONTACT':
                    if (!window.WPP?.contact?.get) {
                        throw new Error('WPP.contact.get 不可用');
                    }
                    result = await window.WPP.contact.get(params.contactId);
                    break;
                    
                case 'GET_ALL_GROUPS':
                    if (!window.WPP?.group?.getAllGroups) {
                        throw new Error('WPP.group.getAllGroups 不可用');
                    }
                    // 获取群组数组（包含不可序列化的复杂对象）
                    const groupsRaw = await window.WPP.group.getAllGroups();
                    
                    // 序列化为可传递的简单对象
                    result = await Promise.all(groupsRaw.map(async group => {
                        try {
                            // 🔧 检查 group 是否有效
                            if (!group) {
                                console.warn('[WPP-Bridge] ⚠️ 跳过空的群组对象');
                                return null;
                            }

                            // 提取群组ID
                            let groupId = null;
                            let groupIdObj = null;

                            if (group.id) {
                                if (typeof group.id === 'string') {
                                    groupId = group.id;
                                } else if (group.id._serialized) {
                                    groupId = group.id._serialized;
                                    groupIdObj = {
                                        _serialized: group.id._serialized,
                                        user: group.id.user,
                                        server: group.id.server
                                    };
                                } else if (group.id.toString) {
                                    groupId = group.id.toString();
                                } else {
                                    groupId = String(group.id);
                                }
                            } else if (group._serialized) {
                                groupId = group._serialized;
                            }
                            
                            // 提取群组名称
                            const groupName = group.formattedTitle || group.name || group.contact?.name||group.subject || groupId || 'Unknown Group';
                            
                            // 提取成员数
                            let currentMembers = 0;
                            if (group.participants && Array.isArray(group.participants)) {
                                currentMembers = group.participants.length;
                            } else if (group.groupMetadata?.participants) {
                                currentMembers = group.groupMetadata.participants.length;
                            } else if (group.participants && typeof group.participants === 'object') {
                                // 如果是对象，尝试获取长度
                                try {
                                    const participantsArray = Array.from(group.participants.values ? group.participants.values() : Object.values(group.participants));
                                    currentMembers = participantsArray.length;
                                } catch (e) {
                                    currentMembers = 0;
                                }
                            }
                            
                            // 尝试获取邀请链接
                            let inviteLink = null;
                            // if (groupId && window.WPP?.group?.getInviteCode) {
                            //     try {
                            //         console.log(`[WPP-Bridge] 正在获取群组 ${groupName} 的邀请码...`);
                            //         const inviteCode = await window.WPP.group.getInviteCode(groupId);
                            //         if (inviteCode) {
                            //             inviteLink = `https://chat.whatsapp.com/${inviteCode}`;
                            //             console.log(`[WPP-Bridge] ✅ 成功获取邀请码: ${inviteCode}`);
                            //         } else {
                            //             console.log(`[WPP-Bridge] ℹ️ 群组 ${groupName} 无邀请码`);
                            //         }
                            //     } catch (e) {
                            //         console.warn(`[WPP-Bridge] ⚠️ 无法获取群组 ${groupName} 的邀请码:`, e.message);
                            //     }
                            // }
                            
                            // 构建可序列化的群组对象
                            let canSend = false;
                            // 所有社群和社群关联组直接过滤不支持发送消息
                            if (group.groupType === 'COMMUNITY' || group.groupType === 'LINKED_ANNOUNCEMENT_GROUP') {
                                canSend = false;
                            } else {
                                canSend = group.canSend;
                            }
                            // 这段逻辑是自身的社区支持发送，暂时屏蔽
                            // if (group.groupType === 'COMMUNITY' || group.groupType === 'LINKED_ANNOUNCEMENT_GROUP') {
                            //     let me = localStorage.getItem("WALid");
                            //     console.log("nenenene", me)
                            //     if (me) {
                            //         me = me?.match(/"?(\d+):/)?.[1] ?? null;
                            //     }
                            //     console.log("当前用户：", me)
                            //     if (group?.groupMetadata?.owner?.user === me) {
                            //         canSend = true;
                            //     }
                            // } else if (group.groupType === 'LINKED_ANNOUNCEMENT_GROUP') {
                            //     canSend = false;
                            // } else {
                            //     canSend = group.canSend;
                            // }
                            const serializedGroup = {
                                id: groupIdObj || groupId,
                                group_id: groupId,
                                name: groupName,
                                canSend: group.canSend,
                                group_name: groupName,
                                subject: group.subject || groupName,
                                current_members: currentMembers,
                                max_members: 256,
                                invite_link: inviteLink || '',
                                // 保留原始对象的部分属性（如果可序列化）
                                isGroup: group.isGroup !== undefined ? group.isGroup : true,
                                creation: group.creation ? Number(group.creation) : null,
                                owner: group.owner ? String(group.owner) : null,
                                description: group.description || null
                            };
                            
                            return serializedGroup;
                        } catch (e) {
                            console.error('[WPP-Bridge] 序列化群组对象失败:', e);
                            return null;
                        }
                    })).then(groups => groups.filter(group => group !== null)); // 过滤掉序列化失败的群组
                    break;
                    
                case 'GET_ALL_CONTACTS':
                    if (!window.WPP?.contact?.list) {
                        throw new Error('WPP.contact.list 不可用');
                    }
                    console.log('[WPP-Bridge] 获取所有联系人...');
                    const contactsRaw = await window.WPP.contact.list();
                    
                    // 🔧 修复：使用安全属性访问，避免递归问题
                    result = contactsRaw
                        .filter(contact => {
                            try {
                                // 使用安全方式判断联系人类型
                                const contactId = contact.id?._serialized || contact.id || '';
                                
                                // 🔧 基于ID格式判断，避免访问危险的getter属性
                                const isUser = contactId.includes('@c.us');
                                const isGroup = contactId.includes('@g.us');
                                
                                // 只保留用户联系人，排除群组
                                return isUser && !isGroup;
                            } catch (e) {
                                console.warn('[WPP-Bridge] 过滤联系人失败:', e);
                                return false;
                            }
                        })
                        .map(contact => {
                            try {
                                const contactId = contact.id?._serialized || contact.id || '';
                                
                                // 🔧 安全获取联系人信息，避免访问危险属性
                                const safeContact = {
                                    id: contactId,
                                    name: contact.name || contact.pushname || contact.verifiedName || 'Unknown',
                                    number: contact.id?.user || contactId.split('@')[0] || '',
                                    pushname: contact.pushname || '',
                                    // 🔧 基于ID格式安全判断类型
                                    isMyContact: contactId.includes('@c.us'),
                                    isGroup: contactId.includes('@g.us'),
                                    isBusiness: false // 暂时设为false，避免访问可能的危险属性
                                };
                                
                                return safeContact;
                            } catch (e) {
                                console.warn('[WPP-Bridge] 序列化联系人失败:', e);
                                return null;
                            }
                        })
                        .filter(c => c !== null);
                    
                    console.log(`[WPP-Bridge] ✅ 成功获取 ${result.length} 个联系人`);
                    break;
                    
                case 'GET_ALL_CHATS':
                    if (!window.WPP?.chat?.list) {
                        throw new Error('WPP.chat.list 不可用');
                    }
                    console.log('[WPP-Bridge] 获取所有聊天...');
                    const chatsRaw = await window.WPP.chat.list();
                    
                    // 🔧 修复：使用安全属性访问，避免递归问题
                    result = chatsRaw
                        .filter(chat => {
                            try {
                                // 🔧 基于ID格式安全判断，避免访问危险的getter属性
                                const chatId = chat.id?._serialized || chat.id || '';
                                return chatId.includes('@c.us'); // 只保留用户聊天，排除群组
                            } catch (e) {
                                console.warn('[WPP-Bridge] 过滤聊天失败:', e);
                                return false;
                            }
                        })
                        .map(chat => {
                            try {
                                const chatId = chat.id?._serialized || chat.id || '';
                                
                                return {
                                    id: chatId,
                                    name: chat.name || chat.contact?.name || chat.contact?.pushname || chat.formattedTitle || 'Unknown',
                                    number: chat.id?.user || chatId.split('@')[0] || '',
                                    // 🔧 基于ID格式安全判断类型
                                    isMyContact: chatId.includes('@c.us'),
                                    isGroup: chatId.includes('@g.us'),
                                    lastMessageTime: chat.t ? Number(chat.t) : 0
                                };
                            } catch (e) {
                                console.warn('[WPP-Bridge] 序列化聊天失败:', e);
                                return null;
                            }
                        })
                        .filter(c => c !== null);
                    
                    console.log(`[WPP-Bridge] ✅ 成功获取 ${result.length} 个聊天`);
                    break;
                    
                case 'GET_UNSAVED_CONTACTS':
                    if (!window.WPP?.chat?.list) {
                        throw new Error('WPP.chat.list 不可用');
                    }
                    console.log('[WPP-Bridge] 获取未保存的联系人...');
                    const unsavedChatsRaw = await window.WPP.chat.list();
                    
                    // 🔧 修复：使用安全属性访问，避免递归问题
                    result = unsavedChatsRaw
                        .filter(chat => {
                            try {
                                // 🔧 基于ID格式安全判断，避免访问危险的getter属性
                                const chatId = chat.id?._serialized || chat.id || '';
                                
                                // 只保留用户聊天（@c.us），排除群组（@g.us）
                                if (!chatId.includes('@c.us') || chatId.includes('@g.us')) {
                                    return false;
                                }
                                
                                // 🔧 简单判断：如果联系人有name或pushname，可能是已保存的
                                // 这里使用简化逻辑，避免访问可能递归的属性
                                const hasName = chat.contact?.name || chat.contact?.pushname;
                                return !hasName; // 未保存的联系人通常没有名称
                            } catch (e) {
                                console.warn('[WPP-Bridge] 过滤未保存联系人失败:', e);
                                return false;
                            }
                        })
                        .map(chat => {
                            try {
                                const chatId = chat.id?._serialized || chat.id || '';
                                
                                return {
                                    id: chatId,
                                    name: chat.name || chat.contact?.name || chat.contact?.pushname || chat.formattedTitle || 'Unknown',
                                    number: chat.id?.user || chatId.split('@')[0] || '',
                                    isMyContact: false,
                                    isGroup: false,
                                    lastMessageTime: chat.t ? Number(chat.t) : 0
                                };
                            } catch (e) {
                                console.warn('[WPP-Bridge] 序列化未保存联系人失败:', e);
                                return null;
                            }
                        })
                        .filter(c => c !== null);
                    
                    console.log(`[WPP-Bridge] ✅ 成功获取 ${result.length} 个未保存联系人`);
                    break;
                    
                // ========================================
                // Status API
                // ========================================
                
                case 'SEND_TEXT_STATUS':
                    if (!window.WPP?.status?.sendTextStatus) {
                        throw new Error('WPP.status.sendTextStatus 不可用');
                    }
                    // 确保 text 是字符串
                    let statusText = params.text;
                    if (typeof statusText === 'object' && statusText !== null) {
                        // 如果传入的是对象，尝试提取 text 属性
                        statusText = statusText.text || statusText.content || JSON.stringify(statusText);
                    }
                    if (typeof statusText !== 'string') {
                        statusText = String(statusText || '');
                    }
                    if (!statusText || statusText.trim() === '') {
                        throw new Error('文本内容不能为空');
                    }
                    console.log('[WPP-Bridge] 发送文本状态:', statusText.substring(0, 50) + '...');
                    const textStatusResult = await window.WPP.status.sendTextStatus(statusText, params.options || {});
                    console.log('[WPP-Bridge] ✅ 文本状态发送成功');
                    // 只返回简化的结果信息
                    result = {
                        success: true,
                        messageId: textStatusResult?.id || textStatusResult?._serialized || null,
                        timestamp: Date.now()
                    };
                    break;
                    
                case 'SEND_IMAGE_STATUS':
                    if (!window.WPP?.status?.sendImageStatus) {
                        throw new Error('WPP.status.sendImageStatus 不可用');
                    }
                    console.log('[WPP-Bridge] 发送图片状态:', params.fileName);
                    // file 需要从 params.fileData 重建
                    const imageFile = new File([params.fileData], params.fileName, { type: params.fileType });
                    const imageStatusResult = await window.WPP.status.sendImageStatus(imageFile, params.options || {});
                    console.log('[WPP-Bridge] ✅ 图片状态发送成功');
                    // 只返回简化的结果信息
                    result = {
                        success: true,
                        messageId: imageStatusResult?.id || imageStatusResult?._serialized || null,
                        timestamp: Date.now(),
                        fileName: params.fileName
                    };
                    break;
                    
                case 'SEND_VIDEO_STATUS':
                    if (!window.WPP?.status?.sendVideoStatus) {
                        throw new Error('WPP.status.sendVideoStatus 不可用');
                    }
                    console.log('[WPP-Bridge] 发送视频状态:', params.fileName);
                    // file 需要从 params.fileData 重建
                    const videoFile = new File([params.fileData], params.fileName, { type: params.fileType });
                    const videoStatusResult = await window.WPP.status.sendVideoStatus(videoFile, params.options || {});
                    console.log('[WPP-Bridge] ✅ 视频状态发送成功');
                    // 只返回简化的结果信息
                    result = {
                        success: true,
                        messageId: videoStatusResult?.id || videoStatusResult?._serialized || null,
                        timestamp: Date.now(),
                        fileName: params.fileName
                    };
                    break;
                
                // ========================================
                // Chat API
                // ========================================

                case 'GET_CHAT_MESSAGES':
                    console.log(`[WPP-Bridge] 📨 获取聊天消息: ${params.chatId}`);
                    
                    if (!window.WPP?.chat?.get) {
                        throw new Error('WPP.chat.get 不可用');
                    }
                    
                    const chat = await window.WPP.chat.get(params.chatId);
                    if (!chat || !chat.msgs) {
                        result = [];
                    } else {
                        // 获取最近的消息（默认最多20条）
                        const limit = params.limit || 20;
                        const messages = chat.msgs.slice(-limit);
                        
                        // 清理消息数据以便传递
                        result = messages.map(msg => ({
                            id: {
                                id: msg.id?.id,
                                fromMe: msg.id?.fromMe,
                                remote: msg.id?.remote,
                                _serialized: msg.id?._serialized
                            },
                            body: msg.body,
                            type: msg.type,
                            timestamp: msg.t,
                            from: msg.from,
                            to: msg.to
                        }));
                        
                        console.log(`[WPP-Bridge] ✅ 获取到 ${result.length} 条消息`);
                    }
                    break;

                case 'GET_ACTIVE_CHAT':
                    console.log('[WPP-Bridge] 🔍 获取活动聊天...');

                    let activeChat = null;

                    // 方法1: 使用 WPP.chat.getActiveChat() (官方推荐)
                    if (window.WPP?.chat?.getActiveChat) {
                        try {
                            activeChat = window.WPP.chat.getActiveChat();
                            if (activeChat) {
                                console.log('[WPP-Bridge] ✅ 通过 WPP.chat.getActiveChat() 找到活动聊天');
                            }
                        } catch (e) {
                            console.warn('[WPP-Bridge] WPP.chat.getActiveChat() 失败:', e);
                        }
                    }

                    // 方法2: 使用 ChatStore.findFirst (降级)
                    if (!activeChat && window.WPP?.whatsapp?.ChatStore?.findFirst) {
                        try {
                            activeChat = window.WPP.whatsapp.ChatStore.findFirst((c) => c.active);
                            if (activeChat) {
                                console.log('[WPP-Bridge] ✅ 通过 ChatStore.findFirst() 找到活动聊天');
                            }
                        } catch (e) {
                            console.warn('[WPP-Bridge] ChatStore.findFirst() 失败:', e);
                        }
                    }

                    // 方法3: 使用 Store.Chat.getActive (经典方法)
                    if (!activeChat && window.Store?.Chat?.getActive) {
                        try {
                            activeChat = window.Store.Chat.getActive();
                            if (activeChat) {
                                console.log('[WPP-Bridge] ✅ 通过 Store.Chat.getActive() 找到活动聊天');
                            }
                        } catch (e) {
                            console.warn('[WPP-Bridge] Store.Chat.getActive() 失败:', e);
                        }
                    }

                    if (!activeChat) {
                        console.warn('[WPP-Bridge] ⚠️ 未找到活动聊天');
                        result = null;
                    } else {
                        // 提取 chatId
                        let chatId = null;
                        if (activeChat.__x_id?._serialized) {
                            chatId = activeChat.__x_id._serialized;
                        } else if (activeChat.id?._serialized) {
                            chatId = activeChat.id._serialized;
                        } else if (typeof activeChat.id === 'string') {
                            chatId = activeChat.id;
                        } else if (activeChat._serialized) {
                            chatId = activeChat._serialized;
                        }

                        // 提取聊天名称
                        const chatName = activeChat.name || activeChat.formattedTitle || activeChat.contact?.name || chatId || 'Unknown';

                        console.log('[WPP-Bridge] 📍 活动聊天ID:', chatId);
                        console.log('[WPP-Bridge] 📍 活动聊天名称:', chatName);

                        // 返回序列化的结果
                        result = {
                            chatId: chatId,
                            name: chatName,
                            isGroup: activeChat.isGroup || false,
                            active: activeChat.active || false,
                            // 包含 id 对象的详细信息
                            id: activeChat.id ? {
                                _serialized: activeChat.id._serialized || activeChat.id,
                                user: activeChat.id.user,
                                server: activeChat.id.server
                            } : null
                        };
                    }
                    break;

                case 'SEND_TEXT_MESSAGE':
                    if (!window.WPP?.chat?.sendTextMessage) {
                        throw new Error('WPP.chat.sendTextMessage 不可用');
                    }
                    console.log(`[WPP-Bridge] 发送文本消息到: ${params.chatId}`);
                    
                    // 🛡️ 递归保护：检测是否已经在发送中
                    const sendKey = `send_${params.chatId}`;
                    if (window._wppBridgeSendInProgress && window._wppBridgeSendInProgress[sendKey]) {
                        throw new Error('发送已在进行中，避免递归调用');
                    }
                    
                    // 设置发送标志
                    if (!window._wppBridgeSendInProgress) {
                        window._wppBridgeSendInProgress = {};
                    }
                    window._wppBridgeSendInProgress[sendKey] = true;
                    
                    // 🛡️ 递归防护：暂时禁用消息监听器
                    const originalListeners = [];
                    let listenersDisabled = false;
                    
                    try {
                        // 暂时禁用可能导致递归的消息监听器
                        if (window.WPP?.ev?._events?.['messages.upsert']) {
                            console.log('[WPP-Bridge] 🛡️ 暂时禁用消息监听器以防止递归');
                            originalListeners.push(...window.WPP.ev._events['messages.upsert']);
                            window.WPP.ev._events['messages.upsert'] = [];
                            listenersDisabled = true;
                        }
                    } catch (e) {
                        console.warn('[WPP-Bridge] ⚠️ 无法禁用消息监听器:', e.message);
                    }
                    
                    try {
                        // 🎯 只使用一种方式发送消息 - 恢复的原始 WPP.chat.sendTextMessage
                        console.log('[WPP-Bridge] 🎯 使用单一发送方式 - 原始 WPP.chat.sendTextMessage');
                        
                        // 检测并恢复原始 WPP 函数
                        if (window.WPPRestore) {
                            console.log('[WPP-Bridge] 🔄 检测并恢复原始 WPP 函数');
                            
                            // 检测是否被重写
                            const detection = window.WPPRestore.detect();
                            if (detection.isOverridden) {
                                console.log('[WPP-Bridge] ⚠️ 检测到函数被重写，正在恢复...');
                                await window.WPPRestore.restore();
                            }
                        }
                        
                        // 使用恢复的原始函数发送
                        console.log('[WPP-Bridge] 📤 使用恢复的原始 WPP.chat.sendTextMessage');
                        const sendOptions = {
                            createChat: true,
                            waitForAck: true
                        };
                        
                        // 🔔 支持@所有群成员功能 - 添加 mentionedList 参数
                        if (params.options && params.options.mentionedList && Array.isArray(params.options.mentionedList) && params.options.mentionedList.length > 0) {
                            sendOptions.mentionedList = params.options.mentionedList;
                            console.log('[WPP-Bridge] 📢 启用@功能，@了', params.options.mentionedList.length, '人');
                        }

                        const consumCount = (content)=>{
                            if(window?.ferdi?.hasRight()){
                                return window.traneasy.consumeCount({
                                    wordCount: content?.length,
                                    type: 'groupSend-extension'
                                })
                            }else {
                                throw Error('no right')
                            }
                        };
                        consumCount(params.text);
                        // 🔧 修复：声明 sendResult 变量
                        const sendResult = await window.WPP.chat.sendTextMessage(params.chatId, params.text, sendOptions);
                        console.log('[WPP-Bridge] ✅ 原始 WPP 函数发送成功');
                        
                        result = sendResult;
                        console.log('[WPP-Bridge] ✅ 文本消息发送成功');
                        
                    } finally {
                        // 🛡️ 恢复消息监听器
                        if (listenersDisabled && originalListeners.length > 0) {
                            try {
                                console.log('[WPP-Bridge] 🔄 恢复消息监听器');
                                window.WPP.ev._events['messages.upsert'] = originalListeners;
                            } catch (e) {
                                console.warn('[WPP-Bridge] ⚠️ 恢复消息监听器失败:', e.message);
                            }
                        }
                        
                        // 清除发送标志
                        delete window._wppBridgeSendInProgress[sendKey];
                    }
                    break;
                
                case 'SEND_FILE_MESSAGE':
                    if (!window.WPP?.chat?.sendFileMessage) {
                        throw new Error('WPP.chat.sendFileMessage 不可用');
                    }
                    
                    console.log(`[WPP-Bridge] 📎 发送文件消息到: ${params.chatId}`);
                    console.log('[WPP-Bridge]   文件名:', params.fileName);
                    console.log('[WPP-Bridge]   文件类型:', params.fileType);
                    console.log('[WPP-Bridge]   文件大小:', params.fileSize);
                    console.log('[WPP-Bridge]   选项:', params.options);
                    
                    try {
                        // 从 ArrayBuffer 重建 File 对象
                        const fileBlob = new Blob([params.fileData], { type: params.fileType });
                        const file = new File([fileBlob], params.fileName, { type: params.fileType });
                        
                        console.log('[WPP-Bridge] 📤 调用 WPP.chat.sendFileMessage...');

                        const consumCount = (content)=>{
                            if(window?.ferdi?.hasRight()){
                                return window.traneasy.consumeCount({
                                    wordCount: content?.length,
                                    type: 'groupSend-extension'
                                })
                            }else {
                                throw Error('no right')
                            }
                        };
                        consumCount(params.options?.caption);
                        const fileResult = await window.WPP.chat.sendFileMessage(params.chatId, file, {
                            type: params.options?.type || 'auto',
                            caption: params.options?.caption || '',
                            filename: params.options?.filename || params.fileName,
                            createChat: true,
                            waitForAck: false  // 不等待 ACK，避免超时
                        });
                        
                        console.log('[WPP-Bridge] ✅ 文件消息发送成功:', fileResult);
                        
                        result = {
                            success: true,
                            messageId: fileResult?.id?._serialized || fileResult?.id || 'unknown',
                            ack: fileResult?.ack,
                            timestamp: Date.now()
                        };
                        
                    } catch (fileError) {
                        console.error('[WPP-Bridge] ❌ 文件消息发送失败:', fileError);
                        throw fileError;
                    }
                    break;

                case 'GET_GROUP_PARTICIPANTS':
                    if (!window.WPP?.group?.getParticipants) {
                        throw new Error('WPP.group.getParticipants 不可用');
                    }
                    if (!params.groupId) {
                        throw new Error('缺少 groupId 参数');
                    }
                    
                    console.log(`[WPP-Bridge] 获取群组 ${params.groupId} 的参与者...`);
                    
                    // 获取群组信息 - 使用 WPP.chat.get 而不是 WPP.group.get (后者不存在)
                    let groupInfo = null;
                    try {
                        // 方法1: 使用 WPP.chat.get
                        if (window.WPP?.chat?.get) {
                            groupInfo = await window.WPP.chat.get(params.groupId);
                        }
                    } catch (e) {
                        console.warn('[WPP-Bridge] WPP.chat.get 失败:', e.message);
                    }
                    
                    // 获取群组参与者
                    const participants = await window.WPP.group.getParticipants(params.groupId);
                    
                    // 序列化参与者数据
                    const serializedParticipants = await Promise.all(participants.map(async (participant) => {
                        try {
                            const participantId = participant.id?._serialized || participant.id || '';
                            let participantName = 'Unknown';
                            let phoneNumber = '';

                            // 尝试获取联系人名称
                            try {
                                if (window.WPP?.contact?.get) {
                                    const contact = await window.WPP.contact.get(participantId);
                                    participantName = contact.name || contact.pushname || contact.verifiedName || participantId;
                                }
                            } catch (e) {
                                participantName = participant.id?.user || participantId;
                            }

                            // 🔑 关键：LID 转换为真实电话号码
                            try {
                                if (participantId && participantId.includes('@lid')) {
                                    console.log('[WPP-Bridge] 🔄 检测到 LID，尝试转换:', participantId);

                                    // 使用 WAWebApiContact.getPhoneNumber 转换 LID
                                    const WAWebApiContact = window.require('WAWebApiContact');
                                    const WAWebWidFactory = window.require('WAWebWidFactory');

                                    const wid = WAWebWidFactory.createWid(participantId);
                                    const phoneNumberObj = WAWebApiContact.getPhoneNumber(wid);

                                    if (phoneNumberObj && phoneNumberObj.user) {
                                        phoneNumber = phoneNumberObj.user;
                                        console.log('[WPP-Bridge] ✅ LID 转换成功:', phoneNumber);
                                    } else {
                                        console.warn('[WPP-Bridge] ⚠️ LID 转换失败，phoneNumber.user 为空');
                                        phoneNumber = participant.id?.user || '';
                                    }
                                } else {
                                    // 不是 LID，直接使用 id.user
                                    phoneNumber = participant.id?.user || '';
                                }
                            } catch (lidError) {
                                console.warn('[WPP-Bridge] ⚠️ LID 转换异常:', lidError.message);
                                phoneNumber = participant.id?.user || '';
                            }

                            return {
                                id: participantId,
                                name: participantName,
                                number: phoneNumber,
                                isAdmin: participant.isAdmin || false,
                                isSuperAdmin: participant.isSuperAdmin || false
                            };
                        } catch (e) {
                            console.warn('[WPP-Bridge] 序列化参与者失败:', e);
                            return null;
                        }
                    }));
                    
                    result = {
                        groupId: params.groupId,
                        groupName: groupInfo.subject || groupInfo.name || 'Unknown Group',
                        participants: serializedParticipants.filter(p => p !== null)
                    };
                    
                    console.log(`[WPP-Bridge] ✅ 成功获取 ${result.participants.length} 个群组参与者`);
                    break;
                    
                case 'GET_CONTACT_INFO':
                    if (!window.WPP?.contact?.get) {
                        throw new Error('WPP.contact.get 不可用');
                    }
                    if (!params.contactId) {
                        throw new Error('缺少 contactId 参数');
                    }

                    console.log(`[WPP-Bridge] 获取联系人信息: ${params.contactId}`);

                    try {
                        const contactInfo = await window.WPP.contact.get(params.contactId);

                        // 检查是否成功获取联系人
                        if (!contactInfo) {
                            console.warn(`[WPP-Bridge] ⚠️ 联系人不存在: ${params.contactId}`);
                            // 返回基本信息（从 contactId 提取）
                            const number = params.contactId.replace('@c.us', '').replace('@g.us', '');
                            result = {
                                id: params.contactId,
                                name: number,
                                number: number,
                                pushname: number,
                                isMyContact: false,
                                isGroup: params.contactId.includes('@g.us'),
                                isBusiness: false
                            };
                        } else {
                            result = {
                                id: contactInfo.id?._serialized || params.contactId,
                                name: contactInfo.name || contactInfo.pushname || contactInfo.verifiedName || 'Unknown',
                                number: contactInfo.id?.user || '',
                                pushname: contactInfo.pushname || '',
                                isMyContact: contactInfo.isMyContact || false,
                                isGroup: contactInfo.isGroup || false,
                                isBusiness: contactInfo.isBusiness || false,
                                phoneNumber: (contactInfo.pnForLid ? contactInfo.pnForLid.split('+')[1] : '') || contactInfo.phoneNumber?.user || ''
                            };
                            console.log(`[WPP-Bridge] ✅ 成功获取联系人信息: ${result.name}`);
                        }
                    } catch (contactError) {
                        console.error(`[WPP-Bridge] ❌ 获取联系人信息失败:`, contactError);
                        // 降级：返回基本信息
                        const number = params.contactId.replace('@c.us', '').replace('@g.us', '');
                        result = {
                            id: params.contactId,
                            name: number,
                            number: number,
                            pushname: number,
                            isMyContact: false,
                            isGroup: params.contactId.includes('@g.us'),
                            isBusiness: false
                        };
                    }

                    break;
                    
                // ========================================
                // Group Edit API - 群组编辑
                // ========================================
                
                case 'SET_GROUP_SUBJECT':
                    console.log('[WPP-Bridge] 📝 修改群组名称:', params.groupId, params.subject);
                    if (!window.WPP?.group?.setSubject) {
                        throw new Error('WPP.group.setSubject 不可用');
                    }
                    await window.WPP.group.setSubject(params.groupId, params.subject);
                    result = { success: true, groupId: params.groupId, subject: params.subject };
                    console.log('[WPP-Bridge] ✅ 群组名称修改成功');
                    break;
                    
                case 'SET_GROUP_DESCRIPTION':
                    console.log('[WPP-Bridge] 📝 修改群组描述:', params.groupId);
                    if (!window.WPP?.group?.setDescription) {
                        throw new Error('WPP.group.setDescription 不可用');
                    }
                    await window.WPP.group.setDescription(params.groupId, params.description);
                    result = { success: true, groupId: params.groupId };
                    console.log('[WPP-Bridge] ✅ 群组描述修改成功');
                    break;
                    
                case 'SET_GROUP_PICTURE':
                    console.log('[WPP-Bridge] 📷 修改群组头像:', params.groupId);
                    // WA-JS 使用 setIcon 而不是 setPicture
                    if (!window.WPP?.group?.setIcon) {
                        throw new Error('WPP.group.setIcon 不可用');
                    }
                    // 从base64重建图片数据
                    await window.WPP.group.setIcon(params.groupId, params.base64Image);
                    result = { success: true, groupId: params.groupId };
                    console.log('[WPP-Bridge] ✅ 群组头像修改成功');
                    break;
                    
                case 'SET_GROUP_PROPERTY':
                    console.log('[WPP-Bridge] ⚙️ 修改群组属性:', params.groupId, params.property, params.value);
                    if (!window.WPP?.group?.setProperty) {
                        throw new Error('WPP.group.setProperty 不可用');
                    }
                    await window.WPP.group.setProperty(params.groupId, params.property, params.value);
                    result = { success: true, groupId: params.groupId, property: params.property };
                    console.log('[WPP-Bridge] ✅ 群组属性修改成功');
                    break;
                    
                case 'ADD_GROUP_PARTICIPANTS':
                    console.log('[WPP-Bridge] ➕ 添加群组成员:', params.groupId, params.participants);
                    if (!window.WPP?.group?.addParticipants) {
                        throw new Error('WPP.group.addParticipants 不可用');
                    }
                    const addResult = await window.WPP.group.addParticipants(params.groupId, params.participants);
                    result = { success: true, groupId: params.groupId, result: serializeResult(addResult) };
                    console.log('[WPP-Bridge] ✅ 群组成员添加成功');
                    break;
                    
                case 'PROMOTE_GROUP_PARTICIPANTS':
                    console.log('[WPP-Bridge] ⬆️ 提升群组管理员:', params.groupId, params.participants);
                    if (!window.WPP?.group?.promoteParticipants) {
                        throw new Error('WPP.group.promoteParticipants 不可用');
                    }
                    const promoteResult = await window.WPP.group.promoteParticipants(params.groupId, params.participants);
                    result = { success: true, groupId: params.groupId, result: serializeResult(promoteResult) };
                    console.log('[WPP-Bridge] ✅ 群组管理员提升成功');
                    break;
                    
                case 'LEAVE_GROUP':
                    console.log('[WPP-Bridge] 🚪 退出群组:', params.groupId);
                    if (!window.WPP?.group?.leave) {
                        throw new Error('WPP.group.leave 不可用');
                    }
                    await window.WPP.group.leave(params.groupId);
                    result = { success: true, groupId: params.groupId };
                    console.log('[WPP-Bridge] ✅ 退出群组成功');
                    break;
                
                case 'JOIN_GROUP':
                    console.log('[WPP-Bridge] 🚪 加入群组:', params.inviteCode);
                    if (!window.WPP?.group?.join) {
                        throw new Error('WPP.group.join 不可用');
                    }
                    const joinResult = await window.WPP.group.join(params.inviteCode);
                    result = { success: true, inviteCode: params.inviteCode, groupId: joinResult };
                    console.log('[WPP-Bridge] ✅ 加入群组成功:', joinResult);
                    break;
                
                // 获取群组邀请链接信息 - 复刻 WhatsAppNew 的 WUPE.wa.getLinkInfo
                case 'GET_GROUP_INFO_FROM_INVITE_CODE':
                    console.log('[WPP-Bridge] 🔍 获取群组邀请信息:', params.inviteCode);
                    
                    let groupInviteInfo = null;
                    
                    // 方法1: 使用 WAComms.sendSmaxStanza (WhatsAppNew 的核心方法)
                    // 这是最可靠的方法，直接发送 IQ 请求到 WhatsApp 服务器
                    if (typeof require === 'function') {
                        try {
                            const WAComms = require('WAComms');
                            const WAWap = require('WAWap');
                            
                            if (WAComms?.sendSmaxStanza && WAWap?.wap && WAWap?.G_US && WAWap?.generateId) {
                                console.log('[WPP-Bridge] 尝试 WAComms.sendSmaxStanza...');
                                const iqResult = await WAComms.sendSmaxStanza(WAWap.wap("iq", {
                                    type: "get",
                                    xmlns: "w:g2",
                                    to: WAWap.G_US,
                                    id: WAWap.generateId()
                                }, WAWap.wap("invite", {
                                    code: params.inviteCode
                                })));
                                
                                if (iqResult && iqResult.content && iqResult.content[0]?.attrs) {
                                    const attrs = iqResult.content[0].attrs;
                                    groupInviteInfo = {
                                        subject: attrs.subject || '未知群组',
                                        id: attrs.id ? `${attrs.id}@g.us` : `${params.inviteCode}@g.us`,
                                        desc: iqResult.groupMetadata?.__x_desc || iqResult.groupMetadata?.desc || '',
                                        size: parseInt(attrs.size) || iqResult.groupMetadata?.__x_size || 0,
                                        inviteCode: params.inviteCode,
                                        creation: attrs.creation ? parseInt(attrs.creation) : null,
                                        _method: 'WAComms.sendSmaxStanza'
                                    };
                                    console.log('[WPP-Bridge] ✅ WAComms.sendSmaxStanza 成功:', groupInviteInfo);
                                }
                            }
                        } catch (e) {
                            console.warn('[WPP-Bridge] WAComms.sendSmaxStanza 失败:', e.message);
                        }
                    }
                    
                    // 方法2: 使用 WAWebGroupInviteJob.queryGroupInvite
                    if (!groupInviteInfo && typeof require === 'function') {
                        try {
                            const GroupInviteJob = require('WAWebGroupInviteJob');
                            if (GroupInviteJob?.queryGroupInvite) {
                                console.log('[WPP-Bridge] 尝试 WAWebGroupInviteJob.queryGroupInvite...');
                                const info = await GroupInviteJob.queryGroupInvite(params.inviteCode);
                                if (info) {
                                    groupInviteInfo = {
                                        subject: info.subject || info.groupMetadata?.subject || '未知群组',
                                        id: info.id?._serialized || info.groupMetadata?.id?._serialized || `${params.inviteCode}@g.us`,
                                        desc: info.desc || info.groupMetadata?.__x_desc || info.groupMetadata?.desc || '',
                                        size: info.size || info.groupMetadata?.__x_size || info.groupMetadata?.size || 0,
                                        inviteCode: params.inviteCode,
                                        _method: 'WAWebGroupInviteJob.queryGroupInvite'
                                    };
                                    console.log('[WPP-Bridge] ✅ WAWebGroupInviteJob 成功:', groupInviteInfo);
                                }
                            }
                        } catch (e) {
                            console.warn('[WPP-Bridge] WAWebGroupInviteJob 失败:', e.message);
                        }
                    }
                    
                    // 方法3: 使用 Store.GroupInvite.queryGroupInvite
                    if (!groupInviteInfo && window.Store?.GroupInvite?.queryGroupInvite) {
                        try {
                            console.log('[WPP-Bridge] 尝试 Store.GroupInvite.queryGroupInvite...');
                            const info = await window.Store.GroupInvite.queryGroupInvite(params.inviteCode);
                            if (info) {
                                groupInviteInfo = {
                                    subject: info.subject || info.name || '未知群组',
                                    id: info.id?._serialized || info.id || `${params.inviteCode}@g.us`,
                                    desc: info.desc || info.description || '',
                                    size: info.size || info.participants?.length || 0,
                                    inviteCode: params.inviteCode,
                                    _method: 'Store.GroupInvite.queryGroupInvite'
                                };
                                console.log('[WPP-Bridge] ✅ Store.GroupInvite 成功:', groupInviteInfo);
                            }
                        } catch (e) {
                            console.warn('[WPP-Bridge] Store.GroupInvite 失败:', e.message);
                        }
                    }
                    
                    // 方法4: 使用 WPP.group.getGroupInfoFromInviteCode
                    if (!groupInviteInfo && window.WPP?.group?.getGroupInfoFromInviteCode) {
                        try {
                            console.log('[WPP-Bridge] 尝试 WPP.group.getGroupInfoFromInviteCode...');
                            const info = await window.WPP.group.getGroupInfoFromInviteCode(params.inviteCode);
                            if (info) {
                                groupInviteInfo = {
                                    subject: info.subject || info.name || info.groupName || '未知群组',
                                    id: info.id?._serialized || info.id || `${params.inviteCode}@g.us`,
                                    desc: info.desc || info.description || info.descriptionText || '',
                                    size: info.size || info.participants?.length || 0,
                                    inviteCode: params.inviteCode,
                                    _method: 'WPP.group.getGroupInfoFromInviteCode'
                                };
                                console.log('[WPP-Bridge] ✅ WPP.group.getGroupInfoFromInviteCode 成功:', groupInviteInfo);
                            }
                        } catch (e) {
                            console.warn('[WPP-Bridge] WPP.group.getGroupInfoFromInviteCode 失败:', e.message);
                        }
                    }
                    
                    if (!groupInviteInfo) {
                        throw new Error('无法获取群组信息，所有方法都失败了');
                    }
                    
                    result = groupInviteInfo;
                    break;
                
                // 创建群组 - 使用 WAWebCreateGroupAction (WhatsApp 内部模块)
                case 'CREATE_GROUP':
                    console.log('[WPP-Bridge] 📝 创建群组:', params.groupName);
                    
                    // 只使用 WAWebCreateGroupAction - WhatsApp 内部模块，最可靠
                    if (typeof require !== 'function') {
                        throw new Error('require 函数不可用，无法加载 WhatsApp 内部模块');
                    }
                    
                    const CreateGroupAction = require('WAWebCreateGroupAction');
                    if (!CreateGroupAction?.createGroup) {
                        throw new Error('WAWebCreateGroupAction.createGroup 不可用');
                    }
                    
                    console.log('[WPP-Bridge] 使用 WAWebCreateGroupAction.createGroup...');
                    const createResult = await CreateGroupAction.createGroup({
                        announce: true,
                        ephemeralDuration: 0,
                        full: undefined,
                        memberAddMode: true,
                        membershipApprovalMode: false,
                        parentGroupId: undefined,
                        restrict: true,
                        thumb: undefined,
                        title: params.groupName
                    }, params.participants || []);
                    
                    if (!createResult) {
                        throw new Error('创建群组返回空结果');
                    }
                    
                    console.log('[WPP-Bridge] 创建结果:', createResult);
                    
                    // 处理多种返回格式：
                    // 1. 直接返回 Wid 对象: { server: 'g.us', user: '...', _serialized: '...@g.us' }
                    // 2. 包含 gid 属性: { gid: { _serialized: '...' } }
                    // 3. 包含 wid 属性: { wid: { _serialized: '...' } }
                    // 4. 包含 id 属性: { id: '...' } 或 { id: { _serialized: '...' } }
                    let newGroupId = null;
                    
                    if (createResult._serialized) {
                        // 直接返回 Wid 对象
                        newGroupId = createResult._serialized;
                    } else if (createResult.gid?._serialized) {
                        newGroupId = createResult.gid._serialized;
                    } else if (createResult.wid?._serialized) {
                        newGroupId = createResult.wid._serialized;
                    } else if (createResult.id?._serialized) {
                        newGroupId = createResult.id._serialized;
                    } else if (typeof createResult.id === 'string') {
                        newGroupId = createResult.id;
                    } else if (createResult.server && createResult.user) {
                        // 直接从 Wid 对象属性构建
                        newGroupId = `${createResult.user}@${createResult.server}`;
                    }
                    
                    if (!newGroupId) {
                        console.error('[WPP-Bridge] 无法解析创建结果:', createResult);
                        throw new Error('无法从创建结果中获取群组 ID');
                    }
                    
                    result = {
                        success: true,
                        groupId: newGroupId,
                        _method: 'WAWebCreateGroupAction.createGroup'
                    };
                    console.log('[WPP-Bridge] ✅ 创建群组成功:', result);
                    break;
                
                // 设置群组图片 - 复刻 WhatsAppNew 的 WUPE.wa.setPic
                case 'SET_GROUP_ICON':
                    console.log('[WPP-Bridge] 🖼️ 设置群组图片:', params.groupId);
                    
                    let setIconResult = false;
                    
                    // 方法1: 使用 WPP.group.setIcon
                    if (window.WPP?.group?.setIcon) {
                        try {
                            console.log('[WPP-Bridge] 尝试 WPP.group.setIcon...');
                            await window.WPP.group.setIcon(params.groupId, params.imageData);
                            setIconResult = true;
                            console.log('[WPP-Bridge] ✅ WPP.group.setIcon 成功');
                        } catch (e) {
                            console.warn('[WPP-Bridge] WPP.group.setIcon 失败:', e.message);
                        }
                    }
                    
                    // 方法2: 使用 Store.Wap.sendSetPicture
                    if (!setIconResult && window.Store?.Wap?.sendSetPicture) {
                        try {
                            console.log('[WPP-Bridge] 尝试 Store.Wap.sendSetPicture...');
                            await window.Store.Wap.sendSetPicture(params.groupId, params.thumbnail || params.imageData, params.imageData);
                            setIconResult = true;
                            console.log('[WPP-Bridge] ✅ Store.Wap.sendSetPicture 成功');
                        } catch (e) {
                            console.warn('[WPP-Bridge] Store.Wap.sendSetPicture 失败:', e.message);
                        }
                    }
                    
                    result = { success: setIconResult };
                    break;
                
                case 'EXECUTE_CUSTOM':
                    // 执行自定义代码（谨慎使用）
                    const func = new Function('WPP', 'params', params.code);
                    result = await func(window.WPP, params.args);
                    break;
                
                case 'SET_THEME':
                    // 设置主题 - 完全复刻 WhatsAppNew 的实现
                    // WhatsAppNew 使用布尔值: true = dark, false = light
                    const themeParam = params.theme;
                    // 支持布尔值和字符串两种格式
                    const isDarkTheme = themeParam === true || themeParam === 'dark';
                    const themeValue = isDarkTheme ? 'dark' : 'light';
                    
                    console.log('[WPP-Bridge] 🎨 设置主题:', themeValue, '(isDark:', isDarkTheme, ')');
                    
                    let themeSuccess = false;
                    let themeMethod = '';
                    let themeMethods = []; // 记录所有成功的方法
                    
                    // 🔧 完全复刻 WhatsAppNew 的 WUPE.opcoes.temaEscuro 实现
                    // 参考: dropzone.js 中的 function m(e) { ... }
                    if (typeof require === 'function') {
                        try {
                            // 步骤1: 禁用系统主题模式 (WhatsAppNew: setSystemThemeMode(!1))
                            try {
                                const UserPrefsGeneral = require('WAWebUserPrefsGeneral');
                                if (UserPrefsGeneral) {
                                    if (UserPrefsGeneral.setSystemThemeMode) {
                                        UserPrefsGeneral.setSystemThemeMode(false);
                                        themeMethods.push('setSystemThemeMode(false)');
                                        console.log('[WPP-Bridge] ✅ setSystemThemeMode(false)');
                                    }
                                    
                                    // 步骤2: 设置主题 (WhatsAppNew: setTheme(e))
                                    // 注意: WhatsApp API 接受字符串 'dark' 或 'light'
                                    if (UserPrefsGeneral.setTheme) {
                                        UserPrefsGeneral.setTheme(themeValue);
                                        themeSuccess = true;
                                        themeMethods.push('WAWebUserPrefsGeneral.setTheme');
                                        console.log('[WPP-Bridge] ✅ WAWebUserPrefsGeneral.setTheme("' + themeValue + '")');
                                    }
                                }
                            } catch (e) {
                                console.log('[WPP-Bridge] WAWebUserPrefsGeneral 不可用:', e.message);
                            }
                            
                            // 步骤3: 应用主题到 UI (WhatsAppNew: applyThemeToUI(e))
                            try {
                                const ThemeContext = require('WAWebThemeContext');
                                if (ThemeContext && ThemeContext.applyThemeToUI) {
                                    ThemeContext.applyThemeToUI(themeValue);
                                    themeSuccess = true;
                                    themeMethods.push('WAWebThemeContext.applyThemeToUI');
                                    console.log('[WPP-Bridge] ✅ WAWebThemeContext.applyThemeToUI("' + themeValue + '")');
                                }
                            } catch (e) {
                                console.log('[WPP-Bridge] WAWebThemeContext 不可用:', e.message);
                            }
                            
                            // 步骤4: 设置系统主题变量 (WhatsAppNew: WAWebSystemTheme.theme=e)
                            try {
                                const SystemTheme = require('WAWebSystemTheme');
                                if (SystemTheme) {
                                    SystemTheme.theme = themeValue;
                                    themeSuccess = true;
                                    themeMethods.push('WAWebSystemTheme.theme');
                                    console.log('[WPP-Bridge] ✅ WAWebSystemTheme.theme = "' + themeValue + '"');
                                }
                            } catch (e) {
                                console.log('[WPP-Bridge] WAWebSystemTheme 不可用:', e.message);
                            }
                            
                            // 步骤5: 触发 React 组件更新 - 完全复刻 WhatsAppNew 的实现
                            // 关键: 使用 setState 而不是 forceUpdate!
                            try {
                                const appWrapper = document.querySelector('.app-wrapper-web');
                                if (appWrapper) {
                                    const reactKey = Object.keys(appWrapper).find(key => 
                                        key.startsWith('__reactFiber') || key.startsWith('__reactInternalInstance')
                                    );
                                    if (reactKey) {
                                        let fiber = appWrapper[reactKey];
                                        let foundThemeComponent = false;
                                        while (fiber) {
                                            const stateNode = fiber.stateNode;
                                            // WhatsAppNew 的关键逻辑: 找到包含 theme 和 systemThemeMode 状态的组件
                                            if (stateNode && 
                                                stateNode.state && 
                                                stateNode.state.theme !== undefined && 
                                                stateNode.state.systemThemeMode !== undefined &&
                                                typeof stateNode.setState === 'function') {
                                                // 使用 setState 更新主题状态
                                                stateNode.setState({
                                                    theme: themeValue,
                                                    systemThemeMode: false
                                                }, () => {
                                                    console.log('[WPP-Bridge] ✅ React setState 回调完成');
                                                });
                                                foundThemeComponent = true;
                                                themeMethods.push('React.setState(theme)');
                                                console.log('[WPP-Bridge] ✅ 找到主题组件并使用 setState 更新');
                                                break; // 找到后退出循环
                                            }
                                            fiber = fiber.return;
                                        }
                                        
                                        // 如果没找到主题组件，尝试 forceUpdate 作为备用
                                        if (!foundThemeComponent) {
                                            fiber = appWrapper[reactKey];
                                            let updateCount = 0;
                                            while (fiber && updateCount < 10) {
                                                const stateNode = fiber.stateNode;
                                                if (stateNode && typeof stateNode.forceUpdate === 'function') {
                                                    stateNode.forceUpdate();
                                                    updateCount++;
                                                }
                                                fiber = fiber.return;
                                            }
                                            if (updateCount > 0) {
                                                themeMethods.push('React.forceUpdate(' + updateCount + ')');
                                                console.log('[WPP-Bridge] ✅ React 组件强制更新:', updateCount, '个组件');
                                            }
                                        }
                                    }
                                }
                            } catch (e) {
                                console.log('[WPP-Bridge] React 更新失败:', e.message);
                            }
                            
                        } catch (e) {
                            console.log('[WPP-Bridge] require 方法失败:', e.message);
                        }
                    }
                    
                    // 备用方法: Store.Theme
                    if (!themeSuccess && window.Store && window.Store.Theme && window.Store.Theme.setTheme) {
                        try {
                            window.Store.Theme.setTheme(themeValue);
                            themeSuccess = true;
                            themeMethods.push('Store.Theme.setTheme');
                            console.log('[WPP-Bridge] ✅ Store.Theme.setTheme("' + themeValue + '")');
                        } catch (e) {
                            console.log('[WPP-Bridge] Store.Theme 失败:', e);
                        }
                    }
                    
                    // 备用方法: WPP.whatsapp.Theme
                    if (!themeSuccess && window.WPP && window.WPP.whatsapp && window.WPP.whatsapp.Theme) {
                        try {
                            window.WPP.whatsapp.Theme.setTheme(themeValue);
                            themeSuccess = true;
                            themeMethods.push('WPP.whatsapp.Theme.setTheme');
                            console.log('[WPP-Bridge] ✅ WPP.whatsapp.Theme.setTheme("' + themeValue + '")');
                        } catch (e) {
                            console.log('[WPP-Bridge] WPP.whatsapp.Theme 失败:', e);
                        }
                    }
                    
                    // 最终备用: localStorage + body class
                    try {
                        localStorage.setItem('theme', themeValue);
                        if (isDarkTheme) {
                            document.body.classList.add('dark');
                        } else {
                            document.body.classList.remove('dark');
                        }
                        themeMethods.push('localStorage+body');
                        console.log('[WPP-Bridge] ✅ localStorage + body class');
                        
                        if (!themeSuccess) {
                            themeSuccess = true;
                        }
                    } catch (e) {
                        console.log('[WPP-Bridge] localStorage+body 失败:', e);
                    }
                    
                    themeMethod = themeMethods.join(', ');
                    result = { 
                        success: themeSuccess, 
                        method: themeMethod, 
                        theme: themeValue, 
                        isDark: isDarkTheme,
                        methods: themeMethods 
                    };
                    break;
                    
                // ========================================
                // Number Checker API - 号码检测
                // ========================================
                
                case 'QUERY_NUMBER_EXISTS':
                    console.log('[WPP-Bridge] 🔍 检测号码是否注册:', params.number);
                    
                    try {
                        let queryResult = null;
                        
                        // 方法1: 使用 WPP.contact.queryExists (推荐)
                        if (window.WPP?.contact?.queryExists) {
                            console.log('[WPP-Bridge] 使用 WPP.contact.queryExists');
                            queryResult = await window.WPP.contact.queryExists(params.number);
                            console.log('[WPP-Bridge] queryExists 结果:', queryResult);
                            
                            // 🔧 修复：检查 wid 是否有效，wid 为 undefined 表示号码未注册
                            // queryExists 返回对象但 wid 为 undefined 时，表示号码不存在
                            const hasValidWid = queryResult && queryResult.wid !== undefined && queryResult.wid !== null;
                            
                            if (hasValidWid) {
                                result = {
                                    exists: true,
                                    wid: queryResult.wid?._serialized || queryResult.wid?.toString() || null,
                                    isBusiness: queryResult.biz || false,
                                    bizInfo: queryResult.bizInfo || null
                                };
                                console.log('[WPP-Bridge] ✅ 号码已注册, wid:', result.wid);
                            } else {
                                result = { exists: false };
                                console.log('[WPP-Bridge] ❌ 号码未注册 (wid 为空)');
                            }
                        }
                        // 方法2: 使用 Store.Contact.find (备用)
                        else if (window.Store?.Contact?.find) {
                            console.log('[WPP-Bridge] 使用 Store.Contact.find');
                            try {
                                const contact = await window.Store.Contact.find(params.number);
                                if (contact) {
                                    result = {
                                        exists: true,
                                        wid: contact.id?._serialized || contact.id?.toString() || null,
                                        isBusiness: contact.isBusiness || false
                                    };
                                } else {
                                    result = { exists: false };
                                }
                            } catch (e) {
                                console.warn('[WPP-Bridge] Store.Contact.find 失败:', e.message);
                                result = { exists: false, error: e.message };
                            }
                        }
                        // 方法3: 使用 WPP.whatsapp.ContactStore (备用)
                        else if (window.WPP?.whatsapp?.ContactStore?.find) {
                            console.log('[WPP-Bridge] 使用 WPP.whatsapp.ContactStore.find');
                            try {
                                const contact = await window.WPP.whatsapp.ContactStore.find(params.number);
                                if (contact) {
                                    result = {
                                        exists: true,
                                        wid: contact.id?._serialized || null,
                                        isBusiness: contact.isBusiness || false
                                    };
                                } else {
                                    result = { exists: false };
                                }
                            } catch (e) {
                                console.warn('[WPP-Bridge] ContactStore.find 失败:', e.message);
                                result = { exists: false, error: e.message };
                            }
                        }
                        else {
                            throw new Error('没有可用的号码检测 API');
                        }
                        
                        console.log('[WPP-Bridge] ✅ 号码检测结果:', result);
                        
                    } catch (queryError) {
                        console.error('[WPP-Bridge] ❌ 号码检测失败:', queryError);
                        result = { exists: false, error: queryError.message };
                    }
                    break;
                    
                default:
                    throw new Error(`未知的 action: ${action}`);
            }
            
            console.log(`[WPP-Bridge] ✅ 请求成功:`, action, result);
            
            // 序列化结果，确保可以通过 postMessage 传递
            const serializedResult = serializeResult(result);
            
            // 发送成功响应
            window.postMessage({
                type: 'WPP_BRIDGE_RESPONSE',
                requestId: requestId,
                success: true,
                result: serializedResult
            }, '*');
            
        } catch (error) {
            console.error(`[WPP-Bridge] ❌ 请求失败:`, action, error);
            
            // 发送错误响应
            window.postMessage({
                type: 'WPP_BRIDGE_RESPONSE',
                requestId: requestId,
                success: false,
                error: {
                    message: error.message,
                    stack: error.stack
                }
            }, '*');
        }
    });
    
    console.log('[WPP-Bridge] ✅ 桥接初始化完成，等待请求...');
    
    // ========================================
    // 号码检测专用监听器 (用于 NumberChecker 模块)
    // ========================================
    window.addEventListener('message', async function(event) {
        if (event.source !== window) return;
        if (!event.data || event.data.type !== 'NUMBER_CHECK_REQUEST') return;
        
        const { requestId, number } = event.data;
        console.log('[WPP-Bridge] 📱 收到号码检测请求:', number);
        
        try {
            let result = null;
            
            // 方法1: 使用 WPP.contact.queryExists
            if (window.WPP?.contact?.queryExists) {
                console.log('[WPP-Bridge] 使用 WPP.contact.queryExists 检测');
                const queryResult = await window.WPP.contact.queryExists(number);
                console.log('[WPP-Bridge] queryExists 原始结果:', queryResult);
                
                // 🔧 修复：检查 wid 是否有效，wid 为 undefined 表示号码未注册
                const hasValidWid = queryResult && queryResult.wid !== undefined && queryResult.wid !== null;
                
                if (hasValidWid) {
                    result = {
                        exists: true,
                        wid: queryResult.wid?._serialized || queryResult.wid?.toString() || null,
                        isBusiness: queryResult.biz || false,
                        bizInfo: queryResult.bizInfo || null
                    };
                    console.log('[WPP-Bridge] ✅ 号码已注册');
                } else {
                    result = { exists: false };
                    console.log('[WPP-Bridge] ❌ 号码未注册 (wid 为空)');
                }
            }
            // 方法2: 使用 Store.Contact.find
            else if (window.Store?.Contact?.find) {
                console.log('[WPP-Bridge] 使用 Store.Contact.find 检测');
                try {
                    const contact = await window.Store.Contact.find(number);
                    result = contact ? {
                        exists: true,
                        wid: contact.id?._serialized || null,
                        isBusiness: contact.isBusiness || false
                    } : { exists: false };
                } catch (e) {
                    result = { exists: false, error: e.message };
                }
            }
            else {
                throw new Error('没有可用的号码检测 API');
            }
            
            console.log('[WPP-Bridge] ✅ 号码检测结果:', result);
            
            window.postMessage({
                type: 'NUMBER_CHECK_RESPONSE',
                requestId: requestId,
                result: result
            }, '*');
            
        } catch (error) {
            console.error('[WPP-Bridge] ❌ 号码检测失败:', error);
            window.postMessage({
                type: 'NUMBER_CHECK_RESPONSE',
                requestId: requestId,
                error: error.message
            }, '*');
        }
    });
    
    console.log('[WPP-Bridge] ✅ 号码检测监听器已注册');
    
})();

