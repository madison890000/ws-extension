/**
 * 状态发布功能样式修复脚本
 * 修复状态发布界面的样式显示问题
 */

(function postStatusStyleFix() {
    console.log('🎨 [样式修复] 开始修复状态发布功能样式...');
    
    /**
     * 注入修复样式
     */
    function injectFixStyles() {
        // 检查是否已经注入过样式
        if (document.getElementById('post-status-style-fix')) {
            return;
        }
        
        const style = document.createElement('style');
        style.id = 'post-status-style-fix';
        style.textContent = `
            /* 状态发布功能按钮区域修复 */
            .post-status-tabs-container {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                border-radius: 12px;
                padding: 15px;
                margin: 15px;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
            }
            
            .post-status-tabs {
                display: flex;
                gap: 10px;
                flex-wrap: wrap;
                justify-content: center;
            }
            
            .post-status-tab {
                background: rgba(255, 255, 255, 0.15);
                border: 1px solid rgba(255, 255, 255, 0.2);
                border-radius: 8px;
                color: white;
                padding: 10px 15px;
                font-size: 13px;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.3s ease;
                display: flex;
                align-items: center;
                gap: 6px;
                min-width: 120px;
                justify-content: center;
                text-decoration: none;
                position: relative;
                backdrop-filter: blur(10px);
            }
            
            .post-status-tab:hover {
                background: rgba(255, 255, 255, 0.25);
                transform: translateY(-2px);
                box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
                color: white;
                text-decoration: none;
            }
            
            .post-status-tab.active {
                background: rgba(255, 255, 255, 0.9);
                color: #667eea;
                font-weight: 600;
            }
            
            .post-status-tab i {
                font-size: 16px;
            }
            
            .post-status-tab-badge {
                background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
                color: white;
                font-size: 10px;
                padding: 2px 6px;
                border-radius: 10px;
                margin-left: 5px;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }
            
            /* 统计卡片样式修复 */
            .post-status-stats-row {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 15px;
                margin: 20px 15px;
            }
            
            .post-status-stat-card {
                background: white;
                border: 1px solid #e2e8f0;
                border-radius: 12px;
                padding: 20px;
                transition: all 0.3s ease;
                position: relative;
                overflow: hidden;
                box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
            }
            
            .post-status-stat-card:hover {
                transform: translateY(-3px);
                box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
                border-color: #cbd5e1;
            }
            
            .post-status-stat-content {
                display: flex;
                align-items: flex-start;
                gap: 15px;
                position: relative;
                z-index: 1;
            }
            
            .post-status-stat-icon {
                width: 48px;
                height: 48px;
                border-radius: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
            }
            
            .post-status-stat-icon i {
                font-size: 22px;
                color: white;
            }
            
            .post-status-stat-icon.primary {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            }
            
            .post-status-stat-icon.info {
                background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
            }
            
            .post-status-stat-icon.success {
                background: linear-gradient(135deg, #10b981 0%, #059669 100%);
            }
            
            .post-status-stat-icon.warning {
                background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
            }
            
            .post-status-stat-details {
                flex: 1;
                min-width: 0;
            }
            
            .post-status-stat-label {
                font-size: 11px;
                color: #64748b;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                margin-bottom: 6px;
            }
            
            .post-status-stat-value {
                font-size: 28px;
                color: #1e293b;
                font-weight: 700;
                letter-spacing: -0.5px;
                line-height: 1.2;
                margin-bottom: 6px;
            }
            
            .post-status-stat-sub {
                display: flex;
                align-items: center;
                gap: 4px;
                font-size: 12px;
                color: #64748b;
            }
            
            .post-status-stat-sub i {
                font-size: 14px;
                color: #10b981;
            }
            
            /* 响应式设计 */
            @media (max-width: 768px) {
                .post-status-tabs {
                    flex-direction: column;
                }
                
                .post-status-tab {
                    min-width: auto;
                    width: 100%;
                }
                
                .post-status-stats-row {
                    grid-template-columns: repeat(2, 1fr);
                    gap: 10px;
                    margin: 15px 10px;
                }
                
                .post-status-stat-card {
                    padding: 15px;
                }
                
                .post-status-stat-value {
                    font-size: 24px;
                }
                
                .post-status-stat-icon {
                    width: 40px;
                    height: 40px;
                }
                
                .post-status-stat-icon i {
                    font-size: 18px;
                }
            }
            
            @media (max-width: 480px) {
                .post-status-stats-row {
                    grid-template-columns: 1fr;
                }
            }
            
            /* 修复可能的样式冲突 */
            .post-status-tabs-container * {
                box-sizing: border-box;
            }
            
            /* 确保按钮文字可见 */
            .post-status-tab span {
                color: inherit;
                font-weight: inherit;
            }
            
            /* 修复可能的z-index问题 */
            .post-status-tabs-container {
                position: relative;
                z-index: 10;
            }
        `;
        
        document.head.appendChild(style);
        console.log('✅ [样式修复] 状态发布样式已注入');
    }
    
    /**
     * 修复现有元素的样式
     */
    function fixExistingElements() {
        // 查找状态发布相关的元素
        const tabsContainer = document.querySelector('.post-status-tabs-container');
        const tabs = document.querySelectorAll('.post-status-tab');
        const statsCards = document.querySelectorAll('.post-status-stat-card');
        
        if (tabsContainer) {
            console.log('🔧 [样式修复] 修复标签页容器样式');
            tabsContainer.style.cssText = `
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
                border-radius: 12px !important;
                padding: 15px !important;
                margin: 15px !important;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1) !important;
            `;
        }
        
        tabs.forEach((tab, index) => {
            console.log(`🔧 [样式修复] 修复标签页 ${index + 1} 样式`);
            tab.style.cssText = `
                background: rgba(255, 255, 255, 0.15) !important;
                border: 1px solid rgba(255, 255, 255, 0.2) !important;
                border-radius: 8px !important;
                color: white !important;
                padding: 10px 15px !important;
                font-size: 13px !important;
                font-weight: 500 !important;
                cursor: pointer !important;
                transition: all 0.3s ease !important;
                display: flex !important;
                align-items: center !important;
                gap: 6px !important;
                min-width: 120px !important;
                justify-content: center !important;
                text-decoration: none !important;
                backdrop-filter: blur(10px) !important;
            `;
            
            // 添加悬停效果
            tab.addEventListener('mouseenter', function() {
                this.style.background = 'rgba(255, 255, 255, 0.25) !important';
                this.style.transform = 'translateY(-2px)';
                this.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.2)';
            });
            
            tab.addEventListener('mouseleave', function() {
                if (!this.classList.contains('active')) {
                    this.style.background = 'rgba(255, 255, 255, 0.15) !important';
                    this.style.transform = 'translateY(0)';
                    this.style.boxShadow = 'none';
                }
            });
            
            // 激活状态样式
            if (tab.classList.contains('active')) {
                tab.style.background = 'rgba(255, 255, 255, 0.9) !important';
                tab.style.color = '#667eea !important';
                tab.style.fontWeight = '600 !important';
            }
        });
        
        statsCards.forEach((card, index) => {
            console.log(`🔧 [样式修复] 修复统计卡片 ${index + 1} 样式`);
            card.style.cssText = `
                background: white !important;
                border: 1px solid #e2e8f0 !important;
                border-radius: 12px !important;
                padding: 20px !important;
                transition: all 0.3s ease !important;
                position: relative !important;
                overflow: hidden !important;
                box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05) !important;
            `;
        });
    }
    
    /**
     * 监听DOM变化，自动修复新添加的元素
     */
    function setupMutationObserver() {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        // 检查是否是状态发布相关元素
                        if (node.classList && (
                            node.classList.contains('post-status-tabs-container') ||
                            node.classList.contains('post-status-tab') ||
                            node.classList.contains('post-status-stat-card') ||
                            node.querySelector && (
                                node.querySelector('.post-status-tabs-container') ||
                                node.querySelector('.post-status-tab') ||
                                node.querySelector('.post-status-stat-card')
                            )
                        )) {
                            console.log('🔍 [样式修复] 检测到新的状态发布元素');
                            setTimeout(fixExistingElements, 100);
                        }
                    }
                });
            });
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
        
        console.log('👁️ [样式修复] DOM变化监听已启动');
    }
    
    /**
     * 手动修复函数
     */
    window.fixPostStatusStyles = function() {
        console.log('🔧 [手动修复] 开始手动修复状态发布样式');
        injectFixStyles();
        setTimeout(fixExistingElements, 100);
    };
    
    // 立即执行修复
    injectFixStyles();
    
    // 延迟修复现有元素
    setTimeout(fixExistingElements, 500);
    setTimeout(fixExistingElements, 1500);
    setTimeout(fixExistingElements, 3000);
    
    // 设置DOM监听
    setupMutationObserver();
    
    console.log('✅ [样式修复] 状态发布样式修复脚本已加载');
    console.log('💡 [使用说明] 如果样式仍有问题，请运行: window.fixPostStatusStyles()');
})();
