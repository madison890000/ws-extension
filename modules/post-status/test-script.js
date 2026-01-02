/**
 * 发布状态功能 - 一键检查脚本
 * 
 * 使用方法：
 * 1. 打开 WhatsApp Web (web.whatsapp.com)
 * 2. 打开 Chrome DevTools (F12)
 * 3. 切换到 Console 标签
 * 4. 复制整个脚本并粘贴到控制台
 * 5. 按 Enter 运行
 */

(function() {
    'use strict';
    
    console.clear();
    console.log('%c🔍 发布状态功能 - 完整检查', 'font-size: 20px; font-weight: bold; color: #667eea;');
    console.log('%c='.repeat(60), 'color: #667eea;');
    console.log('');
    
    const results = {
        total: 0,
        passed: 0,
        failed: 0,
        warnings: 0
    };
    
    function check(category, name, condition, required = true) {
        results.total++;
        const status = condition ? '✅' : (required ? '❌' : '⚠️ ');
        const message = `${status} ${name}`;
        
        if (condition) {
            results.passed++;
            console.log(`%c${message}`, 'color: #06d755;');
        } else if (required) {
            results.failed++;
            console.log(`%c${message}`, 'color: #f07178; font-weight: bold;');
        } else {
            results.warnings++;
            console.log(`%c${message}`, 'color: #ffb86c;');
        }
        
        return condition;
    }
    
    // ====================================
    // 1. 库文件检查
    // ====================================
    console.log('\n%c📚 1. 第三方库加载状态', 'font-size: 16px; font-weight: bold; color: #7289da;');
    console.log('-'.repeat(60));
    
    check('库', 'jQuery ($)', typeof $ !== 'undefined');
    check('库', 'Alertify', typeof alertify !== 'undefined');
    check('库', 'Toastr', typeof toastr !== 'undefined');
    check('库', 'Dropzone', typeof Dropzone !== 'undefined');
    check('库', 'Flatpickr', typeof flatpickr !== 'undefined');
    check('库', 'Selectize', typeof $.fn?.selectize !== 'undefined');
    check('库', 'SweetAlert2', typeof Swal !== 'undefined', false);
    
    // ====================================
    // 2. WUPE API检查
    // ====================================
    console.log('\n%c🔌 2. WUPE API 可用性', 'font-size: 16px; font-weight: bold; color: #7289da;');
    console.log('-'.repeat(60));
    
    const hasWUPE = check('API', 'WUPE 对象', typeof WUPE !== 'undefined', false);
    
    if (hasWUPE) {
        check('API', 'WUPE.status', typeof WUPE.status !== 'undefined', false);
        check('API', 'WUPE.status.sendSt()', typeof WUPE.status?.sendSt === 'function', false);
        check('API', 'WUPE.chat', typeof WUPE.chat !== 'undefined', false);
        check('API', 'WUPE.chat.sfm()', typeof WUPE.chat?.sfm === 'function', false);
        check('API', 'WUPE.chat.stm()', typeof WUPE.chat?.stm === 'function', false);
        check('API', 'WUPE.wa', typeof WUPE.wa !== 'undefined', false);
        check('API', 'WUPE.wa.allGroups()', typeof WUPE.wa?.allGroups === 'function', false);
        
        // 显示WUPE模式
        if (WUPE._mode) {
            console.log(`  ℹ️  WUPE 模式: %c${WUPE._mode}`, 'color: #c792ea; font-weight: bold;');
        }
    } else {
        console.log('%c  ⚠️  WUPE对象未加载，可能WhatsApp Web还在初始化中', 'color: #ffb86c;');
        console.log('  💡 建议：等待几秒后重新运行此脚本');
        results.warnings += 6;
        results.total += 6;
    }
    
    // ====================================
    // 3. 模块状态检查
    // ====================================
    console.log('\n%c📦 3. 模块初始化状态', 'font-size: 16px; font-weight: bold; color: #7289da;');
    console.log('-'.repeat(60));
    
    check('模块', 'PostStatusModule', typeof window.postStatusModule !== 'undefined');
    check('模块', 'PostStatusUI', typeof window.postStatusUI !== 'undefined');
    check('模块', 'PostStatusCore', typeof window.postStatusCore !== 'undefined');
    check('模块', 'PostStatus (全局API)', typeof window.PostStatus !== 'undefined');
    check('模块', 'getPostStatusText()', typeof window.getPostStatusText === 'function');
    
    // 显示模块详细状态
    if (window.postStatusModule) {
        const status = window.postStatusModule.getStatus();
        console.log('  ℹ️  模块详细状态:');
        console.log('    - 已初始化:', status.initialized ? '✅' : '❌');
        console.log('    - 已就绪:', status.ready ? '✅' : '❌');
        console.log('    - WhatsApp就绪:', status.whatsappReady ? '✅' : '❌');
        console.log('    - WUPE模式:', status.wupeMode || '未知');
        if (status.error) {
            console.log('    - 错误:', status.error);
        }
    }
    
    // ====================================
    // 4. UI组件检查（需要打开对话框）
    // ====================================
    console.log('\n%c🎨 4. UI组件实例', 'font-size: 16px; font-weight: bold; color: #7289da;');
    console.log('-'.repeat(60));
    
    if (window.postStatusUI) {
        check('组件', 'postStatusUI.isInitialized', window.postStatusUI.isInitialized);
        check('组件', 'postStatusUI.dropzone', window.postStatusUI.dropzone !== null, false);
        check('组件', 'postStatusUI.datePicker', window.postStatusUI.datePicker !== null, false);
        check('组件', 'postStatusUI.groupSelector', window.postStatusUI.groupSelector !== null, false);
        
        console.log('  💡 提示：打开对话框后，dropzone/datePicker/groupSelector 才会被初始化');
    }
    
    // ====================================
    // 5. DOM元素检查
    // ====================================
    console.log('\n%c🖼️  5. DOM元素 (需要先打开对话框)', 'font-size: 16px; font-weight: bold; color: #7289da;');
    console.log('-'.repeat(60));
    
    const elements = [
        'textostatus',
        'example-color-input',
        'tipofonte',
        'settings-checkmsgprog',
        'settings-checkmentiongroup',
        'selectmencionagrupos',
        'multiple-datepicker'
    ];
    
    let foundElements = 0;
    elements.forEach(id => {
        const exists = document.getElementById(id) !== null;
        if (exists) foundElements++;
    });
    
    if (foundElements === 0) {
        console.log('  📭 未找到UI元素（对话框未打开）');
        console.log('  💡 测试方法：运行 window.PostStatus.show() 打开对话框');
    } else {
        console.log(`  ✅ 找到 ${foundElements}/${elements.length} 个元素`);
        elements.forEach(id => {
            const exists = document.getElementById(id) !== null;
            console.log(`    ${exists ? '✅' : '❌'} ${id}`);
        });
    }
    
    // ====================================
    // 6. localStorage数据
    // ====================================
    console.log('\n%c💾 6. 本地存储数据', 'font-size: 16px; font-weight: bold; color: #7289da;');
    console.log('-'.repeat(60));
    
    // 查找定时任务
    let scheduledTasks = [];
    for (let key in localStorage) {
        if (key.includes('status_agendado_')) {
            try {
                const data = JSON.parse(localStorage.getItem(key));
                scheduledTasks.push({key, data});
            } catch (e) {}
        }
    }
    
    if (scheduledTasks.length > 0) {
        console.log(`  📅 定时任务数量: ${scheduledTasks.length}`);
        scheduledTasks.forEach(({key, data}) => {
            const scheduledTime = new Date(data.scheduledTime);
            const now = new Date();
            const diff = scheduledTime - now;
            const isPast = diff <= 0;
            
            console.log(`    ${isPast ? '⏰' : '⏳'} ${key}`);
            console.log(`       时间: ${scheduledTime.toLocaleString()}`);
            console.log(`       内容: ${data.text || (data.files?.length + ' files')}`);
            console.log(`       状态: ${isPast ? '应该已执行' : `${Math.floor(diff/1000)}秒后执行`}`);
        });
    } else {
        console.log('  📭 暂无定时任务');
    }
    
    // 群组提及
    const statusMarcados = localStorage.getItem('status_marcados');
    if (statusMarcados) {
        console.log('  📌 群组提及:', JSON.parse(statusMarcados));
    } else {
        console.log('  📌 群组提及: 无');
    }
    
    // ====================================
    // 7. 功能快捷测试
    // ====================================
    console.log('\n%c🎮 7. 快捷测试命令', 'font-size: 16px; font-weight: bold; color: #7289da;');
    console.log('-'.repeat(60));
    console.log('');
    console.log('  打开对话框:');
    console.log('    %cwindow.PostStatus.show()', 'background: #2a2f39; color: #c792ea; padding: 2px 6px; border-radius: 3px;');
    console.log('');
    console.log('  检查模块状态:');
    console.log('    %cwindow.postStatusModule.getStatus()', 'background: #2a2f39; color: #c792ea; padding: 2px 6px; border-radius: 3px;');
    console.log('');
    console.log('  手动触发定时任务检查:');
    console.log('    %cwindow.postStatusCore.checkScheduledStatuses()', 'background: #2a2f39; color: #c792ea; padding: 2px 6px; border-radius: 3px;');
    console.log('');
    console.log('  测试文本状态API:');
    console.log('    %cWUPE.status.sendSt({color: {r:255,g:0,b:0}, font:0, text:"API测试"})', 'background: #2a2f39; color: #c792ea; padding: 2px 6px; border-radius: 3px;');
    console.log('');
    console.log('  查看群组列表:');
    console.log('    %cWUPE.wa.allGroups()', 'background: #2a2f39; color: #c792ea; padding: 2px 6px; border-radius: 3px;');
    console.log('');
    
    // ====================================
    // 8. 总结和建议
    // ====================================
    console.log('\n%c' + '='.repeat(60), 'color: #667eea;');
    console.log('%c📊 检查总结', 'font-size: 18px; font-weight: bold; color: #667eea;');
    console.log('%c' + '='.repeat(60), 'color: #667eea;');
    console.log('');
    console.log(`  ✅ 通过: %c${results.passed}`, 'color: #06d755; font-weight: bold;');
    console.log(`  ⚠️  警告: %c${results.warnings}`, 'color: #ffb86c; font-weight: bold;');
    console.log(`  ❌ 失败: %c${results.failed}`, 'color: #f07178; font-weight: bold;');
    console.log(`  📊 总计: ${results.total}`);
    console.log('');
    
    // 给出建议
    if (results.failed === 0 && results.warnings === 0) {
        console.log('%c🎉 太棒了！所有检查都通过了！', 'font-size: 16px; color: #06d755; font-weight: bold;');
        console.log('');
        console.log('%c✨ 你可以开始测试功能了：', 'color: #7289da; font-weight: bold;');
        console.log('  1️⃣  运行: window.PostStatus.show()');
        console.log('  2️⃣  输入文本或上传图片');
        console.log('  3️⃣  点击发送按钮');
        console.log('  4️⃣  查看控制台日志和手机WhatsApp');
    } else if (results.failed === 0) {
        console.log('%c⚠️  基本功能正常，但有一些警告', 'font-size: 16px; color: #ffb86c; font-weight: bold;');
        console.log('');
        console.log('%c可能的原因：', 'color: #ffb86c; font-weight: bold;');
        console.log('  • WUPE API 可能还没完全加载（等待几秒）');
        console.log('  • WhatsApp Web 还在初始化中');
        console.log('  • 某些可选功能未启用');
        console.log('');
        console.log('%c建议操作：', 'color: #7289da; font-weight: bold;');
        console.log('  1. 等待 10-20 秒');
        console.log('  2. 重新运行此脚本');
        console.log('  3. 如果WUPE API仍不可用，尝试刷新页面');
    } else {
        console.log('%c❌ 检测到严重问题！', 'font-size: 16px; color: #f07178; font-weight: bold;');
        console.log('');
        console.log('%c必须操作：', 'color: #f07178; font-weight: bold;');
        console.log('  1. 打开 chrome://extensions/');
        console.log('  2. 找到 WhatsUp+ 扩展');
        console.log('  3. 点击刷新按钮 🔄');
        console.log('  4. 刷新 WhatsApp Web 页面');
        console.log('  5. 重新运行此脚本');
    }
    
    console.log('');
    console.log('%c' + '='.repeat(60), 'color: #667eea;');
    
    // 返回详细结果供进一步分析
    return {
        summary: results,
        wupeAvailable: hasWUPE,
        wupeStatus: hasWUPE ? {
            mode: WUPE._mode,
            hasStatus: !!WUPE.status,
            hasChat: !!WUPE.chat,
            hasWa: !!WUPE.wa
        } : null,
        moduleStatus: window.postStatusModule?.getStatus() || null
    };
})();

