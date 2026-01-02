# 消息翻译模块 (Message Translator)

## 📖 功能介绍

为WhatsApp聊天消息添加即时翻译功能，支持多种翻译API和语言。

### ✨ 主要特性

- 🌐 **即时翻译** - 点击按钮即可翻译消息
- 🎯 **多API支持** - Google Translate、DeepL、Microsoft Translator
- 🌍 **多语言支持** - 支持15+种常用语言
- 💾 **智能缓存** - 自动缓存翻译结果，提升速度
- 🎨 **美观UI** - 精心设计的翻译按钮和结果展示
- 🌙 **深色主题** - 完美适配深色主题

---

## 🚀 快速开始

### 1. 在聊天中使用

#### 方法1：悬停翻译按钮
1. 将鼠标悬停在任意消息上
2. 点击右上角出现的 **"🌐 译"** 按钮
3. 翻译结果会显示在消息下方

#### 方法2：右键菜单（计划中）
1. 右键点击消息
2. 选择"翻译此消息"
3. 查看翻译结果

### 2. 配置翻译设置

在浏览器控制台执行：
```javascript
window.showTranslatorSettings();
```

或在扩展选项中找到"翻译设置"。

---

## ⚙️ 配置选项

### 翻译API

#### 1. Google Translate（默认，免费）
- ✅ 无需配置
- ✅ 完全免费
- ⚠️ 可能有速率限制

#### 2. DeepL（高质量）
- 📝 需要API密钥
- 💰 有免费额度
- ✅ 翻译质量高

**配置步骤：**
1. 访问 [DeepL API](https://www.deepl.com/pro-api)
2. 注册账号获取API密钥
3. 在设置中输入密钥

#### 3. Microsoft Translator
- 📝 需要API密钥
- 💰 Azure订阅
- ✅ 企业级稳定性

**配置步骤：**
1. 访问 [Azure Translator](https://azure.microsoft.com/services/cognitive-services/translator/)
2. 创建Translator资源
3. 复制API密钥到设置

### 语言设置

**目标语言**：选择消息要翻译成的语言
**源语言**：通常选择"自动检测"

**支持的语言：**
- 🇨🇳 简体中文 (zh-CN)
- 🇹🇼 繁體中文 (zh-TW)
- 🇺🇸 English (en)
- 🇯🇵 日本語 (ja)
- 🇰🇷 한국어 (ko)
- 🇪🇸 Español (es)
- 🇫🇷 Français (fr)
- 🇩🇪 Deutsch (de)
- 🇷🇺 Русский (ru)
- 🇸🇦 العربية (ar)
- 🇵🇹 Português (pt)
- 🇮🇹 Italiano (it)
- 🇹🇭 ภาษาไทย (th)
- 🇻🇳 Tiếng Việt (vi)

---

## 💻 开发者API

### 编程方式使用翻译

```javascript
// 翻译文本
const translation = await MessageTranslatorModule.translate('Hello World');
console.log(translation); // "你好世界"

// 设置目标语言
MessageTranslatorModule.setTargetLanguage('ja'); // 日语

// 清除缓存
MessageTranslatorModule.clearCache();

// 获取支持的API
const apis = MessageTranslatorModule.getSupportedApis();
console.log(apis);
```

### 事件监听

```javascript
// 监听翻译器ready事件
document.addEventListener('messageTranslatorReady', () => {
    console.log('Translator is ready!');
});
```

---

## 📁 文件结构

```
modules/27-message-translator/
├── index.js          # 主入口文件
├── core.js           # 翻译核心逻辑
├── ui.js             # UI集成和交互
├── settings.js       # 设置界面
└── README.md         # 文档
```

---

## 🎨 UI样式

### 翻译按钮
- 悬停显示，不影响阅读
- 圆角设计，现代美观
- 蓝色渐变，醒目但不突兀

### 翻译结果
- 淡蓝色背景，易于区分
- 左侧蓝色边框，层次分明
- 滑入动画，流畅自然
- 可关闭，灵活控制

### 深色主题
- 自动适配深色背景
- 文字颜色调整
- 保持良好可读性

---

## 🔧 技术实现

### 核心技术
- **MutationObserver** - 监听消息变化
- **Fetch API** - 调用翻译服务
- **LocalStorage** - 配置和缓存存储
- **ES6+ Async/Await** - 异步处理

### 翻译流程
1. 用户点击翻译按钮
2. 检查缓存是否存在
3. 调用翻译API
4. 显示加载动画
5. 渲染翻译结果
6. 存入缓存

### 缓存策略
- LRU缓存，最多100条
- 键格式：`源语言:目标语言:文本`
- 自动清理旧记录

---

## 🐛 故障排除

### 翻译失败

**问题1：显示"Google Translate API failed"**
- **原因**：网络问题或速率限制
- **解决**：等待一段时间后重试，或切换到其他API

**问题2：显示"API key not configured"**
- **原因**：未配置API密钥
- **解决**：在设置中输入正确的API密钥

### 按钮不显示

**问题1：没有看到翻译按钮**
- **原因**：未正确加载或初始化失败
- **解决**：刷新页面，检查控制台错误

**问题2：按钮显示但点击无反应**
- **原因**：JavaScript错误
- **解决**：打开控制台查看错误信息

### 调试工具

```javascript
// 检查模块状态
console.log('Initialized:', MessageTranslatorModule.isInitialized);

// 检查翻译器配置
console.log('Current API:', MessageTranslator.currentApi);
console.log('Target Language:', MessageTranslator.targetLanguage);

// 手动初始化
await MessageTranslatorModule.init();

// 测试翻译
const result = await MessageTranslator.translateText('test');
console.log('Translation:', result);
```

---

## 📊 性能优化

### 缓存机制
- 翻译结果自动缓存
- 相同文本不重复请求
- 最多缓存100条记录

### 懒加载
- 模块延迟3秒初始化
- 不影响页面加载速度
- 按需添加翻译按钮

### 网络优化
- 使用免费Google Translate API
- 无需后端服务器
- 直接调用翻译服务

---

## 🔐 隐私和安全

### 数据处理
- ✅ 所有翻译在客户端处理
- ✅ 仅发送消息文本到翻译API
- ✅ 不收集或存储用户数据
- ✅ API密钥仅存储在本地

### 使用建议
- 🔒 不要在公共场所分享API密钥
- 🔒 定期更换API密钥
- 🔒 注意翻译API的隐私政策

---

## 🚧 已知限制

1. **Google Translate API**
   - 可能有速率限制
   - 翻译质量一般

2. **消息类型**
   - 仅支持文本消息
   - 暂不支持图片/视频中的文本
   - 暂不支持语音消息转录

3. **实时性**
   - 翻译需要网络请求
   - 首次翻译可能较慢
   - 缓存命中后即时显示

---

## 🗺️ 未来计划

### v2.0
- [ ] 右键菜单支持
- [ ] 批量翻译
- [ ] 翻译历史记录
- [ ] 自定义翻译快捷键

### v2.1
- [ ] OCR图片文字识别
- [ ] 语音消息转录翻译
- [ ] 自动翻译模式
- [ ] 双语对照显示

### v2.2
- [ ] 更多翻译API
- [ ] 离线翻译支持
- [ ] 专业术语词典
- [ ] 翻译质量评分

---

## 📝 更新日志

### v1.0.0 (2024-11-21)
- ✨ 初始版本发布
- ✅ Google Translate支持
- ✅ DeepL支持
- ✅ Microsoft Translator支持
- ✅ 悬停翻译按钮
- ✅ 翻译结果展示
- ✅ 智能缓存
- ✅ 设置界面
- ✅ 深色主题适配

---

## 🤝 贡献

欢迎提交Issue和Pull Request！

---

## 📄 许可证

MIT License

---

## 👨‍💻 作者

AI Assistant (Cascade)

---

## 🙏 致谢

- Google Translate API
- DeepL API
- Microsoft Translator API
- WhatsApp Web
- 所有贡献者

---

**享受翻译功能带来的便利！🌐✨**
