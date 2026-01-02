/**
 * SyncQueue 测试
 * SyncQueue Tests
 * 
 * **Feature: api-local-storage-sync, Property 3: Offline Queue Ordering**
 * **Validates: Requirements 2.2, 2.3**
 */

import fc from 'fast-check';
import { SyncQueue } from '../../modules/sync-manager/sync-queue.js';
import { createSyncOperation, createSyncData } from '../../modules/sync-manager/types.js';

// Mock storage adapter
const createMockStorage = () => ({
    data: {},
    async get(key) { return this.data[key] || null; },
    async set(key, value) { this.data[key] = value; }
});

describe('SyncQueue', () => {
    /**
     * **Feature: api-local-storage-sync, Property 3: Offline Queue Ordering**
     * **Validates: Requirements 2.2, 2.3**
     * 
     * *For any* sequence of offline operations, when processed, they should be 
     * executed in chronological order based on their timestamps.
     */
    describe('Property 3: Offline Queue Ordering', () => {
        test('operations are processed in chronological order by timestamp', () => {
            fc.assert(
                fc.property(
                    // Generate array of operations with random timestamps
                    fc.array(
                        fc.record({
                            key: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
                            timestamp: fc.integer({ min: 1, max: Number.MAX_SAFE_INTEGER })
                        }),
                        { minLength: 1, maxLength: 50 }
                    ),
                    async (operations) => {
                        const queue = new SyncQueue();
                        const processedOrder = [];

                        // Enqueue all operations
                        operations.forEach((op, index) => {
                            queue.enqueue({
                                type: 'update',
                                key: `${op.key}_${index}`, // Make keys unique
                                timestamp: op.timestamp
                            });
                        });

                        // Process and record order
                        await queue.process(async (operation) => {
                            processedOrder.push(operation.timestamp);
                            return true;
                        });

                        // Verify chronological order
                        for (let i = 1; i < processedOrder.length; i++) {
                            expect(processedOrder[i]).toBeGreaterThanOrEqual(processedOrder[i - 1]);
                        }
                    }
                ),
                { numRuns: 100 }
            );
        });

        test('queue maintains sorted order after multiple enqueues', () => {
            fc.assert(
                fc.property(
                    fc.array(
                        fc.integer({ min: 1, max: 1000000 }),
                        { minLength: 2, maxLength: 20 }
                    ),
                    (timestamps) => {
                        const queue = new SyncQueue();

                        // Enqueue in random order
                        timestamps.forEach((ts, i) => {
                            queue.enqueue({
                                type: 'update',
                                key: `key_${i}`,
                                timestamp: ts
                            });
                        });

                        // Get pending operations
                        const pending = queue.getPending();

                        // Verify sorted order
                        for (let i = 1; i < pending.length; i++) {
                            expect(pending[i].timestamp).toBeGreaterThanOrEqual(pending[i - 1].timestamp);
                        }
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    describe('Basic Operations', () => {
        test('should enqueue and dequeue operations', () => {
            const queue = new SyncQueue();
            
            const id = queue.enqueue({
                type: 'create',
                key: 'test-key',
                timestamp: Date.now()
            });

            expect(queue.length).toBe(1);
            expect(queue.dequeue(id)).toBe(true);
            expect(queue.length).toBe(0);
        });

        test('should peek without removing', () => {
            const queue = new SyncQueue();
            
            queue.enqueue({
                type: 'update',
                key: 'key1',
                timestamp: 1000
            });

            const peeked = queue.peek();
            expect(peeked).not.toBeNull();
            expect(peeked.key).toBe('key1');
            expect(queue.length).toBe(1);
        });

        test('should return null when peeking empty queue', () => {
            const queue = new SyncQueue();
            expect(queue.peek()).toBeNull();
        });

        test('should check if queue is empty', () => {
            const queue = new SyncQueue();
            expect(queue.isEmpty()).toBe(true);
            
            queue.enqueue({ type: 'create', key: 'key', timestamp: 1000 });
            expect(queue.isEmpty()).toBe(false);
        });
    });

    describe('Duplicate Key Handling', () => {
        test('should update existing operation with same key', () => {
            const queue = new SyncQueue();
            
            queue.enqueue({
                type: 'update',
                key: 'same-key',
                timestamp: 1000,
                data: { value: 'old' }
            });

            queue.enqueue({
                type: 'update',
                key: 'same-key',
                timestamp: 2000,
                data: { value: 'new' }
            });

            expect(queue.length).toBe(1);
            const op = queue.peek();
            expect(op.timestamp).toBe(2000);
        });

        test('should keep older operation if new one has earlier timestamp', () => {
            const queue = new SyncQueue();
            
            queue.enqueue({
                type: 'update',
                key: 'same-key',
                timestamp: 2000
            });

            queue.enqueue({
                type: 'update',
                key: 'same-key',
                timestamp: 1000
            });

            expect(queue.length).toBe(1);
            const op = queue.peek();
            expect(op.timestamp).toBe(2000);
        });
    });

    describe('Processing', () => {
        test('should process all operations successfully', async () => {
            const queue = new SyncQueue();
            
            queue.enqueue({ type: 'create', key: 'key1', timestamp: 1000 });
            queue.enqueue({ type: 'update', key: 'key2', timestamp: 2000 });
            queue.enqueue({ type: 'delete', key: 'key3', timestamp: 3000 });

            const result = await queue.process(async () => true);

            expect(result.processed).toBe(3);
            expect(result.failed).toBe(0);
            expect(result.remaining).toBe(0);
        });

        test('should handle failed operations with retry', async () => {
            const queue = new SyncQueue({ maxRetries: 2 });
            let attempts = 0;
            
            queue.enqueue({ type: 'update', key: 'fail-key', timestamp: 1000 });

            // First process - fail
            await queue.process(async () => {
                attempts++;
                return false;
            });

            expect(queue.length).toBe(1);
            expect(queue.peek().retryCount).toBe(1);

            // Second process - fail again
            await queue.process(async () => false);
            expect(queue.peek().retryCount).toBe(2);

            // Third process - exceeds max retries, removed
            await queue.process(async () => false);
            expect(queue.length).toBe(0);
        });

        test('should not process concurrently', async () => {
            const queue = new SyncQueue();
            queue.enqueue({ type: 'update', key: 'key1', timestamp: 1000 });

            // Start first process
            const process1 = queue.process(async () => {
                await new Promise(r => setTimeout(r, 100));
                return true;
            });

            // Try to start second process immediately
            const process2 = queue.process(async () => true);

            const [result1, result2] = await Promise.all([process1, process2]);

            // Second process should return immediately with no processing
            expect(result2.processed).toBe(0);
        });
    });

    describe('Persistence', () => {
        test('should persist and restore queue', async () => {
            const storage = createMockStorage();
            const queue1 = new SyncQueue({ storage });
            
            queue1.enqueue({ type: 'create', key: 'key1', timestamp: 1000 });
            queue1.enqueue({ type: 'update', key: 'key2', timestamp: 2000 });
            
            await queue1.persist();

            // Create new queue and restore
            const queue2 = new SyncQueue({ storage });
            await queue2.restore();

            expect(queue2.length).toBe(2);
            expect(queue2.getPending().map(op => op.key)).toEqual(['key1', 'key2']);
        });

        test('should handle restore with invalid data', async () => {
            const storage = createMockStorage();
            storage.data['sync_queue'] = [
                { invalid: 'data' },
                { id: 'valid', type: 'update', key: 'key', timestamp: 1000, retryCount: 0, maxRetries: 3 }
            ];

            const queue = new SyncQueue({ storage });
            await queue.restore();

            // Should only restore valid operations
            expect(queue.length).toBe(1);
        });
    });

    describe('Key Operations', () => {
        test('should get operation by key', () => {
            const queue = new SyncQueue();
            
            queue.enqueue({ type: 'update', key: 'target-key', timestamp: 1000 });
            queue.enqueue({ type: 'update', key: 'other-key', timestamp: 2000 });

            const op = queue.getByKey('target-key');
            expect(op).not.toBeNull();
            expect(op.key).toBe('target-key');
        });

        test('should remove operations by key', () => {
            const queue = new SyncQueue();
            
            queue.enqueue({ type: 'update', key: 'key1', timestamp: 1000 });
            queue.enqueue({ type: 'update', key: 'key2', timestamp: 2000 });

            const removed = queue.removeByKey('key1');
            expect(removed).toBe(1);
            expect(queue.length).toBe(1);
            expect(queue.getByKey('key1')).toBeNull();
        });
    });

    describe('Retry Delay', () => {
        test('should calculate exponential backoff delay', () => {
            const queue = new SyncQueue({ baseRetryDelay: 1000 });

            expect(queue.getRetryDelay(0)).toBe(1000);
            expect(queue.getRetryDelay(1)).toBe(2000);
            expect(queue.getRetryDelay(2)).toBe(4000);
            expect(queue.getRetryDelay(3)).toBe(8000);
        });

        test('should cap delay at 30 seconds', () => {
            const queue = new SyncQueue({ baseRetryDelay: 1000 });

            expect(queue.getRetryDelay(10)).toBe(30000);
            expect(queue.getRetryDelay(20)).toBe(30000);
        });
    });

    describe('Event Listeners', () => {
        test('should notify listeners on enqueue', () => {
            const queue = new SyncQueue();
            const events = [];
            
            queue.addListener((event, data) => {
                events.push({ event, data });
            });

            queue.enqueue({ type: 'create', key: 'key1', timestamp: 1000 });

            expect(events.some(e => e.event === 'enqueue')).toBe(true);
        });

        test('should allow removing listeners', () => {
            const queue = new SyncQueue();
            const events = [];
            
            const unsubscribe = queue.addListener((event) => {
                events.push(event);
            });

            queue.enqueue({ type: 'create', key: 'key1', timestamp: 1000 });
            unsubscribe();
            queue.enqueue({ type: 'create', key: 'key2', timestamp: 2000 });

            // Should only have events from first enqueue
            expect(events.filter(e => e === 'enqueue').length).toBe(1);
        });
    });

    describe('Statistics', () => {
        test('should return queue statistics', () => {
            const queue = new SyncQueue();
            
            queue.enqueue({ type: 'create', key: 'key1', timestamp: 1000 });
            queue.enqueue({ type: 'update', key: 'key2', timestamp: 2000 });
            queue.enqueue({ type: 'delete', key: 'key3', timestamp: 3000 });

            const stats = queue.getStats();

            expect(stats.total).toBe(3);
            expect(stats.byType.create).toBe(1);
            expect(stats.byType.update).toBe(1);
            expect(stats.byType.delete).toBe(1);
            expect(stats.oldestTimestamp).toBe(1000);
            expect(stats.newestTimestamp).toBe(3000);
        });
    });

    describe('Clear', () => {
        test('should clear all operations', async () => {
            const queue = new SyncQueue();
            
            queue.enqueue({ type: 'create', key: 'key1', timestamp: 1000 });
            queue.enqueue({ type: 'update', key: 'key2', timestamp: 2000 });

            await queue.clear();

            expect(queue.length).toBe(0);
            expect(queue.isEmpty()).toBe(true);
        });
    });
});
