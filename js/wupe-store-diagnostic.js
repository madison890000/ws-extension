/**
 * WUPE Store 诊断工具
 * 用于分析 WhatsApp Store 对象结构，找到获取当前用户信息的方法
 * 
 * 使用方法：
 * 1. 在 Console 中运行：WUPE.diagnostic.analyzeStore()
 * 2. 查看输出的 Store 结构
 * 3. 找到可用的用户信息获取方法
 */

(function() {
    'use strict';
    
    // WUPE Diagnostic tool loading...
    
    window.WUPE = window.WUPE || {};
    window.WUPE.diagnostic = {
        
        /**
         * 分析 Store 对象结构
         */
        analyzeStore: function() {
            // WhatsApp Store Diagnostic Report
            
            // 1. 检查 Store 是否存在
            if (typeof window.Store === 'undefined') {
                console.error('❌ window.Store 不存在！');
                return;
            }
            
            // window.Store exists
            const storeKeys = Object.keys(window.Store);
            // Store properties: ${storeKeys.length} total
            
            // 2. 查找可能包含用户信息的属性
            // Finding user-related properties
            const userRelatedKeys = storeKeys.filter(key => 
                key.toLowerCase().includes('me') ||
                key.toLowerCase().includes('user') ||
                key.toLowerCase().includes('conn') ||
                key.toLowerCase().includes('auth') ||
                key.toLowerCase().includes('wid')
            );
            
            // User-related properties found: ${userRelatedKeys.length}
            
            // 3. 详细检查每个用户相关属性
            // User-related property details
            userRelatedKeys.forEach(key => {
                const value = window.Store[key];
                // Analyzing ${key}
                if (value && typeof value === 'object') {
                    const props = Object.keys(value);
                    // Properties: ${props.length}
                    
                    if (value.wid) {
                        console.log('  ✅ Found wid:', value.wid);
                    }
                    
                    if (typeof value.getModelsArray === 'function') {
                        try {
                            const models = value.getModelsArray();
                            // Collection with ${models.length} models
                        } catch (e) {}
                    }
                }
            });
            
            // 4. 检查 Chat 集合中的消息
            // Finding user info from Chat messages
            try {
                if (window.Store.Chat) {
                    const chats = window.Store.Chat.getModelsArray();
                    // Chat count: ${chats.length}
                    
                    if (chats.length > 0) {
                        const firstChat = chats[0];
                        // First chat analyzed
                        
                        if (firstChat.msgs && firstChat.msgs.length > 0) {
                            const msgs = firstChat.msgs.getModelsArray ? 
                                        firstChat.msgs.getModelsArray() : 
                                        firstChat.msgs;
                            
                            // 查找发出的消息
                            for (let i = msgs.length - 1; i >= 0; i--) {
                                const msg = msgs[i];
                                if (msg.self === 'out' || msg.fromMe) {
                                    console.log('\n✅ Found own message:', {
                                        id: msg.id,
                                        from: msg.from,
                                        to: msg.to,
                                        author: msg.author,
                                        sender: msg.sender
                                    });
                                    break;
                                }
                            }
                        }
                    }
                }
            } catch (e) {
                console.error('分析 Chat 失败:', e);
            }
            
            // 5. 使用 require 查找用户信息
            // Using require to find modules
            if (typeof window.require === 'function') {
                const modulesToTry = [
                    'WAWebUserPrefsMeUser',
                    'WAWebUserPrefs',
                    'WAWebMeUser',
                    'WAWebWid',
                    'WAWebWidFactory',
                    'WAWebConnModel'
                ];
                
                modulesToTry.forEach(moduleName => {
                    try {
                        const module = window.require(moduleName);
                        if (module) {
                            console.log(`\n✅ ${moduleName} available`);
                            
                            if (typeof module.getMaybeMeUser === 'function') {
                                try {
                                    const user = module.getMaybeMeUser();
                                    console.log('  ✅ getMaybeMeUser():', user);
                                } catch (e) {}
                            }
                        }
                    } catch (e) {
                        // ${moduleName} not available
                    }
                });
            }
            
            // 6. 总结和建议
            console.log('\n========================================');
            console.log('📋 诊断总结');
            console.log('========================================');
            this.provideSuggestions();
        },
        
        /**
         * 提供解决方案建议
         */
        provideSuggestions: function() {
            const suggestions = [];
            
            // 检查各种可能的用户信息来源
            if (window.Store?.Chat) {
                const chats = window.Store.Chat.getModelsArray();
                if (chats.length > 0) {
                    suggestions.push('✅ 可以从 Chat 消息历史获取用户信息');
                }
            }
            
            if (typeof window.require === 'function') {
                suggestions.push('✅ window.require 可用，可以尝试加载用户模块');
            }
            
            // 检查所有 Store 属性中是否有 wid
            const storeKeys = Object.keys(window.Store || {});
            storeKeys.forEach(key => {
                const value = window.Store[key];
                if (value && typeof value === 'object' && value.wid) {
                    suggestions.push(`✅ Store.${key}.wid 可能包含用户信息`);
                }
            });
            
            if (suggestions.length === 0) {
                console.warn('⚠️ 未找到明显的用户信息来源');
                console.log('建议：');
                console.log('1. 确保已登录 WhatsApp Web');
                console.log('2. 发送一条测试消息');
                console.log('3. 重新运行诊断工具');
            } else {
                console.log('可用的获取方法:');
                suggestions.forEach(s => console.log(s));
            }
        },
        
        /**
         * 尝试所有可能的方法获取用户信息
         */
        findCurrentUser: function() {
            console.log('\n🔍 尝试获取当前用户信息...\n');
            
            const methods = [];
            
            // 方法1: 从 Chat 消息历史
            try {
                const chats = window.Store.Chat.getModelsArray();
                for (const chat of chats) {
                    if (chat.msgs && chat.msgs.length > 0) {
                        const msgs = chat.msgs.getModelsArray ? 
                                    chat.msgs.getModelsArray() : 
                                    chat.msgs;
                        
                        for (let i = msgs.length - 1; i >= 0; i--) {
                            const msg = msgs[i];
                            if (msg.self === 'out' || msg.fromMe) {
                                if (msg.from) {
                                    console.log('✅ 方法1: 从消息历史 msg.from');
                                    console.log('   用户ID:', msg.from._serialized || msg.from);
                                    methods.push({ method: 'msg.from', user: msg.from });
                                    break;
                                } else if (msg.author) {
                                    console.log('✅ 方法1: 从消息历史 msg.author');
                                    console.log('   用户ID:', msg.author._serialized || msg.author);
                                    methods.push({ method: 'msg.author', user: msg.author });
                                    break;
                                }
                            }
                        }
                        if (methods.length > 0) break;
                    }
                }
            } catch (e) {
                console.log('❌ 方法1 失败:', e.message);
            }
            
            // 方法2: 使用 require
            try {
                if (typeof window.require === 'function') {
                    const UserPrefs = window.require('WAWebUserPrefsMeUser');
                    if (UserPrefs && typeof UserPrefs.getMaybeMeUser === 'function') {
                        const user = UserPrefs.getMaybeMeUser();
                        if (user) {
                            console.log('✅ 方法2: WAWebUserPrefsMeUser.getMaybeMeUser()');
                            console.log('   用户ID:', user._serialized || user);
                            methods.push({ method: 'WAWebUserPrefsMeUser', user });
                        }
                    }
                }
            } catch (e) {
                console.log('❌ 方法2 失败:', e.message);
            }
            
            // 方法3: 遍历 Store 查找 wid
            try {
                const storeKeys = Object.keys(window.Store);
                for (const key of storeKeys) {
                    const value = window.Store[key];
                    if (value && typeof value === 'object' && value.wid) {
                        const wid = value.wid;
                        if (wid && wid._serialized && wid._serialized.includes('@')) {
                            console.log(`✅ 方法3: Store.${key}.wid`);
                            console.log('   用户ID:', wid._serialized);
                            methods.push({ method: `Store.${key}.wid`, user: wid });
                            break;
                        }
                    }
                }
            } catch (e) {
                console.log('❌ 方法3 失败:', e.message);
            }
            
            console.log('\n========================================');
            if (methods.length > 0) {
                console.log('✅ 找到', methods.length, '种可用方法');
                console.log('推荐使用:', methods[0].method);
                return methods[0].user;
            } else {
                console.log('❌ 未找到任何可用方法');
                console.log('请确保：');
                console.log('1. 已登录 WhatsApp Web');
                console.log('2. 至少有一个聊天记录');
                console.log('3. 发送过至少一条消息');
                return null;
            }
        }
    };
    
    console.log('[WUPE-Diagnostic] ✅ 诊断工具已就绪');
    console.log('[WUPE-Diagnostic] 💡 使用方法:');
    console.log('[WUPE-Diagnostic]   - WUPE.diagnostic.analyzeStore() - 分析 Store 结构');
    console.log('[WUPE-Diagnostic]   - WUPE.diagnostic.findCurrentUser() - 查找当前用户');
    
})();

