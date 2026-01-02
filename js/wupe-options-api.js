/**
 * WUPE Options API - 选项设置API
 * 实现WUPE.opcoes命名空间的所有方法
 * 
 * 包含主题设置、功能开关、限制解除等功能
 */

(function() {
    'use strict';
    
    console.log('[WUPE-Options] 🚀 加载选项API...');
    
    /**
     * 等待WUPE基础对象就绪
     */
    function waitForWUPE() {
        return new Promise((resolve) => {
            if (window.WUPE) {
                resolve();
                return;
            }
            
            let attempts = 0;
            const maxAttempts = 30;
            
            const check = () => {
                attempts++;
                if (window.WUPE) {
                    resolve();
                } else if (attempts >= maxAttempts) {
                    window.WUPE = window.WUPE || {};
                    resolve();
                } else {
                    setTimeout(check, 1000);
                }
            };
            
            check();
        });
    }
    
    /**
     * 初始化选项API
     */
    async function initOptionsAPI() {
        await waitForWUPE();
        
        console.log('[WUPE-Options] 开始初始化选项API...');
        
        // ============================================
        // WUPE.opcoes 命名空间（选项设置）
        // ============================================
        
        if (!window.WUPE.opcoes) {
            window.WUPE.opcoes = {};
        }
        
        /**
         * 深色主题开关
         * @param {boolean} enabled - true=启用深色主题，false=禁用
         */
        window.WUPE.opcoes.temaEscuro = function(enabled) {
            console.log(`[WUPE.opcoes.temaEscuro] 设置深色主题: ${enabled}`);
            
            try {
                if (enabled) {
                    // 添加深色主题类
                    document.body.classList.add('dark');
                    
                    // 修改CSS变量
                    document.documentElement.style.setProperty('--background-default', '#111b21');
                    document.documentElement.style.setProperty('--panel-background-lighter', '#202c33');
                    document.documentElement.style.setProperty('--text-primary', '#e9edef');
                    
                    localStorage.setItem('blacktheme', 'true');
                    console.log('[WUPE.opcoes.temaEscuro] ✅ 深色主题已启用');
                } else {
                    // 移除深色主题类
                    document.body.classList.remove('dark');
                    
                    // 恢复默认CSS变量
                    document.documentElement.style.removeProperty('--background-default');
                    document.documentElement.style.removeProperty('--panel-background-lighter');
                    document.documentElement.style.removeProperty('--text-primary');
                    
                    localStorage.setItem('blacktheme', 'false');
                    console.log('[WUPE.opcoes.temaEscuro] ✅ 深色主题已禁用');
                }
                
                return { success: true, enabled };
                
            } catch (error) {
                console.error('[WUPE.opcoes.temaEscuro] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 自动拒接电话 - 复刻 WhatsAppNew 的实现
         * @param {boolean} enabled - true=自动拒接，false=正常接听
         */
        window.WUPE.opcoes.rejeitaCall = function(enabled) {
            console.log(`[WUPE.opcoes.rejeitaCall] 设置自动拒接电话: ${enabled}`);
            
            try {
                if (enabled) {
                    // 保存设置
                    localStorage.setItem('rejeitarchamadas', 'true');
                    localStorage.setItem('autoRejectCalls', 'true');
                    
                    // 方法1: 拦截 Store.Call.handleCall
                    if (window.Store && window.Store.Call) {
                        // 保存原始方法
                        if (!window.Store.Call._originalHandleCall) {
                            window.Store.Call._originalHandleCall = window.Store.Call.handleCall;
                        }
                        
                        // 替换为自动拒接
                        window.Store.Call.handleCall = function(call) {
                            console.log('[WUPE.opcoes.rejeitaCall] 📞 自动拒接来电');
                            
                            // 记录统计
                            if (window.WUPE && window.WUPE.db && window.WUPE.db.track) {
                                window.WUPE.db.track('call_rejected');
                            }
                            
                            if (call && typeof call.reject === 'function') {
                                call.reject();
                            } else if (call && typeof call.end === 'function') {
                                call.end();
                            }
                            return Promise.resolve();
                        };
                        console.log('[WUPE.opcoes.rejeitaCall] ✅ Store.Call.handleCall 已拦截');
                    }
                    
                    // 方法2: 尝试通过 CallCollection 监听
                    try {
                        if (typeof require === 'function') {
                            const CallModule = require('WAWebCallCollection');
                            if (CallModule && CallModule.CallCollection) {
                                CallModule.CallCollection.on('add', (call) => {
                                    if (call && !call.outgoing && localStorage.getItem('rejeitarchamadas') === 'true') {
                                        console.log('[WUPE.opcoes.rejeitaCall] 📞 CallCollection 检测到来电');
                                        setTimeout(() => {
                                            if (call.reject) call.reject();
                                            else if (call.end) call.end();
                                        }, 100);
                                    }
                                });
                                console.log('[WUPE.opcoes.rejeitaCall] ✅ CallCollection 监听器已设置');
                            }
                        }
                    } catch (e) {
                        // CallCollection 不可用，忽略
                    }
                    
                    console.log('[WUPE.opcoes.rejeitaCall] ✅ 自动拒接已启用');
                } else {
                    // 清除设置
                    localStorage.setItem('rejeitarchamadas', 'false');
                    localStorage.setItem('autoRejectCalls', 'false');
                    
                    // 恢复正常接听
                    if (window.Store && window.Store.Call && window.Store.Call._originalHandleCall) {
                        window.Store.Call.handleCall = window.Store.Call._originalHandleCall;
                        console.log('[WUPE.opcoes.rejeitaCall] ✅ Store.Call.handleCall 已恢复');
                    }
                    
                    console.log('[WUPE.opcoes.rejeitaCall] ✅ 自动拒接已禁用');
                }
                
                return { success: true, enabled };
                
            } catch (error) {
                console.error('[WUPE.opcoes.rejeitaCall] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 解除删除消息限制（可以删除任何时间的消息）
         * @param {boolean} enabled - true=解除限制，false=恢复限制
         */
        window.WUPE.opcoes.liberaDeletarIlimitado = function(enabled) {
            console.log(`[WUPE.opcoes.liberaDeletarIlimitado] 解除删除限制: ${enabled}`);
            
            try {
                if (enabled) {
                    // 修改删除时间限制
                    if (window.Store && window.Store.MsgActionChecks) {
                        // 保存原始方法
                        if (!window.Store.MsgActionChecks._originalCanRevoke) {
                            window.Store.MsgActionChecks._originalCanRevoke = 
                                window.Store.MsgActionChecks.canRevoke;
                        }
                        
                        // 替换为永远返回true
                        window.Store.MsgActionChecks.canRevoke = function() {
                            return true;
                        };
                    }
                    
                    localStorage.setItem('habilitardeletarilimitado', 'true');
                    console.log('[WUPE.opcoes.liberaDeletarIlimitado] ✅ 删除限制已解除');
                } else {
                    // 恢复删除限制
                    if (window.Store && window.Store.MsgActionChecks && 
                        window.Store.MsgActionChecks._originalCanRevoke) {
                        window.Store.MsgActionChecks.canRevoke = 
                            window.Store.MsgActionChecks._originalCanRevoke;
                    }
                    
                    localStorage.setItem('habilitardeletarilimitado', 'false');
                    console.log('[WUPE.opcoes.liberaDeletarIlimitado] ✅ 删除限制已恢复');
                }
                
                return { success: true, enabled };
                
            } catch (error) {
                console.error('[WUPE.opcoes.liberaDeletarIlimitado] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 解除置顶聊天数量限制（默认只能置顶3个）
         * 复刻 WhatsAppNew 的实现 - 通过拦截 WAWebChatPinBridge 模块
         * @param {boolean} enabled - true=解除限制，false=恢复限制
         */
        window.WUPE.opcoes.liberaPins = function(enabled) {
            console.log(`[WUPE.opcoes.liberaPins] 解除置顶限制: ${enabled}`);
            
            try {
                // 保存设置
                localStorage.setItem('habilitafixartodos', enabled ? 'true' : 'false');
                localStorage.setItem('pinUnlimitedConversations', enabled ? 'true' : 'false');
                
                // 方法1: 通过 require 获取 WAWebChatPinBridge（WhatsAppNew 的核心方法）
                if (typeof require === 'function') {
                    const moduleNames = ['WAWebChatPinBridge', 'WAWebChatPinAction', 'WAWebPinChatBridge'];
                    
                    for (const moduleName of moduleNames) {
                        try {
                            const pinBridge = require(moduleName);
                            if (pinBridge) {
                                if (enabled) {
                                    // 保存原始方法
                                    if (pinBridge.getNumChatsPinned && !pinBridge._originalGetNumChatsPinned) {
                                        pinBridge._originalGetNumChatsPinned = pinBridge.getNumChatsPinned;
                                    }
                                    if (pinBridge.getNumConversationsPinned && !pinBridge._originalGetNumConversationsPinned) {
                                        pinBridge._originalGetNumConversationsPinned = pinBridge.getNumConversationsPinned;
                                    }
                                    
                                    // 替换为始终返回 1 的函数（让 WhatsApp 认为只有 1 个已固定）
                                    if (pinBridge.getNumChatsPinned) {
                                        pinBridge.getNumChatsPinned = () => Promise.resolve(1);
                                    }
                                    if (pinBridge.getNumConversationsPinned) {
                                        pinBridge.getNumConversationsPinned = () => 1;
                                    }
                                    
                                    console.log(`[WUPE.opcoes.liberaPins] ✅ 通过 ${moduleName} 启用`);
                                    return { success: true, enabled, method: moduleName };
                                } else {
                                    // 恢复原始方法
                                    if (pinBridge._originalGetNumChatsPinned) {
                                        pinBridge.getNumChatsPinned = pinBridge._originalGetNumChatsPinned;
                                    }
                                    if (pinBridge._originalGetNumConversationsPinned) {
                                        pinBridge.getNumConversationsPinned = pinBridge._originalGetNumConversationsPinned;
                                    }
                                    console.log(`[WUPE.opcoes.liberaPins] ✅ 通过 ${moduleName} 禁用`);
                                    return { success: true, enabled, method: moduleName };
                                }
                            }
                        } catch (e) {
                            // 模块不存在，继续尝试下一个
                        }
                    }
                }
                
                // 方法2: 通过 Store 对象修改（备用方案）
                if (enabled) {
                    if (window.Store && window.Store.PinChat) {
                        if (!window.Store.PinChat._originalCanPinMore) {
                            window.Store.PinChat._originalCanPinMore = window.Store.PinChat.canPinMore;
                        }
                        window.Store.PinChat.canPinMore = function() { return true; };
                    }
                    
                    if (window.Store && window.Store.Limits) {
                        window.Store.Limits.MAX_PIN_COUNT = 999;
                        window.Store.Limits.maxPinnedChats = 999;
                    }
                    
                    console.log('[WUPE.opcoes.liberaPins] ✅ 通过 Store 启用');
                } else {
                    if (window.Store && window.Store.PinChat && window.Store.PinChat._originalCanPinMore) {
                        window.Store.PinChat.canPinMore = window.Store.PinChat._originalCanPinMore;
                    }
                    console.log('[WUPE.opcoes.liberaPins] ✅ 通过 Store 禁用');
                }
                
                return { success: true, enabled, method: 'Store' };
                
            } catch (error) {
                console.error('[WUPE.opcoes.liberaPins] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 解除广播列表限制（可以添加更多联系人）
         * @param {boolean} enabled - true=解除限制，false=恢复限制
         */
        window.WUPE.opcoes.liberaCast = function(enabled) {
            console.log(`[WUPE.opcoes.liberaCast] 解除广播限制: ${enabled}`);
            
            try {
                if (enabled) {
                    // 修改广播列表限制
                    if (window.Store && window.Store.BroadcastList) {
                        // 保存原始最大值
                        if (typeof window.Store.BroadcastList._originalMaxParticipants === 'undefined') {
                            window.Store.BroadcastList._originalMaxParticipants = 
                                window.Store.BroadcastList.maxParticipants || 256;
                        }
                        
                        // 设置为更大的值
                        window.Store.BroadcastList.maxParticipants = 10000;
                    }
                    
                    localStorage.setItem('habilitashareall', 'true');
                    console.log('[WUPE.opcoes.liberaCast] ✅ 广播限制已解除');
                } else {
                    // 恢复广播限制
                    if (window.Store && window.Store.BroadcastList && 
                        typeof window.Store.BroadcastList._originalMaxParticipants !== 'undefined') {
                        window.Store.BroadcastList.maxParticipants = 
                            window.Store.BroadcastList._originalMaxParticipants;
                    }
                    
                    localStorage.setItem('habilitashareall', 'false');
                    console.log('[WUPE.opcoes.liberaCast] ✅ 广播限制已恢复');
                }
                
                return { success: true, enabled };
                
            } catch (error) {
                console.error('[WUPE.opcoes.liberaCast] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 自动下载媒体文件
         * @param {boolean} enabled - true=自动下载，false=手动下载
         */
        window.WUPE.opcoes.downloadMedia = function(enabled) {
            console.log(`[WUPE.opcoes.downloadMedia] 自动下载媒体: ${enabled}`);
            
            try {
                if (enabled) {
                    // 启用自动下载
                    if (window.Store && window.Store.Settings) {
                        window.Store.Settings.setAutoDownloadPhotos(true);
                        window.Store.Settings.setAutoDownloadVideos(true);
                        window.Store.Settings.setAutoDownloadAudios(true);
                        window.Store.Settings.setAutoDownloadDocuments(true);
                    }
                    
                    localStorage.setItem('downloadmedia', 'true');
                    console.log('[WUPE.opcoes.downloadMedia] ✅ 自动下载已启用');
                } else {
                    // 禁用自动下载
                    if (window.Store && window.Store.Settings) {
                        window.Store.Settings.setAutoDownloadPhotos(false);
                        window.Store.Settings.setAutoDownloadVideos(false);
                        window.Store.Settings.setAutoDownloadAudios(false);
                        window.Store.Settings.setAutoDownloadDocuments(false);
                    }
                    
                    localStorage.setItem('downloadmedia', 'false');
                    console.log('[WUPE.opcoes.downloadMedia] ✅ 自动下载已禁用');
                }
                
                return { success: true, enabled };
                
            } catch (error) {
                console.error('[WUPE.opcoes.downloadMedia] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 防撤回消息（保存被撤回的消息）
         * @param {boolean} enabled - true=启用防撤回，false=禁用
         */
        window.WUPE.opcoes.antiDelete = function(enabled) {
            console.log(`[WUPE.opcoes.antiDelete] 防撤回消息: ${enabled}`);
            
            try {
                if (enabled) {
                    // 保存原始消息到localStorage
                    if (window.Store && window.Store.Msg) {
                        // 监听消息撤回事件
                        window.addEventListener('message-revoked', function(event) {
                            const msg = event.detail;
                            console.log('[WUPE.opcoes.antiDelete] 消息被撤回，已保存:', msg);
                            
                            // 保存到localStorage
                            const revokedMsgs = JSON.parse(localStorage.getItem('revokedMessages') || '[]');
                            revokedMsgs.push({
                                id: msg.id,
                                from: msg.from,
                                body: msg.body,
                                type: msg.type,
                                timestamp: Date.now()
                            });
                            localStorage.setItem('revokedMessages', JSON.stringify(revokedMsgs));
                        });
                    }
                    
                    localStorage.setItem('antidelete', 'true');
                    console.log('[WUPE.opcoes.antiDelete] ✅ 防撤回已启用');
                } else {
                    localStorage.setItem('antidelete', 'false');
                    console.log('[WUPE.opcoes.antiDelete] ✅ 防撤回已禁用');
                }
                
                return { success: true, enabled };
                
            } catch (error) {
                console.error('[WUPE.opcoes.antiDelete] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 启用声音通知
         * @param {boolean} enabled - true=启用声音，false=禁用声音
         */
        window.WUPE.opcoes.habilitaSom = function(enabled) {
            console.log(`[WUPE.opcoes.habilitaSom] 声音通知: ${enabled}`);
            
            try {
                if (enabled) {
                    localStorage.setItem('ativasom', 'true');
                    console.log('[WUPE.opcoes.habilitaSom] ✅ 声音通知已启用');
                } else {
                    localStorage.setItem('ativasom', 'false');
                    console.log('[WUPE.opcoes.habilitaSom] ✅ 声音通知已禁用');
                }
                
                return { success: true, enabled };
                
            } catch (error) {
                console.error('[WUPE.opcoes.habilitaSom] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 自动回复功能
         * @param {boolean} enabled - true=启用自动回复，false=禁用
         */
        window.WUPE.opcoes.autoReply = function(enabled) {
            console.log(`[WUPE.opcoes.autoReply] 自动回复: ${enabled}`);
            
            try {
                if (enabled) {
                    // 监听新消息
                    window.addEventListener('new-message', function(event) {
                        const msg = event.detail;
                        
                        // 获取自动回复规则
                        const autoReplyRules = JSON.parse(localStorage.getItem('autoReplyRules') || '[]');
                        
                        for (const rule of autoReplyRules) {
                            if (msg.body && msg.body.includes(rule.keyword)) {
                                console.log('[WUPE.opcoes.autoReply] 触发自动回复');
                                
                                // 发送回复
                                if (window.wupeSimpleSend) {
                                    window.wupeSimpleSend(msg.from, rule.reply);
                                }
                                break;
                            }
                        }
                    });
                    
                    localStorage.setItem('autoreply', 'true');
                    console.log('[WUPE.opcoes.autoReply] ✅ 自动回复已启用');
                } else {
                    localStorage.setItem('autoreply', 'false');
                    console.log('[WUPE.opcoes.autoReply] ✅ 自动回复已禁用');
                }
                
                return { success: true, enabled };
                
            } catch (error) {
                console.error('[WUPE.opcoes.autoReply] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 快速回复功能
         * @param {boolean} enabled - true=启用快速回复，false=禁用
         */
        window.WUPE.opcoes.quickReply = function(enabled) {
            console.log(`[WUPE.opcoes.quickReply] 快速回复: ${enabled}`);
            
            try {
                if (enabled) {
                    localStorage.setItem('quickreply', 'true');
                    console.log('[WUPE.opcoes.quickReply] ✅ 快速回复已启用');
                } else {
                    localStorage.setItem('quickreply', 'false');
                    console.log('[WUPE.opcoes.quickReply] ✅ 快速回复已禁用');
                }
                
                return { success: true, enabled };
                
            } catch (error) {
                console.error('[WUPE.opcoes.quickReply] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        /**
         * 解除文件大小限制（可以发送更大的文件）
         * @param {boolean} enabled - true=解除限制，false=恢复限制
         */
        window.WUPE.opcoes.liberaTamanhoArquivo = function(enabled) {
            console.log(`[WUPE.opcoes.liberaTamanhoArquivo] 解除文件大小限制: ${enabled}`);
            
            try {
                if (enabled) {
                    // 修改文件大小限制
                    if (window.Store && window.Store.MediaUpload) {
                        // 保存原始限制
                        if (typeof window.Store.MediaUpload._originalMaxFileSize === 'undefined') {
                            window.Store.MediaUpload._originalMaxFileSize = 
                                window.Store.MediaUpload.maxFileSize || 16 * 1024 * 1024;
                        }
                        
                        // 设置为2GB
                        window.Store.MediaUpload.maxFileSize = 2 * 1024 * 1024 * 1024;
                    }
                    
                    localStorage.setItem('habilitar1gb', 'true');
                    console.log('[WUPE.opcoes.liberaTamanhoArquivo] ✅ 文件大小限制已解除');
                } else {
                    // 恢复文件大小限制
                    if (window.Store && window.Store.MediaUpload && 
                        typeof window.Store.MediaUpload._originalMaxFileSize !== 'undefined') {
                        window.Store.MediaUpload.maxFileSize = 
                            window.Store.MediaUpload._originalMaxFileSize;
                    }
                    
                    localStorage.setItem('habilitar1gb', 'false');
                    console.log('[WUPE.opcoes.liberaTamanhoArquivo] ✅ 文件大小限制已恢复');
                }
                
                return { success: true, enabled };
                
            } catch (error) {
                console.error('[WUPE.opcoes.liberaTamanhoArquivo] ❌ 失败:', error);
                return { success: false, error: error.message };
            }
        };
        
        console.log('[WUPE-Options] ✅ WUPE.opcoes 命名空间已初始化');
        
        // ============================================
        // 触发就绪事件
        // ============================================
        
        window.dispatchEvent(new CustomEvent('wupeOptionsReady', {
            detail: {
                timestamp: Date.now(),
                version: '1.0.0',
                features: [
                    'temaEscuro (深色主题)',
                    'rejeitaCall (自动拒接电话)',
                    'liberaDeletarIlimitado (解除删除限制)',
                    'liberaPins (解除置顶限制)',
                    'liberaCast (解除广播限制)',
                    'downloadMedia (自动下载媒体)',
                    'antiDelete (防撤回)',
                    'autoReply (自动回复)',
                    'quickReply (快速回复)',
                    'liberaTamanhoArquivo (解除文件大小限制)'
                ]
            }
        }));
        
        
        
        // 标记选项API已就绪
        window.WUPE._optionsAPILoaded = true;
        window.WUPE._loadedAPIs = window.WUPE._loadedAPIs || [];
        window.WUPE._loadedAPIs.push('options');
    }
    
    // 启动初始化
    initOptionsAPI().catch(error => {
        console.error('[WUPE-Options] ❌ 初始化失败:', error);
    });
    
})();


