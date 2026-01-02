/**
 * SiliconFlow API 测试脚本
 * 
 * 使用方法：
 * 1. 在浏览器控制台中运行此脚本
 * 2. 或者在 Chrome 扩展的背景页中运行
 * 
 * 功能：
 * - 检查 API 配置
 * - 测试 API 连接
 * - 验证模型可用性
 */

(async function testSiliconFlowAPI() {
    console.log('🚀 开始测试 SiliconFlow API...\n');

    // ========== 1. 检查配置 ==========
    console.log('📋 步骤 1: 检查配置');
    console.log('─'.repeat(50));

    const apiKey = localStorage.getItem('siliconflow_api_key');
    const isEnabled = localStorage.getItem('use_siliconflow_api') === 'true';
    const model = localStorage.getItem('siliconflow_model') || 'Qwen/Qwen2.5-7B-Instruct';

    console.log('API Key:', apiKey ? `${apiKey.substring(0, 10)}...` : '❌ 未设置');
    console.log('启用状态:', isEnabled ? '✅ 已启用' : '❌ 未启用');
    console.log('选择模型:', model);
    console.log('');

    if (!apiKey) {
        console.error('❌ 错误: API Key 未设置');
        console.log('请先设置 API Key:');
        console.log('localStorage.setItem("siliconflow_api_key", "sk-your-api-key");');
        return;
    }

    // ========== 2. 检查 SiliconFlowAPI 对象 ==========
    console.log('📋 步骤 2: 检查 SiliconFlowAPI 对象');
    console.log('─'.repeat(50));

    if (typeof SiliconFlowAPI === 'undefined') {
        console.error('❌ 错误: SiliconFlowAPI 对象未加载');
        console.log('请确保 siliconflow-api.js 已正确加载');
        return;
    }

    console.log('✅ SiliconFlowAPI 对象已加载');
    console.log('可用方法:', Object.keys(SiliconFlowAPI).filter(k => typeof SiliconFlowAPI[k] === 'function'));
    console.log('');

    // ========== 3. 测试简单问答 ==========
    console.log('📋 步骤 3: 测试简单问答');
    console.log('─'.repeat(50));

    try {
        console.log('发送测试消息: "你好，请回复测试成功"');
        const startTime = Date.now();

        const response = await SiliconFlowAPI.ask('你好，请回复"测试成功"', {
            model: model,
            max_tokens: 50
        });

        const duration = Date.now() - startTime;

        console.log('✅ API 调用成功！');
        console.log('响应时间:', duration, 'ms');
        console.log('AI 回复:', response);
        console.log('');
    } catch (error) {
        console.error('❌ API 调用失败:', error.message);
        console.error('错误详情:', error);
        console.log('');
        return;
    }

    // ========== 4. 测试带系统提示的对话 ==========
    console.log('📋 步骤 4: 测试带系统提示的对话');
    console.log('─'.repeat(50));

    try {
        console.log('发送带系统提示的消息');
        const startTime = Date.now();

        const response = await SiliconFlowAPI.askWithSystem(
            '你是一个专业的 WhatsApp 客服助手，请用友好的语气回复用户。',
            '你好，我想了解一下你的功能',
            {
                model: model,
                max_tokens: 200
            }
        );

        const duration = Date.now() - startTime;

        console.log('✅ 系统提示测试成功！');
        console.log('响应时间:', duration, 'ms');
        console.log('AI 回复:', response);
        console.log('');
    } catch (error) {
        console.error('❌ 系统提示测试失败:', error.message);
        console.log('');
    }

    // ========== 5. 测试多轮对话 ==========
    console.log('📋 步骤 5: 测试多轮对话');
    console.log('─'.repeat(50));

    try {
        console.log('模拟多轮对话');
        const messages = [
            { role: 'system', content: '你是一个有帮助的助手' },
            { role: 'user', content: '我叫小明' },
            { role: 'assistant', content: '你好，小明！很高兴认识你。' },
            { role: 'user', content: '我刚才告诉你我叫什么名字？' }
        ];

        const startTime = Date.now();
        const response = await SiliconFlowAPI.continueConversation(messages, {
            model: model,
            max_tokens: 100
        });

        const duration = Date.now() - startTime;

        console.log('✅ 多轮对话测试成功！');
        console.log('响应时间:', duration, 'ms');
        console.log('AI 回复:', response);
        console.log('');
    } catch (error) {
        console.error('❌ 多轮对话测试失败:', error.message);
        console.log('');
    }

    // ========== 6. 测试不同模型 ==========
    console.log('📋 步骤 6: 测试不同模型（可选）');
    console.log('─'.repeat(50));

    const modelsToTest = [
        'Qwen/Qwen2.5-7B-Instruct',
        'Qwen/Qwen2.5-14B-Instruct'
    ];

    for (const testModel of modelsToTest) {
        try {
            console.log(`测试模型: ${testModel}`);
            const startTime = Date.now();

            const response = await SiliconFlowAPI.ask('1+1=?', {
                model: testModel,
                max_tokens: 20
            });

            const duration = Date.now() - startTime;

            console.log(`✅ ${testModel}: ${response} (${duration}ms)`);
        } catch (error) {
            console.log(`❌ ${testModel}: ${error.message}`);
        }
    }
    console.log('');

    // ========== 7. 性能测试 ==========
    console.log('📋 步骤 7: 性能测试');
    console.log('─'.repeat(50));

    try {
        const testCount = 3;
        const times = [];

        console.log(`发送 ${testCount} 次请求测试性能...`);

        for (let i = 0; i < testCount; i++) {
            const startTime = Date.now();
            await SiliconFlowAPI.ask(`测试消息 ${i + 1}`, {
                model: model,
                max_tokens: 30
            });
            const duration = Date.now() - startTime;
            times.push(duration);
            console.log(`请求 ${i + 1}: ${duration}ms`);
        }

        const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
        const minTime = Math.min(...times);
        const maxTime = Math.max(...times);

        console.log('');
        console.log('性能统计:');
        console.log('  平均响应时间:', avgTime.toFixed(2), 'ms');
        console.log('  最快响应时间:', minTime, 'ms');
        console.log('  最慢响应时间:', maxTime, 'ms');
        console.log('');
    } catch (error) {
        console.error('❌ 性能测试失败:', error.message);
        console.log('');
    }

    // ========== 8. 总结 ==========
    console.log('═'.repeat(50));
    console.log('🎉 测试完成！');
    console.log('═'.repeat(50));
    console.log('');
    console.log('配置信息:');
    console.log('  API Key:', apiKey ? '✅ 已设置' : '❌ 未设置');
    console.log('  启用状态:', isEnabled ? '✅ 已启用' : '❌ 未启用');
    console.log('  当前模型:', model);
    console.log('');
    console.log('如果所有测试都通过，你的 SiliconFlow API 配置正确！');
    console.log('现在可以在 WhatsApp AI 助手中使用了。');
    console.log('');
    console.log('💡 提示:');
    console.log('  - 在 AI 助手设置中可以切换不同的模型');
    console.log('  - 可以通过训练数据自定义 AI 行为');
    console.log('  - 查看 SILICONFLOW-API-SETUP.md 了解更多配置选项');
    console.log('');

})().catch(error => {
    console.error('💥 测试脚本执行失败:', error);
    console.error(error.stack);
});

