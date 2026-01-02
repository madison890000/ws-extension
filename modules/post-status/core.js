/**
 * Post Status Module - Core Functionality
 * Post Status功能的核心逻辑
 */

class PostStatusCore {
    constructor() {
        this.isInitialized = false;
        this.statusQueue = [];
        this.isProcessing = false;
        this.scheduledCheckInterval = null;
        
        // ✅ 本地缓存定时任务（单定时器架构）
        this.scheduledTasks = new Map(); // task_id -> task_data
        this.nextTimer = null;           // 当前活跃的定时器ID
        this.nextTaskId = null;          // 下一个要执行的任务ID
        
        // 缓存配置
        this.CACHE_KEY = 'whatsapp_scheduled_tasks';
        this.SYNC_INTERVAL = 5 * 60 * 1000; // 5分钟同步一次数据库
        this.lastSync = 0;
    }

    /**
     * 初始化核心功能
     */
    init() {
        if (this.isInitialized) return;
        
        this.setupStatusHandlers();
        this.startScheduledStatusChecker();  // 启动定时任务检查器
        this.isInitialized = true;
    }

    /**
     * 设置状态处理器
     */
    setupStatusHandlers() {
        // 监听WhatsApp Web状态变化
        this.observeWhatsAppStatus();
        
        // 设置错误处理
        this.setupErrorHandling();
    }

    /**
     * 监听WhatsApp Web状态
     */
    observeWhatsAppStatus() {
        // 检查WhatsApp Web是否已加载
        const checkWhatsAppReady = () => {
            if (typeof WUPE !== 'undefined' && WUPE.status) {
                return true;
            }
            return false;
        };

        // 定期检查API可用性
        const checkInterval = setInterval(() => {
            if (checkWhatsAppReady()) {
                clearInterval(checkInterval);
            }
        }, 1000);

        // 10秒后停止检查
        setTimeout(() => {
            clearInterval(checkInterval);
        }, 10000);
    }

    /**
     * 设置错误处理
     */
    setupErrorHandling() {
        window.addEventListener('error', (event) => {
            if (event.error && event.error.stack && event.error.stack.includes('PostStatus')) {
                console.error('Post Status Error:', event.error);
                this.handleError(event.error);
            }
        });
    }

    /**
     * 发送文本状态
     */
    async sendTextStatus(options) {
        try {
            this.validateTextStatusOptions(options);
            
            const statusData = {
                color: options.color || { r: 255, g: 255, b: 255 },
                font: options.font || 0,
                text: options.text
            };

            console.log('Sending text status:', statusData);

            if (typeof WUPE === 'undefined' || !WUPE.status || !WUPE.status.sendSt) {
                throw new Error('WhatsApp API not available');
            }

            const result = await WUPE.status.sendSt(statusData);
            
            this.trackStatusEvent('text', 'success');
            return {
                success: true,
                result: result
            };

        } catch (error) {
            console.error('Failed to send text status:', error);
            this.trackStatusEvent('text', 'error', error.message);
            throw error;
        }
    }

    /**
     * 发送媒体状态
     */
    async sendMediaStatus(files, options = {}) {
        try {
            this.validateMediaStatusOptions(files);

            const results = [];
            
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                const mediaOptions = this.buildMediaOptions(file, options);
                
                console.log(`Sending media status ${i + 1}/${files.length}:`, {
                    name: file.name,
                    type: file.type,
                    size: file.size
                });

                if (typeof WUPE === 'undefined' || !WUPE.chat || !WUPE.chat.sfm) {
                    throw new Error('WhatsApp API not available');
                }

                const result = await WUPE.chat.sfm('status@broadcast', file, mediaOptions);
                results.push(result);
                
                this.trackStatusEvent('media', 'success', file.type);
                
                // 添加延迟避免API限制
                if (i < files.length - 1) {
                    await this.delay(500);
                }
            }

            return {
                success: true,
                results: results
            };

        } catch (error) {
            console.error('Failed to send media status:', error);
            this.trackStatusEvent('media', 'error', error.message);
            throw error;
        }
    }

    /**
     * 构建媒体选项
     */
    buildMediaOptions(file, options) {
        const mediaOptions = {
            type: file.type.split('/')[0]
        };

        // 添加标题
        if (options.caption) {
            mediaOptions.caption = options.caption;
        }

        // 音频文件特殊处理
        if (file.type.startsWith('audio/')) {
            mediaOptions.isPtt = true;
        }

        // 背景颜色（用于某些媒体类型）
        if (options.backgroundColor) {
            mediaOptions.backgroundColor = options.backgroundColor;
        }

        return mediaOptions;
    }

    /**
     * 批量发送状态
     */
    async sendBatchStatus(statusList) {
        try {
            if (this.isProcessing) {
                throw new Error('Another batch is currently processing');
            }

            this.isProcessing = true;
            this.statusQueue = [...statusList];
            
            const results = [];
            
            for (let i = 0; i < this.statusQueue.length; i++) {
                const status = this.statusQueue[i];
                
                try {
                    let result;
                    
                    if (status.type === 'text') {
                        result = await this.sendTextStatus(status);
                    } else if (status.type === 'media') {
                        result = await this.sendMediaStatus(status.files, status.options);
                    }
                    
                    results.push({
                        index: i,
                        success: true,
                        result: result
                    });
                    
                } catch (error) {
                    results.push({
                        index: i,
                        success: false,
                        error: error.message
                    });
                }
                
                // 状态间延迟
                if (i < this.statusQueue.length - 1) {
                    await this.delay(1000);
                }
            }
            
            this.isProcessing = false;
            this.statusQueue = [];
            
            return {
                success: true,
                results: results,
                total: statusList.length,
                successful: results.filter(r => r.success).length,
                failed: results.filter(r => !r.success).length
            };
            
        } catch (error) {
            this.isProcessing = false;
            this.statusQueue = [];
            throw error;
        }
    }

    /**
     * 验证文本状态选项
     */
    validateTextStatusOptions(options) {
        if (!options || typeof options !== 'object') {
            throw new Error('Invalid text status options');
        }

        if (!options.text || typeof options.text !== 'string' || !options.text.trim()) {
            throw new Error('Text content is required');
        }

        if (options.text.length > 1000) {
            throw new Error('Text content too long (max 1000 characters)');
        }

        if (options.color) {
            this.validateColorObject(options.color);
        }

        if (options.font !== undefined) {
            if (typeof options.font !== 'number' || options.font < 0 || options.font > 4) {
                throw new Error('Invalid font index (must be 0-4)');
            }
        }
    }

    /**
     * 验证媒体状态选项
     */
    validateMediaStatusOptions(files) {
        if (!files || !Array.isArray(files) || files.length === 0) {
            throw new Error('No files provided');
        }

        files.forEach((file, index) => {
            if (!(file instanceof File)) {
                throw new Error(`Invalid file at index ${index}`);
            }

            // 检查文件类型
            const validTypes = ['image/', 'video/', 'audio/'];
            const isValidType = validTypes.some(type => file.type.startsWith(type));
            
            if (!isValidType) {
                throw new Error(`Unsupported file type: ${file.type}`);
            }

            // 检查文件大小 (100MB limit - 与原版 WhatsUp 一致)
            const maxSize = 100 * 1024 * 1024;
            if (file.size > maxSize) {
                throw new Error(`File too large: ${file.name} (max 100MB)`);
            }
        });
    }

    /**
     * 验证颜色对象
     */
    validateColorObject(color) {
        if (!color || typeof color !== 'object') {
            throw new Error('Invalid color object');
        }

        const { r, g, b } = color;
        
        if (typeof r !== 'number' || r < 0 || r > 255 ||
            typeof g !== 'number' || g < 0 || g > 255 ||
            typeof b !== 'number' || b < 0 || b > 255) {
            throw new Error('Invalid RGB values (must be 0-255)');
        }
    }

    /**
     * 获取状态发送历史
     */
    getStatusHistory() {
        const history = localStorage.getItem('postStatusHistory');
        return history ? JSON.parse(history) : [];
    }

    /**
     * 保存状态发送历史
     */
    saveStatusHistory(statusData) {
        const history = this.getStatusHistory();
        const newEntry = {
            id: this.generateId(),
            timestamp: Date.now(),
            type: statusData.type,
            content: statusData.type === 'text' ? statusData.text : `${statusData.files?.length || 0} files`,
            success: statusData.success || false
        };

        history.unshift(newEntry);
        
        // 只保留最近100条记录
        if (history.length > 100) {
            history.splice(100);
        }

        localStorage.setItem('postStatusHistory', JSON.stringify(history));
    }

    /**
     * 清理状态历史
     */
    clearStatusHistory() {
        localStorage.removeItem('postStatusHistory');
    }

    /**
     * 跟踪状态事件
     */
    trackStatusEvent(type, status, details = '') {
        const eventData = {
            type: type,
            status: status,
            details: details,
            timestamp: Date.now(),
            userAgent: navigator.userAgent
        };

        console.log('Status Event:', eventData);

        // 发送到分析服务（如果需要）
        this.sendAnalytics(eventData);
    }

    /**
     * 发送分析数据
     */
    sendAnalytics(eventData) {
        // 这里可以实现发送到分析服务的逻辑
        // 例如 Google Analytics, 自定义分析服务等
        
        // 示例：发送到自定义事件
        if (typeof window !== 'undefined' && window.dispatchEvent) {
            const customEvent = new CustomEvent('postStatusAnalytics', {
                detail: eventData
            });
            window.dispatchEvent(customEvent);
        }
    }

    /**
     * 处理错误
     */
    handleError(error) {
        console.error('Post Status Error:', error);
        
        // 记录错误到本地存储
        const errors = JSON.parse(localStorage.getItem('postStatusErrors') || '[]');
        errors.unshift({
            timestamp: Date.now(),
            error: error.message,
            stack: error.stack
        });
        
        // 只保留最近50个错误
        if (errors.length > 50) {
            errors.splice(50);
        }
        
        localStorage.setItem('postStatusErrors', JSON.stringify(errors));
    }

    /**
     * 获取错误日志
     */
    getErrorLogs() {
        return JSON.parse(localStorage.getItem('postStatusErrors') || '[]');
    }

    /**
     * 清理错误日志
     */
    clearErrorLogs() {
        localStorage.removeItem('postStatusErrors');
    }

    /**
     * 延迟函数
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * 生成唯一ID
     */
    generateId() {
        return 'status_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
    }

    /**
     * 获取系统信息
     */
    getSystemInfo() {
        return {
            userAgent: navigator.userAgent,
            language: navigator.language,
            platform: navigator.platform,
            timestamp: Date.now(),
            whatsappReady: typeof WUPE !== 'undefined' && !!WUPE.status
        };
    }

    /**
     * 启动定时任务管理器（单定时器架构）
     */
    startScheduledStatusChecker() {
        console.log('[PostStatus] ✅ 启动定时任务管理器（单定时器模式）');
        
        // 1. 加载本地缓存的任务
        this.loadTasksFromCache();
        
        // 2. 启动第一个定时器
        this.scheduleNextTask();
        
        // 3. 从数据库同步任务（首次）
        setTimeout(() => {
            this.syncTasksFromDatabase();
        }, 2000);
        
        // 4. 定期同步数据库（5分钟一次）
        this.scheduledCheckInterval = setInterval(() => {
            this.syncTasksFromDatabase();
        }, this.SYNC_INTERVAL);
        
        console.log('[PostStatus] 📋 单定时器任务管理器启动完成');
        console.log('[PostStatus] 🎯 优势：单定时器 + 智能调度 + 高性能');
    }

    /**
     * 从本地缓存加载任务
     */
    loadTasksFromCache() {
        try {
            const cached = localStorage.getItem(this.CACHE_KEY);
            if (cached) {
                const tasks = JSON.parse(cached);
                console.log(`[PostStatus] 📥 从缓存加载 ${tasks.length} 个任务`);
                
                // 直接添加到缓存，不触发调度（避免重复调度）
                tasks.forEach(task => {
                    const scheduledTime = parseInt(task.scheduled_time);
                    if (scheduledTime > Date.now()) {
                        this.scheduledTasks.set(task.task_id, task);
                        console.log(`[PostStatus] 📝 已加载任务: ${task.task_id}`);
                    }
                });
            } else {
                console.log('[PostStatus] 📥 缓存为空，等待数据库同步');
            }
        } catch (error) {
            console.error('[PostStatus] 缓存加载失败:', error);
        }
    }

    /**
     * 保存任务到本地缓存
     */
    saveTasksToCache() {
        try {
            const tasks = Array.from(this.scheduledTasks.values());
            localStorage.setItem(this.CACHE_KEY, JSON.stringify(tasks));
            console.log(`[PostStatus] 💾 已保存 ${tasks.length} 个任务到缓存`);
        } catch (error) {
            console.error('[PostStatus] 缓存保存失败:', error);
        }
    }

    /**
     * 添加任务到缓存并重新调度定时器
     */
    addTaskToCache(task) {
        const taskId = task.task_id;
        const scheduledTime = parseInt(task.scheduled_time);
        const currentTime = Date.now();
        
        // 跳过已过期的任务
        if (scheduledTime <= currentTime) {
            console.log(`[PostStatus] ⏰ 任务已过期，跳过: ${taskId}`);
            return;
        }

        // 确保文本不为空
        if (task.type === 'text' && (!task.text || task.text.trim() === '')) {
            console.warn(`[PostStatus] ⚠️ 任务文本为空，自动修正为单个空格: ${taskId}`);
            task.text = ' ';
        }
        
        // 添加到缓存
        this.scheduledTasks.set(taskId, task);
        console.log(`[PostStatus] 📝 任务已添加到缓存: ${taskId}, 计划时间: ${new Date(scheduledTime).toLocaleString()}`);
        
        // 重新调度定时器
        this.scheduleNextTask();
    }

    /**
     * 从缓存移除任务并重新调度
     */
    removeTaskFromCache(taskId) {
        // 从缓存移除
        const removed = this.scheduledTasks.delete(taskId);
        
        if (removed) {
            console.log(`[PostStatus] 🗑️ 任务已从缓存移除: ${taskId}`);
            
            // 更新本地存储
            this.saveTasksToCache();
            
            // 如果移除的是当前计划执行的任务，重新调度
            if (this.nextTaskId === taskId) {
                this.nextTaskId = null;
                this.scheduleNextTask();
            }
        }
    }

    /**
     * 🎯 核心方法：调度下一个最近的任务（单定时器架构）
     */
    scheduleNextTask() {
        // 清除当前定时器
        if (this.nextTimer) {
            clearTimeout(this.nextTimer);
            this.nextTimer = null;
            this.nextTaskId = null;
        }
        
        // 如果没有任务，直接返回
        if (this.scheduledTasks.size === 0) {
            console.log('[PostStatus] 📭 没有待执行任务，定时器已停止');
            return;
        }
        
        // 找到最近的任务
        const currentTime = Date.now();
        let nextTask = null;
        let minTime = Infinity;
        
        for (const task of this.scheduledTasks.values()) {
            const scheduledTime = parseInt(task.scheduled_time);
            
            // 跳过已过期的任务
            if (scheduledTime <= currentTime) {
                console.log(`[PostStatus] ⏰ 发现过期任务: ${task.task_id}`);
                this.removeTaskFromCache(task.task_id);
                continue;
            }
            
            // 找到最早的任务
            if (scheduledTime < minTime) {
                minTime = scheduledTime;
                nextTask = task;
            }
        }
        
        // 如果没有找到有效任务
        if (!nextTask) {
            console.log('[PostStatus] 📭 没有有效的待执行任务');
            return;
        }
        
        // 设置单个定时器
        const delay = minTime - currentTime;
        this.nextTaskId = nextTask.task_id;
        
        console.log(`[PostStatus] ⏰ 调度下一个任务: ${nextTask.task_id}`);
        console.log(`[PostStatus] 📅 执行时间: ${new Date(minTime).toLocaleString()}`);
        console.log(`[PostStatus] ⏱️ 延迟: ${Math.round(delay / 1000)}秒`);
        
        this.nextTimer = setTimeout(() => {
            this.executeNextTask();
        }, delay);
    }

    /**
     * 执行下一个任务并重新调度
     */
    async executeNextTask() {
        if (!this.nextTaskId) {
            console.warn('[PostStatus] ⚠️ 没有指定的下一个任务');
            return;
        }
        
        const task = this.scheduledTasks.get(this.nextTaskId);
        if (!task) {
            console.warn(`[PostStatus] ⚠️ 任务不存在: ${this.nextTaskId}`);
            this.scheduleNextTask(); // 重新调度
            return;
        }
        
        console.log(`[PostStatus] 🚀 开始执行任务: ${task.task_id}`);
        
        try {
            // 执行任务
            await this.executeTask(task);
        } catch (error) {
            console.error(`[PostStatus] ❌ 任务执行失败: ${task.task_id}`, error);
        }
        
        // 清理状态
        this.nextTimer = null;
        this.nextTaskId = null;
        
        // 调度下一个任务
        this.scheduleNextTask();
    }

    /**
     * 从数据库同步任务
     */
    async syncTasksFromDatabase() {
        try {
            console.log('[PostStatus] 🔄 开始同步数据库任务...');
            
            if (!window.scheduledStatusAPI) {
                console.log('[PostStatus] API client not ready, skipping sync');
                return;
            }
            
            // 获取所有待执行任务
            const response = await window.scheduledStatusAPI.getPendingTasks();
            
            if (!response.success) {
                console.error('[PostStatus] 数据库同步失败:', response.error);
                return;
            }
            
            const dbTasks = response.data || [];
            console.log(`[PostStatus] 📥 从数据库获取 ${dbTasks.length} 个待执行任务`);
            
            // 清理已完成/失败的本地任务
            const currentTaskIds = new Set(dbTasks.map(t => t.task_id));
            for (const [taskId] of this.scheduledTasks) {
                if (!currentTaskIds.has(taskId)) {
                    this.removeTaskFromCache(taskId);
                }
            }
            
            // 添加新任务到缓存
            let newTaskCount = 0;
            dbTasks.forEach(task => {
                if (!this.scheduledTasks.has(task.task_id)) {
                    this.addTaskToCache(task);
                    newTaskCount++;
                }
            });
            
            if (newTaskCount > 0) {
                console.log(`[PostStatus] ✅ 新增 ${newTaskCount} 个任务到缓存`);
                this.saveTasksToCache();
                // 重新调度定时器（因为可能有更早的任务）
                this.scheduleNextTask();
            }
            
            this.lastSync = Date.now();
            
        } catch (error) {
            console.error('[PostStatus] 数据库同步失败:', error);
        }
    }

    /**
     * 执行单个任务
     */
    async executeTask(task) {
        try {
            console.log('[PostStatus] ⏰ 执行定时任务:', {
                task_id: task.task_id,
                type: task.type,
                scheduledTime: new Date(task.scheduled_time).toLocaleString(),
                text: task.text
            });
            
            // 从缓存移除（避免重复执行）
            this.removeTaskFromCache(task.task_id);
            
            // 根据类型执行任务
            await this.executeTaskByType(task);
            
        } catch (error) {
            console.error('[PostStatus] ❌ 任务执行失败:', task.task_id, error);
            
            // 标记为失败
            if (window.scheduledStatusAPI) {
                await window.scheduledStatusAPI.markAsFailed(task.task_id, error.message);
            }
        }
    }

    /**
     * 根据类型执行任务
     */
    async executeTaskByType(task) {
        // 检查 UI 组件是否可用
        if (!window.postStatusUI) {
            throw new Error('UI component not ready');
        }
        
        if (task.type === 'text') {
            // 发送文本状态
            console.log('[PostStatus] 📤 执行文本状态任务');
            
            // ⚠️ 处理空文本：WhatsApp不允许完全空的文本状态，使用空格代替
            const statusText = (task.text && task.text.trim().length > 0) ? task.text : ' ';
            
            console.log('[PostStatus] 📝 任务详情:', {
                task_id: task.task_id,
                text: statusText,
                originalText: task.text,
                color: task.color,
                font: task.font
            });
            
            // 先保存群组提及设置（如果有）
            let mentions = [];
            try {
                if (task.mentions) {
                    mentions = typeof task.mentions === 'string' 
                        ? JSON.parse(task.mentions) 
                        : task.mentions;
                }
            } catch (e) {
                console.warn('[PostStatus] 解析mentions失败:', e);
                mentions = [];
            }
            
            if (mentions.length > 0) {
                localStorage.setItem('status_marcados', JSON.stringify(mentions));
            }
            
            // 调用UI的发送文本状态方法
            await window.postStatusUI.sendTextStatus(statusText, {
                color: task.color,
                font: task.font
            });
            
            // 标记为已完成
            if (window.scheduledStatusAPI) {
                await window.scheduledStatusAPI.markAsCompleted(task.task_id);
            }
            
            console.log('[PostStatus] ✅ 文本状态任务执行成功:', task.task_id);
            
            // 显示成功提示
            if (typeof toastr !== 'undefined') {
                toastr.success('定时文本状态发送成功! 🎉');
            }
            
        } else if (task.type === 'media') {
            // 媒体状态
            console.log('[PostStatus] 📤 尝试执行媒体状态任务');
            
            // 检查是否有媒体数据
            if (!task.media_url && !task.media_data) {
                throw new Error('缺少媒体数据：需要 media_url 或 media_data');
            }
            
            // 先保存群组提及设置（如果有）
            let mentions = [];
            try {
                if (task.mentions) {
                    mentions = typeof task.mentions === 'string' 
                        ? JSON.parse(task.mentions) 
                        : task.mentions;
                }
            } catch (e) {
                console.warn('[PostStatus] 解析mentions失败:', e);
                mentions = [];
            }
            
            if (mentions.length > 0) {
                localStorage.setItem('status_marcados', JSON.stringify(mentions));
            }
            
            // 调用UI的发送媒体状态方法
            if (window.postStatusUI && window.postStatusUI.sendMediaStatus) {
                await window.postStatusUI.sendMediaStatus({
                    media_url: task.media_url,
                    media_data: task.media_data,
                    caption: task.text || '',
                    type: task.media_type || 'image'
                });
                
                // 标记为已完成
                if (window.scheduledStatusAPI) {
                    await window.scheduledStatusAPI.markAsCompleted(task.task_id);
                }
                
                console.log('[PostStatus] ✅ 媒体状态任务执行成功:', task.task_id);
                
                if (typeof toastr !== 'undefined') {
                    toastr.success('定时媒体状态发送成功! 🎉');
                }
            } else {
                throw new Error('媒体状态发送方法不可用');
            }
            
        } else {
            // 未知类型或缺少必要数据
            throw new Error(`不支持的状态类型: ${task.type} 或缺少必要数据`);
        }
    }

    /**
     * 添加新任务到缓存（外部调用）
     */
    addNewTask(task) {
        console.log('[PostStatus] 📝 添加新任务到缓存:', task.task_id);
        this.addTaskToCache(task);
        this.saveTasksToCache();
    }

    /**
     * 获取缓存状态信息
     */
    getCacheStatus() {
        const nextTask = this.nextTaskId ? this.scheduledTasks.get(this.nextTaskId) : null;
        return {
            cachedTasks: this.scheduledTasks.size,
            hasActiveTimer: !!this.nextTimer,
            nextTaskId: this.nextTaskId,
            nextTaskTime: nextTask ? new Date(nextTask.scheduled_time).toLocaleString() : 'None',
            lastSync: this.lastSync ? new Date(this.lastSync).toLocaleString() : 'Never'
        };
    }

    /**
     * 发送群组提及（与原版一致）
     */
    async sendGroupMentions(groupIds) {
        try {
            for (const groupId of groupIds) {
                if (typeof WUPE !== 'undefined' && WUPE.chat && WUPE.chat.sendMessage) {
                    await WUPE.chat.sendMessage(groupId, {
                        text: 'Check out my new status! 📱',
                        mentions: []
                    });
                }
                
                // 延迟避免限流
                await this.delay(1000);
            }
        } catch (error) {
            console.error('[PostStatus] Error sending group mentions:', error);
        }
    }

    /**
     * Hex 转 RGB
     */
    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : { r: 255, g: 255, b: 255 };
    }

    /**
     * 停止定时任务检查器
     */
    stopScheduledStatusChecker() {
        if (this.scheduledCheckInterval) {
            clearInterval(this.scheduledCheckInterval);
            this.scheduledCheckInterval = null;
            console.log('[PostStatus] Scheduled status checker stopped');
        }
    }

    /**
     * 销毁实例
     */
    destroy() {
        this.stopScheduledStatusChecker();
        this.isInitialized = false;
        this.statusQueue = [];
        this.isProcessing = false;
        console.log('Post Status Core destroyed');
    }
}

// 创建全局实例
if (typeof window !== 'undefined') {
    window.postStatusCore = new PostStatusCore();
}
