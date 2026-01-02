/**
 * 同步管理器类型测试
 * Sync Manager Types Tests
 * 
 * **Feature: api-local-storage-sync, Property 2: Serialization Round-Trip**
 * **Validates: Requirements 6.1, 6.2, 6.3**
 */

import fc from 'fast-check';
import {
    createSyncData,
    createSyncOperation,
    createSyncResult,
    createSyncStatusInfo,
    createLoadResult,
    isValidSyncData,
    isValidSyncOperation,
    isValidSyncStatusInfo,
    serializeSyncData,
    deserializeSyncData,
    serializeSyncOperation,
    deserializeSyncOperation,
    generateOperationId,
    generateChecksum,
    syncDataEquals,
    cloneSyncData
} from '../../modules/sync-manager/types.js';

// ============================================
// 生成器 - 用于属性测试
// ============================================

/**
 * 生成有效的 SyncData 对象
 */
const syncDataArbitrary = fc.record({
    key: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
    value: fc.oneof(
        fc.string(),
        fc.integer(),
        fc.boolean(),
        fc.constant(null),
        fc.array(fc.string()),
        fc.dictionary(fc.string(), fc.string())
    ),
    timestamp: fc.integer({ min: 1, max: Number.MAX_SAFE_INTEGER }),
    version: fc.integer({ min: 1, max: 1000 }),
    syncStatus: fc.constantFrom('synced', 'pending', 'conflict')
}).map(data => ({
    ...data,
    checksum: generateChecksum(data.value)
}));

/**
 * 生成有效的 SyncOperation 对象
 */
const syncOperationArbitrary = fc.record({
    id: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
    type: fc.constantFrom('create', 'update', 'delete'),
    key: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
    timestamp: fc.integer({ min: 1, max: Number.MAX_SAFE_INTEGER }),
    retryCount: fc.integer({ min: 0, max: 10 }),
    maxRetries: fc.integer({ min: 0, max: 10 })
}).chain(op => 
    fc.option(syncDataArbitrary, { nil: undefined }).map(data => ({
        ...op,
        data: data
    }))
);

// ============================================
// 属性测试 - Property 2: Serialization Round-Trip
// ============================================

describe('Sync Manager Types', () => {
    describe('Property 2: Serialization Round-Trip', () => {
        /**
         * **Feature: api-local-storage-sync, Property 2: Serialization Round-Trip**
         * **Validates: Requirements 6.1, 6.2, 6.3**
         * 
         * *For any* valid SyncData object, serializing to JSON and then 
         * deserializing should produce an equivalent object with all fields preserved.
         */
        test('SyncData serialization round-trip preserves all fields', () => {
            fc.assert(
                fc.property(syncDataArbitrary, (originalData) => {
                    // Serialize
                    const serialized = serializeSyncData(originalData);
                    
                    // Deserialize
                    const deserialized = deserializeSyncData(serialized);
                    
                    // Verify all fields are preserved
                    expect(deserialized.key).toBe(originalData.key);
                    expect(JSON.stringify(deserialized.value)).toBe(JSON.stringify(originalData.value));
                    expect(deserialized.timestamp).toBe(originalData.timestamp);
                    expect(deserialized.version).toBe(originalData.version);
                    expect(deserialized.syncStatus).toBe(originalData.syncStatus);
                    expect(deserialized.checksum).toBe(originalData.checksum);
                }),
                { numRuns: 100 }
            );
        });

        /**
         * **Feature: api-local-storage-sync, Property 2: Serialization Round-Trip**
         * **Validates: Requirements 6.1, 6.2, 6.3**
         */
        test('SyncOperation serialization round-trip preserves all fields', () => {
            fc.assert(
                fc.property(syncOperationArbitrary, (originalOp) => {
                    // Serialize
                    const serialized = serializeSyncOperation(originalOp);
                    
                    // Deserialize
                    const deserialized = deserializeSyncOperation(serialized);
                    
                    // Verify all fields are preserved
                    expect(deserialized.id).toBe(originalOp.id);
                    expect(deserialized.type).toBe(originalOp.type);
                    expect(deserialized.key).toBe(originalOp.key);
                    expect(deserialized.timestamp).toBe(originalOp.timestamp);
                    expect(deserialized.retryCount).toBe(originalOp.retryCount);
                    expect(deserialized.maxRetries).toBe(originalOp.maxRetries);
                    
                    if (originalOp.data) {
                        expect(JSON.stringify(deserialized.data)).toBe(JSON.stringify(originalOp.data));
                    }
                }),
                { numRuns: 100 }
            );
        });

        /**
         * 序列化后的字符串应该是有效的 JSON
         */
        test('Serialized SyncData is valid JSON', () => {
            fc.assert(
                fc.property(syncDataArbitrary, (data) => {
                    const serialized = serializeSyncData(data);
                    expect(() => JSON.parse(serialized)).not.toThrow();
                }),
                { numRuns: 100 }
            );
        });
    });

    // ============================================
    // 单元测试 - 工厂函数
    // ============================================

    describe('Factory Functions', () => {
        test('createSyncData creates valid SyncData', () => {
            const data = createSyncData('test-key', { foo: 'bar' });
            
            expect(data.key).toBe('test-key');
            expect(data.value).toEqual({ foo: 'bar' });
            expect(typeof data.timestamp).toBe('number');
            expect(data.version).toBe(1);
            expect(data.syncStatus).toBe('pending');
            expect(typeof data.checksum).toBe('string');
            expect(isValidSyncData(data)).toBe(true);
        });

        test('createSyncData with custom options', () => {
            const data = createSyncData('key', 'value', {
                timestamp: 1000,
                version: 5,
                syncStatus: 'synced'
            });
            
            expect(data.timestamp).toBe(1000);
            expect(data.version).toBe(5);
            expect(data.syncStatus).toBe('synced');
        });

        test('createSyncOperation creates valid SyncOperation', () => {
            const op = createSyncOperation('create', 'test-key');
            
            expect(op.type).toBe('create');
            expect(op.key).toBe('test-key');
            expect(typeof op.id).toBe('string');
            expect(op.id.startsWith('op_')).toBe(true);
            expect(op.retryCount).toBe(0);
            expect(op.maxRetries).toBe(3);
            expect(isValidSyncOperation(op)).toBe(true);
        });

        test('createSyncResult creates valid SyncResult', () => {
            const result = createSyncResult(true, {
                localSaved: true,
                remoteSaved: true
            });
            
            expect(result.success).toBe(true);
            expect(result.localSaved).toBe(true);
            expect(result.remoteSaved).toBe(true);
            expect(typeof result.timestamp).toBe('number');
        });

        test('createSyncStatusInfo creates valid SyncStatusInfo', () => {
            const status = createSyncStatusInfo('syncing', {
                pendingCount: 5
            });
            
            expect(status.state).toBe('syncing');
            expect(status.pendingCount).toBe(5);
            expect(status.lastSyncTime).toBeNull();
            expect(isValidSyncStatusInfo(status)).toBe(true);
        });

        test('createLoadResult creates valid LoadResult', () => {
            const result = createLoadResult(true, { data: 'test' }, {
                source: 'local'
            });
            
            expect(result.success).toBe(true);
            expect(result.data).toEqual({ data: 'test' });
            expect(result.source).toBe('local');
        });
    });

    // ============================================
    // 单元测试 - 验证函数
    // ============================================

    describe('Validation Functions', () => {
        test('isValidSyncData returns true for valid data', () => {
            const data = createSyncData('key', 'value');
            expect(isValidSyncData(data)).toBe(true);
        });

        test('isValidSyncData returns false for invalid data', () => {
            expect(isValidSyncData(null)).toBe(false);
            expect(isValidSyncData({})).toBe(false);
            expect(isValidSyncData({ key: '' })).toBe(false);
            expect(isValidSyncData({ key: 'k', timestamp: -1 })).toBe(false);
            expect(isValidSyncData({ key: 'k', timestamp: 1, version: 0 })).toBe(false);
            expect(isValidSyncData({ key: 'k', timestamp: 1, version: 1, syncStatus: 'invalid' })).toBe(false);
        });

        test('isValidSyncOperation returns true for valid operation', () => {
            const op = createSyncOperation('update', 'key');
            expect(isValidSyncOperation(op)).toBe(true);
        });

        test('isValidSyncOperation returns false for invalid operation', () => {
            expect(isValidSyncOperation(null)).toBe(false);
            expect(isValidSyncOperation({ id: '' })).toBe(false);
            expect(isValidSyncOperation({ id: 'x', type: 'invalid' })).toBe(false);
        });

        test('isValidSyncStatusInfo returns true for valid status', () => {
            const status = createSyncStatusInfo();
            expect(isValidSyncStatusInfo(status)).toBe(true);
        });

        test('isValidSyncStatusInfo returns false for invalid status', () => {
            expect(isValidSyncStatusInfo(null)).toBe(false);
            expect(isValidSyncStatusInfo({ state: 'invalid' })).toBe(false);
        });
    });

    // ============================================
    // 单元测试 - 序列化错误处理
    // ============================================

    describe('Serialization Error Handling', () => {
        test('serializeSyncData throws for invalid data', () => {
            expect(() => serializeSyncData(null)).toThrow();
            expect(() => serializeSyncData({})).toThrow();
        });

        test('deserializeSyncData throws for invalid JSON', () => {
            expect(() => deserializeSyncData('not json')).toThrow();
            expect(() => deserializeSyncData(123)).toThrow();
        });

        test('deserializeSyncData throws for invalid structure', () => {
            expect(() => deserializeSyncData('{}')).toThrow();
            expect(() => deserializeSyncData('{"key": ""}')).toThrow();
        });

        test('serializeSyncOperation throws for invalid operation', () => {
            expect(() => serializeSyncOperation(null)).toThrow();
        });

        test('deserializeSyncOperation throws for invalid JSON', () => {
            expect(() => deserializeSyncOperation('invalid')).toThrow();
        });
    });

    // ============================================
    // 单元测试 - 工具函数
    // ============================================

    describe('Utility Functions', () => {
        test('generateOperationId creates unique IDs', () => {
            const ids = new Set();
            for (let i = 0; i < 100; i++) {
                ids.add(generateOperationId());
            }
            expect(ids.size).toBe(100);
        });

        test('generateChecksum produces consistent results', () => {
            const value = { foo: 'bar', num: 123 };
            const checksum1 = generateChecksum(value);
            const checksum2 = generateChecksum(value);
            expect(checksum1).toBe(checksum2);
        });

        test('generateChecksum produces different results for different values', () => {
            const checksum1 = generateChecksum({ a: 1 });
            const checksum2 = generateChecksum({ a: 2 });
            expect(checksum1).not.toBe(checksum2);
        });

        test('syncDataEquals compares data correctly', () => {
            const data1 = createSyncData('key', { foo: 'bar' });
            const data2 = createSyncData('key', { foo: 'bar' });
            const data3 = createSyncData('key', { foo: 'baz' });
            
            expect(syncDataEquals(data1, data2)).toBe(true);
            expect(syncDataEquals(data1, data3)).toBe(false);
        });

        test('cloneSyncData creates deep copy', () => {
            const original = createSyncData('key', { nested: { value: 1 } });
            const cloned = cloneSyncData(original);
            
            expect(cloned).toEqual(original);
            expect(cloned).not.toBe(original);
            expect(cloned.value).not.toBe(original.value);
        });
    });
});
