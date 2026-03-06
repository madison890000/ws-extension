# Feature 11 - Post Status

## 目标
按 legacy Post Status 行为做 1:1 UI/UX 还原（当前阶段：离线可验证闭环），覆盖：
- Send now（文本/媒体状态）
- Scheduled（定时+重复）
- Group mentions（本地 mock）
- Activities（活动日志）
- Analytics（类型/可见性/近7天趋势）

## 对齐清单
- [x] Send now：文本/媒体两种发布模式
- [x] Visibility 选择（contacts/public/private）
- [x] 媒体状态 mock 上传（文件名列表）
- [x] 群组 @ 提及（mock group 勾选）
- [x] 定时发布（once/daily/weekly/monthly）
- [x] 定时列表管理（trigger now/cancel/delete）
- [x] 活动日志（created/scheduled/published/failed/canceled/deleted/triggered）
- [x] Analytics 视图（by type/by visibility/recent 7-day）
- [x] 与现有 runtime 监控摘要兼容（GET_STATUS 仍返回 total/published/failed/lastPublishedAt）

## 实现说明
1. 插件层（`src/plugins/postStatus.ts`）
   - 将原先仅“即时发布+列表+删除”的最小实现，扩展为 legacy 对齐数据模型：
     - `StatusPost`：新增 `type/mediaNames/mentions/scheduledAt/recurrence/runCount/lastError`
     - `PostStatusActivity`：活动日志
   - 新增命令：
     - `CREATE_SCHEDULED_STATUS`
     - `TRIGGER_SCHEDULED_NOW`
     - `CANCEL_SCHEDULED_STATUS`
     - `CLEAR_ACTIVITIES`
     - `REFRESH_ANALYTICS`
   - 保留兼容命令：
     - `GET_STATUS`
     - `CREATE_STATUS_POST`
     - `LIST_STATUS_POSTS`
     - `DELETE_STATUS_POST`
   - 增加 scheduled 自动结算逻辑：`GET_STATUS` 时会对到点任务做 deterministic 执行。

2. Popup UI 层
   - 新增组件：`src/popup/components/PostStatusPanel.tsx`
   - 接入：`src/popup/main.tsx`
   - 结构还原为四个子视图（tabs）：
     - Send now
     - Scheduled
     - Activities
     - Analytics

3. 复用与抽取
   - 复用公共壳组件 `FeaturePanel`，保持 Feature 01~10 一致布局风格，避免重复实现。

## Mock 策略
- 无真实 WA 会话时采用 deterministic 本地 mock：
  - 文本包含 `fail/#fail` -> 发布失败
  - 媒体文件名包含 `fail` -> 发布失败
  - 勾选 `Simulate failure` -> 强制失败
- 群组提及采用插件提供的 `mockGroups` 数据，不依赖在线群组抓取。
- Analytics 基于本地 posts 聚合，不依赖远端分析服务。

## 验证步骤
1. 打开扩展 popup，进入 `Post Status` 面板。
2. 在 `Send now` 创建文本状态与媒体状态（媒体文件名用 mock）。
3. 选择 `Schedule`，创建 once/daily/weekly/monthly 定时任务。
4. 在 `Scheduled` 执行 `Trigger now` / `Cancel` / `Delete`。
5. 在 `Activities` 验证活动日志并执行 `Clear activities`。
6. 在 `Analytics` 验证类型、可见性、7天趋势统计。
7. 执行工程校验：
   - `npm run build`
   - `npm run check:content-injection`
   - `npm run check:bridge-quick`

## 阻塞项
- 真实 WhatsApp 状态发送（文本/媒体）、真实群组提及、真实状态观看/互动统计需在线账号和人工验证。
- 标记：`USER_ACTION_REQUIRED`
