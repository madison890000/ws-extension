# Feature 09 - Extension Options

## 目标
按 legacy Extension Options 行为做 1:1 UI/UX 还原（当前阶段：离线可验证闭环），覆盖：
- 4-tab 结构：Privacy / Messages / Theme / Advanced
- 隐私开关项回填与持久化
- 消息设置项回填与持久化
- 主题设置（light/dark + auto switch）
- 语言、运行时参数、配置导入导出
- 保存 / 重置 / 重载反馈

## 对齐清单
- [x] legacy 风格头部与 tab 导航
- [x] Privacy 面板核心开关（10 项）
- [x] Messages 面板核心开关（2 项）
- [x] Theme 面板（主题 + 自动切换）
- [x] Advanced 面板（语言、时区、runtime 开关、导入导出）
- [x] 插件层 schema 升级并兼容旧版扁平字段
- [x] Content monitor 内联摘要兼容新 schema

## 实现说明
1. 插件层（`src/plugins/extensionOptions.ts`）
   - 将设置结构扩展为 legacy 对齐模型：
     - `privacy`
     - `messages`
     - `theme`
     - `language`
     - `runtime`
   - 兼容旧版扁平存储字段（`language/timezone/autoStart/debugMode`）自动迁移到新结构。
   - `GET_STATUS` 新增 `summary` 返回，便于监控 UI 展示。

2. Options UI 层（`src/options/main.tsx`）
   - 重构为 tab 式页面，按 legacy 信息架构组织设置项。
   - 抽取复用组件 `ToggleRow`，统一 toggle 行 UI，避免重复实现。
   - 支持本地 JSON 导出/导入（导入后先本地回填，点击 Save 持久化）。

3. Content monitor 适配（`src/content/App.tsx`）
   - 更新 `ExtensionOptionsSettings` 类型为新结构。
   - 扩展 inline 摘要展示（language / autoStart / debugMode / theme）。

## Mock 策略
- 无真实 WhatsApp 在线环境时，全部配置读写走 `chrome.storage.local` 本地持久化。
- 导入导出使用本地 JSON 文件，不依赖远端服务。

## 验证步骤
1. 打开扩展 Options 页面。
2. 在 Privacy/Messages/Theme/Advanced 各 tab 修改字段。
3. 点击 `Save` 后刷新页面，确认配置回填。
4. 点击 `Reset`，确认恢复默认值。
5. 执行 `Export Config`，再 `Import Config`，确认可回填并可再次保存。
6. 执行工程校验：
   - `npm run build`
   - `npm run check:content-injection`
   - `npm run check:bridge-quick`

## 阻塞项
- 无强依赖真实 WA 会话的阻塞项。
- 标记：`USER_ACTION_REQUIRED: NO`