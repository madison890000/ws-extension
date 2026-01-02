/**
 * LocalStorageAdapter 单元测试
 * LocalStorageAdapter Unit Tests
 */

import { LocalStorageAdapter } from '../../modules/sync-manager/local-storage-adapter.js';

// Mock Chrome Storage API
const mockChromeStorage = {
    data: {},
    get: jest.fn((keys, callback) => {
        const result = {};
        if (Array.isArray(keys)) {
            keys.forEach(k => {
                if (mockChromeStorage.data[k] !== undefined) {
                    result[k] = mockChromeStorage.data[k];
                }
            });
        } else if (keys === null) {
            Object.assign(result, mockChromeStorage.data);
        }
        callback(result);
    }),
    set: jest.fn((items, callback) => {
        Object.assign(mockChromeStorage.data, items);
        callback();
    }),
    remove: jest.fn((keys, callback) => {
        if (Array.isArray(keys)) {
            keys.forEach(k => delete mockChromeStorage.data[k]);
        }
        callback();
    }),
    getBytesInUse: jest.fn((keys, callback) => {
        callback(JSON.stringify(mockChromeStorage.data).length);
    }),
    QUOTA_BYTES: 5242880
};

// Setup global chrome mock
beforeAll(() => {
    global.chrome = {
        storage: {
            local: mockChromeStorage,
            onChanged: {
                addListener: jest.fn(),
                removeListener: jest.fn()
            }
        },
        runtime: {
            lastError: null
        }
    };
});

beforeEach(() => {
    // Reset mock data
    mockChromeStorage.data = {};
    jest.clearAllMocks();
    localStorage.clear();
});

describe('LocalStorageAdapter', () => {
    describe('Basic Operations', () => {
        test('should create adapter with default options', () => {
            const adapter = new LocalStorageAdapter();
            expect(adapter.prefix).toBe('whatsup_sync_');
            expect(adapter.preferChrome).toBe(true);
        });

        test('should create adapter with custom prefix', () => {
            const adapter = new LocalStorageAdapter({ prefix: 'custom_' });
            expect(adapter.prefix).toBe('custom_');
        });

        test('should set and get data', async () => {
            const adapter = new LocalStorageAdapter();
            await adapter.set('testKey', { foo: 'bar' });
            const result = await adapter.get('testKey');
            expect(result).toEqual({ foo: 'bar' });
        });

        test('should return null for non-existent key', async () => {
            const adapter = new LocalStorageAdapter();
            const result = await adapter.get('nonExistent');
            expect(result).toBeNull();
        });

        test('should remove data', async () => {
            const adapter = new LocalStorageAdapter();
            await adapter.set('testKey', 'value');
            await adapter.remove('testKey');
            const result = await adapter.get('testKey');
            expect(result).toBeNull();
        });

        test('should check if key exists', async () => {
            const adapter = new LocalStorageAdapter();
            await adapter.set('existingKey', 'value');
            
            expect(await adapter.has('existingKey')).toBe(true);
            expect(await adapter.has('nonExistentKey')).toBe(false);
        });
    });

    describe('Batch Operations', () => {
        test('should get multiple keys', async () => {
            const adapter = new LocalStorageAdapter();
            await adapter.set('key1', 'value1');
            await adapter.set('key2', 'value2');
            
            const result = await adapter.getMultiple(['key1', 'key2', 'key3']);
            expect(result).toEqual({
                key1: 'value1',
                key2: 'value2',
                key3: null
            });
        });

        test('should set multiple keys', async () => {
            const adapter = new LocalStorageAdapter();
            await adapter.setMultiple({
                key1: 'value1',
                key2: 'value2'
            });
            
            expect(await adapter.get('key1')).toBe('value1');
            expect(await adapter.get('key2')).toBe('value2');
        });
    });

    describe('Key Management', () => {
        test('should get all keys', async () => {
            const adapter = new LocalStorageAdapter();
            await adapter.set('key1', 'value1');
            await adapter.set('key2', 'value2');
            
            const keys = await adapter.getAllKeys();
            expect(keys).toContain('key1');
            expect(keys).toContain('key2');
        });

        test('should clear all data', async () => {
            const adapter = new LocalStorageAdapter();
            await adapter.set('key1', 'value1');
            await adapter.set('key2', 'value2');
            
            await adapter.clear();
            
            const keys = await adapter.getAllKeys();
            expect(keys.length).toBe(0);
        });

        test('should use prefix for keys', async () => {
            const adapter = new LocalStorageAdapter({ prefix: 'test_' });
            await adapter.set('myKey', 'value');
            
            // Check that the full key includes prefix
            expect(mockChromeStorage.data['test_myKey']).toBe('value');
        });
    });

    describe('localStorage Fallback', () => {
        test('should fallback to localStorage when Chrome Storage unavailable', async () => {
            // Temporarily disable Chrome Storage
            const adapter = new LocalStorageAdapter({ preferChrome: false });
            
            await adapter.set('localKey', { data: 'test' });
            const result = await adapter.get('localKey');
            
            expect(result).toEqual({ data: 'test' });
        });

        test('should handle localStorage string values', async () => {
            const adapter = new LocalStorageAdapter({ preferChrome: false });
            
            await adapter.set('stringKey', 'simple string');
            const result = await adapter.get('stringKey');
            
            expect(result).toBe('simple string');
        });
    });

    describe('Storage Type Detection', () => {
        test('should return correct storage type', () => {
            const chromeAdapter = new LocalStorageAdapter({ preferChrome: true });
            expect(chromeAdapter.getStorageType()).toBe('chrome');
            
            const localAdapter = new LocalStorageAdapter({ preferChrome: false });
            expect(localAdapter.getStorageType()).toBe('localStorage');
        });
    });

    describe('Usage Statistics', () => {
        test('should return usage information', async () => {
            const adapter = new LocalStorageAdapter();
            await adapter.set('key1', 'value1');
            await adapter.set('key2', 'value2');
            
            const usage = await adapter.getUsage();
            
            expect(usage.type).toBe('chrome');
            expect(typeof usage.bytesInUse).toBe('number');
            expect(typeof usage.quota).toBe('number');
            expect(usage.itemCount).toBe(2);
        });
    });

    describe('Change Listener', () => {
        test('should register change listener', () => {
            const adapter = new LocalStorageAdapter();
            const callback = jest.fn();
            
            const unsubscribe = adapter.onChanged(callback);
            
            expect(chrome.storage.onChanged.addListener).toHaveBeenCalled();
            expect(typeof unsubscribe).toBe('function');
        });

        test('should unregister change listener', () => {
            const adapter = new LocalStorageAdapter();
            const callback = jest.fn();
            
            const unsubscribe = adapter.onChanged(callback);
            unsubscribe();
            
            expect(chrome.storage.onChanged.removeListener).toHaveBeenCalled();
        });
    });

    describe('Error Handling', () => {
        test('should handle Chrome Storage errors gracefully', async () => {
            const adapter = new LocalStorageAdapter();
            
            // Simulate error
            chrome.runtime.lastError = { message: 'Test error' };
            mockChromeStorage.get.mockImplementationOnce((keys, callback) => {
                callback({});
            });
            
            // Should not throw, should fallback
            const result = await adapter.get('errorKey');
            expect(result).toBeNull();
            
            // Reset
            chrome.runtime.lastError = null;
        });

        test('should use memory fallback when all storage fails', async () => {
            // Create adapter that will use memory fallback
            const adapter = new LocalStorageAdapter();
            adapter.useChrome = false;
            
            // Mock localStorage to throw
            const originalSetItem = localStorage.setItem;
            localStorage.setItem = () => { throw new Error('Storage full'); };
            
            // Should use memory fallback
            await adapter.set('memoryKey', 'memoryValue');
            
            // Restore
            localStorage.setItem = originalSetItem;
            
            // Value should be in memory
            expect(adapter._memoryFallback['whatsup_sync_memoryKey']).toBe('memoryValue');
        });
    });

    describe('Data Types', () => {
        test('should handle various data types', async () => {
            const adapter = new LocalStorageAdapter();
            
            // String
            await adapter.set('string', 'hello');
            expect(await adapter.get('string')).toBe('hello');
            
            // Number
            await adapter.set('number', 42);
            expect(await adapter.get('number')).toBe(42);
            
            // Boolean
            await adapter.set('boolean', true);
            expect(await adapter.get('boolean')).toBe(true);
            
            // Array
            await adapter.set('array', [1, 2, 3]);
            expect(await adapter.get('array')).toEqual([1, 2, 3]);
            
            // Object
            await adapter.set('object', { nested: { value: 'test' } });
            expect(await adapter.get('object')).toEqual({ nested: { value: 'test' } });
            
            // Null
            await adapter.set('null', null);
            expect(await adapter.get('null')).toBeNull();
        });
    });
});
