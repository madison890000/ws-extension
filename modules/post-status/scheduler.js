/**
 * Post Status Scheduler
 * 定时任务调度器
 * 
 * _需求: 9.1, 9.2, 9.3_
 * 
 * 功能：
 * - 任务存储（localStorage）
 * - 定时检查和执行逻辑
 * - 支持单次和重复任务
 */

(function() {
    'use strict';

    /**
     * 定时任务调度器类
     */
    class StatusScheduler {
        constructor() {
            this.tasks = [];
            this.checkInterval = null;
            this.CHECK_INTERVAL_MS = 60000; // 每分钟检查一次
            this.STORAGE_KEY = 'whatsup_scheduled_status_tasks';
            
            console.log('[StatusScheduler] Initialized');
        }

        /**
         * 初始化调度器
         */
        async init() {
            // 从 localStorage 加载任务
            await this.loadTasks();
            
            // 启动定时检查
            this.startScheduler();
            
            console.log('[StatusScheduler] Started with', this.tasks.length, 'tasks');
        }

        /**
         * 启动调度器
         */
        startScheduler() {
            if (this.checkInterval) {
                clearInterval(this.checkInterval);
            }

            // 立即检查一次
            this.checkAndExecuteTasks();

            // 设置定时检查
            this.checkInterval = setInterval(() => {
                this.checkAndExecuteTasks();
            }, this.CHECK_INTERVAL_MS);

            console.log('[StatusScheduler] Scheduler started');
        }

        /**
         * 停止调度器
         */
        stopScheduler() {
            if (this.checkInterval) {
                clearInterval(this.checkInterval);
                this.checkInterval = null;
            }
            console.log('[StatusScheduler] Scheduler stopped');
        }

        /**
         * 添加定时任务
         * @param {Object} taskData - 任务数据
         * @returns {string} 任务ID
         */
        async addTask(taskData) {
            const task = {
                id: this.generateTaskId(),
                type: taskData.type || 'text', // 'text', 'image', 'video'
                content: taskData.content || '',
                files: taskData.files || [],
                mentions: taskData.mentions || [],
                scheduledTime: taskData.scheduledTime, // 时间戳
                repeat: taskData.repeat || null, // { type: 'minute'|'hour'|'day'|'week'|'month', interval: number }
                status: 'pending', // 'pending', 'executing', 'completed', 'failed', 'cancelled'
                createdAt: Date.now(),
                lastExecutedAt: null,
                nextExecutionTime: taskData.scheduledTime,
                executionCount: 0,
                error: null,
                // 额外的样式参数
                backgroundColor: taskData.color || taskData.backgroundColor || '#000000',
                font: taskData.font || 0
            };

            this.tasks.push(task);
            await this.saveTasks();

            console.log('[StatusScheduler] Task added:', task.id, 'content:', task.content?.substring(0, 30));
            return task.id;
        }

        /**
         * 取消任务
         * @param {string} taskId - 任务ID
         */
        async cancelTask(taskId) {
            const task = this.tasks.find(t => t.id === taskId);
            if (task) {
                task.status = 'cancelled';
                await this.saveTasks();
                console.log('[StatusScheduler] Task cancelled:', taskId);
                return true;
            }
            return false;
        }

        /**
         * 删除任务
         * @param {string} taskId - 任务ID
         */
        async deleteTask(taskId) {
            const index = this.tasks.findIndex(t => t.id === taskId);
            if (index !== -1) {
                this.tasks.splice(index, 1);
                await this.saveTasks();
                console.log('[StatusScheduler] Task deleted:', taskId);
                return true;
            }
            return false;
        }

        /**
         * 更新任务
         * @param {string} taskId - 任务ID
         * @param {Object} updates - 更新数据
         */
        async updateTask(taskId, updates) {
            const task = this.tasks.find(t => t.id === taskId);
            if (task) {
                Object.assign(task, updates);
                
                // 如果更新了调度时间，重新计算下次执行时间
                if (updates.scheduledTime) {
                    task.nextExecutionTime = updates.scheduledTime;
                }
                
                await this.saveTasks();
                console.log('[StatusScheduler] Task updated:', taskId);
                return true;
            }
            return false;
        }

        /**
         * 获取所有任务
         * @param {string} status - 可选，按状态筛选
         */
        getTasks(status = null) {
            if (status) {
                return this.tasks.filter(t => t.status === status);
            }
            return [...this.tasks];
        }

        /**
         * 获取单个任务
         * @param {string} taskId - 任务ID
         */
        getTask(taskId) {
            return this.tasks.find(t => t.id === taskId);
        }

        /**
         * 检查并执行到期任务
         */
        async checkAndExecuteTasks() {
            const now = Date.now();
            const pendingTasks = this.tasks.filter(t => 
                t.status === 'pending' && 
                t.nextExecutionTime <= now
            );

            if (pendingTasks.length === 0) {
                return;
            }

            console.log('[StatusScheduler] Found', pendingTasks.length, 'tasks to execute');

            for (const task of pendingTasks) {
                await this.executeTask(task);
            }
        }

        /**
         * 执行任务
         * @param {Object} task - 任务对象
         */
        async executeTask(task) {
            console.log('[StatusScheduler] Executing task:', task.id);

            try {
                // 更新任务状态
                task.status = 'executing';
                await this.saveTasks();

                // 执行发送状态
                await this.sendStatus(task);

                // 更新执行记录
                task.lastExecutedAt = Date.now();
                task.executionCount++;

                // 如果是重复任务，计算下次执行时间
                if (task.repeat) {
                    task.nextExecutionTime = this.calculateNextExecutionTime(task);
                    task.status = 'pending';
                    console.log('[StatusScheduler] Task rescheduled for:', new Date(task.nextExecutionTime));
                } else {
                    // 单次任务，标记为完成
                    task.status = 'completed';
                    console.log('[StatusScheduler] Task completed:', task.id);
                }

                // 记录到活动日志
                if (window.activityLog && window.activityLog.addActivity) {
                    window.activityLog.addActivity('send', {
                        description: `定时发送状态: ${task.type}`,
                        taskId: task.id,
                        statusType: task.type,
                        scheduled: true
                    });
                }

            } catch (error) {
                console.error('[StatusScheduler] Task execution failed:', error);
                task.status = 'failed';
                task.error = error.message;
            }

            await this.saveTasks();
        }

        /**
         * 发送状态
         * @param {Object} task - 任务对象
         */
        async sendStatus(task) {
            // 获取 WPP Bridge Client
            const wppBridge = window.WPPBridgeClient;
            if (!wppBridge) {
                throw new Error('WPP Bridge Client 不可用');
            }

            // 确保桥接已初始化
            if (!wppBridge.isReady) {
                await wppBridge.init();
            }

            // 根据任务类型发送状态
            if (task.type === 'text') {
                // 发送文本状态
                // 确保 content 是字符串
                const textContent = typeof task.content === 'string' ? task.content : String(task.content || '');
                
                if (!textContent || textContent.trim() === '') {
                    throw new Error('文本内容不能为空');
                }
                
                // 构建选项对象
                const options = {
                    mentions: task.mentions || [],
                    backgroundColor: task.backgroundColor || '#000000',
                    font: task.font || 0
                };
                
                console.log('[StatusScheduler] Sending text status:', textContent.substring(0, 50) + '...');
                console.log('[StatusScheduler] Options:', options);
                
                await wppBridge.sendTextStatus(textContent, options);
            } else if (task.type === 'image' || task.type === 'video' || task.type.startsWith('image/') || task.type.startsWith('video/')) {
                // 发送媒体状态
                if (!task.files || task.files.length === 0) {
                    throw new Error('媒体任务没有文件数据');
                }
                
                console.log('[StatusScheduler] Sending media status, files:', task.files.length);
                
                // 逐个发送文件
                for (let i = 0; i < task.files.length; i++) {
                    const fileInfo = task.files[i];
                    
                    console.log(`[StatusScheduler] Processing file ${i + 1}/${task.files.length}:`, {
                        name: fileInfo.name,
                        type: fileInfo.type,
                        hasData: !!fileInfo.data
                    });
                    
                    if (!fileInfo.data) {
                        console.warn('[StatusScheduler] File has no data, skipping:', fileInfo.name);
                        continue;
                    }
                    
                    // 将 Base64 转换为 File 对象
                    const file = await this.base64ToFile(fileInfo.data, fileInfo.name, fileInfo.type);
                    
                    // 构建选项
                    const sendOptions = {
                        caption: fileInfo.caption || ''
                    };
                    
                    // 根据文件类型发送
                    const fileType = fileInfo.type.split('/')[0];
                    
                    if (fileType === 'image') {
                        console.log('[StatusScheduler] Sending image status:', fileInfo.name);
                        await wppBridge.sendImageStatus(file, sendOptions);
                    } else if (fileType === 'video') {
                        console.log('[StatusScheduler] Sending video status:', fileInfo.name);
                        await wppBridge.sendVideoStatus(file, sendOptions);
                    } else {
                        console.warn('[StatusScheduler] Unsupported file type:', fileType);
                        continue;
                    }
                    
                    // 延迟一点，避免发送太快
                    if (i < task.files.length - 1) {
                        await new Promise(resolve => setTimeout(resolve, 1000));
                    }
                }
                
                console.log('[StatusScheduler] All media files sent');
            }

            console.log('[StatusScheduler] Status sent successfully');
        }

        /**
         * 将 Base64 字符串转换为 File 对象
         * @param {string} base64Data - Base64 编码的数据
         * @param {string} fileName - 文件名
         * @param {string} mimeType - MIME 类型
         * @returns {Promise<File>} File 对象
         */
        async base64ToFile(base64Data, fileName, mimeType) {
            // 移除 data URL 前缀（如果有）
            let base64 = base64Data;
            if (base64Data.includes(',')) {
                base64 = base64Data.split(',')[1];
            }
            
            // 解码 Base64
            const binaryString = atob(base64);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            
            // 创建 Blob 和 File
            const blob = new Blob([bytes], { type: mimeType });
            return new File([blob], fileName, { type: mimeType });
        }

        /**
         * 计算下次执行时间
         * @param {Object} task - 任务对象
         * @returns {number} 下次执行时间戳
         */
        calculateNextExecutionTime(task) {
            if (!task.repeat) {
                return null;
            }

            const { type, interval } = task.repeat;
            const lastTime = task.lastExecutedAt || task.scheduledTime;
            let nextTime = lastTime;

            switch (type) {
                case 'minute':
                    nextTime += interval * 60 * 1000;
                    break;
                case 'hour':
                    nextTime += interval * 60 * 60 * 1000;
                    break;
                case 'day':
                    nextTime += interval * 24 * 60 * 60 * 1000;
                    break;
                case 'week':
                    nextTime += interval * 7 * 24 * 60 * 60 * 1000;
                    break;
                case 'month':
                    // 简化处理：按30天计算
                    nextTime += interval * 30 * 24 * 60 * 60 * 1000;
                    break;
                default:
                    console.warn('[StatusScheduler] Unknown repeat type:', type);
                    return null;
            }

            return nextTime;
        }

        /**
         * 生成任务ID
         * @returns {string} 任务ID
         */
        generateTaskId() {
            return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }

        /**
         * 保存任务到 localStorage
         */
        async saveTasks() {
            try {
                const data = JSON.stringify(this.tasks);
                localStorage.setItem(this.STORAGE_KEY, data);
                console.log('[StatusScheduler] Tasks saved to localStorage');
            } catch (error) {
                console.error('[StatusScheduler] Failed to save tasks:', error);
            }
        }

        /**
         * 从 localStorage 加载任务
         */
        async loadTasks() {
            try {
                const data = localStorage.getItem(this.STORAGE_KEY);
                if (data) {
                    this.tasks = JSON.parse(data);
                    
                    // 清理已完成或已取消的旧任务（超过7天）
                    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
                    this.tasks = this.tasks.filter(task => {
                        if ((task.status === 'completed' || task.status === 'cancelled') && 
                            task.lastExecutedAt < sevenDaysAgo) {
                            return false;
                        }
                        return true;
                    });
                    
                    console.log('[StatusScheduler] Tasks loaded from localStorage:', this.tasks.length);
                } else {
                    this.tasks = [];
                }
            } catch (error) {
                console.error('[StatusScheduler] Failed to load tasks:', error);
                this.tasks = [];
            }
        }

        /**
         * 清除所有任务
         */
        async clearAllTasks() {
            this.tasks = [];
            await this.saveTasks();
            console.log('[StatusScheduler] All tasks cleared');
        }

        /**
         * 获取任务统计
         */
        getStatistics() {
            return {
                total: this.tasks.length,
                pending: this.tasks.filter(t => t.status === 'pending').length,
                executing: this.tasks.filter(t => t.status === 'executing').length,
                completed: this.tasks.filter(t => t.status === 'completed').length,
                failed: this.tasks.filter(t => t.status === 'failed').length,
                cancelled: this.tasks.filter(t => t.status === 'cancelled').length
            };
        }
    }

    // ============================================
    // 导出到全局
    // ============================================
    
    const globalScope = typeof globalThis !== 'undefined' ? globalThis : 
                        (typeof window !== 'undefined' ? window : self);

    // 创建单例实例
    globalScope.StatusScheduler = StatusScheduler;
    globalScope.statusScheduler = new StatusScheduler();

    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            globalScope.statusScheduler.init();
        });
    } else {
        globalScope.statusScheduler.init();
    }

    console.log('[StatusScheduler] Module loaded');

})();
