# Feature 02 - Automation Rules

## 目标
按 legacy Automation Rules 行为做 1:1 UI/UX 恢复，提供完整闭环：
- 规则新增/编辑/删除
- 规则启用/禁用
- 触发条件（trigger）和动作（action）配置
- 执行状态与统计可视化
- 运行日志可查看/清空

## 对齐清单
- [x] 规则 CRUD（Create/Update/Delete）
- [x] 单条规则启停切换
- [x] 规则表单回填编辑
- [x] 全局统计（matched/executed/failed）
- [x] 每条规则统计
- [x] 执行日志时间线
- [x] mock 触发执行（离线不阻塞）
- [x] 清空执行日志

## 实现说明
1. 插件层（`src/plugins/automationRules.ts`）
   - 保留原有规则存储与命令：`GET_STATUS` / `LIST_RULES` / `UPSERT_RULE` / `DELETE_RULE` / `TOGGLE_RULE`
   - 新增运行日志与统计存储：
     - `plugin:automation-rules:run-logs`
     - `plugin:automation-rules:stats`
   - 新增命令：
     - `TRIGGER_RULE`（mock 触发单条规则执行）
     - `CLEAR_RUN_LOGS`（清空日志）
   - `GET_STATUS/LIST_RULES` 统一返回：`rules + runLogs + stats + total/enabled/lastUpdatedAt`

2. Popup UI 层
   - 新增组件：`src/popup/components/AutomationRulesPanel.tsx`
   - 集成到：`src/popup/main.tsx`
   - 形成 legacy 对齐交互流：规则配置 → 规则管理 → 触发模拟 → 日志与统计

3. 公共组件复用
   - 抽取 `src/popup/components/FeaturePanel.tsx`
   - `MessageBroadcastPanel` 与 `AutomationRulesPanel` 共用统一面板壳，避免重复布局实现

## Mock 策略
- 无真实 WhatsApp 消息流时，通过 `TRIGGER_RULE` 执行本地模拟触发，不阻塞 UI 还原开发。
- 失败模拟规则：
  - `forceFail=true` 或 message/action 包含 `fail` 时记为 `failed`
  - 其他场景记为 `executed`

## 验证步骤
1. 打开扩展 popup，进入 Automation Rules 面板
2. 创建规则（name/trigger/action）
3. 执行 Edit / Enable-Disable / Delete 验证 CRUD 闭环
4. 选择规则并执行 `Run selected rule`，观察 run logs 与 stats 变化
5. 点击 `Clear run logs` 验证日志清空
6. 执行工程校验：
   - `npm run build`
   - `npm run check:content-injection`
   - `npm run check:bridge-quick`

## 阻塞项
- 真实 WhatsApp 消息监听与自动动作联动验证需真实会话与人工操作。
- 标记：`USER_ACTION_REQUIRED`