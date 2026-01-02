# 联系人上线通知功能 - 完整实现文档

## 📋 概述

本文档描述了联系人上线通知功能的完整实现，基于 `CONTACT-ONLINE-NOTIFY-ANALYSIS.md` 分析文档的推荐方案。

## 🎯 实现方案

采用**方案 2: 直接使用 Store.Chat.presence**，原因：
- ✅ 不依赖额外的 API
- ✅ 直接使用 WhatsApp Web 的原生机制
- ✅ 代码简洁易维护
- ✅ 与 WhatsAppNew 的实现原理一致

## 📁 文件结构

```
WhatsUp-Tool/
├── modules/18-privacy-manager/
│   ├── contact-online-notify.js          # 独立的通知管理器（新增）
│   ├── injected-features.js              # 集成点（已更新）
│   └── core.js                            # 核心功能
├── tests/
│   └── contact-online-notify.test.js     # 测试文件（新增）
└── docs/
    └── CONTACT-ONLINE-NOTIFY-IMPLEMENTATION.md  # 本文档
```

## 🔧 核心实现

### 1. ContactOnlineNotifyManager 类

位置: `modules/18-privacy-manager/contact-online-notify.js`

#### 主要功能：

```javascript
class ContactOnlineNotifyManager {
    // 初始化
    async init()
    
    // 订阅所有联系人的 presence
    async subscribeAllContacts()
    
    // 处理 presence 变化
    handlePresenceChange(chat, isOnline)
    
    // 发送通知
    notifyContactOnline(contact)
    
    // 启用/禁用
    async enable()
    disable()
}
```

#### 核心机制：

1. **Presence 订阅**
   ```javascript
   // 遍历所有聊天
   const chats = window.Store.Chat.getModelsArray();
   
   for (const chat of chats) {
       if (chat.isUser && !chat.isMe) {
           // 订阅 presence
           await chat.presence.subscribe();
           
           // 监听变化
           chat.presence.on('change:isOnline', (model, isOnline) => {
               this.handlePresenceChange(chat, isOnline);
           });
       }
   }
   ```

2. **状态跟踪**
   ```javascript
   // 使用 Map 存储上次的在线状态
   this.lastPresenceState = new Map();
   
   // 只在从离线变为在线时通知
   if (isOnline && !wasOnline) {
       this.notifyContactOnline(chat);
   }
   ```

3. **通知冷却**
   ```javascript
   // 防止短时间内重复通知同一联系人
   this.notificationCooldown = 60000; // 60秒
   
   if (this.isInCooldown(contactId)) {
       return; // 跳过通知
   }
   ```

### 2. 通知方式

支持三种通知方式（按优先级）：

#### 方式 1: toastr 通知（推荐）
```javascript
toastr.success(
    `<div class="row">
        <img src="${profilePic}" height="40" width="40">
        <span>${name}</span>
    </div>`,
    'is ONLINE!',
    {
        onclick: () => this.openChat(contactId)
    }
);
```

#### 方式 2: 浏览器通知
```javascript
new Notification('联系人上线', {
    body: `${name} 已上线`,
    icon: profilePic,
    tag: 'contact-online-' + contactId
});
```

#### 方式 3: 自定义 Toast
```javascript
// 精美的渐变背景 toast
const toast = document.createElement('div');
toast.style.cssText = `
    background: linear-gradient(135deg, #00a884 0%, #008069 100%);
    ...
`;
```

### 3. 特定联系人过滤

```javascript
shouldNotify(contactId) {
    // 检查是否启用了特定联系人通知
    const specificEnabled = localStorage.getItem('specificcontactnotify') === 'true';
    
    if (!specificEnabled) {
        return true; // 通知所有人
    }
    
    // 检查是否在特定联系人列表中
    const specificContacts = JSON.parse(
        localStorage.getItem('specificContactsForNotify') || '[]'
    );
    return specificContacts.includes(contactId);
}
```

### 4. 降级方案

如果独立管理器不可用，使用 `injected-features.js` 中的简单轮询：

```javascript
applyContactOnlineNotify(enabled) {
    if (window.WUPE_ContactOnlineNotify) {
        // 使用独立管理器
        window.WUPE_ContactOnlineNotify.enable();
    } else {
        // 降级方案：轮询
        this.startPresenceMonitoring();
    }
}
```

## 🔌 集成方式

### 1. 在 manifest.json 中加载

```json
{
    "content_scripts": [{
        "js": [
            "modules/18-privacy-manager/contact-online-notify.js",
            "modules/18-privacy-manager/injected-features.js"
        ]
    }]
}
```

### 2. 通过扩展选项控制

```javascript
// 扩展选项页面
document.getElementById('contactOnlineNotify').addEventListener('change', (e) => {
    const enabled = e.target.checked;
    
    // 发送消息到 content script
    chrome.tabs.query({active: true}, (tabs) => {
        chrome.tabs.sendMessage(tabs[0].id, {
            type: 'WUPE_SETTING_CHANGE',
            key: 'contactOnlineNotify',
            value: enabled
        });
    });
});
```

### 3. 监听设置变更

```javascript
// 在 contact-online-notify.js 中
window.addEventListener('WUPE_SETTING_CHANGE', (event) => {
    const { key, value } = event.detail;
    
    if (key === 'contactOnlineNotify') {
        if (value) {
            manager.enable();
        } else {
            manager.disable();
        }
    }
});
```

## 📊 localStorage 键名

| 键名 | 类型 | 说明 |
|------|------|------|
| `contactonlinenotify` | boolean | 是否启用联系人上线通知 |
| `contactOnlineNotify` | boolean | 同上（备用键名） |
| `specificcontactnotify` | boolean | 是否启用特定联系人过滤 |
| `specificContactsForNotify` | JSON Array | 特定联系人 ID 列表 |
| `notificationSound` | boolean | 是否播放通知声音 |

## 🧪 测试

### 单元测试

运行测试：
```bash
npm test tests/contact-online-notify.test.js
```

### 手动测试

1. **启用功能**
   ```javascript
   window.WUPE_ContactOnlineNotify.enable()
   ```

2. **查看状态**
   ```javascript
   console.log(window.WUPE_ContactOnlineNotify.isEnabled)
   console.log(window.WUPE_ContactOnlineNotify.subscribedChats.size)
   ```

3. **模拟联系人上线**
   ```javascript
   const contact = window.Store.Contact.getModelsArray()[0]
   window.WUPE_ContactOnlineNotify.handlePresenceChange(contact, true)
   ```

4. **监听通知事件**
   ```javascript
   window.addEventListener('WUPE_CONTACT_ONLINE', (e) => {
       console.log('联系人上线:', e.detail)
   })
   ```

## 🐛 调试

### 启用调试日志

所有日志都带有 `[ContactOnlineNotify]` 前缀：

```javascript
console.log('[ContactOnlineNotify] 🔔 初始化...')
console.log('[ContactOnlineNotify] ✅ 订阅完成')
console.log('[ContactOnlineNotify] 🟢 检测到上线')
```

### 常见问题

#### 1. 通知不显示

**检查项：**
- ✅ 功能是否启用：`window.WUPE_ContactOnlineNotify.isEnabled`
- ✅ 是否订阅了 presence：`window.WUPE_ContactOnlineNotify.subscribedChats.size > 0`
- ✅ 浏览器通知权限：`Notification.permission === 'granted'`
- ✅ 是否在冷却时间内

**解决方法：**
```javascript
// 重新初始化
window.WUPE_ContactOnlineNotify.cleanup()
window.WUPE_ContactOnlineNotify.init()
```

#### 2. 重复通知

**原因：** 冷却时间设置过短

**解决方法：**
```javascript
// 增加冷却时间（默认 60 秒）
window.WUPE_ContactOnlineNotify.notificationCooldown = 120000 // 120 秒
```

#### 3. 订阅失败

**检查项：**
- ✅ Store.Chat 是否可用
- ✅ chat.presence 是否存在
- ✅ chat.presence.subscribe 是否是函数

**解决方法：**
```javascript
// 手动订阅
const chat = window.Store.Chat.get('联系人ID')
if (chat && chat.presence) {
    await chat.presence.subscribe()
}
```

## 📈 性能优化

### 1. 批量订阅

```javascript
// 使用 Promise.all 并发订阅
const subscribePromises = chats.map(chat => 
    chat.presence.subscribe().catch(e => console.warn(e))
);
await Promise.all(subscribePromises);
```

### 2. 防抖处理

```javascript
// 使用冷却时间防止短时间内重复通知
this.notificationCooldown = 60000; // 60秒
```

### 3. 内存管理

```javascript
// 定期清理过期的冷却记录
this.notificationQueue = this.notificationQueue.filter(item => 
    (Date.now() - item.timestamp) < this.notificationCooldown
);
```

## 🔒 隐私考虑

1. **不存储敏感信息**
   - 只存储联系人 ID 和上线时间戳
   - 不存储消息内容或个人信息

2. **用户控制**
   - 用户可以随时启用/禁用功能
   - 支持特定联系人过滤

3. **本地处理**
   - 所有数据都在本地处理
   - 不发送到外部服务器

## 🚀 未来改进

### 1. 在线标记显示

在聊天列表中显示在线标记（类似 WhatsAppNew）：

```javascript
// 在聊天列表项中插入在线标记
const chatElement = document.querySelector(`[data-id="${contactId}"]`);
if (chatElement) {
    chatElement.insertAdjacentHTML('beforeend', 
        '<span class="online-badge">Online</span>'
    );
}
```

### 2. 离线通知

支持联系人下线通知：

```javascript
if (!isOnline && wasOnline) {
    this.notifyContactOffline(contact);
}
```

### 3. 统计功能

记录联系人上线频率和时长：

```javascript
this.onlineStats = new Map();

// 记录上线时间
this.onlineStats.set(contactId, {
    lastOnline: Date.now(),
    onlineCount: (this.onlineStats.get(contactId)?.onlineCount || 0) + 1
});
```

### 4. 自定义通知样式

允许用户自定义通知样式和声音：

```javascript
// 在扩展选项中添加
{
    notificationStyle: 'toast', // 'toast' | 'browser' | 'custom'
    notificationSound: 'default', // 'default' | 'custom' | 'none'
    customSoundUrl: ''
}
```

## 📝 总结

### ✅ 已实现的功能

- ✅ 联系人上线实时监听
- ✅ 多种通知方式（toastr、浏览器、自定义）
- ✅ 特定联系人过滤
- ✅ 通知冷却机制
- ✅ 降级方案（轮询）
- ✅ 完整的测试覆盖

### 🎯 核心优势

1. **可靠性高** - 使用 WhatsApp 原生 presence API
2. **性能好** - 事件驱动，不依赖轮询
3. **用户体验好** - 精美的通知样式，可点击打开对话
4. **可维护性强** - 代码结构清晰，易于扩展

### 📊 与 WhatsAppNew 对比

| 特性 | WhatsAppNew | WhatsUp-Tool (本实现) |
|------|-------------|----------------------|
| Presence 订阅 | ✅ | ✅ |
| 事件监听 | ✅ | ✅ |
| 在线标记显示 | ✅ | ⚠️ 待实现 |
| toastr 通知 | ✅ | ✅ |
| 特定联系人过滤 | ✅ | ✅ |
| 通知冷却 | ❌ | ✅ |
| 降级方案 | ❌ | ✅ |
| 测试覆盖 | ❌ | ✅ |

---

**版本**: v1.0.0  
**日期**: 2025-01-XX  
**状态**: ✅ 完整实现  
**作者**: WhatsUp-Tool Team
