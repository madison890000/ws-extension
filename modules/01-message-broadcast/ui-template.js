/**
 * 01-message-broadcast - 消息群发模块
 * UI 模板生成器 - 参考 WA Sender 设计风格
 */

(function(window) {
    'use strict';

    /**
     * 生成消息群发对话框的完整 HTML 模板
     * @param {Function} getText - 获取多语言文本的函数
     * @returns {string} HTML 模板字符串
     */
    window.buildMessageBroadcastTemplate = function(getText) {
        if (!getText) {
            getText = window.getMessageBroadcastText || function(key) { return key; };
        }

        return `
<div class="msg-broadcast-modal">
    <!-- ========== 标题栏 ========== -->
    <div class="msg-broadcast-modal-header">
        <div class="msg-broadcast-modal-title">
            <i class="mdi mdi-message-text-outline"></i>
            ${getText('moduleTitle') || '消息群发'}
        </div>
        <div class="msg-broadcast-header-actions">
            <button type="button" class="msg-broadcast-header-btn" id="msgBroadcastMinimizeBtn" title="最小化">
                <i class="mdi mdi-minus"></i>
            </button>
            <button type="button" class="msg-broadcast-header-btn" id="msgBroadcastMaximizeBtn" title="最大化">
                <i class="mdi mdi-checkbox-blank-outline"></i>
            </button>
            <button type="button" class="msg-broadcast-header-btn" id="msgBroadcastCloseBtn" title="关闭">
                <i class="mdi mdi-close"></i>
            </button>
        </div>
    </div>

    <!-- ========== 内容区 ========== -->
    <div class="msg-broadcast-modal-body">
        <div id="msgBroadcastDialog" class="msg-broadcast-content">
            
            <!-- 1. 定时发送开关和日期时间选择器（同一行） -->
            <div class="msg-broadcast-schedule-row">
                <div class="msg-broadcast-schedule-toggle">
                    <div class="toggle-switch" id="msgBroadcastScheduleToggle" data-enabled="false"></div>
                    <span class="toggle-label">${getText('enableScheduledSend') || '启用定时发送'}</span>
                    <span class="badge-new">New!</span>
                    <i class="mdi mdi-information-outline info-icon" title="设置定时发送消息"></i>
                </div>
                <div class="msg-broadcast-schedule-datetime" id="msgBroadcastScheduleDatetimeContainer">
                    <input type="datetime-local" id="msgBroadcastScheduleDatetime" class="form-control">
                </div>
            </div>

            <!-- 2. 已保存消息区域 -->
            <div class="msg-broadcast-saved-messages">
                <div class="msg-broadcast-saved-messages-header" id="msgBroadcastSavedMessagesToggle">
                    <i class="mdi mdi-chevron-down"></i>
                    已保存的消息
                    <span class="badge-count" id="msgBroadcastSavedCount">0</span>
                </div>
                <div class="msg-broadcast-saved-messages-content" id="msgBroadcastSavedMessagesContent">
                    <div id="msgBroadcastSavedList">
                        <!-- 动态生成已保存消息列表 -->
                    </div>
                </div>
            </div>

            <!-- 3. 消息输入区域 -->
            <div class="msg-broadcast-message-section">
                <div class="msg-broadcast-section-title">
                    消息内容
                    <button type="button" class="msg-broadcast-save-btn" id="msgBroadcastSaveMessage">
                        <i class="mdi mdi-content-save"></i> 保存消息
                    </button>
                </div>
                <div class="msg-broadcast-textarea-wrapper">
                    <textarea id="msgBroadcastText" class="msg-broadcast-textarea" 
                        placeholder="${getText('messagePlaceholder') || '在此输入消息内容...'}"></textarea>
                    <button type="button" class="msg-broadcast-emoji-btn" id="msgBroadcastEmojiBtn" title="插入表情">
                        <i class="mdi mdi-emoticon-outline"></i>
                    </button>
                </div>
                
                <!-- 变量插入区域 -->
                <div class="msg-broadcast-insert-row">
                    <span class="msg-broadcast-insert-label">插入变量:</span>
                    <button type="button" class="msg-broadcast-insert-btn" data-variable="%nc">联系人/群组名称</button>
                    <button type="button" class="msg-broadcast-insert-btn" data-variable="%nr">用户真实姓名</button>
                    <i class="mdi mdi-information-outline info-icon" title="变量会在发送时自动替换"></i>
                    <button type="button" class="msg-broadcast-insert-btn orange" id="msgBroadcastCreateVariations" style="margin-left:auto;">
                        <i class="mdi mdi-plus-circle"></i> 创建消息变体
                    </button>
                </div>
            </div>

            <!-- 4. 选项开关区域 -->
            <div class="msg-broadcast-options">
                <!-- 添加媒体 -->
                <div class="msg-broadcast-option-item">
                    <div class="toggle-switch toggle-switch-sm" id="msgBroadcastAddMediaToggle" data-enabled="false"></div>
                    <span class="msg-broadcast-option-label">
                        添加图片/视频 <span class="size-hint">最大64MB</span>，音频 <span class="size-hint">原生</span>，文件 <span class="size-hint">最大100MB</span>，文本，名片
                    </span>
                </div>
                
                <!-- 添加按钮 -->
                <div class="msg-broadcast-option-item">
                    <div class="toggle-switch toggle-switch-sm" id="msgBroadcastAddButtonsToggle" data-enabled="false"></div>
                    <span class="msg-broadcast-option-label">
                        添加按钮 <span class="badge-offline">离线</span>
                        <i class="mdi mdi-information-outline info-icon" title="此功能暂时离线"></i>
                    </span>
                </div>
                
                <!-- 发送聊天机器人流程 -->
                <div class="msg-broadcast-option-item">
                    <div class="toggle-switch toggle-switch-sm" id="msgBroadcastSendFunnelToggle" data-enabled="false"></div>
                    <span class="msg-broadcast-option-label">
                        发送聊天机器人流程
                        <i class="mdi mdi-information-outline info-icon" title="为选定的联系人激活聊天机器人自动回复流程"></i>
                    </span>
                </div>
                
                <!-- 聊天机器人流程选择器（默认隐藏） -->
                <div class="msg-broadcast-funnel-section" id="msgBroadcastFunnelSection" style="display:none;">
                    <div class="msg-broadcast-funnel-selector">
                        <label class="msg-broadcast-funnel-label">
                            <i class="mdi mdi-robot"></i> 选择流程:
                        </label>
                        <select id="msgBroadcastFunnelSelect" class="form-control">
                            <option value="">-- 加载中... --</option>
                        </select>
                        <button type="button" class="msg-broadcast-funnel-refresh" id="msgBroadcastFunnelRefresh" title="刷新流程列表">
                            <i class="mdi mdi-refresh"></i>
                        </button>
                    </div>
                    <div class="msg-broadcast-funnel-info" id="msgBroadcastFunnelInfo">
                        <span class="funnel-node-count">节点数: <strong id="msgBroadcastFunnelNodeCount">0</strong></span>
                        <span class="funnel-status" id="msgBroadcastFunnelStatus">未选择流程</span>
                    </div>
                </div>
                
                <!-- @所有人 -->
                <div class="msg-broadcast-option-item">
                    <div class="toggle-switch toggle-switch-sm" id="msgBroadcastMentionAllToggle" data-enabled="false"></div>
                    <span class="msg-broadcast-option-label">
                        在消息中@所有群成员
                        <span class="badge-new">New!</span>
                        <i class="mdi mdi-information-outline info-icon" title="在群组消息中@所有成员"></i>
                    </span>
                </div>
            </div>

            <!-- 5. 媒体上传区域（默认隐藏） -->
            <div class="msg-broadcast-message-section" id="msgBroadcastMediaSection" style="display:none;">
                <div class="msg-broadcast-section-title">
                    <i class="mdi mdi-attachment"></i> 附件
                </div>
                <div id="msgBroadcastDropzone" class="msg-broadcast-dropzone">
                    <div class="dz-message">
                        <i class="mdi mdi-cloud-upload"></i>
                        <p>拖放文件到这里或点击上传</p>
                    </div>
                </div>
            </div>

            <!-- 6. 发送目标选择区域 - WA Sender 风格：内嵌式输入框 -->
            <div class="msg-broadcast-sendto-section">
                <div class="msg-broadcast-section-title">发送给</div>
                
                <!-- 选项1: 联系人和群组 -->
                <div class="msg-broadcast-sendto-option">
                    <div class="msg-broadcast-radio-row">
                        <input type="radio" id="recipientTypeContacts" name="recipientType" value="contacts" checked>
                        <label for="recipientTypeContacts">
                            联系人和群组
                            <i class="mdi mdi-information-outline info-icon" title="选择联系人和群组"></i>
                        </label>
                    </div>
                    <div class="msg-broadcast-input-panel" id="recipientSelectContacts">
                        <!-- 已保存的联系人列表（可展开/折叠） -->
                        <div class="msg-broadcast-saved-contacts">
                            <div class="msg-broadcast-saved-contacts-header" id="msgBroadcastSavedContactsToggle">
                                <i class="mdi mdi-chevron-right"></i>
                                已保存的列表
                                <span class="badge-count" id="msgBroadcastSavedContactsCount">0</span>
                            </div>
                            <div class="msg-broadcast-saved-contacts-content" id="msgBroadcastSavedContactsContent">
                                <div id="msgBroadcastSavedContactsList">
                                    <!-- 动态生成已保存联系人列表 -->
                                </div>
                            </div>
                        </div>
                        <select id="msgBroadcastContacts" class="selectize-contacts" multiple placeholder="${getText('selectRecipients') || '选择...'}">
                        </select>
                        <!-- 保存列表按钮行（默认隐藏，选择>=2个时显示） -->
                        <div class="msg-broadcast-save-list-row" id="msgBroadcastSaveListRow" style="display:none;">
                            <button type="button" class="msg-broadcast-save-list-btn" id="msgBroadcastSaveListBtn">
                                <i class="mdi mdi-content-save"></i> 保存列表
                            </button>
                            <button type="button" class="msg-broadcast-clear-list-btn" id="msgBroadcastClearListBtn">
                                <i class="mdi mdi-close-circle"></i> 清空
                            </button>
                        </div>
                    </div>
                </div>
                
                <!-- 选项2: 粘贴号码 -->
                <div class="msg-broadcast-sendto-option">
                    <div class="msg-broadcast-radio-row">
                        <input type="radio" id="recipientTypePaste" name="recipientType" value="paste">
                        <label for="recipientTypePaste">
                            粘贴电话号码
                            <span class="badge-new">New!</span>
                        </label>
                    </div>
                    <div class="msg-broadcast-input-panel" id="recipientSelectPaste" style="display:none;">
                        <div class="msg-broadcast-country-code-row">
                            <label class="msg-broadcast-checkbox-label">
                                <input type="checkbox" id="msgBroadcastAddCountryCode">
                                自动添加国家代码 (+86)
                            </label>
                        </div>
                        <textarea id="msgBroadcastPasteNumbers" class="msg-broadcast-paste-textarea" 
                            placeholder="粘贴电话号码，每行一个..."></textarea>
                        <div class="msg-broadcast-total-count">总计: <span id="msgBroadcastPasteCount">0</span></div>
                    </div>
                </div>
                
                <!-- 选项3: Excel文件 -->
                <div class="msg-broadcast-sendto-option">
                    <div class="msg-broadcast-radio-row">
                        <input type="radio" id="recipientTypeExcel" name="recipientType" value="excel">
                        <label for="recipientTypeExcel">
                            Excel 文件 (*.XLSX) 或 (*.CSV)
                            <i class="mdi mdi-information-outline info-icon" title="上传Excel或CSV文件"></i>
                        </label>
                        <button type="button" id="downloadExcelTemplateBtn" class="msg-broadcast-template-btn" title="下载模板">
                            <i class="mdi mdi-download"></i> 下载模板
                        </button>
                    </div>
                    <div class="msg-broadcast-input-panel" id="recipientSelectExcel" style="display:none;">
                        <div class="msg-broadcast-file-row">
                            <input type="text" id="msgBroadcastExcelFileName" class="msg-broadcast-file-name" placeholder="选择文件..." readonly>
                            <label for="msgBroadcastExcelFile" class="msg-broadcast-browse-btn">浏览</label>
                            <input type="file" id="msgBroadcastExcelFile" class="msg-broadcast-file-input-hidden" accept=".xlsx,.xls,.csv">
                        </div>
                        <div class="msg-broadcast-country-code-row">
                            <label class="msg-broadcast-checkbox-label">
                                <input type="checkbox" id="msgBroadcastExcelAddCountryCode">
                                自动添加国家代码 (+86)
                            </label>
                        </div>
                        <div id="msgBroadcastExcelPreview" class="msg-broadcast-excel-preview"></div>
                    </div>
                </div>
                
                <!-- 选项4: 群组成员私发 -->
                <div class="msg-broadcast-sendto-option">
                    <div class="msg-broadcast-radio-row">
                        <input type="radio" id="recipientTypeGroupMembers" name="recipientType" value="groupMembers">
                        <label for="recipientTypeGroupMembers">私发给群组所有成员</label>
                    </div>
                    <div class="msg-broadcast-input-panel" id="recipientSelectGroupMembers" style="display:none;">
                        <select id="msgBroadcastGroups" class="selectize-groups" multiple placeholder="选择群组...">
                        </select>
                    </div>
                </div>
                
                <!-- 选项5: 所有联系人 -->
                <div class="msg-broadcast-sendto-option">
                    <div class="msg-broadcast-radio-row">
                        <input type="radio" id="recipientTypeAllContacts" name="recipientType" value="allContacts">
                        <label for="recipientTypeAllContacts">所有联系人</label>
                    </div>
                    <div class="msg-broadcast-input-panel" id="recipientSelectAllContacts" style="display:none;">
                        <div class="msg-broadcast-exclude-section">
                            <label class="msg-broadcast-exclude-label">排除:</label>
                            <select id="msgBroadcastExcludeContacts" class="selectize-contacts" multiple placeholder="选择要排除的联系人...">
                            </select>
                        </div>
                    </div>
                </div>
                
                <!-- 选项6: 所有群组 -->
                <div class="msg-broadcast-sendto-option">
                    <div class="msg-broadcast-radio-row">
                        <input type="radio" id="recipientTypeAllGroups" name="recipientType" value="allGroups">
                        <label for="recipientTypeAllGroups">所有群组</label>
                    </div>
                    <div class="msg-broadcast-input-panel" id="recipientSelectAllGroups" style="display:none;">
                        <div class="msg-broadcast-exclude-section">
                            <label class="msg-broadcast-exclude-label">排除:</label>
                            <select id="msgBroadcastExcludeGroups" class="selectize-groups" multiple placeholder="选择要排除的群组...">
                            </select>
                        </div>
                    </div>
                </div>
                
                <!-- 选项7: 所有群组和联系人 -->
                <div class="msg-broadcast-sendto-option">
                    <div class="msg-broadcast-radio-row">
                        <input type="radio" id="recipientTypeAll" name="recipientType" value="all">
                        <label for="recipientTypeAll">所有群组和联系人</label>
                    </div>
                </div>
            </div>

            <!-- 7. 发送间隔滑块 -->
            <div class="msg-broadcast-delay-section">
                <div class="msg-broadcast-section-title">
                    每条消息发送间隔时间
                    <i class="mdi mdi-information-outline info-icon" title="设置每条消息之间的等待时间，避免被封号"></i>
                </div>
                <div class="msg-broadcast-delay-slider-wrapper">
                    <input type="text" id="msgBroadcastDelaySlider" class="msg-broadcast-delay-slider">
                </div>
            </div>

        </div>

        <!-- ========== 发送进度区域（初始隐藏） ========== -->
        <div id="msgBroadcastProgress" class="msg-broadcast-progress-section">
            <div class="msg-broadcast-progress-bar">
                <div id="msgBroadcastProgressBar" class="msg-broadcast-progress-bar-inner" style="width:0%">0%</div>
            </div>
            <div class="msg-broadcast-progress-status" id="msgBroadcastStatusText">发送中...</div>
            <p style="color:#54656f;margin-bottom:16px;">
                发送到: (<strong id="msgBroadcastCurrent">0</strong> / <strong id="msgBroadcastTotal">0</strong>)
            </p>
            <div class="msg-broadcast-progress-stats">
                <div class="msg-broadcast-progress-stat">
                    <div class="msg-broadcast-progress-stat-value success" id="msgBroadcastSuccess">0</div>
                    <div class="msg-broadcast-progress-stat-label">成功</div>
                </div>
                <div class="msg-broadcast-progress-stat">
                    <div class="msg-broadcast-progress-stat-value failed" id="msgBroadcastFailed">0</div>
                    <div class="msg-broadcast-progress-stat-label">失败</div>
                </div>
                <div class="msg-broadcast-progress-stat">
                    <div class="msg-broadcast-progress-stat-value remaining" id="msgBroadcastRemaining">0</div>
                    <div class="msg-broadcast-progress-stat-label">剩余</div>
                </div>
            </div>
            <div class="msg-broadcast-progress-actions">
                <button type="button" class="msg-broadcast-btn msg-broadcast-btn-primary" id="msgBroadcastPause">
                    <i class="mdi mdi-pause-circle"></i> 暂停
                </button>
                <button type="button" class="msg-broadcast-btn msg-broadcast-btn-danger" id="msgBroadcastStop">
                    <i class="mdi mdi-close-circle"></i> 停止
                </button>
            </div>
        </div>
    </div>

    <!-- ========== 底部操作栏 ========== -->
    <div class="msg-broadcast-modal-footer">
        <div class="msg-broadcast-footer-left">
            <div class="msg-broadcast-user-info">
                <i class="mdi mdi-account-circle"></i>
                <div class="user-details">
                    <span class="user-name" id="msgBroadcastUserName">加载中...</span>
                    <span class="user-phone" id="msgBroadcastUserPhone"></span>
                </div>
            </div>
        </div>
        <div class="msg-broadcast-footer-right">
            <button type="button" class="msg-broadcast-btn msg-broadcast-btn-primary" id="msgBroadcastSendBtn">
                发送
            </button>
            <button type="button" class="msg-broadcast-btn msg-broadcast-btn-secondary" id="msgBroadcastCancelBtn">
                关闭
            </button>
        </div>
    </div>
</div>
`;
    };

    /**
     * 生成已保存消息项的 HTML
     * @param {Object} message - 消息对象 {id, name, content}
     * @returns {string} HTML 字符串
     */
    window.buildSavedMessageItem = function(message) {
        return `
<div class="msg-broadcast-saved-item" data-id="${message.id}" data-content="${encodeURIComponent(message.content)}">
    <i class="mdi mdi-message-text"></i>
    <span class="msg-name">${message.name}</span>
    <i class="mdi mdi-delete delete-btn" title="删除"></i>
</div>
`;
    };

    /**
     * 生成进度统计的 HTML
     * @param {Object} stats - 统计数据 {success, failed, remaining, total, current}
     * @returns {string} HTML 字符串
     */
    window.buildProgressStats = function(stats) {
        const percent = stats.total > 0 ? Math.round((stats.current / stats.total) * 100) : 0;
        return {
            percent: percent,
            success: stats.success || 0,
            failed: stats.failed || 0,
            remaining: stats.remaining || 0,
            current: stats.current || 0,
            total: stats.total || 0
        };
    };

})(window);
