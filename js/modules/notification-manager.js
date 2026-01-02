/**
 * WhatsUp+ Notification Manager
 * 负责显示各类通知消息
 */

class NotificationManager {
    constructor() {
        this.notificationContainer = null;
        this.initializeContainer();
    }

    /**
     * 初始化通知容器
     */
    initializeContainer() {
        // 检查是否已存在容器
        if (document.getElementById('whatsup-notification-container')) {
            this.notificationContainer = document.getElementById('whatsup-notification-container');
            return;
        }

        // 创建通知容器
        this.notificationContainer = document.createElement('div');
        this.notificationContainer.id = 'whatsup-notification-container';
        this.notificationContainer.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 999999;
            pointer-events: none;
        `;
        
        document.body.appendChild(this.notificationContainer);
    }

    /**
     * 显示通知
     * @param {string} title - 通知标题
     * @param {string} message - 通知消息
     * @param {string} type - 通知类型 (info, success, warning, error)
     * @param {number} duration - 显示时长（毫秒）
     */
    show(title, message, type = 'info', duration = 3000) {
        const notification = this.createNotification(title, message, type);
        
        // 添加到容器
        this.notificationContainer.appendChild(notification);
        
        // 触发动画
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
            notification.style.opacity = '1';
        }, 10);
        
        // 自动移除
        setTimeout(() => {
            this.removeNotification(notification);
        }, duration);
        
        return notification;
    }

    /**
     * 创建通知元素
     * @param {string} title 
     * @param {string} message 
     * @param {string} type 
     * @returns {HTMLElement}
     */
    createNotification(title, message, type) {
        const notification = document.createElement('div');
        notification.className = `whatsup-notification whatsup-notification-${type}`;
        
        // 设置基础样式
        notification.style.cssText = `
            background: white;
            border-radius: 8px;
            padding: 16px;
            margin-bottom: 10px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            border-left: 4px solid ${this.getTypeColor(type)};
            min-width: 300px;
            max-width: 400px;
            transform: translateX(100%);
            opacity: 0;
            transition: all 0.3s ease;
            pointer-events: auto;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        `;
        
        // 创建标题元素
        const titleElement = document.createElement('div');
        titleElement.className = 'whatsup-notification-title';
        titleElement.style.cssText = `
            font-weight: 600;
            font-size: 14px;
            color: #333;
            margin-bottom: 4px;
        `;
        titleElement.textContent = title;
        
        // 创建消息元素
        const messageElement = document.createElement('div');
        messageElement.className = 'whatsup-notification-message';
        messageElement.style.cssText = `
            font-size: 13px;
            color: #666;
            line-height: 1.4;
        `;
        messageElement.textContent = message;
        
        // 创建关闭按钮
        const closeButton = document.createElement('button');
        closeButton.style.cssText = `
            position: absolute;
            top: 8px;
            right: 8px;
            background: none;
            border: none;
            font-size: 16px;
            color: #999;
            cursor: pointer;
            width: 20px;
            height: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 4px;
        `;
        closeButton.innerHTML = '&times;';
        closeButton.onclick = () => this.removeNotification(notification);
        
        // 组装通知
        notification.appendChild(titleElement);
        notification.appendChild(messageElement);
        notification.appendChild(closeButton);
        
        return notification;
    }

    /**
     * 移除通知
     * @param {HTMLElement} notification 
     */
    removeNotification(notification) {
        if (!notification || !notification.parentNode) return;
        
        // 动画移除
        notification.style.transform = 'translateX(100%)';
        notification.style.opacity = '0';
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }

    /**
     * 获取类型对应的颜色
     * @param {string} type 
     * @returns {string}
     */
    getTypeColor(type) {
        const colors = {
            info: '#3498db',
            success: '#2ecc71',
            warning: '#f39c12',
            error: '#e74c3c'
        };
        return colors[type] || colors.info;
    }

    /**
     * 显示成功通知
     * @param {string} title 
     * @param {string} message 
     * @param {number} duration 
     */
    success(title, message, duration = 3000) {
        return this.show(title, message, 'success', duration);
    }

    /**
     * 显示错误通知
     * @param {string} title 
     * @param {string} message 
     * @param {number} duration 
     */
    error(title, message, duration = 5000) {
        return this.show(title, message, 'error', duration);
    }

    /**
     * 显示警告通知
     * @param {string} title 
     * @param {string} message 
     * @param {number} duration 
     */
    warning(title, message, duration = 4000) {
        return this.show(title, message, 'warning', duration);
    }

    /**
     * 显示信息通知
     * @param {string} title 
     * @param {string} message 
     * @param {number} duration 
     */
    info(title, message, duration = 3000) {
        return this.show(title, message, 'info', duration);
    }

    /**
     * 清除所有通知
     */
    clearAll() {
        if (this.notificationContainer) {
            const notifications = this.notificationContainer.querySelectorAll('.whatsup-notification');
            notifications.forEach(notification => {
                this.removeNotification(notification);
            });
        }
    }
}

// 创建全局实例
window.WhatsUpNotification = new NotificationManager();

// 为了兼容性，保留原有的函数接口
window.showNotification = function(title, message, type = 'info') {
    return window.WhatsUpNotification.show(title, message, type);
};

