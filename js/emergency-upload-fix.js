/**
 * 紧急上传优化修复
 * 直接在控制台运行的快速修复脚本
 */

(function emergencyUploadFix() {
    console.log('🚨 [紧急修复] 开始应用上传优化...');
    
    // 检查是否已经有优化版本
    if (typeof window.zcOptimized === 'function') {
        window.zc = window.zcOptimized;
        console.log('✅ [紧急修复] 已切换到优化版本');
        return;
    }
    
    // 如果没有优化版本，创建一个简化的优化版本
    if (typeof window.zc === 'function') {
        const originalZc = window.zc;
        
        window.zc = async function optimizedZc(file, caption = '', hash, asDocument = false) {
            console.log('🚀 [紧急优化] 开始上传:', file.name, '大小:', (file.size / 1024 / 1024).toFixed(2) + 'MB');
            const startTime = performance.now();
            
            try {
                // 简化版并行处理
                const result = await Promise.race([
                    originalZc.call(this, file, caption, hash, asDocument),
                    new Promise((_, reject) => 
                        setTimeout(() => reject(new Error('上传超时')), 30000)
                    )
                ]);
                
                const duration = (performance.now() - startTime) / 1000;
                console.log('✅ [紧急优化] 上传完成，耗时:', duration.toFixed(2) + 's');
                
                return result;
            } catch (error) {
                const duration = (performance.now() - startTime) / 1000;
                console.error('❌ [紧急优化] 上传失败，耗时:', duration.toFixed(2) + 's', error);
                throw error;
            }
        };
        
        console.log('✅ [紧急修复] 已应用简化优化版本');
    } else {
        console.error('❌ [紧急修复] 未找到zc函数');
    }
})();

// 创建快速诊断函数
window.quickDiagnostic = function() {
    console.log('🔍 [快速诊断] 开始诊断...');
    
    const results = {
        zcFunction: typeof window.zc,
        zcOptimized: typeof window.zcOptimized,
        wupe: typeof window.WUPE,
        wupe2: typeof window.WUPE2,
        networkOnline: navigator.onLine,
        memory: performance.memory ? {
            used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024) + 'MB',
            total: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024) + 'MB'
        } : 'unavailable'
    };
    
    console.table(results);
    
    // 检查网络速度
    if (navigator.connection) {
        console.log('🌐 [网络信息]', {
            type: navigator.connection.effectiveType,
            downlink: navigator.connection.downlink + 'Mbps',
            rtt: navigator.connection.rtt + 'ms'
        });
    }
    
    return results;
};

console.log('🚨 [紧急修复] 修复脚本已加载');
console.log('💡 [使用说明] 运行 window.quickDiagnostic() 进行快速诊断');
