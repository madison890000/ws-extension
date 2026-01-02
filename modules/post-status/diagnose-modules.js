/**
 * WhatsApp 模块诊断脚本
 * 用于找出正确的模块名称和访问路径
 */

(function() {
    'use strict';

    console.log('%c╔═══════════════════════════════════════════════════════════╗', 'color: #667eea');
    console.log('%c║   WhatsApp 模块诊断工具                                  ║', 'color: #667eea; font-weight: bold; font-size: 16px');
    console.log('%c╚═══════════════════════════════════════════════════════════╝', 'color: #667eea');
    console.log('\n');

    // 1. 检查 window.require
    console.log('%c1️⃣ 检查 window.require', 'color: #4fc3f7; font-weight: bold');
    console.log('window.require 类型:', typeof window.require);

    if (typeof window.require === 'function') {
        console.log('✅ window.require 可用');

        // 尝试搜索所有包含 "Status" 的模块
        console.log('\n尝试查找 Status 相关模块...');

        const statusModuleNames = [
            'WAWebStatusV3',
            'WAWebStatusCollection',
            'WAWebStatus',
            'WAWebStatusStore',
            'WAWebMyStatus',
            'WAWebStatusPostingStore',
            'StatusV3',
            'StatusCollection',
            'Status'
        ];

        statusModuleNames.forEach(name => {
            try {
                const module = window.require(name);
                console.log(`%c✅ ${name}`, 'color: #81c784; font-weight: bold');
                console.log('   模块内容:', Object.keys(module).slice(0, 10));

                // 如果找到了，尝试查看更多细节
                if (module.StatusCollection) {
                    console.log('   - 包含 StatusCollection');
                }
                if (module.getMyStatus) {
                    console.log('   - 包含 getMyStatus 方法');
                }
            } catch (e) {
                console.log(`%c❌ ${name}`, 'color: #e57373');
                console.log(`   错误: ${e.message}`);
            }
        });
    } else {
        console.log('❌ window.require 不可用');
    }

    // 2. 检查 window.Store
    console.log('\n%c2️⃣ 检查 window.Store', 'color: #4fc3f7; font-weight: bold');
    console.log('window.Store 类型:', typeof window.Store);

    if (window.Store) {
        console.log('✅ window.Store 可用');

        // 查找所有包含 "Status" 的属性
        const storeKeys = Object.keys(window.Store).filter(k =>
            k.toLowerCase().includes('status')
        );

        console.log(`找到 ${storeKeys.length} 个 Status 相关属性:`);
        storeKeys.forEach(key => {
            console.log(`  - ${key}:`, typeof window.Store[key]);

            // 如果是对象，显示其方法
            if (typeof window.Store[key] === 'object' && window.Store[key]) {
                const methods = Object.keys(window.Store[key]).filter(k =>
                    typeof window.Store[key][k] === 'function'
                );
                if (methods.length > 0) {
                    console.log(`    方法: ${methods.slice(0, 5).join(', ')}`);
                }
            }
        });

        // 特别检查常见的属性
        console.log('\n检查常见属性:');
        const commonProps = ['StatusV3', 'Status', 'StatusCollection', 'MyStatus'];
        commonProps.forEach(prop => {
            if (window.Store[prop]) {
                console.log(`%c✅ Store.${prop}`, 'color: #81c784');
                console.log('   类型:', typeof window.Store[prop]);
                console.log('   内容:', Object.keys(window.Store[prop]).slice(0, 10));
            } else {
                console.log(`%c❌ Store.${prop}`, 'color: #e57373');
            }
        });
    } else {
        console.log('❌ window.Store 不可用');
    }

    // 3. 检查 window.WUPE
    console.log('\n%c3️⃣ 检查 window.WUPE', 'color: #4fc3f7; font-weight: bold');
    console.log('window.WUPE 类型:', typeof window.WUPE);

    if (window.WUPE) {
        console.log('✅ window.WUPE 可用');
        console.log('WUPE 属性:', Object.keys(window.WUPE));

        if (window.WUPE.status) {
            console.log('\n✅ WUPE.status 可用');
            console.log('status 方法:', Object.keys(window.WUPE.status));

            // 检查 myStatus 方法
            if (typeof window.WUPE.status.myStatus === 'function') {
                console.log('\n✅ WUPE.status.myStatus 方法可用');
                try {
                    const myStatus = window.WUPE.status.myStatus();
                    console.log('myStatus 返回值:', myStatus);
                    console.log('myStatus 类型:', typeof myStatus);
                    if (myStatus) {
                        console.log('myStatus 属性:', Object.keys(myStatus));
                    }
                } catch (e) {
                    console.log('❌ 调用 myStatus 失败:', e.message);
                }
            }
        } else {
            console.log('❌ WUPE.status 不可用');
        }
    } else {
        console.log('❌ window.WUPE 不可用');
    }

    // 4. 尝试直接访问 webpack 模块
    console.log('\n%c4️⃣ 检查 webpack 模块', 'color: #4fc3f7; font-weight: bold');

    if (window.webpackChunkwhatsapp_web_client) {
        console.log('✅ webpack chunk 可用');
        console.log('尝试从 webpack 中查找模块...');

        // 这里可以添加更多的 webpack 模块探测逻辑
    } else {
        console.log('❌ webpack chunk 不可用');
    }

    // 5. 检查全局对象
    console.log('\n%c5️⃣ 检查全局对象', 'color: #4fc3f7; font-weight: bold');

    const globalStatusProps = Object.keys(window).filter(k =>
        k.toLowerCase().includes('status') &&
        !k.startsWith('on') // 排除事件处理器
    );

    if (globalStatusProps.length > 0) {
        console.log(`找到 ${globalStatusProps.length} 个全局 Status 相关对象:`);
        globalStatusProps.forEach(prop => {
            console.log(`  - ${prop}:`, typeof window[prop]);
        });
    } else {
        console.log('没有找到全局 Status 相关对象');
    }

    // 6. 总结和建议
    console.log('\n%c📊 诊断总结', 'color: #667eea; font-weight: bold; font-size: 14px');
    console.log('─────────────────────────────────────────────────────');

    const results = {
        require: typeof window.require === 'function',
        store: !!window.Store,
        wupe: !!window.WUPE,
        wupeStatus: !!(window.WUPE && window.WUPE.status)
    };

    console.log('可用的访问方法:');
    Object.entries(results).forEach(([key, value]) => {
        console.log(`  ${value ? '✅' : '❌'} ${key}`);
    });

    console.log('\n建议的访问方式:');
    if (results.wupeStatus) {
        console.log('%c推荐: 使用 WUPE.status.myStatus()', 'color: #81c784; font-weight: bold');
        console.log('示例: const myStatus = window.WUPE.status.myStatus();');
    } else if (results.store) {
        console.log('%c推荐: 使用 Store 对象', 'color: #81c784; font-weight: bold');
        console.log('示例: const myStatus = window.Store.StatusCollection.getMyStatus();');
    } else if (results.require) {
        console.log('%c推荐: 使用 require 方法', 'color: #81c784; font-weight: bold');
        console.log('示例: const StatusCollection = window.require("WAWebStatusCollection");');
    } else {
        console.log('%c⚠️ 没有找到可用的访问方法', 'color: #ffb74d; font-weight: bold');
        console.log('可能需要等待页面完全加载，或者 WhatsApp 的内部结构已经改变');
    }

    console.log('\n');

    // 导出诊断函数
    window.diagnoseWhatsAppModules = function() {
        location.reload();
    };

    console.log('💡 提示: 输入 diagnoseWhatsAppModules() 重新运行诊断');

})();
