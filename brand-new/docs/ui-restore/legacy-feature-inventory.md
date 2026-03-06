# Legacy Feature Inventory (UI/Interaction Baseline)

## 扫描范围
- Legacy 根目录：`F:\ws-extension`
- 排除：`F:\ws-extension\brand-new`
- 重点代码：`modules/**`（各 feature 的 `index.js/core.js/ui.js/integration.js`）+ `js/**`（运行时注入、桥接、总线、兼容层）
- 本次盘点方式：静态代码复读（不运行、不改代码）

## 总览
Legacy 实际可见能力可归为 29 个主 feature（与 `feature.md` 一致），大多数 feature 都有：
1) 菜单入口或全局 API 暴露；
2) Modal/Panel 交互；
3) WhatsApp Web 侧动作（发送、群操作、状态、监听等）；
4) 本地存储与统计/日志。

---

## Feature 级功能与 UI/交互梳理

### 1. Core Bootstrap Runtime
- 代码线索：`js/global-init.js`, `js/module-manager.js`, `js/mainscript.js`, `js/wa-*.js`
- UI/交互：无独立业务 UI，负责初始化、依赖探测、模块装配、健康状态。
- 用户可感知：加载成功/失败、模块可用性变化。

### 2. Menu UX Shell
- 代码线索：`js/modern-popup-ui.js`, `js/simple-popup.js`, `modules/09-ui-components/*`
- UI/交互：统一入口菜单、分组项、按钮/卡片/弹窗容器。
- 用户可感知：菜单开关、布局风格、模块入口组织。

### 3. Message Broadcast
- 代码线索：`modules/01-message-broadcast/core.js`, `ui.js`, `ui-new.js`
- UI/交互：批量收件人选择、Excel/列表导入、附件上传、发送进度、失败重试。
- 用户可感知：批量发送流程的完整可视化控制。

### 4. Automation Rules
- 代码线索：`modules/02-automation/*`
- UI/交互：规则新增/编辑/删除/启停，触发条件配置，执行状态与统计。
- 用户可感知：自动回复或自动动作策略。

### 5. Proxy Network
- 代码线索：`modules/03-proxy-network/*`
- UI/交互：代理连接/断开、IP 检测、状态刷新。
- 用户可感知：网络代理是否生效与当前状态。

### 6. Contact Export
- 代码线索：`modules/04-contact-management/*`
- UI/交互：联系人导出（类型选择、导出动作、结果反馈）。
- 用户可感知：联系人数据可导出。

### 7. Group Management Tools
- 代码线索：`modules/05-group-management/*`
- UI/交互：群链接抓取、保存、编辑、删除；群成员相关工具；批量操作弹窗。
- 用户可感知：群管理工具集。

### 8. Group Single Link
- 代码线索：`modules/group-single-link/*`
- UI/交互：创建/编辑/删除单链，群选择与关联，列表渲染。
- 用户可感知：单链接统一管理多个群。

### 9. Analytics Dashboard
- 代码线索：`modules/06-analytics/*`
- UI/交互：图表看板、周期切换、统计卡片、数据导出/同步反馈。
- 用户可感知：模块运行与业务数据可视化。

### 10. Multimedia Tools
- 代码线索：`modules/07-multimedia/*`
- UI/交互：媒体处理入口、预览/压缩/任务展示。
- 用户可感知：媒体辅助处理能力。

### 11. Webhook Integration
- 代码线索：`modules/08-webhook-integration/*`
- UI/交互：入站/出站 webhook 配置、日志列表、连接测试、设置页签。
- 用户可感知：外部系统集成能力。

### 12. Extension Options
- 代码线索：`modules/17-extension-options/*`
- UI/交互：配置表单、主题切换、隐私/行为项、保存与回填。
- 用户可感知：扩展全局设置中心。

### 13. Privacy Manager
- 代码线索：`modules/18-privacy-manager/*`
- UI/交互：隐私项开关（模糊化、在线状态、回执等）、提示/确认。
- 用户可感知：隐私保护开关与页面效果变化。

### 14. Backup Restore Manager
- 代码线索：`modules/19-backup-manager/*`
- UI/交互：导出备份、导入恢复、文件校验、进度与错误提示。
- 用户可感知：配置/数据备份恢复流程。

### 15. Chatbot Flow Builder
- 代码线索：`modules/20-chatbot-flow/*`
- UI/交互：可视化节点编辑（Drawflow）、节点连线、流程保存。
- 用户可感知：图形化机器人流程编排。

### 16. AI Assistant
- 代码线索：`modules/21-ai-assistant/*`
- UI/交互：多页签助手面板（训练/选项/报告）、语音相关入口、通知。
- 用户可感知：AI 助手配置与执行界面。

### 17. Scheduled Messages
- 代码线索：`modules/22-scheduled-messages/*`
- UI/交互：新建计划、时间选择器、周期任务、立即触发、状态跟踪。
- 用户可感知：消息定时发送能力。

### 18. Voice Cloning
- 代码线索：`modules/23-voice-cloning/*`
- UI/交互：声音创建、克隆任务、列表管理、状态反馈。
- 用户可感知：语音克隆流程。

### 19. Sticker Maker
- 代码线索：`modules/24-sticker-maker/*`
- UI/交互：上传、编辑、预览、导出/发送贴纸。
- 用户可感知：贴纸制作与发送。

### 20. Group Commands
- 代码线索：`modules/25-group-commands/*`
- UI/交互：命令定义、列表管理、执行记录。
- 用户可感知：群命令管理与运行。

### 21. Group Clone
- 代码线索：`modules/26-group-clone/*`
- UI/交互：克隆任务创建、批量入群、进度/结果展示。
- 用户可感知：群克隆与批处理。

### 22. Message Translator
- 代码线索：`modules/27-message-translator/*`
- UI/交互：上下文菜单翻译、结果展示、引擎/语言设置。
- 用户可感知：消息翻译与语言选项。

### 23. Auto Update
- 代码线索：`modules/28-auto-update/*`
- UI/交互：版本检查、更新提醒、进度提示、更新历史。
- 用户可感知：更新状态与可升级提示。

### 24. Number Checker
- 代码线索：`modules/29-number-checker/*`
- UI/交互：号码输入/批量导入、校验进度、结果导出。
- 用户可感知：号码有效性检查。

### 25. Post Status
- 代码线索：`modules/post-status/*`
- UI/交互：即时/定时发状态、媒体上传、@提及、活动日志、分析。
- 用户可感知：状态发布与追踪。

### 26. Platform Indicator
- 代码线索：`modules/platform-indicator/*`
- UI/交互：平台信息注入展示（OS/架构等）。
- 用户可感知：运行环境标识。

### 27. Send to Non Contact
- 代码线索：`modules/send-to-non-contact/*`
- UI/交互：国家区号选择、号码输入校验、直接发送对话流程。
- 用户可感知：向非联系人发消息。

### 28. Private Message
- 代码线索：`modules/private-message/*`
- UI/交互：私聊发送入口与弹窗。
- 用户可感知：私信发送工具。

### 29. Sync Manager
- 代码线索：`modules/sync-manager/*`
- UI/交互：同步状态栏、队列/冲突处理、手动触发与运行记录。
- 用户可感知：跨存储同步与冲突可见性。

## 盘点结论
- Legacy 的“功能定义”不仅是命令处理，还包含大量 WhatsApp 场景化 UI 流程（弹窗、导入、列表、进度、错误反馈、批处理控制）。
- 后续 UI 还原必须以“用户可完成完整操作闭环”为标准，而非仅有 plugin command。
