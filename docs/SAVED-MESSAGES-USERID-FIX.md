# 快捷消息 user_id 修复说明

## 问题描述

快捷消息（Saved Messages）功能在保存和加载消息时，`user_id` 没有正确获取当前 WhatsApp 账号的电话号码，导致：

1. 保存的消息无法正确关联到当前用户
2. API 请求中的 `user_id` 参数不正确
3. 多账号切换时可能出现数据混乱

## 根本原因

`SavedMessagesSync` 类在初始化时需要传入 `userId`，但是：
- 构造函数中 `userId` 默认为 `null`
- `init()` 方法没有自动获取当前 WhatsApp 账号
- 依赖外部代码手动设置 `userId`

## 解决方案

### 1. 自动获取 userId

添加 `_getCurrentUserId()` 方法，自动从 WhatsApp 全局变量获取当前账号：

```javascript
_getCurrentUserId() {
    // 方法1: 从 mEandMe.user 获取（主要方法）
    if (window.mEandMe?.user && window.mEandMe.user !== '0000000000') {
        return window.mEandMe.user;
    }
    
    // 方法2: 从 mEandMe22.user 获取（备用）
    if (window.mEandMe22?.user && window.mEandMe22.user !== '0000000000') {
        return window.mEandMe22.user;
    }
    
    // 方法3: 从 localStorage 缓存获取
    const cachedUserId = localStorage.getItem('whatsup_current_user_id');
    if (cachedUserId && !cachedUserId.startsWith('device_')) {
        return cachedUserId;
    }
    
    // 方法4: 使用设备ID（最后的选择）
    let deviceId = localStorage.getItem('device_id');
    if (!deviceId) {
        deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        localStorage.setItem('device_id', deviceId);
    }
    return deviceId;
}
```

### 2. 构造函数自动获取

在构造函数中尝试自动获取 `userId`：

```javascript
constructor(options = {}) {
    this.apiClient = options.apiClient || null;
    // 如果没有传入 userId，尝试自动获取
    this.userId = options.userId || this._tryGetCurrentUserId();
    // ...
}
```

### 3. init 方法自动获取

在 `init()` 方法中，如果没有传入 `userId`，自动获取：

```javascript
async init(apiClient, userId) {
    if (apiClient) this.apiClient = apiClient;
    
    // 如果没有传入 userId，自动获取当前 WhatsApp 账号
    if (userId) {
        this.userId = userId;
    } else {
        this.userId = this._getCurrentUserId();
    }
    
    console.log('[SavedMessagesSync] Using userId:', this.userId);
    // ...
}
```

### 4. setUserId 增强

增强 `setUserId()` 方法，支持自动获取和缓存：

```javascript
setUserId(userId) {
    if (!userId) {
        userId = this._getCurrentUserId();
    }
    this.userId = userId;
    console.log('[SavedMessagesSync] userId updated to:', this.userId);
    
    // 缓存到 localStorage
    if (userId && !userId.startsWith('device_') && !userId.startsWith('temp_')) {
        localStorage.setItem('whatsup_current_user_id', userId);
    }
}
```

## 降级策略

获取 `userId` 的优先级顺序：

1. **mEandMe.user** - WhatsApp 主全局变量（最优先）
2. **mEandMe22.user** - WhatsApp 备用全局变量
3. **localStorage 缓存** - 之前保存的用户ID
4. **设备ID** - 最后的降级方案（用于离线场景）

## 使用方式

### 方式 1: 自动获取（推荐）

```javascript
import { getSavedMessagesSync } from './modules/sync-manager/saved-messages-sync.js';

// 创建实例，自动获取当前 WhatsApp 账号
const sync = getSavedMessagesSync();
await sync.init();

// userId 已自动设置
console.log('当前用户:', sync.userId);
```

### 方式 2: 手动指定

```javascript
import { SavedMessagesSync } from './modules/sync-manager/saved-messages-sync.js';

// 手动指定 userId
const sync = new SavedMessagesSync({
    userId: '85251079158'
});
await sync.init();
```

### 方式 3: 延迟设置

```javascript
const sync = getSavedMessagesSync();
await sync.init();

// 稍后更新 userId（例如账号切换后）
sync.setUserId('85298765432');
```

## 测试验证

运行测试文件验证修复：

```bash
# 在浏览器控制台中运行
import('./tests/saved-messages-userid-fix.test.js');
```

测试覆盖：
- ✅ 构造函数自动获取 userId
- ✅ init 方法自动获取 userId
- ✅ setUserId 方法自动获取
- ✅ API 端点包含正确的 user_id
- ✅ userId 缓存功能
- ✅ 降级策略（mEandMe22）
- ✅ 降级策略（localStorage）

## 兼容性

- ✅ 向后兼容：仍然支持手动传入 `userId`
- ✅ 多账号支持：自动检测当前登录账号
- ✅ 离线支持：使用缓存和设备ID降级
- ✅ 性能优化：缓存机制减少重复获取

## 相关文件

- `WhatsUp-Tool/modules/sync-manager/saved-messages-sync.js` - 主要修复文件
- `WhatsUp-Tool/tests/saved-messages-userid-fix.test.js` - 测试文件
- `WhatsUp-Tool/modules/01-message-broadcast/ui.js` - 参考实现（getCurrentUserId）

## 注意事项

1. **WhatsApp 加载时机**：确保在 WhatsApp Web 完全加载后再初始化
2. **账号切换**：账号切换后需要调用 `setUserId()` 更新
3. **缓存清理**：如果需要清除缓存，删除 `localStorage.whatsup_current_user_id`
4. **设备ID**：设备ID仅用于离线场景，不应用于生产环境的用户识别

## 修复效果

修复后，快捷消息功能将：
- ✅ 自动获取当前 WhatsApp 账号的电话号码作为 `user_id`
- ✅ API 请求中包含正确的 `user_id` 参数
- ✅ 支持多账号切换
- ✅ 提供完善的降级策略
- ✅ 缓存机制提升性能
