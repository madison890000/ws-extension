# Feature 12 - Voice Cloning

## 目标
按 legacy Voice Cloning 行为做 1:1 UI/UX 还原（当前阶段：离线可验证闭环），覆盖：
- 创建音色（名称 + 语种 + 样本数）
- 训练状态反馈（training/ready/failed）
- 克隆任务创建与状态反馈（pending/completed/failed）
- 列表管理（删除音色、删除任务）

## 对齐清单
- [x] 创建音色入口（Create voice clone）
- [x] 样本数约束与校验（3-10）
- [x] 音色训练状态展示（training/ready/failed）
- [x] 仅允许 ready 音色发起克隆任务
- [x] 克隆任务列表与状态反馈
- [x] 音色/任务删除管理
- [x] 本地 mock 失败注入（`[fail]`）

## 实现说明
1. 插件层（`src/plugins/voiceCloning.ts`）
   - 扩展 `VoiceProfile` 数据模型，新增 `status` 与 `updatedAt`，补齐 legacy 中“训练中/可用/失败”状态感知。
   - 保持并增强 deterministic mock：
     - 新建音色初始为 `training`，延时结算为 `ready` 或 `failed`。
     - 名称包含 `[fail]` 时训练失败。
   - 克隆任务保持异步结算：`pending -> completed/failed`。
     - 文本包含 `[fail]` 或 ` fail ` 时任务失败。
   - 新增命令：
     - `DELETE_CLONE_TASK`（任务列表管理）
   - 强化约束：
     - `CREATE_VOICE_PROFILE` 的 `sampleCount` 需在 3-10。
     - `CLONE_TEXT` 仅允许 `ready` 音色执行。

2. Popup UI 层
   - 新增组件：`src/popup/components/VoiceCloningPanel.tsx`
   - 接入：`src/popup/main.tsx`
   - 交互流：
     - Create voice clone（name/language/sampleCount）
     - Refresh status（查看训练状态变化）
     - 选择 ready 音色创建 clone task
     - 列表删除（profile/task）

3. 复用与抽取
   - 复用公共壳组件 `FeaturePanel`，保持 Feature 01~11 一致布局和交互密度，避免重复实现容器层。

## Mock 策略
- 完全本地 mock，不依赖真实 TTS/克隆服务，不阻塞 UI 还原。
- 失败注入规则：
  - 音色名含 `[fail]` => training 结算为 failed。
  - 任务文本含 `[fail]` 或 ` fail ` => task 结算为 failed。
- 任务产物使用 `simulated://voice/...` 预览 URI。

## 验证步骤
1. 打开扩展 popup，进入 `Voice Cloning` 面板。
2. 创建音色（样本数 3-10）。
3. 点击 `Refresh status` 观察 `training -> ready/failed`。
4. 使用 ready 音色创建克隆任务。
5. 点击 `Refresh status` 观察 `pending -> completed/failed`。
6. 验证音色删除会联动删除关联任务。
7. 执行工程校验：
   - `npm run build`
   - `npm run check:content-injection`
   - `npm run check:bridge-quick`

## 阻塞项
- 真实音频上传、真实声纹训练、真实语音合成播放依赖外部服务与凭证，需人工联调验证。
- 标记：`USER_ACTION_REQUIRED`
