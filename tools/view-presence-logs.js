/**
 * 联系人上线通知 - 日志查看器
 * 
 * 使用方法：
 * 1. 打开 WhatsApp Web
 * 2. 打开控制台
 * 3. 复制粘贴这段代码并运行
 */

(function() {
    'use strict';
    
    console.log('='.repeat(80));
    console.log('📋 联系人上线通知 - 日志查看器');
    console.log('='.repeat(80));
    
    // 检查管理器
    if (!window.WUPE_ContactOnlineNotify) {
        console.error('❌ window.WUPE_ContactOnlineNotify 不存在');
        return;
    }
    
    const manager = window.WUPE_ContactOnlineNotify;
    
    // 创建日志查看器 UI
    const createLogViewer = () => {
        // 移除旧的查看器
        const oldViewer = document.getElementById('presence-log-viewer');
        if (oldViewer) oldViewer.remove();
        
        const viewer = document.createElement('div');
        viewer.id = 'presence-log-viewer';
        viewer.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 90%;
            max-width: 1000px;
            height: 80%;
            background: white;
            border-radius: 12px;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
            z-index: 999999;
            display: flex;
            flex-direction: column;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        `;
        
        // 头部
        const header = document.createElement('div');
        header.style.cssText = `
            padding: 20px;
            background: linear-gradient(135deg, #00a884 0%, #008069 100%);
            color: white;
            border-radius: 12px 12px 0 0;
            display: flex;
            justify-content: space-between;
            align-items: center;
        `;
        
        const title = document.createElement('div');
        title.style.cssText = 'font-size: 18px; font-weight: bold;';
        title.textContent = '📋 Presence 状态变更日志';
        
        const closeBtn = document.createElement('button');
        closeBtn.textContent = '✕';
        closeBtn.style.cssText = `
            background: rgba(255, 255, 255, 0.2);
            border: none;
            color: white;
            width: 32px;
            height: 32px;
            border-radius: 50%;
            cursor: pointer;
            font-size: 20px;
            transition: background 0.2s;
        `;
        closeBtn.onmouseover = () => closeBtn.style.background = 'rgba(255, 255, 255, 0.3)';
        closeBtn.onmouseout = () => closeBtn.style.background = 'rgba(255, 255, 255, 0.2)';
        closeBtn.onclick = () => viewer.remove();
        
        header.appendChild(title);
        header.appendChild(closeBtn);
        
        // 工具栏
        const toolbar = document.createElement('div');
        toolbar.style.cssText = `
            padding: 12px 20px;
            background: #f5f5f5;
            border-bottom: 1px solid #ddd;
            display: flex;
            gap: 8px;
            align-items: center;
        `;
        
        const createButton = (text, onclick) => {
            const btn = document.createElement('button');
            btn.textContent = text;
            btn.style.cssText = `
                padding: 6px 12px;
                background: white;
                border: 1px solid #ddd;
                border-radius: 6px;
                cursor: pointer;
                font-size: 13px;
                transition: all 0.2s;
            `;
            btn.onmouseover = () => {
                btn.style.background = '#00a884';
                btn.style.color = 'white';
                btn.style.borderColor = '#00a884';
            };
            btn.onmouseout = () => {
                btn.style.background = 'white';
                btn.style.color = 'black';
                btn.style.borderColor = '#ddd';
            };
            btn.onclick = onclick;
            return btn;
        };
        
        toolbar.appendChild(createButton('🔄 刷新', updateLogList));
        toolbar.appendChild(createButton('📊 统计', () => {
            const stats = manager.showLogStats();
            alert(
                `日志统计：\n\n` +
                `总记录数: ${stats.totalLogs}\n` +
                `上线事件: ${stats.onlineEvents}\n` +
                `下线事件: ${stats.offlineEvents}\n` +
                `唯一联系人: ${stats.uniqueContacts}\n\n` +
                `事件类型分布:\n${JSON.stringify(stats.eventTypes, null, 2)}`
            );
        }));
        toolbar.appendChild(createButton('📤 导出', () => manager.exportLogs()));
        toolbar.appendChild(createButton('🗑️ 清除', () => {
            if (confirm('确定要清除所有日志吗？')) {
                manager.clearLogs();
                updateLogList();
            }
        }));
        
        const info = document.createElement('div');
        info.style.cssText = 'margin-left: auto; font-size: 13px; color: #666;';
        info.id = 'log-info';
        toolbar.appendChild(info);
        
        // 日志列表容器
        const logContainer = document.createElement('div');
        logContainer.id = 'log-container';
        logContainer.style.cssText = `
            flex: 1;
            overflow-y: auto;
            padding: 20px;
        `;
        
        // 组装
        viewer.appendChild(header);
        viewer.appendChild(toolbar);
        viewer.appendChild(logContainer);
        document.body.appendChild(viewer);
        
        // 初始加载日志
        updateLogList();
        
        // 自动刷新
        const autoRefresh = setInterval(() => {
            if (!document.getElementById('presence-log-viewer')) {
                clearInterval(autoRefresh);
                return;
            }
            updateLogList();
        }, 5000);
    };
    
    // 更新日志列表
    const updateLogList = () => {
        const container = document.getElementById('log-container');
        const info = document.getElementById('log-info');
        
        if (!container || !info) return;
        
        const logs = manager.getLogs();
        
        info.textContent = `共 ${logs.length} 条记录`;
        
        if (logs.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #999;">
                    <div style="font-size: 48px; margin-bottom: 16px;">📭</div>
                    <div>暂无日志记录</div>
                    <div style="font-size: 12px; margin-top: 8px;">等待联系人状态变化...</div>
                </div>
            `;
            return;
        }
        
        container.innerHTML = '';
        
        logs.forEach((log, index) => {
            const logItem = document.createElement('div');
            logItem.style.cssText = `
                background: ${log.newState ? '#e8f5e9' : '#ffebee'};
                border-left: 4px solid ${log.newState ? '#4caf50' : '#f44336'};
                padding: 12px 16px;
                margin-bottom: 12px;
                border-radius: 6px;
                font-size: 13px;
                transition: transform 0.2s;
            `;
            
            logItem.onmouseover = () => logItem.style.transform = 'translateX(4px)';
            logItem.onmouseout = () => logItem.style.transform = 'translateX(0)';
            
            const stateIcon = log.newState ? '🟢' : '🔴';
            const stateText = log.newState ? '上线' : '下线';
            const stateChange = log.oldState === log.newState ? '保持' : 
                               (log.oldState ? '离线 → 在线' : '在线 → 离线');
            
            logItem.innerHTML = `
                <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <div style="font-weight: bold; color: #333;">
                        ${stateIcon} ${log.contactName}
                    </div>
                    <div style="color: #666; font-size: 12px;">
                        ${log.time}
                    </div>
                </div>
                <div style="color: #666; font-size: 12px; margin-bottom: 4px;">
                    ID: ${log.contactId}
                </div>
                <div style="display: flex; gap: 16px; font-size: 12px;">
                    <div>
                        <span style="color: #999;">事件:</span>
                        <span style="color: #333; font-weight: 500;">${log.eventType}</span>
                    </div>
                    <div>
                        <span style="color: #999;">状态:</span>
                        <span style="color: #333; font-weight: 500;">${stateChange}</span>
                    </div>
                    ${log.details.chatstate ? `
                        <div>
                            <span style="color: #999;">chatstate:</span>
                            <span style="color: #333; font-weight: 500;">${log.details.chatstate}</span>
                        </div>
                    ` : ''}
                </div>
                ${log.details.source ? `
                    <div style="margin-top: 4px; font-size: 11px; color: #999;">
                        来源: ${log.details.source}
                    </div>
                ` : ''}
            `;
            
            // 点击展开详细信息
            logItem.onclick = () => {
                console.log('📋 日志详情:', log);
                alert(
                    `日志详情：\n\n` +
                    `联系人: ${log.contactName}\n` +
                    `ID: ${log.contactId}\n` +
                    `时间: ${log.time}\n` +
                    `事件类型: ${log.eventType}\n` +
                    `状态变化: ${log.oldState ? '在线' : '离线'} → ${log.newState ? '在线' : '离线'}\n\n` +
                    `详细信息:\n${JSON.stringify(log.details, null, 2)}`
                );
            };
            
            container.appendChild(logItem);
        });
    };
    
    // 创建查看器
    createLogViewer();
    
    console.log('✅ 日志查看器已打开');
    console.log('\n💡 提示：');
    console.log('  - 点击日志条目查看详细信息');
    console.log('  - 每 5 秒自动刷新');
    console.log('  - 可以导出日志为 JSON 文件');
    
    // 暴露到全局
    window.viewPresenceLogs = createLogViewer;
    
    console.log('\n💡 可用命令：');
    console.log('  - window.viewPresenceLogs() - 重新打开查看器');
    console.log('  - window.WUPE_ContactOnlineNotify.getLogs() - 获取日志数组');
    console.log('  - window.WUPE_ContactOnlineNotify.showLogStats() - 显示统计');
    console.log('  - window.WUPE_ContactOnlineNotify.exportLogs() - 导出日志');
    console.log('  - window.WUPE_ContactOnlineNotify.clearLogs() - 清除日志');
    
})();
