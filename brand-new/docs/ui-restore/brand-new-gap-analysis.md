# Brand-New Gap Analysis (vs Legacy 1:1 Feature Intent)

## 扫描范围
- 新代码：`F:\ws-extension\brand-new\src/**`
- 核心对比文件：`src/plugins/*.ts`, `src/content/App.tsx`, `src/popup/main.tsx`, `src/options/main.tsx`, `src/plugins/registry.ts`

## 结论摘要
- `brand-new` 已完成：统一 runtime/plugin 架构、消息总线、诊断 UI、部分 feature 的本地数据逻辑（CRUD/状态）。
- `brand-new` 未完成：绝大多数“Legacy 可见业务 UI + WhatsApp 场景动作闭环”。
- 明确 stub（未实现业务逻辑）：`proxy-network`, `privacy-manager`, `chatbot-flow-builder`, `ai-assistant`。

## 1:1 对比结果

状态定义：
- ✅ 已实现（核心逻辑+可用 UI/UX）
- 🟡 部分实现（多为本地命令层，缺少业务 UI/WA 执行闭环）
- 🔴 未实现（stub 或缺失）

| Feature | Legacy | Brand-new | 差距结论 |
|---|---|---|---|
| Core Bootstrap Runtime | 完整初始化链路 | ✅ | 架构已建立 |
| Menu UX Shell | 业务菜单壳 + 入口组织 | 🟡 | 仅状态存储；缺真实业务菜单承载 |
| Message Broadcast | 批量发送完整流程 | 🟡 | 有命令层；缺导入/发送进度/WA 发送闭环 UI |
| Automation Rules | 规则引擎+UI | 🟡 | 有规则 CRUD；缺触发执行与可视化调试 |
| Proxy Network | 代理连接与检测 | 🔴 | registry stub |
| Contact Export | 导出流程 | 🟡 | 有预览/导出摘要；缺真实联系人采集与文件导出 UX |
| Group Management Tools | 群管理工具集 | 🟡 | 有 group/member 维护；缺 WA 群操作 UI |
| Group Single Link | 单链管理 | 🟡 | 有生成/撤销逻辑；缺 legacy 弹窗与群选择流程 |
| Analytics Dashboard | 图表分析看板 | 🟡 | 有 runtime 汇总；缺 legacy 图表与业务分析层 |
| Multimedia Tools | 媒体处理流程 | 🟡 | 有任务模型；缺上传/预览/处理 UI |
| Webhook Integration | 入出站+日志 | 🟡 | 有 endpoint/events；缺完整配置页签和联调 UX |
| Extension Options | 配置中心 | ✅ | options 页面可编辑/保存/重置 |
| Privacy Manager | 隐私开关与页面效果 | 🔴 | registry stub |
| Backup Restore Manager | 备份恢复流程 | 🟡 | 有 backup records；缺文件导入导出与校验 UI |
| Chatbot Flow Builder | Drawflow 可视化 | 🔴 | registry stub |
| AI Assistant | 助手多页签与能力 | 🔴 | registry stub |
| Scheduled Messages | 定时发送 | 🟡 | 有 schedule/task 数据；缺日历/时间器/WA 触发闭环 |
| Voice Cloning | 音色+克隆任务 | 🟡 | 有 profile/task 数据；缺训练/试听/执行 UI |
| Sticker Maker | 贴纸制作流程 | 🟡 | 有任务数据；缺编辑器/导出发送 UX |
| Group Commands | 命令管理与执行 | 🟡 | 有命令注册执行记录；缺群内监听与面板 |
| Group Clone | 克隆与批量入群 | 🟡 | 有任务状态机；缺群源选择/执行进度 UI |
| Message Translator | 翻译与设置 | 🟡 | 有翻译记录；缺上下文菜单与即时翻译体验 |
| Auto Update | 检查升级 | 🟡 | 有状态/历史；缺更新通知流与下载流程 UX |
| Number Checker | 号码校验 | ✅ | popup/content 均可操作，离线校验可用 |
| Post Status | 发状态+排程+日志 | 🟡 | 有 post records；缺媒体上传/排程/活动日志 UI |
| Platform Indicator | 平台信息展示 | ✅ | popup/content 有开关与展示 |
| Send to Non Contact | 非联系人发送 | 🟡 | 有发送记录；缺国家码选择/发送 UX |
| Private Message | 私信发送 | 🟡 | 有发送记录；缺私信交互面板 |
| Sync Manager | 同步配置与运行 | 🟡 | 有配置与run记录；缺冲突处理可视化 |

## 关键观察
1. `brand-new` 当前偏“可测试的插件命令层 + 诊断面板”，不是“用户业务面板”。
2. 旧版最重的体验差距在：消息发送类（broadcast/scheduled/post/non-contact/private）、群工具类、媒体类。
3. 需要用户登录 WhatsApp 才能验证的项应统一标注：`USER_ACTION_REQUIRED`。

## 盘点结论
- 架构正确，业务 UI 还原尚未开始（或仅起步）。
- 进入 UI 还原主线时，优先选择“高价值+闭环清晰+可快速验收”的 feature 做首发。
