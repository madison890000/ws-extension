# Feature 01 - Message Broadcast

## 目标
按 legacy Message Broadcast 行为做 1:1 UI/UX 恢复，提供可完成闭环的发送面板：
- 手动收件人输入
- 文件导入收件人
- 模板消息编辑
- 附件上传（本地 mock）
- 队列预览/发送
- 进度展示
- 失败重试
- 结果导出

## 对齐清单
- [x] 手动输入收件人（多行/逗号/分号/Tab）
- [x] 文件导入收件人（.txt/.csv）
- [x] 去重+号码归一化（沿用插件逻辑）
- [x] 模板消息输入并传入执行负载
- [x] 附件上传入口（mock 文件名列表，避免阻塞）
- [x] 发送前预览队列（Preview）
- [x] 执行发送（Execute）
- [x] 显示总量/发送成功/失败/进度条
- [x] 失败重试（仅重试 failed 号码）
- [x] 导出结果 CSV

## 实现说明
1. 插件层（`src/plugins/messageBroadcast.ts`）
   - 扩展 payload：支持 `message`、`attachments`
   - 扩展 task 结构：记录 message 与 attachments
   - 新增 `GET_STATUS` 返回 `lastTasks`
   - 新增 `RETRY_FAILED` 命令，从上次任务中提取失败号码并重新执行

2. Popup UI 层
   - 新增组件 `src/popup/components/MessageBroadcastPanel.tsx`
   - 接入到 `src/popup/main.tsx`
   - 形成 legacy 风格的“输入→导入→发送→进度→重试→导出”闭环

3. 可维护性
   - Message Broadcast UI 逻辑独立为组件，不污染 popup 主文件
   - 插件层继续作为发送状态机与存储边界，UI 仅负责交互与渲染

## Mock 策略
- 真实 WhatsApp 发送在当前阶段不强依赖，采用 deterministic mock：
  - 号码以 `0000` 结尾时模拟失败，其余为 sent
- 附件仅记录文件名（mock），不进行真实上传
- 以上策略确保功能开发、联调、回归不被真实环境阻塞

## 验证步骤
1. 打开扩展 popup，进入 Message Broadcast 面板
2. 输入号码（至少一个，建议包含一个 `...0000` 以验证失败流）
3. 点击 `Preview queue` 验证队列生成
4. 点击 `Send broadcast` 验证 sent/failed 与进度条
5. 点击 `Retry failed` 验证失败重试
6. 点击 `Export result CSV` 验证导出
7. 执行工程校验：
   - `npm run build`
   - `npm run check:content-injection`
   - `npm run check:bridge-quick`

## 阻塞项
- 真实 WhatsApp 网页会话发送验证需要人工登录并在目标环境执行。
- 标记：`USER_ACTION_REQUIRED`