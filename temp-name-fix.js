// 临时独立解决方案 - 直接拦截WhatsApp发送API并添加用户名
(function() {
    'use strict';
    
    console.log('🔧 [临时修复] 开始独立的消息名字添加功能...');
    
    // 配置
    const CONFIG = {
        enabled: true,
        customName: localStorage.getItem('showNameInMessage_customName') || '',
        systemName: ''
    };
    
    // 获取系统用户名
    function getSystemUserName() {
        try {
            if (window.Store && window.Store.Conn && window.Store.Conn.pushname) {
                return window.Store.Conn.pushname;
            }
            if (window.Store && window.Store.Contact && window.Store.Contact.getMeContact) {
                const me = window.Store.Contact.getMeContact();
                return me.pushname || me.name || '';
            }
            const pushname = localStorage.getItem('pushname');
            if (pushname) return pushname;
        } catch (e) {
            console.error('获取系统用户名失败:', e);
        }
        return '';
    }
    
    // 获取当前使用的用户名
    function getUserName() {
        const customName = CONFIG.customName.trim();
        if (customName) return customName;
        
        if (!CONFIG.systemName) {
            CONFIG.systemName = getSystemUserName();
        }
        return CONFIG.systemName;
    }
    
    // 处理消息文本
    function processMessage(text) {
        if (!CONFIG.enabled || !text) return text;
        
        const userName = getUserName();
        if (!userName) return text;
        
        // 检查是否已经有前缀
        if (text.startsWith(userName + ':') || text.startsWith(userName + '：')) {
            return text;
        }
        
        console.log(`🎯 [临时修复] 添加用户名: "${userName}" 到消息: "${text}"`);
        return userName + ': ' + text;
    }
    
    // 拦截Store.SendMessage API
    function interceptSendMessage() {
        if (!window.Store || !window.Store.SendMessage) {
            console.log('⏰ [临时修复] Store.SendMessage未准备好，1秒后重试...');
            setTimeout(interceptSendMessage, 1000);
            return;
        }
        
        console.log('🎯 [临时修复] 开始拦截Store.SendMessage API...');
        
        // 拦截 sendTextMsgToChat
        if (window.Store.SendMessage.sendTextMsgToChat && !window.Store.SendMessage._tempOriginal_sendTextMsgToChat) {
            window.Store.SendMessage._tempOriginal_sendTextMsgToChat = window.Store.SendMessage.sendTextMsgToChat;
            
            window.Store.SendMessage.sendTextMsgToChat = function(...args) {
                console.log('🎯 [临时修复] 拦截到 sendTextMsgToChat 调用！参数:', args);
                
                // 查找文本参数
                for (let i = 0; i < args.length; i++) {
                    if (typeof args[i] === 'string' && args[i].trim()) {
                        const originalText = args[i];
                        const processedText = processMessage(originalText);
                        if (processedText !== originalText) {
                            args[i] = processedText;
                            console.log(`✅ [临时修复] 文本已修改: "${originalText}" → "${processedText}"`);
                        }
                        break;
                    }
                    if (args[i] && typeof args[i] === 'object' && args[i].body && typeof args[i].body === 'string') {
                        const originalText = args[i].body;
                        const processedText = processMessage(originalText);
                        if (processedText !== originalText) {
                            args[i].body = processedText;
                            console.log(`✅ [临时修复] body已修改: "${originalText}" → "${processedText}"`);
                        }
                        break;
                    }
                }
                
                return window.Store.SendMessage._tempOriginal_sendTextMsgToChat.apply(this, args);
            };
            
            console.log('✅ [临时修复] sendTextMsgToChat 拦截成功');
        }
        
        // 拦截其他可能的发送方法
        ['addAndSendMsgToChat', 'sendTextMsg'].forEach(methodName => {
            if (window.Store.SendMessage[methodName] && !window.Store.SendMessage[`_tempOriginal_${methodName}`]) {
                window.Store.SendMessage[`_tempOriginal_${methodName}`] = window.Store.SendMessage[methodName];
                
                window.Store.SendMessage[methodName] = function(...args) {
                    console.log(`🎯 [临时修复] 拦截到 ${methodName} 调用！`);
                    
                    // 处理文本参数
                    for (let i = 0; i < args.length; i++) {
                        if (typeof args[i] === 'string' && args[i].trim()) {
                            args[i] = processMessage(args[i]);
                            break;
                        }
                        if (args[i] && typeof args[i] === 'object' && args[i].body) {
                            args[i].body = processMessage(args[i].body);
                            break;
                        }
                    }
                    
                    return window.Store.SendMessage[`_tempOriginal_${methodName}`].apply(this, args);
                };
                
                console.log(`✅ [临时修复] ${methodName} 拦截成功`);
            }
        });
    }
    
    // 暴露控制方法
    window.tempSetCustomName = function(name) {
        CONFIG.customName = name || '';
        localStorage.setItem('showNameInMessage_customName', CONFIG.customName);
        console.log(`🎯 [临时修复] 自定义名字已设置: "${name}"`);
        console.log(`📝 [临时修复] 当前使用名字: "${getUserName()}"`);
    };
    
    window.tempToggleNameFeature = function(enabled = true) {
        CONFIG.enabled = enabled;
        console.log(`🎯 [临时修复] 功能${enabled ? '启用' : '禁用'}`);
        return CONFIG.enabled;
    };
    
    window.tempTestNameFeature = function() {
        console.log('🧪 [临时修复] 功能测试:');
        console.log('   功能启用:', CONFIG.enabled);
        console.log('   自定义名字:', CONFIG.customName);
        console.log('   系统名字:', getSystemUserName());
        console.log('   当前使用:', getUserName());
        console.log('   测试处理:', processMessage('测试消息'));
        
        return {
            enabled: CONFIG.enabled,
            customName: CONFIG.customName,
            systemName: getSystemUserName(),
            currentName: getUserName(),
            testResult: processMessage('测试消息')
        };
    };
    
    // 启动拦截
    interceptSendMessage();
    
    // 暴露方法提示
    console.log('🌐 [临时修复] 已暴露临时方法:');
    console.log('   tempSetCustomName("名字") - 设置自定义名字');
    console.log('   tempToggleNameFeature(true/false) - 启用/禁用功能');
    console.log('   tempTestNameFeature() - 测试功能状态');
    
    console.log('✅ [临时修复] 独立消息名字功能已启动！');
    
})();
