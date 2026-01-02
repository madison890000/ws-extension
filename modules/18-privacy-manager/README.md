# Privacy Manager Module

## 概述 / Overview

Privacy Manager 是 WhatsUp-Clone 扩展的隐私保护模块，提供全面的隐私设置和保护功能。该模块基于原版 WhatsUp 的隐私功能进行一比一复刻，并增加了更多实用的隐私保护特性。

The Privacy Manager is a privacy protection module for the WhatsUp-Clone extension, providing comprehensive privacy settings and protection features. This module is a one-to-one replica of the original WhatsUp privacy features, with additional practical privacy protection capabilities.

## 功能特性 / Features

### 🔒 隐私遮盖 / Privacy Blur
- **模糊最近消息** - 模糊聊天列表中的消息预览
- **模糊联系人姓名** - 隐藏联系人姓名显示
- **模糊联系人头像** - 模糊个人资料图片
- **模糊消息内容** - 隐藏对话中的消息文本

### 👤 隐身模式 / Stealth Mode
- **隐藏在线状态** - 防止他人看到在线状态
- **隐藏正在输入** - 不显示正在输入指示器
- **隐藏音频收听** - 隐藏语音消息收听状态
- **禁用已读回执** - 不发送蓝色对勾标记
- **禁用状态查看** - 不标记状态更新为已查看

### 🔔 通知管理 / Notification Management
- **联系人上线通知** - 监控联系人在线状态变化
- **特定联系人通知** - 为选定联系人启用特殊通知
- **自动拒绝来电** - 自动拒绝incoming calls
- **通知声音控制** - 管理隐私相关通知的声音

## 文件结构 / File Structure

```
18-privacy-manager/
├── index.js          # 主入口文件 / Main entry point
├── modal.js          # 模态框组件 / Modal component
├── core.js           # 核心功能实现 / Core functionality
├── storage.js        # 存储管理 / Storage management
├── locales.js        # 国际化支持 / Internationalization
├── ui.js             # UI组件 / UI components
├── styles.css        # 样式文件 / Stylesheet
├── integration.js    # 集成接口 / Integration interface
└── README.md         # 说明文档 / Documentation
```

## 使用方法 / Usage

### 基本集成 / Basic Integration

```javascript
// 导入隐私管理器
import { PrivacyManager } from './modules/18-privacy-manager/index.js';

// 创建实例
const privacyManager = new PrivacyManager();

// 初始化
await privacyManager.init();

// 显示隐私设置
privacyManager.show();
```

### 高级用法 / Advanced Usage

```javascript
// 获取当前设置
const settings = await privacyManager.getSettings();

// 更新特定设置
await privacyManager.updateSettings({
    hideOnlineStatus: true,
    blurMessages: true
});

// 监听设置变化
privacyManager.storage.onChange((newSettings, oldSettings) => {
    console.log('Privacy settings changed:', newSettings);
});

// 重置所有设置
await privacyManager.resetSettings();
```

## API 参考 / API Reference

### PrivacyManager

#### 方法 / Methods

- `init()` - 初始化模块
- `show()` - 显示隐私设置模态框
- `hide()` - 隐藏隐私设置模态框
- `getSettings()` - 获取当前设置
- `updateSettings(settings)` - 更新设置
- `resetSettings()` - 重置设置
- `destroy()` - 销毁模块

### PrivacyStorage

#### 方法 / Methods

- `get(key)` - 获取单个设置值
- `set(key, value)` - 设置单个值
- `getAll()` - 获取所有设置
- `setMultiple(settings)` - 批量设置
- `clear()` - 清除所有设置
- `export()` - 导出设置
- `import(data)` - 导入设置

### PrivacyCore

#### 方法 / Methods

- `applySettings()` - 应用所有设置
- `applySetting(key, value)` - 应用单个设置
- `resetAllEffects()` - 重置所有效果
- `enableStealthMode()` - 启用隐身模式
- `disableStealthMode()` - 禁用隐身模式

## 设置选项 / Settings Options

### 隐私遮盖选项 / Blur Options

| 设置键 | 类型 | 默认值 | 描述 |
|--------|------|--------|------|
| `blurRecentMessages` | boolean | false | 模糊最近消息 |
| `blurContactNames` | boolean | false | 模糊联系人姓名 |
| `blurContactPhotos` | boolean | false | 模糊联系人头像 |
| `blurMessages` | boolean | false | 模糊消息内容 |

### 隐身模式选项 / Stealth Options

| 设置键 | 类型 | 默认值 | 描述 |
|--------|------|--------|------|
| `hideOnlineStatus` | boolean | false | 隐藏在线状态 |
| `hideTypingStatus` | boolean | false | 隐藏正在输入状态 |
| `hideAudioListening` | boolean | false | 隐藏音频收听状态 |
| `disableReadReceipts` | boolean | false | 禁用已读回执 |
| `disableStatusViewed` | boolean | false | 禁用状态查看回执 |

### 通知选项 / Notification Options

| 设置键 | 类型 | 默认值 | 描述 |
|--------|------|--------|------|
| `contactOnlineNotify` | boolean | false | 联系人上线通知 |
| `specificContactNotify` | boolean | false | 特定联系人通知 |
| `autoRejectCalls` | boolean | false | 自动拒绝来电 |
| `notificationSound` | boolean | true | 通知声音 |

## 国际化支持 / Internationalization

模块支持多语言，目前包含：
- English (en)
- 简体中文 (zh-cn)
- Español (es)
- Português (pt-br)
- Français (fr)

### 添加新语言 / Adding New Languages

```javascript
// 在 locales.js 中添加翻译
privacyLocales.addTranslations('de', {
    'privacy.title': 'Datenschutz-Einstellungen',
    // ... 更多翻译
});
```

## 样式定制 / Style Customization

模块提供丰富的CSS变量用于定制：

```css
:root {
    --privacy-primary-color: #00a884;
    --privacy-secondary-color: #f5f5f5;
    --privacy-text-color: #333;
    --privacy-border-radius: 8px;
    --privacy-box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}
```

## 事件系统 / Event System

模块提供多个自定义事件：

```javascript
// 监听隐私管理器就绪
document.addEventListener('privacyManagerReady', (event) => {
    console.log('Privacy Manager ready:', event.detail.manager);
});

// 监听模态框显示
document.addEventListener('privacyModalShown', () => {
    console.log('Privacy modal shown');
});

// 监听模态框隐藏
document.addEventListener('privacyModalHidden', () => {
    console.log('Privacy modal hidden');
});
```

## 安全考虑 / Security Considerations

- 所有隐私设置都存储在本地，不会发送到服务器
- 模糊效果使用CSS filter，不会真正删除数据
- 隐身模式通过拦截网络请求实现，可能影响某些功能
- 建议定期备份隐私设置

## 兼容性 / Compatibility

- Chrome 88+
- Firefox 78+
- Edge 88+
- Safari 14+

## 故障排除 / Troubleshooting

### 常见问题 / Common Issues

1. **隐私设置不生效**
   - 检查是否正确初始化模块
   - 确认WhatsApp Web页面已完全加载
   - 查看浏览器控制台是否有错误信息

2. **模态框无法显示**
   - 检查是否有CSS冲突
   - 确认z-index设置正确
   - 验证DOM元素是否正确创建

3. **设置无法保存**
   - 检查浏览器存储权限
   - 确认chrome.storage API可用
   - 验证设置数据格式正确

### 调试模式 / Debug Mode

```javascript
// 启用调试模式
window.WHATSUP_PRIVACY_DEBUG = true;

// 查看详细日志
console.log('Privacy settings:', await privacyManager.getSettings());
```

## 更新日志 / Changelog

### v1.0.0 (2024-09-24)
- 初始版本发布
- 实现基础隐私遮盖功能
- 添加隐身模式支持
- 集成通知管理系统
- 多语言支持

## 贡献指南 / Contributing

1. Fork 项目
2. 创建功能分支
3. 提交更改
4. 推送到分支
5. 创建 Pull Request

## 许可证 / License

本项目采用 MIT 许可证 - 查看 [LICENSE](../../LICENSE) 文件了解详情。

## 支持 / Support

如果您遇到问题或有建议，请：
1. 检查现有的 [Issues](../../issues)
2. 创建新的 Issue 描述问题
3. 提供详细的错误信息和复现步骤

---

**注意**: 此模块是基于原版 WhatsUp 隐私功能的复刻版本，旨在提供更好的用户体验和更多的隐私保护选项。
