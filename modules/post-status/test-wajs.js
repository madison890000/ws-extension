/**
 * Post Status WA-JS Implementation - Test Script
 * WA-JS 实现的完整测试脚本
 * 
 * @description 在浏览器控制台运行此脚本，测试 WA-JS 版本的所有功能
 */

(async function() {
    'use strict';

    console.log('\n🧪 ═══════════════════════════════════════════════════════');
    console.log('🧪 Post Status WA-JS Implementation Test Suite');
    console.log('🧪 ═══════════════════════════════════════════════════════\n');

    const results = {
        passed: [],
        failed: [],
        skipped: [],
        warnings: []
    };

    let testCount = 0;

    /**
     * 测试辅助函数
     */
    function test(name, fn, skip = false) {
        testCount++;
        
        if (skip) {
            results.skipped.push(name);
            console.log(`⏭️  Test ${testCount}: ${name} [SKIPPED]`);
            return;
        }

        return (async () => {
            console.log(`\n🔍 Test ${testCount}: ${name}`);
            try {
                await fn();
                results.passed.push(name);
                console.log(`✅ PASSED: ${name}`);
            } catch (error) {
                results.failed.push({ name, error: error.message });
                console.error(`❌ FAILED: ${name}`);
                console.error('   Error:', error.message);
            }
        })();
    }

    /**
     * 延迟函数
     */
    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * 创建测试图片
     */
    function createTestImage() {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas');
            canvas.width = 800;
            canvas.height = 600;
            const ctx = canvas.getContext('2d');
            
            // 绘制渐变背景
            const gradient = ctx.createLinearGradient(0, 0, 800, 600);
            gradient.addColorStop(0, '#3051d3');
            gradient.addColorStop(1, '#0275d8');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, 800, 600);
            
            // 绘制文字
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 48px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('WA-JS Test Image', 400, 250);
            ctx.font = '24px Arial';
            ctx.fillText(new Date().toLocaleString(), 400, 350);
            
            canvas.toBlob(blob => resolve(blob), 'image/png');
        });
    }

    // ==================== 开始测试 ====================

    await test('检查 WPP (WA-JS) 可用性', async () => {
        if (typeof WPP === 'undefined') {
            throw new Error('WPP is not defined. WA-JS not loaded.');
        }
        console.log('   WPP version:', WPP.version || 'unknown');
        console.log('   WPP.isReady:', WPP.isReady);
    });

    await test('检查 WPP.status 模块', async () => {
        if (!WPP.status) {
            throw new Error('WPP.status module not available');
        }
        console.log('   Available methods:', Object.keys(WPP.status).filter(k => typeof WPP.status[k] === 'function').slice(0, 5).join(', '));
    });

    await test('检查必需的 WPP.status 方法', async () => {
        const required = ['sendTextStatus', 'sendImageStatus', 'sendVideoStatus'];
        for (const method of required) {
            if (typeof WPP.status[method] !== 'function') {
                throw new Error(`WPP.status.${method} not available`);
            }
        }
        console.log('   All required methods available');
    });

    await test('检查 Post Status Core (WA-JS)', async () => {
        if (!window.postStatusCoreWAJS && !window.postStatusCore) {
            throw new Error('Post Status Core not found');
        }
        
        const core = window.postStatusCoreWAJS || window.postStatusCore;
        console.log('   API type:', core.apiType || 'unknown');
        console.log('   Initialized:', core.isInitialized);
    });

    await test('检查 Post Status Module (WA-JS)', async () => {
        if (!window.postStatusModuleWAJS && !window.postStatusModule) {
            throw new Error('Post Status Module not found');
        }
        
        const module = window.postStatusModuleWAJS || window.postStatusModule;
        const status = module.getStatus();
        console.log('   Module status:', status);
        
        if (!status.ready) {
            throw new Error('Module not ready: ' + (status.error || 'unknown reason'));
        }
    });

    await test('检查 UI 适配器', async () => {
        if (!window.postStatusUIAdapter) {
            results.warnings.push('UI Adapter not found (optional)');
            console.log('   ⚠️ UI Adapter not found (not critical)');
            return;
        }
        
        const info = window.postStatusUIAdapter.getAPIInfo();
        console.log('   API info:', info);
        
        if (info.type !== 'WAJS') {
            throw new Error('UI Adapter not using WA-JS: ' + info.type);
        }
    });

    await test('获取系统信息', async () => {
        const core = window.postStatusCoreWAJS || window.postStatusCore;
        const info = core.getSystemInfo();
        console.log('   System info:', info);
        
        if (info.api !== 'WAJS') {
            throw new Error('Core not using WA-JS API');
        }
    });

    await test('测试颜色转换 (RGB to Hex)', async () => {
        const core = window.postStatusCoreWAJS || window.postStatusCore;
        const hex = core.rgbToHex({ r: 48, g: 81, b: 211 });
        console.log('   RGB {r:48, g:81, b:211} → Hex:', hex);
        
        if (hex !== '#3051d3') {
            throw new Error(`Color conversion failed: expected #3051d3, got ${hex}`);
        }
    });

    await test('测试颜色转换 (Hex to RGB)', async () => {
        const core = window.postStatusCoreWAJS || window.postStatusCore;
        const rgb = core.hexToRgb('#3051d3');
        console.log('   Hex #3051d3 → RGB:', rgb);
        
        if (rgb.r !== 48 || rgb.g !== 81 || rgb.b !== 211) {
            throw new Error(`Color conversion failed: expected {48,81,211}, got {${rgb.r},${rgb.g},${rgb.b}}`);
        }
    });

    await test('验证文本状态选项', async () => {
        const core = window.postStatusCoreWAJS || window.postStatusCore;
        
        // 应该通过
        core.validateTextStatusOptions({
            text: 'Test message',
            color: '#3051d3',
            font: 1
        });
        
        // 应该失败
        try {
            core.validateTextStatusOptions({
                text: '',  // 空文本
                color: '#3051d3'
            });
            throw new Error('Should have failed on empty text');
        } catch (e) {
            if (!e.message.includes('required')) {
                throw e;
            }
        }
        
        console.log('   Validation working correctly');
    });

    await test('验证媒体状态选项', async () => {
        const core = window.postStatusCoreWAJS || window.postStatusCore;
        const testBlob = await createTestImage();
        const testFile = new File([testBlob], 'test.png', { type: 'image/png' });
        
        // 应该通过
        core.validateMediaStatusOptions([testFile]);
        
        // 应该失败 - 无文件
        try {
            core.validateMediaStatusOptions([]);
            throw new Error('Should have failed on empty files');
        } catch (e) {
            if (!e.message.includes('No files')) {
                throw e;
            }
        }
        
        console.log('   Validation working correctly');
    });

    // ==================== 实际发送测试（需要用户确认）====================

    console.log('\n⚠️  ═══════════════════════════════════════════════════════');
    console.log('⚠️  WARNING: The following tests will actually send status');
    console.log('⚠️  to your WhatsApp account!');
    console.log('⚠️  ═══════════════════════════════════════════════════════\n');

    const runRealTests = confirm(
        '⚠️ The next tests will ACTUALLY send status to your WhatsApp account!\n\n' +
        'This includes:\n' +
        '- Text status\n' +
        '- Image status\n\n' +
        'Do you want to continue?'
    );

    await test('[REAL] 发送文本状态', async () => {
        const core = window.postStatusCoreWAJS || window.postStatusCore;
        
        const result = await core.sendTextStatus({
            text: `WA-JS Test - ${new Date().toLocaleString()}\n\n✅ Text status working!`,
            color: '#0275d8',
            font: 1
        });
        
        console.log('   Result:', result);
        
        if (!result.success) {
            throw new Error('Send failed: ' + JSON.stringify(result));
        }
        
        console.log('   ✅ Text status sent! Check your WhatsApp.');
        
        // 等待一下
        await delay(3000);
    }, !runRealTests);

    await test('[REAL] 发送图片状态', async () => {
        const core = window.postStatusCoreWAJS || window.postStatusCore;
        
        // 创建测试图片
        const testBlob = await createTestImage();
        const testFile = new File([testBlob], 'test.png', { type: 'image/png' });
        
        const result = await core.sendMediaStatus([testFile], {
            caption: `WA-JS Test Image - ${new Date().toLocaleString()}`
        });
        
        console.log('   Result:', result);
        
        if (!result.success) {
            throw new Error('Send failed: ' + JSON.stringify(result));
        }
        
        console.log('   ✅ Image status sent! Check your WhatsApp.');
        
        // 等待一下
        await delay(3000);
    }, !runRealTests);

    // ==================== 测试报告 ====================

    console.log('\n📊 ═══════════════════════════════════════════════════════');
    console.log('📊 Test Results Summary');
    console.log('📊 ═══════════════════════════════════════════════════════\n');

    console.log(`Total tests: ${testCount}`);
    console.log(`✅ Passed: ${results.passed.length}`);
    console.log(`❌ Failed: ${results.failed.length}`);
    console.log(`⏭️  Skipped: ${results.skipped.length}`);
    console.log(`⚠️  Warnings: ${results.warnings.length}`);
    console.log('');

    if (results.passed.length > 0) {
        console.log('✅ Passed tests:');
        results.passed.forEach(test => console.log(`   ✓ ${test}`));
        console.log('');
    }

    if (results.failed.length > 0) {
        console.log('❌ Failed tests:');
        results.failed.forEach(({ name, error }) => {
            console.log(`   ✗ ${name}`);
            console.log(`     Error: ${error}`);
        });
        console.log('');
    }

    if (results.skipped.length > 0) {
        console.log('⏭️  Skipped tests:');
        results.skipped.forEach(test => console.log(`   - ${test}`));
        console.log('');
    }

    if (results.warnings.length > 0) {
        console.log('⚠️  Warnings:');
        results.warnings.forEach(warning => console.log(`   ⚠ ${warning}`));
        console.log('');
    }

    // ==================== 最终评估 ====================

    console.log('═══════════════════════════════════════════════════════');
    console.log('🎯 Final Assessment');
    console.log('═══════════════════════════════════════════════════════\n');

    const passRate = (results.passed.length / (testCount - results.skipped.length)) * 100;
    console.log(`Pass rate: ${passRate.toFixed(1)}%`);

    if (results.failed.length === 0) {
        console.log('\n🎉 🎉 🎉 ALL TESTS PASSED! 🎉 🎉 🎉\n');
        console.log('✅ WA-JS implementation is working correctly!');
        console.log('✅ You can safely use this implementation in production.');
    } else if (passRate >= 80) {
        console.log('\n⚠️  MOSTLY WORKING\n');
        console.log('⚠️  Most tests passed, but some issues were found.');
        console.log('⚠️  Review the failed tests and fix them before production use.');
    } else {
        console.log('\n❌ CRITICAL ISSUES FOUND\n');
        console.log('❌ Multiple tests failed.');
        console.log('❌ DO NOT use in production until issues are resolved.');
    }

    console.log('\n═══════════════════════════════════════════════════════');

    // ==================== 下一步建议 ====================

    console.log('\n💡 Next Steps:\n');

    if (results.failed.length === 0) {
        console.log('1. ✅ Integration is ready to use');
        console.log('2. 📝 Update your manifest.json to use WA-JS version');
        console.log('3. 🧪 Test with real users');
        console.log('4. 📚 Read MIGRATION-TO-WAJS.md for deployment guide');
    } else {
        console.log('1. 🔍 Review failed tests above');
        console.log('2. 🐛 Fix the issues');
        console.log('3. 🔄 Run this test script again');
        console.log('4. 📞 Contact support if needed');
    }

    console.log('\n═══════════════════════════════════════════════════════\n');

    // 返回测试结果
    return {
        total: testCount,
        passed: results.passed.length,
        failed: results.failed.length,
        skipped: results.skipped.length,
        warnings: results.warnings.length,
        passRate: passRate,
        success: results.failed.length === 0,
        details: results
    };

})();

