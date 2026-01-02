/**
 * 验证克隆间隔修复
 * 在浏览器控制台运行此脚本来验证克隆时间间隔是否正常工作
 */

(function() {
    console.log('========================================');
    console.log('🔍 验证克隆间隔修复');
    console.log('========================================');
    
    // 1. 检查滑块元素
    const slider = document.getElementById('range_clona_tempo');
    console.log('\n📋 步骤1: 检查滑块元素');
    console.log('  滑块元素:', slider ? '✅ 存在' : '❌ 不存在');
    
    if (!slider) {
        console.log('  ⚠️ 请先打开群组工具对话框');
        return;
    }
    
    // 2. 检查 ionRangeSlider 实例
    console.log('\n📋 步骤2: 检查 ionRangeSlider 实例');
    if (typeof jQuery !== 'undefined' && jQuery.fn.ionRangeSlider) {
        const sliderInstance = jQuery(slider).data('ionRangeSlider');
        console.log('  ionRangeSlider 实例:', sliderInstance ? '✅ 存在' : '❌ 不存在');
        
        if (sliderInstance && sliderInstance.result) {
            console.log('  滑块结果:', sliderInstance.result);
            console.log('  - from:', sliderInstance.result.from);
            console.log('  - to:', sliderInstance.result.to);
        }
    } else {
        console.log('  ⚠️ jQuery 或 ionRangeSlider 未加载');
    }
    
    // 3. 测试 getSliderValue 方法
    console.log('\n📋 步骤3: 测试 getSliderValue 方法');
    if (window.toolsForGroups && window.toolsForGroups.getSliderValue) {
        const timeRange = window.toolsForGroups.getSliderValue('range_clona_tempo');
        console.log('  getSliderValue 返回值:', timeRange);
        console.log('  - from:', timeRange.from);
        console.log('  - to:', timeRange.to);
    } else {
        console.log('  ⚠️ toolsForGroups 实例未找到');
    }
    
    // 4. 测试 CloneGroupCore.calculateDelay 方法
    console.log('\n📋 步骤4: 测试 CloneGroupCore.calculateDelay 方法');
    if (window.CloneGroupCore && window.CloneGroupCore.calculateDelay) {
        const testRange = { from: 10, to: 23 };
        console.log('  测试范围:', testRange);
        
        for (let i = 0; i < 5; i++) {
            const delay = window.CloneGroupCore.calculateDelay(testRange);
            console.log(`  随机延迟 #${i + 1}: ${delay / 1000} 秒`);
        }
    } else {
        console.log('  ⚠️ CloneGroupCore 实例未找到');
    }
    
    console.log('\n========================================');
    console.log('✅ 验证完成');
    console.log('========================================');
    console.log('\n💡 如果所有检查都通过，克隆间隔应该正常工作。');
    console.log('   尝试克隆多个群组（设置克隆数量 > 1）来验证。');
})();
