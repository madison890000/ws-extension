/**
 * Manual Test Tool for Message Translator
 * 手动测试工具
 */

(function() {
    'use strict';

    /**
     * 手动添加翻译按钮到所有消息
     */
    window.manualAddTranslateButtons = function() {
        console.log('🔧 [手动测试] 开始添加翻译按钮...');

        // 查找所有消息
        const messages = document.querySelectorAll('[data-id]');
        console.log(`找到 ${messages.length} 条消息`);

        let successCount = 0;
        let failCount = 0;

        messages.forEach((msg, index) => {
            try {
                // 检查是否已有翻译按钮
                if (msg.querySelector('.translate-button')) {
                    console.log(`消息 ${index + 1}: 已有翻译按钮，跳过`);
                    return;
                }

                // 查找文本
                const textElement = msg.querySelector('span.selectable-text') ||
                                  msg.querySelector('div.selectable-text') ||
                                  msg.querySelector('span[dir]') ||
                                  msg.querySelector('div[dir]');

                if (!textElement || !textElement.textContent.trim()) {
                    console.log(`消息 ${index + 1}: 没有文本内容，跳过`);
                    failCount++;
                    return;
                }

                console.log(`消息 ${index + 1}: 找到文本 "${textElement.textContent.substring(0, 20)}..."`);

                // 创建翻译按钮
                const button = document.createElement('button');
                button.className = 'translate-button';
                button.innerHTML = '🌐 译';
                button.title = '翻译此消息';
                button.style.cssText = `
                    position: absolute;
                    right: 8px;
                    top: 8px;
                    background: #667eea;
                    color: white;
                    border: none;
                    border-radius: 12px;
                    padding: 4px 8px;
                    font-size: 11px;
                    cursor: pointer;
                    z-index: 10;
                    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
                `;

                // 点击事件
                button.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    
                    const text = textElement.textContent.trim();
                    console.log('翻译文本:', text);
                    
                    button.innerHTML = '⏳';
                    button.disabled = true;
                    
                    try {
                        if (window.MessageTranslator) {
                            const result = await window.MessageTranslator.translateText(text);
                            alert(`原文：${text}\n\n译文：${result}`);
                        } else {
                            alert('翻译器未初始化');
                        }
                    } catch (error) {
                        alert('翻译失败: ' + error.message);
                    } finally {
                        button.innerHTML = '🌐 译';
                        button.disabled = false;
                    }
                });

                // 找到合适的父元素
                let targetParent = textElement.parentElement;
                const copyableText = msg.querySelector('[class*="copyable-text"]');
                if (copyableText) {
                    targetParent = copyableText;
                }

                // 设置相对定位
                targetParent.style.position = 'relative';
                targetParent.appendChild(button);

                console.log(`消息 ${index + 1}: ✅ 翻译按钮已添加`);
                successCount++;

            } catch (error) {
                console.error(`消息 ${index + 1}: ❌ 添加失败:`, error);
                failCount++;
            }
        });

        console.log(`\n📊 统计: 成功 ${successCount} 个，失败 ${failCount} 个，总计 ${messages.length} 个`);
        
        if (successCount > 0) {
            alert(`✅ 成功添加 ${successCount} 个翻译按钮！`);
        } else {
            alert(`❌ 未能添加任何翻译按钮。请检查控制台日志。`);
        }
    };

    /**
     * 测试翻译功能
     */
    window.testTranslate = async function(text = 'Hello World') {
        console.log('🧪 测试翻译功能...');
        
        if (!window.MessageTranslator) {
            console.error('❌ MessageTranslator 未加载');
            return;
        }

        try {
            console.log('输入文本:', text);
            const result = await window.MessageTranslator.translateText(text);
            console.log('翻译结果:', result);
            alert(`原文: ${text}\n译文: ${result}`);
        } catch (error) {
            console.error('翻译失败:', error);
            alert('翻译失败: ' + error.message);
        }
    };

    /**
     * 检查翻译器状态
     */
    window.checkTranslatorStatus = function() {
        console.log('=== 翻译器状态检查 ===');
        console.log('MessageTranslator:', typeof window.MessageTranslator);
        console.log('MessageTranslatorNative:', typeof window.MessageTranslatorNative);
        console.log('MessageTranslatorUI:', typeof window.MessageTranslatorUI);
        console.log('MessageTranslatorModule:', typeof window.MessageTranslatorModule);
        
        if (window.MessageTranslatorNative) {
            console.log('Native已初始化:', window.MessageTranslatorNative.initialized);
        }
        
        if (window.MessageTranslatorModule) {
            console.log('Module已初始化:', window.MessageTranslatorModule.isInitialized);
        }
        
        if (window.MessageTranslator) {
            console.log('当前API:', window.MessageTranslator.currentApi);
            console.log('目标语言:', window.MessageTranslator.targetLanguage);
            console.log('缓存大小:', window.MessageTranslator.translationCache?.size);
        }
        
        // 检查DOM
        console.log('\n--- DOM状态 ---');
        const messages = document.querySelectorAll('.message-in, .message-out');
        console.log('消息数量:', messages.length);
        
        const buttons = document.querySelectorAll('.whatsup-translate-btn');
        console.log('翻译按钮:', buttons.length);
        
        console.log('=== 检查完成 ===');
    };

    console.log('[ManualTest] 📦 Manual test tool loaded');
    console.log('[ManualTest] 💡 可用命令:');
    console.log('  - window.manualAddTranslateButtons() // 手动添加翻译按钮');
    console.log('  - window.testTranslate("text")       // 测试翻译');
    console.log('  - window.checkTranslatorStatus()     // 检查状态');
    console.log('  - window.debugMessageStructure()     // 调试消息结构');
})();
