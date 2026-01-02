# 状态浏览和互动数据获取 API 使用说明

## 📋 概述

本模块实现了基于 WhatsAppNew 的状态浏览和互动数据获取功能，提供了完整的 API 来获取状态的浏览者、回复统计等信息。

## 🎯 核心功能

- ✅ 获取状态的浏览记录（浏览者列表）
- ✅ 获取状态的回复统计
- ✅ 获取浏览者的详细信息（姓名、头像、电话等）
- ✅ 批量获取多个状态的统计信息
- ✅ 支持增量加载和分页显示

## 📦 模块文件

```
WhatsUp-Tool/modules/post-status/
├── status-viewers-api.js      # 核心 API 模块
├── status-messages.js          # 状态消息管理（已增强）
├── viewer-list.js              # 浏览者列表组件（已更新）
├── test-viewers-api.js         # 测试文件
└── VIEWERS-API-README.md       # 本文档
```

## 🚀 快速开始

### 1. 加载模块

在 `manifest.json` 中添加模块：

```json
{
  "content_scripts": [
    {
      "matches": ["https://web.whatsapp.com/*"],
      "js": [
        "modules/post-status/status-viewers-api.js",
        "modules/post-status/status-messages.js",
        "modules/post-status/viewer-list.js"
      ]
    }
  ]
}
```

### 2. 初始化 API

```javascript
// API 会自动初始化，也可以手动初始化
await window.StatusViewersAPI.initialize();
```

### 3. 基本使用

```javascript
// 获取状态消息列表
const messages = window.StatusMessagesManager.getStatusMessages();

// 获取第一条状态的浏览和回复统计
const firstStatus = messages[0];
const stats = await window.StatusMessagesManager.getStatusViewersAndReplies(firstStatus);

console.log('浏览人数:', stats.viewersCount);
console.log('回复数量:', stats.repliesCount);

// 获取浏览者详细信息
const viewers = await window.StatusMessagesManager.getStatusViewersDetails(firstStatus);
console.log('浏览者列表:', viewers);
```

## 📚 API 文档

### StatusViewersAPI

核心 API 类，提供底层数据获取功能。

#### 方法列表

##### `initialize()`

初始化 API，检查 WUPE 对象是否可用。

```javascript
const success = await window.StatusViewersAPI.initialize();
```

**返回值**: `Promise<boolean>` - 是否初始化成功

---

##### `getStatusAck(statusId)`

获取状态的浏览记录（Acknowledgment）。

```javascript
const ackData = await window.StatusViewersAPI.getStatusAck(statusId);
console.log('浏览人数:', ackData.read.length);
```

**参数**:
- `statusId` (string): 状态ID（完整的 `_serialized` 格式）

**返回值**: `Promise<Object|null>`
```javascript
{
  read: [
    { id: { _serialized: "123456789@c.us" }, t: 1703001234 },
    // ...
  ]
}
```

---

##### `getStatusRepliesStats(statusId)`

获取状态的回复统计。

```javascript
const repliesStats = await window.StatusViewersAPI.getStatusRepliesStats(statusId);
console.log('回复数量:', repliesStats.total);
```

**参数**:
- `statusId` (string): 状态ID（不带前缀的 ID）

**返回值**: `Promise<Object|null>`
```javascript
{
  total: 5  // 回复数量
}
```

---

##### `getViewersDetails(statusId)`

获取浏览者的详细信息列表。

```javascript
const viewers = await window.StatusViewersAPI.getViewersDetails(statusId);
```

**参数**:
- `statusId` (string): 状态ID

**返回值**: `Promise<Array>`
```javascript
[
  {
    id: "123456789@c.us",
    name: "张三",
    pushname: "Zhang San",
    phone: "+86 123 4567 8900",
    profilePic: "https://...",
    viewTime: 1703001234000,  // 毫秒时间戳
    timestamp: 1703001234,     // 秒时间戳
    isContact: true,
    _raw: { /* 原始数据 */ }
  },
  // ...
]
```

---

##### `getStatusStats(statusId, statusIdShort)`

获取状态的完整统计信息（浏览 + 回复）。

```javascript
const stats = await window.StatusViewersAPI.getStatusStats(statusId, statusIdShort);
```

**参数**:
- `statusId` (string): 状态ID（完整格式）
- `statusIdShort` (string): 状态ID（短格式，用于获取回复）

**返回值**: `Promise<Object>`
```javascript
{
  statusId: "...",
  viewersCount: 10,
  repliesCount: 3,
  hasViewers: true,
  hasReplies: true,
  _ackData: { /* 原始浏览数据 */ },
  _repliesStats: { /* 原始回复数据 */ }
}
```

---

##### `getBatchStatusStats(statusList)`

批量获取多个状态的统计信息。

```javascript
const statusList = [
  { id: "status1_id", idShort: "status1" },
  { id: "status2_id", idShort: "status2" }
];
const stats = await window.StatusViewersAPI.getBatchStatusStats(statusList);
```

**参数**:
- `statusList` (Array): 状态列表 `[{id, idShort}, ...]`

**返回值**: `Promise<Array>` - 统计信息数组

---

### StatusMessagesManager

状态消息管理类，提供高级封装。

#### 新增方法

##### `getStatusViewersAndReplies(statusMessage)`

获取状态的浏览和回复统计。

```javascript
const stats = await window.StatusMessagesManager.getStatusViewersAndReplies(statusMessage);
```

**参数**:
- `statusMessage` (Object): 状态消息对象

**返回值**: `Promise<Object>`
```javascript
{
  viewersCount: 10,
  repliesCount: 3,
  hasViewers: true,
  hasReplies: true
}
```

---

##### `getStatusViewersDetails(statusMessage)`

获取状态的浏览者详细信息。

```javascript
const viewers = await window.StatusMessagesManager.getStatusViewersDetails(statusMessage);
```

**参数**:
- `statusMessage` (Object): 状态消息对象

**返回值**: `Promise<Array>` - 浏览者详细信息数组

---

##### `getAllStatusStats()`

批量获取所有状态的统计信息。

```javascript
const allStats = await window.StatusMessagesManager.getAllStatusStats();
```

**返回值**: `Promise<Array>`
```javascript
[
  {
    id: "...",
    type: "image",
    timestamp: 1703001234000,
    viewersCount: 10,
    repliesCount: 3,
    hasViewers: true,
    hasReplies: true,
    // ... 其他状态详情
  },
  // ...
]
```

---

##### `getEnhancedStatusDetails(statusMessage)`

获取增强的状态详情（包含浏览和回复统计）。

```javascript
const details = await window.StatusMessagesManager.getEnhancedStatusDetails(statusMessage);
```

**参数**:
- `statusMessage` (Object): 状态消息对象

**返回值**: `Promise<Object>` - 增强的状态详情

---

### ViewerList

浏览者列表 UI 组件。

#### 更新的方法

##### `loadAndRender(container, statusMessage)`

加载并渲染浏览者列表。

```javascript
const container = document.getElementById('viewer-container');
await window.viewerList.loadAndRender(container, statusMessage);
```

**参数**:
- `container` (HTMLElement): 容器元素
- `statusMessage` (Object, 可选): 状态消息对象

---

##### `loadAndRenderByStatusId(container, statusId)`

通过状态ID加载并渲染浏览者列表。

```javascript
const container = document.getElementById('viewer-container');
await window.viewerList.loadAndRenderByStatusId(container, statusId);
```

**参数**:
- `container` (HTMLElement): 容器元素
- `statusId` (string): 状态ID

---

## 🧪 测试

### 运行测试

在浏览器控制台中运行：

```javascript
// 运行所有测试
await testViewersAPI.runAllTests();

// 运行单个测试
await testViewersAPI.testAPIInitialization();
await testViewersAPI.testGetStatusMessages();
await testViewersAPI.testGetStatusStats();
await testViewersAPI.testGetViewersDetails();
await testViewersAPI.testGetAllStatusStats();
await testViewersAPI.testViewerListComponent();
await testViewersAPI.testDirectAPI();
```

### 测试输出示例

```
╔════════════════════════════════════════════════════════╗
║   状态浏览和互动数据获取 API - 完整测试套件           ║
╚════════════════════════════════════════════════════════╝

========== 测试 1: API 初始化 ==========
✅ StatusViewersAPI 初始化成功
   - WUPE 可用: true

========== 测试 2: 获取状态消息列表 ==========
✅ 找到 5 条状态消息
   第一条状态消息:
   - ID: 3EB0123456789@c.us_ABCD1234
   - 类型: image
   - 时间: 2025-12-20 10:30:00

========== 测试 3: 获取状态统计 ==========
测试状态: 3EB0123456789@c.us_ABCD1234
✅ 统计信息:
   - 浏览人数: 15
   - 回复数量: 3
   - 有浏览: true
   - 有回复: true

...

╔════════════════════════════════════════════════════════╗
║                    测试结果摘要                        ║
╚════════════════════════════════════════════════════════╝
1. API 初始化: ✅ 通过
2. 获取状态消息: ✅ 通过
3. 获取状态统计: ✅ 通过
4. 获取浏览者详情: ✅ 通过
5. 批量获取统计: ✅ 通过
6. ViewerList 组件: ✅ 通过
7. 直接使用 API: ✅ 通过

总计: 7/7 测试通过
```

## 💡 使用示例

### 示例 1: 显示状态统计

```javascript
async function showStatusStats() {
  // 获取所有状态
  const messages = window.StatusMessagesManager.getStatusMessages();

  // 获取统计信息
  for (const msg of messages) {
    const stats = await window.StatusMessagesManager.getStatusViewersAndReplies(msg);
    console.log(`状态 ${msg.type}:`,
      `浏览 ${stats.viewersCount}, 回复 ${stats.repliesCount}`);
  }
}
```

### 示例 2: 显示浏览者列表

```javascript
async function showViewers(statusMessage) {
  const viewers = await window.StatusMessagesManager.getStatusViewersDetails(statusMessage);

  console.log(`共 ${viewers.length} 个浏览者:`);
  viewers.forEach((viewer, index) => {
    console.log(`${index + 1}. ${viewer.name} (${viewer.phone})`);
    console.log(`   浏览时间: ${new Date(viewer.viewTime).toLocaleString()}`);
  });
}
```

### 示例 3: 创建浏览者列表 UI

```javascript
async function createViewerListUI() {
  // 创建容器
  const container = document.createElement('div');
  container.id = 'viewer-list-modal';
  container.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 500px;
    max-height: 600px;
    background: white;
    border-radius: 12px;
    padding: 20px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.2);
    z-index: 10000;
    overflow-y: auto;
  `;
  document.body.appendChild(container);

  // 获取第一条状态
  const messages = window.StatusMessagesManager.getStatusMessages();
  const firstStatus = messages[0];

  // 渲染浏览者列表
  await window.viewerList.loadAndRender(container, firstStatus);

  // 添加关闭按钮
  const closeBtn = document.createElement('button');
  closeBtn.textContent = '关闭';
  closeBtn.onclick = () => container.remove();
  container.appendChild(closeBtn);
}
```

### 示例 4: 批量分析所有状态

```javascript
async function analyzeAllStatus() {
  const allStats = await window.StatusMessagesManager.getAllStatusStats();

  // 计算总计
  const totalViewers = allStats.reduce((sum, s) => sum + s.viewersCount, 0);
  const totalReplies = allStats.reduce((sum, s) => sum + s.repliesCount, 0);

  // 找出最受欢迎的状态
  const mostViewed = allStats.reduce((max, s) =>
    s.viewersCount > max.viewersCount ? s : max
  );

  console.log('分析结果:');
  console.log('- 总状态数:', allStats.length);
  console.log('- 总浏览数:', totalViewers);
  console.log('- 总回复数:', totalReplies);
  console.log('- 平均浏览数:', (totalViewers / allStats.length).toFixed(2));
  console.log('- 最受欢迎:', mostViewed.type, '(', mostViewed.viewersCount, '浏览)');
}
```

## 🔧 技术细节

### 核心 API 来源

本模块基于 WhatsAppNew 的实现，使用以下核心 API：

| API | 功能 | 数据结构 |
|-----|------|---------|
| `WUPE.status.getAck(statusId)` | 获取浏览记录 | `{ read: [{id, t}, ...] }` |
| `WUPE.db.getStatusRepliesStats(statusId)` | 获取回复统计 | `{ total: number }` |
| `WUPE.wa.getContact(userId)` | 获取联系人信息 | `{ name, pushname, ... }` |
| `WUPE.chat.getNameStatus(userId)` | 获取联系人名称 | `string` |
| `WUPE.chat.getProfilePic(contactId)` | 获取头像 | `{ eurl: string }` |
| `WUPE.wa.formatPhone(phone)` | 格式化电话号码 | `string` |

### 数据流程

```
1. 获取状态消息列表
   └─> StatusMessagesManager.getStatusMessages()

2. 获取浏览记录
   └─> StatusViewersAPI.getStatusAck(statusId)
       └─> WUPE.status.getAck(statusId)

3. 获取回复统计
   └─> StatusViewersAPI.getStatusRepliesStats(statusId)
       └─> WUPE.db.getStatusRepliesStats(statusId)

4. 获取浏览者详细信息
   └─> StatusViewersAPI.getViewersDetails(statusId)
       ├─> 遍历浏览记录
       ├─> 获取联系人信息 (WUPE.wa.getContact)
       ├─> 获取联系人名称 (WUPE.chat.getNameStatus)
       └─> 获取头像 (WUPE.chat.getProfilePic)
```

## ⚠️ 注意事项

1. **依赖 WUPE 对象**: 本模块依赖 WhatsApp Web 的 WUPE 对象，确保在 WhatsApp Web 完全加载后使用。

2. **异步操作**: 所有数据获取操作都是异步的，需要使用 `await` 或 `.then()`。

3. **性能考虑**: 批量获取大量状态的统计信息可能需要较长时间，建议使用进度提示。

4. **错误处理**: API 调用可能失败，建议添加 try-catch 错误处理。

5. **数据更新**: 浏览和回复数据不会自动更新，需要手动刷新。

## 🐛 故障排除

### 问题 1: API 初始化失败

**症状**: `StatusViewersAPI.initialize()` 返回 `false`

**解决方案**:
- 确保在 WhatsApp Web 完全加载后调用
- 检查 WUPE 对象是否存在: `console.log(window.WUPE)`
- 等待更长时间后重试

### 问题 2: 获取不到浏览者

**症状**: `getViewersDetails()` 返回空数组

**解决方案**:
- 确认状态确实有浏览者
- 检查状态ID格式是否正确
- 查看控制台错误日志

### 问题 3: 回复统计为 0

**症状**: `getStatusRepliesStats()` 返回 `{ total: 0 }`

**解决方案**:
- 确认状态确实有回复
- 检查是否使用了正确的状态ID格式（短格式）
- 确认 `WUPE.db.getStatusRepliesStats` 方法可用

## 📝 更新日志

### v1.0.0 (2025-12-20)

- ✅ 初始版本发布
- ✅ 实现核心 API 功能
- ✅ 集成到 StatusMessagesManager
- ✅ 更新 ViewerList 组件
- ✅ 添加完整测试套件
- ✅ 编写使用文档

## 📄 许可证

MIT License

## 👥 贡献

欢迎提交 Issue 和 Pull Request！

---

**作者**: WhatsUp-Tool Team
**日期**: 2025-12-20
**版本**: 1.0.0
