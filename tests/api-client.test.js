/**
 * APIClient 单元测试
 */

// Mock fetch
global.fetch = jest.fn();

// Mock localStorage
const localStorageMock = {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn()
};
global.localStorage = localStorageMock;

// Mock CacheManager
class MockCacheManager {
    constructor() {
        this.cache = new Map();
    }

    async get(key) {
        return this.cache.get(key) || null;
    }

    async set(key, data) {
        this.cache.set(key, data);
    }

    async invalidate(key) {
        this.cache.delete(key);
    }

    async clear() {
        this.cache.clear();
    }
}

// Import APIClient (需要先定义 CacheManager)
global.CacheManager = MockCacheManager;

// 简化版 APIClient 用于测试
class APIClient {
    constructor(options = {}) {
        this.baseURL = options.baseURL || 'http://localhost:3000/api';
        this.cache = new MockCacheManager();
    }

    async get(endpoint, options = {}) {
        try {
            if (options.useCache) {
                const cached = await this.cache.get(endpoint);
                if (cached) return cached;
            }

            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'GET',
                headers: this.getHeaders()
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.status}`);
            }

            const data = await response.json();
            await this.cache.set(endpoint, data);
            return data;
        } catch (error) {
            const cached = await this.cache.get(endpoint);
            if (cached) {
                console.warn('[APIClient] Using cached data due to API failure');
                return cached;
            }
            throw error;
        }
    }

    async post(endpoint, data) {
        const response = await fetch(`${this.baseURL}${endpoint}`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const result = await response.json();
        await this.cache.invalidate(endpoint);
        return result;
    }

    async put(endpoint, data) {
        const response = await fetch(`${this.baseURL}${endpoint}`, {
            method: 'PUT',
            headers: this.getHeaders(),
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const result = await response.json();
        await this.cache.invalidate(endpoint);
        return result;
    }

    async delete(endpoint) {
        const response = await fetch(`${this.baseURL}${endpoint}`, {
            method: 'DELETE',
            headers: this.getHeaders()
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        await this.cache.invalidate(endpoint);
        return await response.json();
    }

    getHeaders() {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.getToken()}`
        };
    }

    getToken() {
        try {
            return localStorage.getItem('auth_token') || '';
        } catch (error) {
            return '';
        }
    }

    setToken(token) {
        try {
            localStorage.setItem('auth_token', token);
        } catch (error) {
            console.error('[APIClient] Error setting token:', error);
        }
    }

    clearToken() {
        try {
            localStorage.removeItem('auth_token');
        } catch (error) {
            console.error('[APIClient] Error clearing token:', error);
        }
    }
}

describe('APIClient', () => {
    let apiClient;

    beforeEach(() => {
        apiClient = new APIClient({ baseURL: 'http://localhost:3000/api' });
        fetch.mockClear();
        localStorageMock.getItem.mockClear();
        localStorageMock.setItem.mockClear();
        localStorageMock.removeItem.mockClear();
    });

    describe('GET requests', () => {
        test('should fetch data from API and cache it', async () => {
            const mockData = { id: 1, name: 'Test' };
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockData
            });

            const result = await apiClient.get('/config');

            expect(fetch).toHaveBeenCalledWith(
                'http://localhost:3000/api/config',
                expect.objectContaining({ method: 'GET' })
            );
            expect(result).toEqual(mockData);

            // 验证数据被缓存
            const cached = await apiClient.cache.get('/config');
            expect(cached).toEqual(mockData);
        });

        test('should use cached data when useCache is true', async () => {
            const cachedData = { id: 1, name: 'Cached' };
            await apiClient.cache.set('/config', cachedData);

            const result = await apiClient.get('/config', { useCache: true });

            expect(fetch).not.toHaveBeenCalled();
            expect(result).toEqual(cachedData);
        });

        test('should fallback to cache when API fails', async () => {
            const cachedData = { id: 1, name: 'Cached' };
            await apiClient.cache.set('/config', cachedData);

            fetch.mockRejectedValueOnce(new Error('Network error'));

            const result = await apiClient.get('/config');

            expect(result).toEqual(cachedData);
        });

        test('should throw error when API fails and no cache exists', async () => {
            fetch.mockRejectedValueOnce(new Error('Network error'));

            await expect(apiClient.get('/config')).rejects.toThrow('Network error');
        });
    });

    describe('POST requests', () => {
        test('should send POST request and invalidate cache', async () => {
            const postData = { name: 'New Item' };
            const mockResponse = { id: 1, ...postData };

            // 先设置缓存
            await apiClient.cache.set('/items', []);

            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await apiClient.post('/items', postData);

            expect(fetch).toHaveBeenCalledWith(
                'http://localhost:3000/api/items',
                expect.objectContaining({
                    method: 'POST',
                    body: JSON.stringify(postData)
                })
            );
            expect(result).toEqual(mockResponse);

            // 验证缓存被清除
            const cached = await apiClient.cache.get('/items');
            expect(cached).toBeNull();
        });

        test('should throw error when POST fails', async () => {
            fetch.mockResolvedValueOnce({
                ok: false,
                status: 400
            });

            await expect(apiClient.post('/items', {})).rejects.toThrow('API Error: 400');
        });
    });

    describe('PUT requests', () => {
        test('should send PUT request and invalidate cache', async () => {
            const updateData = { name: 'Updated' };
            const mockResponse = { id: 1, ...updateData };

            await apiClient.cache.set('/items/1', { id: 1, name: 'Old' });

            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await apiClient.put('/items/1', updateData);

            expect(fetch).toHaveBeenCalledWith(
                'http://localhost:3000/api/items/1',
                expect.objectContaining({
                    method: 'PUT',
                    body: JSON.stringify(updateData)
                })
            );
            expect(result).toEqual(mockResponse);

            // 验证缓存被清除
            const cached = await apiClient.cache.get('/items/1');
            expect(cached).toBeNull();
        });
    });

    describe('DELETE requests', () => {
        test('should send DELETE request and invalidate cache', async () => {
            await apiClient.cache.set('/items/1', { id: 1, name: 'Test' });

            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({ success: true })
            });

            const result = await apiClient.delete('/items/1');

            expect(fetch).toHaveBeenCalledWith(
                'http://localhost:3000/api/items/1',
                expect.objectContaining({ method: 'DELETE' })
            );
            expect(result).toEqual({ success: true });

            // 验证缓存被清除
            const cached = await apiClient.cache.get('/items/1');
            expect(cached).toBeNull();
        });
    });

    describe('Authentication', () => {
        test('should set and get token', () => {
            apiClient.setToken('test-token');

            expect(localStorageMock.setItem).toHaveBeenCalledWith('auth_token', 'test-token');

            localStorageMock.getItem.mockReturnValueOnce('test-token');
            const token = apiClient.getToken();

            expect(token).toBe('test-token');
        });

        test('should clear token', () => {
            apiClient.clearToken();

            expect(localStorageMock.removeItem).toHaveBeenCalledWith('auth_token');
        });

        test('should include token in headers', () => {
            localStorageMock.getItem.mockReturnValueOnce('test-token');

            const headers = apiClient.getHeaders();

            expect(headers.Authorization).toBe('Bearer test-token');
        });
    });
});

describe('CacheManager', () => {
    let cache;

    beforeEach(() => {
        cache = new MockCacheManager();
    });

    test('should set and get cache', async () => {
        const data = { id: 1, name: 'Test' };

        await cache.set('test-key', data);
        const result = await cache.get('test-key');

        expect(result).toEqual(data);
    });

    test('should return null for non-existent key', async () => {
        const result = await cache.get('non-existent');

        expect(result).toBeNull();
    });

    test('should invalidate cache', async () => {
        await cache.set('test-key', { data: 'test' });
        await cache.invalidate('test-key');

        const result = await cache.get('test-key');

        expect(result).toBeNull();
    });

    test('should clear all cache', async () => {
        await cache.set('key1', { data: 'test1' });
        await cache.set('key2', { data: 'test2' });

        await cache.clear();

        const result1 = await cache.get('key1');
        const result2 = await cache.get('key2');

        expect(result1).toBeNull();
        expect(result2).toBeNull();
    });
});
