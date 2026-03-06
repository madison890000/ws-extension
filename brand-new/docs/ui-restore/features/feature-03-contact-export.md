# Feature 03 - Contact Export

## 目标
按 legacy Contact Export 行为做 1:1 UI/UX 恢复，提供完整导出闭环：
- 导出类型选择（Selected contacts / Group participants / All contacts / All chats / Unsaved contacts）
- 条件选择（联系人多选、群组多选、仅导出人数）
- 导出格式选择（XLSX / CSV）
- 导出预览（count）
- 实际导出文件 + 状态回显

## 对齐清单
- [x] 导出类型单选（5 种）
- [x] 选定联系人时显示联系人选择区
- [x] 群组参与者时显示群组选择区
- [x] 群组参与者支持 `Export only participant count`
- [x] 导出格式单选（XLSX/CSV）
- [x] `Preview export` 预览导出数量
- [x] `Export contacts` 导出文件下载
- [x] 结果摘要持久化（last summary）

## 实现说明
1. 插件层（`src/plugins/contactExport.ts`）
   - 扩展命令载荷：
     - `exportType`
     - `format`
     - `selectedContactIds`
     - `selectedGroupIds`
     - `exportOnlyCount`
   - `GET_STATUS` 返回 mock 联系人与群组元数据，供 UI 选择器复用
   - `PREVIEW_EXPORT` 返回 count/fieldMapping
   - `EXPORT_CONTACTS` 返回导出内容并写入 `lastSummary`
   - 保留 legacy 兼容入口：如果传入 `contacts[]` 仍可导出

2. Popup UI 层
   - 新增 `src/popup/components/ContactExportPanel.tsx`
   - 集成到 `src/popup/main.tsx`
   - 交互闭环：类型 -> 条件 -> 格式 -> 预览 -> 导出

3. 组件复用
   - 使用已抽取公共壳 `FeaturePanel`，避免重复布局实现

## Mock 策略
- 无真实 WhatsApp 会话时，插件内置本地 mock 联系人/群组数据，确保 UI 还原开发不阻塞。
- 规则示例：
  - `all_chats`：仅导出 `inChatList=true` 数据
  - `unsaved_contacts`：仅导出 `isUnsaved=true` 数据
  - `group_participants + exportOnlyCount`：导出 group->participants 统计 CSV

## 验证步骤
1. 打开扩展 popup，进入 Contact Export 面板
2. 切换 5 种导出类型，观察条件区显隐是否匹配
3. 在 `Selected contacts` 选择联系人后执行 `Preview export`
4. 在 `Group participants` 选择群组并勾选 `Export only participant count` 后执行 `Preview export`
5. 分别以 XLSX/CSV 执行 `Export contacts`，确认浏览器下载触发
6. 执行工程校验：
   - `npm run build`
   - `npm run check:content-injection`
   - `npm run check:bridge-quick`

## 阻塞项
- 真实 WhatsApp 联系人/群组采集与真实文件内容验证需要登录会话并人工抽样确认。
- 标记：`USER_ACTION_REQUIRED`
