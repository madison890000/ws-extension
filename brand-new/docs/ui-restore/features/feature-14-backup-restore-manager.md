# Feature 14 - Backup Restore Manager

## 目标
按 legacy Backup Manager 行为做 1:1 UI/UX 还原（当前阶段：离线可验证闭环），覆盖：
- 导出全部设置（Export all settings）
- 导入 JSON 备份（Import all settings）
- 文件格式校验、版本兼容校验
- 恢复失败自动回滚（rollback）
- 备份列表管理（导出文件、恢复、删除）

## 对齐清单
- [x] Export / Import 双卡片操作区（与 legacy 流程一致）
- [x] 文件选择与文件信息展示
- [x] 导入前 JSON 结构校验（支持 envelope 或直传 backup）
- [x] 版本兼容校验（major 版本一致）
- [x] 恢复失败回滚到导入前快照
- [x] 备份记录列表（restore/delete/export file）
- [x] 本地 mock 闭环，无需真实远端依赖

## 实现说明

1. 插件层（`src/plugins/backupRestoreManager.ts`）
   - 扩展 `GET_STATUS` 返回 `backups` 列表，便于 UI 一次性渲染。
   - 新增 `IMPORT_BACKUP` 命令：
     - 解析导入载荷并做 schema 归一化。
     - 进行版本兼容校验（major 相同）。
     - 支持 `restoreAfterImport`（默认 true）。
     - 恢复失败时执行 rollback，确保不污染当前配置。
   - 强化 `RESTORE_BACKUP`：
     - 加入版本兼容校验。
     - 加入失败回滚保护。
   - 继续复用已有公共归一化函数（`normalize*`），避免重复实现。

2. Popup UI 层
   - 新增组件：`src/popup/components/BackupRestoreManagerPanel.tsx`
   - 接入：`src/popup/main.tsx`
   - 交互流：
     - Export all settings：创建快照备份记录。
     - Export file：将备份记录打包为 JSON 下载（envelope: `whatsup-plus-backup`）。
     - Import all settings：选择 JSON -> 校验 -> 导入 -> 可选立即恢复。
     - 列表管理：restore / delete。

3. 复用与抽取
   - 复用公共容器 `FeaturePanel`，保持 Feature 01~13 统一交互风格。
   - 复用插件层已有快照采集与存储逻辑，不重复造轮子。

## Mock 策略
- 数据来源全部本地 `chrome.storage.local`。
- 无真实服务依赖；可离线完成创建备份、导出 JSON、导入恢复、删除备份全流程。

## 验证步骤
1. 打开扩展 popup，进入 `Backup Restore Manager` 面板。
2. 点击 `Export all settings` 创建备份。
3. 点击某条记录 `Export file` 导出 JSON。
4. 重新导入该 JSON，勾选 `Restore immediately after import`。
5. 验证导入成功、列表刷新、并可执行 restore/delete。
6. 执行工程校验：
   - `npm run build`
   - `npm run check:content-injection`
   - `npm run check:bridge-quick`

## 阻塞项
- 涉及真实 WhatsApp 页面状态的端到端恢复效果需要人工在线验证。
- 标记：`USER_ACTION_REQUIRED`
