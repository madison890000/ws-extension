/**
 * Page Context Bridge
 * 在页面上下文中执行，可以访问WhatsApp的window.require和Store
 * 通过postMessage与Content Script通信
 */

(function() {
    'use strict';
    
    console.log('[PageBridge] 🌉 Script injected into Page Context');
    
    // 检查是否已注入
    if (window.__WUPE_PAGE_BRIDGE_INJECTED__) {
        console.log('[PageBridge] ⚠️ Already injected, skipping');
        return;
    }
    window.__WUPE_PAGE_BRIDGE_INJECTED__ = true;
    
    /**
     * 获取用户信息
     */
    function getUserInfo() {
        console.log('[PageBridge] 🔍 开始获取用户信息...');
        
        try {
            // 方法1：使用WAWebUserPrefsGeneral (原版方法)
            console.log('[PageBridge] 方法1: 检查 window.require...');
            console.log('[PageBridge]   typeof window.require:', typeof window.require);
            
            if (typeof window.require === 'function') {
                console.log('[PageBridge] ✓ window.require 可用');
                
                try {
                    console.log('[PageBridge]   尝试获取 WAWebUserPrefsGeneral...');
                    const UserPrefs = window.require('WAWebUserPrefsGeneral');
                    console.log('[PageBridge]   UserPrefs 模块:', !!UserPrefs);
                    console.log('[PageBridge]   UserPrefs 类型:', typeof UserPrefs);
                    
                    if (UserPrefs) {
                        console.log('[PageBridge]   检查 getMaybeMeUser 方法...');
                        console.log('[PageBridge]   typeof getMaybeMeUser:', typeof UserPrefs.getMaybeMeUser);
                        
                        if (typeof UserPrefs.getMaybeMeUser === 'function') {
                            console.log('[PageBridge]   ✓ getMaybeMeUser 方法存在，调用中...');
                            const meUser = UserPrefs.getMaybeMeUser();
                            
                            console.log('[PageBridge]   📦 getMaybeMeUser 返回值:');
                            console.log('[PageBridge]     完整对象:', meUser);
                            console.log('[PageBridge]     类型:', typeof meUser);
                            console.log('[PageBridge]     user:', meUser?.user);
                            console.log('[PageBridge]     server:', meUser?.server);
                            console.log('[PageBridge]     _serialized:', meUser?._serialized);
                            
                            if (meUser && meUser.user && meUser.user !== '0000000000') {
                                console.log('[PageBridge]   ✅ 成功！获取到真实用户:', meUser.user);
                                return {
                                    user: meUser.user,
                                    server: meUser.server || 'c.us',
                                    _serialized: meUser._serialized || (meUser.user + '@' + (meUser.server || 'c.us'))
                                };
                            } else {
                                console.warn('[PageBridge]   ❌ 方法1失败：返回无效数据');
                                console.warn('[PageBridge]     原因：meUser=' + !!meUser + ', user=' + meUser?.user);
                            }
                        } else {
                            console.warn('[PageBridge]   ❌ getMaybeMeUser 不是函数');
                        }
                    } else {
                        console.warn('[PageBridge]   ❌ UserPrefs 模块为空');
                    }
                } catch (e) {
                    console.error('[PageBridge]   ❌ WAWebUserPrefsGeneral 异常:', e);
                    console.error('[PageBridge]     错误消息:', e.message);
                    console.error('[PageBridge]     错误堆栈:', e.stack);
                }
            } else {
                console.warn('[PageBridge] ❌ window.require 不可用（这不应该发生！）');
            }
            
            // 方法2：尝试从Store获取
            console.log('[PageBridge] 方法2: 检查 Store.Conn.wid...');
            console.log('[PageBridge]   window.Store:', typeof window.Store);
            console.log('[PageBridge]   Store.Conn:', !!window.Store?.Conn);
            console.log('[PageBridge]   Store.Conn.wid:', !!window.Store?.Conn?.wid);
            
            if (window.Store && window.Store.Conn && window.Store.Conn.wid) {
                const wid = window.Store.Conn.wid;
                console.log('[PageBridge]   wid 内容:', wid);
                console.log('[PageBridge]   wid.user:', wid.user);
                
                if (wid.user && wid.user !== '0000000000') {
                    console.log('[PageBridge]   ✅ 方法2成功！从 Store.Conn.wid 获取:', wid.user);
                    return {
                        user: wid.user,
                        server: wid.server || 'c.us',
                        _serialized: wid._serialized || (wid.user + '@' + (wid.server || 'c.us'))
                    };
                } else {
                    console.warn('[PageBridge]   ❌ 方法2失败：wid.user 无效');
                }
            } else {
                console.warn('[PageBridge]   ❌ Store 路径不完整');
            }
            
            console.error('[PageBridge] ❌ 所有方法都失败了！');
            
        } catch (error) {
            console.error('[PageBridge] ❌❌ 致命错误:', error);
            console.error('[PageBridge]   错误消息:', error.message);
            console.error('[PageBridge]   错误堆栈:', error.stack);
        }
        
        console.warn('[PageBridge] ⚠️ 返回 null');
        return null;
    }
    
    /**
     * 发送用户信息到Content Script
     */
    function sendUserInfo(userInfo) {
        window.postMessage({
            type: 'WUPE_USER_INFO_RESPONSE',
            data: userInfo,
            timestamp: Date.now()
        }, '*');
    }
    
    /**
     * 监听来自Content Script的请求
     */
    window.addEventListener('message', function(event) {
        // 只处理来自同一窗口的消息
        if (event.source !== window) return;
        
        if (event.data.type === 'WUPE_GET_USER_INFO') {
            console.log('[PageBridge] 收到获取用户信息请求');
            const userInfo = getUserInfo();
            sendUserInfo(userInfo);
        }
        
        // 检查window.require状态
        if (event.data.type === 'WUPE_CHECK_REQUIRE') {
            window.postMessage({
                type: 'WUPE_REQUIRE_STATUS',
                hasRequire: typeof window.require === 'function',
                hasStore: typeof window.Store !== 'undefined',
                timestamp: Date.now()
            }, '*');
        }
    });
    
    // 等待WhatsApp加载完成后自动发送一次用户信息
    function waitAndSendUserInfo() {
        let attempts = 0;
        const maxAttempts = 30;
        
        const checkInterval = setInterval(() => {
            attempts++;
            
            const hasRequire = typeof window.require === 'function';
            const hasPaneElement = document.querySelector('#pane-side');
            
            console.log(`[PageBridge] 检查 #${attempts}: require=${hasRequire}, pane=${!!hasPaneElement}`);
            
            if (hasRequire && hasPaneElement) {
                console.log('[PageBridge] ✅ WhatsApp已加载，尝试获取用户信息...');
                
                // 再等待2秒确保完全初始化
                setTimeout(() => {
                    console.log(`[PageBridge] ⏰ 尝试 #${attempts} 开始获取...`);
                    const userInfo = getUserInfo();
                    
                    console.log('[PageBridge]   getUserInfo 返回:', userInfo);
                    
                    if (userInfo) {
                        console.log('[PageBridge] 🎉 获取成功！发送到 Content Script...');
                        sendUserInfo(userInfo);
                        clearInterval(checkInterval);
                        console.log('[PageBridge] ✅ 完成，停止轮询');
                    } else {
                        console.warn(`[PageBridge] ⚠️ 尝试 #${attempts} 失败，继续等待...`);
                        // 继续尝试
                        if (attempts >= maxAttempts) {
                            console.error('[PageBridge] ❌❌ 达到最大尝试次数 (' + maxAttempts + ')，放弃！');
                            console.error('[PageBridge] 建议：手动运行 debugPageBridge() 查看详情');
                            clearInterval(checkInterval);
                        }
                    }
                }, 2000);
            } else if (attempts >= maxAttempts) {
                console.warn('[PageBridge] ⚠️ 等待超时');
                clearInterval(checkInterval);
            }
        }, 2000);
    }
    
    // 启动自动获取
    waitAndSendUserInfo();
    
    console.log('[PageBridge] ✅ Bridge initialized, listening for messages');
    
    // 暴露调试工具到全局
    window.debugPageBridge = function() {
        console.log('%c=== Page Bridge Debug ===', 'color: blue; font-size: 16px; font-weight: bold');
        console.log('');
        console.log('window.require:', typeof window.require);
        console.log('window.Store:', typeof window.Store);
        console.log('');
        
        if (typeof window.require === 'function') {
            try {
                const UserPrefs = window.require('WAWebUserPrefsGeneral');
                console.log('WAWebUserPrefsGeneral:', UserPrefs);
                console.log('getMaybeMeUser方法:', typeof UserPrefs?.getMaybeMeUser);
                
                if (UserPrefs && UserPrefs.getMaybeMeUser) {
                    const result = UserPrefs.getMaybeMeUser();
                    console.log('');
                    console.log('getMaybeMeUser()返回值:');
                    console.log(result);
                    console.log('');
                    console.log('详细信息:');
                    console.log('  user:', result?.user);
                    console.log('  server:', result?.server);
                    console.log('  _serialized:', result?._serialized);
                }
            } catch (e) {
                console.error('调用失败:', e);
            }
        }
        
        console.log('');
        console.log('Store.Conn:', window.Store?.Conn);
        console.log('Store.Conn.wid:', window.Store?.Conn?.wid);
        
        if (window.Store?.Conn?.wid) {
            console.log('');
            console.log('从Store.Conn.wid获取:');
            console.log('  user:', window.Store.Conn.wid.user);
            console.log('  server:', window.Store.Conn.wid.server);
            console.log('  _serialized:', window.Store.Conn.wid._serialized);
        }
        
        console.log('');
        console.log('💡 提示：使用 getUserInfo() 手动获取用户信息');
    };
    
    console.log('💡 调试工具：在控制台运行 debugPageBridge()');
    
})();

