/**
 * WUPE Group API - 群组管理API实现
 * 只使用 WPP (WA-JS) API，保持简洁和稳定
 * 
 * 如果 WPP 不可用，直接失败并提示用户加载 WPP
 */

(function() {
    'use strict';
    
    console.log('[WUPE-Group] 🚀 加载群组管理API...');
    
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
                    console.log('[WUPE-Group] ✅ WUPE基础对象已就绪');
                    resolve();
                } else if (attempts >= maxAttempts) {
                    console.warn('[WUPE-Group] ⚠️ WUPE对象未找到，将创建基础结构');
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
     * 等待 WPP (WA-JS) 对象就绪
     */
    async function ensureWPP() {
        console.log('[WUPE-Group] 🔍 检查 WPP 状态...');
        
        // 如果 WPP 已经就绪，直接返回
        if (window.WPP && window.WPP.isReady && window.WPP.group) {
            console.log('[WUPE-Group] ✅ WPP 已就绪');
            return true;
        }
        
        // 如果 loadWPP 函数存在，调用它
        if (typeof window.loadWPP === 'function') {
            console.log('[WUPE-Group] 🔄 调用 window.loadWPP() 加载 WPP...');
            try {
                await window.loadWPP();
                console.log('[WUPE-Group] ✅ WPP 加载成功');
                return true;
            } catch (error) {
                console.error('[WUPE-Group] ❌ WPP 加载失败:', error);
            }
        }
        
        // 尝试等待 WPP 就绪
        console.log('[WUPE-Group] ⏳ 等待 WPP 对象就绪（最多15秒）...');
        
        return new Promise((resolve) => {
            let attempts = 0;
            const maxAttempts = 150; // 15秒
            
            const check = () => {
                attempts++;
                
                if (window.WPP && window.WPP.isReady && window.WPP.group) {
                    console.log('[WUPE-Group] ✅ WPP 已就绪');
                    console.log('[WUPE-Group]   - WPP.version:', window.WPP.version);
                    console.log('[WUPE-Group]   - WPP.group:', typeof window.WPP.group);
                    resolve(true);
                } else if (attempts >= maxAttempts) {
                    console.error('[WUPE-Group] ❌ WPP 等待超时（15秒）');
                    console.error('[WUPE-Group] 💡 请运行: await window.loadWPP()');
                    resolve(false);
                } else {
                    if (attempts % 20 === 0) {
                        console.log(`[WUPE-Group] ⏳ 等待 WPP... (${(attempts * 100 / 1000).toFixed(1)}秒)`);
                    }
                    setTimeout(check, 100);
                }
            };
            
            check();
        });
    }
    
    /**
     * 初始化群组API
     */
    async function initGroupAPI() {
        await waitForWUPE();
        
        console.log('[WUPE-Group] 开始初始化群组API...');
        
        // 等待 WPP 就绪
        const wppReady = await ensureWPP();
        
        if (!wppReady) {
            console.error('[WUPE-Group] ❌ WPP 未就绪！');
            console.error('[WUPE-Group] 群组管理功能需要 WPP (WA-JS)');
            console.error('[WUPE-Group] 💡 解决方案:');
            console.error('[WUPE-Group]   1. 刷新页面: Ctrl+Shift+R');
            console.error('[WUPE-Group]   2. 或运行: await window.loadWPP()');
            console.error('[WUPE-Group]   3. 或等待10秒后重试');
        } else {
            console.log('[WUPE-Group] 🎉 WPP 已就绪，群组API可用');
        }
        
        // ============================================
        // 创建 WUPE.group 命名空间
        // ============================================
        
        if (!window.WUPE.group) {
            window.WUPE.group = {};
        }
        
        // ============================================
        // 群组修改方法（只使用 WPP API）
        // ============================================
        
        /**
         * 修改群组标题
         */
        window.WUPE.group.setSubject = async function(groupId, subject) {
            console.log(`[WUPE.group.setSubject] 修改群组标题: ${groupId} → ${subject}`);
            
            if (!window.WPP || !window.WPP.isReady || !window.WPP.group) {
                const error = 'WPP 未加载。请刷新页面或运行: await window.loadWPP()';
                console.error('[WUPE.group.setSubject] ❌', error);
                throw new Error(error);
            }
            
            console.log('[WUPE.group.setSubject] 🎯 使用 WPP.group.setSubject');
            const result = await window.WPP.group.setSubject(groupId, subject);
            
            console.log('[WUPE.group.setSubject] ✅ 成功！', result);
            return { success: true, method: 'WPP.group.setSubject', result };
        };
        
        /**
         * 修改群组描述
         */
        window.WUPE.group.setDescription = async function(groupId, description) {
            console.log(`[WUPE.group.setDescription] 修改群组描述: ${groupId}`);
            
            if (!window.WPP || !window.WPP.isReady || !window.WPP.group) {
                throw new Error('WPP 未加载');
            }
            
            console.log('[WUPE.group.setDescription] 🎯 使用 WPP.group.setDescription');
            const result = await window.WPP.group.setDescription(groupId, description);
            
            console.log('[WUPE.group.setDescription] ✅ 成功！', result);
            return { success: true, method: 'WPP.group.setDescription', result };
        };
        
        /**
         * 修改群组图片
         */
        window.WUPE.group.setPicture = async function(groupId, base64Image) {
            console.log(`[WUPE.group.setPicture] 修改群组图片: ${groupId}`);
            
            if (!window.WPP || !window.WPP.isReady || !window.WPP.group) {
                throw new Error('WPP 未加载');
            }
            
            console.log('[WUPE.group.setPicture] 🎯 使用 WPP.group.setIcon (WA-JS正确方法名)');
            const result = await window.WPP.group.setIcon(groupId, base64Image);
            
            console.log('[WUPE.group.setPicture] ✅ 成功！', result);
            return { success: true, method: 'WPP.group.setIcon', result };
        };
        
        /**
         * 修改群组权限设置
         * @param {string} property - 'announcement'=仅管理员发消息, 'locked'=仅管理员编辑
         */
        window.WUPE.group.setProperty = async function(groupId, property, value) {
            console.log(`[WUPE.group.setProperty] 修改群组权限: ${groupId}, ${property}=${value}`);
            
            if (!window.WPP || !window.WPP.isReady || !window.WPP.group) {
                throw new Error('WPP 未加载');
            }
            
            console.log('[WUPE.group.setProperty] 🎯 使用 WPP.group.setProperty');
            const result = await window.WPP.group.setProperty(groupId, property, value);
            
            console.log('[WUPE.group.setProperty] ✅ 成功！', result);
            return { success: true, method: 'WPP.group.setProperty', result };
        };
        
        // ============================================
        // 群组成员管理方法
        // ============================================
        
        /**
         * 添加成员到群组
         */
        window.WUPE.group.addParticipants = async function(groupId, participants) {
            console.log(`[WUPE.group.addParticipants] 添加成员: ${groupId}, ${participants.length}人`);
            
            if (!window.WPP || !window.WPP.isReady || !window.WPP.group) {
                throw new Error('WPP 未加载');
            }
            
            const participantArray = Array.isArray(participants) ? participants : [participants];
            
            console.log('[WUPE.group.addParticipants] 🎯 使用 WPP.group.addParticipants');
            const result = await window.WPP.group.addParticipants(groupId, participantArray);
            
            console.log('[WUPE.group.addParticipants] ✅ 成功！', result);
            return { success: true, method: 'WPP.group.addParticipants', result };
        };
        
        /**
         * 从群组移除成员
         */
        window.WUPE.group.removeParticipants = async function(groupId, participants) {
            console.log(`[WUPE.group.removeParticipants] 移除成员: ${groupId}, ${participants.length}人`);
            
            if (!window.WPP || !window.WPP.isReady || !window.WPP.group) {
                throw new Error('WPP 未加载');
            }
            
            const participantArray = Array.isArray(participants) ? participants : [participants];
            
            console.log('[WUPE.group.removeParticipants] 🎯 使用 WPP.group.removeParticipants');
            const result = await window.WPP.group.removeParticipants(groupId, participantArray);
            
            console.log('[WUPE.group.removeParticipants] ✅ 成功！', result);
            return { success: true, method: 'WPP.group.removeParticipants', result };
        };
        
        /**
         * 提升成员为管理员
         */
        window.WUPE.group.promoteParticipants = async function(groupId, participants) {
            console.log(`[WUPE.group.promoteParticipants] 提升管理员: ${groupId}, ${participants.length}人`);
            
            if (!window.WPP || !window.WPP.isReady || !window.WPP.group) {
                throw new Error('WPP 未加载');
            }
            
            const participantArray = Array.isArray(participants) ? participants : [participants];
            
            console.log('[WUPE.group.promoteParticipants] 🎯 使用 WPP.group.promoteParticipants');
            const result = await window.WPP.group.promoteParticipants(groupId, participantArray);
            
            console.log('[WUPE.group.promoteParticipants] ✅ 成功！', result);
            return { success: true, method: 'WPP.group.promoteParticipants', result };
        };
        
        /**
         * 降级管理员为普通成员
         */
        window.WUPE.group.demoteParticipants = async function(groupId, participants) {
            console.log(`[WUPE.group.demoteParticipants] 降级管理员: ${groupId}, ${participants.length}人`);
            
            if (!window.WPP || !window.WPP.isReady || !window.WPP.group) {
                throw new Error('WPP 未加载');
            }
            
            const participantArray = Array.isArray(participants) ? participants : [participants];
            
            console.log('[WUPE.group.demoteParticipants] 🎯 使用 WPP.group.demoteParticipants');
            const result = await window.WPP.group.demoteParticipants(groupId, participantArray);
            
            console.log('[WUPE.group.demoteParticipants] ✅ 成功！', result);
            return { success: true, method: 'WPP.group.demoteParticipants', result };
        };
        
        // ============================================
        // 群组操作方法
        // ============================================
        
        /**
         * 创建新群组
         */
        window.WUPE.group.create = async function(subject, participants = []) {
            console.log(`[WUPE.group.create] 创建群组: ${subject}, ${participants.length}人`);
            
            if (!window.WPP || !window.WPP.isReady || !window.WPP.group) {
                throw new Error('WPP 未加载');
            }
            
            console.log('[WUPE.group.create] 🎯 使用 WPP.group.create');
            const result = await window.WPP.group.create(subject, participants);
            
            console.log('[WUPE.group.create] ✅ 成功！', result);
            return { success: true, method: 'WPP.group.create', groupId: result.gid, result };
        };
        
        /**
         * 离开群组
         */
        window.WUPE.group.leave = async function(groupId) {
            console.log(`[WUPE.group.leave] 离开群组: ${groupId}`);
            
            if (!window.WPP || !window.WPP.isReady || !window.WPP.group) {
                throw new Error('WPP 未加载');
            }
            
            console.log('[WUPE.group.leave] 🎯 使用 WPP.group.leave');
            const result = await window.WPP.group.leave(groupId);
            
            console.log('[WUPE.group.leave] ✅ 成功！', result);
            return { success: true, method: 'WPP.group.leave', result };
        };
        
        /**
         * 通过邀请链接加入群组
         */
        window.WUPE.group.joinViaLink = async function(inviteCode) {
            console.log(`[WUPE.group.joinViaLink] 加入群组: ${inviteCode}`);
            
            if (!window.WPP || !window.WPP.isReady || !window.WPP.group) {
                throw new Error('WPP 未加载');
            }
            
            console.log('[WUPE.group.joinViaLink] 🎯 使用 WPP.group.join');
            const result = await window.WPP.group.join(inviteCode);
            
            console.log('[WUPE.group.joinViaLink] ✅ 成功！', result);
            return { success: true, method: 'WPP.group.join', result };
        };
        
        /**
         * 获取群组邀请码
         */
        window.WUPE.group.getInviteCode = async function(groupId) {
            console.log(`[WUPE.group.getInviteCode] 获取邀请码: ${groupId}`);
            
            if (!window.WPP || !window.WPP.isReady || !window.WPP.group) {
                throw new Error('WPP 未加载');
            }
            
            console.log('[WUPE.group.getInviteCode] 🎯 使用 WPP.group.getInviteCode');
            const code = await window.WPP.group.getInviteCode(groupId);
            
            console.log('[WUPE.group.getInviteCode] ✅ 成功！', code);
            return code;
        };
        
        /**
         * 获取群组信息（通过邀请码）
         */
        window.WUPE.group.getGroupByInvite = async function(inviteCode) {
            console.log(`[WUPE.group.getGroupByInvite] 获取群组信息: ${inviteCode}`);
            
            if (!window.WPP || !window.WPP.isReady || !window.WPP.group) {
                throw new Error('WPP 未加载');
            }
            
            console.log('[WUPE.group.getGroupByInvite] 🎯 使用 WPP.group.getGroupInfoFromInviteCode');
            const info = await window.WPP.group.getGroupInfoFromInviteCode(inviteCode);
            
            console.log('[WUPE.group.getGroupByInvite] ✅ 成功！', info);
            return info;
        };
        
        /**
         * 获取群组参与者
         */
        window.WUPE.group.getParticipants = async function(groupId) {
            console.log(`[WUPE.group.getParticipants] 获取群组成员: ${groupId}`);
            
            if (!window.WPP || !window.WPP.isReady || !window.WPP.group) {
                throw new Error('WPP 未加载');
            }
            
            console.log('[WUPE.group.getParticipants] 🎯 使用 WPP.group.getParticipants');
            const participants = await window.WPP.group.getParticipants(groupId);
            
            console.log('[WUPE.group.getParticipants] ✅ 成功！', participants.length, '人');
            return {
                participants: participants,
                admins: participants.filter(p => p.isAdmin || p.isSuperAdmin)
            };
        };
        
        // ============================================
        // 监听来自 Content Script 的跨上下文请求
        // ============================================
        
        console.log('[WUPE-Group] 🎧 设置跨上下文事件监听器...');
        
        window.addEventListener('wupeGroupRequest', async (event) => {
            const { requestId, method, params } = event.detail;
            console.log(`[WUPE-Group] 📨 收到请求: ${method}`, params);
            
            try {
                let result;
                
                switch (method) {
                    case 'setSubject':
                        result = await window.WUPE.group.setSubject(params.groupId, params.subject);
                        break;
                    
                    case 'setDescription':
                        result = await window.WUPE.group.setDescription(params.groupId, params.description);
                        break;
                    
                    case 'setPicture':
                        result = await window.WUPE.group.setPicture(params.groupId, params.base64Image);
                        break;
                    
                    case 'setProperty':
                        result = await window.WUPE.group.setProperty(params.groupId, params.property, params.value);
                        break;
                    
                    case 'addParticipants':
                        result = await window.WUPE.group.addParticipants(params.groupId, params.participants);
                        break;
                    
                    case 'promoteParticipants':
                        result = await window.WUPE.group.promoteParticipants(params.groupId, params.participants);
                        break;
                    
                    case 'create':
                        result = await window.WUPE.group.create(params.subject, params.participants);
                        break;
                    
                    case 'getGroupByInvite':
                        result = await window.WUPE.group.getGroupByInvite(params.inviteCode);
                        break;
                    
                    case 'leave':
                        result = await window.WUPE.group.leave(params.groupId);
                        break;
                    
                    default:
                        throw new Error(`未知方法: ${method}`);
                }
                
                console.log(`[WUPE-Group] ✅ ${method} 执行成功`);
                
                // 发送响应回 Content Script
                window.dispatchEvent(new CustomEvent('wupeGroupResponse', {
                    detail: {
                        requestId,
                        success: true,
                        result,
                        method
                    }
                }));
                
            } catch (error) {
                console.error(`[WUPE-Group] ❌ ${method} 执行失败:`, error.message);
                
                // 发送错误响应
                window.dispatchEvent(new CustomEvent('wupeGroupResponse', {
                    detail: {
                        requestId,
                        success: false,
                        error: error.message,
                        method
                    }
                }));
            }
        });
        
        console.log('[WUPE-Group] ✅ 跨上下文事件监听器已设置');
        
        // ============================================
        // 标记完成
        // ============================================
        
        window.WUPE._groupAPILoaded = true;
        window.WUPE._loadedAPIs = window.WUPE._loadedAPIs || [];
        window.WUPE._loadedAPIs.push('group');
        
        console.log('%c[WUPE-Group] 🎉 群组API加载完成！', 'color: #4CAF50; font-weight: bold; font-size: 14px');
        console.log('%c只使用 WPP (WA-JS) API - 简洁、稳定、可靠', 'color: #2196F3');
        console.log('📦 可用方法:', Object.keys(window.WUPE.group).join(', '));
        console.log('💡 如果 WPP 未加载，请运行: await window.loadWPP()');
        
        // 触发就绪事件
        window.dispatchEvent(new CustomEvent('wupeGroupReady', {
            detail: { timestamp: Date.now(), wppReady }
        }));
    }
    
    // 启动初始化
    initGroupAPI().catch(error => {
        console.error('[WUPE-Group] ❌ 初始化失败:', error);
    });
    
})();
