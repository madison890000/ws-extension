/**
 * Post Status - 切换到 WA-JS 后的快速测试脚本
 * 在浏览器控制台运行此脚本
 */

(async function() {
    console.log('\n🧪 ═══════════════════════════════════════════════════════');
    console.log('🧪 Post Status - WA-JS 切换验证测试');
    console.log('🧪 ═══════════════════════════════════════════════════════\n');

    const results = {
        passed: [],
        failed: [],
        warnings: []
    };

    // ==================== 测试 1: 检查 WPP ====================
    console.log('📋 测试 1: 检查 WPP (WA-JS) 是否加载');
    try {
        if (typeof WPP === 'undefined') {
            throw new Error('WPP 未定义');
        }
        console.log('   ✅ WPP 版本:', WPP.version || 'unknown');
        console.log('   ✅ WPP.isReady:', WPP.isReady);
        results.passed.push('WPP 已加载');
    } catch (error) {
        console.error('   ❌ 失败:', error.message);
        results.failed.push('WPP 未加载: ' + error.message);
    }

    // ==================== 测试 2: 检查 WPP.status ====================
    console.log('\n📋 测试 2: 检查 WPP.status 模块');
    try {
        if (!WPP.status) {
            throw new Error('WPP.status 不可用');
        }
        const methods = ['sendTextStatus', 'sendImageStatus', 'sendVideoStatus'];
        for (const method of methods) {
            if (typeof WPP.status[method] !== 'function') {
                throw new Error(`WPP.status.${method} 不可用`);
            }
        }
        console.log('   ✅ WPP.status 模块完整');
        results.passed.push('WPP.status 模块可用');
    } catch (error) {
        console.error('   ❌ 失败:', error.message);
        results.failed.push('WPP.status 问题: ' + error.message);
    }

    // ==================== 测试 3: 检查新的核心模块 ====================
    console.log('\n📋 测试 3: 检查 Post Status Core (WA-JS)');
    try {
        if (!window.postStatusCoreWAJS && !window.postStatusCore) {
            throw new Error('Post Status Core 未加载');
        }
        
        const core = window.postStatusCoreWAJS || window.postStatusCore;
        console.log('   ✅ Core API 类型:', core.apiType || 'unknown');
        console.log('   ✅ Core 已初始化:', core.isInitialized);
        
        if (core.apiType !== 'WAJS') {
            results.warnings.push('Core 不是 WA-JS 类型');
        } else {
            results.passed.push('Post Status Core (WA-JS) 已加载');
        }
    } catch (error) {
        console.error('   ❌ 失败:', error.message);
        results.failed.push('Core 问题: ' + error.message);
    }

    // ==================== 测试 4: 检查模块 ====================
    console.log('\n📋 测试 4: 检查 Post Status Module');
    try {
        if (!window.postStatusModule) {
            throw new Error('Post Status Module 未加载');
        }
        
        const status = window.postStatusModule.getStatus();
        console.log('   ✅ Module 状态:', status);
        
        if (!status.ready) {
            throw new Error('Module 未就绪: ' + (status.error || 'unknown'));
        }
        
        results.passed.push('Post Status Module 已就绪');
    } catch (error) {
        console.error('   ❌ 失败:', error.message);
        results.failed.push('Module 问题: ' + error.message);
    }

    // ==================== 测试 5: 检查 UI 适配器 ====================
    console.log('\n📋 测试 5: 检查 UI 适配器');
    try {
        if (!window.postStatusUIAdapter) {
            results.warnings.push('UI Adapter 未找到（可选）');
        } else {
            const apiInfo = window.postStatusUIAdapter.getAPIInfo();
            console.log('   ✅ API 类型:', apiInfo.type);
            console.log('   ✅ API 可用:', apiInfo.available);
            
            if (apiInfo.type === 'WAJS') {
                results.passed.push('UI Adapter 使用 WA-JS');
            } else {
                results.warnings.push('UI Adapter 不是 WA-JS 类型');
            }
        }
    } catch (error) {
        console.error('   ⚠️ 警告:', error.message);
        results.warnings.push('UI Adapter: ' + error.message);
    }

    // ==================== 测试 6: 对比旧的 WUPE ====================
    console.log('\n📋 测试 6: 检查旧的 WUPE 桥接');
    try {
        if (typeof WUPE !== 'undefined' && WUPE.chat && WUPE.chat.sfm) {
            const sfmCode = WUPE.chat.sfm.toString();
            if (sfmCode.includes('Promise.resolve') && sfmCode.includes('queued')) {
                console.log('   ⚠️ 警告: 旧的 WUPE.chat.sfm 仍然存在（假实现）');
                results.warnings.push('旧的 WUPE 桥接仍在');
            }
        }
    } catch (error) {
        // 忽略
    }

    // ==================== 汇总报告 ====================
    console.log('\n📊 ═══════════════════════════════════════════════════════');
    console.log('📊 测试结果汇总');
    console.log('📊 ═══════════════════════════════════════════════════════\n');

    console.log(`✅ 通过: ${results.passed.length}项`);
    console.log(`❌ 失败: ${results.failed.length}项`);
    console.log(`⚠️  警告: ${results.warnings.length}项`);
    console.log('');

    if (results.passed.length > 0) {
        console.log('✅ 通过的测试:');
        results.passed.forEach(test => console.log(`   ✓ ${test}`));
        console.log('');
    }

    if (results.failed.length > 0) {
        console.log('❌ 失败的测试:');
        results.failed.forEach(test => console.log(`   ✗ ${test}`));
        console.log('');
    }

    if (results.warnings.length > 0) {
        console.log('⚠️  警告:');
        results.warnings.forEach(warning => console.log(`   ⚠ ${warning}`));
        console.log('');
    }

    // ==================== 最终评估 ====================
    console.log('═══════════════════════════════════════════════════════');
    console.log('🎯 切换状态');
    console.log('═══════════════════════════════════════════════════════\n');

    if (results.failed.length === 0) {
        console.log('🎉 🎉 🎉 切换成功！🎉 🎉 🎉\n');
        console.log('✅ Post Status 现在使用 WA-JS API');
        console.log('✅ 可以真正发送状态了！');
        console.log('');
        console.log('💡 下一步: 测试发送功能');
        console.log('   运行以下命令测试发送文本状态:');
        console.log('');
        console.log('   await WPP.status.sendTextStatus("WA-JS 测试! 🚀", {');
        console.log('       backgroundColor: "#0275d8",');
        console.log('       font: 1');
        console.log('   });');
        console.log('');
        console.log('   然后检查您的 WhatsApp 状态页面！');
    } else {
        console.log('❌ 切换未完成\n');
        console.log('请按以下步骤排查:');
        console.log('1. 确认已重新加载扩展');
        console.log('2. 刷新 WhatsApp Web 页面');
        console.log('3. 检查所有文件是否存在');
        console.log('4. 查看控制台是否有其他错误');
    }

    console.log('\n═══════════════════════════════════════════════════════\n');

    // 返回测试结果
    return {
        passed: results.passed.length,
        failed: results.failed.length,
        warnings: results.warnings.length,
        success: results.failed.length === 0,
        details: results
    };

})();

