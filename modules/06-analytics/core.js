/**
 * WhatsUp+ Analytics Core Module
 * 数据分析与统计核心功能 - 混合模式（本地聚合 + 可选云端同步）
 * 
 * 架构设计：
 * - 本地聚合统计（Map存储，极快查询）
 * - 可选云端同步（批量发送，不阻塞）
 * - 降级处理（云端不可用时仅用本地）
 */

class AnalyticsCore {
    constructor() {
        // ⭐ 聚合统计存储 (Map: statKey → count)
        this.aggregatedStats = new Map();
        
        // ⭐ 待同步队列 (Map: statKey → count)
        this.pendingStats = new Map();
        
        // 配置
        this.storageKey = 'analytics_aggregated';
        this.queueKey = 'analytics_pending_queue';
        this.isInitialized = false;
        this.charts = {};
        
        // ⭐ 云端同步配置
        this.cloudSyncEnabled = false;      // 默认关闭云端同步
        this.syncInterval = 60000;          // 60秒同步一次
        this.syncTimer = null;
        this.maxRetries = 3;
        this.backendAvailable = true;
        this.fallbackMode = false;
        
        // 缓存统计结果
        this.statsCache = null;
        this.statsCacheTime = 0;
        this.cacheDuration = 5000;  // 缓存5秒
        
        // 绑定方法到实例
        this.init = this.init.bind(this);
        this.show = this.show.bind(this);
        this.hide = this.hide.bind(this);
        this.recordMessage = this.recordMessage.bind(this);
        this.getStats = this.getStats.bind(this);
        this.exportData = this.exportData.bind(this);
        this.enableCloudSync = this.enableCloudSync.bind(this);
    }

    /**
     * 初始化分析模块 - 混合模式
     */
    async init() {
        try {
            console.log('📊 初始化 Analytics Core (混合模式)...');
            
            // 从本地加载聚合统计数据
            this.loadFromLocalStorage();
            
            // 从存储加载待同步队列
            this.loadQueueFromStorage();
            
            // 启动定时同步（如果启用）
            this.startSyncTimer();
            
            // 定期检查后端健康（如果启用云端同步）
            this.startHealthCheck();
            
            this.isInitialized = true;
            console.log('✅ Analytics Core 初始化完成');
            console.log(`  - 本地统计维度: ${this.aggregatedStats.size}`);
            console.log(`  - 待同步维度: ${this.pendingStats.size}`);
            console.log(`  - 云端同步: ${this.cloudSyncEnabled ? '已启用' : '已禁用'}`);
            
            return this;
        } catch (error) {
            console.error('❌ Analytics Core 初始化失败:', error);
            throw error;
        }
    }

    // =====================================================
    // 本地存储管理
    // =====================================================
    
    /**
     * 从 localStorage 加载聚合统计
     */
    loadFromLocalStorage() {
        try {
            const data = localStorage.getItem(this.storageKey);
            if (data) {
                const parsed = JSON.parse(data);
                this.aggregatedStats = new Map(Object.entries(parsed));
                console.log(`📥 已加载 ${this.aggregatedStats.size} 个统计维度`);
            }
        } catch (error) {
            console.error('加载本地数据失败:', error);
            this.aggregatedStats = new Map();
        }
    }
    
    /**
     * 保存聚合统计到 localStorage
     */
    saveToLocalStorage() {
        try {
            const data = {};
            this.aggregatedStats.forEach((count, key) => {
                data[key] = count;
            });
            localStorage.setItem(this.storageKey, JSON.stringify(data));
        } catch (error) {
            console.error('保存本地数据失败:', error);
        }
    }
    
    /**
     * 从存储加载待同步队列
     */
    loadQueueFromStorage() {
        try {
            const data = localStorage.getItem(this.queueKey);
            if (data) {
                const parsed = JSON.parse(data);
                this.pendingStats = new Map(Object.entries(parsed));
                console.log(`📥 已加载 ${this.pendingStats.size} 个待同步维度`);
                // 清除存储
                localStorage.removeItem(this.queueKey);
            }
        } catch (error) {
            console.error('加载同步队列失败:', error);
            this.pendingStats = new Map();
        }
    }
    
    /**
     * 保存待同步队列到存储
     */
    saveQueueToStorage() {
        try {
            const data = {};
            this.pendingStats.forEach((count, key) => {
                data[key] = count;
            });
            localStorage.setItem(this.queueKey, JSON.stringify(data));
            console.log(`💾 已保存 ${this.pendingStats.size} 个待同步维度`);
        } catch (error) {
            console.error('保存同步队列失败:', error);
        }
    }

    // =====================================================
    // 数据记录（核心方法）
    // =====================================================
    
    /**
     * 记录消息发送 - 混合模式
     */
    recordMessage(messageData) {
        try {
            // 1. 确定统计维度
            const statKey = this.getStatKey(messageData);
            const key = JSON.stringify(statKey);
            
            // 2. 本地聚合统计（立即执行，<5ms）
            this.incrementLocalStat(key);
            
            // 3. 加入同步队列（如果启用云端同步且不在降级模式）
            if (this.cloudSyncEnabled && !this.fallbackMode) {
                this.addToPendingQueue(key);
            }
            
            // 4. 清除缓存（强制下次重新计算）
            this.statsCache = null;
            
            return true;
        } catch (error) {
            console.error('❌ 记录消息失败:', error);
            return false;
        }
    }
    
    /**
     * 获取统计键（维度组合）
     */
    getStatKey(messageData) {
        const today = new Date().toISOString().split('T')[0];
        const targetType = this.getTargetType(messageData.to);
        
        return {
            stat_date: today,
            msg_type: messageData.type || 'texto',
            send_method: messageData.method || 'selecionados',
            target_type: targetType
        };
    }
    
    /**
     * 判断目标类型
     */
    getTargetType(recipient) {
        if (recipient.includes('@g.us')) {
            return 'groups';
        }
        
        try {
            const contact = window.WUPE?.wa?.getContact?.(recipient);
            if (contact && contact.isMyContact) {
                return 'contacts';
            }
        } catch (error) {}
        
        return 'non_contacts';
    }
    
    /**
     * 本地聚合统计（立即执行）
     */
    incrementLocalStat(key) {
        const current = this.aggregatedStats.get(key) || 0;
        this.aggregatedStats.set(key, current + 1);
        this.saveToLocalStorage();
    }
    
    /**
     * 添加到待同步队列
     */
    addToPendingQueue(key) {
        const current = this.pendingStats.get(key) || 0;
        this.pendingStats.set(key, current + 1);
    }
    
    /**
     * 获取统计数据（从本地聚合计算，极快）
     */
    getStats() {
        // 检查缓存
        const now = Date.now();
        if (this.statsCache && (now - this.statsCacheTime) < this.cacheDuration) {
            return { ...this.statsCache };
        }
        
        // 从聚合数据计算统计
        const stats = {
            totalSent: 0,
            sentToday: 0,
            sentThisWeek: 0,
            sentThisMonth: 0,
            byType: {
                texto: 0,
                image: 0,
                video: 0,
                audio: 0,
                document: 0,
                link: 0
            },
            byMethod: {
                selecionados: 0,
                excel: 0,
                participantes: 0,
                'todos-contatos': 0,
                'todos-grupos': 0,
                etiquetas: 0,
                colados: 0,
                msg_rapida: 0,
                msg_salva_chatbot: 0,
                bulk_send: 0  // 批量发送（通用）
            },
            byTarget: {
                contacts: 0,
                non_contacts: 0,
                groups: 0
            }
        };
        
        const today = new Date().toISOString().split('T')[0];
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const weekAgoStr = weekAgo.toISOString().split('T')[0];
        const monthAgo = new Date();
        monthAgo.setDate(monthAgo.getDate() - 30);
        const monthAgoStr = monthAgo.toISOString().split('T')[0];
        
        // 遍历聚合数据（Map，极快）
        this.aggregatedStats.forEach((count, key) => {
            const statKey = JSON.parse(key);
            
            // 总计
            stats.totalSent += count;
            
            // 今日
            if (statKey.stat_date === today) {
                stats.sentToday += count;
            }
            
            // 本周
            if (statKey.stat_date >= weekAgoStr) {
                stats.sentThisWeek += count;
            }
            
            // 本月
            if (statKey.stat_date >= monthAgoStr) {
                stats.sentThisMonth += count;
            }
            
            // 按类型统计（确保有默认值）
            const msgType = statKey.msg_type || 'texto';
            stats.byType[msgType] = (stats.byType[msgType] || 0) + count;
            
            // 按发送方式统计（确保有默认值）
            const sendMethod = statKey.send_method || 'selecionados';
            stats.byMethod[sendMethod] = (stats.byMethod[sendMethod] || 0) + count;
            
            // 按目标类型统计（确保有默认值）
            const targetType = statKey.target_type || 'contacts';
            stats.byTarget[targetType] = (stats.byTarget[targetType] || 0) + count;
        });
        
        // 缓存结果
        this.statsCache = stats;
        this.statsCacheTime = now;
        
        return { ...stats };
    }

    /**
     * 获取消息数据（按日期分组，用于图表）
     */
    getMessages(limit = null) {
        // 从聚合数据生成日期分组数据
        const dateGroups = {};
        
        this.aggregatedStats.forEach((count, key) => {
            const statKey = JSON.parse(key);
            const date = statKey.stat_date;
            
            if (!dateGroups[date]) {
                dateGroups[date] = {
                    date: date,
                    data: new Date(date).getTime(), // 添加时间戳
                    totalCount: 0,
                    para: 'aggregated',  // 聚合数据标记
                    msg_tipo: 'aggregated',
                    disparo_tipo: 'aggregated',
                    agendado: 0,
                    byType: {},
                    byMethod: {}
                };
            }
            
            dateGroups[date].totalCount += count;
            dateGroups[date].byType[statKey.msg_type || 'texto'] = 
                (dateGroups[date].byType[statKey.msg_type || 'texto'] || 0) + count;
            dateGroups[date].byMethod[statKey.send_method || 'selecionados'] = 
                (dateGroups[date].byMethod[statKey.send_method || 'selecionados'] || 0) + count;
        });
        
        // 转换为数组并按日期排序
        const messages = Object.values(dateGroups).sort((a, b) => 
            new Date(b.date) - new Date(a.date)
        );
        
        return limit ? messages.slice(0, limit) : messages;
    }

    /**
     * 按日期分组数据（用于图表）
     */
    groupByDate(messages, days = 7) {
        const groups = {};
        const now = new Date();

        // 创建日期范围
        for (let i = 0; i < days; i++) {
            const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
            const dateKey = date.toISOString().split('T')[0];
            groups[dateKey] = { count: 0, data: [] };
        }

        // 从聚合数据填充
        this.aggregatedStats.forEach((count, key) => {
            const statKey = JSON.parse(key);
            if (groups[statKey.stat_date]) {
                groups[statKey.stat_date].count += count;
                groups[statKey.stat_date].data.push({
                    type: statKey.msg_type,
                    method: statKey.send_method,
                    count: count
                });
            }
        });

        return groups;
    }

    /**
     * 计算增长率
     */
    calculateGrowthRate(current, previous) {
        if (previous === 0) return current > 0 ? 100 : 0;
        return ((current - previous) / previous * 100);
    }

    /**
     * 导出数据为Excel - 聚合统计版
     */
    exportData() {
        try {
            if (typeof XLSX === 'undefined') {
                console.error('XLSX library not available');
                return;
            }

            // 从聚合数据生成导出格式
            const exportData = [];
            let index = 1;
            
            this.aggregatedStats.forEach((count, key) => {
                const statKey = JSON.parse(key);
                exportData.push({
                    '#': index++,
                    '日期': statKey.stat_date,
                    '消息类型': statKey.msg_type,
                    '发送方式': statKey.send_method,
                    '目标类型': statKey.target_type,
                    '发送数量': count
                });
            });

            // 按日期排序
            exportData.sort((a, b) => new Date(b['日期']) - new Date(a['日期']));
            
            // 重新编号
            exportData.forEach((row, idx) => {
                row['#'] = idx + 1;
            });

            const ws = XLSX.utils.json_to_sheet(exportData);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Analytics_Report');
            
            // 添加统计摘要表
            const stats = this.getStats();
            const summaryData = [
                { '统计项': '总发送量', '数值': stats.totalSent },
                { '统计项': '今日发送', '数值': stats.sentToday },
                { '统计项': '本周发送', '数值': stats.sentThisWeek },
                { '统计项': '本月发送', '数值': stats.sentThisMonth },
                { '统计项': '', '数值': '' },
                { '统计项': '=== 按类型 ===', '数值': '' },
                ...Object.entries(stats.byType).map(([type, count]) => ({
                    '统计项': type,
                    '数值': count
                })),
                { '统计项': '', '数值': '' },
                { '统计项': '=== 按发送方式 ===', '数值': '' },
                ...Object.entries(stats.byMethod).map(([method, count]) => ({
                    '统计项': method,
                    '数值': count
                }))
            ];
            
            const summaryWs = XLSX.utils.json_to_sheet(summaryData);
            XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary');
            
            XLSX.writeFile(wb, `WhatsUp_Analytics_${new Date().toISOString().split('T')[0]}.xlsx`);

            // 显示成功消息
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    title: '导出成功',
                    text: `分析报告已导出 (${exportData.length} 条聚合记录)`,
                    icon: 'success',
                    timer: 3500,
                    showConfirmButton: false
                });
            }

            console.log(`📤 Analytics data exported to Excel (${exportData.length} records)`);
        } catch (error) {
            console.error('❌ Failed to export data:', error);
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    title: '导出失败',
                    text: '导出过程中发生错误',
                    icon: 'error'
                });
            }
        }
    }

    /**
     * 获取联系人名称
     */
    getContactName(contactId) {
        try {
            if (contactId.includes('@g.us')) {
                const contact = window.WUPE?.wa?.getContact?.(contactId);
                return contact?.notifyName || contact?.pushname || contactId.replace('@g.us', '');
            } else if (contactId.includes('@c.us')) {
                const contact = window.WUPE?.wa?.getContact?.(contactId);
                const name = contact?.notifyName || contact?.pushname;
                const number = contactId.replace('@c.us', '');
                return name ? `${name} (${number})` : number;
            }
            return contactId;
        } catch (error) {
            return contactId.replace('@c.us', '').replace('@g.us', '');
        }
    }

    /**
     * 生成唯一ID
     */
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    /**
     * 显示分析界面
     */
    show(forceShow = false) {
        try {
            console.log('📊 Showing Analytics interface...');
            
            // 检查权限和许可证（除非强制显示）
            if (!forceShow && !this.checkPermissions()) {
                this.showPermissionError();
                return;
            }

            // 移除现有界面
            this.hide();

            // 创建分析界面
            this.createAnalyticsInterface();
            
        } catch (error) {
            console.error('❌ Failed to show analytics:', error);
        }
    }

    /**
     * 隐藏分析界面
     */
    hide() {
        try {
            // 销毁所有图表
            Object.values(this.charts).forEach(chart => {
                if (chart && typeof chart.destroy === 'function') {
                    chart.destroy();
                }
            });
            this.charts = {};

            // 移除界面元素
            const modal = document.getElementById('analytics_wup');
            if (modal) {
                modal.remove();
            }

            console.log('🚫 Analytics interface hidden');
        } catch (error) {
            console.error('❌ Failed to hide analytics:', error);
        }
    }

    /**
     * 检查权限
     */
    checkPermissions() {
        // 开发模式：如果没有许可证变量，允许使用
        const devMode = !window.Z && !window.ia;
        
        if (devMode) {
            console.log('🔧 Analytics running in development mode (no license variables found)');
            return true;
        }
        
        // 检查基础许可证 (ia >= 5 为付费用户，ia = 8 为专业版)
        const hasBasicLicense = typeof window.Z === 'string' && window.Z.length === 24 && 
                               typeof window.ia === 'number' && window.ia >= 5;
        
        // 检查专业版许可证 (Analytics功能需要专业版)
        const hasPremiumLicense = hasBasicLicense && window.ia === 8;
        
        if (hasPremiumLicense) {
            console.log('✅ Premium license detected for Analytics (Plan ID: 8)');
            console.log('  - License ID:', window.Z?.substring(0, 8) + '...');
            console.log('  - Full Analytics access granted');
            return true;
        } else if (hasBasicLicense) {
            console.log(`ℹ️ Basic license detected (Plan ID: ${window.ia}), but Analytics requires Premium (Plan ID: 8)`);
            return false;
        }
        
        console.warn('⚠️ No valid license for Analytics feature');
        console.log(`Debug info - Z: ${typeof window.Z} (length: ${window.Z?.length}), ia: ${typeof window.ia} (value: ${window.ia})`);
        return false;
    }

    /**
     * 显示权限错误
     */
    showPermissionError() {
        console.warn('Permission denied for Analytics feature');
        
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: '🔒 Analytics功能',
                html: `
                    <div style="text-align: left;">
                        <p>Analytics功能需要高级许可证</p>
                        <br>
                        <p><strong>开发模式说明：</strong></p>
                        <p>• 如果您是开发者，功能应该可以正常使用</p>
                        <p>• 如果仍有问题，请检查控制台日志</p>
                        <br>
                        <p><strong>生产环境：</strong></p>
                        <p>• 需要有效的WhatsUp+许可证</p>
                        <p>• 请联系开发者获取许可证</p>
                    </div>
                `,
                icon: 'info',
                confirmButtonText: '了解',
                width: 500
            });
        } else if (typeof window.db === 'function') {
            window.db(8); // 调用原版的权限错误处理
        } else {
            alert('Analytics功能需要高级许可证。开发模式下应该可以正常使用。');
        }
    }

    /**
     * 创建分析界面
     */
    createAnalyticsInterface() {
        // 这个方法将在 ui.js 中实现
        if (window.AnalyticsUI && typeof window.AnalyticsUI.create === 'function') {
            window.AnalyticsUI.create(this);
        } else {
            console.error('AnalyticsUI not available');
        }
    }

    /**
     * 清空数据
     */
    clearData() {
        this.aggregatedStats.clear();
        this.pendingStats.clear();
        this.statsCache = null;
        localStorage.removeItem(this.storageKey);
        localStorage.removeItem(this.queueKey);
        console.log('🗑️ Analytics data cleared');
    }

    /**
     * 获取模块信息
     */
    getInfo() {
        return {
            name: 'Analytics Core (混合模式)',
            version: '2.0.0',
            initialized: this.isInitialized,
            localStats: this.aggregatedStats.size,
            pendingSync: this.pendingStats.size,
            cloudSyncEnabled: this.cloudSyncEnabled,
            fallbackMode: this.fallbackMode
        };
    }
    
    // =====================================================
    // 云端同步管理
    // =====================================================
    
    /**
     * 启用/禁用云端同步
     */
    enableCloudSync(enabled) {
        this.cloudSyncEnabled = enabled;
        console.log(`☁️ 云端同步: ${enabled ? '已启用' : '已禁用'}`);
        
        if (enabled) {
            this.startSyncTimer();
            // 立即同步一次
            setTimeout(() => this.syncToBackend(), 5000);
        } else {
            if (this.syncTimer) {
                clearInterval(this.syncTimer);
                this.syncTimer = null;
            }
        }
    }
    
    /**
     * 启动同步定时器
     */
    startSyncTimer() {
        if (this.syncTimer) {
            clearInterval(this.syncTimer);
        }
        
        this.syncTimer = setInterval(() => {
            if (this.cloudSyncEnabled && !this.fallbackMode) {
                this.syncToBackend();
            }
        }, this.syncInterval);
        
        console.log(`⏰ 同步定时器已启动 (间隔: ${this.syncInterval / 1000}秒)`);
    }
    
    /**
     * 批量同步到后端
     */
    async syncToBackend() {
        if (!this.pendingStats || this.pendingStats.size === 0) {
            return;
        }
        
        console.log(`🔄 开始批量同步 ${this.pendingStats.size} 个统计维度...`);
        
        let attempt = 0;
        while (attempt < this.maxRetries) {
            try {
                attempt++;
                
                // 准备批量数据
                const statsArray = this.prepareBatchData();
                
                // 发送到后端
                const response = await this.sendBatchToBackend(statsArray);
                
                if (response.success) {
                    // 同步成功，清空队列
                    this.pendingStats.clear();
                    console.log(`✅ 批量同步成功: ${statsArray.length} 条记录`);
                    return true;
                }
                
            } catch (error) {
                console.error(`❌ 同步失败 (尝试 ${attempt}/${this.maxRetries}):`, error.message);
                
                if (attempt === this.maxRetries) {
                    // 达到最大重试次数，保存队列
                    console.log('💾 已达到最大重试次数，数据保留在队列中，下次继续');
                    this.saveQueueToStorage();
                    return false;
                }
                
                // 等待后重试（指数退避）
                const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
                await this.sleep(delay);
            }
        }
        
        return false;
    }
    
    /**
     * 准备批量数据
     */
    prepareBatchData() {
        const statsArray = [];
        this.pendingStats.forEach((count, key) => {
            const statKey = JSON.parse(key);
            statsArray.push({
                stat_date: statKey.stat_date,
                msg_type: statKey.msg_type,
                send_method: statKey.send_method,
                target_type: statKey.target_type,
                count: count
            });
        });
        return statsArray;
    }
    
    /**
     * 发送批量数据到后端
     */
    async sendBatchToBackend(statsArray) {
        const userId = this.getUserId();
        
        const baseURL = window.API_CONFIG?.baseURL;
        if (!baseURL) throw new Error('API_CONFIG missing');

        const response = await fetch(
            `${baseURL}/v1/stats/batch-record`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${await this.getAuthToken()}`
                },
                body: JSON.stringify({
                    user_id: userId,
                    stats: statsArray
                }),
                signal: AbortSignal.timeout(10000)
            }
        );
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        return await response.json();
    }
    
    /**
     * 获取用户ID
     */
    getUserId() {
        return window.Z || this.getDeviceId();
    }
    
    /**
     * 获取设备ID
     */
    getDeviceId() {
        let deviceId = localStorage.getItem('analytics_device_id');
        if (!deviceId) {
            deviceId = 'device_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('analytics_device_id', deviceId);
        }
        return deviceId;
    }
    
    /**
     * 获取认证Token
     */
    async getAuthToken() {
        try {
            const result = await chrome.storage.local.get(['authToken']);
            return result.authToken || '';
        } catch (error) {
            return '';
        }
    }
    
    /**
     * Sleep 工具函数
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    /**
     * 启动健康检查
     */
    startHealthCheck() {
        // 每5分钟检查一次后端健康
        setInterval(() => {
            if (this.cloudSyncEnabled) {
                this.checkBackendHealth();
            }
        }, 300000);
    }
    
    /**
     * 检查后端健康
     */
    async checkBackendHealth() {
        try {
            const baseURL = window.API_CONFIG?.baseURL;
            if (!baseURL) return; // 配置未加载时跳过检查

            const response = await fetch(
                `${baseURL}/health`,
                { signal: AbortSignal.timeout(5000) }
            );
            
            this.backendAvailable = response.ok;
            
            if (!this.backendAvailable && !this.fallbackMode) {
                this.enterFallbackMode();
            } else if (this.backendAvailable && this.fallbackMode) {
                this.exitFallbackMode();
            }
            
        } catch (error) {
            if (!this.fallbackMode) {
                this.enterFallbackMode();
            }
        }
    }
    
    /**
     * 进入降级模式
     */
    enterFallbackMode() {
        console.warn('⚠️ 后端不可用，进入降级模式（仅使用本地存储）');
        this.fallbackMode = true;
        
        if (this.syncTimer) {
            clearInterval(this.syncTimer);
        }
        
        this.notifyUser('云端同步暂时不可用，数据已保存到本地');
    }
    
    /**
     * 退出降级模式
     */
    exitFallbackMode() {
        console.log('✅ 后端已恢复，退出降级模式');
        this.fallbackMode = false;
        this.startSyncTimer();
        setTimeout(() => this.syncToBackend(), 1000);
        this.notifyUser('云端同步已恢复');
    }
    
    /**
     * 通知用户
     */
    notifyUser(message) {
        if (typeof toastr !== 'undefined') {
            toastr.info(message);
        }
        console.log(`📢 ${message}`);
    }
}

// 创建全局实例
window.AnalyticsCore = new AnalyticsCore();

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AnalyticsCore;
}

