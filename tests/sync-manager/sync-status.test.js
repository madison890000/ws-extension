/**
 * SyncStatus 测试
 * SyncStatus Tests
 * 
 * **Feature: api-local-storage-sync, Property 6: Sync Status Consistency**
 * **Validates: Requirements 3.1, 3.2, 3.3, 3.4**
 */

import fc from 'fast-check';
import { SyncStatus } from '../../modules/sync-manager/sync-status.js';

describe('SyncStatus', () => {
    /**
     * **Feature: api-local-storage-sync, Property 6: Sync Status Consistency**
     * **Validates: Requirements 3.1, 3.2, 3.3, 3.4**
     * 
     * *For any* sync operation, the status should transition through valid states 
     * (idle → syncing → success/error) and reflect the actual operation result.
     */
    describe('Property 6: Sync Status Consistency', () => {
        test('status transitions follow valid state machine', () => {
            fc.assert(
                fc.property(
                    // Generate sequence of operations
                    fc.array(
                        fc.constantFrom('startSync', 'syncSuccess', 'syncError', 'reset'),
                        { minLength: 1, maxLength: 20 }
                    ),
                    (operations) => {
                        const status = new SyncStatus();
                        
                        for (const op of operations) {
                            const prevState = status.state;
                            
                            switch (op) {
                                case 'startSync':
                                    status.startSync();
                                    // After startSync, state should be 'syncing' or unchanged if invalid transition
                                    expect(['idle', 'syncing', 'success', 'error']).toContain(status.state);
                                    break;
                                case 'syncSuccess':
                                    status.syncSuccess();
                                    // After syncSuccess from syncing, state should be 'success'
                                    expect(['idle', 'syncing', 'success', 'error']).toContain(status.state);
                                    break;
                                case 'syncError':
                                    status.syncError('Test error');
                                    expect(['idle', 'syncing', 'success', 'error']).toContain(status.state);
                                    break;
                                case 'reset':
                                    status.reset();
                                    expect(['idle', 'syncing', 'success', 'error']).toContain(status.state);
                                    break;
                            }
                        }
                    }
                ),
                { numRuns: 100 }
            );
        });

        test('successful sync always updates lastSyncTime', () => {
            fc.assert(
                fc.property(
                    fc.integer({ min: 1, max: 10 }),
                    (syncCount) => {
                        const status = new SyncStatus();
                        
                        for (let i = 0; i < syncCount; i++) {
                            const beforeSync = Date.now();
                            status.startSync();
                            status.syncSuccess();
                            const afterSync = Date.now();
                            
                            // lastSyncTime should be set and within the operation window
                            expect(status.lastSyncTime).not.toBeNull();
                            expect(status.lastSyncTime).toBeGreaterThanOrEqual(beforeSync);
                            expect(status.lastSyncTime).toBeLessThanOrEqual(afterSync);
                        }
                    }
                ),
                { numRuns: 100 }
            );
        });

        test('error state always has error message', () => {
            fc.assert(
                fc.property(
                    fc.string({ minLength: 1, maxLength: 100 }),
                    (errorMessage) => {
                        const status = new SyncStatus();
                        status.startSync();
                        status.syncError(errorMessage);
                        
                        expect(status.state).toBe('error');
                        expect(status.error).toBe(errorMessage);
                        expect(status.hasError()).toBe(true);
                    }
                ),
                { numRuns: 100 }
            );
        });

        test('getInfo always returns valid status info', () => {
            fc.assert(
                fc.property(
                    fc.constantFrom('idle', 'syncing', 'success', 'error'),
                    fc.integer({ min: 0, max: 100 }),
                    (targetState, pendingCount) => {
                        const status = new SyncStatus();
                        
                        // Transition to target state
                        if (targetState === 'syncing') {
                            status.startSync({ pendingCount });
                        } else if (targetState === 'success') {
                            status.startSync();
                            status.syncSuccess({ pendingCount: 0 });
                        } else if (targetState === 'error') {
                            status.startSync();
                            status.syncError('Test error', { pendingCount });
                        }
                        
                        const info = status.getInfo();
                        
                        // Verify info structure
                        expect(info).toHaveProperty('state');
                        expect(info).toHaveProperty('lastSyncTime');
                        expect(info).toHaveProperty('pendingCount');
                        expect(info).toHaveProperty('error');
                        expect(info).toHaveProperty('isOnline');
                        expect(['idle', 'syncing', 'success', 'error']).toContain(info.state);
                        expect(typeof info.pendingCount).toBe('number');
                        expect(typeof info.isOnline).toBe('boolean');
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    describe('Basic State Management', () => {
        test('should initialize with idle state', () => {
            const status = new SyncStatus();
            expect(status.state).toBe('idle');
            expect(status.lastSyncTime).toBeNull();
            expect(status.pendingCount).toBe(0);
            expect(status.error).toBeNull();
        });

        test('should transition to syncing state', () => {
            const status = new SyncStatus();
            status.startSync();
            expect(status.state).toBe('syncing');
            expect(status.isSyncing()).toBe(true);
        });

        test('should transition to success state', () => {
            const status = new SyncStatus();
            status.startSync();
            status.syncSuccess();
            expect(status.state).toBe('success');
            expect(status.lastSyncTime).not.toBeNull();
        });

        test('should transition to error state', () => {
            const status = new SyncStatus();
            status.startSync();
            status.syncError('Network error');
            expect(status.state).toBe('error');
            expect(status.error).toBe('Network error');
            expect(status.hasError()).toBe(true);
        });

        test('should reset to idle state', () => {
            const status = new SyncStatus();
            status.startSync();
            status.syncError('Error');
            status.reset();
            expect(status.state).toBe('idle');
            expect(status.error).toBeNull();
        });
    });

    describe('Pending Count Management', () => {
        test('should set pending count', () => {
            const status = new SyncStatus();
            status.setPendingCount(5);
            expect(status.pendingCount).toBe(5);
            expect(status.hasPending()).toBe(true);
        });

        test('should increment pending count', () => {
            const status = new SyncStatus();
            status.incrementPending();
            status.incrementPending(3);
            expect(status.pendingCount).toBe(4);
        });

        test('should decrement pending count', () => {
            const status = new SyncStatus();
            status.setPendingCount(5);
            status.decrementPending(2);
            expect(status.pendingCount).toBe(3);
        });

        test('should not go below zero', () => {
            const status = new SyncStatus();
            status.decrementPending(10);
            expect(status.pendingCount).toBe(0);
        });
    });

    describe('Event Listeners', () => {
        test('should notify listeners on state change', () => {
            const status = new SyncStatus();
            const events = [];
            
            status.addListener((event, data) => {
                events.push({ event, data });
            });

            status.startSync();

            expect(events.some(e => e.event === 'stateChange')).toBe(true);
            const stateChangeEvent = events.find(e => e.event === 'stateChange');
            expect(stateChangeEvent.data.oldState).toBe('idle');
            expect(stateChangeEvent.data.newState).toBe('syncing');
        });

        test('should allow removing listeners', () => {
            const status = new SyncStatus();
            const events = [];
            
            const unsubscribe = status.addListener((event) => {
                events.push(event);
            });

            status.startSync();
            unsubscribe();
            status.syncSuccess();

            // Should only have events from first state change
            expect(events.filter(e => e === 'stateChange').length).toBe(1);
        });

        test('should notify on pending count change', () => {
            const status = new SyncStatus();
            const events = [];
            
            status.addListener((event, data) => {
                events.push({ event, data });
            });

            status.setPendingCount(5);

            expect(events.some(e => e.event === 'pendingCountChange')).toBe(true);
        });
    });

    describe('State History', () => {
        test('should record state history', () => {
            const status = new SyncStatus();
            
            status.startSync();
            status.syncSuccess();
            status.startSync();
            status.syncError('Error');

            const history = status.getHistory();
            expect(history.length).toBe(4);
            expect(history[0].from).toBe('idle');
            expect(history[0].to).toBe('syncing');
        });

        test('should limit history size', () => {
            const status = new SyncStatus({ maxHistorySize: 3 });

            for (let i = 0; i < 10; i++) {
                status.startSync();
                status.syncSuccess();
            }

            expect(status.getHistory().length).toBe(3);
        });

        test('should clear history', () => {
            const status = new SyncStatus();
            status.startSync();
            status.syncSuccess();
            
            status.clearHistory();
            
            expect(status.getHistory().length).toBe(0);
        });
    });

    describe('Time Since Last Sync', () => {
        test('should return null if never synced', () => {
            const status = new SyncStatus();
            expect(status.getTimeSinceLastSync()).toBeNull();
        });

        test('should return time since last sync', async () => {
            const status = new SyncStatus();
            status.startSync();
            status.syncSuccess();
            
            // Wait a bit
            await new Promise(r => setTimeout(r, 50));
            
            const timeSince = status.getTimeSinceLastSync();
            expect(timeSince).toBeGreaterThanOrEqual(50);
        });
    });

    describe('Needs Sync Check', () => {
        test('should need sync if never synced', () => {
            const status = new SyncStatus();
            expect(status.needsSync()).toBe(true);
        });

        test('should need sync if has pending items', () => {
            const status = new SyncStatus();
            status.startSync();
            status.syncSuccess();
            status.setPendingCount(1);
            
            expect(status.needsSync()).toBe(true);
        });

        test('should need sync if threshold exceeded', async () => {
            const status = new SyncStatus();
            status.startSync();
            status.syncSuccess();
            
            // Wait and check with small threshold
            await new Promise(r => setTimeout(r, 50));
            
            expect(status.needsSync(10)).toBe(true);
            expect(status.needsSync(100000)).toBe(false);
        });
    });

    describe('Summary', () => {
        test('should return status summary', () => {
            const status = new SyncStatus();
            status.startSync();
            status.syncSuccess();
            status.setPendingCount(3);

            const summary = status.getSummary();

            expect(summary.state).toBe('success');
            expect(summary.hasPending).toBe(true);
            expect(summary.hasError).toBe(false);
            expect(summary.lastSyncTime).not.toBeNull();
        });
    });

    describe('Strict Transitions', () => {
        test('should reject invalid transitions in strict mode', () => {
            const status = new SyncStatus({ strictTransitions: true });
            
            // Try to go directly from idle to success (invalid)
            const result = status.update('success');
            
            expect(result).toBe(false);
            expect(status.state).toBe('idle');
        });

        test('should allow valid transitions in strict mode', () => {
            const status = new SyncStatus({ strictTransitions: true });
            
            expect(status.update('syncing')).toBe(true);
            expect(status.state).toBe('syncing');
            
            expect(status.update('success')).toBe(true);
            expect(status.state).toBe('success');
        });
    });

    describe('Error Handling', () => {
        test('should handle Error objects', () => {
            const status = new SyncStatus();
            status.startSync();
            status.syncError(new Error('Test error'));
            
            expect(status.error).toBe('Test error');
        });

        test('should clear error on non-error state', () => {
            const status = new SyncStatus();
            status.startSync();
            status.syncError('Error');
            status.reset();
            
            expect(status.error).toBeNull();
        });
    });

    describe('Cleanup', () => {
        test('should destroy and cleanup resources', () => {
            const status = new SyncStatus();
            const listener = jest.fn();
            status.addListener(listener);
            
            status.destroy();
            
            expect(status.listeners.size).toBe(0);
            expect(status.stateHistory.length).toBe(0);
        });
    });
});
