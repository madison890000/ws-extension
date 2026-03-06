# Feature 15 - Chatbot Flow Builder

## 目标
按 legacy Chatbot Flow Builder 的最小可用交互闭环做 1:1 还原（当前阶段：离线可验证），覆盖：
- 流程节点创建/编辑（trigger/message/condition/action）
- 节点连接关系维护（from -> to）
- 默认模板恢复（reset template）
- 节点/连线删除后的数据一致性

## 对齐清单
- [x] 插件层提供完整 flow 状态（nodes + edges + updatedAt）
- [x] Popup 提供节点新增、连接新增、删除、重置模板
- [x] 删除节点时自动清理相关连线（避免脏边）
- [x] flow 数据持久化到 chrome.storage.local
- [x] 离线可验证闭环，无需外部服务

## 实现说明

1. 插件层（src/plugins/chatbotFlowBuilder.ts）
   - 新增 chatbot-flow-builder 真正实现，替代 registry 中的 stub。
   - 命令：
     - GET_STATUS
     - RESET_TEMPLATE
     - UPSERT_NODE / DELETE_NODE
     - UPSERT_EDGE / DELETE_EDGE
   - 提供严格归一化与基础约束（节点/连线上限、from/to 节点存在校验、删除节点联动删边）。

2. Popup UI 层（src/popup/components/ChatbotFlowBuilderPanel.tsx）
   - 新增 legacy 风格基础面板：
     - Create node（label + type）
     - Connect nodes（from/to + optional label）
     - Node/Connection 列表与删除操作
     - Reset template
   - 复用 FeaturePanel，保持 Feature 14 之后的一致交互外观。

3. 接入层
   - src/plugins/registry.ts：移除 chatbot-flow-builder stub，接入真实插件。
   - src/popup/main.tsx：接入 ChatbotFlowBuilderPanel。

## Mock 策略
- 数据仅使用 chrome.storage.local。
- 不依赖 WhatsApp 页面上下文，也不依赖第三方 API。

## 验证步骤
1. 打开扩展 popup，进入 Chatbot Flow Builder 面板。
2. 添加一个节点并确认节点列表刷新。
3. 选择 from/to 创建连接并确认连接列表刷新。
4. 删除节点，确认相关连接自动移除。
5. 点击 Reset template 恢复默认流程。
6. 执行工程校验：
   - npm run build
   - npm run check:content-injection
   - npm run check:bridge-quick

## 阻塞项
- Drawflow 可视化画布与 WhatsApp 真正触发链路尚未接入；该阶段先完成离线可验证的数据与交互闭环。
- 标记：USER_ACTION_REQUIRED（如需做真实消息触发联调）。