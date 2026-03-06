# Feature 06 - Analytics Dashboard

## 目标
按 legacy Analytics Dashboard 行为做 1:1 UI/UX 还原（当前阶段：离线可验证闭环），覆盖：
- 核心统计卡片（今日发送 / Excel / 私聊 / 定时）
- 时间周期切换（7d / 15d / 1m）
- 每日发送趋势可视化
- 总览统计（总量 + 消息类型拆分）
- 目标类型分布（联系人/非联系人/群组）
- 最近发送列表
- 导出报告（CSV）
- 同步反馈状态（sync now + 状态回显）

## 对齐清单
- [x] 统计卡片区（4 张）
- [x] 周期切换按钮（7d / 15d / 1m）
- [x] 趋势图（轻量柱状）
- [x] Overview 区块（total/text/image/video/audio/link）
- [x] Target types 可视化
- [x] Recent sends 表格
- [x] `Refresh metrics`
- [x] `Sync now` + 最近同步状态
- [x] `Export CSV` 下载

## 实现说明
1. 插件层（`src/plugins/analyticsDashboard.ts`）
   - 保留兼容命令：`GET_STATUS` / `REFRESH_METRICS` / `GET_HISTORY`
   - 新增命令：
     - `SYNC_NOW`：本地 mock 同步并返回同步状态
     - `EXPORT_REPORT`：导出当前周期 CSV
   - 扩展 `GET_STATUS`/`REFRESH_METRICS` 返回 `dashboard` 结构：
     - cards / overview / byMethod / byType / byTarget / dailySeries / recentSends / sync
   - 通过历史 snapshot 生成 deterministic mock 分析数据（无真实 WA 数据时不阻塞）
   - 新增存储：`plugin:analytics-dashboard:sync-status`

2. Popup UI 层
   - 新增组件：`src/popup/components/AnalyticsDashboardPanel.tsx`
   - 接入：`src/popup/main.tsx`
   - 复用公共壳：`FeaturePanel`

3. 复用与抽取
   - 复用现有 `FeaturePanel` 作为统一容器
   - 图表采用轻量内建渲染（避免引入新依赖），与现有 feature 面板风格保持一致

## Mock 策略
- 真实消息统计缺失时，从 runtime snapshot 历史生成 deterministic 聚合数（保持稳定可回归）。
- 最近发送列表使用本地 deterministic mock 记录。
- 同步行为 `SYNC_NOW` 为本地 mock，不依赖真实后端。

## 验证步骤
1. 打开扩展 popup，进入 `Analytics Dashboard` 面板。
2. 点击 `Refresh metrics`，确认 summary 与图表刷新。
3. 切换 `7d / 15d / 1m`，确认趋势与数据区联动。
4. 点击 `Sync now`，确认同步状态与时间更新。
5. 点击 `Export CSV`，确认浏览器下载触发。
6. 执行工程校验：
   - `npm run build`
   - `npm run check:content-injection`
   - `npm run check:bridge-quick`

## 阻塞项
- 真实 WhatsApp 发送日志口径对齐（与 legacy 实际线上统计一致性）需登录会话并人工抽样验证。
- 标记：`USER_ACTION_REQUIRED`
