# Backup Manager Module (19-backup-manager)

## 功能概述
Export/Import Backup 模块提供完整的扩展设置备份和恢复功能，允许用户导出所有扩展配置，并在其他设备或重新安装后导入恢复。

## 主要功能

### 1. 设置导出
- 导出所有扩展配置数据
- 包括消息模板、工作流、自动回复等
- 支持大文件分块处理
- 500MB文件大小限制
- 自动生成备份文件名（用户名-backup.json）

### 2. 设置导入
- 从JSON备份文件导入所有设置
- 文件验证和格式检查
- 批量恢复所有配置项
- 支持跨设备配置迁移

### 3. 用户界面
- 现代化模态框界面
- 直观的导出/导入按钮
- 文件选择器和进度提示
- 多语言界面支持

## 文件结构
```
19-backup-manager/
├── README.md           # 模块文档
├── index.js           # 主入口文件
├── core.js            # 核心导出导入逻辑
├── ui.js              # 用户界面组件
├── storage.js         # 存储管理
├── locales.js         # 多语言支持
├── styles.css         # 样式文件
└── integration.js     # 集成接口
```

## API 接口

### BackupManager.show()
显示备份管理器界面

### BackupManager.exportSettings()
导出所有设置到JSON文件

### BackupManager.importSettings(file)
从文件导入设置

## 使用方法
```javascript
// 显示备份管理器
window.BackupManager.show();

// 直接导出
window.BackupManager.exportSettings();
```

## 集成说明
- 通过 mainscript.js 的 handleExportImportBackup() 方法调用
- 使用 Chrome Storage API 进行数据存储
- 依赖 SweetAlert2、Alertify 等UI库
- 支持多语言本地化

## 技术特性
- 模块化设计，代码分离
- CSP兼容的安全实现
- 异步操作和错误处理
- 文件大小和格式验证
- 用户友好的进度提示
