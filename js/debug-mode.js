/**
 * WhatsUp+ Debug Mode Manager
 * 可开关的调试模式管理器
 * 
 * @version 1.0.0
 * @author WhatsUp+ Team
 */

(function(window) {
    'use strict';

    /**
     * 调试模式管理器类
     */
    class DebugMode {
        constructor() {
            this.enabled = false;
            this.startTime = Date.now();
            this.init();
        }

        /**
         * 初始化调试模式
         */
        init() {
            // 从存储读取调试模式状态
            chrome.storage.local.get(['debugMode'], (result) => {
                this.enabled = result.debugMode || false;
                
                if (this.enabled) {
                    console.log('%c[WupeDebug] 🔧 调试模式已启用', 'color: #FF9800; font-weight: bold');
                    this.exposeDebugFunctions();
                }
            });

            // 检查URL参数
            const params = new URLSearchParams(window.location.search);
            if (params.has('wupe_debug')) {
                this.enable();
            }

            // 检查localStorage
            try {
                if (localStorage.getItem('wupe_debug') === 'true') {
                    this.enable();
                }
            } catch (e) {
                // localStorage可能不可用
            }

            // 开发环境自动启用
            if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                this.enable();
            }
        }

        /**
         * 启用调试模式
         */
        enable() {
            if (this.enabled) return;
            
            this.enabled = true;
            chrome.storage.local.set({ debugMode: true });
            
            console.log('%c[WupeDebug] ✅ 调试模式已启用', 'color: #4CAF50; font-weight: bold');
            this.exposeDebugFunctions();
        }

        /**
         * 禁用调试模式
         */
        disable() {
            if (!this.enabled) return;
            
            this.enabled = false;
            chrome.storage.local.set({ debugMode: false });
            
            console.log('%c[WupeDebug] ❌ 调试模式已禁用', 'color: #9E9E9E; font-weight: bold');
        }

        /**
         * 切换调试模式
         */
        toggle() {
            if (this.enabled) {
                this.disable();
            } else {
                this.enable();
            }
            return this.enabled;
        }

        /**
         * 条件日志 - 只在调试模式输出
         */
        log(...args) {
            if (this.enabled) {
                const timestamp = ((Date.now() - this.startTime) / 1000).toFixed(3);
                console.log(`%c[WupeDebug][+${timestamp}s]`, 'color: #FF9800', ...args);
            }
        }

        /**
         * 条件警告 - 只在调试模式输出
         */
        warn(...args) {
            if (this.enabled) {
                const timestamp = ((Date.now() - this.startTime) / 1000).toFixed(3);
                console.warn(`[WupeDebug][+${timestamp}s]`, ...args);
            }
        }

        /**
         * 条件错误 - 总是输出，但在调试模式下更详细
         */
        error(...args) {
            if (this.enabled) {
                const timestamp = ((Date.now() - this.startTime) / 1000).toFixed(3);
                console.error(`[WupeDebug][+${timestamp}s]`, ...args);
            } else {
                console.error(...args);
            }
        }

        /**
         * 性能计时开始
         */
        time(label) {
            if (this.enabled) {
                console.time(`[WupeDebug] ${label}`);
            }
        }

        /**
         * 性能计时结束
         */
        timeEnd(label) {
            if (this.enabled) {
                console.timeEnd(`[WupeDebug] ${label}`);
            }
        }

        /**
         * 分组日志开始
         */
        group(label, ...args) {
            if (this.enabled) {
                console.group(`%c[WupeDebug] ${label}`, 'color: #FF9800; font-weight: bold', ...args);
            }
        }

        /**
         * 分组日志结束
         */
        groupEnd() {
            if (this.enabled) {
                console.groupEnd();
            }
        }

        /**
         * 表格显示数据
         */
        table(data, columns) {
            if (this.enabled) {
                console.table(data, columns);
            }
        }

        /**
         * 断言
         */
        assert(condition, ...args) {
            if (this.enabled) {
                console.assert(condition, '[WupeDebug]', ...args);
            }
        }

        /**
         * 暴露调试函数到全局
         */
        exposeDebugFunctions() {
            // 用户信息调试
            window.wupeDebugGetUser = function() {
                console.group('%c[WupeDebug] 📱 用户信息', 'color: #2196F3; font-weight: bold');
                
                try {
                    if (window.WAPI && window.WAPI.getMe) {
                        const me = window.WAPI.getMe();
                        console.log('WAPI用户信息:', me);
                    }
                    
                    if (window.Store && window.Store.Conn) {
                        console.log('Store.Conn信息:', window.Store.Conn);
                    }
                    
                    if (window.WWebJS) {
                        console.log('WWebJS客户端:', window.WWebJS);
                    }
                } catch (error) {
                    console.error('获取用户信息失败:', error);
                }
                
                console.groupEnd();
            };

            // 模块状态调试
            window.wupeDebugModules = function() {
                console.group('%c[WupeDebug] 📦 模块状态', 'color: #9C27B0; font-weight: bold');
                
                try {
                    if (window.WupeModuleManager) {
                        console.log('模块管理器:', window.WupeModuleManager);
                        console.log('已加载模块:', window.WupeModuleManager.modules);
                    } else {
                        console.warn('模块管理器未加载');
                    }
                    
                    // 检查各个模块
                    const modules = [
                        'MessageBroadcast',
                        'ContactManagement',
                        'PrivacyManager',
                        'ProxyNetwork',
                        'AutomationRules'
                    ];
                    
                    modules.forEach(moduleName => {
                        if (window[moduleName]) {
                            console.log(`✅ ${moduleName}:`, window[moduleName]);
                        } else {
                            console.warn(`❌ ${moduleName}: 未加载`);
                        }
                    });
                } catch (error) {
                    console.error('获取模块状态失败:', error);
                }
                
                console.groupEnd();
            };

            // 配置信息调试
            window.wupeDebugConfig = function() {
                console.group('%c[WupeDebug] ⚙️ 配置信息', 'color: #FF5722; font-weight: bold');
                
                try {
                    if (window.WupeConfigLoader) {
                        console.log('配置加载器:', window.WupeConfigLoader);
                        console.log('完整配置:', window.WupeConfigLoader.getAll());
                        console.log('配置验证:', window.WupeConfigLoader.validate());
                    } else {
                        console.warn('配置加载器未加载');
                    }
                    
                    if (window.API_CONFIG) {
                        console.log('API配置:', window.API_CONFIG);
                    }
                } catch (error) {
                    console.error('获取配置信息失败:', error);
                }
                
                console.groupEnd();
            };

            // 错误日志调试
            window.wupeDebugErrors = function() {
                console.group('%c[WupeDebug] ❌ 错误日志', 'color: #F44336; font-weight: bold');
                
                try {
                    if (window.WupeErrorHandler) {
                        console.log('错误统计:', window.WupeErrorHandler.getStats());
                        console.log('最近10条错误:', window.WupeErrorHandler.getErrors().slice(-10));
                    } else {
                        console.warn('错误处理器未加载');
                    }
                } catch (error) {
                    console.error('获取错误日志失败:', error);
                }
                
                console.groupEnd();
            };

            // 性能指标调试
            window.wupeDebugPerf = function() {
                console.group('%c[WupeDebug] ⚡ 性能指标', 'color: #FFEB3B; font-weight: bold');
                
                try {
                    if (window.WupePerf) {
                        const marks = window.performance.getEntriesByType('mark')
                            .filter(m => m.name.startsWith('wupe-'));
                        const measures = window.performance.getEntriesByType('measure')
                            .filter(m => m.name.startsWith('wupe-'));
                        
                        console.log('性能标记:', marks);
                        console.log('性能测量:', measures);
                    }
                    
                    console.log('内存使用:', {
                        used: ((performance.memory?.usedJSHeapSize || 0) / 1024 / 1024).toFixed(2) + ' MB',
                        total: ((performance.memory?.totalJSHeapSize || 0) / 1024 / 1024).toFixed(2) + ' MB',
                        limit: ((performance.memory?.jsHeapSizeLimit || 0) / 1024 / 1024).toFixed(2) + ' MB'
                    });
                } catch (error) {
                    console.error('获取性能指标失败:', error);
                }
                
                console.groupEnd();
            };

            // 显示可用的调试函数
            console.log('%c[WupeDebug] 可用的调试函数:', 'color: #FF9800; font-weight: bold', [
                'wupeDebugGetUser() - 显示用户信息',
                'wupeDebugModules() - 显示模块状态',
                'wupeDebugConfig() - 显示配置信息',
                'wupeDebugErrors() - 显示错误日志',
                'wupeDebugPerf() - 显示性能指标',
                'WupeDebug.toggle() - 切换调试模式',
                'WupeDebug.enable() - 启用调试模式',
                'WupeDebug.disable() - 禁用调试模式'
            ]);
        }

        /**
         * 获取调试信息摘要
         */
        getSummary() {
            return {
                enabled: this.enabled,
                uptime: ((Date.now() - this.startTime) / 1000).toFixed(2) + 's',
                modules: window.WupeModuleManager ? Object.keys(window.WupeModuleManager.modules || {}).length : 0,
                errors: window.WupeErrorHandler ? window.WupeErrorHandler.getErrors().length : 0,
                memory: performance.memory ? {
                    used: ((performance.memory.usedJSHeapSize) / 1024 / 1024).toFixed(2) + ' MB',
                    total: ((performance.memory.totalJSHeapSize) / 1024 / 1024).toFixed(2) + ' MB'
                } : null
            };
        }
    }

    // 创建全局单例
    window.WupeDebug = new DebugMode();

    console.log('[DebugMode] ✅ Initialized');

})(window);

