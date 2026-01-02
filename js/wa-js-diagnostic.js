/**
 * WA-JS 诊断工具
 * 用于检查和诊断 WA-JS 加载状态
 */

(function() {
    'use strict';
    
    console.log('='.repeat(60));
    console.log('WA-JS Diagnostic Tool');
    console.log('='.repeat(60));
    
    // 创建诊断对象
    const diagnostic = {
        timestamp: new Date().toISOString(),
        results: [],
        
        check(name, condition, details = '') {
            const result = {
                name: name,
                passed: !!condition,
                details: details
            };
            this.results.push(result);
            
            const icon = result.passed ? '✅' : '❌';
            const msg = result.passed ? 'PASS' : 'FAIL';
            
            console.log(`${icon} [${msg}] ${name}`);
            if (details) {
                console.log(`   └─ ${details}`);
            }
            
            return result.passed;
        },
        
        info(message) {
            console.log(`ℹ️  ${message}`);
        },
        
        getSummary() {
            const passed = this.results.filter(r => r.passed).length;
            const failed = this.results.filter(r => !r.passed).length;
            const total = this.results.length;
            
            return {
                total: total,
                passed: passed,
                failed: failed,
                passRate: total > 0 ? ((passed / total) * 100).toFixed(1) + '%' : '0%'
            };
        }
    };
    
    console.log('\n📋 Running diagnostics...\n');
    
    // 1. 检查基础环境
    console.log('🔍 Basic Environment');
    diagnostic.check('Running on web.whatsapp.com', 
        window.location.hostname === 'web.whatsapp.com',
        `Current: ${window.location.hostname}`
    );
    
    diagnostic.check('WhatsApp Web UI detected', 
        !!document.querySelector('#side'),
        document.querySelector('#side') ? 'Side panel found' : 'Side panel not found'
    );
    
    // 2. 检查 WaJsLoader
    console.log('\n🔍 WaJsLoader Status');
    diagnostic.check('WaJsLoader defined', 
        typeof window.WaJsLoader !== 'undefined',
        typeof window.WaJsLoader !== 'undefined' ? 'Available' : 'Not found'
    );
    
    if (typeof window.WaJsLoader !== 'undefined') {
        const loaderStats = window.WaJsLoader.getStats();
        diagnostic.check('WaJsLoader loaded', 
            loaderStats.isLoaded,
            `Status: ${loaderStats.isLoaded ? 'Loaded' : 'Not loaded'}, Duration: ${Math.round(loaderStats.loadDuration)}ms`
        );
        
        diagnostic.check('WaJsLoader loading', 
            !loaderStats.isLoading,
            loaderStats.isLoading ? 'Currently loading' : 'Not loading'
        );
    }
    
    // 3. 检查 WPP 对象
    console.log('\n🔍 WPP (WA-JS) Status');
    diagnostic.check('WPP global object exists', 
        typeof window.WPP !== 'undefined',
        typeof window.WPP !== 'undefined' ? 'WPP found' : 'WPP not found'
    );
    
    if (typeof window.WPP !== 'undefined') {
        diagnostic.check('WPP.isReady', 
            !!window.WPP.isReady,
            window.WPP.isReady ? 'Ready' : 'Not ready'
        );
        
        diagnostic.info(`WPP Version: ${window.WPP.version || 'unknown'}`);
        
        // 检查关键模块
        const modules = ['status', 'chat', 'conn', 'contact', 'group', 'msg'];
        modules.forEach(mod => {
            diagnostic.check(`WPP.${mod} module`, 
                !!window.WPP[mod],
                window.WPP[mod] ? 'Available' : 'Not available'
            );
        });
        
        // 检查 status 模块的方法
        if (window.WPP.status) {
            const methods = ['sendTextStatus', 'sendImageStatus', 'sendVideoStatus'];
            methods.forEach(method => {
                diagnostic.check(`WPP.status.${method}`, 
                    typeof window.WPP.status[method] === 'function',
                    typeof window.WPP.status[method] === 'function' ? 'Available' : 'Not available'
                );
            });
        }
    }
    
    // 4. 检查 Post Status 模块
    console.log('\n🔍 Post Status Module Status');
    diagnostic.check('postStatusCoreWAJS defined', 
        typeof window.postStatusCoreWAJS !== 'undefined',
        typeof window.postStatusCoreWAJS !== 'undefined' ? 'Found' : 'Not found'
    );
    
    if (typeof window.postStatusCoreWAJS !== 'undefined') {
        diagnostic.check('postStatusCoreWAJS.isInitialized', 
            !!window.postStatusCoreWAJS.isInitialized,
            window.postStatusCoreWAJS.isInitialized ? 'Initialized' : 'Not initialized'
        );
        
        diagnostic.info(`API Type: ${window.postStatusCoreWAJS.apiType || 'unknown'}`);
    }
    
    diagnostic.check('postStatusModuleWAJS defined', 
        typeof window.postStatusModuleWAJS !== 'undefined',
        typeof window.postStatusModuleWAJS !== 'undefined' ? 'Found' : 'Not found'
    );
    
    if (typeof window.postStatusModuleWAJS !== 'undefined') {
        const status = window.postStatusModuleWAJS.getStatus();
        diagnostic.check('postStatusModuleWAJS.initialized', 
            !!status.initialized,
            status.initialized ? 'Initialized' : 'Not initialized'
        );
        
        diagnostic.check('postStatusModuleWAJS.ready', 
            !!status.ready,
            status.ready ? 'Ready' : 'Not ready'
        );
        
        if (status.error) {
            diagnostic.info(`Error: ${status.error}`);
        }
        
        diagnostic.info(`Components: ${status.components?.join(', ') || 'none'}`);
    }
    
    diagnostic.check('PostStatus global API', 
        typeof window.PostStatus !== 'undefined',
        typeof window.PostStatus !== 'undefined' ? 'Available' : 'Not available'
    );
    
    // 5. 检查依赖库
    console.log('\n🔍 Dependencies');
    const dependencies = {
        'jQuery': '$',
        'Alertify': 'alertify',
        'Toastr': 'toastr',
        'SweetAlert2': 'Swal'
    };
    
    for (const [name, globalVar] of Object.entries(dependencies)) {
        diagnostic.check(name, 
            typeof window[globalVar] !== 'undefined',
            typeof window[globalVar] !== 'undefined' ? 'Available' : 'Not available'
        );
    }
    
    // 6. 检查脚本标签
    console.log('\n🔍 Script Tags');
    const scripts = {
        'wppconnect-wa.js': document.querySelector('script[src*="wppconnect-wa.js"]'),
        'wa-js-loader.js': document.querySelector('script[src*="wa-js-loader.js"]'),
        'core-wajs.js': document.querySelector('script[src*="core-wajs.js"]'),
        'index-wajs.js': document.querySelector('script[src*="index-wajs.js"]')
    };
    
    for (const [name, element] of Object.entries(scripts)) {
        diagnostic.check(`Script: ${name}`, 
            !!element,
            element ? `Loaded from ${element.src.substring(0, 50)}...` : 'Not found'
        );
    }
    
    // 总结
    console.log('\n' + '='.repeat(60));
    const summary = diagnostic.getSummary();
    console.log('📊 Diagnostic Summary');
    console.log('='.repeat(60));
    console.log(`Total Checks: ${summary.total}`);
    console.log(`Passed: ${summary.passed} ✅`);
    console.log(`Failed: ${summary.failed} ❌`);
    console.log(`Pass Rate: ${summary.passRate}`);
    console.log('='.repeat(60));
    
    // 提供建议
    console.log('\n💡 Recommendations:');
    
    if (typeof window.WPP === 'undefined') {
        console.log('❌ WPP not found. Try running: window.WaJsLoader.load()');
    } else if (!window.WPP.isReady) {
        console.log('⚠️  WPP exists but not ready. Wait a moment and check again.');
    } else {
        console.log('✅ WPP is ready!');
    }
    
    if (typeof window.postStatusModuleWAJS !== 'undefined' && !window.postStatusModuleWAJS.state.ready) {
        console.log('❌ Post Status module not ready. Try: window.postStatusModuleWAJS.init()');
    } else if (typeof window.postStatusModuleWAJS !== 'undefined') {
        console.log('✅ Post Status module is ready! Try: window.PostStatus.show()');
    }
    
    console.log('\n📝 Manual Loading Commands:');
    console.log('  1. Load WA-JS: await window.WaJsLoader.load()');
    console.log('  2. Init Post Status: await window.postStatusModuleWAJS.init()');
    console.log('  3. Show UI: window.PostStatus.show()');
    console.log('  4. Check status: window.PostStatus.getStatus()');
    
    // 导出诊断结果到全局
    window.waJsDiagnostic = {
        timestamp: diagnostic.timestamp,
        results: diagnostic.results,
        summary: summary,
        
        // 便捷方法
        retry() {
            console.log('🔄 Retrying diagnostics in 2 seconds...');
            setTimeout(() => {
                location.reload(); // 重新加载此脚本
            }, 2000);
        },
        
        async loadWAJS() {
            if (typeof window.WaJsLoader !== 'undefined') {
                console.log('🔄 Loading WA-JS...');
                try {
                    await window.WaJsLoader.load();
                    console.log('✅ WA-JS loaded successfully');
                    return true;
                } catch (error) {
                    console.error('❌ Failed to load WA-JS:', error);
                    return false;
                }
            } else {
                console.error('❌ WaJsLoader not available');
                return false;
            }
        },
        
        async initPostStatus() {
            if (typeof window.postStatusModuleWAJS !== 'undefined') {
                console.log('🔄 Initializing Post Status...');
                try {
                    await window.postStatusModuleWAJS.init();
                    console.log('✅ Post Status initialized successfully');
                    return true;
                } catch (error) {
                    console.error('❌ Failed to initialize Post Status:', error);
                    return false;
                }
            } else {
                console.error('❌ Post Status module not available');
                return false;
            }
        },
        
        showPostStatus() {
            if (typeof window.PostStatus !== 'undefined') {
                return window.PostStatus.show();
            } else {
                console.error('❌ PostStatus API not available');
                return false;
            }
        }
    };
    
    console.log('\n🛠️  Diagnostic utilities available at: window.waJsDiagnostic');
    console.log('   - window.waJsDiagnostic.loadWAJS()');
    console.log('   - window.waJsDiagnostic.initPostStatus()');
    console.log('   - window.waJsDiagnostic.showPostStatus()');
    console.log('');
    
})();

