/**
 * 发送自动消息功能修复
 * 确保菜单点击事件正常触发
 */

(function autoMessageFix() {
    console.log('🔧 [自动消息修复] 开始修复发送自动消息功能...');
    
    /**
     * 修复菜单点击事件
     */
    function fixAutoMessageClick() {
        // 查找自动消息菜单项
        const autoMessageMenuItem = document.getElementById('cria-msgauto');
        
        if (autoMessageMenuItem) {
            console.log('🔧 [自动消息修复] 找到自动消息菜单项，修复点击事件');
            
            // 移除现有的事件监听器
            const newMenuItem = autoMessageMenuItem.cloneNode(true);
            autoMessageMenuItem.parentNode.replaceChild(newMenuItem, autoMessageMenuItem);
            
            // 添加新的点击事件
            newMenuItem.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                console.log('🔧 [自动消息修复] 自动消息菜单被点击');
                handleAutoMessageClick();
            });
            
            return true;
        }
        
        return false;
    }
    
    /**
     * 处理自动消息点击
     */
    async function handleAutoMessageClick() {
        try {
            console.log('🔧 [自动消息修复] 处理自动消息点击事件');
            
            // 检查许可证（如果存在）
            if (window.LicenseManager) {
                console.log('🔧 [自动消息修复] 检查许可证...');
                const access = await window.LicenseManager.checkFeatureAccess('auto-message');
                if (!access.allowed) {
                    console.log('🔧 [自动消息修复] 许可证检查失败:', access.message);
                    if (window.toastr) {
                        window.toastr.error(access.message);
                    }
                    return;
                }
            }
            
            // 尝试启动消息群发功能
            if (window.MessageBroadcastUI && typeof window.MessageBroadcastUI.show === 'function') {
                console.log('🔧 [自动消息修复] 启动MessageBroadcastUI');
                window.MessageBroadcastUI.show();
            } else if (window.MessageBroadcast && typeof window.MessageBroadcast.show === 'function') {
                console.log('🔧 [自动消息修复] 启动MessageBroadcast（备用）');
                window.MessageBroadcast.show();
            } else {
                console.error('🔧 [自动消息修复] 消息群发功能未找到');
                
                // 显示可用的相关对象
                const messageObjects = Object.keys(window).filter(key => 
                    key.toLowerCase().includes('message') || 
                    key.toLowerCase().includes('broadcast')
                );
                console.log('🔧 [自动消息修复] 可用的消息相关对象:', messageObjects);
                
                // 尝试手动加载模块
                await tryLoadMessageBroadcastModule();
            }
            
        } catch (error) {
            console.error('🔧 [自动消息修复] 处理点击事件时出错:', error);
            if (window.toastr) {
                window.toastr.error('启动消息群发功能失败');
            }
        }
    }
    
    /**
     * 尝试手动加载消息群发模块
     */
    async function tryLoadMessageBroadcastModule() {
        try {
            console.log('🔧 [自动消息修复] 尝试手动加载消息群发模块...');
            
            // 检查是否有模块加载器
            if (window.ModuleLoader && typeof window.ModuleLoader.loadModule === 'function') {
                await window.ModuleLoader.loadModule('01-message-broadcast');
                
                // 等待模块初始化
                setTimeout(() => {
                    if (window.MessageBroadcastUI) {
                        console.log('🔧 [自动消息修复] 模块加载成功，启动UI');
                        window.MessageBroadcastUI.show();
                    }
                }, 1000);
            } else {
                // 直接尝试加载脚本
                const script = document.createElement('script');
                script.src = chrome.runtime.getURL('modules/01-message-broadcast/ui.js');
                script.onload = function() {
                    console.log('🔧 [自动消息修复] UI脚本加载完成');
                    setTimeout(() => {
                        if (window.MessageBroadcastUI) {
                            window.MessageBroadcastUI.show();
                        }
                    }, 500);
                };
                document.head.appendChild(script);
            }
            
        } catch (error) {
            console.error('🔧 [自动消息修复] 手动加载模块失败:', error);
            if (window.toastr) {
                window.toastr.error('消息群发模块加载失败，请刷新页面');
            }
        }
    }
    
    /**
     * 监听菜单创建
     */
    function watchForMenuCreation() {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        // 检查是否是自动消息菜单项
                        if (node.id === 'cria-msgauto') {
                            console.log('🔧 [自动消息修复] 检测到新的自动消息菜单项');
                            setTimeout(() => fixAutoMessageClick(), 100);
                        }
                        
                        // 检查子节点
                        const autoMenuItem = node.querySelector && node.querySelector('#cria-msgauto');
                        if (autoMenuItem) {
                            console.log('🔧 [自动消息修复] 检测到包含自动消息菜单项的元素');
                            setTimeout(() => fixAutoMessageClick(), 100);
                        }
                    }
                });
            });
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
        
        console.log('👁️ [自动消息修复] 开始监听菜单创建');
    }
    
    /**
     * 增强主扩展的handleAutoMessage方法
     */
    function enhanceMainExtensionMethod() {
        // 检查主扩展对象
        const mainExtensions = [
            'WhatsUpMainExtension',
            'MainExtension', 
            'window.WhatsUpExtension'
        ];
        
        for (const extName of mainExtensions) {
            const ext = extName.startsWith('window.') ? 
                eval(extName) : window[extName];
                
            if (ext && ext.handleAutoMessage) {
                console.log(`🔧 [自动消息修复] 增强 ${extName}.handleAutoMessage`);
                
                const originalMethod = ext.handleAutoMessage;
                ext.handleAutoMessage = async function() {
                    console.log(`🔧 [自动消息修复] ${extName}.handleAutoMessage 被调用`);
                    
                    try {
                        // 先尝试我们的修复方法
                        await handleAutoMessageClick();
                    } catch (error) {
                        console.log(`🔧 [自动消息修复] 修复方法失败，使用原始方法`);
                        // 如果失败，使用原始方法
                        return originalMethod.call(this);
                    }
                };
                
                break;
            }
        }
    }
    
    /**
     * 手动修复函数
     */
    window.fixAutoMessageFunction = function() {
        console.log('🔧 [手动修复] 修复发送自动消息功能');
        fixAutoMessageClick();
        enhanceMainExtensionMethod();
        
        // 测试功能
        const menuItem = document.getElementById('cria-msgauto');
        if (menuItem) {
            console.log('🔧 [手动修复] 菜单项存在，触发点击测试');
            menuItem.click();
        } else {
            console.log('🔧 [手动修复] 菜单项不存在');
        }
    };
    
    /**
     * 诊断函数
     */
    window.diagnoseAutoMessage = function() {
        console.log('🔍 [诊断] 开始诊断发送自动消息功能');
        
        // 检查菜单项
        const menuItem = document.getElementById('cria-msgauto');
        console.log('🔍 [诊断] 菜单项存在:', !!menuItem);
        
        // 检查相关对象
        const objects = [
            'MessageBroadcastUI',
            'MessageBroadcast', 
            'WhatsUpMainExtension',
            'LicenseManager'
        ];
        
        objects.forEach(obj => {
            console.log(`🔍 [诊断] ${obj}:`, !!window[obj]);
            if (window[obj] && window[obj].show) {
                console.log(`🔍 [诊断] ${obj}.show:`, typeof window[obj].show);
            }
        });
        
        // 检查事件监听器
        if (menuItem) {
            console.log('🔍 [诊断] 菜单项事件监听器数量:', 
                getEventListeners ? getEventListeners(menuItem) : '无法检测');
        }
    };
    
    /**
     * 初始化修复
     */
    function init() {
        // 修复现有菜单
        setTimeout(() => {
            fixAutoMessageClick();
        }, 500);
        
        // 监听新菜单创建
        watchForMenuCreation();
        
        // 增强主扩展方法
        setTimeout(() => {
            enhanceMainExtensionMethod();
        }, 1000);
        
        setTimeout(() => {
            enhanceMainExtensionMethod();
        }, 3000);
        
        console.log('✅ [自动消息修复] 初始化完成');
    }
    
    // 立即初始化
    init();
    
    console.log('✅ [自动消息修复] 发送自动消息修复脚本已加载');
    console.log('💡 [使用说明] 手动修复: window.fixAutoMessageFunction()');
    console.log('💡 [使用说明] 诊断功能: window.diagnoseAutoMessage()');
})();
