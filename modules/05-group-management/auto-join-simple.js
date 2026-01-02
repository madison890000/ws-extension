/**
 * 群组链接自动加入 - 简化版本
 * 直接监听 DOM 变化来检测群组链接
 * 
 * @version 1.0.0
 */

(function() {
    'use strict';
    
    console.log('[AutoJoinSimple] 🚀 加载简化版群组链接自动加入...');
    
    // 配置
    const CONFIG = {
        enabled: false,
        processedLinks: new Set(),
        checkInterval: 2000, // 每2秒检查一次
        maxRetries: 3
    };
    
    /**
     * 初始化
     */
    function init() {
        console.log('[AutoJoinSimple] 初始化...');
        
        // 从 localStorage 读取配置
        CONFIG.enabled = localStorage.getItem('entralinksgrupos') === 'true';
        console.log('[AutoJoinSimple] 功能状态:', CONFIG.enabled ? '已启用' : '未启用');
        
        if (CONFIG.enabled) {
            startMonitoring();
        }
        
        // 监听配置变化
        window.addEventListener('storage', (e) => {
            if (e.key === 'entralinksgrupos') {
                CONFIG.enabled = e.newValue === 'true';
                console.log('[AutoJoinSimple] 配置已更新:', CONFIG.enabled ? '已启用' : '未启用');
                
                if (CONFIG.enabled) {
                    startMonitoring();
                }
            }
        });
    }
    
    /**
     * 开始监控
     */
    function startMonitoring() {
        console.log('[AutoJoinSimple] 开始监控群组链接...');
        
        // 方法1: 定时检查聊天消息
        setInterval(() => {
            if (!CONFIG.enabled) return;
            checkMessagesForLinks();
        }, CONFIG.checkInterval);
        
        // 方法2: 监听 DOM 变化
        observeMessages();
    }
    
    /**
     * 检查消息中的群组链接
     */
    function checkMessagesForLinks() {
        try {
            // 查找所有消息气泡
            const messages = document.querySelectorAll('[data-id]');
            
            messages.forEach(msg => {
                // 获取消息文本
                const textElements = msg.querySelectorAll('span.selectable-text');
                
                textElements.forEach(el => {
                    const text = el.textContent || el.innerText;
                    
                    if (text && text.includes('chat.whatsapp.com/')) {
                        console.log('[AutoJoinSimple] 🔗 发现群组链接:', text.substring(0, 100));
                        extractAndJoinLinks(text);
                    }
                });
            });
        } catch (error) {
            console.error('[AutoJoinSimple] 检查消息失败:', error);
        }
    }
    
    /**
     * 监听 DOM 变化
     */
    function observeMessages() {
        // 等待聊天容器加载
        waitForChatContainer().then(chatContainer => {
            console.log('[AutoJoinSimple] ✅ 开始监听 DOM 变化');
            
            const observer = new MutationObserver((mutations) => {
                if (!CONFIG.enabled) return;
                
                mutations.forEach(mutation => {
                    mutation.addedNodes.forEach(node => {
                        if (node.nodeType === 1) { // Element node
                            // 检查新添加的节点中是否包含链接
                            const text = node.textContent || node.innerText || '';
                            
                            if (text.includes('chat.whatsapp.com/')) {
                                console.log('[AutoJoinSimple] 🔗 DOM变化检测到群组链接');
                                extractAndJoinLinks(text);
                            }
                        }
                    });
                });
            });
            
            observer.observe(chatContainer, {
                childList: true,
                subtree: true
            });
            
            console.log('[AutoJoinSimple] ✅ DOM 监听器已设置');
        }).catch(error => {
            console.error('[AutoJoinSimple] ❌ 设置 DOM 监听器失败:', error);
        });
    }
    
    /**
     * 等待聊天容器加载完成
     */
    function waitForChatContainer() {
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
                const chatContainer = document.querySelector('#main');
                if (chatContainer) {
                    resolve(chatContainer);
                } else {
                    console.warn('[AutoJoinSimple] ⚠️ 等待聊天容器超时');
                }
            }, 30000);
        });
    }
    
    /**
     * 提取并加入群组链接
     */
    function extractAndJoinLinks(text) {
        const regex = /(?:https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9]{22})/g;
        let match;
        
        while ((match = regex.exec(text)) !== null) {
            const inviteCode = match[1];
            
            // 检查是否已处理过
            if (CONFIG.processedLinks.has(inviteCode)) {
                console.log('[AutoJoinSimple] ⏭️ 邀请码已处理过:', inviteCode);
                continue;
            }
            
            // 标记为已处理
            CONFIG.processedLinks.add(inviteCode);
            
            // 加入群组
            joinGroup(inviteCode);
        }
    }
    
    /**
     * 加入群组
     */
    async function joinGroup(inviteCode) {
        console.log('[AutoJoinSimple] 🔗 准备加入群组:', inviteCode);
        
        try {
            let result = null;
            let method = '';
            
            // 尝试多种方法
            // 方法1: WPP.group.join
            if (window.WPP && window.WPP.group && window.WPP.group.join) {
                method = 'WPP.group.join';
                console.log('[AutoJoinSimple] 使用方法:', method);
                result = await window.WPP.group.join(inviteCode);
            }
            // 方法2: WUPE.group.joinViaLink
            else if (window.WUPE && window.WUPE.group && window.WUPE.group.joinViaLink) {
                method = 'WUPE.group.joinViaLink';
                console.log('[AutoJoinSimple] 使用方法:', method);
                result = await window.WUPE.group.joinViaLink(inviteCode);
            }
            // 方法3: WPPBridgeClient
            else if (window.WPPBridgeClient && window.WPPBridgeClient.joinGroup) {
                method = 'WPPBridgeClient.joinGroup';
                console.log('[AutoJoinSimple] 使用方法:', method);
                result = await window.WPPBridgeClient.joinGroup(inviteCode);
            }
            // 方法4: 直接调用 Store
            else if (window.Store && window.Store.GroupInvite) {
                method = 'Store.GroupInvite.sendJoinGroupViaInvite';
                console.log('[AutoJoinSimple] 使用方法:', method);
                result = await window.Store.GroupInvite.sendJoinGroupViaInvite(inviteCode);
            }
            else {
                throw new Error('没有可用的加入群组 API');
            }
            
            console.log('[AutoJoinSimple] ✅ 成功加入群组:', result);
            
            // 显示通知
            showNotification('已自动加入群组', 'success');
            
            // 记录历史
            recordHistory(inviteCode);
            
        } catch (error) {
            console.error('[AutoJoinSimple] ❌ 加入群组失败:', error);
            
            // 从已处理列表移除，允许重试
            CONFIG.processedLinks.delete(inviteCode);
            
            // 显示错误通知
            showNotification(`加入群组失败: ${error.message}`, 'error');
        }
    }
    
    /**
     * 显示通知
     */
    function showNotification(message, type = 'info') {
        try {
            if (typeof toastr !== 'undefined') {
                toastr[type](message);
            } else {
                console.log(`[AutoJoinSimple] [${type.toUpperCase()}] ${message}`);
            }
        } catch (error) {
            console.log(`[AutoJoinSimple] [${type.toUpperCase()}] ${message}`);
        }
    }
    
    /**
     * 记录历史
     */
    function recordHistory(inviteCode) {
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
            console.warn('[AutoJoinSimple] 记录历史失败:', error);
        }
    }
    
    /**
     * 手动测试加入群组
     */
    window.testAutoJoinSimple = async function(link) {
        if (!link) {
            console.log('用法: testAutoJoinSimple("https://chat.whatsapp.com/XXXXXX")');
            return;
        }
        
        const match = link.match(/chat\.whatsapp\.com\/([A-Za-z0-9]{22})/);
        if (!match) {
            console.error('无效的群组链接');
            return;
        }
        
        const inviteCode = match[1];
        
        // 清除已处理标记
        CONFIG.processedLinks.delete(inviteCode);
        
        // 加入群组
        await joinGroup(inviteCode);
    };
    
    /**
     * 切换功能开关
     */
    window.toggleAutoJoin = function() {
        CONFIG.enabled = !CONFIG.enabled;
        localStorage.setItem('entralinksgrupos', CONFIG.enabled.toString());
        console.log('[AutoJoinSimple] 功能状态:', CONFIG.enabled ? '✅ 已启用' : '❌ 已禁用');
        
        if (CONFIG.enabled) {
            startMonitoring();
        }
    };
    
    /**
     * 获取状态
     */
    window.getAutoJoinStatus = function() {
        return {
            enabled: CONFIG.enabled,
            processedCount: CONFIG.processedLinks.size,
            processedLinks: Array.from(CONFIG.processedLinks)
        };
    };
    
    // 初始化
    // 等待页面加载完成
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        // 延迟初始化，确保 WhatsApp Web 已加载
        setTimeout(init, 3000);
    }
    
    console.log('[AutoJoinSimple] ✅ 模块已加载');
    console.log('[AutoJoinSimple] 💡 测试命令:');
    console.log('  - testAutoJoinSimple("链接") - 手动测试加入群组');
    console.log('  - toggleAutoJoin() - 切换功能开关');
    console.log('  - getAutoJoinStatus() - 获取状态');
    
})();
