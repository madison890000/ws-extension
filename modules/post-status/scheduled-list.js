/**
 * Scheduled Status List Component
 * 定时任务列表组件
 * 
 * _需求: 10.1, 10.2, 10.3, 10.4_
 * 
 * 功能：
 * - 任务列表渲染
 * - 显示任务预览、时间、状态
 * - 取消/编辑任务功能
 */

(function() {
    'use strict';

    /**
     * 定时任务列表组件类
     */
    class ScheduledStatusList {
        constructor() {
            this.scheduler = null;
            this.container = null;
        }

        /**
         * 初始化组件
         * @param {HTMLElement} container - 容器元素
         * @returns {Promise<boolean>} 是否初始化成功
         */
        async init(container) {
            this.container = container;
            this.scheduler = window.statusScheduler;
            
            if (!this.scheduler) {
                console.warn('[ScheduledList] Scheduler not found, will retry...');
                // 如果 scheduler 还没准备好，等待初始化
                const success = await this.waitForScheduler();
                if (success) {
                    console.log('[ScheduledList] Initialized after waiting');
                    return true;
                } else {
                    console.error('[ScheduledList] Scheduler not available, showing empty state');
                    this.renderEmptyState();
                    return false;
                }
            }
            
            console.log('[ScheduledList] Initialized');
            return true;
        }

        /**
         * 等待 scheduler 初始化完成
         * @returns {Promise<boolean>} 是否成功获取 scheduler
         */
        async waitForScheduler() {
            const maxAttempts = 10;
            const delay = 200; // 每次等待200ms，总共最多2秒
            
            for (let attempt = 0; attempt < maxAttempts; attempt++) {
                await new Promise(resolve => setTimeout(resolve, delay));
                this.scheduler = window.statusScheduler;
                
                if (this.scheduler) {
                    console.log('[ScheduledList] Scheduler found after', attempt + 1, 'attempts');
                    return true;
                }
                console.log('[ScheduledList] Waiting for scheduler, attempt', attempt + 1, 'of', maxAttempts);
            }
            
            return false;
        }

        /**
         * 渲染错误状态
         * @param {string} message - 错误信息
         */
        renderErrorState(message) {
            if (!this.container) return;
            
            this.container.innerHTML = `
                <div class="scheduled-list-empty">
                    <i class="mdi mdi-alert-circle" style="font-size: 48px; color: #f59e0b;"></i>
                    <p>${message || '加载失败'}</p>
                    <button class="btn btn-sm btn-primary" onclick="window.postStatusUI?.loadScheduledStatusesFallback()">
                        <i class="mdi mdi-refresh"></i> 重试
                    </button>
                </div>
            `;
        }

        /**
         * 渲染任务列表
         * @param {string} status - 可选，按状态筛选 ('pending', 'completed', 'failed', 'cancelled')
         */
        render(status = null) {
            if (!this.container) {
                console.error('[ScheduledList] Container not found');
                return;
            }
            
            if (!this.scheduler) {
                console.warn('[ScheduledList] Scheduler not available, showing empty state');
                this.renderEmptyState();
                return;
            }

            const tasks = this.scheduler.getTasks(status);
            
            if (tasks.length === 0) {
                this.renderEmptyState();
                return;
            }

            // 按下次执行时间排序
            tasks.sort((a, b) => a.nextExecutionTime - b.nextExecutionTime);

            const html = `
                <div class="scheduled-list">
                    <div class="scheduled-list-header">
                        <h5>${this.getLocaleText('scheduledTasks')}</h5>
                        <div class="scheduled-list-stats">
                            ${this.renderStats()}
                        </div>
                    </div>
                    <div class="scheduled-list-body">
                        ${tasks.map(task => this.renderTaskItem(task)).join('')}
                    </div>
                </div>
            `;

            this.container.innerHTML = html;
            this.attachEventListeners();
        }

        /**
         * 渲染空状态
         */
        renderEmptyState() {
            const html = `
                <div class="scheduled-list-empty">
                    <i class="mdi mdi-calendar-clock" style="font-size: 48px; color: #ccc;"></i>
                    <p>${this.getLocaleText('noScheduledTasks')}</p>
                </div>
            `;
            this.container.innerHTML = html;
        }

        /**
         * 渲染统计信息
         */
        renderStats() {
            if (!this.scheduler) {
                return `
                    <span class="badge badge-primary">0 ${this.getLocaleText('pending')}</span>
                    <span class="badge badge-success">0 ${this.getLocaleText('completed')}</span>
                    <span class="badge badge-danger">0 ${this.getLocaleText('failed')}</span>
                `;
            }
            const stats = this.scheduler.getStatistics();
            return `
                <span class="badge badge-primary">${stats.pending} ${this.getLocaleText('pending')}</span>
                <span class="badge badge-success">${stats.completed} ${this.getLocaleText('completed')}</span>
                <span class="badge badge-danger">${stats.failed} ${this.getLocaleText('failed')}</span>
            `;
        }

        /**
         * 渲染单个任务项
         * @param {Object} task - 任务对象
         */
        renderTaskItem(task) {
            const statusBadge = this.getStatusBadge(task.status);
            const timeInfo = this.getTimeInfo(task);
            const preview = this.getTaskPreview(task);
            const repeatInfo = task.repeat ? this.getRepeatInfo(task.repeat) : '';

            return `
                <div class="scheduled-task-item" data-task-id="${task.id}">
                    <div class="task-preview">
                        <div class="task-type-icon">
                            ${this.getTypeIcon(task.type)}
                        </div>
                        <div class="task-content">
                            <div class="task-text">${preview}</div>
                            ${repeatInfo ? `<div class="task-repeat">${repeatInfo}</div>` : ''}
                        </div>
                    </div>
                    <div class="task-info">
                        <div class="task-time">
                            <i class="mdi mdi-clock-outline"></i>
                            <span>${timeInfo}</span>
                        </div>
                        <div class="task-status">
                            ${statusBadge}
                        </div>
                    </div>
                    <div class="task-actions">
                        ${this.renderTaskActions(task)}
                    </div>
                </div>
            `;
        }

        /**
         * 获取任务预览文本
         * @param {Object} task - 任务对象
         */
        getTaskPreview(task) {
            if (task.type === 'text') {
                const maxLength = 50;
                const text = task.content || '';
                return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
            } else {
                const fileCount = task.files ? task.files.length : 0;
                return `${this.getLocaleText(task.type)} (${fileCount} ${this.getLocaleText('files')})`;
            }
        }

        /**
         * 获取类型图标
         * @param {string} type - 任务类型
         */
        getTypeIcon(type) {
            const icons = {
                'text': '<i class="mdi mdi-text"></i>',
                'image': '<i class="mdi mdi-image"></i>',
                'video': '<i class="mdi mdi-video"></i>'
            };
            return icons[type] || '<i class="mdi mdi-file"></i>';
        }

        /**
         * 获取时间信息
         * @param {Object} task - 任务对象
         */
        getTimeInfo(task) {
            const now = Date.now();
            const time = task.nextExecutionTime;
            
            if (!time) {
                return this.getLocaleText('noSchedule');
            }

            const date = new Date(time);
            const diff = time - now;

            // 如果是过去的时间，但要区分已完成和已过期
            if (diff < 0) {
                // 已完成的任务不显示过期，显示完成时间
                if (task.status === 'completed') {
                    return date.toLocaleString();
                }
                // 其他状态才显示过期
                return this.getLocaleText('overdue');
            }

            // 如果在1小时内
            if (diff < 60 * 60 * 1000) {
                const minutes = Math.floor(diff / (60 * 1000));
                return `${minutes} ${this.getLocaleText('minutesFromNow')}`;
            }

            // 如果在24小时内
            if (diff < 24 * 60 * 60 * 1000) {
                const hours = Math.floor(diff / (60 * 60 * 1000));
                return `${hours} ${this.getLocaleText('hoursFromNow')}`;
            }

            // 否则显示完整日期时间
            return date.toLocaleString();
        }

        /**
         * 获取重复信息
         * @param {Object} repeat - 重复配置
         */
        getRepeatInfo(repeat) {
            if (!repeat) return '';
            
            const typeText = this.getLocaleText(`repeat_${repeat.type}`);
            return `<i class="mdi mdi-repeat"></i> ${this.getLocaleText('every')} ${repeat.interval} ${typeText}`;
        }

        /**
         * 获取状态徽章
         * @param {string} status - 任务状态
         */
        getStatusBadge(status) {
            const badges = {
                'pending': '<span class="badge badge-warning">待执行</span>',
                'executing': '<span class="badge badge-info">执行中</span>',
                'completed': '<span class="badge badge-success">已完成</span>',
                'failed': '<span class="badge badge-danger">失败</span>',
                'cancelled': '<span class="badge badge-secondary">已取消</span>'
            };
            return badges[status] || '<span class="badge badge-secondary">未知</span>';
        }

        /**
         * 渲染任务操作按钮
         * @param {Object} task - 任务对象
         */
        renderTaskActions(task) {
            if (task.status === 'pending') {
                return `
                    <button class="btn btn-sm btn-danger btn-cancel-task" data-task-id="${task.id}">
                        <i class="mdi mdi-close"></i> ${this.getLocaleText('cancel')}
                    </button>
                `;
            } else {
                return `
                    <button class="btn btn-sm btn-secondary btn-delete-task" data-task-id="${task.id}">
                        <i class="mdi mdi-delete"></i> ${this.getLocaleText('delete')}
                    </button>
                `;
            }
        }

        /**
         * 绑定事件监听器
         */
        attachEventListeners() {
            // 编辑按钮
            const editButtons = this.container.querySelectorAll('.btn-edit-task');
            editButtons.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const taskId = e.currentTarget.getAttribute('data-task-id');
                    this.handleEdit(taskId);
                });
            });

            // 取消按钮
            const cancelButtons = this.container.querySelectorAll('.btn-cancel-task');
            cancelButtons.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const taskId = e.currentTarget.getAttribute('data-task-id');
                    this.handleCancel(taskId);
                });
            });

            // 删除按钮
            const deleteButtons = this.container.querySelectorAll('.btn-delete-task');
            deleteButtons.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const taskId = e.currentTarget.getAttribute('data-task-id');
                    this.handleDelete(taskId);
                });
            });
        }

        /**
         * 处理编辑任务
         * @param {string} taskId - 任务ID
         */
        async handleEdit(taskId) {
            const task = this.scheduler.getTask(taskId);
            if (!task) {
                console.error('[ScheduledList] Task not found:', taskId);
                return;
            }

            // 触发自定义事件，让 UI 组件处理编辑
            const event = new CustomEvent('scheduledTaskEdit', {
                detail: { task }
            });
            document.dispatchEvent(event);
        }

        /**
         * 处理取消任务
         * @param {string} taskId - 任务ID
         */
        async handleCancel(taskId) {
            if (!confirm(this.getLocaleText('confirmCancel'))) {
                return;
            }

            try {
                await this.scheduler.cancelTask(taskId);
                this.render(); // 重新渲染列表
                
                // 显示成功提示
                if (typeof Swal !== 'undefined') {
                    Swal.fire({
                        icon: 'success',
                        title: this.getLocaleText('success'),
                        text: this.getLocaleText('taskCancelled'),
                        timer: 2000,
                        showConfirmButton: false
                    });
                }
            } catch (error) {
                console.error('[ScheduledList] Cancel task failed:', error);
                if (typeof Swal !== 'undefined') {
                    Swal.fire({
                        icon: 'error',
                        title: this.getLocaleText('error'),
                        text: error.message
                    });
                }
            }
        }

        /**
         * 处理删除任务
         * @param {string} taskId - 任务ID
         */
        async handleDelete(taskId) {
            if (!confirm(this.getLocaleText('confirmDelete'))) {
                return;
            }

            try {
                await this.scheduler.deleteTask(taskId);
                this.render(); // 重新渲染列表
                
                // 显示成功提示
                if (typeof Swal !== 'undefined') {
                    Swal.fire({
                        icon: 'success',
                        title: this.getLocaleText('success'),
                        text: this.getLocaleText('taskDeleted'),
                        timer: 2000,
                        showConfirmButton: false
                    });
                }
            } catch (error) {
                console.error('[ScheduledList] Delete task failed:', error);
                if (typeof Swal !== 'undefined') {
                    Swal.fire({
                        icon: 'error',
                        title: this.getLocaleText('error'),
                        text: error.message
                    });
                }
            }
        }

        /**
         * 获取本地化文本
         * @param {string} key - 文本键
         */
        getLocaleText(key) {
            // 简单的本地化实现，可以扩展
            const texts = {
                'scheduledTasks': '定时任务',
                'noScheduledTasks': '暂无定时任务',
                'pending': '待执行',
                'completed': '已完成',
                'failed': '失败',
                'cancelled': '已取消',
                'edit': '编辑',
                'cancel': '取消',
                'delete': '删除',
                'files': '个文件',
                'text': '文本',
                'image': '图片',
                'video': '视频',
                'noSchedule': '未设置时间',
                'overdue': '已过期',
                'minutesFromNow': '分钟后',
                'hoursFromNow': '小时后',
                'every': '每',
                'repeat_minute': '分钟',
                'repeat_hour': '小时',
                'repeat_day': '天',
                'repeat_week': '周',
                'repeat_month': '月',
                'confirmCancel': '确定要取消这个任务吗？',
                'confirmDelete': '确定要删除这个任务吗？',
                'success': '成功',
                'error': '错误',
                'taskCancelled': '任务已取消',
                'taskDeleted': '任务已删除'
            };
            
            return texts[key] || key;
        }
    }

    // ============================================
    // 导出到全局
    // ============================================
    
    const globalScope = typeof globalThis !== 'undefined' ? globalThis : 
                        (typeof window !== 'undefined' ? window : self);

    globalScope.ScheduledStatusList = ScheduledStatusList;

    console.log('[ScheduledStatusList] Module loaded');

})();
