/**
 * A.I. Assistant Module - Storage
 * 数据存储管理
 */

const AIAssistantStorage = {
    STORAGE_KEY: 'aiAssistant',

    /**
     * 获取默认设置
     */
    getDefaultSettings() {
        return {
            enabled: false,
            systemPrompt: '',
            trainingData: [],
            workingHours: {
                start: '09:00',
                end: '18:00',
                enabled: false
            },
            responseDelay: 2,
            filters: {
                contacts: [],
                groups: [],
                labels: []
            },
            stats: {
                todayCount: 0,
                privateCount: 0,
                groupCount: 0,
                lastReset: new Date().toISOString()
            }
        };
    },

    /**
     * 获取所有设置
     */
    async getSettings() {
        try {
            const result = await chrome.storage.local.get(this.STORAGE_KEY);
            return result[this.STORAGE_KEY] || this.getDefaultSettings();
        } catch (error) {
            console.error('Failed to get AI Assistant settings:', error);
            return this.getDefaultSettings();
        }
    },

    /**
     * 保存设置
     */
    async saveSettings(settings) {
        try {
            await chrome.storage.local.set({
                [this.STORAGE_KEY]: settings
            });
            console.log('AI Assistant settings saved successfully');
            return true;
        } catch (error) {
            console.error('Failed to save AI Assistant settings:', error);
            return false;
        }
    },

    /**
     * 更新部分设置
     */
    async updateSettings(updates) {
        try {
            const currentSettings = await this.getSettings();
            const newSettings = { ...currentSettings, ...updates };
            return await this.saveSettings(newSettings);
        } catch (error) {
            console.error('Failed to update AI Assistant settings:', error);
            return false;
        }
    },

    /**
     * 获取系统提示词
     */
    async getSystemPrompt() {
        const settings = await this.getSettings();
        return settings.systemPrompt || '';
    },

    /**
     * 保存系统提示词
     */
    async saveSystemPrompt(prompt) {
        return await this.updateSettings({ systemPrompt: prompt });
    },

    /**
     * 获取训练数据
     */
    async getTrainingData() {
        const settings = await this.getSettings();
        return settings.trainingData || [];
    },

    /**
     * 保存训练数据
     */
    async saveTrainingData(data) {
        return await this.updateSettings({ trainingData: data });
    },

    /**
     * 添加训练问答对
     */
    async addTrainingPair(question, answer) {
        const trainingData = await this.getTrainingData();
        trainingData.push({
            id: Date.now(),
            role: 'user',
            content: question
        });
        trainingData.push({
            id: Date.now() + 1,
            role: 'assistant',
            content: answer
        });
        return await this.saveTrainingData(trainingData);
    },

    /**
     * 删除训练问答对
     */
    async removeTrainingPair(questionId) {
        const trainingData = await this.getTrainingData();
        const filtered = trainingData.filter(item => 
            item.id !== questionId && item.id !== questionId + 1
        );
        return await this.saveTrainingData(filtered);
    },

    /**
     * 获取统计数据
     */
    async getStats() {
        const settings = await this.getSettings();
        const stats = settings.stats || this.getDefaultSettings().stats;
        
        // 检查是否需要重置每日统计
        const lastReset = new Date(stats.lastReset);
        const now = new Date();
        if (lastReset.toDateString() !== now.toDateString()) {
            stats.todayCount = 0;
            stats.lastReset = now.toISOString();
            await this.updateSettings({ stats });
        }
        
        return stats;
    },

    /**
     * 更新统计数据
     */
    async updateStats(updates) {
        const stats = await this.getStats();
        const newStats = { ...stats, ...updates };
        return await this.updateSettings({ stats: newStats });
    },

    /**
     * 增加发送计数
     */
    async incrementCount(type = 'today') {
        const stats = await this.getStats();
        if (type === 'today') {
            stats.todayCount++;
        } else if (type === 'private') {
            stats.privateCount++;
        } else if (type === 'group') {
            stats.groupCount++;
        }
        return await this.updateStats(stats);
    },

    /**
     * 检查是否启用
     */
    async isEnabled() {
        const settings = await this.getSettings();
        return settings.enabled || false;
    },

    /**
     * 设置启用状态
     */
    async setEnabled(enabled) {
        return await this.updateSettings({ enabled });
    },

    /**
     * 检查是否在工作时间内
     */
    async isWithinWorkingHours() {
        const settings = await this.getSettings();
        if (!settings.workingHours.enabled) {
            return true;
        }

        const now = new Date();
        const currentTime = now.getHours() * 60 + now.getMinutes();
        
        const [startHour, startMin] = settings.workingHours.start.split(':').map(Number);
        const [endHour, endMin] = settings.workingHours.end.split(':').map(Number);
        
        const startTime = startHour * 60 + startMin;
        const endTime = endHour * 60 + endMin;

        return currentTime >= startTime && currentTime <= endTime;
    },

    /**
     * 获取响应延迟
     */
    async getResponseDelay() {
        const settings = await this.getSettings();
        return settings.responseDelay || 2;
    },

    /**
     * 清除所有数据
     */
    async clearAll() {
        try {
            await chrome.storage.local.remove(this.STORAGE_KEY);
            console.log('AI Assistant data cleared successfully');
            return true;
        } catch (error) {
            console.error('Failed to clear AI Assistant data:', error);
            return false;
        }
    },

    /**
     * 获取当前用户的 WhatsApp 号码
     */
    getCurrentPhoneNumber() {
        try {
            // 从 WhatsApp Web 界面获取当前登录的号码
            const headerElement = document.querySelector('header [title]');
            if (headerElement) {
                const title = headerElement.getAttribute('title');
                // 提取号码，格式可能是 "+55 21 98523-2927" 或其他格式
                const phoneMatch = title.match(/\+?\d[\d\s\-()]+/);
                if (phoneMatch) {
                    // 移除所有非数字字符，保留 +
                    return phoneMatch[0].replace(/[\s\-()]/g, '');
                }
            }

            // 备用方法：从其他元素获取
            const meElement = document.querySelector('[data-testid="default-user"]');
            if (meElement) {
                const text = meElement.textContent || meElement.innerText;
                const phoneMatch = text.match(/\+?\d[\d\s\-()]+/);
                if (phoneMatch) {
                    return phoneMatch[0].replace(/[\s\-()]/g, '');
                }
            }

            return 'default'; // 如果无法获取号码，使用默认值
        } catch (error) {
            console.error('Failed to get phone number:', error);
            return 'default';
        }
    },

};

// 导出到全局作用域（浏览器环境）
if (typeof window !== 'undefined') {
    window.AIAssistantStorage = AIAssistantStorage;
}

// 同时支持 Node.js 环境（用于测试）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIAssistantStorage;
}

