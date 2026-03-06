# Feature 07 - Multimedia Tools

## 目标
按 legacy Multimedia Tools 行为做 1:1 UI/UX 还原（当前阶段：离线可验证闭环），覆盖：
- 多媒体文件选择与预览入口
- 图片/视频压缩参数配置（mock）
- 多媒体任务创建与队列管理
- 任务状态追踪（pending/completed/failed）
- 失败任务重试
- 结果预览与任务清理

## 对齐清单
- [x] 文件上传入口（支持多选）
- [x] 本地预览链接（image/video/audio）
- [x] 任务 prompt 配置
- [x] 压缩开关 + 质量滑杆
- [x] 创建任务并落盘（storage）
- [x] 队列统计（total/pending/completed/failed）
- [x] 任务列表（类型、文件大小、更新时间）
- [x] 失败任务重试
- [x] 单任务删除
- [x] 结果预览链接

## 实现说明
1. 插件层（`src/plugins/multimediaTools.ts`）
   - 扩展任务模型字段：
     - `sourceName` / `sourceSize` / `sourceMimeType`
     - `compression.enabled` / `compression.quality`
   - 扩展媒体类型：`image/sticker/audio/video/document`
   - 命令增强：
     - `GET_STATUS` 返回 `tasks + summary`
     - `CREATE_MEDIA_TASK` 支持源文件与压缩参数
     - `RETRY_MEDIA_TASK` 基于失败任务快速重建任务
     - `DELETE_MEDIA_TASK` 删除任务
   - 保留 deterministic mock settle 机制：
     - `pending` 在固定时间窗后自动结算为 `completed/failed`

2. Popup UI 层
   - 新增组件：`src/popup/components/MultimediaToolsPanel.tsx`
   - 接入：`src/popup/main.tsx`
   - 交互闭环：
     - 选文件 -> 看预览与信息 -> 配压缩参数 -> 创建任务 -> 跟踪状态 -> 失败重试 -> 结果预览/删除

3. 复用与抽取
   - 复用公共壳组件 `FeaturePanel`，保持与 Feature 01~06 一致的布局风格与结构，避免重复实现。

## Mock 策略
- 无真实媒体处理后端时，任务结果采用 deterministic mock URL：
  - `simulated://image|video|audio|sticker|document/...`
- 失败规则：payload 信号包含 `fail` / `[fail]` 时进入失败态。
- 文件预览使用本地 `URL.createObjectURL`，不依赖外部服务。

## 验证步骤
1. 打开扩展 popup，进入 `Multimedia Tools` 面板。
2. 选择多媒体文件（image/video/audio/document 任意组合）。
3. 调整 `Enable compression` 与 `Quality`，点击 `Create tasks`。
4. 点击 `Refresh status`，确认任务从 pending 进入 completed/failed。
5. 点击 `Retry failed`，确认失败任务可重建。
6. 点击 `Result preview` 与 `Delete`，确认预览/清理闭环可用。
7. 执行工程校验：
   - `npm run build`
   - `npm run check:content-injection`
   - `npm run check:bridge-quick`

## 阻塞项
- 真实 WhatsApp Web 媒体上传、压缩后发送、远端转码能力验证需在线会话与人工操作。
- 标记：`USER_ACTION_REQUIRED`
