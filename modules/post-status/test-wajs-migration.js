/**
 * Post Status WA-JS 迁移测试脚本
 * 用于验证从 WUPE 到 WA-JS 的迁移是否成功
 * 
 * 使用方法：
 * 1. 打开 WhatsApp Web
 * 2. 打开浏览器控制台 (F12)
 * 3. 复制此脚本并粘贴到控制台运行
 */

(async function testWaJsMigration() {
    console.log('========================================');
    console.log('🧪 Post Status WA-JS 迁移测试');
    console.log('========================================\n');

    const results = {
        passed: [],
        failed: [],
        warnings: []
    };

    /**
     * 测试工具函数
     */
    function testPass(name, message = '') {
        console.log(`✅ PASS: ${name}`);
        if (message) console.log(`   → ${message}`);
        results.passed.push(name);
    }

    function testFail(name, message = '') {
        console.error(`❌ FAIL: ${name}`);
        if (message) console.error(`   → ${message}`);
        results.failed.push(name);
    }

    function testWarn(name, message = '') {
        console.warn(`⚠️  WARN: ${name}`);
        if (message) console.warn(`   → ${message}`);
        results.warnings.push(name);
    }

    /**
     * 测试 1: 检查 WaJsLoader 是否可用
     */
    console.log('📋 测试 1: WaJsLoader 可用性');
    if (typeof window.WaJsLoader !== 'undefined') {
        testPass('WaJsLoader 已加载', `类型: ${typeof window.WaJsLoader}`);
        
        // 检查 WaJsLoader 的方法
        if (typeof window.WaJsLoader.load === 'function') {
            testPass('WaJsLoader.load() 方法存在');
        } else {
            testFail('WaJsLoader.load() 方法不存在');
        }
    } else {
        testFail('WaJsLoader 未加载', '请检查 manifest.json 是否包含 wa-js-loader.js');
    }
    console.log('');

    /**
     * 测试 2: 检查 PostStatusUI 是否可用
     */
    console.log('📋 测试 2: PostStatusUI 可用性');
    if (typeof window.postStatusUI !== 'undefined') {
        testPass('PostStatusUI 实例已创建');
        
        // 检查关键方法
        const requiredMethods = [
            'init',
            'show',
            'ensureWaJsLoaded',
            'waitForWPPReady',
            'sendTextStatus',
            'sendMediaStatus',
            'handleMentions'
        ];
        
        requiredMethods.forEach(method => {
            if (typeof window.postStatusUI[method] === 'function') {
                testPass(`PostStatusUI.${method}() 存在`);
            } else {
                testFail(`PostStatusUI.${method}() 不存在`);
            }
        });
        
        // 检查 waJsReady 标志
        if ('waJsReady' in window.postStatusUI) {
            testPass('waJsReady 标志存在', `当前值: ${window.postStatusUI.waJsReady}`);
        } else {
            testFail('waJsReady 标志不存在');
        }
    } else {
        testFail('PostStatusUI 实例未创建', '请检查 ui.js 是否正确加载');
    }
    console.log('');

    /**
     * 测试 3: 尝试加载 WA-JS
     */
    console.log('📋 测试 3: WA-JS 加载测试');
    try {
        console.log('   正在加载 WA-JS...');
        
        // 检查是否已有 WPP
        if (typeof WPP !== 'undefined') {
            testPass('WPP 全局对象已存在');
            console.log(`   → WPP.isReady: ${WPP.isReady}`);
            console.log(`   → WPP.version: ${WPP.version || 'unknown'}`);
        } else {
            console.log('   WPP 未加载，尝试加载...');
            
            if (typeof window.WaJsLoader !== 'undefined') {
                await window.WaJsLoader.load();
                
                if (typeof WPP !== 'undefined') {
                    testPass('WA-JS 加载成功');
                } else {
                    testFail('WA-JS 加载后 WPP 仍然不可用');
                }
            } else {
                testFail('无法加载 WA-JS', 'WaJsLoader 不可用');
            }
        }
    } catch (error) {
        testFail('WA-JS 加载失败', error.message);
    }
    console.log('');

    /**
     * 测试 4: 检查 WPP API 可用性
     */
    console.log('📋 测试 4: WPP API 方法检查');
    if (typeof WPP !== 'undefined') {
        // 检查 WPP.status
        if (WPP.status) {
            testPass('WPP.status 模块存在');
            
            const statusMethods = [
                'sendTextStatus',
                'sendImageStatus',
                'sendVideoStatus'
            ];
            
            statusMethods.forEach(method => {
                if (typeof WPP.status[method] === 'function') {
                    testPass(`WPP.status.${method}() 存在`);
                } else {
                    testFail(`WPP.status.${method}() 不存在`);
                }
            });
        } else {
            testFail('WPP.status 模块不存在');
        }
        
        // 检查 WPP.chat
        if (WPP.chat) {
            testPass('WPP.chat 模块存在');
            
            if (typeof WPP.chat.sendTextMessage === 'function') {
                testPass('WPP.chat.sendTextMessage() 存在');
            } else {
                testFail('WPP.chat.sendTextMessage() 不存在');
            }
        } else {
            testFail('WPP.chat 模块不存在');
        }
        
        // 列出所有可用的 WPP.status 方法
        if (WPP.status) {
            const allMethods = Object.keys(WPP.status)
                .filter(key => typeof WPP.status[key] === 'function')
                .join(', ');
            console.log(`   📚 WPP.status 可用方法: ${allMethods}`);
        }
    } else {
        testWarn('WPP 不可用，跳过 API 检查');
    }
    console.log('');

    /**
     * 测试 5: 测试 PostStatusUI 的 WA-JS 加载功能
     */
    console.log('📋 测试 5: PostStatusUI WA-JS 加载功能');
    if (typeof window.postStatusUI !== 'undefined' && 
        typeof window.postStatusUI.ensureWaJsLoaded === 'function') {
        try {
            console.log('   调用 postStatusUI.ensureWaJsLoaded()...');
            await window.postStatusUI.ensureWaJsLoaded();
            
            if (window.postStatusUI.waJsReady) {
                testPass('ensureWaJsLoaded() 执行成功');
                testPass('waJsReady 标志已设置为 true');
            } else {
                testWarn('ensureWaJsLoaded() 执行完成，但 waJsReady 仍为 false');
            }
        } catch (error) {
            testFail('ensureWaJsLoaded() 执行失败', error.message);
        }
    } else {
        testWarn('PostStatusUI 或 ensureWaJsLoaded() 不可用，跳过测试');
    }
    console.log('');

    /**
     * 测试 6: 模拟发送测试（不实际发送）
     */
    console.log('📋 测试 6: 发送功能模拟测试');
    
    // 检查发送文本状态的条件
    const canSendText = 
        typeof WPP !== 'undefined' &&
        WPP.status &&
        typeof WPP.status.sendTextStatus === 'function';
    
    if (canSendText) {
        testPass('文本状态发送 API 就绪');
        console.log('   💡 可以发送文本状态');
    } else {
        testFail('文本状态发送 API 不可用');
        console.log('   ⚠️  无法发送文本状态');
    }
    
    // 检查发送媒体状态的条件
    const canSendImage = 
        typeof WPP !== 'undefined' &&
        WPP.status &&
        typeof WPP.status.sendImageStatus === 'function';
    
    const canSendVideo = 
        typeof WPP !== 'undefined' &&
        WPP.status &&
        typeof WPP.status.sendVideoStatus === 'function';
    
    if (canSendImage) {
        testPass('图片状态发送 API 就绪');
    } else {
        testFail('图片状态发送 API 不可用');
    }
    
    if (canSendVideo) {
        testPass('视频状态发送 API 就绪');
    } else {
        testFail('视频状态发送 API 不可用');
    }
    
    // 检查群组提及功能
    const canMention = 
        typeof WPP !== 'undefined' &&
        WPP.chat &&
        typeof WPP.chat.sendTextMessage === 'function';
    
    if (canMention) {
        testPass('群组提及 API 就绪');
    } else {
        testFail('群组提及 API 不可用');
    }
    console.log('');

    /**
     * 测试总结
     */
    console.log('========================================');
    console.log('📊 测试总结');
    console.log('========================================');
    console.log(`✅ 通过: ${results.passed.length} 项`);
    console.log(`❌ 失败: ${results.failed.length} 项`);
    console.log(`⚠️  警告: ${results.warnings.length} 项`);
    console.log('');

    if (results.failed.length === 0) {
        console.log('🎉 所有关键测试通过！迁移成功！');
        console.log('');
        console.log('📝 下一步：');
        console.log('1. 点击 WhatsUp+ 菜单中的"发布状态"图标');
        console.log('2. 尝试发送文本状态');
        console.log('3. 尝试发送图片/视频状态');
        console.log('4. 观察控制台日志是否正常');
    } else {
        console.error('⚠️  有测试失败，请检查以下问题：');
        results.failed.forEach(item => {
            console.error(`   - ${item}`);
        });
        console.log('');
        console.log('📖 请参考 WAJS-MIGRATION-GUIDE.md 进行故障排查');
    }
    console.log('');

    /**
     * 环境信息
     */
    console.log('========================================');
    console.log('🔍 环境信息');
    console.log('========================================');
    console.log(`浏览器: ${navigator.userAgent.split(' ').slice(-2).join(' ')}`);
    console.log(`WPP 可用: ${typeof WPP !== 'undefined' ? 'Yes' : 'No'}`);
    if (typeof WPP !== 'undefined') {
        console.log(`WPP.isReady: ${WPP.isReady}`);
        console.log(`WPP.version: ${WPP.version || 'unknown'}`);
    }
    console.log(`WaJsLoader 可用: ${typeof window.WaJsLoader !== 'undefined' ? 'Yes' : 'No'}`);
    console.log(`PostStatusUI 可用: ${typeof window.postStatusUI !== 'undefined' ? 'Yes' : 'No'}`);
    if (typeof window.postStatusUI !== 'undefined') {
        console.log(`waJsReady: ${window.postStatusUI.waJsReady}`);
    }
    console.log('========================================');

    return {
        passed: results.passed.length,
        failed: results.failed.length,
        warnings: results.warnings.length,
        success: results.failed.length === 0,
        results: results
    };
})();

