/**
 * SavedMessagesSync 使用示例
 * 展示如何正确使用快捷消息同步功能
 */

// ============================================================================
// 示例 1: 基本使用（推荐）
// ============================================================================

async function example1_basicUsage() {
    console.log('\n=== 示例 1: 基本使用 ===\n');
    
    // 导入模块
    const { getSavedMessagesSync } = await import('../modules/sync-manager/saved-messages-sync.js');
    
    // 创建实例（单例模式）
    const sync = getSavedMessagesSync();
    
    // 初始化（会自动等待 WhatsApp 加载并获取 userId）
    console.log('⏳ 正在初始化...');
    await sync.init();
    
    console.log('✅ 初始化完成');
    console.log('   当前用户ID:', sync.userId);
    
    // 获取所有消息
    const messages = await sync.getAll();
    console.log('   消息数量:', messages.length);
    
    return sync;
}

// ============================================================================
// 示例 2: 创建新消息
// ============================================================================

async function example2_createMessage() {
    console.log('\n=== 示例 2: 创建新消息 ===\n');
    
    const { getSavedMessagesSync } = await import('../modules/sync-manager/saved-messages-sync.js');
    const sync = getSavedMessagesSync();
    await sync.init();
    
    // 创建新消息
    const newMessage = await sync.create({
        name: '欢迎消息',
        content: '您好！欢迎使用我们的服务。',
        category: 'greeting'
    });
    
    console.log('✅ 消息已创建');
    console.log('   消息ID:', newMessage.id);
    console.log('   消息名称:', newMessage.name);
    console.log('   消息内容:', newMessage.content);
    
    return newMessage;
}

// ============================================================================
// 示例 3: 更新消息
// ============================================================================

async function example3_updateMessage() {
    console.log('\n=== 示例 3: 更新消息 ===\n');
    
    const { getSavedMessagesSync } = await import('../modules/sync-manager/saved-messages-sync.js');
    const sync = getSavedMessagesSync();
    await sync.init();
    
    // 获取第一条消息
    const messages = await sync.getAll();
    if (messages.length === 0) {
        console.log('⚠️ 没有消息可更新');
        return;
    }
    
    const firstMessage = messages[0];
    console.log('📝 更新消息:', firstMessage.name);
    
    // 更新消息
    const updated = await sync.update(firstMessage.id, {
        content: '更新后的内容 - ' + new Date().toLocaleString()
    });
    
    console.log('✅ 消息已更新');
    console.log('   更新时间:', new Date(updated.updatedAt).toLocaleString());
    
    return updated;
}

// ============================================================================
// 示例 4: 删除消息
// ============================================================================

async function example4_deleteMessage() {
    console.log('\n=== 示例 4: 删除消息 ===\n');
    
    const { getSavedMessagesSync } = await import('../modules/sync-manager/saved-messages-sync.js');
    const sync = getSavedMessagesSync();
    await sync.init();
    
    // 获取最后一条消息
    const messages = await sync.getAll();
    if (messages.length === 0) {
        console.log('⚠️ 没有消息可删除');
        return;
    }
    
    const lastMessage = messages[messages.length - 1];
    console.log('🗑️ 删除消息:', lastMessage.name);
    
    // 删除消息
    const deleted = await sync.delete(lastMessage.id);
    
    if (deleted) {
        console.log('✅ 消息已删除');
    } else {
        console.log('❌ 删除失败');
    }
    
    return deleted;
}

// ============================================================================
// 示例 5: 监听消息变化
// ============================================================================

async function example5_listenChanges() {
    console.log('\n=== 示例 5: 监听消息变化 ===\n');
    
    const { getSavedMessagesSync } = await import('../modules/sync-manager/saved-messages-sync.js');
    const sync = getSavedMessagesSync();
    await sync.init();
    
    // 添加监听器
    const unsubscribe = sync.addListener((event, data) => {
        console.log('📢 消息变化事件:', event);
        console.log('   数据:', data);
    });
    
    console.log('✅ 监听器已添加');
    console.log('   现在可以创建、更新或删除消息，会自动触发事件');
    
    // 测试：创建一条消息
    await sync.create({
        name: '测试消息',
        content: '这是一条测试消息'
    });
    
    // 取消监听
    // unsubscribe();
    
    return unsubscribe;
}

// ============================================================================
// 示例 6: 手动同步
// ============================================================================

async function example6_manualSync() {
    console.log('\n=== 示例 6: 手动同步 ===\n');
    
    const { getSavedMessagesSync } = await import('../modules/sync-manager/saved-messages-sync.js');
    const sync = getSavedMessagesSync();
    await sync.init();
    
    // 获取同步状态
    const status = sync.getStatus();
    console.log('📊 同步状态:', status);
    
    // 手动触发同步
    console.log('⏳ 正在同步...');
    const result = await sync.sync();
    
    if (result.success) {
        console.log('✅ 同步成功');
    } else {
        console.log('❌ 同步失败:', result.reason);
    }
    
    return result;
}

// ============================================================================
// 示例 7: 使用 API 客户端
// ============================================================================

async function example7_withApiClient() {
    console.log('\n=== 示例 7: 使用 API 客户端 ===\n');
    
    const { SavedMessagesSync } = await import('../modules/sync-manager/saved-messages-sync.js');
    
    // 创建 API 客户端
    const apiClient = {
        baseURL: 'https://test-whatsapp.traneasy.com.cn'
    };
    
    // 创建实例并传入 API 客户端
    const sync = new SavedMessagesSync({ apiClient });
    await sync.init();
    
    console.log('✅ 使用自定义 API 客户端');
    console.log('   API 地址:', apiClient.baseURL);
    console.log('   用户ID:', sync.userId);
    
    return sync;
}

// ============================================================================
// 示例 8: 手动指定 userId
// ============================================================================

async function example8_manualUserId() {
    console.log('\n=== 示例 8: 手动指定 userId ===\n');
    
    const { SavedMessagesSync } = await import('../modules/sync-manager/saved-messages-sync.js');
    
    // 手动指定 userId
    const sync = new SavedMessagesSync({
        userId: '85251079158'
    });
    await sync.init();
    
    console.log('✅ 使用手动指定的 userId');
    console.log('   用户ID:', sync.userId);
    
    return sync;
}

// ============================================================================
// 示例 9: 账号切换处理
// ============================================================================

async function example9_accountSwitch() {
    console.log('\n=== 示例 9: 账号切换处理 ===\n');
    
    const { getSavedMessagesSync } = await import('../modules/sync-manager/saved-messages-sync.js');
    const sync = getSavedMessagesSync();
    await sync.init();
    
    console.log('✅ 初始用户ID:', sync.userId);
    
    // 监听 userId 变化
    sync.addListener((event, data) => {
        if (event === 'userIdChanged') {
            console.log('🔄 检测到账号切换');
            console.log('   旧用户ID:', data.oldUserId);
            console.log('   新用户ID:', data.newUserId);
        }
    });
    
    console.log('✅ 账号切换监听器已启动');
    console.log('   每5秒自动检查一次');
    
    return sync;
}

// ============================================================================
// 示例 10: 完整的 CRUD 操作
// ============================================================================

async function example10_fullCrud() {
    console.log('\n=== 示例 10: 完整的 CRUD 操作 ===\n');
    
    const { getSavedMessagesSync } = await import('../modules/sync-manager/saved-messages-sync.js');
    const sync = getSavedMessagesSync();
    await sync.init();
    
    console.log('当前用户ID:', sync.userId);
    
    // 1. Create - 创建
    console.log('\n1️⃣ 创建消息');
    const message = await sync.create({
        name: 'CRUD测试消息',
        content: '这是一条测试消息',
        category: 'test'
    });
    console.log('   ✅ 已创建，ID:', message.id);
    
    // 2. Read - 读取
    console.log('\n2️⃣ 读取消息');
    const retrieved = await sync.get(message.id);
    console.log('   ✅ 已读取:', retrieved.name);
    
    // 3. Update - 更新
    console.log('\n3️⃣ 更新消息');
    const updated = await sync.update(message.id, {
        content: '更新后的内容'
    });
    console.log('   ✅ 已更新:', updated.content);
    
    // 4. Delete - 删除
    console.log('\n4️⃣ 删除消息');
    const deleted = await sync.delete(message.id);
    console.log('   ✅ 已删除:', deleted);
    
    // 5. List - 列表
    console.log('\n5️⃣ 获取所有消息');
    const all = await sync.getAll();
    console.log('   ✅ 消息总数:', all.length);
    
    return { message, retrieved, updated, deleted, all };
}

// ============================================================================
// 导出示例函数
// ============================================================================

// 在浏览器控制台中可以直接调用这些函数
if (typeof window !== 'undefined') {
    window.savedMessagesExamples = {
        example1_basicUsage,
        example2_createMessage,
        example3_updateMessage,
        example4_deleteMessage,
        example5_listenChanges,
        example6_manualSync,
        example7_withApiClient,
        example8_manualUserId,
        example9_accountSwitch,
        example10_fullCrud
    };
    
    console.log('\n✅ SavedMessagesSync 示例已加载');
    console.log('   可以在控制台中运行以下命令：');
    console.log('');
    console.log('   await savedMessagesExamples.example1_basicUsage()');
    console.log('   await savedMessagesExamples.example2_createMessage()');
    console.log('   await savedMessagesExamples.example10_fullCrud()');
    console.log('');
}

export {
    example1_basicUsage,
    example2_createMessage,
    example3_updateMessage,
    example4_deleteMessage,
    example5_listenChanges,
    example6_manualSync,
    example7_withApiClient,
    example8_manualUserId,
    example9_accountSwitch,
    example10_fullCrud
};
