/**
 * WA-JS 页面上下文初始化器
 * 
 * 这个脚本运行在页面上下文中，可以直接访问和初始化 window.WPP
 * 必须在所有其他脚本之前加载
 * 
 * @version 1.0.0
 * @date 2024-11-07
 */

(function initWAJSInPageContext() {
    'use strict';

    // 防止重复加载
    if (window.__WA_JS_PAGE_INIT_STARTED__) {
        console.log('⚠️ [WA-JS-Init] 已经启动，避免重复初始化');
        return;
    }
    window.__WA_JS_PAGE_INIT_STARTED__ = true;
    
    // 配置
    const CONFIG = {
        SCRIPT_PATH: 'js/public/wppconnect-wa.js',
        MAX_WAIT_TIME: 60000,  // 60秒超时
        CHECK_INTERVAL: 500     // 每500ms检查一次
    };
    
    /**
     * 获取扩展ID
     */
    function getExtensionId() {
        // 从当前脚本的 src 获取
        if (document.currentScript && document.currentScript.src) {
            const match = document.currentScript.src.match(/chrome-extension:\/\/([^\/]+)/);
            if (match) {
                console.log('✅ [WA-JS-Init] 从当前脚本获取扩展ID:', match[1]);
                return match[1];
            }
        }
        
        // 从已有的扩展脚本中查找
        const scripts = Array.from(document.scripts);
        for (const script of scripts) {
            if (script.src && script.src.includes('chrome-extension://')) {
                const match = script.src.match(/chrome-extension:\/\/([^\/]+)/);
                if (match) {
                    console.log('✅ [WA-JS-Init] 从现有脚本获取扩展ID:', match[1]);
                    return match[1];
                }
            }
        }
        
        console.error('❌ [WA-JS-Init] 无法获取扩展ID');
        return null;
    }
    
    /**
     * 检查 WhatsApp Web 是否就绪
     */
    function checkWhatsAppReady() {
        const hasApp = !!document.querySelector('#app');
        const hasPane = !!document.querySelector('#pane-side');
        const hasLanding = !!document.querySelector('.landing-wrapper');
        const hasMain = !!document.querySelector('#main');
        
        return hasApp || hasPane || hasLanding || hasMain;
    }
    
    /**
     * 加载 wppconnect-wa.js 脚本
     */
    function loadWPPScript(extensionId) {
        return new Promise((resolve, reject) => {
            // 检查脚本是否已存在
            const existing = document.querySelector('script[src*="wppconnect-wa.js"]');
            if (existing) {
                console.log('📦 [WA-JS-Init] wppconnect-wa.js 脚本已存在');
                resolve();
                return;
            }
            
            
            const script = document.createElement('script');
            script.src = `chrome-extension://${extensionId}/${CONFIG.SCRIPT_PATH}`;
            script.async = false;  // 同步加载
            script.id = 'wppconnect-wa-script';
            
            script.onload = () => {
                console.log('%c✅ [WA-JS-Init] wppconnect-wa.js 加载成功', 'color: #00a884; font-weight: bold;');
                resolve();
            };
            
            script.onerror = (error) => {
                console.error('❌ [WA-JS-Init] wppconnect-wa.js 加载失败:', error);
                console.error('   路径:', script.src);
                reject(new Error('wppconnect-wa.js 加载失败'));
            };
            
            (document.head || document.documentElement).appendChild(script);
        });
    }
    
    /**
     * 等待 WPP 对象就绪
     */
    function waitForWPP() {
        return new Promise((resolve, reject) => {
            
            const startTime = Date.now();
            let checkCount = 0;
            
            const checkInterval = setInterval(() => {
                checkCount++;
                const elapsed = Date.now() - startTime;
                
                // 超时检查
                if (elapsed > CONFIG.MAX_WAIT_TIME) {
                    clearInterval(checkInterval);
                    console.error('');
                    console.error('❌ [WA-JS-Init] WPP 初始化超时（60秒）');
                    console.error('   请检查:');
                    console.error('   1. wppconnect-wa.js 是否正确加载');
                    console.error('   2. WhatsApp Web 是否正常加载');
                    console.error('   3. 浏览器控制台是否有其他错误');
                    console.error('');
                    reject(new Error('WPP 初始化超时'));
                    return;
                }
                
                // 检查 WPP 对象
                if (typeof window.WPP !== 'undefined' && window.WPP) {
                    // WPP 存在，检查是否就绪
                    if (window.WPP.isReady) {
                        clearInterval(checkInterval);
                        console.log('');
                        console.log('%c✅✅✅ [WA-JS-Init] WPP 已完全就绪！✅✅✅', 'color: #00a884; font-weight: bold; font-size: 14px;');
                        console.log('');
                        resolve(window.WPP);
                        return;
                    }
                    
                    // WPP 存在但未就绪，每5秒输出一次
                    if (checkCount % 10 === 0) {
                        console.log(`⏳ [WA-JS-Init] WPP 对象存在但未就绪... (${Math.round(elapsed / 1000)}秒)`);
                    }
                } else {
                    // WPP 还不存在，每10秒输出一次
                    if (checkCount % 20 === 0) {
                        console.log(`⏳ [WA-JS-Init] 等待 WPP 对象创建... (${Math.round(elapsed / 1000)}秒)`);
                    }
                }
            }, CONFIG.CHECK_INTERVAL);
        });
    }
    
    /**
     * 显示 WPP 信息
     */
    function showWPPInfo(wpp) {
        
        // 列出可用模块
        const modules = Object.keys(wpp).filter(key => 
            typeof wpp[key] === 'object' && 
            wpp[key] !== null &&
            !key.startsWith('_')
        );
        // 检查关键模块
        const criticalModules = {
            'status': !!wpp.status,
            'chat': !!wpp.chat,
            'conn': !!wpp.conn,
            'contact': !!wpp.contact,
            'group': !!wpp.group,
            'whatsapp': !!wpp.whatsapp,
            'whatsapp.MsgStore': !!wpp.whatsapp?.MsgStore
        };
    }
    
    /**
     * 主初始化流程
     */
    async function main() {
        try {
            // 1. 获取扩展ID
            const extensionId = getExtensionId();
            if (!extensionId) {
                throw new Error('无法获取扩展ID');
            }
            
            // 2. 等待 WhatsApp Web 基本结构加载
            let attempts = 0;
            while (!checkWhatsAppReady() && attempts < 30) {
                if (attempts % 5 === 0 && attempts > 0) {
                    console.log(`⏳ [WA-JS-Init] 等待 WhatsApp Web 加载... (${attempts}/30)`);
                }
                await new Promise(resolve => setTimeout(resolve, 1000));
                attempts++;
            }
            
            if (!checkWhatsAppReady()) {
                console.warn('⚠️ [WA-JS-Init] WhatsApp Web 可能未完全加载，但继续尝试初始化 WPP');
            }
            
            
            // 3. 加载 WPP 脚本
            await loadWPPScript(extensionId);
            
            // 4. 等待 WPP 就绪
            const wpp = await waitForWPP();
            
            // 5. 显示信息
            showWPPInfo(wpp);
            
            // 6. 触发就绪事件
            window.dispatchEvent(new CustomEvent('wppReady', {
                detail: { 
                    wpp, 
                    timestamp: Date.now(),
                    version: wpp.version
                }
            }));
            
            // 标记初始化完成
            window.__WA_JS_INITIALIZED__ = true;
            
            return wpp;
            
        } catch (error) {
            console.error('');
            console.error('❌ [WA-JS-Init] 初始化失败:', error);
            console.error('   错误详情:', error.stack);
            console.error('');
            
            // 触发错误事件
            window.dispatchEvent(new CustomEvent('wppError', {
                detail: { 
                    error: error.message, 
                    timestamp: Date.now() 
                }
            }));
            
            throw error;
        }
    }
    
    // 延迟启动，确保脚本注入完成
    console.log('⏰ [WA-JS-Init] 延迟2秒后开始初始化...');
    console.log('');
    
    setTimeout(() => {
        main().catch(error => {
            console.error('[WA-JS-Init] 主流程异常:', error);
        });
    }, 2000);
    
    // 暴露手动初始化方法
    window.initWPPManually = main;
    console.log('💡 [WA-JS-Init] 手动初始化: window.initWPPManually()');
    console.log('');
    
})();

