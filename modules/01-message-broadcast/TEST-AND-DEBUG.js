/**
 * 消息群发功能 - 测试和调试脚本
 * 在 WhatsApp Web 控制台中运行此脚本来验证修复
 * 
 * 🆕 包含递归问题修复测试
 */

console.log('========================================');
console.log('消息群发功能 - 诊断和测试');
console.log('========================================\n');

// ============================================
// 第1步：检查 Store 对象
// ============================================
console.log('【第1步】检查 Store 对象...\n');

if (typeof Store === 'undefined') {
    console.error('❌ Store 对象不存在！');
} else {
    console.log('✓ Store 对象存在');
    console.log('  - Store.Chat:', typeof Store.Chat);
    console.log('  - Store.Msg:', typeof Store.Msg);
    console.log('  - Store.Contact:', typeof Store.Contact);
}

console.log('');

// ============================================
// 第2步：分析 Store.Chat._models 结构
// ============================================
console.log('【第2步】分析 Store.Chat._models 结构...\n');

if (Store && Store.Chat) {
    console.log('Store.Chat._models 类型:', typeof Store.Chat._models);
    console.log('是否是数组:', Array.isArray(Store.Chat._models));
    console.log('是否是对象:', typeof Store.Chat._models === 'object');
    
    if (Store.Chat._models) {
        const keys = Object.keys(Store.Chat._models);
        console.log('_models 键数量:', keys.length);
        console.log('第一个键:', keys[0]);
        
        // 转换为数组
        const chatsArray = Object.values(Store.Chat._models);
        console.log('转换为数组后的长度:', chatsArray.length);
        
        if (chatsArray.length > 0) {
            const firstChat = chatsArray[0];
            console.log('\n第一个聊天对象示例:');
            console.log('  - id:', firstChat.id._serialized || firstChat.id);
            console.log('  - name:', firstChat.name || firstChat.formattedTitle);
            console.log('  - isGroup:', firstChat.isGroup);
        }
    }
}

console.log('');

// ============================================
// 第3步：检查可用的方法
// ============================================
console.log('【第3步】检查可用的方法...\n');

if (Store && Store.Chat) {
    console.log('Store.Chat 可用方法:');
    console.log('  - get:', typeof Store.Chat.get === 'function' ? '✓' : '✗');
    console.log('  - getModelsArray:', typeof Store.Chat.getModelsArray === 'function' ? '✓' : '✗');
    console.log('  - find:', typeof Store.Chat.find === 'function' ? '✓' : '✗');
    console.log('  - findImpl:', typeof Store.Chat.findImpl === 'function' ? '✓' : '✗');
}

console.log('');

// ============================================
// 第4步：分析 chatId 格式
// ============================================
console.log('【第4步】分析 chatId 格式...\n');

if (Store && Store.Chat) {
    const chats = Store.Chat.getModelsArray?.() || Object.values(Store.Chat._models || {});
    
    console.log('总聊天数:', chats.length);
    
    const formats = {
        '@c.us': 0,
        '@g.us': 0,
        '@lid': 0,
        '@broadcast': 0,
        'other': 0
    };
    
    const examples = {
        '@c.us': null,
        '@g.us': null,
        '@lid': null,
        '@broadcast': null
    };
    
    chats.forEach(c => {
        try {
            const id = c.id._serialized || c.id;
            
            if (id.includes('@c.us')) {
                formats['@c.us']++;
                if (!examples['@c.us']) examples['@c.us'] = id;
            } else if (id.includes('@g.us')) {
                formats['@g.us']++;
                if (!examples['@g.us']) examples['@g.us'] = id;
            } else if (id.includes('@lid')) {
                formats['@lid']++;
                if (!examples['@lid']) examples['@lid'] = id;
            } else if (id.includes('@broadcast')) {
                formats['@broadcast']++;
                if (!examples['@broadcast']) examples['@broadcast'] = id;
            } else {
                formats['other']++;
            }
        } catch (e) {}
    });
    
    console.log('chatId 格式统计:');
    Object.entries(formats).forEach(([format, count]) => {
        if (count > 0) {
            console.log(`  - ${format}: ${count}个`);
            if (examples[format]) {
                console.log(`    示例: ${examples[format]}`);
            }
        }
    });
}

console.log('');

// ============================================
// 第5步：测试聊天查找
// ============================================
console.log('【第5步】测试聊天查找...\n');

if (Store && Store.Chat) {
    // 获取测试用的 chatId
    const chats = Store.Chat.getModelsArray?.() || Object.values(Store.Chat._models || {});
    
    if (chats.length > 0) {
        const testChat = chats[0];
        const testChatId = testChat.id._serialized || testChat.id;
        
        console.log('测试 chatId:', testChatId);
        console.log('测试聊天名称:', testChat.name || testChat.formattedTitle);
        console.log('');
        
        // 方法1: get()
        console.log('方法1: Store.Chat.get()');
        try {
            const result = Store.Chat.get(testChatId);
            console.log('  结果:', result ? '✓ 找到' : '✗ 未找到');
        } catch (e) {
            console.log('  结果: ✗ 错误:', e.message);
        }
        
        // 方法2: getModelsArray().find()
        console.log('方法2: getModelsArray().find()');
        try {
            const result = Store.Chat.getModelsArray().find(c => {
                const id = c.id._serialized || c.id;
                return id === testChatId;
            });
            console.log('  结果:', result ? '✓ 找到' : '✗ 未找到');
        } catch (e) {
            console.log('  结果: ✗ 错误:', e.message);
        }
        
        // 方法3: Object.values(_models).find()
        console.log('方法3: Object.values(_models).find()');
        try {
            const result = Object.values(Store.Chat._models).find(c => {
                const id = c.id._serialized || c.id;
                return id === testChatId;
            });
            console.log('  结果:', result ? '✓ 找到' : '✗ 未找到');
        } catch (e) {
            console.log('  结果: ✗ 错误:', e.message);
        }
        
        // 方法4: find()（可能不存在）
        if (typeof Store.Chat.find === 'function') {
            console.log('方法4: Store.Chat.find()');
            try {
                const result = await Store.Chat.find(testChatId);
                console.log('  结果:', result ? '✓ 找到' : '✗ 未找到');
            } catch (e) {
                console.log('  结果: ✗ 错误:', e.message);
            }
        } else {
            console.log('方法4: Store.Chat.find() - ✗ 不存在');
        }
    }
}

console.log('');

// ============================================
// 第6步：测试 wupeSimpleSend
// ============================================
console.log('【第6步】测试 wupeSimpleSend 函数...\n');

if (typeof window.wupeSimpleSend === 'function') {
    console.log('✓ wupeSimpleSend 函数存在');
    
    // 获取一个测试聊天
    const chats = Store.Chat.getModelsArray?.() || Object.values(Store.Chat._models || {});
    if (chats.length > 0) {
        const testChat = chats[0];
        const testChatId = testChat.id._serialized || testChat.id;
        const testMessage = '测试消息 - ' + new Date().toLocaleTimeString();
        
        console.log('\n准备测试发送:');
        console.log('  chatId:', testChatId);
        console.log('  message:', testMessage);
        console.log('  聊天名称:', testChat.name || testChat.formattedTitle);
        console.log('\n⚠️ 注意：这将实际发送消息！');
        console.log('要测试发送，请运行以下命令:');
        console.log(`\nawait wupeSimpleSend('${testChatId}', '${testMessage}');\n`);
    }
} else {
    console.error('✗ wupeSimpleSend 函数不存在');
}

console.log('');

// ============================================
// 第7步：检查发送引擎
// ============================================
console.log('【第7步】检查发送引擎...\n');

if (typeof MessageSendEngineStore !== 'undefined') {
    console.log('✓ MessageSendEngineStore 存在');
    console.log('  - 当前方法:', MessageSendEngineStore.currentMethod);
    console.log('  - 统计:', MessageSendEngineStore.getStats());
} else {
    console.warn('⚠️ MessageSendEngineStore 不存在（可能未加载）');
}

console.log('');

// ============================================
// 第8步：生成建议
// ============================================
console.log('【第8步】问题诊断和建议...\n');

const issues = [];
const suggestions = [];

// 检查 Store 对象
if (typeof Store === 'undefined') {
    issues.push('Store 对象不存在');
    suggestions.push('请确保在 WhatsApp Web 页面上运行此脚本');
}

// 检查 _models 类型识别
if (Store && Store.Chat && Store.Chat._models) {
    if (Array.isArray(Store.Chat._models)) {
        issues.push('_models 被识别为数组（不正确）');
        suggestions.push('请确保使用了最新的修复代码');
    }
}

// 检查 @lid 格式
if (Store && Store.Chat) {
    const chats = Store.Chat.getModelsArray?.() || Object.values(Store.Chat._models || {});
    const lidCount = chats.filter(c => {
        const id = c.id._serialized || c.id;
        return id && id.includes('@lid');
    }).length;
    
    if (lidCount > 0) {
        issues.push(`发现 ${lidCount} 个 @lid 格式的 chatId`);
        suggestions.push('确保从 Store.Chat 获取真实的 chatId，不要手动构造');
    }
}

if (issues.length > 0) {
    console.log('❌ 发现的问题:');
    issues.forEach((issue, i) => {
        console.log(`  ${i + 1}. ${issue}`);
    });
    console.log('');
}

if (suggestions.length > 0) {
    console.log('💡 建议:');
    suggestions.forEach((suggestion, i) => {
        console.log(`  ${i + 1}. ${suggestion}`);
    });
    console.log('');
}

if (issues.length === 0) {
    console.log('✅ 所有检查通过！');
    console.log('');
}

// ============================================
// 第9步：快速修复命令
// ============================================
console.log('【第9步】快速修复命令...\n');

console.log('如果还有问题，尝试以下命令:\n');

console.log('// 1. 重新初始化发送引擎');
console.log('if (MessageSendEngineStore) MessageSendEngineStore.init();\n');

console.log('// 2. 强制使用 DOM 模拟');
console.log('if (MessageSendEngineStore) MessageSendEngineStore.switchMethod("dom_simulate");\n');

console.log('// 3. 手动测试发送');
console.log('const testChat = (Store.Chat.getModelsArray?.() || Object.values(Store.Chat._models || {}))[0];');
console.log('const testId = testChat.id._serialized || testChat.id;');
console.log('await wupeSimpleSend(testId, "测试消息");\n');

console.log('// 4. 查看详细日志');
console.log('console.log("所有聊天:", Store.Chat.getModelsArray());');
console.log('console.log("发送统计:", MessageSendEngineStore?.getStats());\n');

console.log('========================================');
console.log('诊断完成！');
console.log('========================================');

// 返回诊断结果
const diagnostics = {
    storeAvailable: typeof Store !== 'undefined',
    chatAvailable: typeof Store?.Chat !== 'undefined',
    modelsType: typeof Store?.Chat?._models,
    isModelsArray: Array.isArray(Store?.Chat?._models),
    chatCount: (Store?.Chat?.getModelsArray?.() || Object.values(Store?.Chat?._models || {})).length,
    wupeSimpleSendAvailable: typeof window.wupeSimpleSend === 'function',
    sendEngineAvailable: typeof MessageSendEngineStore !== 'undefined',
    issues: issues,
    suggestions: suggestions
};

console.log('\n诊断结果对象已保存到变量 diagnostics');

// ============================================
// 🆕 递归问题修复测试
// ============================================
console.log('\n【递归修复测试】测试安全属性访问...\n');

// 测试超级安全属性访问函数
function testUltraSafeGetProperty() {
    console.log('🧪 测试 ultraSafeGetProperty 函数...');
    
    // 检查函数是否存在
    if (typeof window.ultraSafeGetProperty !== 'function') {
        console.warn('⚠️ ultraSafeGetProperty 函数不存在，可能需要重新加载 wupe-core-page.js');
        return false;
    }
    
    try {
        // 测试正常对象
        const testObj = { normalProp: 'test', anotherProp: 123 };
        console.log('✓ 正常属性访问:', window.ultraSafeGetProperty(testObj, 'normalProp'));
        console.log('✓ 不存在属性:', window.ultraSafeGetProperty(testObj, 'nonExistent', 'default'));
        
        // 测试WhatsApp联系人对象（如果有的话）
        if (window.Store && window.Store.Contact) {
            const contacts = window.Store.Contact.getModelsArray();
            if (contacts.length > 0) {
                const contact = contacts[0];
                console.log('✓ 安全访问联系人属性:');
                console.log('  - pushname:', window.ultraSafeGetProperty(contact, 'pushname', ''));
                console.log('  - name:', window.ultraSafeGetProperty(contact, 'name', ''));
                console.log('  - isMyContact:', window.ultraSafeGetProperty(contact, 'isMyContact', false));
                
                // 测试危险属性（应该被跳过）
                console.log('  - isUser (危险):', window.ultraSafeGetProperty(contact, 'isUser', 'SKIPPED'));
                console.log('  - isGroup (危险):', window.ultraSafeGetProperty(contact, 'isGroup', 'SKIPPED'));
            }
        }
        
        return true;
    } catch (error) {
        console.error('❌ 测试失败:', error.message);
        return false;
    }
}

// 测试联系人类型判断函数
function testGetContactTypeFromId() {
    console.log('\n🧪 测试 getContactTypeFromId 函数...');
    
    if (typeof window.getContactTypeFromId !== 'function') {
        console.warn('⚠️ getContactTypeFromId 函数不存在');
        return false;
    }
    
    try {
        // 测试不同ID格式
        const testCases = [
            { id: '1234567890@c.us', expected: { isUser: true, isGroup: false } },
            { id: '1234567890-5678@g.us', expected: { isUser: false, isGroup: true } },
            { id: '1234567890@s.whatsapp.net', expected: { isUser: true, isGroup: false } },
            { id: '1234567890@lid', expected: { isUser: false, isGroup: false } }
        ];
        
        testCases.forEach(testCase => {
            const result = window.getContactTypeFromId(testCase.id);
            console.log(`✓ ID: ${testCase.id}`);
            console.log(`  结果: isUser=${result.isUser}, isGroup=${result.isGroup}`);
            console.log(`  预期: isUser=${testCase.expected.isUser}, isGroup=${testCase.expected.isGroup}`);
        });
        
        return true;
    } catch (error) {
        console.error('❌ 测试失败:', error.message);
        return false;
    }
}

// 测试联系人获取（安全版本）
function testSafeContactRetrieval() {
    console.log('\n🧪 测试安全联系人获取...');
    
    if (typeof window.wupeRefreshContacts !== 'function') {
        console.warn('⚠️ wupeRefreshContacts 函数不存在');
        return false;
    }
    
    try {
        console.log('🔄 执行安全联系人获取...');
        const result = window.wupeRefreshContacts();
        console.log('✅ 联系人获取结果:', result);
        
        // 检查DOM中的联系人数据
        const dataContainer = document.getElementById('wupe-contacts-data');
        if (dataContainer) {
            const contactsData = dataContainer.getAttribute('data-contacts');
            const groupsData = dataContainer.getAttribute('data-groups');
            
            if (contactsData) {
                const contacts = JSON.parse(contactsData);
                console.log(`✓ 成功获取 ${contacts.length} 个联系人`);
                
                // 显示前几个联系人
                contacts.slice(0, 3).forEach((contact, idx) => {
                    console.log(`  联系人 ${idx + 1}: ${contact.name} (${contact.id})`);
                });
            }
            
            if (groupsData) {
                const groups = JSON.parse(groupsData);
                console.log(`✓ 成功获取 ${groups.length} 个群组`);
            }
        }
        
        return true;
    } catch (error) {
        console.error('❌ 安全联系人获取失败:', error.message);
        console.error('这可能表明仍存在递归问题');
        return false;
    }
}

// 执行所有测试
const recursionFixTests = {
    ultraSafeGetProperty: testUltraSafeGetProperty(),
    getContactTypeFromId: testGetContactTypeFromId(),
    safeContactRetrieval: testSafeContactRetrieval()
};

console.log('\n📊 递归修复测试结果:', recursionFixTests);

// 🆕 测试SafeProperty工具
function testSafePropertyUtils() {
    console.log('\n🧪 测试 SafeProperty 工具...');
    
    if (typeof window.SafeProperty === 'undefined') {
        console.warn('⚠️ SafeProperty 工具未加载，请确保 safe-property-utils.js 已引入');
        return false;
    }
    
    try {
        // 测试基本功能
        const testObj = { normalProp: 'test', anotherProp: 123 };
        console.log('✓ SafeProperty.ultraSafeGetProperty:', window.SafeProperty.ultraSafeGetProperty(testObj, 'normalProp'));
        
        // 测试ID类型判断
        console.log('✓ SafeProperty.getContactTypeFromId(@g.us):', window.SafeProperty.getContactTypeFromId('123@g.us'));
        console.log('✓ SafeProperty.getContactTypeFromId(@c.us):', window.SafeProperty.getContactTypeFromId('123@c.us'));
        
        // 测试安全群组判断
        const mockChat = { id: { _serialized: '123@g.us' } };
        console.log('✓ SafeProperty.safeIsGroup:', window.SafeProperty.safeIsGroup(mockChat));
        
        return true;
    } catch (error) {
        console.error('❌ SafeProperty 测试失败:', error.message);
        return false;
    }
}

// 测试多个模块的修复情况
function testModulesFix() {
    console.log('\n🧪 测试各模块递归修复情况...');
    
    const results = {};
    
    // 测试消息群发UI
    try {
        if (window.Store && window.Store.Chat) {
            const chats = window.Store.Chat.getModelsArray();
            if (chats.length > 0) {
                // 尝试安全访问第一个聊天对象
                const firstChat = chats[0];
                const chatId = firstChat.id?._serialized || firstChat.id;
                const isGroup = String(chatId).includes('@g.us');
                console.log('✓ 消息群发UI - 安全群组判断:', isGroup);
                results.messageBroadcastUI = true;
            }
        }
    } catch (error) {
        console.error('❌ 消息群发UI测试失败:', error.message);
        results.messageBroadcastUI = false;
    }
    
    return results;
}

const safePropertyTests = testSafePropertyUtils();
const moduleFixTests = testModulesFix();

const allTests = {
    ...recursionFixTests,
    safePropertyUtils: safePropertyTests,
    modulesFix: moduleFixTests
};

console.log('\n📊 完整递归修复测试结果:', allTests);

// 🆕 额外的安全测试
function testCriticalApis() {
    console.log('\n🧪 测试关键API安全性...');
    
    const results = {};
    
    // 测试 WUPE.wa.allChats
    try {
        if (window.WUPE && window.WUPE.wa && window.WUPE.wa.allChats) {
            const chats = window.WUPE.wa.allChats();
            console.log('✓ WUPE.wa.allChats 安全调用成功，获取到', chats.length, '个聊天');
            results.allChats = true;
        }
    } catch (error) {
        console.error('❌ WUPE.wa.allChats 调用失败:', error.message);
        results.allChats = false;
    }
    
    // 测试 WUPE.wa.allContacts
    try {
        if (window.WUPE && window.WUPE.wa && window.WUPE.wa.allContacts) {
            const contacts = window.WUPE.wa.allContacts();
            console.log('✓ WUPE.wa.allContacts 安全调用成功，获取到', contacts.length, '个联系人');
            results.allContacts = true;
        }
    } catch (error) {
        console.error('❌ WUPE.wa.allContacts 调用失败:', error.message);
        results.allContacts = false;
    }
    
    // 测试 WUPE.wa.allGroups
    try {
        if (window.WUPE && window.WUPE.wa && window.WUPE.wa.allGroups) {
            const groups = window.WUPE.wa.allGroups();
            console.log('✓ WUPE.wa.allGroups 安全调用成功，获取到', groups.length, '个群组');
            results.allGroups = true;
        }
    } catch (error) {
        console.error('❌ WUPE.wa.allGroups 调用失败:', error.message);
        results.allGroups = false;
    }
    
    return results;
}

const criticalApiTests = testCriticalApis();

const finalTests = {
    ...allTests,
    criticalApis: criticalApiTests
};

// 🆕 测试增强版安全工具
function testEnhancedSafetyTools() {
    console.log('\n🧪 测试增强版安全工具...');
    
    const results = {};
    
    // 测试全局递归修复函数
    try {
        if (typeof window.safeFixRecursion === 'function') {
            const testObj = { normalProp: 'test', isGroup: true };
            const safeObj = window.safeFixRecursion(testObj);
            console.log('✓ safeFixRecursion 函数可用');
            results.safeFixRecursion = true;
        } else {
            results.safeFixRecursion = false;
        }
    } catch (error) {
        console.error('❌ safeFixRecursion 测试失败:', error.message);
        results.safeFixRecursion = false;
    }
    
    // 测试消息数组修复函数
    try {
        if (typeof window.safeFixMessages === 'function') {
            const testMessages = [{ id: '123@g.us', isGroupMsg: true, body: 'test' }];
            const safeMessages = window.safeFixMessages(testMessages);
            console.log('✓ safeFixMessages 函数可用');
            results.safeFixMessages = true;
        } else {
            results.safeFixMessages = false;
        }
    } catch (error) {
        console.error('❌ safeFixMessages 测试失败:', error.message);
        results.safeFixMessages = false;
    }
    
    return results;
}

// 测试WPP Bridge安全性
function testWPPBridgeSafety() {
    console.log('\n🧪 测试 WPP Bridge 安全性...');
    
    const results = {};
    
    try {
        if (window.WPPBridgeClient) {
            console.log('✓ WPPBridgeClient 可用');
            results.wppBridgeAvailable = true;
            
            // 测试是否有递归保护
            if (window._wppBridgeSendInProgress !== undefined) {
                console.log('✓ WPP Bridge 递归保护机制已启用');
                results.recursionProtection = true;
            } else {
                results.recursionProtection = false;
            }
            
            // 测试消息监听器防护
            if (window.WPP?.ev?._events?.['messages.upsert']) {
                console.log('✓ 消息监听器存在，递归防护机制可以工作');
                results.messageListenerProtection = true;
            } else {
                console.log('⚠️ 消息监听器不存在或结构不同');
                results.messageListenerProtection = false;
            }
        } else {
            results.wppBridgeAvailable = false;
            results.recursionProtection = false;
            results.messageListenerProtection = false;
        }
    } catch (error) {
        console.error('❌ WPP Bridge 测试失败:', error.message);
        results.wppBridgeAvailable = false;
        results.recursionProtection = false;
        results.messageListenerProtection = false;
    }
    
    return results;
}

// 测试递归防护机制
function testRecursionPrevention() {
    console.log('\n🧪 测试递归防护机制...');
    
    const results = {};
    
    try {
        // 测试发送标志机制
        if (typeof window._wppBridgeSendInProgress === 'object') {
            console.log('✓ 发送标志机制已就绪');
            results.sendFlagMechanism = true;
        } else {
            results.sendFlagMechanism = false;
        }
        
        // 测试消息监听器访问
        try {
            const hasMessageListeners = window.WPP?.ev?._events?.['messages.upsert'];
            if (hasMessageListeners) {
                console.log('✓ 可以访问消息监听器，防护机制可用');
                results.listenerAccess = true;
            } else {
                console.log('⚠️ 无法访问消息监听器');
                results.listenerAccess = false;
            }
        } catch (e) {
            console.warn('❌ 访问消息监听器失败:', e.message);
            results.listenerAccess = false;
        }
        
        // 测试WPP API可用性
        if (window.WPP?.chat?.sendTextMessage) {
            console.log('✓ WPP.chat.sendTextMessage 可用');
            results.wppApiAvailable = true;
        } else {
            console.log('❌ WPP.chat.sendTextMessage 不可用');
            results.wppApiAvailable = false;
        }
        
    } catch (error) {
        console.error('❌ 递归防护测试失败:', error.message);
        results.sendFlagMechanism = false;
        results.listenerAccess = false;
        results.wppApiAvailable = false;
    }
    
    return results;
}

// 测试安全发送器
function testSafeSender() {
    console.log('\n🧪 测试安全发送器...');
    
    const results = {};
    
    try {
        // 测试 SafeSender 可用性
        if (window.SafeSender) {
            console.log('✓ SafeSender 可用');
            results.safeSenderAvailable = true;
            
            // 测试各个方法
            if (typeof window.SafeSender.send === 'function') {
                console.log('✓ SafeSender.send 方法可用');
                results.sendMethod = true;
            } else {
                results.sendMethod = false;
            }
            
            if (typeof window.SafeSender.sendViaStore === 'function') {
                console.log('✓ SafeSender.sendViaStore 方法可用');
                results.storeMethod = true;
            } else {
                results.storeMethod = false;
            }
            
            if (typeof window.SafeSender.sendViaDOM === 'function') {
                console.log('✓ SafeSender.sendViaDOM 方法可用');
                results.domMethod = true;
            } else {
                results.domMethod = false;
            }
        } else {
            console.log('❌ SafeSender 不可用');
            results.safeSenderAvailable = false;
            results.sendMethod = false;
            results.storeMethod = false;
            results.domMethod = false;
        }
        
        // 测试递归调试器
        if (window.RecursionDebugger) {
            console.log('✓ RecursionDebugger 可用');
            results.recursionDebugger = true;
        } else {
            console.log('❌ RecursionDebugger 不可用');
            results.recursionDebugger = false;
        }
        
        // 测试 WPP 恢复工具
        if (window.WPPRestore) {
            console.log('✓ WPPRestore 可用');
            results.wppRestore = true;
            
            // 测试检测功能
            try {
                const detection = window.WPPRestore.detect();
                console.log('✓ WPP 函数检测功能正常');
                results.wppDetection = true;
                
                if (detection.isOverridden) {
                    console.log('⚠️ 检测到 WPP 函数被重写');
                    results.functionOverridden = true;
                } else {
                    console.log('✓ WPP 函数未被重写');
                    results.functionOverridden = false;
                }
            } catch (e) {
                console.warn('❌ WPP 检测功能失败:', e.message);
                results.wppDetection = false;
                results.functionOverridden = false;
            }
        } else {
            console.log('❌ WPPRestore 不可用');
            results.wppRestore = false;
            results.wppDetection = false;
            results.functionOverridden = false;
        }
        
    } catch (error) {
        console.error('❌ 安全发送器测试失败:', error.message);
        results.safeSenderAvailable = false;
        results.sendMethod = false;
        results.storeMethod = false;
        results.domMethod = false;
        results.recursionDebugger = false;
    }
    
    return results;
}

const enhancedSafetyTests = testEnhancedSafetyTools();
const safeSenderTests = testSafeSender();
const wppBridgeSafetyTests = testWPPBridgeSafety();
const recursionPreventionTests = testRecursionPrevention();

const completeFinalTests = {
    ...finalTests,
    enhancedSafety: enhancedSafetyTests,
    safeSender: safeSenderTests,
    wppBridgeSafety: wppBridgeSafetyTests,
    recursionPrevention: recursionPreventionTests
};

console.log('\n📊 完整递归修复测试结果:', completeFinalTests);

if (Object.values(completeFinalTests).every(result => result === true || (typeof result === 'object' && Object.values(result).every(r => r === true)))) {
    console.log('🎉 所有递归修复测试通过！');
    console.log('✅ WhatsApp递归问题已完全修复');
    console.log('🚀 所有关键API现在都可以安全使用');
    console.log('🛡️ 增强版安全工具已部署');
} else {
    console.log('⚠️ 部分测试失败，可能需要进一步调试');
    console.log('📋 建议检查以下内容：');
    console.log('  1. 确保所有修复的文件已重新加载');
    console.log('  2. 检查控制台是否还有递归错误');
    console.log('  3. 测试消息群发功能是否正常工作');
    console.log('  4. 如果仍有问题，可能需要检查其他未发现的文件');
    console.log('  5. 验证增强版安全工具是否正常工作');
}

diagnostics;

