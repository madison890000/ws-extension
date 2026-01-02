# 快速测试指南 - 状态浏览和互动功能

## 🔍 问题诊断

如果你看到"暂无浏览"和"暂无互动"，按照以下步骤排查：

## 📋 测试步骤

### 步骤 1: 检查模块是否加载

在浏览器控制台运行：

```javascript
// 检查所有必需的模块
console.log('StatusViewersAPI:', window.StatusViewersAPI);
console.log('StatusMessagesManager:', window.StatusMessagesManager);
console.log('WUPE:', window.WUPE);
```

**预期结果**：所有对象都应该存在（不是 `undefined`）

---

### 步骤 2: 初始化 API

```javascript
// 初始化 StatusViewersAPI
await window.StatusViewersAPI.initialize();

// 初始化 StatusMessagesManager
await window.StatusMessagesManager.waitForModules();
```

**预期结果**：
```
[StatusViewersAPI] ✅ WUPE 对象可用
[StatusMessages] ✅ 初始化成功
```

---

### 步骤 3: 检查状态消息

```javascript
// 获取状态消息列表
const messages = window.StatusMessagesManager.getStatusMessages();
console.log('状态消息数量:', messages.length);
console.log('状态消息:', messages);
```

**预期结果**：应该看到你发布的状态消息列表

**如果返回空数组**：
- 确认你确实发布了状态
- 等待几秒后重试
- 刷新页面后重试

---

### 步骤 4: 测试获取浏览者

```javascript
// 获取第一条状态的浏览者
const firstStatus = messages[0];
console.log('测试状态:', firstStatus);

const viewers = await window.StatusMessagesManager.getStatusViewersDetails(firstStatus);
console.log('浏览者数量:', viewers.length);
console.log('浏览者列表:', viewers);
```

**预期结果**：应该看到浏览者列表

**如果返回空数组**：
- 确认该状态确实有人浏览
- 检查控制台是否有错误信息
- 尝试其他状态

---

### 步骤 5: 测试获取回复统计

```javascript
// 获取第一条状态的统计
const stats = await window.StatusMessagesManager.getStatusViewersAndReplies(firstStatus);
console.log('统计信息:', stats);
```

**预期结果**：
```javascript
{
  viewersCount: 10,
  repliesCount: 3,
  hasViewers: true,
  hasReplies: true
}
```

---

### 步骤 6: 运行完整测试套件

```javascript
// 运行所有测试
await testViewersAPI.runAllTests();
```

**预期结果**：所有测试应该通过

---

## 🐛 常见问题排查

### 问题 1: StatusViewersAPI 未定义

**原因**：模块未加载

**解决方案**：
1. 检查 `manifest.json` 是否包含 `status-viewers-api.js`
2. 重新加载扩展
3. 刷新 WhatsApp Web 页面

---

### 问题 2: WUPE 对象不可用

**原因**：WhatsApp Web 未完全加载

**解决方案**：
1. 等待 WhatsApp Web 完全加载
2. 刷新页面
3. 检查是否使用了正确的 WhatsApp Web 版本

---

### 问题 3: 获取不到状态消息

**原因**：状态消息模块初始化失败

**解决方案**：

```javascript
// 手动初始化
await window.StatusMessagesManager.initialize();

// 检查初始化状态
console.log('已初始化:', window.StatusMessagesManager.initialized);

// 获取状态对象
const myStatus = window.StatusMessagesManager.getMyStatus();
console.log('我的状态:', myStatus);
```

---

### 问题 4: 浏览者列表为空但确实有人浏览

**原因**：API 调用失败或数据格式问题

**解决方案**：

```javascript
// 直接测试 API
const statusId = firstStatus.id._serialized || firstStatus.id.id;
const ackData = await window.StatusViewersAPI.getStatusAck(statusId);
console.log('浏览记录原始数据:', ackData);
```

检查 `ackData.read` 是否有数据。

---

### 问题 5: UI 显示"暂无浏览"

**原因**：UI 加载函数未正确调用新 API

**解决方案**：

```javascript
// 手动触发加载
if (window.postStatusUI) {
    await window.postStatusUI.loadRecentViews();
    await window.postStatusUI.loadRecentInteractions();
}
```

---

## 🔧 手动测试 UI 更新

如果自动加载失败，可以手动测试：

```javascript
// 1. 打开状态模态框
document.querySelector('[data-tab="activity"]')?.click();

// 2. 手动加载浏览记录
await window.postStatusUI.loadRecentViews();

// 3. 手动加载互动记录
await window.postStatusUI.loadRecentInteractions();
```

---

## 📊 调试日志

启用详细日志：

```javascript
// 在控制台运行
localStorage.setItem('debug', 'true');

// 然后刷新页面，查看详细日志
```

关键日志标识：
- `[StatusViewersAPI]` - API 调用日志
- `[StatusMessages]` - 状态消息管理日志
- `[PostStatus]` - UI 加载日志

---

## ✅ 验证成功的标志

如果一切正常，你应该看到：

1. **控制台日志**：
```
[StatusViewersAPI] ✅ WUPE 对象可用
[StatusMessages] ✅ 初始化成功
[PostStatus] 📊 找到 5 条状态消息
[PostStatus] 📊 状态 image 有 10 个浏览者
[PostStatus] ✅ 处理后有 10 个浏览者
```

2. **UI 显示**：
   - "最近浏览"区域显示浏览者列表
   - "最近互动"区域显示回复统计
   - 每个浏览者显示头像、名称、电话和时间

---

## 🆘 仍然无法解决？

如果按照以上步骤仍然无法解决，请提供以下信息：

1. 控制台完整错误日志
2. 运行以下诊断命令的输出：

```javascript
// 诊断信息
const diagnostic = {
    hasWUPE: !!window.WUPE,
    hasStatusViewersAPI: !!window.StatusViewersAPI,
    hasStatusMessagesManager: !!window.StatusMessagesManager,
    statusViewersAPIInitialized: window.StatusViewersAPI?.initialized,
    statusMessagesManagerInitialized: window.StatusMessagesManager?.initialized,
    messagesCount: window.StatusMessagesManager?.getStatusMessages()?.length || 0,
    wupeStatus: window.WUPE?.status ? 'available' : 'unavailable',
    wupeDb: window.WUPE?.db ? 'available' : 'unavailable'
};

console.log('诊断信息:', JSON.stringify(diagnostic, null, 2));
```

---

**最后更新**: 2025-12-20
**版本**: 1.0.0
