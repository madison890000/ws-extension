# API Client - 简化的 API 优先客户端

## 📋 项目概述

这是一个简化的 API 客户端实现，采用 **API 优先** 策略，替代了之前复杂的同步管理器。

### 核心理念

- **API 优先**：所有数据操作直接调用 API，API 是唯一的数据真实来源
- **缓存加速**：本地缓存仅用于快速初始加载，不参与数据同步逻辑
- **简单直接**：没有离线队列、冲突解决等复杂逻辑
- **失败降级**：API 失败时从缓存读取，但不会自动重试

## 📁 文件结构

```
WhatsUp-Tool/
├── js/
│   ├── cache-manager.js                    # 缓存管理器
│   ├── api-client.js                       # API 客户端
│   └── api-client-integration-example.js   # 集成示例
├── docs/
│   ├── API-CLIENT-README.md                # 本文件
│   └── API-CLIENT-USAGE.md                 # 详细使用指南
└── tests/
    └── api-client.test.js                  # 单元测试
```

## 🚀 快速开始

### 1. 引入文件

```html
<script src="js/cache-manager.js"></script>
<script src="js/api-client.js"></script>
```

### 2. 创建实例

```javascript
const apiClient = new APIClient({
    baseURL: 'http://localhost:3000/api'
});
```

### 3. 使用

```javascript
// GET 请求
const data = await apiClient.get('/config');

// POST 请求
await apiClient.post('/config', { theme: 'dark' });

// PUT 请求
await apiClient.put('/config', { language: 'zh' });

// DELETE 请求
await apiClient.delete('/config/123');
```

## 🎯 核心功能

### CacheManager（缓存管理器）

简单的缓存实现，支持 Chrome Storage 和 localStorage。

**方法：**
- `get(key)` - 获取缓存
- `set(key, data)` - 设置缓存
- `invalidate(key)` - 清除指定缓存
- `clear()` - 清除所有缓存

### APIClient（API 客户端）

直接调用 API，自动处理缓存。

**方法：**
- `get(endpoint, options)` - GET 请求，支持缓存
- `post(endpoint, data)` - POST 请求，自动清除缓存
- `put(endpoint, data)` - PUT 请求，自动清除缓存
- `delete(endpoint)` - DELETE 请求，自动清除缓存
- `setToken(token)` - 设置认证 token
- `getToken()` - 获取认证 token
- `clearToken()` - 清除认证 token

## 📊 与旧方案对比

### 旧方案（复杂）

```
SyncManager
├── SyncQueue（离线队列）
├── ConflictResolver（冲突解决）
├── SyncStatus（状态管理）
├── LocalStorageAdapter（存储适配器）
└── 复杂的同步逻辑
```

**问题：**
- ❌ 代码复杂，难以维护
- ❌ 需要管理离线队列
- ❌ 需要处理冲突解决
- ❌ 需要维护同步状态
- ❌ 实现成本高

### 新方案（简单）

```
APIClient
├── CacheManager（简单缓存）
└── 直接 API 调用
```

**优势：**
- ✅ 代码简单，易于理解
- ✅ 没有复杂的同步逻辑
- ✅ API 优先，数据一致性好
- ✅ 自动缓存，性能优秀
- ✅ 实现成本低

## 🧪 测试

运行测试：

```bash
npm test -- tests/api-client.test.js
```

测试覆盖：
- ✅ GET 请求和缓存
- ✅ POST/PUT/DELETE 请求
- ✅ 缓存失效
- ✅ 错误处理
- ✅ 认证管理
- ✅ 缓存管理器

**测试结果：** 15/15 通过 ✅

## 📖 使用示例

### 配置管理

```javascript
class ConfigManager {
    constructor(apiClient) {
        this.apiClient = apiClient;
    }

    async load() {
        // 优先使用缓存，快速加载
        return await this.apiClient.get('/config', { useCache: true });
    }

    async save(config) {
        return await this.apiClient.post('/config', config);
    }
}
```

### 保存消息管理

```javascript
class SavedMessagesManager {
    constructor(apiClient) {
        this.apiClient = apiClient;
    }

    async getAll() {
        return await this.apiClient.get('/saved-messages', { useCache: true });
    }

    async create(message) {
        return await this.apiClient.post('/saved-messages', message);
    }

    async update(id, updates) {
        return await this.apiClient.put(`/saved-messages/${id}`, updates);
    }

    async delete(id) {
        return await this.apiClient.delete(`/saved-messages/${id}`);
    }
}
```

## 🔧 集成指南

### 替换现有的 SyncManager

**步骤 1：** 移除旧的同步管理器

```javascript
// 移除这些
import { SyncManager } from './sync-manager.js';
import { SyncQueue } from './sync-queue.js';
import { ConflictResolver } from './conflict-resolver.js';
```

**步骤 2：** 引入新的 APIClient

```javascript
// 添加这些
import APIClient from './api-client.js';
import CacheManager from './cache-manager.js';
```

**步骤 3：** 更新代码

```javascript
// 旧代码
const syncManager = new SyncManager({ ... });
await syncManager.save(key, data);
const result = await syncManager.load(key);

// 新代码
const apiClient = new APIClient({ baseURL: 'http://localhost:3000/api' });
await apiClient.post('/config', data);
const result = await apiClient.get('/config');
```

## 📚 详细文档

查看 [API-CLIENT-USAGE.md](./API-CLIENT-USAGE.md) 获取完整的使用指南。

## ✅ 任务完成情况

- [x] 1.1 创建 CacheManager 类
- [x] 2.1 创建 APIClient 类
- [x] 2.2 实现缓存降级
- [x] 3.1 创建集成示例（ConfigManager）
- [x] 4.1 创建集成示例（SavedMessages）
- [x] 5.1 实现错误处理
- [x] 6. 测试通过（15/15）
- [x] 7.1 添加 JSDoc 注释
- [x] 7.2 创建使用指南

## 🎉 总结

新的 APIClient 实现了以下目标：

1. **简化架构**：从复杂的同步管理器简化为直接的 API 调用
2. **提升性能**：通过缓存实现快速加载
3. **降低复杂度**：移除了离线队列、冲突解决等复杂逻辑
4. **易于维护**：代码简单清晰，易于理解和修改
5. **完整测试**：15 个单元测试全部通过

这个实现完全满足了"每次都是去调用 API 就好了，这样子最快"的需求！
