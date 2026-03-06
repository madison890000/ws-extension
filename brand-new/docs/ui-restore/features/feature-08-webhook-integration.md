# Feature 08 - Webhook Integration

## 目标
按 legacy Webhook Integration 行为做 1:1 UI/UX 还原（当前阶段：离线可验证闭环），覆盖：
- Incoming / Outgoing 双配置页签
- Webhook 配置新增、启停、删除
- Webhook 测试（test hook）
- 日志列表、状态过滤、导出、清空
- Settings 配置（retry / retryAttempts / timeout / SSL / headers）

## 对齐清单
- [x] Incoming tab（新增 webhook、列表、启停、测试、删除）
- [x] Outgoing tab（新增 webhook、列表、启停、测试、删除）
- [x] Logs tab（状态过滤、刷新、导出 CSV、清空）
- [x] Settings tab（重试策略、超时、SSL、Headers JSON）
- [x] Mock 事件触发（Emit mock incoming event）
- [x] 统计摘要（total / success / failed / pending）

## 实现说明
1. 插件层（`src/plugins/webhookIntegration.ts`）
   - 从单 endpoint + events 扩展为 legacy 对齐模型：
     - `incoming[]`
     - `outgoing[]`
     - `settings`
     - `logs[]`
   - 新增命令：
     - `LIST_WEBHOOKS`
     - `UPSERT_WEBHOOK`
     - `DELETE_WEBHOOK`
     - `TOGGLE_WEBHOOK`
     - `TEST_WEBHOOK`
     - `SET_SETTINGS`
     - `LIST_LOGS`
     - `CLEAR_LOGS`
   - 保留兼容命令：
     - `GET_STATUS`
     - `SET_ENDPOINT`
     - `EMIT_EVENT`
     - `LIST_EVENTS`
     - `CLEAR_EVENTS`
   - 本地 deterministic mock 交付规则：
     - endpoint/token 包含 `fail|error|invalid` 时测试失败
     - 重试开启时写入 `retrying` / `failed` 日志链路

2. Popup UI 层
   - 新增组件：`src/popup/components/WebhookIntegrationPanel.tsx`
   - 集成入口：`src/popup/main.tsx`
   - 复用公共壳：`FeaturePanel`

3. 复用与抽取
   - 沿用 Feature 01~07 的 `FeaturePanel` 与统一 popup 风格
   - 不引入新 UI 依赖，保持现有实现一致性

## Mock 策略
- 无真实外部 webhook 服务时，通过插件内置 deterministic 规则完成离线交付。
- `Emit mock incoming event` 触发模拟投递并进入日志区。
- 所有配置、日志、统计均落本地 storage，不阻塞开发/回归。

## 验证步骤
1. 打开扩展 popup，进入 `Webhook Integration` 面板。
2. 在 `incoming`：新增 webhook，执行 Test，切换 active，删除条目。
3. 在 `outgoing`：新增 webhook，执行 Test，切换 active，删除条目。
4. 点击 `Emit mock incoming event`，切到 `logs` 观察新增日志。
5. 在 `logs` 执行过滤、`Export CSV`、`Clear logs`。
6. 在 `settings` 修改参数并保存。
7. 执行工程校验：
   - `npm run build`
   - `npm run check:content-injection`
   - `npm run check:bridge-quick`

## 阻塞项
- 真实第三方 endpoint 联调、真实网络重试行为、真实 WhatsApp 消息监听触发需要在线环境与人工验证。
- 标记：`USER_ACTION_REQUIRED`
