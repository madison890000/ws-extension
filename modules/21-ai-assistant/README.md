# A.I. Assistant Module

## 概述
A.I. Assistant（智能助手）模块提供基于人工智能的自动客服功能，可以根据训练数据自动回复客户消息。

**🆕 现已支持硅基流动（SiliconFlow）AI API！** 使用先进的 Qwen、DeepSeek、Llama 等模型为你的 WhatsApp 提供智能对话能力。

## 🚀 快速开始

### 配置 SiliconFlow API（推荐）

1. **获取 API Key**
   - 访问 [硅基流动官网](https://siliconflow.cn) 注册账号
   - 在控制台创建 API Key

2. **配置 API**
   - 打开 AI 助手设置面板
   - 进入 "选项" 标签页
   - 勾选 "使用硅基流动 API"
   - 输入你的 API Key
   - 点击 "测试连接" 验证
   - 点击 "保存配置"

3. **开始使用**
   - 在 "训练" 标签页设置系统提示词
   - 添加问答示例（可选）
   - 保存后即可使用 AI 自动回复

📖 **详细配置指南**: 查看 [SILICONFLOW-API-SETUP.md](./SILICONFLOW-API-SETUP.md)

## 功能特性

### 1. AI训练系统
- **系统指令设置**: 定义AI助手的行为和性格
- **问答对训练**: 通过问答对训练AI理解业务逻辑
- **上下文学习**: AI可以基于训练数据学习上下文
- **🆕 多模型支持**: 支持 Qwen、DeepSeek、Llama 等多种先进模型

### 2. 智能选项配置
- **🆕 API 配置**: 灵活配置 SiliconFlow API 或自定义 API
- **自动回复开关**: 启用/禁用自动回复功能
- **工作时间设置**: 配置AI工作时间段
- **过滤规则**: 设置哪些联系人或群组使用AI
- **回复延迟**: 模拟人工回复延迟

### 3. 数据分析报告
- **消息统计**: 今日、私聊、群组发送统计
- **回复率分析**: AI回复成功率统计
- **时段分析**: 不同时段的使用情况
- **热门问题**: 最常被问的问题统计

### 4. 高级功能
- **语音消息理解**: AI可以理解并转录语音消息
- **语音克隆回复**: 使用克隆的声音发送语音回复
- **多轮对话**: 支持上下文关联的多轮对话
- **离线运行**: 不依赖WhatsApp Web保持在线

## 文件结构

```
21-ai-assistant/
├── index.js                      # 模块入口
├── core.js                       # 核心功能逻辑
├── ui.js                         # 用户界面
├── integration.js                # WhatsApp集成
├── locales.js                    # 多语言文本
├── storage.js                    # 数据存储
├── api.js                        # 原始 API 客户端
├── siliconflow-api.js           # 🆕 SiliconFlow API 客户端
├── device.js                     # 设备管理
├── voice.js                      # 语音功能
├── ui-extensions.js              # UI 扩展
├── styles.css                    # 样式文件
├── README.md                     # 主文档
├── SILICONFLOW-API-SETUP.md     # 🆕 API 配置指南
└── test-siliconflow-api.js      # 🆕 API 测试脚本
```

## 使用方法

### 初始化
```javascript
// 在 mainscript.js 中加载模块
import AIAssistant from './modules/21-ai-assistant/index.js';

// 初始化模块
AIAssistant.init();
```

### 打开AI助手界面
```javascript
AIAssistant.open();
```

### 训练AI
1. 点击主菜单中的 "A.I. Assistant"
2. 在"训练"标签页中输入系统指令
3. 添加问答对进行训练
4. 保存训练数据

### 启用自动回复
1. 切换到"选项"标签页
2. 启用"自动回复"开关
3. 配置工作时间和过滤规则
4. 保存设置

### 查看报告
1. 切换到"报告"标签页
2. 查看各项统计数据
3. 分析AI表现

## API集成

### 训练API
- 端点: `/ai/train`
- 方法: POST
- 数据格式: JSON

### 对话API
- 端点: `/ai/chat`
- 方法: POST
- 数据格式: JSON

## 数据存储

### localStorage
```javascript
{
  "aiAssistant": {
    "systemPrompt": "...",
    "trainingData": [],
    "settings": {},
    "stats": {}
  }
}
```

## 许可证要求
此功能需要激活 "Atendente I.A." 许可证计划。

## 技术实现

### AI模型
- 使用外部AI API（OpenAI兼容接口）
- 本地训练数据管理
- 实时对话处理

### 消息处理
- 监听WhatsApp消息事件
- 过滤需要AI回复的消息
- 生成并发送回复

### 性能优化
- 异步处理消息
- 缓存常见问答
- 批量处理训练数据

## 注意事项

1. **隐私保护**: AI训练数据仅存储在本地
2. **API费用**: 使用AI API可能产生费用
3. **回复质量**: 训练数据质量决定AI回复质量
4. **合规使用**: 遵守WhatsApp服务条款

