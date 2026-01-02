/**
 * 手动调试脚本
 * 在浏览器控制台运行此脚本来诊断和修复问题
 */

// 步骤 1: 检查模块是否加载
console.log('=== 步骤 1: 检查模块 ===');
console.log('StatusViewersAPI:', window.StatusViewersAPI);
console.log('StatusMessagesManager:', window.StatusMessagesManager);
console.log('WUPE:', window.WUPE);

// 步骤 2: 手动初始化
async function manualInit() {
    console.log('\n=== 步骤 2: 手动初始化 ===');

    try {
        // 初始化 StatusViewersAPI
        if (window.StatusViewersAPI) {
            console.log('初始化 StatusViewersAPI...');
            const apiSuccess = await window.StatusViewersAPI.initialize();
            console.log('StatusViewersAPI 初始化结果:', apiSuccess);
        } else {
            console.error('❌ StatusViewersAPI 不存在');
            return false;
        }

        // 初始化 StatusMessagesManager
        if (window.StatusMessagesManager) {
            console.log('初始化 StatusMessagesManager...');
            const managerSuccess = await window.StatusMessagesManager.waitForModules();
            console.log('StatusMessagesManager 初始化结果:', managerSuccess);
        } else {
            console.error('❌ StatusMessagesManager 不存在');
            return false;
        }

        return true;
    } catch (error) {
        console.error('初始化失败:', error);
        return false;
    }
}

// 步骤 3: 测试获取状态消息
async function testGetMessages() {
    console.log('\n=== 步骤 3: 测试获取状态消息 ===');

    try {
        const messages = window.StatusMessagesManager.getStatusMessages();
        console.log('状态消息数量:', messages.length);
        console.log('状态消息:', messages);
        return messages;
    } catch (error) {
        console.error('获取状态消息失败:', error);
        return [];
    }
}

// 步骤 4: 测试获取浏览者
async function testGetViewers(messages) {
    console.log('\n=== 步骤 4: 测试获取浏览者 ===');

    if (!messages || messages.length === 0) {
        console.log('没有状态消息可测试');
        return;
    }

    const firstStatus = messages[0];
    console.log('测试状态:', firstStatus);

    try {
        const viewers = await window.StatusMessagesManager.getStatusViewersDetails(firstStatus);
        console.log('浏览者数量:', viewers.length);
        console.log('浏览者列表:', viewers);
        return viewers;
    } catch (error) {
        console.error('获取浏览者失败:', error);
        return [];
    }
}

// 步骤 5: 手动触发 UI 加载
async function manualLoadUI() {
    console.log('\n=== 步骤 5: 手动触发 UI 加载 ===');

    if (!window.postStatusUI) {
        console.error('❌ postStatusUI 不存在');
        return;
    }

    try {
        console.log('加载浏览记录...');
        await window.postStatusUI.loadRecentViews();

        console.log('加载互动记录...');
        await window.postStatusUI.loadRecentInteractions();

        console.log('✅ UI 加载完成');
    } catch (error) {
        console.error('UI 加载失败:', error);
    }
}

// 完整测试流程
async function runFullTest() {
    console.log('╔════════════════════════════════════════╗');
    console.log('║     手动调试 - 完整测试流程            ║');
    console.log('╚════════════════════════════════════════╝\n');

    // 步骤 1: 检查模块
    console.log('StatusViewersAPI 存在:', !!window.StatusViewersAPI);
    console.log('StatusMessagesManager 存在:', !!window.StatusMessagesManager);
    console.log('WUPE 存在:', !!window.WUPE);

    if (!window.StatusViewersAPI || !window.StatusMessagesManager) {
        console.error('\n❌ 必需的模块未加载！');
        console.log('\n解决方案:');
        console.log('1. 检查 manifest.json 是否包含 status-viewers-api.js');
        console.log('2. 重新加载扩展');
        console.log('3. 刷新 WhatsApp Web 页面');
        return;
    }

    // 步骤 2: 初始化
    const initSuccess = await manualInit();
    if (!initSuccess) {
        console.error('\n❌ 初始化失败！');
        return;
    }

    // 步骤 3: 获取状态消息
    const messages = await testGetMessages();
    if (messages.length === 0) {
        console.warn('\n⚠️ 没有状态消息');
        console.log('请先发布一些状态，然后重新运行测试');
        return;
    }

    // 步骤 4: 获取浏览者
    const viewers = await testGetViewers(messages);

    // 步骤 5: 加载 UI
    await manualLoadUI();

    console.log('\n╔════════════════════════════════════════╗');
    console.log('║           测试完成                     ║');
    console.log('╚════════════════════════════════════════╝');
    console.log('状态消息数:', messages.length);
    console.log('浏览者数:', viewers ? viewers.length : 0);
}

// 导出到全局
window.manualDebug = {
    runFullTest,
    manualInit,
    testGetMessages,
    testGetViewers,
    manualLoadUI
};

console.log('✅ 手动调试脚本已加载');
console.log('使用方法:');
console.log('  - manualDebug.runFullTest() - 运行完整测试');
console.log('  - manualDebug.manualInit() - 手动初始化');
console.log('  - manualDebug.testGetMessages() - 测试获取状态消息');
console.log('  - manualDebug.testGetViewers(messages) - 测试获取浏览者');
console.log('  - manualDebug.manualLoadUI() - 手动加载 UI');
