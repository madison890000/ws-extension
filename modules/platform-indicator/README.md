# Platform Indicator Module

WhatsUp-Tool平台指示器模块 - 一比一复刻WhatsAppNew的whatsup-plataform-conversation功能

## 功能概述

Platform Indicator模块通过分析消息ID格式自动检测联系人使用的WhatsApp平台类型，并在聊天标题旁显示对应的平台图标。

### 支持的平台类型

- 🤖 **Android** - 检测Android版WhatsApp用户
- 📱 **iPhone** - 检测iOS版WhatsApp用户  
- 💻 **Web** - 检测WhatsApp Web用户
- 🖥️ **Desktop** - 检测WhatsApp Desktop用户

## 技术实现

### 检测算法

模块使用与WhatsAppNew完全相同的消息ID分析算法：

```javascript
function detectPlatform(messageId) {
    // iPhone: 3A开头18字符 或 5E开头18字符
    if (/^3A.{18}$/.test(messageId) || /^5E.{18}$/.test(messageId)) {
        return 'iphone';
    }
    
    // Web: 3E开头20字符
    if (/^3E.{20}$/.test(messageId)) {
        return 'web';
    }
    
    // Android: 21字符或32字符
    if (/^(.{21}|.{32})$/.test(messageId)) {
        return 'android';
    }
    
    // Desktop: 18字符
    if (/^.{18}$/.test(messageId)) {
        return 'desktop';
    }

    return 'unknown';
}
```

### 架构设计

- **Content Script** (`content.js`) - 处理DOM操作和UI显示
- **Inject Script** (`inject.js`) - 访问WhatsApp API获取数据
- **Message Bridge** - 通过postMessage实现跨上下文通信

## 安装说明

模块已完全集成到WhatsUp-Tool主系统，无需额外安装步骤。

### 文件结构
```
modules/platform-indicator/
├── content.js          # 主逻辑控制器
├── inject.js           # API数据获取
├── manifest.json       # 模块配置
├── styles.css          # 样式定义
├── icons/              # 平台图标
│   ├── android.png     # Android图标
│   ├── iphone.png      # iPhone图标
│   └── web.png         # Web/Desktop图标
└── README.md           # 说明文档
```

## 使用指南

### 自动工作模式

模块加载后会自动开始工作：

1. **监听聊天切换** - 检测用户切换到不同聊天
2. **获取消息数据** - 分析当前聊天的最后一条非本人消息
3. **平台检测** - 通过消息ID格式识别平台类型
4. **显示图标** - 在聊天标题旁显示对应平台图标

### 预期效果

成功运行时，您会在聊天界面看到：

```
联系人姓名 [🤖/📱/💻] 在线状态
```

图标会根据联系人最后使用的平台自动显示和更新。

## 测试验证

### 基础功能测试

1. **切换聊天测试**
   - 打开WhatsApp Web
   - 切换到不同的个人聊天
   - 观察标题旁是否显示平台图标

2. **平台识别测试**
   - 与使用不同平台的联系人聊天
   - 验证图标是否正确显示对应平台

3. **实时更新测试**
   - 联系人从一个平台切换到另一个平台
   - 发送消息后图标应相应更新

### 调试模式

打开浏览器控制台，查看模块日志：

```javascript
// 查看模块状态
console.log(window.WhatsUpTool?.PlatformIndicator);

// 手动触发检测
window.WhatsUpTool?.PlatformIndicator?.checkCurrentChat();
```

### 常见日志信息

- `✅ [Platform Indicator] 监听已启动` - 模块初始化成功
- `🔍 [Platform Indicator Inject] 当前用户信息:` - 获取到用户信息  
- `✅ [Platform Indicator] 已显示android平台图标` - 成功显示图标
- `⚠️ [Platform Indicator] 检查聊天时出错:` - 检测过程中的错误

## 故障排除

### 图标不显示

1. **检查扩展加载**
   - 确认WhatsUp-Tool扩展已正确加载
   - 刷新WhatsApp Web页面

2. **检查控制台错误**
   - 打开开发者工具
   - 查看Console标签是否有错误信息

3. **验证聊天类型**
   - 模块只在个人聊天中工作
   - 群组聊天不会显示平台图标

### 图标显示错误

1. **清除缓存**
   ```javascript
   // 在控制台执行
   window.WhatsUpTool?.PlatformIndicator?.platformCache?.clear();
   ```

2. **重新检测**
   ```javascript
   // 强制重新检测当前聊天
   window.WhatsUpTool?.PlatformIndicator?.checkCurrentChat();
   ```

### API获取失败

如果inject脚本无法获取WhatsApp数据：

1. **检查API可用性**
   ```javascript
   // 验证WUPE API
   console.log(typeof window.WUPE);
   
   // 验证WPP API  
   console.log(typeof window.WPP);
   ```

2. **手动重新初始化**
   ```javascript
   // 重新启动监听
   window.WhatsUpTool?.PlatformIndicator?.startMonitoring();
   ```

## 性能优化

### 缓存机制

模块使用智能缓存避免重复检测：

- 相同聊天ID的平台信息会被缓存
- 缓存在用户切换聊天时自动管理
- 内存占用极小，不影响浏览器性能

### 资源占用

- **CPU使用** - 仅在切换聊天时进行检测
- **内存占用** - 约2-5MB（包含图标资源）
- **网络请求** - 无额外网络请求

## 兼容性

### WhatsApp API兼容

- ✅ WUPE API (优先)
- ✅ WPP/WA-JS API (备用)  
- ✅ Store API (降级)
- ✅ DOM获取 (最后备用)

### 浏览器兼容

- ✅ Chrome 88+
- ✅ Firefox 78+
- ✅ Edge 88+
- ✅ Safari 14+

## 更新日志

### v1.0.0 (2024-12-26)
- 🎉 初始版本发布
- ✅ 一比一复刻WhatsAppNew功能
- ✅ 完整的上下文隔离解决方案
- ✅ 多重API兼容支持
- ✅ 缓存和性能优化

## 技术支持

如遇到问题，请提供以下信息：

1. WhatsApp Web版本
2. 浏览器类型和版本
3. 控制台错误日志
4. 具体复现步骤

## 开发贡献

模块采用模块化设计，易于扩展：

- 添加新平台检测规则
- 自定义图标样式
- 扩展显示位置
- 增强缓存策略

---

**注意**: 此模块基于WhatsApp Web的内部API，可能会因WhatsApp更新而需要调整。我们会持续跟进并及时更新。
