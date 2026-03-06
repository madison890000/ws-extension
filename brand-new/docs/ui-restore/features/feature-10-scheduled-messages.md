# Feature 10 - Scheduled Messages

## 目标
按 legacy Scheduled Messages 行为做 1:1 UI/UX 还原（当前阶段：离线可验证闭环），覆盖：
- 新建定时任务（目标、消息、时间、时区）
- 周期任务（once / daily / weekly / monthly）
- 任务编辑、取消、删除
- 立即触发（Trigger now）
- 任务状态追踪（pending / completed / failed / canceled）
- 执行日志可追溯

## 对齐清单
- [x] 定时任务表单（target/message/datetime/timezone）
- [x] 周期选择（once/daily/weekly/monthly）
- [x] 新建任务
- [x] 编辑任务并回填
- [x] 取消未完成任务
- [x] 删除任务
- [x] 立即触发任务
- [x] 状态汇总（total/pending/completed/failed/canceled）
- [x] 最近执行日志（latest 10）
- [x] deterministic mock 发送与失败规则

## 实现说明
1. 插件层（`src/plugins/scheduledMessages.ts`）
   - 扩展任务模型，新增字段：
     - `recurrence`
     - `timezone`
     - `lastRunStatus`
     - `runCount`
     - `lastError`
   - 新增日志存储：`plugin:scheduled-messages:logs`
   - 新增命令：
     - `UPDATE_SCHEDULE`
     - `DELETE_SCHEDULE`
   - 增强命令返回：
     - `GET_STATUS` 返回 `tasks + logs + summary`
     - `LIST_SCHEDULES` 返回 `tasks + logs + summary`
   - 增强定时结算：
     - 一次性任务到点后进入 `completed/failed`
     - 周期任务到点后自动推进到下次时间，保持 `pending`

2. Popup UI 层
   - 新增组件：`src/popup/components/ScheduledMessagesPanel.tsx`
   - 集成入口：`src/popup/main.tsx`
   - 复用公共壳组件：`FeaturePanel`

3. 交互闭环
   - create / edit / cancel / trigger / delete 全量通过 plugin command 完成
   - 列表直接展示状态、下次执行时间、运行次数、最后错误
   - 日志区展示最近 10 条执行记录

## Mock 策略
- 无真实 WhatsApp 会话时，使用 deterministic mock，不阻塞 UI 还原：
  - 目标号码以 `0000` 结尾 -> mock 失败
  - 消息包含 `[fail]` 或 `[error]` -> mock 失败
  - 其他场景 -> mock 成功
- 触发来源：
  - 到点自动 tick
  - 用户点击 `Trigger now`

## 验证步骤
1. 打开扩展 popup，进入 `Scheduled Messages` 面板。
2. 创建一次性任务（建议目标带 `0000` 验证失败分支）。
3. 创建周期任务（daily/weekly/monthly 任意），确认列表显示 next run。
4. 对任务执行 `Edit`、`Trigger now`、`Cancel`、`Delete`。
5. 观察汇总计数与 run logs 是否联动更新。
6. 执行工程校验：
   - `npm run build`
   - `npm run check:content-injection`
   - `npm run check:bridge-quick`

## 阻塞项
- 真实 WhatsApp 在线会话下“准点触发 + 实际发送成功率 + 时区/系统休眠影响”验证需要人工操作。
- 标记：`USER_ACTION_REQUIRED`
