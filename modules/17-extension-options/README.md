# 扩展选项配置模块 (Extension Options Module)

## 概述
该模块提供完整的扩展选项配置功能，复制WhatsUp+原有的配置界面和功能。

## 功能特性

### 隐私设置
- 隐藏在线状态 (隐身模式)
- 隐藏正在输入状态
- 禁用已读回执 (蓝色勾选)
- 联系人上线/下线通知
- 特定联系人通知设置
- 状态下载功能
- 自动拒绝来电
- 通知声音设置

### 消息设置
- 无限制删除消息
- 发送消息时显示姓名
- 消息标签功能
- 自动消息功能

### 主题设置
- 明亮主题
- 深色主题
- 主题切换功能

### 其他设置
- 代理设置
- 语言设置
- 备份和导入功能

## 文件结构
```
17-extension-options/
├── README.md
├── index.js          # 主入口文件
├── ui.js             # UI界面组件
├── config.js         # 配置管理
├── privacy.js        # 隐私设置
├── theme.js          # 主题管理
├── storage.js        # 数据存储
├── locales.js        # 多语言支持
├── integration.js    # 集成接口
└── styles.css        # 样式文件
```

## 使用方法
1. 导入模块：`import ExtensionOptions from './modules/17-extension-options'`
2. 初始化：`ExtensionOptions.init()`
3. 显示配置界面：`ExtensionOptions.showConfigModal()`

## API 接口
- `init()` - 初始化模块
- `showConfigModal()` - 显示配置模态框
- `getConfig(key)` - 获取配置项
- `setConfig(key, value)` - 设置配置项
- `saveConfig()` - 保存配置
- `loadConfig()` - 加载配置
- `resetConfig()` - 重置配置

## 配置项说明
详见各个子模块的配置说明。
