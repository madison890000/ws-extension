# 状态消息获取功能 - 使用说明

## 📋 概述

状态消息获取功能允许 WhatsUp-Tool 扩展获取当前用户在 WhatsApp 上发布的所有状态消息。这个功能是通过分析 WhatsAppNew 扩展的实现方式开发的。

## 🎯 功能特性

- ✅ 获取所有已发布的状态消息
- ✅ 支持多种消息类型（文本、图片、视频、音频）
- ✅ 提供详细的消息信息（ID、类型、时间戳、内容等）
- ✅ 统计分析功能（按类型统计、总数统计）
- ✅ 多种备用方法确保兼容性
- ✅ 完整的错误处理机制

## 📁 文件结构

```
WhatsUp-Tool/modules/post-status/
├── status-messages.js              # 核心模块：状态消息获取管理器
├── ui.js                           # UI 模块：已集成状态消息功能
├── test-status-messages.js         # 测试脚本：自动化测试套件
├── test-status-messages.html       # 测试页面：可视化测试界面
└── STATUS-MESSAGES-README.md       # 本文档
```

## 🚀 快速开始

### 方法 1：在扩展中使用

扩展加载后，状态消息管理器会自动初始化。你可以在代码中直接使用：

```javascript
// 获取管理器实例
const manager = window.StatusMessagesManager;

// 等待初始化完成
await manager.waitForModules();

// 获取所有状态消息
const messages = manager.getStatusMessages();
console.log('状态消息:', messages);

// 获取格式化的详情
const details = manager.getAllStatusDetails();
console.log('状态详情:', details);

// 获取统计信息
const stats = manager.getStatusStatistics();
console.log('统计信息:', stats);
```

### 方法 2：在控制台测试

1. 打开 WhatsApp Web (https://web.whatsapp.com)
2. 按 F12 打开开发者工具
3. 切换到 Console 标签
4. 输入以下命令：

```javascript
// 检查管理器是否存在
window.StatusMessagesManager

// 初始化管理器
await window.StatusMessagesManager.waitForModules()

// 获取状态消息
window.StatusMessagesManager.getStatusMessages()
```

### 方法 3：运行自动化测试

在控制台中运行测试脚本：

```javascript
// 如果测试脚本已加载，直接运行
testStatusMessages()
```

或者手动加载测试脚本：

1. 打开 `test-status-messages.js` 文件
2. 复制全部内容
3. 粘贴到控制台并按 Enter
4. 测试会自动运行

## 📖 API 文档

### StatusMessagesManager 类

#### 初始化方法

##### `initialize()`
初始化状态消息管理器。

```javascript
const success = await manager.initialize();
```

**返回值：** `Promise<boolean>` - 是否初始化成功

##### `waitForModules()`
等待 WhatsApp 模块加载完成。

```javascript
const success = await manager.waitForModules();
```

**返回值：** `Promise<boolean>` - 是否加载成功

#### 获取方法

##### `getMyStatus()`
获取当前用户的状态对象。

```javascript
const myStatus = manager.getMyStatus();
```

**返回值：** `Object|null` - 状态对象

##### `getStatusMessages()`
获取所有状态消息的原始数组。

```javascript
const messages = manager.getStatusMessages();
```

**返回值：** `Array` - 状态消息数组

##### `getStatusById(statusId)`
根据 ID 获取特定的状态消息。

```javascript
const message = manager.getStatusById('status_id_here');
```

**参数：**
- `statusId` (string) - 状态消息 ID

**返回值：** `Object|null` - 状态消息对象

##### `getStatusDetails(statusMessage)`
获取单个状态消息的格式化详情。

```javascript
const details = manager.getStatusDetails(message);
```

**参数：**
- `statusMessage` (Object) - 状态消息对象

**返回值：** `Object|null` - 格式化的状态详情

**返回对象结构：**
```javascript
{
    id: string,              // 消息 ID
    type: string,            // 消息类型 (text, image, video, audio)
    timestamp: number,       // 时间戳（毫秒）
    body: string,            // 文本内容
    caption: string,         // 媒体标题
    mediaKey: string|null,   // 媒体密钥
    isViewOnce: boolean,     // 是否为阅后即焚
    mimetype: string,        // MIME 类型
    isForwarded: boolean,    // 是否转发
    hasMedia: boolean,       // 是否包含媒体
    _raw: Object            // 原始对象（调试用）
}
```

##### `getAllStatusDetails()`
获取所有状态消息的格式化详情。

```javascript
const allDetails = manager.getAllStatusDetails();
```

**返回值：** `Array` - 格式化的状态详情数组

#### 统计方法

##### `getStatusStatistics()`
获取状态消息的统计信息。

```javascript
const stats = manager.getStatusStatistics();
```

**返回值：** `Object` - 统计信息对象

**返回对象结构：**
```javascript
{
    total: number,        // 总消息数
    text: number,         // 文本消息数
    image: number,        // 图片消息数
    video: number,        // 视频消息数
    audio: number,        // 音频消息数
    other: number,        // 其他类型消息数
    hasMessages: boolean  // 是否有消息
}
```

##### `getStatusMessagesByType()`
按类型分组状态消息。

```javascript
const grouped = manager.getStatusMessagesByType();
```

**返回值：** `Object` - 按类型分组的消息对象

**返回对象结构：**
```javascript
{
    text: Array,    // 文本消息数组
    image: Array,   // 图片消息数组
    video: Array,   // 视频消息数组
    audio: Array,   // 音频消息数组
    other: Array    // 其他类型消息数组
}
```

##### `getRecentStatusMessages(count)`
获取最近的状态消息。

```javascript
const recent = manager.getRecentStatusMessages(10);
```

**参数：**
- `count` (number) - 要获取的消息数量，默认 10

**返回值：** `Array` - 最近的状态消息数组（按时间倒序）

#### 工具方法

##### `hasStatusMessages()`
检查是否有状态消息。

```javascript
const hasMessages = manager.hasStatusMessages();
```

**返回值：** `boolean` - 是否有消息

## 🔧 在 PostStatusUI 中使用

`PostStatusUI` 类已经集成了状态消息功能。你可以直接使用：

```javascript
// 在 PostStatusUI 实例中
const ui = window.postStatusUI;

// 获取状态消息
const messages = ui.getMyStatusMessages();

// 更新统计信息
ui.updateStatusStatistics();

// 检查是否就绪
if (ui.statusMessagesReady) {
    console.log('状态消息功能已就绪');
}
```

## 🧪 测试

### 运行自动化测试

```javascript
// 在控制台运行
testStatusMessages()
```

测试套件包含 8 个测试：

1. ✅ 检查管理器是否存在
2. ✅ 初始化管理器
3. ✅ 获取状态对象
4. ✅ 获取状态消息列表
5. ✅ 获取格式化的状态详情
6. ✅ 获取统计信息
7. ✅ 按类型分组消息
8. ✅ 获取最近的消息

### 使用可视化测试页面

1. 在浏览器中打开 `test-status-messages.html`
2. 点击"初始化管理器"按钮
3. 点击"获取状态消息"按钮
4. 查看结果

## 🐛 故障排除

### 问题 1：管理器未找到

**症状：** `window.StatusMessagesManager` 返回 `undefined`

**解决方案：**
1. 确保扩展已正确加载
2. 刷新 WhatsApp Web 页面
3. 检查控制台是否有错误信息
4. 确认 `manifest.json` 中已包含 `status-messages.js`

### 问题 2：初始化失败

**症状：** `waitForModules()` 返回 `false`

**解决方案：**
1. 等待 WhatsApp Web 完全加载
2. 检查 `window.require` 是否可用
3. 尝试刷新页面
4. 查看控制台日志了解详细错误

### 问题 3：获取不到消息

**症状：** `getStatusMessages()` 返回空数组

**可能原因：**
1. 你还没有发布任何状态消息
2. 状态消息已过期（24小时后自动删除）
3. WhatsApp API 结构发生变化

**解决方案：**
1. 先发布一条测试状态
2. 检查 `myStatus` 对象的结构
3. 查看控制台日志

### 问题 4：在控制台中无法访问

**症状：** 在浏览器控制台中 `window.StatusMessagesManager` 是 `undefined`

**原因：** 扩展代码运行在隔离的上下文中

**解决方案：**
- 状态消息管理器运行在 MAIN world（页面上下文）中，应该可以在控制台访问
- 如果仍然无法访问，检查 `manifest.json` 中的 `world: "MAIN"` 配置

## 📊 实现原理

### 技术架构

```
┌─────────────────────────────────────────────────────────┐
│  WhatsApp Web 页面                                       │
│  ┌───────────────────────────────────────────────────┐  │
│  │  window.require('WAWebStatusCollection')          │  │
│  │         ↓                                          │  │
│  │  StatusCollection.getMyStatus()                   │  │
│  │         ↓                                          │  │
│  │  myStatus.msgs._models                            │  │
│  └───────────────────────────────────────────────────┘  │
│                      ↓                                   │
│  ┌───────────────────────────────────────────────────┐  │
│  │  StatusMessagesManager (status-messages.js)       │  │
│  │  - 封装访问逻辑                                    │  │
│  │  - 提供统一 API                                    │  │
│  │  - 多种备用方法                                    │  │
│  └───────────────────────────────────────────────────┘  │
│                      ↓                                   │
│  ┌───────────────────────────────────────────────────┐  │
│  │  PostStatusUI (ui.js)                             │  │
│  │  - 集成状态消息功能                                │  │
│  │  - 提供 UI 接口                                    │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### 访问方法

管理器使用三种备用方法来访问状态消息：

1. **方法 1：使用 `window.require`**（推荐）
   ```javascript
   const StatusCollection = window.require('WAWebStatusCollection');
   const myStatus = StatusCollection.StatusCollection.getMyStatus();
   ```

2. **方法 2：使用 `window.Store`**
   ```javascript
   const myStatus = window.Store.StatusCollection.getMyStatus();
   ```

3. **方法 3：使用 `window.WUPE`**（如果可用）
   ```javascript
   const myStatus = window.WUPE.status.myStatus();
   ```

### 数据结构

```javascript
// myStatus 对象结构
{
    msgs: {
        _models: [
            {
                id: {
                    _serialized: "status_message_id"
                },
                type: "text" | "image" | "video" | "audio",
                t: 1703001234,  // Unix 时间戳（秒）
                body: "消息内容",
                caption: "媒体标题",
                mediaKey: "...",
                // ... 其他属性
            }
        ]
    }
}
```

## 🔄 更新日志

### v1.0.0 (2025-12-20)

- ✅ 初始版本发布
- ✅ 实现状态消息获取功能
- ✅ 集成到 PostStatusUI
- ✅ 添加自动化测试套件
- ✅ 创建可视化测试页面
- ✅ 完整的文档

## 📝 参考资料

- [WhatsAppNew 分析文档](../../WhatsAppNew-状态消息获取方法分析.md)
- [WhatsAppNew 深度分析](../../WhatsAppNew-状态浏览和评论获取-深度分析.md)

## 🤝 贡献

如果你发现 bug 或有改进建议，请：

1. 在控制台运行测试套件
2. 记录错误信息和测试结果
3. 提供详细的复现步骤

## 📄 许可证

本功能是 WhatsUp-Tool 扩展的一部分。

---

**最后更新：** 2025-12-20
**版本：** 1.0.0
**作者：** WhatsUp-Tool Team
