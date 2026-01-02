/**
 * 大图链接预览功能 - 基于验证成功的CSS解决方案
 * 这是从控制台测试中验证可行的解决方案
 */

// 添加到 injected-features.js 的 applyLargePreview 函数
applyLargePreview(enabled) {
    this.features.largePreview = enabled;
    
    if (enabled) {
        localStorage.setItem('linkpreviwhqenabled', 'true');
        localStorage.setItem('enableLargePreview', 'true');
        
        // 添加大图预览CSS样式
        this.addLargePreviewStyles();
        
        // 启动预览元素监听器
        this.setupPreviewObserver();
        
        // 处理现有预览元素
        this.processExistingPreviews();
        
        console.log('🖼️ 大图链接预览已启用 (CSS + Observer)');
    } else {
        localStorage.removeItem('linkpreviwhqenabled');
        localStorage.removeItem('enableLargePreview');
        
        // 移除CSS样式
        this.removeLargePreviewStyles();
        
        // 停止预览监听器
        this.stopPreviewObserver();
        
        console.log('🖼️ 大图链接预览已禁用');
    }
},

/**
 * 添加大图预览CSS样式
 */
addLargePreviewStyles() {
    if (document.getElementById('wupe-large-preview-styles')) return;
    
    const css = `
        /* WhatsApp链接预览大图模式 */
        [data-testid*="link-preview"],
        [data-testid*="preview"],
        .link-preview,
        ._ak8i,
        ._ak8l {
            max-width: 500px !important;
            max-height: 400px !important;
            width: auto !important;
            min-width: 300px !important;
        }
        
        /* 预览图片大图模式 */
        [data-testid*="link-preview"] img,
        [data-testid*="preview"] img,
        .link-preview img,
        ._ak8i img,
        ._ak8l img {
            max-width: 500px !important;
            max-height: 400px !important;
            width: auto !important;
            height: auto !important;
            object-fit: cover !important;
            border-radius: 8px !important;
        }
        
        /* YouTube等视频预览优化 */
        [data-testid*="link-preview"] [class*="video"],
        [data-testid*="preview"] [class*="video"] {
            width: 100% !important;
            max-width: 500px !important;
        }
        
        /* 预览容器调整 */
        [data-testid*="link-preview"] ._ak8k,
        ._ak8i ._ak8k {
            max-width: none !important;
            width: 100% !important;
            padding: 8px !important;
        }
        
        /* 预览标题和描述文本 */
        [data-testid*="link-preview"] [class*="text"],
        [data-testid*="preview"] [class*="text"] {
            max-width: 500px !important;
            white-space: normal !important;
        }
        
        /* 输入框中的预览 */
        [data-testid="conversation-compose-box-input"] + * [data-testid*="preview"],
        [role="textbox"] + * [data-testid*="preview"] {
            max-width: 450px !important;
            margin: 10px 0 !important;
        }
    `;
    
    const styleElement = document.createElement('style');
    styleElement.id = 'wupe-large-preview-styles';
    styleElement.textContent = css;
    document.head.appendChild(styleElement);
},

/**
 * 移除大图预览CSS样式
 */
removeLargePreviewStyles() {
    const styleElement = document.getElementById('wupe-large-preview-styles');
    if (styleElement) {
        styleElement.remove();
    }
},

/**
 * 设置预览元素监听器
 */
setupPreviewObserver() {
    if (this.observers.previewObserver) return;
    
    this.observers.previewObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.type === 'childList') {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        this.processPreviewElement(node);
                    }
                });
            }
        });
    });
    
    this.observers.previewObserver.observe(document.body, {
        childList: true,
        subtree: true
    });
},

/**
 * 停止预览监听器
 */
stopPreviewObserver() {
    if (this.observers.previewObserver) {
        this.observers.previewObserver.disconnect();
        this.observers.previewObserver = null;
    }
},

/**
 * 处理预览元素
 */
processPreviewElement(element) {
    if (!this.features.largePreview) return;
    
    const isPreview = element.getAttribute && (
        element.getAttribute('data-testid')?.includes('preview') ||
        element.className?.includes('preview') ||
        element.className?.includes('_ak8') ||
        element.matches('[data-testid*="link-preview"], .link-preview, ._ak8i, ._ak8l')
    );
    
    if (isPreview) {
        // 直接应用内联样式确保生效
        element.style.maxWidth = '500px';
        element.style.maxHeight = '400px';
        element.style.width = 'auto';
        element.style.minWidth = '300px';
        
        // 处理内部图片
        const images = element.querySelectorAll('img');
        images.forEach(img => {
            img.style.maxWidth = '500px';
            img.style.maxHeight = '400px';
            img.style.width = 'auto';
            img.style.height = 'auto';
            img.style.objectFit = 'cover';
            img.style.borderRadius = '8px';
        });
    }
},

/**
 * 处理现有预览元素
 */
processExistingPreviews() {
    const selectors = [
        '[data-testid*="link-preview"]',
        '[data-testid*="preview"]',
        '.link-preview',
        '._ak8i',
        '._ak8l'
    ];
    
    selectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
            this.processPreviewElement(element);
        });
    });
}
