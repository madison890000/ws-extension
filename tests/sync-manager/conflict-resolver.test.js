/**
 * ConflictResolver 测试
 * ConflictResolver Tests
 * 
 * **Feature: api-local-storage-sync, Property 4: Conflict Resolution Determinism**
 * **Validates: Requirements 2.4**
 */

import fc from 'fast-check';
import { ConflictResolver } from '../../modules/sync-manager/conflict-resolver.js';
import { createSyncData, generateChecksum } from '../../modules/sync-manager/types.js';

// 生成有效的 SyncData
const syncDataArbitrary = fc.record({
    key: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
    value: fc.oneof(
        fc.string(),
        fc.integer(),
        fc.boolean(),
        fc.dictionary(fc.string({ minLength: 1 }), fc.string())
    ),
    timestamp: fc.integer({ min: 1, max: Number.MAX_SAFE_INTEGER }),
    version: fc.integer({ min: 1, max: 1000 }),
    syncStatus: fc.constantFrom('synced', 'pending', 'conflict')
}).map(data => ({
    ...data,
    checksum: generateChecksum(data.value)
}));

describe('ConflictResolver', () => {
    /**
     * **Feature: api-local-storage-sync, Property 4: Conflict Resolution Determinism**
     * **Validates: Requirements 2.4**
     * 
     * *For any* pair of conflicting SyncData objects with different timestamps, 
     * the conflict resolver should always select the one with the more recent timestamp.
     */
    describe('Property 4: Conflict Resolution Determinism', () => {
        test('always selects data with more recent timestamp', () => {
            fc.assert(
                fc.property(
                    syncDataArbitrary,
                    syncDataArbitrary,
                    (data1, data2) => {
                        // Ensure different timestamps
                        fc.pre(data1.timestamp !== data2.timestamp);
                        
                        // Make keys the same for conflict scenario
                        const localData = { ...data1, key: 'conflict-key' };
                        const remoteData = { ...data2, key: 'conflict-key' };

                        const resolver = new ConflictResolver({ defaultStrategy: 'latest' });
                        const resolved = resolver.resolve(localData, remoteData);

                        // The resolved data should have the timestamp of the newer data
                        const expectedTimestamp = Math.max(localData.timestamp, remoteData.timestamp);
                        expect(resolved.timestamp).toBe(expectedTimestamp);

                        // The value should be from the data with the higher timestamp
                        if (localData.timestamp > remoteData.timestamp) {
                            expect(JSON.stringify(resolved.value)).toBe(JSON.stringify(localData.value));
                        } else {
                            expect(JSON.stringify(resolved.value)).toBe(JSON.stringify(remoteData.value));
                        }
                    }
                ),
                { numRuns: 100 }
            );
        });

        test('resolution is deterministic - same inputs always produce same output', () => {
            fc.assert(
                fc.property(
                    syncDataArbitrary,
                    syncDataArbitrary,
                    (data1, data2) => {
                        const localData = { ...data1, key: 'test-key' };
                        const remoteData = { ...data2, key: 'test-key' };

                        const resolver = new ConflictResolver();

                        // Resolve multiple times
                        const result1 = resolver.resolve(localData, remoteData);
                        const result2 = resolver.resolve(localData, remoteData);
                        const result3 = resolver.resolve(localData, remoteData);

                        // All results should be identical
                        expect(JSON.stringify(result1)).toBe(JSON.stringify(result2));
                        expect(JSON.stringify(result2)).toBe(JSON.stringify(result3));
                    }
                ),
                { numRuns: 100 }
            );
        });

        test('equal timestamps favor remote data (server authority)', () => {
            fc.assert(
                fc.property(
                    syncDataArbitrary,
                    fc.integer({ min: 1, max: Number.MAX_SAFE_INTEGER }),
                    (baseData, timestamp) => {
                        const localData = { ...baseData, key: 'key', timestamp, value: 'local' };
                        const remoteData = { ...baseData, key: 'key', timestamp, value: 'remote' };

                        const resolver = new ConflictResolver();
                        const resolved = resolver.resolve(localData, remoteData);

                        // With equal timestamps, remote should win
                        expect(resolved.value).toBe('remote');
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    describe('Basic Resolution', () => {
        test('should resolve with latest timestamp strategy', () => {
            const resolver = new ConflictResolver();
            
            const localData = createSyncData('key', 'local-value', { timestamp: 1000 });
            const remoteData = createSyncData('key', 'remote-value', { timestamp: 2000 });

            const resolved = resolver.resolve(localData, remoteData);

            expect(resolved.value).toBe('remote-value');
            expect(resolved.timestamp).toBe(2000);
        });

        test('should resolve with local strategy', () => {
            const resolver = new ConflictResolver({ defaultStrategy: 'local' });
            
            const localData = createSyncData('key', 'local-value', { timestamp: 1000 });
            const remoteData = createSyncData('key', 'remote-value', { timestamp: 2000 });

            const resolved = resolver.resolve(localData, remoteData);

            expect(resolved.value).toBe('local-value');
        });

        test('should resolve with remote strategy', () => {
            const resolver = new ConflictResolver({ defaultStrategy: 'remote' });
            
            const localData = createSyncData('key', 'local-value', { timestamp: 2000 });
            const remoteData = createSyncData('key', 'remote-value', { timestamp: 1000 });

            const resolved = resolver.resolve(localData, remoteData);

            expect(resolved.value).toBe('remote-value');
        });
    });

    describe('Null/Invalid Data Handling', () => {
        test('should return remote when local is null', () => {
            const resolver = new ConflictResolver();
            const remoteData = createSyncData('key', 'value');

            const resolved = resolver.resolve(null, remoteData);

            expect(resolved.value).toBe('value');
        });

        test('should return local when remote is null', () => {
            const resolver = new ConflictResolver();
            const localData = createSyncData('key', 'value');

            const resolved = resolver.resolve(localData, null);

            expect(resolved.value).toBe('value');
        });

        test('should return null when both are null', () => {
            const resolver = new ConflictResolver();
            const resolved = resolver.resolve(null, null);

            expect(resolved).toBeNull();
        });

        test('should handle invalid local data', () => {
            const resolver = new ConflictResolver();
            const remoteData = createSyncData('key', 'value');

            const resolved = resolver.resolve({ invalid: true }, remoteData);

            expect(resolved.value).toBe('value');
        });

        test('should handle invalid remote data', () => {
            const resolver = new ConflictResolver();
            const localData = createSyncData('key', 'value');

            const resolved = resolver.resolve(localData, { invalid: true });

            expect(resolved.value).toBe('value');
        });
    });

    describe('Merge Strategy', () => {
        test('should merge object values', () => {
            const resolver = new ConflictResolver({ defaultStrategy: 'merge' });
            
            const localData = createSyncData('key', { a: 1, b: 2 }, { timestamp: 1000 });
            const remoteData = createSyncData('key', { b: 3, c: 4 }, { timestamp: 2000 });

            const resolved = resolver.resolve(localData, remoteData);

            // Remote values take precedence, but local-only keys are preserved
            expect(resolved.value.a).toBe(1);
            expect(resolved.value.b).toBe(3);
            expect(resolved.value.c).toBe(4);
        });

        test('should use custom merge function', () => {
            const customMerge = (local, remote) => ({
                ...remote,
                value: { ...local.value, ...remote.value, merged: true },
                timestamp: Math.max(local.timestamp, remote.timestamp)
            });

            const resolver = new ConflictResolver({ 
                defaultStrategy: 'merge',
                mergeFunction: customMerge
            });
            
            const localData = createSyncData('key', { a: 1 }, { timestamp: 1000 });
            const remoteData = createSyncData('key', { b: 2 }, { timestamp: 2000 });

            const resolved = resolver.resolve(localData, remoteData);

            expect(resolved.value.merged).toBe(true);
        });

        test('should fallback to timestamp when merge fails', () => {
            const failingMerge = () => { throw new Error('Merge failed'); };

            const resolver = new ConflictResolver({ 
                defaultStrategy: 'merge',
                mergeFunction: failingMerge
            });
            
            const localData = createSyncData('key', 'local', { timestamp: 1000 });
            const remoteData = createSyncData('key', 'remote', { timestamp: 2000 });

            const resolved = resolver.resolve(localData, remoteData);

            // Should fallback to remote (higher timestamp)
            expect(resolved.value).toBe('remote');
        });
    });

    describe('Conflict Detection', () => {
        test('should detect conflict when timestamps and values differ', () => {
            const resolver = new ConflictResolver();
            
            const localData = createSyncData('key', 'local', { timestamp: 1000 });
            const remoteData = createSyncData('key', 'remote', { timestamp: 2000 });

            expect(resolver.hasConflict(localData, remoteData)).toBe(true);
        });

        test('should not detect conflict when values are same', () => {
            const resolver = new ConflictResolver();
            
            const localData = createSyncData('key', 'same', { timestamp: 1000 });
            const remoteData = createSyncData('key', 'same', { timestamp: 2000 });

            expect(resolver.hasConflict(localData, remoteData)).toBe(false);
        });

        test('should not detect conflict when timestamps are same', () => {
            const resolver = new ConflictResolver();
            
            const localData = createSyncData('key', 'local', { timestamp: 1000 });
            const remoteData = createSyncData('key', 'remote', { timestamp: 1000 });

            expect(resolver.hasConflict(localData, remoteData)).toBe(false);
        });

        test('should not detect conflict with null data', () => {
            const resolver = new ConflictResolver();
            const data = createSyncData('key', 'value');

            expect(resolver.hasConflict(null, data)).toBe(false);
            expect(resolver.hasConflict(data, null)).toBe(false);
        });
    });

    describe('Conflict History', () => {
        test('should record conflict history', () => {
            const resolver = new ConflictResolver();
            
            const localData = createSyncData('key', 'local', { timestamp: 1000 });
            const remoteData = createSyncData('key', 'remote', { timestamp: 2000 });

            resolver.resolve(localData, remoteData);

            const history = resolver.getConflictHistory();
            expect(history.length).toBe(1);
            expect(history[0].key).toBe('key');
            expect(history[0].winner).toBe('remote');
        });

        test('should limit history size', () => {
            const resolver = new ConflictResolver({ maxHistorySize: 5 });

            for (let i = 0; i < 10; i++) {
                const localData = createSyncData(`key${i}`, 'local', { timestamp: 1000 });
                const remoteData = createSyncData(`key${i}`, 'remote', { timestamp: 2000 });
                resolver.resolve(localData, remoteData);
            }

            expect(resolver.getConflictHistory().length).toBe(5);
        });

        test('should clear history', () => {
            const resolver = new ConflictResolver();
            
            const localData = createSyncData('key', 'local', { timestamp: 1000 });
            const remoteData = createSyncData('key', 'remote', { timestamp: 2000 });
            resolver.resolve(localData, remoteData);

            resolver.clearHistory();

            expect(resolver.getConflictHistory().length).toBe(0);
        });
    });

    describe('Statistics', () => {
        test('should return conflict statistics', () => {
            const resolver = new ConflictResolver();

            // Create some conflicts
            resolver.resolve(
                createSyncData('key1', 'local', { timestamp: 1000 }),
                createSyncData('key1', 'remote', { timestamp: 2000 })
            );
            resolver.resolve(
                createSyncData('key2', 'local', { timestamp: 3000 }),
                createSyncData('key2', 'remote', { timestamp: 2000 })
            );

            const stats = resolver.getStats();

            expect(stats.totalConflicts).toBe(2);
            expect(stats.byWinner.local).toBe(1);
            expect(stats.byWinner.remote).toBe(1);
        });
    });

    describe('Strategy Configuration', () => {
        test('should allow changing default strategy', () => {
            const resolver = new ConflictResolver();
            
            resolver.setDefaultStrategy('local');
            
            const localData = createSyncData('key', 'local', { timestamp: 1000 });
            const remoteData = createSyncData('key', 'remote', { timestamp: 2000 });

            const resolved = resolver.resolve(localData, remoteData);

            expect(resolved.value).toBe('local');
        });

        test('should allow setting custom merge function', () => {
            const resolver = new ConflictResolver({ defaultStrategy: 'merge' });
            
            resolver.setMergeFunction((local, remote) => ({
                ...remote,
                value: 'custom-merged'
            }));

            const localData = createSyncData('key', 'local', { timestamp: 1000 });
            const remoteData = createSyncData('key', 'remote', { timestamp: 2000 });

            const resolved = resolver.resolve(localData, remoteData);

            expect(resolved.value).toBe('custom-merged');
        });
    });
});
