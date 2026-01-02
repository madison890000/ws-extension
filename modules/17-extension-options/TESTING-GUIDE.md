# WhatsUp+ 选项功能测试指南

## 功能列表及测试方法

### 1. 全屏模式 (Full Screen Mode)
**作用**: 将 WhatsApp Web 界面扩展到全屏，隐藏浏览器边框
**测试方法**:
1. 开启选项
2. 检查 `#app` 元素是否有 `position: fixed; width: 100vw; height: 100vh` 样式
3. 界面应该占满整个浏览器窗口

### 2. 恢复已删除消息 (Restore Deleted Messages)
**作用**: 拦截消息撤回，保存并显示被删除的消息内容
**测试方法**:
1. 开启选项
2. 让对方发送一条消息，然后撤回
3. 检查控制台是否有 "📝 已保存被删除的消息" 日志
4. 撤回消息处应显示绿色边框的恢复内容

### 3. 未读消息置顶 (Keep Unread on Top)
**作用**: 将未读私聊（排除群组）保持在聊天列表顶部，并添加绿色边框高亮
**测试方法**:
1. 开启选项
2. 确保有未读私聊消息
3. 检查未读聊天是否有 `border-left: 3px solid #00a884` 样式
4. 未读聊天应该排在列表前面

### 4. 状态下载 (Status Download)
**作用**: 在查看状态时添加下载按钮，允许保存图片/视频
**测试方法**:
1. 开启选项
2. 查看他人的状态
3. 检查是否出现 📥 下载按钮
4. 点击下载按钮应能保存媒体文件

### 5. 无限制删除 (Unlimited Delete)
**作用**: 移除消息删除的时间限制，允许删除任何时间的消息
**测试方法**:
1. 开启选项
2. 尝试删除超过1小时前发送的消息
3. 应该能够成功删除
4. 检查控制台是否有 "🗑️ 无限制删除消息已启用" 日志

### 6. 消息添加姓名 (Add Name to Message)
**作用**: 在发送的消息开头自动添加用户名
**测试方法**:
1. 开启选项
2. 发送一条消息
3. 消息应该以 "用户名: " 开头
4. 检查控制台是否有 "👤 消息添加姓名已启用" 日志

### 7. 自动拒绝来电 (Auto Reject Calls)
**作用**: 自动拒绝所有来电
**测试方法**:
1. 开启选项
2. 让他人呼叫你
3. 来电应该在1秒内自动被拒绝
4. 检查控制台是否有 "Auto-rejected incoming call" 日志

### 8. 无限固定对话 (Unlimited Pins)
**作用**: 移除固定对话数量限制（默认3个）
**测试方法**:
1. 开启选项
2. 尝试固定超过3个对话
3. 应该能够成功固定
4. 检查控制台是否有 "📌 无限固定对话已启用" 日志

### 9. 增加视频限制 (Increase Video Limit)
**作用**: 将视频上传限制从16MB增加到100MB
**测试方法**:
1. 开启选项
2. 尝试上传一个50MB的视频
3. 应该能够成功上传
4. 检查控制台是否有 "📁 文件大小限制已增加到 100MB" 日志

### 10. 增加分享限制 (Increase Sharing Limit)
**作用**: 将消息转发限制从5个增加到50个联系人
**测试方法**:
1. 开启选项
2. 选择一条消息进行转发
3. 应该能够选择超过5个联系人
4. 检查控制台是否有 "📤 消息分享限制已增加到 50" 日志

### 11. 禁用聊天过滤器 (Disable Chat Filters)
**作用**: 隐藏聊天列表顶部的过滤标签
**测试方法**:
1. 开启选项
2. 聊天列表顶部的过滤标签应该消失
3. 检查是否有 `#whatsup-disable-filters` 样式元素

### 12. 大图链接预览 (Large Link Preview)
**作用**: 放大链接预览图片
**测试方法**:
1. 开启选项
2. 发送一个带有预览图的链接
3. 预览图应该比默认大小更大（最大300px高度）
4. 检查是否有 `#whatsup-large-preview` 样式元素

### 13. 快捷消息保持打开 (Keep Quick Messages Open)
**作用**: 保持快捷回复面板始终可见
**测试方法**:
1. 开启选项
2. 快捷消息面板应该始终显示
3. 检查是否有 `#whatsup-quick-messages` 样式元素

### 14. 禁用自动推送 (Disable Auto Push)
**作用**: 禁用浏览器推送通知
**测试方法**:
1. 开启选项
2. 应该不再收到浏览器推送通知
3. 检查控制台是否有 "🔕 已阻止通知" 日志

### 15. 联系人上线通知 (Contact Online Notify)
**作用**: 当联系人上线时显示通知
**测试方法**:
1. 开启选项
2. 等待联系人上线
3. 应该收到浏览器通知或控制台日志 "🟢 xxx 已上线"

## 调试命令

在浏览器控制台中运行以下命令进行调试：

```javascript
// 检查功能管理器状态
window.WUPE_FeatureManager

// 检查已启用的功能
window.WUPE_FeatureManager.features

// 检查被删除的消息
window.WUPE_DeletedMessages

// 检查 localStorage 设置
Object.keys(localStorage).filter(k => k.includes('restore') || k.includes('unlimited') || k.includes('keep'))

// 手动触发设置变更
window.dispatchEvent(new CustomEvent('WUPE_SETTING_CHANGE', {
    detail: { key: 'unlimitedDelete', value: true }
}));
```

## 常见问题

### 功能不生效
1. 确保 `injected-features.js` 已正确加载（检查控制台是否有 "✅ WhatsUp+ 功能管理器已初始化" 日志）
2. 确保 `window.Store` 对象可用
3. 刷新页面后重试

### Store 对象不可用
某些功能依赖 WhatsApp Web 的内部 Store 对象，如果 WhatsApp 更新了代码结构，可能需要更新选择器。
