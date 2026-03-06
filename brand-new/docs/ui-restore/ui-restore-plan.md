# UI Restore Plan (Phase 0 输出)

> 目标：按 feature 执行 UI 还原，不继承 legacy 技术包袱，只对齐“功能闭环 + 交互可用性”。

## 执行顺序（建议）

### P0（先做，业务价值最高）
1. **Message Broadcast**
2. Scheduled Messages
3. Send to Non Contact
4. Private Message
5. Post Status

### P1（高频管理能力）
6. Group Management Tools
7. Group Single Link
8. Group Commands
9. Group Clone
10. Contact Export

### P2（支撑能力与扩展）
11. Automation Rules
12. Webhook Integration
13. Analytics Dashboard
14. Sync Manager
15. Backup Restore Manager

### P3（媒体/AI系）
16. Sticker Maker
17. Multimedia Tools
18. Voice Cloning
19. Message Translator
20. Auto Update

### P4（当前为 stub 的重型能力）
21. Privacy Manager
22. Proxy Network
23. Chatbot Flow Builder
24. AI Assistant

### 已可保留（仅做微调）
25. Core Bootstrap Runtime
26. Menu UX Shell（需承载真实业务菜单）
27. Extension Options
28. Platform Indicator
29. Number Checker

---

## 每项 feature 验收标准与风险点

> 格式：`Feature / 验收标准 / 风险点 / 验证依赖`

1) Message Broadcast
- 验收标准：支持收件人选择（手动+导入）、模板消息、附件、发送队列、进度、失败重试、结果导出。
- 风险点：WA 发送速率与风控、选择器漂移、大批量中断恢复。
- 验证依赖：`USER_ACTION_REQUIRED`（需真实 WhatsApp 登录与测试会话）。

2) Scheduled Messages
- 验收标准：创建/编辑/取消计划，时间/时区正确，触发日志可追溯。
- 风险点：MV3 service worker 生命周期、系统休眠导致触发偏差。
- 验证依赖：`USER_ACTION_REQUIRED`（需在线会话验证准点触发）。

3) Send to Non Contact
- 验收标准：国家码选择、号码校验、一键发送、失败提示可读。
- 风险点：国际号码规则差异、发送入口权限波动。
- 验证依赖：`USER_ACTION_REQUIRED`。

4) Private Message
- 验收标准：目标选择、消息发送、历史记录与失败回显。
- 风险点：联系人解析与会话创建 race condition。
- 验证依赖：`USER_ACTION_REQUIRED`。

5) Post Status
- 验收标准：文本/媒体状态发布、定时发布、活动日志。
- 风险点：媒体上传兼容、状态入口变化。
- 验证依赖：`USER_ACTION_REQUIRED`。

6) Group Management Tools
- 验收标准：群列表同步、成员批处理、群链接管理。
- 风险点：群权限差异、批处理出错回滚。
- 验证依赖：`USER_ACTION_REQUIRED`。

7) Group Single Link
- 验收标准：创建/编辑/撤销单链，群映射可视化。
- 风险点：链接失效策略、缓存一致性。
- 验证依赖：`USER_ACTION_REQUIRED`。

8) Group Commands
- 验收标准：命令 CRUD、启停、执行日志。
- 风险点：命令监听与性能影响、误触发。
- 验证依赖：`USER_ACTION_REQUIRED`。

9) Group Clone
- 验收标准：创建克隆任务、进度可见、可取消、结果可审计。
- 风险点：批量入群限制、失败重试策略。
- 验证依赖：`USER_ACTION_REQUIRED`。

10) Contact Export
- 验收标准：联系人筛选与导出（CSV）闭环。
- 风险点：联系人来源稳定性、大数据量导出性能。
- 验证依赖：部分离线可测；真实数据导出为 `USER_ACTION_REQUIRED`。

11) Automation Rules
- 验收标准：规则 CRUD、启停、命中日志、动作执行。
- 风险点：规则冲突、无限循环触发。
- 验证依赖：`USER_ACTION_REQUIRED`（真实消息流）。

12) Webhook Integration
- 验收标准：endpoint 配置、事件投递、失败重试、日志检索。
- 风险点：网络抖动、重试风暴、敏感数据脱敏。
- 验证依赖：离线可做模拟；联调为 `USER_ACTION_REQUIRED`。

13) Analytics Dashboard
- 验收标准：核心指标、图表、筛选时间段、刷新一致性。
- 风险点：数据口径不一致、性能开销。
- 验证依赖：离线可测（mock）+ 在线抽样。

14) Sync Manager
- 验收标准：手动/自动同步、冲突展示与处理、运行历史。
- 风险点：冲突策略错误导致覆盖。
- 验证依赖：离线可测为主。

15) Backup Restore Manager
- 验收标准：导出、导入、版本兼容校验、失败回退。
- 风险点：格式升级兼容、损坏文件恢复。
- 验证依赖：离线可测为主。

16) Sticker Maker
- 验收标准：上传-编辑-预览-导出/发送完整链路。
- 风险点：浏览器图像处理性能、格式兼容。
- 验证依赖：发送环节 `USER_ACTION_REQUIRED`。

17) Multimedia Tools
- 验收标准：媒体任务创建、状态跟踪、结果预览。
- 风险点：大文件与内存占用。
- 验证依赖：离线可测为主。

18) Voice Cloning
- 验收标准：音色管理、克隆任务创建、状态反馈。
- 风险点：依赖外部服务、配额/延迟。
- 验证依赖：`USER_ACTION_REQUIRED`（若需真实服务密钥）。

19) Message Translator
- 验收标准：翻译入口（上下文或面板）、语言配置、结果可回查。
- 风险点：多引擎兼容、速率限制。
- 验证依赖：离线 mock + 在线翻译联调。

20) Auto Update
- 验收标准：检查更新、状态提示、历史记录。
- 风险点：版本通道配置错误、误升级。
- 验证依赖：离线可测为主。

21) Privacy Manager
- 验收标准：关键隐私开关生效且可逆，状态持久化。
- 风险点：DOM 注入副作用、可访问性影响。
- 验证依赖：`USER_ACTION_REQUIRED`。

22) Proxy Network
- 验收标准：连接/断开、状态检测、失败提示。
- 风险点：MV3 环境下代理权限与策略约束。
- 验证依赖：`USER_ACTION_REQUIRED`。

23) Chatbot Flow Builder
- 验收标准：节点编排、保存加载、调试执行。
- 风险点：复杂状态管理、画布性能。
- 验证依赖：离线可测 + 在线消息触发验证。

24) AI Assistant
- 验收标准：配置页签、请求执行、结果展示与日志。
- 风险点：模型服务耦合、费用与延迟。
- 验证依赖：`USER_ACTION_REQUIRED`（真实 API）。

25) Core Bootstrap Runtime
- 验收标准：启动稳定、插件隔离、健康状态准确。
- 风险点：异常插件拖垮全局。
- 验证依赖：离线可测。

26) Menu UX Shell
- 验收标准：统一入口能承载并导航全部业务 feature。
- 风险点：信息架构混乱导致可发现性下降。
- 验证依赖：离线可测 + 在线可达性检查。

27) Extension Options
- 验收标准：配置可读写、默认值回退、提示清晰。
- 风险点：配置 schema 迁移。
- 验证依赖：离线可测。

28) Platform Indicator
- 验收标准：平台信息显示准确，开关生效。
- 风险点：浏览器 API 差异。
- 验证依赖：离线可测。

29) Number Checker
- 验收标准：号码校验结果稳定，可重复。
- 风险点：国际号码规则扩展边界。
- 验证依赖：离线可测。

---

## 建议首项 Feature（仅 1 项）
**Message Broadcast**

理由：
- 业务价值最高（直接影响核心发送场景）；
- legacy UI/流程最完整、可拆成清晰里程碑；
- 完成后可复用发送队列、进度、失败重试组件到 Scheduled/Post/Private/Non-Contact。

## 本阶段结论
- 第0阶段已完成：旧版功能与交互盘点、brand-new 对比、还原顺序与验收标准定义。
- 未改动生产代码，仅新增文档。
