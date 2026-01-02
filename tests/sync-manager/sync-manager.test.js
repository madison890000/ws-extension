/**
 * SyncManager 测试
 * SyncManager Tests
 * 
 * **Feature: api-local-storage-sync**
 * **Property 1: Dual Storage Consistency**
 * **Property 5: Local-First Loading**
 * **Validates: Requirements 1.1, 1.2, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4**
 */

import fc from 'fast-check';
import { SyncManager } from '../../modules/sync-manager/sync-manager.js';
import { LocalStorageAdapter } from '../../modules/sync-manager/local-storage-adapter.js';

// Mock API Client
const createMockApiClient = () => ({
    data: {},
    async save(key, data) {
        this.data[key] = data;
        return { success: true };
    },
    async load(key) {
        return this.data[key] || null;
    },
    async delete(key) {
        delete this.data[key];
    }
});

// Mock Local Storage
const createMockLocalStorage = () => {
    const storage = {
        data: {},
        async get(key) { return this.data[key] || null; },
        async set(key, value) { this.data[key] = value; },
        async remove(key) { delete this.data[key]; },
        async getAllKeys() { return Object.keys(this.data); }
    };
    return storage;
};

describe('SyncManager', () => {
    /**
     * **Feature: api-local-storage-sync, Property 1: Dual Storage Consistency**
     * **Validates: Requirements 1.1, 1.2, 4.1, 5.1, 5.2, 5.3**
     * 
     * *For any* save operation with valid data, after the operation completes successfully, 
     * both local storage and remote API should contain equivalent data.
     */
    describe('Property 1: Dual Storage Consistency', () => {
        test('save operation stores data in both local and remote storage', async () => {
            await fc.assert(
                fc.asyncProperty(
                    fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
                    fc.oneof(
                        fc.string(),
                        fc.integer(),
                        fc.boolean(),
                        fc.dictionary(fc.string({ minLength: 1 }), fc.string())
                    ),
                    async (key, value) => {
                        const localStorage = createMockLocalStorage();
                        const apiClient = createMockApiClient();
                        
                        const manager = new SyncManager({
                            localStorage,
                            apiClient,
                            autoSync: false
                        });

                        // Save data
                        const result = await manager.save(key, value);

                        // Verify both storages have the data
                        expect(result.localSaved).toBe(true);
                        expect(result.remoteSaved).toBe(true);

                        // Verify local storage
                        const localData = await localStorage.get(key);
                        expect(localData).not.toBeNull();
                        expect(JSON.stringify(localData.value)).toBe(JSON.stringify(value));

                        // Verify remote storage
                        const remoteData = apiClient.data[key];
                        expect(remoteData).not.toBeNull();
                        expect(JSON.stringify(remoteData.value)).toBe(JSON.stringify(value));
                    }
                ),
                { numRuns: 100 }
            );
        });

        test('delete operation removes data from both storages', async () => {
            await fc.assert(
                fc.asyncProperty(
                    fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
                    fc.string(),
                    async (key, value) => {
                        const localStorage = createMockLocalStorage();
                        const apiClient = createMockApiClient();
                        
                        const manager = new SyncManager({
                            localStorage,
                            apiClient,
                            autoSync: false
                        });

                        // Save then delete
                        await manager.save(key, value);
                        await manager.delete(key);

                        // Verify both storages are empty
                        const localData = await localStorage.get(key);
                        expect(localData).toBeNull();
                        expect(apiClient.data[key]).toBeUndefined();
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    /**
     * **Feature: api-local-storage-sync, Property 5: Local-First Loading**
     * **Validates: Requirements 4.2, 5.4**
     * 
     * *For any* load operation, if local data exists, it should be returned 
     * immediately without waiting for API response.
     */
    describe('Property 5: Local-First Loading', () => {
        test('load returns local data immediately when available', async () => {
            await fc.assert(
                fc.asyncProperty(
                    fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
                    fc.string(),
                    async (key, value) => {
                        const localStorage = createMockLocalStorage();
                        
                        // Pre-populate local storage
                        await localStorage.set(key, {
                            key,
                            value,
                            timestamp: Date.now(),
                            version: 1,
                            syncStatus: 'synced'
                        });

                        // Create manager with slow API
                        const slowApiClient = {
                            async load() {
                                await new Promise(r => setTimeout(r, 1000));
                                return null;
                            }
                        };

                        const manager = new SyncManager({
                            localStorage,
                            apiClient: slowApiClient,
                            backgroundRefresh: false
                        });

                        // Load should return immediately
                        const startTime = Date.now();
                        const result = await manager.load(key);
                        const elapsed = Date.now() - startTime;

                        expect(result.success).toBe(true);
                        expect(result.source).toBe('local');
                        expect(result.data).toBe(value);
                        expect(elapsed).toBeLessThan(100); // Should be fast
                    }
                ),
                { numRuns: 50 }
            );
        });

        test('load falls back to remote when local is empty', async () => {
            const localStorage = createMockLocalStorage();
            const apiClient = createMockApiClient();
            
            // Pre-populate API
            apiClient.data['remote-key'] = {
                key: 'remote-key',
                value: 'remote-value',
                timestamp: Date.now()
            };

            const manager = new SyncManager({
                localStorage,
                apiClient
            });

            const result = await manager.load('remote-key');

            expect(result.success).toBe(true);
            expect(result.source).toBe('remote');
            expect(result.data).toBe('remote-value');
        });
    });

    describe('Basic Operations', () => {
        test('should save data successfully', async () => {
            const localStorage = createMockLocalStorage();
            const apiClient = createMockApiClient();
            
            const manager = new SyncManager({
                localStorage,
                apiClient
            });

            const result = await manager.save('test-key', { foo: 'bar' });

            expect(result.success).toBe(true);
            expect(result.localSaved).toBe(true);
            expect(result.remoteSaved).toBe(true);
        });

        test('should load data successfully', async () => {
            const localStorage = createMockLocalStorage();
            const apiClient = createMockApiClient();
            
            const manager = new SyncManager({
                localStorage,
                apiClient,
                backgroundRefresh: false
            });

            await manager.save('test-key', 'test-value');
            const result = await manager.load('test-key');

            expect(result.success).toBe(true);
            expect(result.data).toBe('test-value');
        });

        test('should delete data successfully', async () => {
            const localStorage = createMockLocalStorage();
            const apiClient = createMockApiClient();
            
            const manager = new SyncManager({
                localStorage,
                apiClient
            });

            await manager.save('test-key', 'test-value');
            const result = await manager.delete('test-key');

            expect(result.success).toBe(true);
            
            const loadResult = await manager.load('test-key');
            expect(loadResult.success).toBe(false);
        });
    });

    describe('Offline Behavior', () => {
        test('should queue operations when offline', async () => {
            const localStorage = createMockLocalStorage();
            
            const manager = new SyncManager({
                localStorage,
                apiClient: null, // No API client = offline
                retryOnError: true
            });

            await manager.save('offline-key', 'offline-value');

            expect(manager.hasPendingSync()).toBe(true);
            expect(manager.getPendingOperations().length).toBeGreaterThan(0);
        });

        test('should save locally when API fails', async () => {
            const localStorage = createMockLocalStorage();
            const failingApiClient = {
                async save() { throw new Error('API Error'); },
                async load() { return null; },
                async delete() { throw new Error('API Error'); }
            };
            
            const manager = new SyncManager({
                localStorage,
                apiClient: failingApiClient,
                retryOnError: true
            });

            const result = await manager.save('fail-key', 'fail-value');

            expect(result.localSaved).toBe(true);
            expect(result.remoteSaved).toBe(false);
            expect(manager.hasPendingSync()).toBe(true);
        });
    });

    describe('Sync Status', () => {
        test('should track sync status', async () => {
            const localStorage = createMockLocalStorage();
            const apiClient = createMockApiClient();
            
            const manager = new SyncManager({
                localStorage,
                apiClient
            });

            const status = manager.getStatus();

            expect(status).toHaveProperty('state');
            expect(status).toHaveProperty('pendingCount');
            expect(status).toHaveProperty('isOnline');
        });

        test('should update pending count', async () => {
            const localStorage = createMockLocalStorage();
            
            const manager = new SyncManager({
                localStorage,
                apiClient: null
            });

            await manager.save('key1', 'value1');
            await manager.save('key2', 'value2');

            const status = manager.getStatus();
            expect(status.pendingCount).toBeGreaterThan(0);
        });
    });

    describe('Event Listeners', () => {
        test('should notify listeners on save', async () => {
            const localStorage = createMockLocalStorage();
            const apiClient = createMockApiClient();
            
            const manager = new SyncManager({
                localStorage,
                apiClient
            });

            const events = [];
            manager.addListener((event, data) => {
                events.push({ event, data });
            });

            await manager.save('test-key', 'test-value');

            expect(events.some(e => e.event === 'localSaved')).toBe(true);
            expect(events.some(e => e.event === 'remoteSaved')).toBe(true);
            expect(events.some(e => e.event === 'saved')).toBe(true);
        });

        test('should allow removing listeners', async () => {
            const localStorage = createMockLocalStorage();
            const apiClient = createMockApiClient();
            
            const manager = new SyncManager({
                localStorage,
                apiClient
            });

            const events = [];
            const unsubscribe = manager.addListener((event) => {
                events.push(event);
            });

            await manager.save('key1', 'value1');
            unsubscribe();
            await manager.save('key2', 'value2');

            // Should only have events from first save
            const savedCount = events.filter(e => e === 'saved').length;
            expect(savedCount).toBe(1);
        });
    });

    describe('Manual Sync', () => {
        test('should process pending operations on sync', async () => {
            const localStorage = createMockLocalStorage();
            const apiClient = createMockApiClient();
            
            // Start with failing API
            const manager = new SyncManager({
                localStorage,
                apiClient: { 
                    async save() { throw new Error('Fail'); },
                    async load() { return null; }
                },
                retryOnError: true
            });

            await manager.save('pending-key', 'pending-value');
            expect(manager.hasPendingSync()).toBe(true);

            // Switch to working API
            manager.setApiClient(apiClient);

            // Trigger sync
            const result = await manager.sync();

            expect(result.success).toBe(true);
        });

        test('should not sync when already syncing', async () => {
            const localStorage = createMockLocalStorage();
            const slowApiClient = {
                async save() {
                    await new Promise(r => setTimeout(r, 100));
                    return { success: true };
                }
            };
            
            const manager = new SyncManager({
                localStorage,
                apiClient: slowApiClient
            });

            // Queue some operations
            manager.syncQueue.enqueue({ type: 'update', key: 'k', timestamp: Date.now() });

            // Start first sync
            const sync1 = manager.sync();
            
            // Try second sync immediately
            const sync2 = await manager.sync();

            expect(sync2.success).toBe(false);
            expect(sync2.reason).toBe('sync_in_progress');

            await sync1;
        });
    });

    describe('Get All Keys', () => {
        test('should return all stored keys', async () => {
            const localStorage = createMockLocalStorage();
            const apiClient = createMockApiClient();
            
            const manager = new SyncManager({
                localStorage,
                apiClient
            });

            await manager.save('key1', 'value1');
            await manager.save('key2', 'value2');
            await manager.save('key3', 'value3');

            const keys = await manager.getAllKeys();

            expect(keys).toContain('key1');
            expect(keys).toContain('key2');
            expect(keys).toContain('key3');
        });
    });

    describe('Cleanup', () => {
        test('should destroy and cleanup resources', () => {
            const localStorage = createMockLocalStorage();
            
            const manager = new SyncManager({ localStorage });
            const listener = jest.fn();
            manager.addListener(listener);
            
            manager.destroy();
            
            expect(manager.listeners.size).toBe(0);
        });
    });
});
