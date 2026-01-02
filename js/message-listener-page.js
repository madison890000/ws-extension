/**
 * 消息监听器 - 页面上下文脚本
 * 
 * 注意：这个脚本运行在页面上下文中（不是 Content Script）
 * 可以直接访问 window.WPP 和 window.WPP.whatsapp.MsgStore
 * 
 * @version 1.2
 * @date 2024-11-07
 */

(function initMessageListener() {
    'use strict';
    
    console.log('');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('🎯 [页面上下文] 消息监听器脚本已加载');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('   当前时间:', new Date().toLocaleTimeString());
    console.log('   页面地址:', window.location.href);
    console.log('   运行环境:', window === window.top ? '主窗口' : 'iframe');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');
    
    let listenerActive = false;
    let messageCount = 0;
    let receivedCount = 0;
    
    /**
     * 等待 WPP 和 MsgStore 完全就绪
     */
    async function waitForMsgStore() {

        let attempts = 0;
        const maxAttempts = 60; // 60秒超时
        
        while (attempts < maxAttempts) {
            attempts++;
            
            // 详细检查每个依赖
            const checks = {
                'window.WPP': !!window.WPP,
                'WPP.isReady': window.WPP?.isReady,
                'WPP.whatsapp': !!window.WPP?.whatsapp,
                'WPP.whatsapp.MsgStore': !!window.WPP?.whatsapp?.MsgStore,
                'MsgStore.on': typeof window.WPP?.whatsapp?.MsgStore?.on === 'function'
            };
            
            
            // 所有条件满足
            if (checks['window.WPP'] && 
                checks['WPP.isReady'] && 
                checks['WPP.whatsapp'] && 
                checks['WPP.whatsapp.MsgStore'] && 
                checks['MsgStore.on']) {
                return true;
            }
            
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
        return false;
    }
    
    /**
     * 设置消息监听器
     */
    function setupListener() {
        if (listenerActive) {
            console.log('⚠️ [消息监听器] 监听器已经在运行');
            return;
        }
        
        try {
            // 直接使用 MsgStore.on('add') 监听所有新消息
            window.WPP.whatsapp.MsgStore.on('add', function(message) {
                messageCount++;
                
                // 🔧 修复：安全判断消息方向，避免触发getter递归
                let isFromMe = false;
                
                // 安全检查 isFromMe 属性
                try {
                    if (message.hasOwnProperty('isFromMe')) {
                        isFromMe = Boolean(message.isFromMe);
                    }
                } catch (e) {
                    // 如果访问失败，继续检查其他属性
                }
                
                // 备用检查方法
                if (!isFromMe) {
                    try {
                        if (message.id?.fromMe) {
                            isFromMe = Boolean(message.id.fromMe);
                        }
                    } catch (e) {
                        // 忽略错误
                    }
                }
                
                if (!isFromMe) {
                    try {
                        if (message.hasOwnProperty('fromMe')) {
                            isFromMe = Boolean(message.fromMe);
                        }
                    } catch (e) {
                        // 忽略错误
                    }
                }
                
                // 只处理接收到的消息
                if (!isFromMe) {
                    receivedCount++;
                    
                    // 格式化消息信息
                    // const msgInfo = {
                    //     '序号': receivedCount,
                    //     '消息内容': message.body || '(无文本内容)',
                    //     '消息类型': message.type,
                    //     '发送者': message.from?._serialized || message.from,
                    //     '聊天ID': message.chatId?._serialized || message.chatId,
                    //     '时间': new Date().toLocaleTimeString('zh-CN'),
                    //     '时间戳': message.timestamp || message.t
                    // };
                    
                    // 在控制台输出
                    // console.log('');
                    // console.log('📥 =====================================================');
                    // console.log('📥 [接收消息] #' + receivedCount);
                    // console.log('📥 =====================================================');
                    // console.table(msgInfo);
                    // console.log('📥 完整对象:', message);
                    // console.log('📥 =====================================================');
                    // console.log('');
                    
                    // 特殊类型消息提示
                    if (message.type !== 'chat') {
                        console.log(`📎 [特殊消息] 类型: ${message.type}`);
                        if (message.caption) {
                            console.log('   - 说明文字:', message.caption);
                        }
                        if (message.filename) {
                            console.log('   - 文件名:', message.filename);
                        }
                    }
                }
            });
            
            listenerActive = true;

            
            // 暴露到全局
            window.messageListenerActive = true;
            
            // 发送状态通知给 content script
            window.postMessage({
                type: 'messageListenerStatus',
                status: 'active',
                timestamp: Date.now()
            }, '*');
            
        } catch (error) {
            console.error('');
            console.error('❌ [消息监听器] 设置失败:', error);
            console.error('   错误详情:', error.stack);
            console.error('');
            
            // 发送错误通知给 content script
            window.postMessage({
                type: 'messageListenerStatus',
                status: 'error',
                error: error.message,
                timestamp: Date.now()
            }, '*');
        }
    }
    
    /**
     * 初始化流程
     */
    async function init() {
        
        // 等待 MsgStore 就绪
        const isReady = await waitForMsgStore();
        
        if (!isReady) {
            console.error('');
            console.error('❌ [消息监听器] 初始化失败: MsgStore 未就绪');
            console.error('💡 请稍后手动执行: window.startMessageListener()');
            console.error('');
            return;
        }
        
        // 设置监听器
        setupListener();
        
        // 显示使用说明
    }
    
    // ========================================
    // 暴露全局方法
    // ========================================
    
    // 手动启动监听器
    window.startMessageListener = function() {
        if (listenerActive) {
            console.log('⚠️ 监听器已在运行');
            return;
        }
        setupListener();
    };
    
    // 检查状态
    window.checkMessageListener = function() {
        return listenerActive;
    };
    
    // 获取统计信息
    window.getMessageStats = function() {
        return { total: messageCount, received: receivedCount, sent: messageCount - receivedCount };
    };
    
    // 重置统计
    window.resetMessageStats = function() {
        messageCount = 0;
        receivedCount = 0;
    };
    
    // 暴露标记，供 content script 检测
    window.__messageListenerInjected = true;
    
    // ========================================
    // 启动初始化 - 等待 WPP 就绪
    // ========================================
    
    // 检查 WPP 是否已经就绪
    if (window.__WA_JS_INITIALIZED__ && window.WPP && window.WPP.isReady) {
        setTimeout(() => init(), 1000);
    } else {
        
        // 监听 WPP 就绪事件
        window.addEventListener('wppReady', function(event) {            
            // 延迟1秒后初始化（确保 MsgStore 也准备好）
            setTimeout(() => init(), 1000);
        }, { once: true });  // 只监听一次
        
        // 超时保护：如果10秒内没有收到事件，尝试直接初始化
        setTimeout(() => {
            if (!window.__WA_JS_INITIALIZED__) {
                console.warn('');
                console.warn('⚠️ [消息监听器] 未收到 WPP 就绪事件，尝试直接初始化');
                console.warn('');
                init();
            }
        }, 10000);
    }
    
})();

