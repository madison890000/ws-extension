/**
 * WA-JS Simple Loader - 简化版WA-JS加载器
 * 直接在页面上下文中加载 wppconnect-wa.js
 * 
 * 版本: 1.0.0
 */

(function() {
    'use strict';
    
    console.log('[WA-JS-SimpleLoader] 🚀 启动简化加载器');
    
    // 检查是否已经加载
    if (window.WPP && window.WPP.isReady) {
        console.log('[WA-JS-SimpleLoader] ✅ WPP 已经加载并就绪');
        return;
    }
    
    if (window.__WA_JS_SIMPLE_LOADER_STARTED__) {
        console.log('[WA-JS-SimpleLoader] ⚠️ 加载器已经启动，避免重复加载');
        return;
    }
    
    window.__WA_JS_SIMPLE_LOADER_STARTED__ = true;
    
    // 配置
    const CONFIG = {
        SCRIPT_PATH: 'js/public/wppconnect-wa.js',
        MAX_WAIT_TIME: 60000,  // 增加到60秒
        CHECK_INTERVAL: 500     // 每500ms检查一次
    };
    
    // 获取扩展ID
    function getExtensionId() {
        // 方法1: 从当前脚本获取
        if (document.currentScript && document.currentScript.src) {
            const match = document.currentScript.src.match(/chrome-extension:\/\/([^\/]+)/);
            if (match) return match[1];
        }
        
        // 方法2: 从已有的扩展脚本中查找
        const scripts = Array.from(document.scripts);
        for (const script of scripts) {
            if (script.src && script.src.includes('chrome-extension://')) {
                const match = script.src.match(/chrome-extension:\/\/([^\/]+)/);
                if (match) return match[1];
            }
        }
        
        return null;
    }
    
    const EXTENSION_ID = getExtensionId();
    
    if (!EXTENSION_ID) {
        console.error('[WA-JS-SimpleLoader] ❌ 无法获取扩展ID');
        return;
    }
    
    console.log('[WA-JS-SimpleLoader] 📌 扩展ID:', EXTENSION_ID);
    
    // 加载 WA-JS
    function loadWAJS() {
        return new Promise((resolve, reject) => {
            // 检查脚本是否已存在
            if (document.querySelector('script[src*="wppconnect-wa.js"]')) {
                console.log('[WA-JS-SimpleLoader] 脚本标签已存在');
                resolve();
                return;
            }
            
            console.log('[WA-JS-SimpleLoader] 📦 注入 wppconnect-wa.js...');
            
            const script = document.createElement('script');
            script.src = `chrome-extension://${EXTENSION_ID}/${CONFIG.SCRIPT_PATH}`;
            script.async = false;  // 同步加载，确保顺序
            script.id = 'wppconnect-wa-script';
            
            script.onload = () => {
                console.log('[WA-JS-SimpleLoader] ✅ wppconnect-wa.js 加载完成');
                resolve();
            };
            
            script.onerror = (error) => {
                console.error('[WA-JS-SimpleLoader] ❌ wppconnect-wa.js 加载失败:', error);
                reject(new Error('wppconnect-wa.js 加载失败'));
            };
            
            (document.head || document.documentElement).appendChild(script);
        });
    }
    
    // 等待 WPP 就绪
    function waitForWPP() {
        return new Promise((resolve, reject) => {
            console.log('[WA-JS-SimpleLoader] ⏳ 等待 WPP 初始化...');
            
            const startTime = Date.now();
            let checkCount = 0;
            
            const checkInterval = setInterval(() => {
                checkCount++;
                
                // 检查超时
                if (Date.now() - startTime > CONFIG.MAX_WAIT_TIME) {
                    clearInterval(checkInterval);
                    console.error('[WA-JS-SimpleLoader] ❌ WPP 初始化超时');
                    reject(new Error('WPP 初始化超时'));
                    return;
                }
                
                // 检查 WPP 对象
                if (typeof window.WPP !== 'undefined') {
                    // WPP 存在，检查是否就绪
                    if (window.WPP.isReady) {
                        clearInterval(checkInterval);
                        console.log('[WA-JS-SimpleLoader] ✅ WPP 已就绪');
                        resolve(window.WPP);
                        return;
                    }
                    
                    // WPP 存在但未就绪
                    if (checkCount % 10 === 0) {
                        console.log(`[WA-JS-SimpleLoader]   WPP 存在但未就绪 (${Math.round((Date.now() - startTime) / 1000)}s)`);
                    }
                } else {
                    // WPP 还不存在
                    if (checkCount % 20 === 0) {
                        console.log(`[WA-JS-SimpleLoader]   等待 WPP 对象... (${Math.round((Date.now() - startTime) / 1000)}s)`);
                    }
                }
            }, CONFIG.CHECK_INTERVAL);
        });
    }
    
    // 主加载流程
    async function main() {
        try {
            console.log('[WA-JS-SimpleLoader] 🔄 开始加载流程...');
            
            // 1. 加载脚本
            await loadWAJS();
            
            // 2. 等待 WPP 就绪
            const wpp = await waitForWPP();
            
            // 3. 打印信息
            console.log('[WA-JS-SimpleLoader] 📊 WPP 信息:');
            console.log('  - 版本:', wpp.version || '未知');
            console.log('  - isReady:', wpp.isReady);
            
            // 列出可用模块
            const modules = Object.keys(wpp).filter(key => 
                typeof wpp[key] === 'object' && 
                wpp[key] !== null &&
                !key.startsWith('_')
            );
            console.log('  - 可用模块 (' + modules.length + '):', modules.slice(0, 10).join(', '));
            
            // 检查关键模块
            const criticalModules = ['status', 'chat', 'conn', 'contact', 'group'];
            const available = criticalModules.filter(m => wpp[m]);
            console.log('  - 关键模块:', available.join(', '));
            
            // 触发加载完成事件
            window.dispatchEvent(new CustomEvent('wppLoaded', {
                detail: { wpp, timestamp: Date.now() }
            }));
            
            console.log('[WA-JS-SimpleLoader] ✅ WA-JS 加载完成！');
            
            return wpp;
            
        } catch (error) {
            console.error('[WA-JS-SimpleLoader] ❌ 加载失败:', error);
            
            // 触发错误事件
            window.dispatchEvent(new CustomEvent('wppLoadError', {
                detail: { error: error.message, timestamp: Date.now() }
            }));
            
            throw error;
        }
    }
    
    // 智能启动：检查 WhatsApp Web 是否就绪
    function smartStart() {
        const checkWhatsApp = () => {
            // 检查 WhatsApp Web 的关键元素
            const hasApp = !!document.querySelector('#app');
            const hasPane = !!document.querySelector('#pane-side');
            const hasLanding = !!document.querySelector('.landing-wrapper');
            
            return hasApp || hasPane || hasLanding;
        };
        
        if (checkWhatsApp()) {
            console.log('[WA-JS-SimpleLoader] WhatsApp Web detected, starting load...');
            main().catch(error => {
                console.error('[WA-JS-SimpleLoader] 主流程失败:', error);
            });
        } else {
            console.log('[WA-JS-SimpleLoader] Waiting for WhatsApp Web...');
            // 等待一会儿再检查
            setTimeout(() => {
                if (checkWhatsApp()) {
                    main().catch(error => {
                        console.error('[WA-JS-SimpleLoader] 主流程失败:', error);
                    });
                } else {
                    console.warn('[WA-JS-SimpleLoader] WhatsApp Web not detected, loading anyway...');
                    main().catch(error => {
                        console.error('[WA-JS-SimpleLoader] 主流程失败:', error);
                    });
                }
            }, 3000);
        }
    }
    
    // 延迟一点启动，确保脚本注入完成
    setTimeout(smartStart, 1000);
    
    // 暴露手动加载方法
    window.loadWPPManually = main;
    
    console.log('[WA-JS-SimpleLoader] 💡 手动加载: window.loadWPPManually()');
    
})();

