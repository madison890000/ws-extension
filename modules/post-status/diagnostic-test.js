/**
 * Post Status 功能诊断测试脚本
 * 在浏览器控制台运行此脚本，自动检测所有问题
 */

(async function() {
    console.log('🔍 开始 Post Status 功能诊断...\n');
    
    const results = {
        passed: [],
        failed: [],
        warnings: []
    };
    
    // ==================== 测试 1: 检查 API 可用性 ====================
    console.log('📋 测试 1: 检查 WhatsApp API 可用性');
    
    if (typeof WPP !== 'undefined') {
        results.passed.push('✅ WPP (WA-JS) API 已加载');
        console.log('  ✅ WPP 版本:', WPP.version || 'unknown');
        console.log('  ✅ WPP 就绪状态:', WPP.isReady);
        
        if (WPP.status) {
            results.passed.push('✅ WPP.status 模块可用');
            console.log('  ✅ 可用方法:', Object.keys(WPP.status).filter(k => typeof WPP.status[k] === 'function').join(', '));
        } else {
            results.failed.push('❌ WPP.status 模块不可用');
        }
    } else if (typeof WUPE !== 'undefined') {
        results.warnings.push('⚠️ 使用旧版 WUPE API');
        console.log('  ⚠️ WUPE 模式:', WUPE._mode || 'unknown');
        
        if (WUPE.status && WUPE.status.sendSt) {
            results.passed.push('✅ WUPE.status.sendSt 可用（文本状态）');
        } else {
            results.failed.push('❌ WUPE.status.sendSt 不可用');
        }
        
        if (WUPE.chat && WUPE.chat.sfm) {
            // 检查是否是真实实现还是占位函数
            const sfmCode = WUPE.chat.sfm.toString();
            if (sfmCode.includes('Promise.resolve') && sfmCode.includes('queued')) {
                results.failed.push('❌ WUPE.chat.sfm 是占位实现，无法真正发送文件！');
                console.log('  ❌ 检测到假的 sfm 实现，文件不会真正发送');
            } else {
                results.passed.push('✅ WUPE.chat.sfm 可用（媒体状态）');
            }
        } else {
            results.failed.push('❌ WUPE.chat.sfm 不可用');
        }
    } else {
        results.failed.push('❌ 未检测到 WPP 或 WUPE API');
        console.log('  ❌ 请确保在 WhatsApp Web 页面运行此脚本');
    }
    
    console.log('');
    
    // ==================== 测试 2: 检查模块加载 ====================
    console.log('📋 测试 2: 检查 Post Status 模块');
    
    if (typeof window.postStatusModule !== 'undefined') {
        results.passed.push('✅ postStatusModule 已加载');
        
        const status = window.postStatusModule.getStatus();
        console.log('  状态:', status);
        
        if (status.ready) {
            results.passed.push('✅ 模块已就绪');
        } else {
            results.failed.push('❌ 模块未就绪: ' + (status.error || '未知原因'));
        }
        
        if (status.components && status.components.length > 0) {
            results.passed.push(`✅ 已加载组件: ${status.components.join(', ')}`);
        } else {
            results.failed.push('❌ 没有加载任何组件');
        }
    } else {
        results.failed.push('❌ postStatusModule 未加载');
    }
    
    console.log('');
    
    // ==================== 测试 3: 检查 UI 组件 ====================
    console.log('📋 测试 3: 检查 UI 组件');
    
    if (typeof window.postStatusUI !== 'undefined') {
        results.passed.push('✅ postStatusUI 已加载');
    } else {
        results.failed.push('❌ postStatusUI 未加载');
    }
    
    if (typeof window.postStatusCore !== 'undefined') {
        results.passed.push('✅ postStatusCore 已加载');
    } else {
        results.failed.push('❌ postStatusCore 未加载');
    }
    
    // 检查 Dropzone
    if (typeof Dropzone !== 'undefined') {
        results.passed.push('✅ Dropzone 库已加载');
    } else {
        results.failed.push('❌ Dropzone 库未加载');
    }
    
    console.log('');
    
    // ==================== 测试 4: 测试真实发送能力 ====================
    console.log('📋 测试 4: 测试真实发送能力（不会实际发送）');
    
    let canSendText = false;
    let canSendMedia = false;
    
    if (typeof WPP !== 'undefined' && WPP.status) {
        if (typeof WPP.status.sendTextStatus === 'function') {
            canSendText = true;
            results.passed.push('✅ 可以发送文本状态（WA-JS）');
        }
        
        if (typeof WPP.status.sendImageStatus === 'function') {
            canSendMedia = true;
            results.passed.push('✅ 可以发送媒体状态（WA-JS）');
        }
    } else if (typeof WUPE !== 'undefined') {
        if (WUPE.status && typeof WUPE.status.sendSt === 'function') {
            canSendText = true;
            results.warnings.push('⚠️ 可以发送文本状态（WUPE - 旧API）');
        }
        
        if (WUPE.chat && typeof WUPE.chat.sfm === 'function') {
            // 检查是否是真实实现
            const sfmCode = WUPE.chat.sfm.toString();
            if (!sfmCode.includes('Promise.resolve') || !sfmCode.includes('queued')) {
                canSendMedia = true;
                results.warnings.push('⚠️ 可以发送媒体状态（WUPE - 旧API）');
            } else {
                results.failed.push('❌ 无法发送媒体状态 - sfm 是假实现！');
            }
        }
    }
    
    console.log('');
    
    // ==================== 测试 5: 检查 WhatsApp Web 连接 ====================
    console.log('📋 测试 5: 检查 WhatsApp Web 状态');
    
    // 检查侧边栏是否存在
    const sidebar = document.querySelector('#side');
    if (sidebar) {
        results.passed.push('✅ WhatsApp Web 已加载');
    } else {
        results.failed.push('❌ WhatsApp Web 未完全加载');
    }
    
    // 检查是否已登录
    const chatList = document.querySelector('[data-testid="chat-list"]');
    if (chatList) {
        results.passed.push('✅ 已登录 WhatsApp Web');
    } else {
        results.warnings.push('⚠️ 可能未登录或页面未完全加载');
    }
    
    console.log('');
    
    // ==================== 汇总报告 ====================
    console.log('═══════════════════════════════════════════════════════');
    console.log('📊 诊断报告汇总');
    console.log('═══════════════════════════════════════════════════════\n');
    
    console.log('✅ 通过的测试 (' + results.passed.length + '项):');
    results.passed.forEach(msg => console.log('   ' + msg));
    console.log('');
    
    if (results.warnings.length > 0) {
        console.log('⚠️ 警告 (' + results.warnings.length + '项):');
        results.warnings.forEach(msg => console.log('   ' + msg));
        console.log('');
    }
    
    if (results.failed.length > 0) {
        console.log('❌ 失败的测试 (' + results.failed.length + '项):');
        results.failed.forEach(msg => console.log('   ' + msg));
        console.log('');
    }
    
    // ==================== 建议 ====================
    console.log('💡 建议和解决方案:\n');
    
    if (results.failed.some(f => f.includes('sfm 是占位实现') || f.includes('sfm 是假实现'))) {
        console.log('🔧 检测到关键问题: WUPE.chat.sfm 无法真正发送文件！');
        console.log('');
        console.log('解决方案：');
        console.log('1. 改用 WA-JS 库（推荐）');
        console.log('   - 更稳定、更现代的 API');
        console.log('   - 完整的 TypeScript 支持');
        console.log('   - 社区活跃维护');
        console.log('');
        console.log('2. 实现真正的 WUPE.chat.sfm 桥接');
        console.log('   - 需要深入理解 WhatsApp Web 内部 API');
        console.log('   - 维护成本高');
        console.log('');
    }
    
    if (typeof WPP === 'undefined' && typeof WUPE === 'undefined') {
        console.log('❌ 没有检测到任何 WhatsApp API！');
        console.log('');
        console.log('请确保：');
        console.log('1. 在 WhatsApp Web 页面运行此脚本');
        console.log('2. 已经注入了 WA-JS 或 WUPE 库');
        console.log('3. 页面已完全加载');
        console.log('');
    }
    
    // ==================== 实际测试（可选）====================
    console.log('═══════════════════════════════════════════════════════');
    console.log('🧪 实际功能测试（可选）\n');
    console.log('运行以下命令进行实际测试（会真正发送状态）：\n');
    
    if (canSendText) {
        console.log('// 测试发送文本状态:');
        if (typeof WPP !== 'undefined') {
            console.log(`WPP.status.sendTextStatus('测试 - ${new Date().toLocaleString()}', {backgroundColor: '#0275d8', font: 1});`);
        } else {
            console.log(`WUPE.status.sendSt({text: '测试 - ${new Date().toLocaleString()}', color: {r: 2, g: 117, b: 216}, font: 1});`);
        }
        console.log('');
    }
    
    if (canSendMedia) {
        console.log('// 测试发送图片状态（需要先准备文件）:');
        console.log('// 1. 创建测试文件:');
        console.log(`const testCanvas = document.createElement('canvas');
testCanvas.width = 800;
testCanvas.height = 600;
const ctx = testCanvas.getContext('2d');
ctx.fillStyle = '#0275d8';
ctx.fillRect(0, 0, 800, 600);
ctx.fillStyle = '#ffffff';
ctx.font = '48px Arial';
ctx.fillText('Test Status - ' + new Date().toLocaleString(), 50, 300);
testCanvas.toBlob(blob => {
    WPP.status.sendImageStatus(blob, {caption: 'Test'}).then(() => {
        console.log('✅ 图片状态发送成功！');
    }).catch(err => {
        console.error('❌ 发送失败:', err);
    });
});`);
        console.log('');
    }
    
    console.log('═══════════════════════════════════════════════════════');
    
    // 返回结果对象供进一步分析
    return {
        passed: results.passed.length,
        warnings: results.warnings.length,
        failed: results.failed.length,
        canSendText,
        canSendMedia,
        details: results
    };
})();

