/**
 * 测试克隆间隔功能
 * Test Clone Interval Feature
 * 
 * 使用方法：在浏览器控制台运行此脚本
 */

(function() {
    'use strict';
    
    console.log('='.repeat(60));
    console.log('🧪 克隆间隔功能测试工具');
    console.log('='.repeat(60));
    
    // 检查 ToolsForGroups 是否存在
    if (!window.ToolsForGroups) {
        console.error('❌ ToolsForGroups 未找到');
        console.log('请确保群组工具已加载');
        return;
    }
    
    // 创建测试实例
    const toolsForGroups = new ToolsForGroups();
    
    console.log('✅ ToolsForGroups 已加载');
    
    // 测试函数
    const tests = {
        /**
         * 测试1：检查滑块是否存在
         */
        testSliderExists: function() {
            console.log('\n📋 测试1：检查克隆间隔滑块');
            console.log('-'.repeat(60));
            
            const slider = document.getElementById('range_clona_tempo');
            
            if (slider) {
                console.log('✅ 滑块元素已找到');
                console.log('  ID:', slider.id);
                console.log('  类型:', slider.type);
                console.log('  值:', slider.value);
            } else {
                console.error('❌ 滑块元素未找到');
                console.log('请打开群组工具的"克隆群组"标签');
            }
        },
        
        /**
         * 测试2：检查 ionRangeSlider 是否初始化
         */
        testSliderInitialized: function() {
            console.log('\n📋 测试2：检查 ionRangeSlider 初始化');
            console.log('-'.repeat(60));
            
            const slider = document.getElementById('range_clona_tempo');
            
            if (!slider) {
                console.error('❌ 滑块元素未找到');
                return;
            }
            
            if (typeof jQuery === 'undefined') {
                console.error('❌ jQuery 未加载');
                return;
            }
            
            if (!jQuery.fn.ionRangeSlider) {
                console.error('❌ ionRangeSlider 插件未加载');
                return;
            }
            
            const sliderInstance = jQuery(slider).data('ionRangeSlider');
            
            if (sliderInstance) {
                console.log('✅ ionRangeSlider 已初始化');
                console.log('  实例:', sliderInstance);
                console.log('  结果:', sliderInstance.result);
                console.log('  from:', sliderInstance.result.from);
                console.log('  to:', sliderInstance.result.to);
            } else {
                console.error('❌ ionRangeSlider 未初始化');
                console.log('请打开群组工具的"克隆群组"标签');
            }
        },
        
        /**
         * 测试3：测试 getSliderValue 方法
         */
        testGetSliderValue: function() {
            console.log('\n📋 测试3：测试 getSliderValue 方法');
            console.log('-'.repeat(60));
            
            const timeRange = toolsForGroups.getSliderValue('range_clona_tempo');
            
            console.log('✅ getSliderValue 返回值:');
            console.log('  类型:', typeof timeRange);
            console.log('  值:', timeRange);
            
            if (timeRange && typeof timeRange === 'object') {
                console.log('  from:', timeRange.from, '秒');
                console.log('  to:', timeRange.to, '秒');
                
                if (timeRange.from && timeRange.to) {
                    console.log('✅ 成功获取时间范围');
                } else {
                    console.warn('⚠️ 时间范围值异常');
                }
            } else {
                console.error('❌ 返回值格式错误');
            }
        },
        
        /**
         * 测试4：测试随机延迟生成
         */
        testRandomDelay: function() {
            console.log('\n📋 测试4：测试随机延迟生成');
            console.log('-'.repeat(60));
            
            const timeRange = toolsForGroups.getSliderValue('range_clona_tempo');
            
            if (!timeRange || !timeRange.from || !timeRange.to) {
                console.error('❌ 无法获取时间范围');
                return;
            }
            
            const minDelay = timeRange.from;
            const maxDelay = timeRange.to;
            
            console.log(`时间范围: ${minDelay}秒 — ${maxDelay}秒`);
            console.log('\n生成10个随机延迟：');
            
            const delays = [];
            for (let i = 0; i < 10; i++) {
                const randomDelay = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;
                delays.push(randomDelay);
                console.log(`  ${i + 1}. ${randomDelay} 秒`);
            }
            
            // 统计
            const min = Math.min(...delays);
            const max = Math.max(...delays);
            const avg = (delays.reduce((a, b) => a + b, 0) / delays.length).toFixed(1);
            
            console.log('\n统计：');
            console.log(`  最小值: ${min} 秒`);
            console.log(`  最大值: ${max} 秒`);
            console.log(`  平均值: ${avg} 秒`);
            
            if (min >= minDelay && max <= maxDelay) {
                console.log('✅ 所有延迟都在范围内');
            } else {
                console.error('❌ 有延迟超出范围');
            }
        },
        
        /**
         * 测试5：模拟克隆流程（不实际创建群组）
         */
        testCloneFlow: async function() {
            console.log('\n📋 测试5：模拟克隆流程');
            console.log('-'.repeat(60));
            
            const timeRange = toolsForGroups.getSliderValue('range_clona_tempo');
            
            if (!timeRange || !timeRange.from || !timeRange.to) {
                console.error('❌ 无法获取时间范围');
                return;
            }
            
            const count = 3;
            const minDelay = timeRange.from;
            const maxDelay = timeRange.to;
            
            console.log(`模拟克隆 ${count} 个群组`);
            console.log(`时间范围: ${minDelay}秒 — ${maxDelay}秒\n`);
            
            for (let i = 0; i < count; i++) {
                const currentIndex = i + 1;
                console.log(`[${currentIndex}/${count}] 克隆群组...`);
                
                // 模拟创建群组（延迟1秒）
                await new Promise(resolve => setTimeout(resolve, 1000));
                console.log(`[${currentIndex}/${count}] ✅ 群组创建成功`);
                
                // 计算随机延迟
                if (currentIndex < count) {
                    const randomDelay = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;
                    console.log(`[${currentIndex}/${count}] ⏳ 等待 ${randomDelay} 秒（范围: ${minDelay}-${maxDelay}秒）...`);
                    
                    // 模拟延迟（实际延迟 randomDelay/10 秒，加快测试）
                    await new Promise(resolve => setTimeout(resolve, randomDelay * 100));
                    console.log(`[${currentIndex}/${count}] ✅ 延迟完成\n`);
                }
            }
            
            console.log('✅ 模拟克隆流程完成');
        },
        
        /**
         * 测试6：检查滑块设置
         */
        testSliderSettings: function() {
            console.log('\n📋 测试6：检查滑块设置');
            console.log('-'.repeat(60));
            
            const slider = document.getElementById('range_clona_tempo');
            
            if (!slider) {
                console.error('❌ 滑块元素未找到');
                return;
            }
            
            if (typeof jQuery === 'undefined' || !jQuery.fn.ionRangeSlider) {
                console.error('❌ ionRangeSlider 不可用');
                return;
            }
            
            const sliderInstance = jQuery(slider).data('ionRangeSlider');
            
            if (!sliderInstance) {
                console.error('❌ 滑块未初始化');
                return;
            }
            
            console.log('✅ 滑块配置：');
            console.log('  类型:', sliderInstance.options.type);
            console.log('  最小值:', sliderInstance.options.min);
            console.log('  最大值:', sliderInstance.options.max);
            console.log('  当前 from:', sliderInstance.result.from);
            console.log('  当前 to:', sliderInstance.result.to);
            console.log('  后缀:', sliderInstance.options.postfix);
        },
        
        /**
         * 运行所有测试
         */
        runAll: async function() {
            console.log('\n🚀 运行所有测试...\n');
            
            this.testSliderExists();
            await new Promise(resolve => setTimeout(resolve, 500));
            
            this.testSliderInitialized();
            await new Promise(resolve => setTimeout(resolve, 500));
            
            this.testGetSliderValue();
            await new Promise(resolve => setTimeout(resolve, 500));
            
            this.testRandomDelay();
            await new Promise(resolve => setTimeout(resolve, 500));
            
            this.testSliderSettings();
            await new Promise(resolve => setTimeout(resolve, 500));
            
            await this.testCloneFlow();
            
            console.log('\n✅ 所有测试完成');
        }
    };
    
    // 暴露测试函数到全局
    window.testCloneInterval = tests;
    
    // 显示使用说明
    console.log('\n' + '='.repeat(60));
    console.log('📖 使用说明');
    console.log('='.repeat(60));
    console.log('\n在控制台中运行以下命令进行测试：\n');
    console.log('// 检查滑块是否存在');
    console.log('testCloneInterval.testSliderExists();\n');
    console.log('// 检查滑块是否初始化');
    console.log('testCloneInterval.testSliderInitialized();\n');
    console.log('// 测试 getSliderValue 方法');
    console.log('testCloneInterval.testGetSliderValue();\n');
    console.log('// 测试随机延迟生成');
    console.log('testCloneInterval.testRandomDelay();\n');
    console.log('// 模拟克隆流程');
    console.log('testCloneInterval.testCloneFlow();\n');
    console.log('// 检查滑块设置');
    console.log('testCloneInterval.testSliderSettings();\n');
    console.log('// 运行所有测试');
    console.log('testCloneInterval.runAll();\n');
    console.log('='.repeat(60));
    
    console.log('\n💡 提示：请先打开群组工具的"克隆群组"标签');
    
})();
