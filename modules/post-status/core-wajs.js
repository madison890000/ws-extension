/**
 * Post Status Module - Core Functionality (WA-JS Implementation)
 * 基于 WA-JS 的 Post Status 核心逻辑
 * 
 * @description 使用现代化的 WA-JS API 实现 WhatsApp 状态发布功能
 * @requires WPP (WA-JS)
 * @version 2.0.0
 */

class PostStatusCoreWAJS {
    constructor() {
        this.isInitialized = false;
        this.statusQueue = [];
        this.isProcessing = false;
        this.scheduledCheckInterval = null;
        this.apiType = 'WAJS'; // 标识使用 WA-JS
        this.debug = window.postStatusDebug || false;
    }

    /**
     * 初始化核心功能
     */
    async init() {
        if (this.isInitialized) {
            this.log('Core already initialized');
            return true;
        }
        
        try {
            this.log('Initializing Post Status Core (WA-JS)...');
            
            // 检查 WA-JS API
            await this.checkWAJSAvailability();
            
            // 设置状态处理器
            this.setupStatusHandlers();
            
            // 启动定时任务检查器
            this.startScheduledStatusChecker();
            
            this.isInitialized = true;
            this.log('✅ Post Status Core (WA-JS) initialized successfully');
            
            return true;
        } catch (error) {
            this.error('Failed to initialize:', error);
            throw error;
        }
    }

    /**
     * 检查 WA-JS API 可用性
     */
    async checkWAJSAvailability() {
        // 检查 WPP 全局对象
        if (typeof WPP === 'undefined') {
            this.log('WPP not found, attempting to load WA-JS...');
            
            // 尝试通过 WaJsLoader 加载 WA-JS
            if (typeof window.WaJsLoader !== 'undefined') {
                try {
                    this.log('Using WaJsLoader to load WA-JS...');
                    await window.WaJsLoader.load();
                    this.log('✅ WA-JS loaded successfully via WaJsLoader');
                } catch (error) {
                    this.error('Failed to load WA-JS via WaJsLoader:', error);
                    throw new Error('WPP (WA-JS) not found. Please inject WA-JS library first.');
                }
            } else {
                throw new Error('WPP (WA-JS) not found and WaJsLoader is not available. Please inject WA-JS library first.');
            }
        }

        // 再次检查 WPP（加载后）
        if (typeof WPP === 'undefined') {
            throw new Error('WPP (WA-JS) still not available after loading attempt');
        }

        // 等待 WPP 完全就绪
        if (!WPP.isReady) {
            this.log('Waiting for WPP to be ready...');
            await this.waitForWPPReady();
        }

        // 检查必需的模块
        if (!WPP.status) {
            throw new Error('WPP.status module not available');
        }

        // 验证必需的方法
        const requiredMethods = [
            'sendTextStatus',
            'sendImageStatus', 
            'sendVideoStatus'
        ];

        for (const method of requiredMethods) {
            if (typeof WPP.status[method] !== 'function') {
                throw new Error(`WPP.status.${method} is not available`);
            }
        }

        this.log('✅ WA-JS API validated successfully');
        this.log('  - Version:', WPP.version || 'unknown');
        this.log('  - Available methods:', Object.keys(WPP.status).filter(k => typeof WPP.status[k] === 'function').join(', '));
    }

    /**
     * 等待 WPP 就绪
     */
    waitForWPPReady() {
        return new Promise((resolve, reject) => {
            let attempts = 0;
            const maxAttempts = 60; // 增加到60秒

            const checkReady = () => {
                attempts++;

                if (WPP.isReady) {
                    this.log('✅ WPP is ready');
                    resolve();
                    return;
                }

                if (attempts >= maxAttempts) {
                    this.log('⚠️ WPP.isReady still false, but continuing anyway...');
                    resolve(); // 不再拒绝，允许继续
                    return;
                }

                if (attempts % 5 === 0) {
                    this.log(`⏳ Waiting for WPP.isReady... attempt ${attempts}/${maxAttempts}`);
                }

                setTimeout(checkReady, 1000);
            };

            checkReady();
        });
    }

    /**
     * 设置状态处理器
     */
    setupStatusHandlers() {
        // 监听 WA-JS 事件（如果需要）
        if (WPP.whatsapp && WPP.whatsapp.StatusV3Store) {
            this.log('StatusV3Store available');
        }
        
        // 设置错误处理
        this.setupErrorHandling();
    }

    /**
     * 设置错误处理
     */
    setupErrorHandling() {
        window.addEventListener('error', (event) => {
            if (event.error && event.error.stack && event.error.stack.includes('PostStatus')) {
                this.error('Post Status Error:', event.error);
                this.handleError(event.error);
            }
        });
    }

    /**
     * 发送文本状态
     * @param {Object} options - 选项
     * @param {string} options.text - 文本内容
     * @param {string|Object} options.color - 背景颜色 (hex 或 RGB对象)
     * @param {number} options.font - 字体样式 (0-5)
     */
    async sendTextStatus(options) {
        try {
            this.validateTextStatusOptions(options);
            
            // 转换颜色格式
            let backgroundColor = '#000000'; // 默认黑色
            if (options.color) {
                if (typeof options.color === 'string') {
                    backgroundColor = options.color;
                } else if (typeof options.color === 'object') {
                    // 从 RGB 对象转换为 hex
                    backgroundColor = this.rgbToHex(options.color);
                }
            }

            const statusOptions = {
                backgroundColor: backgroundColor,
                font: options.font || 0
            };

            this.log('Sending text status:', {
                text: options.text.substring(0, 50) + '...',
                backgroundColor,
                font: statusOptions.font
            });

            // 使用 WA-JS API 发送
            const result = await WPP.status.sendTextStatus(options.text, statusOptions);
            
            this.log('✅ Text status sent successfully:', result);
            
            // 保存历史
            this.saveStatusHistory({
                type: 'text',
                text: options.text,
                success: true,
                timestamp: Date.now()
            });
            
            // 追踪事件
            this.trackStatusEvent('text', 'success');
            
            return {
                success: true,
                result: result,
                api: 'WAJS'
            };

        } catch (error) {
            this.error('Failed to send text status:', error);
            this.trackStatusEvent('text', 'error', error.message);
            
            // 保存失败记录
            this.saveStatusHistory({
                type: 'text',
                text: options.text,
                success: false,
                error: error.message,
                timestamp: Date.now()
            });
            
            throw error;
        }
    }

    /**
     * 发送媒体状态（图片/视频）
     * @param {Array<File>} files - 文件数组
     * @param {Object} options - 选项
     * @param {string} options.caption - 说明文字
     */
    async sendMediaStatus(files, options = {}) {
        try {
            this.validateMediaStatusOptions(files);

            const results = [];
            
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                const fileType = file.type.split('/')[0];
                
                this.log(`Sending media status ${i + 1}/${files.length}:`, {
                    name: file.name,
                    type: fileType,
                    size: file.size
                });

                let result;
                const sendOptions = {};
                
                // 添加说明文字
                if (options.caption) {
                    sendOptions.caption = options.caption;
                }

                // 根据文件类型选择发送方法
                if (fileType === 'image') {
                    // 发送图片状态
                    result = await WPP.status.sendImageStatus(file, sendOptions);
                    
                } else if (fileType === 'video') {
                    // 发送视频状态
                    result = await WPP.status.sendVideoStatus(file, sendOptions);
                    
                } else if (fileType === 'audio') {
                    // 音频需要转换为视频或图片格式
                    // WA-JS 不直接支持音频状态，需要特殊处理
                    this.log('⚠️ Audio status requires special handling');
                    throw new Error('Audio status not yet supported via WA-JS');
                    
                } else {
                    throw new Error(`Unsupported media type: ${fileType}`);
                }

                this.log(`✅ Media status ${i + 1}/${files.length} sent successfully`);
                
                results.push({
                    index: i,
                    file: file.name,
                    type: fileType,
                    success: true,
                    result: result
                });
                
                // 保存历史
                this.saveStatusHistory({
                    type: 'media',
                    mediaType: fileType,
                    fileName: file.name,
                    success: true,
                    timestamp: Date.now()
                });
                
                // 追踪事件
                this.trackStatusEvent('media', 'success', fileType);
                
                // 添加延迟避免API限制
                if (i < files.length - 1) {
                    this.log(`Waiting 2s before next file...`);
                    await this.delay(2000);
                }
            }

            return {
                success: true,
                results: results,
                total: files.length,
                api: 'WAJS'
            };

        } catch (error) {
            this.error('Failed to send media status:', error);
            this.trackStatusEvent('media', 'error', error.message);
            
            throw error;
        }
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
                    this.error(`Batch item ${i} failed:`, error);
                    results.push({
                        index: i,
                        success: false,
                        error: error.message
                    });
                }
                
                // 状态间延迟
                if (i < this.statusQueue.length - 1) {
                    await this.delay(3000);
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

        if (options.color && typeof options.color === 'object') {
            this.validateColorObject(options.color);
        }

        if (options.font !== undefined) {
            if (typeof options.font !== 'number' || options.font < 0 || options.font > 5) {
                throw new Error('Invalid font index (must be 0-5)');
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
            if (!(file instanceof File) && !(file instanceof Blob)) {
                throw new Error(`Invalid file at index ${index}`);
            }

            // 检查文件类型
            const validTypes = ['image/', 'video/'];
            const isValidType = validTypes.some(type => file.type.startsWith(type));
            
            if (!isValidType) {
                throw new Error(`Unsupported file type: ${file.type} (only image and video supported)`);
            }

            // 检查文件大小 (100MB limit)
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
     * RGB 转 Hex 颜色
     */
    rgbToHex(rgb) {
        const { r, g, b } = rgb;
        return '#' + 
            r.toString(16).padStart(2, '0') + 
            g.toString(16).padStart(2, '0') + 
            b.toString(16).padStart(2, '0');
    }

    /**
     * Hex 转 RGB 颜色
     */
    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : { r: 0, g: 0, b: 0 };
    }

    /**
     * 获取状态发送历史
     */
    getStatusHistory() {
        try {
            const history = localStorage.getItem('postStatusHistory');
            return history ? JSON.parse(history) : [];
        } catch (error) {
            this.error('Failed to get status history:', error);
            return [];
        }
    }

    /**
     * 保存状态发送历史
     */
    saveStatusHistory(statusData) {
        try {
            const history = this.getStatusHistory();
            const newEntry = {
                id: this.generateId(),
                timestamp: Date.now(),
                type: statusData.type,
                content: statusData.type === 'text' 
                    ? statusData.text?.substring(0, 50) 
                    : statusData.fileName || `${statusData.mediaType} file`,
                success: statusData.success || false,
                error: statusData.error || null,
                api: 'WAJS'
            };

            history.unshift(newEntry);
            
            // 只保留最近100条记录
            if (history.length > 100) {
                history.splice(100);
            }

            localStorage.setItem('postStatusHistory', JSON.stringify(history));
        } catch (error) {
            this.error('Failed to save status history:', error);
        }
    }

    /**
     * 清理状态历史
     */
    clearStatusHistory() {
        localStorage.removeItem('postStatusHistory');
        this.log('Status history cleared');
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
            api: 'WAJS',
            userAgent: navigator.userAgent
        };

        this.log('Status Event:', eventData);

        // 发送到分析服务（如果需要）
        this.sendAnalytics(eventData);
    }

    /**
     * 发送分析数据
     */
    sendAnalytics(eventData) {
        // 触发自定义事件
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
        this.error('Post Status Error:', error);
        
        try {
            // 记录错误到本地存储
            const errors = JSON.parse(localStorage.getItem('postStatusErrors') || '[]');
            errors.unshift({
                timestamp: Date.now(),
                error: error.message,
                stack: error.stack,
                api: 'WAJS'
            });
            
            // 只保留最近50个错误
            if (errors.length > 50) {
                errors.splice(50);
            }
            
            localStorage.setItem('postStatusErrors', JSON.stringify(errors));
        } catch (e) {
            this.error('Failed to log error:', e);
        }
    }

    /**
     * 获取错误日志
     */
    getErrorLogs() {
        try {
            return JSON.parse(localStorage.getItem('postStatusErrors') || '[]');
        } catch (error) {
            this.error('Failed to get error logs:', error);
            return [];
        }
    }

    /**
     * 清理错误日志
     */
    clearErrorLogs() {
        localStorage.removeItem('postStatusErrors');
        this.log('Error logs cleared');
    }

    /**
     * 启动定时任务检查器
     */
    startScheduledStatusChecker() {
        // 每30秒检查一次定时任务
        this.scheduledCheckInterval = setInterval(() => {
            this.checkScheduledStatuses();
        }, 30000);
        
        // 立即检查一次
        setTimeout(() => {
            this.checkScheduledStatuses();
        }, 5000);
        
        this.log('Scheduled status checker started');
    }

    /**
     * 检查并执行定时任务
     */
    async checkScheduledStatuses() {
        try {
            const currentTime = Date.now();
            const userId = this.getUserId();
            
            for (let key in localStorage) {
                if (key.includes(userId + 'status_agendado_')) {
                    try {
                        const statusData = JSON.parse(localStorage.getItem(key));
                        
                        // 检查是否到达执行时间
                        if (statusData.scheduledTime <= currentTime) {
                            this.log('[Scheduled] Executing scheduled status:', key);
                            
                            // 执行定时任务
                            if (statusData.text) {
                                // 发送文本状态
                                await this.sendTextStatus({
                                    text: statusData.text,
                                    color: statusData.color || '#3051d3',
                                    font: statusData.font || 0
                                });
                            } else if (statusData.files && statusData.files.length > 0) {
                                this.log('[Scheduled] Media status requires file reconstruction');
                                // 媒体状态需要文件重建，这里记录警告
                            }
                            
                            // 处理群组提及
                            if (statusData.mentions && statusData.mentions.length > 0) {
                                await this.sendGroupMentions(statusData.mentions);
                            }
                            
                            // 删除已执行的定时任务
                            localStorage.removeItem(key);
                            
                            // 从统一列表中删除
                            const scheduledStatuses = JSON.parse(localStorage.getItem('scheduledStatuses') || '[]');
                            const updatedStatuses = scheduledStatuses.filter(s => s.storageKey !== key);
                            localStorage.setItem('scheduledStatuses', JSON.stringify(updatedStatuses));
                            
                            // 显示成功提示
                            if (typeof toastr !== 'undefined') {
                                toastr.success('Scheduled status sent successfully! 🎉');
                            }
                            
                            this.log('[Scheduled] ✅ Scheduled status executed successfully');
                        }
                    } catch (error) {
                        this.error('[Scheduled] Error executing scheduled status:', key, error);
                    }
                }
            }
        } catch (error) {
            this.error('[Scheduled] Error checking scheduled statuses:', error);
        }
    }

    /**
     * 发送群组提及
     */
    async sendGroupMentions(groupIds) {
        try {
            this.log('[Mentions] Sending mentions to groups:', groupIds);
            
            for (const groupId of groupIds) {
                try {
                    // 使用 WA-JS API 发送消息
                    if (WPP.chat && typeof WPP.chat.sendTextMessage === 'function') {
                        await WPP.chat.sendTextMessage(groupId, 'Check out my new status! 📱');
                        this.log('[Mentions] ✅ Sent mention to:', groupId);
                    } else {
                        this.error('[Mentions] WPP.chat.sendTextMessage not available');
                    }
                } catch (error) {
                    this.error('[Mentions] Failed to send to group:', groupId, error);
                }
                
                // 延迟避免限流
                await this.delay(1500);
            }
            
            this.log('[Mentions] ✅ All mentions sent');
        } catch (error) {
            this.error('[Mentions] Error sending group mentions:', error);
        }
    }

    /**
     * 获取用户ID
     */
    getUserId() {
        // 尝试从 WA-JS 获取
        if (WPP.conn && typeof WPP.conn.getMyWid === 'function') {
            try {
                const wid = WPP.conn.getMyWid();
                return wid ? wid.user : 'user_';
            } catch (error) {
                this.error('Failed to get user ID from WPP:', error);
            }
        }
        
        // 降级方案：从全局变量获取
        if (typeof mEandMe !== 'undefined' && mEandMe !== null && mEandMe.user && mEandMe.user !== '0000000000') {
            return mEandMe.user;
        }
        
        return 'user_';
    }

    /**
     * 停止定时任务检查器
     */
    stopScheduledStatusChecker() {
        if (this.scheduledCheckInterval) {
            clearInterval(this.scheduledCheckInterval);
            this.scheduledCheckInterval = null;
            this.log('Scheduled status checker stopped');
        }
    }

    /**
     * 获取系统信息
     */
    getSystemInfo() {
        return {
            api: 'WAJS',
            version: WPP.version || 'unknown',
            isReady: WPP.isReady || false,
            userAgent: navigator.userAgent,
            language: navigator.language,
            platform: navigator.platform,
            timestamp: Date.now(),
            modules: {
                status: !!WPP.status,
                chat: !!WPP.chat,
                conn: !!WPP.conn
            }
        };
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
     * 日志输出
     */
    log(...args) {
        if (this.debug || window.postStatusDebug) {
            console.log('[PostStatusCore-WAJS]', ...args);
        }
    }

    /**
     * 错误输出
     */
    error(...args) {
        console.error('[PostStatusCore-WAJS]', ...args);
    }

    /**
     * 销毁实例
     */
    destroy() {
        this.log('Destroying Post Status Core (WA-JS)...');
        
        this.stopScheduledStatusChecker();
        this.isInitialized = false;
        this.statusQueue = [];
        this.isProcessing = false;
        
        this.log('✅ Post Status Core (WA-JS) destroyed');
    }
}

// 创建全局实例
if (typeof window !== 'undefined') {
    window.postStatusCoreWAJS = new PostStatusCoreWAJS();
    
    // 也提供一个通用的别名
    window.postStatusCore = window.postStatusCoreWAJS;
    
    console.log('✅ Post Status Core (WA-JS) loaded');
}

