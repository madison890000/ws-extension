# 特定联系人上线通知功能

## 功能概述

"特定联系人上线通知"功能允许用户选择特定的联系人，当这些联系人上线或下线时，用户会收到通知。这是对"所有联系人上线通知"功能的增强，提供了更精细的控制。

## 功能特点

### 1. **联系人选择器**
- 多选下拉框，支持选择多个联系人
- 自动加载 WhatsApp 联系人列表
- 按名称排序显示
- 保存选择状态

### 2. **智能加载**
- 使用多种方法获取联系人：
  - ContactExportFix.safeGetAllContacts()
  - WPPBridgeClient.getAllContacts()
  - Store.Contact.getModelsArray()
- 自动过滤无效联系人
- 排除自己和非用户联系人

### 3. **持久化存储**
- 选择的联系人保存到 localStorage
- 配置保存到扩展配置系统
- 重启后自动恢复选择

### 4. **用户友好**
- 开关启用时才显示选择器
- 一键清空所有选择
- 多语言支持（中文、英文、葡萄牙语、西班牙语、法语）

## 使用方法

### 1. 启用功能

1. 打开扩展选项界面
2. 找到"Notifications"（通知）部分
3. 启用"Receive notification when SPECIFIC contacts go online/offline"（当特定联系人上线/离线时接收通知）

### 2. 选择联系人

1. 启用开关后，下方会显示联系人选择器
2. 在下拉框中选择要监控的联系人（支持多选）
3. 按住 Ctrl/Cmd 键可以选择多个联系人
4. 选择会自动保存

### 3. 清空选择

点击"Clean"（清空）按钮可以一键清空所有选择的联系人

### 4. 保存设置

点击"SAVE"按钮保存所有设置

## 技术实现

### UI 组件

```javascript
// 渲染联系人选择器
renderContactSelector() {
    return `
        <div class="contact-selector-wrapper" id="specific-contact-selector">
            <select id="specific-contacts-select" multiple>
                <option value="">Loading...</option>
            </select>
            <button id="clean-contacts-btn">Clean</button>
        </div>
    `;
}
```

### 加载联系人

```javascript
async loadContactsForSelector() {
    // 1. 尝试使用 ContactExportFix
    if (window.ContactExportFix) {
        contacts = await window.ContactExportFix.safeGetAllContacts();
    }
    // 2. 尝试使用 WPPBridgeClient
    else if (window.WPPBridgeClient) {
        contacts = await window.WPPBridgeClient.getAllContacts();
    }
    // 3. 使用 Store.Contact
    else if (window.Store && window.Store.Contact) {
        contacts = window.Store.Contact.getModelsArray();
    }
}
```

### 保存选择

```javascript
saveSpecificContacts() {
    const select = document.querySelector('#specific-contacts-select');
    const selectedContacts = Array.from(select.selectedOptions)
        .map(option => option.value);
    
    // 保存到 localStorage
    localStorage.setItem('specificContactsForNotify', 
        JSON.stringify(selectedContacts));
    
    // 保存到配置
    this.config.set('notifications.specificContactsList', selectedContacts);
}
```

## 数据结构

### localStorage 存储

```json
{
    "specificContactsForNotify": [
        "1234567890@c.us",
        "0987654321@c.us"
    ]
}
```

### 配置存储

```json
{
    "notifications": {
        "specificContactNotify": true,
        "specificContactsList": [
            "1234567890@c.us",
            "0987654321@c.us"
        ]
    }
}
```

## 事件流程

```
用户启用开关
    ↓
显示联系人选择器
    ↓
加载联系人列表
    ↓
用户选择联系人
    ↓
自动保存选择
    ↓
点击 SAVE 按钮
    ↓
应用设置
```

## 样式定制

```css
/* 联系人选择器容器 */
.contact-selector-wrapper {
    margin-top: 10px;
    margin-left: 50px;
    padding: 12px;
    background: #f5f5f5;
    border-radius: 6px;
}

/* 下拉框 */
.contact-selector-wrapper select {
    width: 100%;
    min-height: 120px;
    padding: 8px;
    border: 1px solid #ddd;
    border-radius: 4px;
}

/* 选中项高亮 */
.contact-selector-wrapper select option:checked {
    background: #00a884;
    color: white;
}

/* 清空按钮 */
.btn-clean-contacts {
    background: #f44336;
    color: white;
    border-radius: 4px;
}
```

## 多语言支持

| 语言 | 选择提示 | 清空按钮 | 加载中 |
|------|---------|---------|--------|
| 中文 | 选择... | 清空 | 加载联系人中... |
| English | Select... | Clean | Loading contacts... |
| Português | Selecionar... | Limpar | Carregando contatos... |
| Español | Seleccionar... | Limpiar | Cargando contactos... |
| Français | Sélectionner... | Nettoyer | Chargement des contacts... |

## 兼容性

- ✅ WhatsApp Web (最新版本)
- ✅ Chrome/Edge/Brave
- ✅ Firefox
- ✅ Safari

## 已知限制

1. 联系人列表依赖 WhatsApp Web 的 Store 对象
2. 首次加载可能需要几秒钟
3. 大量联系人（>1000）可能影响性能

## 故障排除

### 问题：联系人列表为空

**解决方案：**
1. 刷新页面重试
2. 确保 WhatsApp Web 已完全加载
3. 检查浏览器控制台是否有错误

### 问题：选择不保存

**解决方案：**
1. 确保点击了"SAVE"按钮
2. 检查浏览器是否允许 localStorage
3. 清除浏览器缓存后重试

### 问题：通知不工作

**解决方案：**
1. 确保浏览器允许通知权限
2. 检查"播放通知声音"是否启用
3. 验证选择的联系人是否正确

## 测试

运行测试：

```bash
npm test tests/specific-contact-notify.test.js
```

测试覆盖：
- ✅ 联系人选择器渲染
- ✅ 保存和加载选择
- ✅ 清空功能
- ✅ 开关显示/隐藏
- ✅ 联系人获取和过滤
- ✅ 多选功能

## 更新日志

### v1.0.0 (2025-01-XX)
- ✨ 初始版本
- ✨ 联系人多选功能
- ✨ 自动保存选择
- ✨ 多语言支持
- ✨ 一键清空功能

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License
