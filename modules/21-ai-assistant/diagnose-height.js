/**
 * AI 助手高度诊断脚本
 * 
 * 使用方法：
 * 1. 打开 WhatsApp Web
 * 2. 打开 AI 助手模态框
 * 3. 按 F12 打开开发者工具
 * 4. 在控制台粘贴并运行此脚本
 */

(function diagnoseAIAssistantHeight() {
    console.log('%c🔍 AI 助手高度诊断工具', 'font-size: 20px; font-weight: bold; color: #075e54;');
    console.log('═'.repeat(60));
    
    // 1. 检查视口信息
    console.log('\n📐 视口信息:');
    console.log('─'.repeat(60));
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    console.log(`视口高度: ${vh}px`);
    console.log(`视口宽度: ${vw}px`);
    console.log(`设备像素比: ${window.devicePixelRatio}`);
    
    // 2. 计算推荐高度
    console.log('\n📊 推荐高度计算:');
    console.log('─'.repeat(60));
    const modalHeight = vh - 40;
    const cardHeight = vh - 280;
    const actualCardHeight = Math.min(Math.max(cardHeight, 500), 700);
    
    console.log(`模态框推荐高度: calc(100vh - 40px) = ${modalHeight}px`);
    console.log(`卡片计算高度: calc(100vh - 280px) = ${cardHeight}px`);
    console.log(`卡片实际高度: ${actualCardHeight}px (限制在 500-700px)`);
    
    // 3. 检查模态框元素
    console.log('\n🔎 检查 DOM 元素:');
    console.log('─'.repeat(60));
    
    const modal = document.getElementById('minha_ia');
    if (!modal) {
        console.error('❌ 未找到 AI 助手模态框 (#minha_ia)');
        console.log('💡 提示: 请先打开 AI 助手');
        return;
    }
    console.log('✅ 找到模态框元素');
    
    const modalDialog = modal.querySelector('.modal-dialog');
    const modalContent = modal.querySelector('.modal-content');
    const modalBody = modal.querySelector('.modal-body');
    
    if (modalDialog) {
        const rect = modalDialog.getBoundingClientRect();
        console.log(`模态框对话框尺寸: ${rect.width.toFixed(0)}px × ${rect.height.toFixed(0)}px`);
    }
    
    if (modalContent) {
        const rect = modalContent.getBoundingClientRect();
        console.log(`模态框内容尺寸: ${rect.width.toFixed(0)}px × ${rect.height.toFixed(0)}px`);
    }
    
    if (modalBody) {
        const rect = modalBody.getBoundingClientRect();
        const styles = window.getComputedStyle(modalBody);
        console.log(`模态框主体尺寸: ${rect.width.toFixed(0)}px × ${rect.height.toFixed(0)}px`);
        console.log(`模态框主体 max-height: ${styles.maxHeight}`);
        console.log(`模态框主体 overflow-y: ${styles.overflowY}`);
    }
    
    // 4. 检查卡片元素
    console.log('\n📦 检查卡片元素:');
    console.log('─'.repeat(60));
    
    const cards = document.querySelectorAll('#minha_ia #treinamento .card');
    if (cards.length === 0) {
        console.warn('⚠️ 未找到训练标签页卡片');
        console.log('💡 提示: 请切换到"训练"标签页');
    } else {
        cards.forEach((card, index) => {
            const rect = card.getBoundingClientRect();
            const styles = window.getComputedStyle(card);
            console.log(`\n卡片 ${index + 1}:`);
            console.log(`  实际尺寸: ${rect.width.toFixed(0)}px × ${rect.height.toFixed(0)}px`);
            console.log(`  CSS height: ${styles.height}`);
            console.log(`  CSS min-height: ${styles.minHeight}`);
            console.log(`  CSS max-height: ${styles.maxHeight}`);
            console.log(`  CSS overflow-y: ${styles.overflowY}`);
            
            // 检查是否有滚动条
            if (card.scrollHeight > card.clientHeight) {
                console.log(`  ✅ 有滚动条 (内容高度: ${card.scrollHeight}px)`);
            } else {
                console.log(`  ℹ️ 无滚动条 (内容高度: ${card.scrollHeight}px)`);
            }
        });
    }
    
    // 5. 检查聊天测试区域
    console.log('\n💬 检查聊天测试区域:');
    console.log('─'.repeat(60));
    
    const chatArea = document.getElementById('main');
    if (chatArea) {
        const rect = chatArea.getBoundingClientRect();
        const styles = window.getComputedStyle(chatArea);
        console.log(`聊天区域尺寸: ${rect.width.toFixed(0)}px × ${rect.height.toFixed(0)}px`);
        console.log(`CSS height: ${styles.height}`);
        console.log(`CSS display: ${styles.display}`);
        console.log(`CSS flex-direction: ${styles.flexDirection}`);
    } else {
        console.warn('⚠️ 未找到聊天测试区域 (#main)');
    }
    
    // 6. 问题诊断
    console.log('\n🔧 问题诊断:');
    console.log('─'.repeat(60));
    
    const issues = [];
    const suggestions = [];
    
    // 检查视口高度
    if (vh < 768) {
        issues.push('屏幕高度较小 (< 768px)');
        suggestions.push('建议使用更大的屏幕或调整浏览器窗口大小');
    }
    
    // 检查卡片高度
    if (actualCardHeight === 500) {
        issues.push('卡片高度达到最小值 (500px)');
        suggestions.push('当前屏幕高度较小，卡片已设置为最小高度');
    } else if (actualCardHeight === 700) {
        issues.push('卡片高度达到最大值 (700px)');
        suggestions.push('当前屏幕高度较大，卡片已限制为最大高度');
    }
    
    // 检查模态框
    if (modalBody) {
        const rect = modalBody.getBoundingClientRect();
        if (rect.height < 400) {
            issues.push('模态框主体高度过小 (< 400px)');
            suggestions.push('检查 CSS 中的 max-height 设置');
        }
    }
    
    // 检查卡片
    if (cards.length > 0) {
        cards.forEach((card, index) => {
            const rect = card.getBoundingClientRect();
            if (rect.height < 400) {
                issues.push(`卡片 ${index + 1} 高度过小 (< 400px)`);
                suggestions.push(`检查卡片 ${index + 1} 的 CSS 高度设置`);
            }
        });
    }
    
    if (issues.length === 0) {
        console.log('✅ 未发现明显问题');
    } else {
        console.log('⚠️ 发现以下问题:');
        issues.forEach((issue, index) => {
            console.log(`  ${index + 1}. ${issue}`);
        });
    }
    
    if (suggestions.length > 0) {
        console.log('\n💡 建议:');
        suggestions.forEach((suggestion, index) => {
            console.log(`  ${index + 1}. ${suggestion}`);
        });
    }
    
    // 7. 生成修复 CSS
    console.log('\n📋 推荐 CSS 配置:');
    console.log('─'.repeat(60));
    
    const css = `
/* 基于当前屏幕 (${vh}px × ${vw}px) 的推荐配置 */

#minha_ia .modal-dialog {
    max-width: 1400px;
    margin: 20px auto;
    max-height: calc(100vh - 40px); /* ${modalHeight}px */
}

#minha_ia .modal-content {
    max-height: calc(100vh - 40px);
}

#minha_ia .modal-body {
    max-height: calc(100vh - 40px);
    overflow-y: auto;
}

#minha_ia #treinamento .card {
    height: calc(100vh - 280px); /* ${cardHeight}px → ${actualCardHeight}px */
    min-height: 500px;
    max-height: 700px;
    overflow-y: auto;
}
`;
    
    console.log(css);
    
    // 8. 提供复制功能
    console.log('\n📌 快捷操作:');
    console.log('─'.repeat(60));
    console.log('复制 CSS 配置到剪贴板:');
    console.log('  copy(document.querySelector("#diagnose-css").textContent)');
    
    // 创建隐藏元素存储 CSS
    let cssElement = document.getElementById('diagnose-css');
    if (!cssElement) {
        cssElement = document.createElement('div');
        cssElement.id = 'diagnose-css';
        cssElement.style.display = 'none';
        document.body.appendChild(cssElement);
    }
    cssElement.textContent = css;
    
    // 9. 总结
    console.log('\n═'.repeat(60));
    console.log('%c✅ 诊断完成', 'font-size: 16px; font-weight: bold; color: #06d755;');
    console.log('═'.repeat(60));
    
    // 返回诊断结果
    return {
        viewport: { width: vw, height: vh },
        recommended: {
            modalHeight,
            cardHeight: actualCardHeight
        },
        issues,
        suggestions,
        css
    };
})();

