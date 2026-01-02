/**
 * Message Translator - Debug Tool
 * 调试工具：检查WhatsApp消息DOM结构
 */

(function() {
    'use strict';

    window.debugMessageStructure = function() {
        console.log('=== WhatsApp Message Structure Debug ===');
        
        // 查找所有可能的消息容器
        const selectors = [
            '[data-testid="msg-container"]',
            '[data-testid="conversation-msg"]',
            'div[class*="message"]',
            'div.message-in',
            'div.message-out',
            'span[class*="copyable-text"]',
            'div[role="row"]'
        ];

        selectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            console.log(`${selector}: 找到 ${elements.length} 个元素`);
            
            if (elements.length > 0) {
                console.log('第一个元素:', elements[0]);
                console.log('元素类名:', elements[0].className);
                console.log('元素结构:', elements[0].outerHTML.substring(0, 200));
            }
        });

        // 查找文本元素
        const textSelectors = [
            '[data-testid="msg-text"]',
            'span.selectable-text',
            'div.selectable-text',
            'span[class*="copyable-text"]',
            'div[dir="ltr"]',
            'div[dir="auto"]'
        ];

        console.log('\n--- 文本元素 ---');
        textSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            console.log(`${selector}: 找到 ${elements.length} 个元素`);
            
            if (elements.length > 0) {
                console.log('第一个文本:', elements[0].textContent.substring(0, 50));
            }
        });

        // 查找聊天面板
        const panelSelectors = [
            '[data-testid="conversation-panel-messages"]',
            '[data-testid="conversation-panel"]',
            'div[class*="conversation"]',
            'div#main'
        ];

        console.log('\n--- 聊天面板 ---');
        panelSelectors.forEach(selector => {
            const element = document.querySelector(selector);
            console.log(`${selector}: ${element ? '✅ 找到' : '❌ 未找到'}`);
        });

        console.log('\n=== Debug Complete ===');
    };

    // 自动运行
    setTimeout(() => {
        console.log('📊 运行消息结构调试工具...');
        window.debugMessageStructure();
    }, 2000);

    console.log('[MessageTranslatorDebug] 📦 Debug tool loaded');
    console.log('[MessageTranslatorDebug] 💡 Run window.debugMessageStructure() to debug');
})();
