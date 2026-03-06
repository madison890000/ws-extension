# Feature 04 - Group Management Tools

## 目标
按 legacy Group Management Tools 行为做 1:1 UI/UX 恢复，聚焦三条可验收主线：
- 群链接抓取（按已选群组批量生成/采集）
- 群链接配置保存、编辑、删除
- 群成员批量工具（批量加人/移人）+ 批次日志

## 对齐清单
- [x] 群链接配置区：名称、群组多选、链接文本区、开关项、最大人数
- [x] `Capture group links`：按所选群组批量抓取邀请链接（mock deterministic）
- [x] 群链接配置 CRUD：保存、编辑回填、删除
- [x] 群成员工具页签：成员输入、批量加人、批量移人
- [x] 批量操作“弹窗式”确认区（内嵌 modal block）
- [x] 批量执行日志（最近 12 条）
- [x] 面板统计：群数量、成员总数、最近更新时间

## 实现说明
1. 插件层（`src/plugins/groupManagementTools.ts`）
   - 保留原有群组/成员命令：
     - `GET_STATUS` / `LIST_GROUPS`
     - `UPSERT_GROUP` / `DELETE_GROUP`
     - `ADD_MEMBERS` / `REMOVE_MEMBERS`
   - 新增命令（对齐 legacy 的群链接与批处理体验）：
     - `CAPTURE_GROUP_LINKS`：根据 groupIds 生成 deterministic 邀请链接
     - `UPSERT_LINK_TOOL`：保存或更新群链接工具配置
     - `DELETE_LINK_TOOL`：删除群链接工具配置
     - `RUN_MEMBER_BATCH`：跨多群批量加人/移人，回写批次日志
   - 新增本地存储：
     - `plugin:group-management-tools:link-tools`
     - `plugin:group-management-tools:batch-logs`
   - `init` 阶段自动注入 mock 群组数据，确保离线可走完整闭环。

2. Popup UI 层
   - 新增组件：`src/popup/components/GroupManagementToolsPanel.tsx`
   - 集成入口：`src/popup/main.tsx`
   - 使用已存在公共壳组件 `FeaturePanel`，复用布局与风格，避免重复实现。

3. 交互还原策略（legacy -> brand-new）
   - legacy 多 tab 工具箱映射为 popup 内双页签：
     - `Group links`
     - `Member tools`
   - legacy 批处理操作确认体验映射为内嵌 modal block（不阻塞 popup 结构）。

## Mock 策略
- 群组与成员数据：插件初始化时写入本地 mock 群组。
- 群链接抓取：按 groupId 生成 deterministic invite link。
- 批处理执行：仅本地状态变更 + 日志记录，不依赖真实 WA 会话。

## 验证步骤
1. 打开扩展 popup，进入 `Group Management Tools` 面板
2. 在 `Group links`：
   - 选择多个群组，点击 `Capture group links`
   - 填写配置后点击 `Save profile`
   - 对已保存记录执行 `Edit` 和 `Delete`
3. 在 `Member tools`：
   - 输入成员列表（多行或逗号）
   - 点击 `Batch add members` 或 `Batch remove members`
   - 在弹窗中勾选目标群组并执行 `Run batch`
   - 检查 batch log 是否新增
4. 执行工程校验：
   - `npm run build`
   - `npm run check:content-injection`
   - `npm run check:bridge-quick`

## 阻塞项
- 真实 WhatsApp 群权限、邀请链接抓取、成员增删实操验证需在线登录并人工确认。
- 标记：`USER_ACTION_REQUIRED`
