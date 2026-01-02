# Post Status Module

## 功能概述
Post Status模块允许用户发布WhatsApp状态更新，支持文本、图片、视频和音频格式。

## 主要功能
- 文本状态发布（支持字体和颜色自定义）
- 多媒体状态发布（图片、视频、音频）
- 拖拽上传文件
- 状态预览
- 批量发送状态

## 文件结构
- `index.js` - 主入口文件
- `ui.js` - UI界面组件
- `core.js` - 核心功能逻辑
- `styles.css` - 样式文件
- `locales.js` - 多语言支持
- `integration.js` - 与WhatsApp Web集成

## 使用方法
1. 点击菜单中的"Post Status"选项
2. 选择要发布的内容类型（文本/媒体）
3. 上传文件或输入文本
4. 自定义样式（文本状态）
5. 点击发送

## API接口
- `WUPE.status.sendSt()` - 发送文本状态
- `WUPE.chat.sfm()` - 发送媒体状态
