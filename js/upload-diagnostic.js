/**
 * 图片上传性能诊断工具
 * 用于快速诊断上传性能问题
 */

class UploadDiagnostic {
    constructor() {
        this.diagnosticResults = {};
    }

    /**
     * 运行完整诊断
     */
    runDiagnostic() {
        console.log('🔍 [诊断工具] 开始诊断图片上传性能问题...');
        
        const results = {
            timestamp: new Date().toLocaleString(),
            optimizationStatus: this.checkOptimizationStatus(),
            functionStatus: this.checkFunctionStatus(),
            networkStatus: this.checkNetworkStatus(),
            browserStatus: this.checkBrowserStatus(),
            whatsappStatus: this.checkWhatsAppStatus()
        };
        
        this.diagnosticResults = results;
        this.displayResults(results);
        return results;
    }

    /**
     * 检查优化模块状态
     */
    checkOptimizationStatus() {
        const status = {
            optimizerLoaded: typeof window.zcOptimized === 'function',
            monitorLoaded: typeof window.uploadPerformanceMonitor === 'object',
            originalBackup: typeof window.zcOriginal === 'function',
            currentFunction: window.zc === window.zcOptimized ? 'optimized' : 'original'
        };
        
        console.log('📦 [诊断] 优化模块状态:', status);
        return status;
    }

    /**
     * 检查函数状态
     */
    checkFunctionStatus() {
        const status = {
            zcExists: typeof window.zc === 'function',
            zcOptimizedExists: typeof window.zcOptimized === 'function',
            zcOriginalExists: typeof window.zcOriginal === 'function',
            wupeExists: typeof window.WUPE === 'object',
            wupe2Exists: typeof window.WUPE2 === 'object'
        };
        
        console.log('🔧 [诊断] 函数状态:', status);
        return status;
    }

    /**
     * 检查网络状态
     */
    checkNetworkStatus() {
        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        const status = {
            online: navigator.onLine,
            connectionType: connection ? connection.effectiveType : 'unknown',
            downlink: connection ? connection.downlink : 'unknown',
            rtt: connection ? connection.rtt : 'unknown'
        };
        
        console.log('🌐 [诊断] 网络状态:', status);
        return status;
    }

    /**
     * 检查浏览器状态
     */
    checkBrowserStatus() {
        const status = {
            userAgent: navigator.userAgent,
            memory: performance.memory ? {
                used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024) + 'MB',
                total: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024) + 'MB',
                limit: Math.round(performance.memory.jsHeapSizeLimit / 1024 / 1024) + 'MB'
            } : 'unavailable',
            hardwareConcurrency: navigator.hardwareConcurrency || 'unknown'
        };
        
        console.log('💻 [诊断] 浏览器状态:', status);
        return status;
    }

    /**
     * 检查WhatsApp状态
     */
    checkWhatsAppStatus() {
        const status = {
            storeExists: typeof window.Store === 'object',
            requireExists: typeof window.require === 'function',
            webpackExists: typeof window.webpackChunkwhatsapp_web_client !== 'undefined',
            waJsExists: typeof window.WPP === 'object'
        };
        
        console.log('📱 [诊断] WhatsApp状态:', status);
        return status;
    }

    /**
     * 显示诊断结果
     */
    displayResults(results) {
        // 创建诊断结果面板
        const existingPanel = document.getElementById('upload-diagnostic-panel');
        if (existingPanel) {
            existingPanel.remove();
        }

        const panel = document.createElement('div');
        panel.id = 'upload-diagnostic-panel';
        panel.innerHTML = `
            <div style="
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                width: 600px;
                max-height: 80vh;
                background: white;
                border: 2px solid #2196F3;
                border-radius: 8px;
                box-shadow: 0 8px 32px rgba(0,0,0,0.3);
                z-index: 10001;
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                overflow-y: auto;
            ">
                <div style="
                    background: #2196F3;
                    color: white;
                    padding: 15px;
                    font-weight: bold;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                ">
                    <span>🔍 图片上传性能诊断报告</span>
                    <button id="close-diagnostic" style="
                        background: none;
                        border: none;
                        color: white;
                        font-size: 20px;
                        cursor: pointer;
                    ">×</button>
                </div>
                <div style="padding: 20px;">
                    ${this.generateResultsHTML(results)}
                    <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee;">
                        <button id="run-test-upload" style="
                            background: #4CAF50;
                            color: white;
                            border: none;
                            padding: 10px 20px;
                            border-radius: 4px;
                            cursor: pointer;
                            margin-right: 10px;
                        ">测试上传性能</button>
                        <button id="copy-diagnostic" style="
                            background: #FF9800;
                            color: white;
                            border: none;
                            padding: 10px 20px;
                            border-radius: 4px;
                            cursor: pointer;
                        ">复制诊断结果</button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(panel);

        // 绑定事件
        document.getElementById('close-diagnostic').onclick = () => panel.remove();
        document.getElementById('copy-diagnostic').onclick = () => this.copyResults();
        document.getElementById('run-test-upload').onclick = () => this.runTestUpload();
    }

    /**
     * 生成结果HTML
     */
    generateResultsHTML(results) {
        const getStatusIcon = (status) => status ? '✅' : '❌';
        const getStatusColor = (status) => status ? '#4CAF50' : '#f44336';

        return `
            <div style="margin-bottom: 15px;">
                <h3 style="margin: 0 0 10px 0; color: #333;">📦 优化模块状态</h3>
                <div style="margin-left: 20px;">
                    <div>${getStatusIcon(results.optimizationStatus.optimizerLoaded)} 优化模块已加载</div>
                    <div>${getStatusIcon(results.optimizationStatus.monitorLoaded)} 监控模块已加载</div>
                    <div>${getStatusIcon(results.optimizationStatus.originalBackup)} 原版函数备份</div>
                    <div style="color: ${getStatusColor(results.optimizationStatus.currentFunction === 'optimized')};">
                        🔄 当前使用: ${results.optimizationStatus.currentFunction === 'optimized' ? '优化版' : '原版'}
                    </div>
                </div>
            </div>

            <div style="margin-bottom: 15px;">
                <h3 style="margin: 0 0 10px 0; color: #333;">🔧 核心函数状态</h3>
                <div style="margin-left: 20px;">
                    <div>${getStatusIcon(results.functionStatus.zcExists)} zc函数存在</div>
                    <div>${getStatusIcon(results.functionStatus.wupeExists)} WUPE对象存在</div>
                    <div>${getStatusIcon(results.functionStatus.wupe2Exists)} WUPE2对象存在</div>
                </div>
            </div>

            <div style="margin-bottom: 15px;">
                <h3 style="margin: 0 0 10px 0; color: #333;">🌐 网络状态</h3>
                <div style="margin-left: 20px;">
                    <div>${getStatusIcon(results.networkStatus.online)} 网络连接: ${results.networkStatus.online ? '在线' : '离线'}</div>
                    <div>📶 连接类型: ${results.networkStatus.connectionType}</div>
                    <div>⬇️ 下行速度: ${results.networkStatus.downlink}Mbps</div>
                    <div>🔄 延迟: ${results.networkStatus.rtt}ms</div>
                </div>
            </div>

            <div style="margin-bottom: 15px;">
                <h3 style="margin: 0 0 10px 0; color: #333;">💻 浏览器状态</h3>
                <div style="margin-left: 20px;">
                    <div>🧠 内存使用: ${results.browserStatus.memory.used}/${results.browserStatus.memory.total}</div>
                    <div>⚡ CPU核心: ${results.browserStatus.hardwareConcurrency}</div>
                </div>
            </div>

            <div style="margin-bottom: 15px;">
                <h3 style="margin: 0 0 10px 0; color: #333;">📱 WhatsApp状态</h3>
                <div style="margin-left: 20px;">
                    <div>${getStatusIcon(results.whatsappStatus.storeExists)} Store对象存在</div>
                    <div>${getStatusIcon(results.whatsappStatus.waJsExists)} WA-JS存在</div>
                </div>
            </div>

            ${this.generateRecommendations(results)}
        `;
    }

    /**
     * 生成建议
     */
    generateRecommendations(results) {
        const recommendations = [];

        if (!results.optimizationStatus.optimizerLoaded) {
            recommendations.push('❌ 优化模块未加载，请重新加载页面');
        }

        if (results.optimizationStatus.currentFunction !== 'optimized') {
            recommendations.push('⚠️ 当前使用原版上传，请切换到优化版');
        }

        if (!results.networkStatus.online) {
            recommendations.push('❌ 网络连接异常，请检查网络');
        }

        if (results.networkStatus.connectionType === 'slow-2g' || results.networkStatus.connectionType === '2g') {
            recommendations.push('🐌 网络速度较慢，这可能是上传慢的主要原因');
        }

        if (results.browserStatus.memory.used > results.browserStatus.memory.total * 0.8) {
            recommendations.push('🧠 内存使用率过高，建议关闭其他标签页');
        }

        if (recommendations.length === 0) {
            recommendations.push('✅ 所有检查项正常，上传慢可能由其他因素造成');
        }

        return `
            <div style="margin-top: 20px; padding: 15px; background: #f5f5f5; border-radius: 4px;">
                <h3 style="margin: 0 0 10px 0; color: #333;">💡 建议</h3>
                ${recommendations.map(rec => `<div style="margin: 5px 0;">${rec}</div>`).join('')}
            </div>
        `;
    }

    /**
     * 复制诊断结果
     */
    copyResults() {
        const text = JSON.stringify(this.diagnosticResults, null, 2);
        navigator.clipboard.writeText(text).then(() => {
            alert('诊断结果已复制到剪贴板');
        });
    }

    /**
     * 运行测试上传
     */
    runTestUpload() {
        alert('请手动选择一个测试图片进行上传，监控面板会显示详细的性能数据');
    }
}

// 创建全局诊断实例
window.uploadDiagnostic = new UploadDiagnostic();

// 自动运行诊断
setTimeout(() => {
    console.log('🔍 [诊断工具] 诊断工具已加载，使用 window.uploadDiagnostic.runDiagnostic() 运行诊断');
}, 1000);

console.log('🔍 [诊断工具] 诊断工具已加载');
