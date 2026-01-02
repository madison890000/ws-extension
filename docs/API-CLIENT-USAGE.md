# APIClient 使用指南

## 概述

APIClient 是一个简化的 API 客户端，采用 **API 优先** 策略。所有数据操作直接调用 API，本地缓存仅用于提升加载速度和提供 API 失败时的降级方案。

## 核心特性

- ✅ **API 优先**：所有写操作直接调用 API
- ✅ **自动缓存**：成功的 API 响应自动缓存
- ✅ **失败降级**：API 失败时从缓存读取
- ✅ **简单直接**：没有复杂的同步逻辑

## 快速开始

### 1. 引入文件

```html
<!-- 先引入 CacheManager -->
<script src="js/cache-manager.js"></script>

<!-- 再引入 APIClient -->
<script src="js/api-client.js"></script>
```

### 2. 创建实例

```javascript
// 创建 APIClient 实例
const apiClient = new APIClient({
    baseURL: 'http://localhost:3000/api'  // 你的 API 服务器地址
});

// 设置认证 token（可选）
apiClient.setToken('your-auth-token-here');
```

### 3. 使用 API

```javascript
// GET 请求
const data = await apiClient.get('/config');

// POST 请求
const result = await apiClient.post('/config', { theme: 'dark' });

// PUT 请求
const updated = await apiClient.put('/config', { language: 'zh' });

// DELETE 请求
await apiClient.delete('/config/123');
```

## API 方法详解

### get(endpoint, options)

发送 GET 请求，支持缓存。

**参数：**
- `endpoint` (string): API 端点，如 `/config`
- `options` (object): 可选配置
  - `useCache` (boolean): 是否优先使用缓存，默认 false

**返回：** Promise<any> - API 响应数据

**示例：**

```javascript
// 普通 GET 请求
const data = await apiClient.get('/config');

// 优先使用缓存（快速加载）
const cachedData = await apiClient.get('/config', { useCache: true });
```

**缓存行为：**
1. 如果 `useCache: true`，先返回缓存数据（如果存在）
2. 调用 API 获取最新数据
3. 成功后自动更新缓存
4. 如果 API 失败，尝试返回缓存数据

### post(endpoint, data)

发送 POST 请求，自动清除相关缓存。

**参数：**
- `endpoint` (string): API 端点
- `data` (any): 请求数据

**返回：** Promise<any> - API 响应数据

**示例：**

```javascript
const result = await apiClient.post('/saved-messages', {
    title: 'Welcome',
    content: 'Hello World!'
});
```

### put(endpoint, data)

发送 PUT 请求，自动清除相关缓存。

**参数：**
- `endpoint` (string): API 端点
- `data` (any): 请求数据

**返回：** Promise<any> - API 响应数据

**示例：**

```javascript
const updated = await apiClient.put('/saved-messages/123', {
    content: 'Updated content'
});
```

### delete(endpoint)

发送 DELETE 请求，自动清除相关缓存。

**参数：**
- `endpoint` (string): API 端点

**返回：** Promise<any> - API 响应数据

**示例：**

```javascript
await apiClient.delete('/saved-messages/123');
```

## 认证管理

### setToken(token)

设置认证 token。

```javascript
apiClient.setToken('your-auth-token');
```

### getToken()

获取当前 token。

```javascript
const token = apiClient.getToken();
```

### clearToken()

清除 token。

```javascript
apiClient.clearToken();
```

## 缓存管理

APIClient 内部使用 CacheManager 管理缓存。你也可以直接使用 CacheManager：

```javascript
const cache = new CacheManager();

// 获取缓存
const data = await cache.get('/config');

// 设置缓存
await cache.set('/config', { theme: 'dark' });

// 清除指定缓存
await cache.invalidate('/config');

// 清除所有缓存
await cache.clear();
```

## 集成示例

### 配置管理器集成

```javascript
class ConfigManager {
    constructor(apiClient) {
        this.apiClient = apiClient;
        this.config = {};
    }

    // 加载配置 - 优先使用缓存
    async load() {
        try {
            // 先从缓存快速加载
            this.config = await this.apiClient.get('/config', { useCache: true });
            
            // 后台刷新
            setTimeout(async () => {
                this.config = await this.apiClient.get('/config');
            }, 100);
            
            return this.config;
        } catch (error) {
            console.error('Failed to load config:', error);
            return this.getDefaultConfig();
        }
    }

    // 保存配置 - 直接调用 API
    async save(config) {
        const result = await this.apiClient.post('/config', config);
        this.config = result.data || config;
        return result;
    }

    // 更新配置
    async update(updates) {
        const result = await this.apiClient.put('/config', updates);
        this.config = { ...this.config, ...updates };
        return result;
    }

    getDefaultConfig() {
        return { theme: 'light', language: 'en' };
    }
}

// 使用
const configManager = new ConfigManager(apiClient);
await configManager.load();
await configManager.update({ theme: 'dark' });
```

### 保存消息管理器集成

```javascript
class SavedMessagesManager {
    constructor(apiClient) {
        this.apiClient = apiClient;
        this.messages = [];
    }

    // 获取所有消息
    async getAll() {
        this.messages = await this.apiClient.get('/saved-messages', { useCache: true });
        return this.messages;
    }

    // 创建新消息
    async create(message) {
        const result = await this.apiClient.post('/saved-messages', message);
        await this.getAll(); // 刷新列表
        return result;
    }

    // 更新消息
    async update(id, updates) {
        const result = await this.apiClient.put(`/saved-messages/${id}`, updates);
        await this.getAll(); // 刷新列表
        return result;
    }

    // 删除消息
    async delete(id) {
        await this.apiClient.delete(`/saved-messages/${id}`);
        await this.getAll(); // 刷新列表
        return true;
    }
}

// 使用
const messagesManager = new SavedMessagesManager(apiClient);
const messages = await messagesManager.getAll();
await messagesManager.create({ title: 'Test', content: 'Hello' });
```

## 错误处理

```javascript
try {
    const data = await apiClient.get('/config');
} catch (error) {
    console.error('API call failed:', error);
    // 错误已经在 APIClient 内部处理
    // 如果有缓存，会自动返回缓存数据
}
```

## 最佳实践

### 1. 快速初始加载

使用 `useCache: true` 实现快速初始加载：

```javascript
// 先快速显示缓存数据
const cachedData = await apiClient.get('/config', { useCache: true });
renderUI(cachedData);

// 后台刷新最新数据
setTimeout(async () => {
    const freshData = await apiClient.get('/config');
    renderUI(freshData);
}, 100);
```

### 2. 写操作后刷新

写操作（POST/PUT/DELETE）会自动清除缓存，建议之后重新获取数据：

```javascript
// 创建新数据
await apiClient.post('/saved-messages', newMessage);

// 重新获取列表（会从 API 获取最新数据）
const messages = await apiClient.get('/saved-messages');
```

### 3. 统一错误处理

```javascript
async function safeApiCall(apiCall) {
    try {
        return await apiCall();
    } catch (error) {
        console.error('API Error:', error);
        // 显示用户友好的错误消息
        showErrorToast('操作失败，请稍后重试');
        return null;
    }
}

// 使用
const data = await safeApiCall(() => apiClient.get('/config'));
```

## 与旧代码的对比

### 旧方式（复杂）

```javascript
// 需要管理同步队列、冲突解决、状态管理等
const syncManager = new SyncManager({
    apiClient: apiAdapter,
    syncQueue: new SyncQueue(),
    conflictResolver: new ConflictResolver(),
    status: new SyncStatus()
});

await syncManager.save(key, data);
await syncManager.sync();
const status = syncManager.getStatus();
```

### 新方式（简单）

```javascript
// 直接调用 API，自动处理缓存
const apiClient = new APIClient({ baseURL: 'http://localhost:3000/api' });

await apiClient.post('/config', data);
const data = await apiClient.get('/config');
```

## 常见问题

### Q: 如何清除所有缓存？

```javascript
const cache = apiClient.cache;
await cache.clear();
```

### Q: 如何禁用缓存？

不使用 `useCache: true` 选项即可，默认每次都调用 API。

### Q: 缓存存储在哪里？

优先使用 Chrome Storage，如果不可用则使用 localStorage。

### Q: 如何处理认证失败？

```javascript
try {
    const data = await apiClient.get('/config');
} catch (error) {
    if (error.message.includes('401')) {
        // 认证失败，重新登录
        apiClient.clearToken();
        redirectToLogin();
    }
}
```

## 总结

APIClient 提供了一个简单直接的方式来与 API 交互：

- ✅ 所有操作直接调用 API
- ✅ 自动缓存提升性能
- ✅ API 失败时自动降级到缓存
- ✅ 没有复杂的同步逻辑

这种方式比复杂的同步管理器更容易理解和维护，同时仍然提供了良好的用户体验。
