/**
 * 图片上传性能监控模块
 * 用于监控和比较上传性能
 */

class UploadPerformanceMonitor {
    constructor() {
        this.uploadStats = [];
        this.isMonitoring = false;
        this.originalZc = null;
    }

    /**
     * 开始监控上传性能
     */
    startMonitoring() {
        if (this.isMonitoring) return;
        
        this.isMonitoring = true;
        console.log('🔍 [性能监控] 开始监控图片上传性能');
        
        // 保存原始函数
        this.originalZc = window.zcOriginal || window.zc;
        
        // 创建性能监控界面
        this.createMonitorUI();
        
        // 监听上传事件
        this.setupUploadInterception();
    }

    /**
     * 创建监控UI
     */
    createMonitorUI() {
        // 创建浮动监控面板
        const monitorPanel = document.createElement('div');
        monitorPanel.id = 'upload-performance-monitor';
        monitorPanel.innerHTML = `
            <div style="
                position: fixed;
                top: 10px;
                right: 10px;
                width: 300px;
                background: rgba(0,0,0,0.8);
                color: white;
                padding: 15px;
                border-radius: 8px;
                font-family: monospace;
                font-size: 12px;
                z-index: 10000;
                box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            ">
                <div style="font-weight: bold; margin-bottom: 10px; color: #4CAF50;">
                    📊 上传性能监控
                </div>
                <div id="upload-stats">
                    <div>等待上传测试...</div>
                </div>
                <button id="toggle-optimization" style="
                    margin-top: 10px;
                    padding: 5px 10px;
                    background: #2196F3;
                    color: white;
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                ">
                    切换到原版上传
                </button>
                <button id="clear-stats" style="
                    margin-top: 5px;
                    margin-left: 5px;
                    padding: 5px 10px;
                    background: #FF9800;
                    color: white;
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                ">
                    清除统计
                </button>
                <button id="close-monitor" style="
                    position: absolute;
                    top: 5px;
                    right: 5px;
                    background: #f44336;
                    color: white;
                    border: none;
                    border-radius: 50%;
                    width: 20px;
                    height: 20px;
                    cursor: pointer;
                    font-size: 10px;
                ">
                    ×
                </button>
            </div>
        `;
        
        document.body.appendChild(monitorPanel);
        
        // 绑定事件
        document.getElementById('toggle-optimization').onclick = () => this.toggleOptimization();
        document.getElementById('clear-stats').onclick = () => this.clearStats();
        document.getElementById('close-monitor').onclick = () => this.stopMonitoring();
    }

    /**
     * 设置上传拦截
     */
    setupUploadInterception() {
        const self = this;
        
        // 拦截优化版本
        if (window.zcOptimized) {
            const originalOptimized = window.zcOptimized;
            window.zcOptimized = async function(...args) {
                const startTime = performance.now();
                const fileSize = args[0] ? args[0].size : 0;
                
                try {
                    const result = await originalOptimized.apply(this, args);
                    const endTime = performance.now();
                    const duration = endTime - startTime;
                    
                    self.recordUpload({
                        version: 'optimized',
                        duration: duration,
                        fileSize: fileSize,
                        fileName: args[0] ? args[0].name : 'unknown',
                        success: true
                    });
                    
                    return result;
                } catch (error) {
                    const endTime = performance.now();
                    const duration = endTime - startTime;
                    
                    self.recordUpload({
                        version: 'optimized',
                        duration: duration,
                        fileSize: fileSize,
                        fileName: args[0] ? args[0].name : 'unknown',
                        success: false,
                        error: error.message
                    });
                    
                    throw error;
                }
            };
        }
        
        // 拦截原版
        if (this.originalZc) {
            const originalZc = this.originalZc;
            const wrappedOriginal = async function(...args) {
                const startTime = performance.now();
                const fileSize = args[0] ? args[0].size : 0;
                
                try {
                    const result = await originalZc.apply(this, args);
                    const endTime = performance.now();
                    const duration = endTime - startTime;
                    
                    self.recordUpload({
                        version: 'original',
                        duration: duration,
                        fileSize: fileSize,
                        fileName: args[0] ? args[0].name : 'unknown',
                        success: true
                    });
                    
                    return result;
                } catch (error) {
                    const endTime = performance.now();
                    const duration = endTime - startTime;
                    
                    self.recordUpload({
                        version: 'original',
                        duration: duration,
                        fileSize: fileSize,
                        fileName: args[0] ? args[0].name : 'unknown',
                        success: false,
                        error: error.message
                    });
                    
                    throw error;
                }
            };
            
            // 保存包装后的原版函数
            this.wrappedOriginal = wrappedOriginal;
        }
    }

    /**
     * 记录上传数据
     */
    recordUpload(data) {
        this.uploadStats.push({
            ...data,
            timestamp: Date.now()
        });
        
        // 只保留最近20次上传记录
        if (this.uploadStats.length > 20) {
            this.uploadStats = this.uploadStats.slice(-20);
        }
        
        this.updateUI();
        
        console.log('📊 [性能监控] 上传记录:', data);
    }

    /**
     * 更新UI显示
     */
    updateUI() {
        const statsDiv = document.getElementById('upload-stats');
        if (!statsDiv) return;
        
        const optimizedStats = this.uploadStats.filter(s => s.version === 'optimized' && s.success);
        const originalStats = this.uploadStats.filter(s => s.version === 'original' && s.success);
        
        let html = '';
        
        if (optimizedStats.length > 0) {
            const avgOptimized = optimizedStats.reduce((sum, s) => sum + s.duration, 0) / optimizedStats.length;
            html += `<div style="color: #4CAF50;">✅ 优化版: ${optimizedStats.length}次, 平均${(avgOptimized/1000).toFixed(2)}s</div>`;
        }
        
        if (originalStats.length > 0) {
            const avgOriginal = originalStats.reduce((sum, s) => sum + s.duration, 0) / originalStats.length;
            html += `<div style="color: #FF9800;">⚠️ 原版: ${originalStats.length}次, 平均${(avgOriginal/1000).toFixed(2)}s</div>`;
        }
        
        if (optimizedStats.length > 0 && originalStats.length > 0) {
            const avgOptimized = optimizedStats.reduce((sum, s) => sum + s.duration, 0) / optimizedStats.length;
            const avgOriginal = originalStats.reduce((sum, s) => sum + s.duration, 0) / originalStats.length;
            const improvement = ((avgOriginal - avgOptimized) / avgOriginal * 100).toFixed(1);
            html += `<div style="color: #2196F3; font-weight: bold;">🚀 性能提升: ${improvement}%</div>`;
        }
        
        // 显示最近的上传
        const recent = this.uploadStats.slice(-3);
        if (recent.length > 0) {
            html += '<div style="margin-top: 8px; font-size: 10px; color: #ccc;">最近上传:</div>';
            recent.forEach(stat => {
                const icon = stat.success ? '✅' : '❌';
                const version = stat.version === 'optimized' ? '优化' : '原版';
                const size = (stat.fileSize / 1024 / 1024).toFixed(1);
                html += `<div style="font-size: 10px;">${icon} ${version} ${stat.fileName} (${size}MB) ${(stat.duration/1000).toFixed(2)}s</div>`;
            });
        }
        
        statsDiv.innerHTML = html || '<div>等待上传测试...</div>';
    }

    /**
     * 切换优化模式
     */
    toggleOptimization() {
        const button = document.getElementById('toggle-optimization');
        
        if (window.zc === window.zcOptimized) {
            // 切换到原版
            window.zc = this.wrappedOriginal || this.originalZc;
            button.textContent = '切换到优化版';
            button.style.background = '#4CAF50';
            console.log('🔄 [性能监控] 已切换到原版上传');
        } else {
            // 切换到优化版
            window.zc = window.zcOptimized;
            button.textContent = '切换到原版上传';
            button.style.background = '#2196F3';
            console.log('🔄 [性能监控] 已切换到优化版上传');
        }
    }

    /**
     * 清除统计数据
     */
    clearStats() {
        this.uploadStats = [];
        this.updateUI();
        console.log('🗑️ [性能监控] 统计数据已清除');
    }

    /**
     * 停止监控
     */
    stopMonitoring() {
        if (!this.isMonitoring) return;
        
        this.isMonitoring = false;
        
        // 移除UI
        const panel = document.getElementById('upload-performance-monitor');
        if (panel) {
            panel.remove();
        }
        
        // 恢复原始函数
        if (window.zcOptimized && this.originalZc) {
            window.zc = window.zcOptimized; // 保持优化版本
        }
        
        console.log('🛑 [性能监控] 监控已停止');
    }
}

// 创建全局监控实例
window.uploadPerformanceMonitor = new UploadPerformanceMonitor();

// 自动启动监控（延迟启动，确保其他模块已加载）
setTimeout(() => {
    if (window.zcOptimized) {
        window.uploadPerformanceMonitor.startMonitoring();
        console.log('🚀 [性能监控] 自动启动性能监控');
    }
}, 3000);

console.log('📊 [性能监控] 性能监控模块已加载');
