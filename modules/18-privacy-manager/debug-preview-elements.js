// 调试脚本：检查WhatsApp链接预览元素的实际DOM结构
(function debugPreviewElements() {
    console.log('🔍 开始调试WhatsApp链接预览元素...');
    
    // 搜索所有可能的预览元素
    const possibleSelectors = [
        '[data-testid*="link-preview"]',
        '[data-testid*="preview"]',
        '[data-testid*="media"]',
        '[data-testid*="message"]',
        '.link-preview',
        '._ak8i',
        '._ak8l',
        '[role="img"]',
        'img[src*="youtube"]',
        'div[style*="background-image"]',
        '[data-testid="msg-container"] *',
        '[aria-label*="预览"]',
        '[aria-label*="Preview"]'
    ];
    
    console.log('📋 搜索预览元素...');
    
    possibleSelectors.forEach((selector, index) => {
        const elements = document.querySelectorAll(selector);
        if (elements.length > 0) {
            console.log(`✅ 找到 ${elements.length} 个元素匹配选择器: ${selector}`);
            
            elements.forEach((el, i) => {
                if (i < 3) { // 只显示前3个
                    console.log(`   元素 ${i + 1}:`, {
                        tagName: el.tagName,
                        className: el.className,
                        id: el.id,
                        testId: el.getAttribute('data-testid'),
                        ariaLabel: el.getAttribute('aria-label'),
                        style: el.style.cssText,
                        computedStyle: {
                            width: window.getComputedStyle(el).width,
                            height: window.getComputedStyle(el).height,
                            maxWidth: window.getComputedStyle(el).maxWidth,
                            maxHeight: window.getComputedStyle(el).maxHeight
                        },
                        innerHTML: el.innerHTML.substring(0, 200) + '...'
                    });
                    
                    // 检查父元素
                    let parent = el.parentElement;
                    let level = 1;
                    while (parent && level <= 3) {
                        console.log(`     父元素 ${level}:`, {
                            tagName: parent.tagName,
                            className: parent.className,
                            testId: parent.getAttribute('data-testid')
                        });
                        parent = parent.parentElement;
                        level++;
                    }
                }
            });
        }
    });
    
    // 特别检查聊天消息容器
    console.log('\n📱 检查聊天消息容器...');
    const chatContainers = [
        '[data-testid="conversation-panel-messages"]',
        '[data-testid="main"]',
        '[data-testid="msg-container"]'
    ];
    
    chatContainers.forEach(selector => {
        const container = document.querySelector(selector);
        if (container) {
            console.log(`✅ 找到聊天容器: ${selector}`);
            const allChildren = container.querySelectorAll('*');
            console.log(`   包含 ${allChildren.length} 个子元素`);
            
            // 搜索可能的预览相关元素
            const previewLike = container.querySelectorAll('*[class*="preview"], *[data-testid*="preview"], *[class*="media"], img, video');
            console.log(`   其中 ${previewLike.length} 个可能是预览元素`);
            
            previewLike.forEach((el, i) => {
                if (i < 5) {
                    console.log(`     预览候选 ${i + 1}:`, {
                        tag: el.tagName,
                        class: el.className,
                        testId: el.getAttribute('data-testid'),
                        src: el.src,
                        currentSize: {
                            width: el.offsetWidth,
                            height: el.offsetHeight
                        }
                    });
                }
            });
        } else {
            console.log(`❌ 未找到容器: ${selector}`);
        }
    });
    
    // 检查当前样式表
    console.log('\n🎨 检查当前样式表...');
    const styleElement = document.getElementById('wupe-large-preview-styles');
    if (styleElement) {
        console.log('✅ 找到大图预览样式表');
        console.log('样式内容:', styleElement.textContent.substring(0, 500) + '...');
    } else {
        console.log('❌ 未找到大图预览样式表');
    }
    
    // 实时监控新元素
    console.log('\n👁️ 开始实时监控新元素...');
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.type === 'childList') {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        const hasPreviewKeyword = node.outerHTML?.toLowerCase().includes('preview') || 
                                                node.className?.toLowerCase().includes('preview') ||
                                                node.getAttribute && node.getAttribute('data-testid')?.includes('preview');
                        
                        if (hasPreviewKeyword || node.tagName === 'IMG' || node.tagName === 'VIDEO') {
                            console.log('🆕 检测到新的预览相关元素:', {
                                tag: node.tagName,
                                class: node.className,
                                testId: node.getAttribute('data-testid'),
                                src: node.src,
                                parent: node.parentElement?.getAttribute('data-testid')
                            });
                        }
                    }
                });
            }
        });
    });
    
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
    
    console.log('✅ 调试脚本运行完成！请发送一个YouTube链接观察输出。');
    console.log('💡 调试完成后运行 observer.disconnect() 停止监控');
    
    // 暴露到全局以便手动停止
    window.previewDebugObserver = observer;
})();
