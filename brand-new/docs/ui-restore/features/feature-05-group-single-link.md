# Feature 05 - Group Single Link

## 目标
按 legacy Group Single Link 行为做 1:1 UI/UX 还原（当前阶段：离线可验证闭环），覆盖：
- 创建单链接（标题/描述/分配策略/群组映射）
- 编辑单链接
- 启用/禁用单链接
- 撤销（删除）单链接
- 群组映射可视化（成员占比、优先级）

## 对齐清单
- [x] 单链接创建表单（title/description/strategy/max members）
- [x] 目标群组多选映射
- [x] 单链接列表展示（URL、映射群数、点击/加入统计占位）
- [x] 编辑已有单链接（回填并更新）
- [x] 启用/禁用状态切换
- [x] 撤销/删除单链接
- [x] URL 一键复制
- [x] 群组映射可视化（映射列表 + 负载条）

## 实现说明
1. 插件层（`src/plugins/groupSingleLink.ts`）
   - 在保留已有兼容命令（`GENERATE_LINK/GET_LINK/REVOKE_LINK`）的前提下，新增面向 legacy UI 的命令：
     - `GET_STATUS`（返回 links + stats + mockGroups）
     - `LIST_LINKS`
     - `CREATE_LINK`
     - `UPDATE_LINK`
     - `GET_LINK_DETAILS`
     - `DELETE_LINK`
     - `TOGGLE_LINK`
   - 新增存储：`plugin:group-single-link:items`，用于保存完整单链接配置（策略、映射群组、状态、统计字段）。
   - 内置 deterministic mock 群组数据，确保无真实会话时可离线开发与验证。

2. Popup UI 层
   - 新增组件：`src/popup/components/GroupSingleLinkPanel.tsx`
   - 接入：`src/popup/main.tsx`
   - 复用公共组件：`FeaturePanel`（保持与前序 feature 一致的面板结构和样式）。

3. 交互闭环
   - create/update/delete/toggle 全量通过 runtime plugin command 完成。
   - `View mapping` 提供映射可视化（优先级 + 负载百分比条）。

## Mock 策略
- 无真实 WhatsApp 群数据时，使用本地 mock 群组：Auckland / Wellington / Christchurch。
- 统计字段（clicks/joins）保留占位并可持久化，不依赖在线后端。
- 通过 mock 保障 UI 恢复主线不被账号/网络阻塞。

## 验证步骤
1. 打开扩展 popup，进入 `Group Single Link` 面板。
2. 填写标题、选择策略、选择至少一个群组，点击 `Create link`。
3. 在列表执行：`Edit`、`Enable/Disable`、`Revoke/Delete`。
4. 点击 `View mapping` 验证映射可视化。
5. 点击 `Copy URL` 验证复制行为。
6. 执行工程校验：
   - `npm run build`
   - `npm run check:content-injection`
   - `npm run check:bridge-quick`

## 阻塞项
- 真实 WhatsApp 群组抓取、邀请链接有效性、真实点击/入群统计需要在线会话与人工验证。
- 标记：`USER_ACTION_REQUIRED`
