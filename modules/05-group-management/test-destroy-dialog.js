/**
 * 测试销毁群组确认对话框
 * Test Destroy Group Confirmation Dialog
 * 
 * 使用方法：在浏览器控制台运行此脚本
 */

(function() {
    'use strict';
    
    console.log('='.repeat(60));
    console.log('🧪 销毁群组确认对话框测试工具');
    console.log('='.repeat(60));
    
    // 检查 SweetAlert2 是否可用
    if (typeof Swal === 'undefined') {
        console.error('❌ SweetAlert2 未加载');
        console.log('请确保页面已加载 SweetAlert2 库');
        return;
    }
    
    console.log('✅ SweetAlert2 已加载');
    
    // 测试函数
    const tests = {
        /**
         * 测试1：显示单个群组销毁确认对话框
         */
        testSingleGroup: async function() {
            console.log('\n📋 测试1：单个群组销毁确认');
            console.log('-'.repeat(60));
            
            const result = await Swal.fire({
                title: '⚠️ 确认销毁群组',
                html: `
                    <div style="text-align: left; padding: 10px;">
                        <p style="font-size: 16px; margin-bottom: 10px;">
                            <strong>即将销毁 1 个群组</strong>
                        </p>
                        <p style="color: #dc3545; font-size: 14px; margin-bottom: 5px;">
                            ⚠️ 警告：此操作不可撤销！
                        </p>
                        <p style="color: #6c757d; font-size: 13px;">
                            群组将被永久删除，您将退出这些群组。
                        </p>
                    </div>
                `,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#dc3545',
                cancelButtonColor: '#6c757d',
                confirmButtonText: '确认销毁',
                cancelButtonText: '取消',
                reverseButtons: true,
                focusCancel: true,
                allowOutsideClick: false,
                allowEscapeKey: true
            });
            
            if (result.isConfirmed) {
                console.log('✅ 用户点击了"确认销毁"');
                Swal.fire('测试', '这是测试，实际不会销毁群组', 'info');
            } else if (result.isDismissed) {
                console.log('❌ 用户点击了"取消"或关闭');
                Swal.fire('已取消', '销毁操作已取消', 'info');
            }
        },
        
        /**
         * 测试2：显示多个群组销毁确认对话框
         */
        testMultipleGroups: async function() {
            console.log('\n📋 测试2：多个群组销毁确认');
            console.log('-'.repeat(60));
            
            const count = 3;
            
            const result = await Swal.fire({
                title: '⚠️ 确认销毁群组',
                html: `
                    <div style="text-align: left; padding: 10px;">
                        <p style="font-size: 16px; margin-bottom: 10px;">
                            <strong>即将销毁 ${count} 个群组</strong>
                        </p>
                        <p style="color: #dc3545; font-size: 14px; margin-bottom: 5px;">
                            ⚠️ 警告：此操作不可撤销！
                        </p>
                        <p style="color: #6c757d; font-size: 13px;">
                            群组将被永久删除，您将退出这些群组。
                        </p>
                    </div>
                `,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#dc3545',
                cancelButtonColor: '#6c757d',
                confirmButtonText: '确认销毁',
                cancelButtonText: '取消',
                reverseButtons: true,
                focusCancel: true,
                allowOutsideClick: false,
                allowEscapeKey: true
            });
            
            if (result.isConfirmed) {
                console.log('✅ 用户点击了"确认销毁"');
                Swal.fire('测试', '这是测试，实际不会销毁群组', 'info');
            } else if (result.isDismissed) {
                console.log('❌ 用户点击了"取消"或关闭');
                Swal.fire('已取消', '销毁操作已取消', 'info');
            }
        },
        
        /**
         * 测试3：测试按钮布局
         */
        testButtonLayout: async function() {
            console.log('\n📋 测试3：按钮布局测试');
            console.log('-'.repeat(60));
            
            console.log('测试配置:');
            console.log('  - reverseButtons: true (取消在左，确认在右)');
            console.log('  - focusCancel: true (默认焦点在取消按钮)');
            console.log('  - 取消按钮颜色: 灰色 (#6c757d)');
            console.log('  - 确认按钮颜色: 红色 (#dc3545)');
            
            const result = await Swal.fire({
                title: '按钮布局测试',
                text: '请观察按钮的位置和颜色',
                icon: 'question',
                showCancelButton: true,
                confirmButtonColor: '#dc3545',
                cancelButtonColor: '#6c757d',
                confirmButtonText: '确认销毁',
                cancelButtonText: '取消',
                reverseButtons: true,
                focusCancel: true
            });
            
            console.log('用户选择:', result.isConfirmed ? '确认' : '取消');
        },
        
        /**
         * 测试4：测试交互行为
         */
        testInteraction: async function() {
            console.log('\n📋 测试4：交互行为测试');
            console.log('-'.repeat(60));
            
            console.log('测试配置:');
            console.log('  - allowOutsideClick: false (不允许点击外部关闭)');
            console.log('  - allowEscapeKey: true (允许 ESC 键关闭)');
            console.log('\n请尝试:');
            console.log('  1. 点击对话框外部 (应该无效)');
            console.log('  2. 按 ESC 键 (应该关闭)');
            console.log('  3. 点击取消按钮 (应该关闭)');
            
            const result = await Swal.fire({
                title: '交互行为测试',
                html: `
                    <div style="text-align: left;">
                        <p>请尝试以下操作：</p>
                        <ul>
                            <li>点击对话框外部 ❌</li>
                            <li>按 ESC 键 ✅</li>
                            <li>点击取消按钮 ✅</li>
                        </ul>
                    </div>
                `,
                icon: 'info',
                showCancelButton: true,
                confirmButtonColor: '#3085d6',
                cancelButtonColor: '#6c757d',
                confirmButtonText: '确定',
                cancelButtonText: '取消',
                allowOutsideClick: false,
                allowEscapeKey: true
            });
            
            if (result.isDismissed) {
                if (result.dismiss === Swal.DismissReason.cancel) {
                    console.log('✅ 用户点击了取消按钮');
                } else if (result.dismiss === Swal.DismissReason.esc) {
                    console.log('✅ 用户按了 ESC 键');
                } else {
                    console.log('❓ 其他关闭方式:', result.dismiss);
                }
            }
        },
        
        /**
         * 测试5：模拟完整流程
         */
        testFullFlow: async function() {
            console.log('\n📋 测试5：完整流程模拟');
            console.log('-'.repeat(60));
            
            // 步骤1：显示确认对话框
            console.log('步骤1：显示确认对话框');
            const result = await Swal.fire({
                title: '⚠️ 确认销毁群组',
                html: `
                    <div style="text-align: left; padding: 10px;">
                        <p style="font-size: 16px; margin-bottom: 10px;">
                            <strong>即将销毁 2 个群组</strong>
                        </p>
                        <p style="color: #dc3545; font-size: 14px; margin-bottom: 5px;">
                            ⚠️ 警告：此操作不可撤销！
                        </p>
                        <p style="color: #6c757d; font-size: 13px;">
                            群组将被永久删除，您将退出这些群组。
                        </p>
                    </div>
                `,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#dc3545',
                cancelButtonColor: '#6c757d',
                confirmButtonText: '确认销毁',
                cancelButtonText: '取消',
                reverseButtons: true,
                focusCancel: true,
                allowOutsideClick: false,
                allowEscapeKey: true
            });
            
            if (!result.isConfirmed) {
                console.log('步骤2：用户取消操作');
                await Swal.fire({
                    title: '已取消',
                    text: '销毁操作已取消',
                    icon: 'info',
                    confirmButtonText: '确定'
                });
                return;
            }
            
            // 步骤2：模拟销毁过程
            console.log('步骤2：开始销毁群组');
            
            // 显示进度
            Swal.fire({
                title: '正在销毁...',
                html: '正在销毁群组，请稍候...',
                allowOutsideClick: false,
                allowEscapeKey: false,
                didOpen: () => {
                    Swal.showLoading();
                }
            });
            
            // 模拟延迟
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            // 步骤3：显示结果
            console.log('步骤3：显示结果');
            await Swal.fire({
                title: '全部完成',
                html: `
                    <div style="text-align: left;">
                        <p><strong>销毁完成</strong></p>
                        <p>✅ 成功: 2 个</p>
                        <p>❌ 失败: 0 个</p>
                    </div>
                `,
                icon: 'success',
                confirmButtonText: '确定'
            });
            
            console.log('✅ 完整流程测试完成');
        },
        
        /**
         * 运行所有测试
         */
        runAll: async function() {
            console.log('\n🚀 运行所有测试...\n');
            
            await this.testSingleGroup();
            await new Promise(resolve => setTimeout(resolve, 500));
            
            await this.testMultipleGroups();
            await new Promise(resolve => setTimeout(resolve, 500));
            
            await this.testButtonLayout();
            await new Promise(resolve => setTimeout(resolve, 500));
            
            await this.testInteraction();
            await new Promise(resolve => setTimeout(resolve, 500));
            
            await this.testFullFlow();
            
            console.log('\n✅ 所有测试完成');
        }
    };
    
    // 暴露测试函数到全局
    window.testDestroyDialog = tests;
    
    // 显示使用说明
    console.log('\n' + '='.repeat(60));
    console.log('📖 使用说明');
    console.log('='.repeat(60));
    console.log('\n在控制台中运行以下命令进行测试：\n');
    console.log('// 测试单个群组');
    console.log('testDestroyDialog.testSingleGroup();\n');
    console.log('// 测试多个群组');
    console.log('testDestroyDialog.testMultipleGroups();\n');
    console.log('// 测试按钮布局');
    console.log('testDestroyDialog.testButtonLayout();\n');
    console.log('// 测试交互行为');
    console.log('testDestroyDialog.testInteraction();\n');
    console.log('// 测试完整流程');
    console.log('testDestroyDialog.testFullFlow();\n');
    console.log('// 运行所有测试');
    console.log('testDestroyDialog.runAll();\n');
    console.log('='.repeat(60));
    
})();
