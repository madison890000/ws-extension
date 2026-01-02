/**
 * 诊断 myStatus 对象结构
 * 找出正确的获取状态消息列表的方法
 */

(function() {
    'use strict';

    console.log('=== myStatus 对象结构诊断工具 ===');

    setTimeout(() => {
        try {
            // 加载模块
            const loadModule = (name) => {
                try {
                    if (typeof window.require === 'function') {
                        return window.require(name);
                    }
                } catch (e) {
                    return null;
                }
            };

            const StatusCollectionModule = loadModule('WAWebStatusCollection');

            if (!StatusCollectionModule?.StatusCollection) {
                console.log('❌ StatusCollection 模块不可用');
                return;
            }

            const StatusCollection = StatusCollectionModule.StatusCollection;
            const myStatus = StatusCollection.getMyStatus?.();

            if (!myStatus) {
                console.log('❌ 没有找到 myStatus');
                return;
            }

            console.log('✅ 获取到 myStatus');
            console.log('\n=== myStatus 对象分析 ===');

            // 1. 查看所有属性
            console.log('\n1. myStatus 的所有属性:');
            const props = Object.keys(myStatus);
            console.log('   属性列表:', props);
            props.forEach(prop => {
                const value = myStatus[prop];
                const type = Array.isArray(value) ? 'array' : typeof value;
                const length = value?.length || value?.size || 'N/A';
                console.log(`   - ${prop}: ${type} (length/size: ${length})`);
            });

            // 2. 查看原型方法
            console.log('\n2. myStatus 的原型方法:');
            const methods = Object.getOwnPropertyNames(Object.getPrototypeOf(myStatus));
            console.log('   方法列表:', methods);

            // 3. 尝试不同的方式获取消息
            console.log('\n3. 尝试获取状态消息:');

            // 方式1: msgs 属性
            if (myStatus.msgs !== undefined) {
                console.log('   ✅ myStatus.msgs 存在');
                console.log('      类型:', myStatus.msgs?.constructor?.name);
                console.log('      是否是数组:', Array.isArray(myStatus.msgs));
                console.log('      是否是 Map:', myStatus.msgs instanceof Map);

                if (myStatus.msgs?.getModelsArray) {
                    const msgs = myStatus.msgs.getModelsArray();
                    console.log('      getModelsArray():', msgs?.length, '条消息');
                }

                if (myStatus.msgs?.models) {
                    console.log('      models:', myStatus.msgs.models?.length || myStatus.msgs.models?.size);
                }
            } else {
                console.log('   ❌ myStatus.msgs 不存在 (undefined)');
            }

            // 方式2: _msgs 属性
            if (myStatus._msgs !== undefined) {
                console.log('   ✅ myStatus._msgs 存在');
                console.log('      类型:', myStatus._msgs?.constructor?.name);
            } else {
                console.log('   ❌ myStatus._msgs 不存在');
            }

            // 方式3: messages 属性
            if (myStatus.messages !== undefined) {
                console.log('   ✅ myStatus.messages 存在');
                console.log('      类型:', myStatus.messages?.constructor?.name);
                console.log('      长度:', myStatus.messages?.length || myStatus.messages?.size);
            } else {
                console.log('   ❌ myStatus.messages 不存在');
            }

            // 方式4: 直接是数组
            if (Array.isArray(myStatus)) {
                console.log('   ✅ myStatus 本身就是数组');
                console.log('      长度:', myStatus.length);
            }

            // 方式5: 查找所有可能包含消息的属性
            console.log('\n4. 查找所有可能包含消息的属性:');
            for (const prop of props) {
                const value = myStatus[prop];
                if (value && typeof value === 'object') {
                    if (Array.isArray(value) && value.length > 0) {
                        console.log(`   ✅ ${prop} 是数组，长度: ${value.length}`);
                        console.log('      第一个元素:', value[0]);
                    } else if (value instanceof Map && value.size > 0) {
                        console.log(`   ✅ ${prop} 是 Map，大小: ${value.size}`);
                        console.log('      第一个元素:', Array.from(value.values())[0]);
                    } else if (value.getModelsArray) {
                        const models = value.getModelsArray();
                        console.log(`   ✅ ${prop} 有 getModelsArray 方法，返回: ${models?.length} 条`);
                        if (models?.length > 0) {
                            console.log('      第一个元素:', models[0]);
                        }
                    }
                }
            }

            // 方式6: 使用 WUPE API
            console.log('\n5. 尝试使用 WUPE API:');
            if (window.WUPE?.status?.getAck) {
                console.log('   ✅ WUPE.status.getAck 可用');
                window.WUPE.status.getAck().then(result => {
                    console.log('   WUPE.status.getAck() 结果:', result);
                }).catch(e => {
                    console.log('   WUPE.status.getAck() 失败:', e.message);
                });
            } else {
                console.log('   ❌ WUPE.status.getAck 不可用');
            }

            // 方式7: 使用 WPP API
            console.log('\n6. 尝试使用 WPP API:');
            if (window.WPP?.status?.getMyStatus) {
                console.log('   ✅ WPP.status.getMyStatus 可用');
                window.WPP.status.getMyStatus().then(result => {
                    console.log('   WPP.status.getMyStatus() 结果:', result);
                    if (result) {
                        console.log('   结果的所有属性:', Object.keys(result));
                    }
                }).catch(e => {
                    console.log('   WPP.status.getMyStatus() 失败:', e.message);
                });
            } else {
                console.log('   ❌ WPP.status.getMyStatus 不可用');
            }

            // 方式8: 直接查看 StatusCollection 的其他方法
            console.log('\n7. StatusCollection 的所有方法:');
            const collectionMethods = Object.getOwnPropertyNames(StatusCollection);
            console.log('   方法列表:', collectionMethods);

            // 尝试调用其他可能的方法
            if (StatusCollection.getModelsArray) {
                const models = StatusCollection.getModelsArray();
                console.log('   StatusCollection.getModelsArray():', models?.length);
            }

            if (StatusCollection.models) {
                console.log('   StatusCollection.models:', StatusCollection.models?.length || StatusCollection.models?.size);
            }

            // 方式9: 查看 myStatus 的完整结构
            console.log('\n8. myStatus 完整结构（JSON）:');
            try {
                // 尝试序列化（可能会失败）
                const serialized = JSON.stringify(myStatus, (key, value) => {
                    if (typeof value === 'function') return '[Function]';
                    if (value instanceof Map) return `[Map size=${value.size}]`;
                    if (value instanceof Set) return `[Set size=${value.size}]`;
                    return value;
                }, 2);
                console.log(serialized);
            } catch (e) {
                console.log('   无法序列化，直接输出对象:', myStatus);
            }

        } catch (error) {
            console.error('诊断过程出错:', error);
        }
    }, 3000);

})();
