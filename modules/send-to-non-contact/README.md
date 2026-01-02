# Send Message to Non Contact Module

## 功能描述
这个模块完美复刻了WhatsUp扩展中的"Send message to non contact"功能，用户可以通过输入国家代码和电话号码来打开与非联系人的对话。

## ✨ 功能特性
- 🌍 支持200+国家和地区的电话代码选择
- 📱 智能电话号码验证和格式化
- 🎨 现代化UI设计，与WhatsApp Web风格完美一致
- 🌐 完整的多语言支持 (英语、葡萄牙语、西班牙语、法语)
- ⚡ 快速打开对话窗口，无缝集成
- 🎯 多种集成方式：菜单项、独立按钮、快捷方式
- ⌨️ 键盘快捷键支持 (Ctrl+Shift+N)
- 📊 使用统计和分析
- 🌙 深色主题支持

## 📁 文件结构
```
send-to-non-contact/
├── README.md           # 项目说明文档
├── index.js           # 主模块和核心逻辑
├── ui.js              # UI界面管理和交互
├── countries.js       # 国家代码数据和搜索
├── locales.js         # 多语言支持和本地化
├── styles.css         # 样式文件和主题
├── integration.js     # 主应用集成脚本
└── demo.html          # 功能演示页面
```

## 🚀 快速开始

### 方法1: 直接集成到现有项目
```html
<!-- 在HTML中引入必要的依赖 -->
<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11/dist/sweetalert2.all.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/toastr.js/latest/toastr.min.js"></script>

<!-- 引入模块文件 -->
<script src="modules/send-to-non-contact/locales.js"></script>
<script src="modules/send-to-non-contact/countries.js"></script>
<script src="modules/send-to-non-contact/ui.js"></script>
<script src="modules/send-to-non-contact/index.js"></script>

<!-- 可选：集成到主应用 -->
<script src="modules/send-to-non-contact/integration.js"></script>
```

### 方法2: 在WhatsApp Web扩展中使用
```javascript
// 在content script中加载
const moduleFiles = [
    'locales.js', 'countries.js', 'ui.js', 'index.js', 'integration.js'
];

moduleFiles.forEach(file => {
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL(`modules/send-to-non-contact/${file}`);
    document.head.appendChild(script);
});
```

## 💡 使用方法

### 基本用法
```javascript
// 方法1: 直接调用全局函数
window.openNonContactDialog();

// 方法2: 通过模块实例
window.SendToNonContactModule.openDialog();

// 方法3: 验证电话号码
const result = window.SendToNonContactModule.validatePhoneNumber('55', '11999887766');
if (result.isValid) {
    console.log('完整号码:', result.fullNumber);
}
```

### 高级用法
```javascript
// 获取模块信息
const info = window.SendToNonContactModule.getModuleInfo();
console.log('模块版本:', info.version);

// 获取使用统计
const stats = window.SendToNonContactModule.getUsageStats();
console.log('使用次数:', stats.totalUsage);

// 直接打开与指定号码的对话
await window.SendToNonContactModule.openConversationWith('5511999887766');
```

## 🔧 API接口

### 核心方法
| 方法 | 参数 | 返回值 | 描述 |
|------|------|--------|------|
| `openDialog()` | 无 | `void` | 打开发送消息对话框 |
| `validatePhoneNumber(countryCode, number)` | `string, string` | `object` | 验证电话号码格式 |
| `openConversationWith(phoneNumber)` | `string` | `Promise` | 打开与指定号码的对话 |
| `getModuleInfo()` | 无 | `object` | 获取模块信息 |
| `getUsageStats()` | 无 | `object` | 获取使用统计 |

### 全局函数
- `openNonContactDialog()` - 快捷方式，直接打开对话框
- `getCurrentLanguage()` - 获取当前语言设置
- `getLocalizedText(key, lang)` - 获取本地化文本

## 🎨 UI组件

### 对话框界面
- **头部卡片**: 渐变背景，动画效果
- **国家选择器**: 下拉菜单，支持搜索和标志显示
- **电话输入**: 实时验证，格式化显示
- **操作按钮**: 现代化设计，加载状态

### 集成选项
1. **扩展菜单项**: 集成到现有的下拉菜单中
2. **独立按钮**: 在头部添加独立的功能按钮
3. **聊天快捷方式**: 在聊天列表上方添加快捷入口

## 🌍 多语言支持

支持的语言：
- **English** (en) - 英语
- **Português** (pt) - 葡萄牙语
- **Español** (es) - 西班牙语  
- **Français** (fr) - 法语

语言自动检测基于浏览器设置，也可手动切换。

## 🎯 键盘快捷键
- `Ctrl + Shift + N` (Windows/Linux)
- `Cmd + Shift + N` (Mac)

## 📊 统计功能
模块会自动记录：
- 总使用次数
- 最后使用时间
- 成功/失败次数

## 🔗 集成示例

### WhatsApp Web扩展集成
```javascript
// manifest.json
{
    "content_scripts": [{
        "matches": ["*://web.whatsapp.com/*"],
        "js": [
            "modules/send-to-non-contact/locales.js",
            "modules/send-to-non-contact/countries.js", 
            "modules/send-to-non-contact/ui.js",
            "modules/send-to-non-contact/index.js",
            "modules/send-to-non-contact/integration.js"
        ],
        "css": ["modules/send-to-non-contact/styles.css"]
    }]
}
```

### 自定义菜单集成
```javascript
// 添加到自定义菜单
function addToCustomMenu() {
    const menu = document.getElementById('custom-menu');
    const menuItem = document.createElement('li');
    menuItem.innerHTML = `
        <a href="#" onclick="openNonContactDialog()">
            <i class="icon-phone"></i>
            Send to Non Contact
        </a>
    `;
    menu.appendChild(menuItem);
}
```

## 🛠️ 技术实现

### 核心技术栈
- **原生JavaScript ES6+** - 无框架依赖
- **SweetAlert2** - 美观的弹窗组件
- **Toastr** - 通知提示
- **CSS3** - 现代化样式和动画
- **WhatsApp Web API** - 对话窗口集成

### 兼容性
- ✅ Chrome 80+
- ✅ Firefox 75+
- ✅ Safari 13+
- ✅ Edge 80+

### 性能优化
- 按需加载模块文件
- 智能缓存国家数据
- 防抖输入验证
- 内存泄漏防护

## 🐛 故障排除

### 常见问题

**Q: 对话框不显示？**
A: 检查SweetAlert2是否正确加载，确认没有CSS冲突。

**Q: 无法打开对话？**
A: 确认在WhatsApp Web环境中使用，检查页面是否完全加载。

**Q: 国家列表为空？**
A: 检查countries.js文件是否正确加载。

**Q: 多语言不生效？**
A: 确认locales.js已加载，检查浏览器语言设置。

### 调试模式
```javascript
// 启用调试日志
localStorage.setItem('send_to_non_contact_debug', 'true');

// 查看模块状态
console.log(window.SendToNonContactModule.getModuleInfo());

// 查看集成状态
console.log(window.SendToNonContactIntegration.getIntegrationStatus());
```

## 📄 许可证
MIT License - 详见LICENSE文件

## 🤝 贡献
欢迎提交Issue和Pull Request！

## 📞 支持
如有问题，请创建GitHub Issue或联系开发团队。


