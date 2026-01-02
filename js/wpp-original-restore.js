/**
 * WPP 原始函数恢复工具
 * 从 WA-JS 项目重新获取并恢复原始的 WPP.chat.sendTextMessage 函数
 */

(function() {
    'use strict';
    
    console.log('[WPP-Restore] 🔄 WPP 原始函数恢复工具加载中...');
    
    /**
     * 备份当前可能被污染的函数
     */
    function backupCurrentFunctions() {
        const backup = {};
        
        if (window.WPP?.chat?.sendTextMessage) {
            backup.sendTextMessage = window.WPP.chat.sendTextMessage;
            console.log('[WPP-Restore] 📦 已备份当前的 sendTextMessage');
        }
        
        return backup;
    }
    
    /**
     * 检测函数是否被重写
     */
    function detectFunctionOverride() {
        console.log('\n[WPP-Restore] 🔍 检测函数是否被重写...');
        
        const results = {
            isOverridden: false,
            evidence: []
        };
        
        if (window.WPP?.chat?.sendTextMessage) {
            const func = window.WPP.chat.sendTextMessage;
            const funcStr = func.toString();
            
            // 检测重写的迹象
            const overrideIndicators = [
                'wppBridge',
                'WUPE',
                'SafeSender',
                'recursion',
                '递归',
                'wrapper',
                'proxy'
            ];
            
            for (const indicator of overrideIndicators) {
                if (funcStr.includes(indicator)) {
                    results.isOverridden = true;
                    results.evidence.push(`包含关键词: ${indicator}`);
                }
            }
            
            // 检查函数长度（原始函数通常较短）
            if (funcStr.length > 2000) {
                results.isOverridden = true;
                results.evidence.push(`函数过长: ${funcStr.length} 字符`);
            }
            
            // 检查是否有多层包装
            if (funcStr.includes('originalSendTextMessage') || funcStr.includes('_original')) {
                results.isOverridden = true;
                results.evidence.push('检测到函数包装');
            }
        }
        
        console.log('[WPP-Restore] 检测结果:', results);
        return results;
    }
    
    /**
     * 尝试从 WPP 内部模块重新获取原始函数
     */
    function restoreFromWPPModules() {
        console.log('[WPP-Restore] 🔍 尝试从 WPP 内部模块恢复...');
        
        try {
            // 方法1: 从 WPP 的内部模块获取
            if (window.WPP?.webpack) {
                const modules = window.WPP.webpack.cache;
                
                for (const [id, module] of Object.entries(modules)) {
                    if (module?.exports?.sendTextMessage && 
                        typeof module.exports.sendTextMessage === 'function') {
                        
                        const func = module.exports.sendTextMessage;
                        const funcStr = func.toString();
                        
                        // 检查是否是原始函数（较短且没有包装迹象）
                        if (funcStr.length < 1000 && !funcStr.includes('wrapper')) {
                            console.log(`[WPP-Restore] ✅ 在模块 ${id} 中找到原始函数`);
                            return func;
                        }
                    }
                }
            }
            
            // 方法2: 从 Store 获取
            if (window.Store?.SendMessage) {
                console.log('[WPP-Restore] ✅ 使用 Store.SendMessage 作为替代');
                return async function(chatId, text, options = {}) {
                    const chat = await window.Store.Chat.find(chatId);
                    if (!chat) {
                        throw new Error('Chat not found');
                    }
                    
                    const msgData = {
                        body: text,
                        type: 'chat',
                        t: Math.floor(Date.now() / 1000)
                    };
                    
                    return await window.Store.SendMessage(chat, msgData);
                };
            }
            
            return null;
        } catch (error) {
            console.error('[WPP-Restore] ❌ 从模块恢复失败:', error.message);
            return null;
        }
    }
    
    /**
     * 动态加载 WA-JS 并获取原始函数
     */
    async function loadOriginalFromWAJS() {
        console.log('[WPP-Restore] 🌐 尝试从 WA-JS CDN 获取原始函数...');
        
        try {
            // 创建一个临时的 iframe 来加载原始的 WA-JS
            const iframe = document.createElement('iframe');
            iframe.style.display = 'none';
            iframe.src = 'about:blank';
            document.body.appendChild(iframe);
            
            const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
            
            // 在 iframe 中加载 WA-JS
            const script = iframeDoc.createElement('script');
            script.src = 'https://github.com/wppconnect-team/wa-js/releases/latest/download/wppconnect-wa.js';
            
            return new Promise((resolve, reject) => {
                script.onload = () => {
                    try {
                        const iframeWPP = iframe.contentWindow.WPP;
                        if (iframeWPP?.chat?.sendTextMessage) {
                            const originalFunc = iframeWPP.chat.sendTextMessage;
                            console.log('[WPP-Restore] ✅ 从 WA-JS 获取原始函数成功');
                            
                            // 清理 iframe
                            document.body.removeChild(iframe);
                            resolve(originalFunc);
                        } else {
                            reject(new Error('WA-JS 加载失败'));
                        }
                    } catch (error) {
                        reject(error);
                    }
                };
                
                script.onerror = () => {
                    document.body.removeChild(iframe);
                    reject(new Error('WA-JS 脚本加载失败'));
                };
                
                iframeDoc.head.appendChild(script);
                
                // 超时处理
                setTimeout(() => {
                    if (document.body.contains(iframe)) {
                        document.body.removeChild(iframe);
                        reject(new Error('WA-JS 加载超时'));
                    }
                }, 10000);
            });
            
        } catch (error) {
            console.error('[WPP-Restore] ❌ 从 WA-JS 获取失败:', error.message);
            return null;
        }
    }
    
    /**
     * 创建一个简化的原始发送函数
     */
    function createSimplifiedSendFunction() {
        console.log('[WPP-Restore] 🛠️ 创建简化的发送函数...');
        
        return async function sendTextMessage(chatId, text, options = {}) {
            console.log('[WPP-Restore] 📤 使用简化发送函数');
            
            try {
                // 确保聊天存在
                let chat = window.Store.Chat.get(chatId);
                if (!chat) {
                    // 尝试创建聊天
                    const contact = window.Store.Contact.get(chatId);
                    if (contact) {
                        chat = await window.Store.Chat.find(chatId);
                    }
                }
                
                if (!chat) {
                    throw new Error(`Chat ${chatId} not found`);
                }
                
                // 创建消息
                const messageId = 'MSG_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                const msgData = {
                    id: {
                        fromMe: true,
                        remote: chat.id,
                        id: messageId,
                        _serialized: `true_${chat.id._serialized}_${messageId}`
                    },
                    body: text,
                    type: 'chat',
                    t: Math.floor(Date.now() / 1000),
                    notifyName: window.Store.Me?.attributes?.pushname || 'Me',
                    from: window.Store.Me?.wid,
                    to: chat.id,
                    self: 'out',
                    ack: 0,
                    local: true,
                    isNewMsg: true
                };
                
                // 发送消息
                if (window.Store.addAndSendMsgToChat) {
                    return await window.Store.addAndSendMsgToChat(chat, msgData);
                } else if (window.Store.SendMessage) {
                    return await window.Store.SendMessage(chat, msgData);
                } else {
                    throw new Error('No send method available');
                }
                
            } catch (error) {
                console.error('[WPP-Restore] ❌ 简化发送函数失败:', error.message);
                throw error;
            }
        };
    }
    
    /**
     * 主恢复函数
     */
    async function restoreOriginalSendTextMessage() {
        console.log('\n[WPP-Restore] 🚀 开始恢复原始 sendTextMessage...');
        
        // 1. 备份当前函数
        const backup = backupCurrentFunctions();
        
        // 2. 检测是否被重写
        const detection = detectFunctionOverride();
        
        if (!detection.isOverridden) {
            console.log('[WPP-Restore] ✅ 函数未被重写，无需恢复');
            return window.WPP.chat.sendTextMessage;
        }
        
        console.log('[WPP-Restore] ⚠️ 检测到函数被重写，开始恢复...');
        
        // 3. 尝试多种恢复方法
        let originalFunc = null;
        
        // 方法1: 从内部模块恢复
        originalFunc = restoreFromWPPModules();
        if (originalFunc) {
            console.log('[WPP-Restore] ✅ 从内部模块恢复成功');
        } else {
            // 方法2: 从 WA-JS 获取
            try {
                originalFunc = await loadOriginalFromWAJS();
                if (originalFunc) {
                    console.log('[WPP-Restore] ✅ 从 WA-JS 恢复成功');
                }
            } catch (error) {
                console.warn('[WPP-Restore] ⚠️ 从 WA-JS 恢复失败:', error.message);
            }
        }
        
        // 方法3: 创建简化版本
        if (!originalFunc) {
            originalFunc = createSimplifiedSendFunction();
            console.log('[WPP-Restore] ✅ 使用简化版本');
        }
        
        // 4. 替换函数
        if (originalFunc) {
            window.WPP.chat.sendTextMessage = originalFunc;
            console.log('[WPP-Restore] ✅ 原始函数已恢复');
            
            // 保存备份以便回滚
            window._wppBackup = backup;
        }
        
        return originalFunc;
    }
    
    /**
     * 回滚到备份的函数
     */
    function rollbackToBackup() {
        if (window._wppBackup?.sendTextMessage) {
            window.WPP.chat.sendTextMessage = window._wppBackup.sendTextMessage;
            console.log('[WPP-Restore] 🔄 已回滚到备份函数');
            return true;
        }
        return false;
    }
    
    /**
     * 测试恢复的函数
     */
    async function testRestoredFunction(chatId) {
        console.log('[WPP-Restore] 🧪 测试恢复的函数...');
        
        try {
            const testMessage = '🧪 WPP 函数恢复测试 - ' + new Date().toLocaleTimeString();
            const result = await window.WPP.chat.sendTextMessage(chatId, testMessage);
            console.log('[WPP-Restore] ✅ 恢复的函数测试成功');
            return { success: true, result };
        } catch (error) {
            console.error('[WPP-Restore] ❌ 恢复的函数测试失败:', error.message);
            return { success: false, error: error.message };
        }
    }
    
    // 暴露到全局
    window.WPPRestore = {
        restore: restoreOriginalSendTextMessage,
        detect: detectFunctionOverride,
        rollback: rollbackToBackup,
        test: testRestoredFunction,
        createSimplified: createSimplifiedSendFunction
    };
    
    console.log('[WPP-Restore] ✅ WPP 原始函数恢复工具已加载');
    console.log('[WPP-Restore] 💡 使用方法:');
    console.log('  - await window.WPPRestore.restore() - 恢复原始函数');
    console.log('  - window.WPPRestore.detect() - 检测是否被重写');
    console.log('  - window.WPPRestore.test(chatId) - 测试恢复的函数');
    console.log('  - window.WPPRestore.rollback() - 回滚到备份');
    
})();
