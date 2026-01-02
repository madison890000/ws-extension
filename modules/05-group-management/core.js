/**
 * Single Link for Groups - Core Logic
 * 群组链接核心逻辑处理
 */

class GroupLinkCore {
    constructor(storage) {
        this.storage = storage;
        // 使用统一的 API 配置
        this.api = {
            get baseUrl() {
                return window.API_CONFIG?.baseURL || 'https://wup.plus';
            },
            endpoints: {
                create: '/gl',
                update: '/gl/{id}',
                delete: '/gl/{id}',
                status: '/gl/{id}/status'
            }
        };
    }

    /**
     * 生成唯一链接ID
     */
    generateLinkId() {
        return Math.random().toString(36).substr(2, 11).toUpperCase();
    }

    /**
     * 创建新的群组链接配置
     */
    async createGroupLink(options = {}) {
        try {
            const linkId = this.generateLinkId();
            const config = {
                id: linkId,
                max: options.maxParticipants || 1024,
                del: options.deleteWhenFull || false,
                cache: options.alwaysSameGroup || false,
                grupos: options.groupLinks || [],
                lotados: [], // 已满的群组
                created: Date.now(),
                lastUpdated: Date.now()
            };

            // 保存到存储
            await this.storage.saveGroupLink(config);

            // 发送到服务器（如果需要）
            await this.syncToServer(config);

            console.log('✅ Group link created:', linkId);
            return config;

        } catch (error) {
            console.error('❌ Failed to create group link:', error);
            throw error;
        }
    }

    /**
     * 更新群组链接配置
     */
    async updateGroupLink(linkId, updates) {
        try {
            const existingConfig = await this.storage.getGroupLink(linkId);
            if (!existingConfig) {
                throw new Error('Group link not found: ' + linkId);
            }

            const updatedConfig = {
                ...existingConfig,
                ...updates,
                lastUpdated: Date.now()
            };

            await this.storage.saveGroupLink(updatedConfig);
            await this.syncToServer(updatedConfig);

            console.log('✅ Group link updated:', linkId);
            return updatedConfig;

        } catch (error) {
            console.error('❌ Failed to update group link:', error);
            throw error;
        }
    }

    /**
     * 删除群组链接
     */
    async deleteGroupLink(linkId) {
        try {
            await this.storage.deleteGroupLink(linkId);
            await this.deleteFromServer(linkId);

            console.log('✅ Group link deleted:', linkId);
            return true;

        } catch (error) {
            console.error('❌ Failed to delete group link:', error);
            throw error;
        }
    }

    /**
     * 获取所有群组链接
     */
    async getAllGroupLinks() {
        try {
            return await this.storage.getAllGroupLinks();
        } catch (error) {
            console.error('❌ Failed to get group links:', error);
            throw error;
        }
    }

    /**
     * 验证群组链接格式
     */
    validateGroupLinks(links) {
        if (!Array.isArray(links)) {
            return { valid: false, error: 'Links must be an array' };
        }

        const validLinks = [];
        const invalidLinks = [];

        for (const link of links) {
            if (this.isValidGroupLink(link)) {
                validLinks.push(link.trim());
            } else {
                invalidLinks.push(link);
            }
        }

        return {
            valid: invalidLinks.length === 0,
            validLinks,
            invalidLinks,
            error: invalidLinks.length > 0 ? `Invalid links found: ${invalidLinks.join(', ')}` : null
        };
    }

    /**
     * 检查是否为有效的WhatsApp群组链接
     */
    isValidGroupLink(link) {
        if (!link || typeof link !== 'string') {
            return false;
        }

        const cleanLink = link.trim();
        const patterns = [
            /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]{22}$/,
            /^https:\/\/wa\.me\/[A-Za-z0-9]{22}$/,
            /^chat\.whatsapp\.com\/[A-Za-z0-9]{22}$/,
            /^wa\.me\/[A-Za-z0-9]{22}$/
        ];

        return patterns.some(pattern => pattern.test(cleanLink));
    }

    /**
     * 标准化群组链接格式
     */
    normalizeGroupLink(link) {
        if (!link) return '';
        
        const cleanLink = link.trim();
        
        // 如果已经是完整URL，直接返回
        if (cleanLink.startsWith('https://')) {
            return cleanLink;
        }
        
        // 提取链接代码
        const codeMatch = cleanLink.match(/([A-Za-z0-9]{22})$/);
        if (codeMatch) {
            return `https://chat.whatsapp.com/${codeMatch[1]}`;
        }
        
        return cleanLink;
    }

    /**
     * 从群组链接中提取群组代码
     */
    extractGroupCode(link) {
        const match = link.match(/([A-Za-z0-9]{22})$/);
        return match ? match[1] : null;
    }

    /**
     * 获取群组信息
     */
    async getGroupInfo(groupCode) {
        try {
            // 使用WhatsApp Web API获取群组信息
            if (typeof WUPE !== 'undefined' && WUPE.wa && WUPE.wa.getLinkInfo) {
                const info = await WUPE.wa.getLinkInfo(groupCode);
                if (info && info.content && info.content[0] && info.content[0].attrs) {
                    const attrs = info.content[0].attrs;
                    return {
                        id: attrs.id + '@g.us',
                        subject: attrs.subject,
                        size: attrs.size,
                        description: attrs.description || '',
                        code: groupCode
                    };
                }
            }
            
            throw new Error('Unable to get group info');
        } catch (error) {
            console.error('❌ Failed to get group info for code:', groupCode, error);
            return null;
        }
    }

    /**
     * 获取群组头像
     */
    async getGroupAvatar(groupId) {
        try {
            // 尝试获取群组头像
            if (typeof se === 'function') {
                return await se(null, groupId);
            }
            
            // 返回默认头像
            return this.getDefaultGroupAvatar();
        } catch (error) {
            console.warn('⚠️ Failed to get group avatar:', error);
            return this.getDefaultGroupAvatar();
        }
    }

    /**
     * 获取默认群组头像SVG
     */
    getDefaultGroupAvatar() {
        return `<svg viewBox="0 0 212 212" height="49" width="49" preserveAspectRatio="xMidYMid meet" class="default-group-avatar" version="1.1">
            <path fill="#DFE5E7" d="M106.251,0.5C164.653,0.5,212,47.846,212,106.25S164.653,212,106.25,212C47.846,212,0.5,164.654,0.5,106.25 S47.846,0.5,106.251,0.5z"/>
            <g>
                <path fill="#FFFFFF" d="M173.561,171.615c-0.601-0.915-1.287-1.907-2.065-2.955c-0.777-1.049-1.645-2.155-2.608-3.299 c-0.964-1.144-2.024-2.326-3.184-3.527c-1.741-1.802-3.71-3.646-5.924-5.47c-2.952-2.431-6.339-4.824-10.204-7.026 c-1.877-1.07-3.873-2.092-5.98-3.055c-0.062-0.028-0.118-0.059-0.18-0.087c-9.792-4.44-22.106-7.529-37.416-7.529 s-27.624,3.089-37.416,7.529c-0.338,0.153-0.653,0.318-0.985,0.474c-1.431,0.674-2.806,1.376-4.128,2.101 c-0.716,0.393-1.417,0.792-2.101,1.197c-3.421,2.027-6.475,4.191-9.15,6.395c-2.213,1.823-4.182,3.668-5.924,5.47 c-1.161,1.201-2.22,2.384-3.184,3.527c-0.964,1.144-1.832,2.25-2.609,3.299c-0.778,1.049-1.464,2.04-2.065,2.955 c-0.557,0.848-1.033,1.622-1.447,2.324c-0.033,0.056-0.073,0.119-0.104,0.174c-0.435,0.744-0.79,1.392-1.07,1.926 c-0.559,1.068-0.818,1.678-0.818,1.678v0.398c18.285,17.927,43.322,28.985,70.945,28.985c27.678,0,52.761-11.103,71.055-29.095 v-0.289c0,0-0.619-1.45-1.992-3.778C174.594,173.238,174.117,172.463,173.561,171.615z"/>
                <path fill="#FFFFFF" d="M106.002,125.5c2.645,0,5.212-0.253,7.68-0.737c1.234-0.242,2.443-0.542,3.624-0.896 c1.772-0.532,3.482-1.188,5.12-1.958c2.184-1.027,4.242-2.258,6.15-3.67c2.863-2.119,5.39-4.646,7.509-7.509 c0.706-0.954,1.367-1.945,1.98-2.971c0.919-1.539,1.729-3.155,2.422-4.84c0.462-1.123,0.872-2.277,1.226-3.458 c0.177-0.591,0.341-1.188,0.49-1.792c0.299-1.208,0.542-2.443,0.725-3.701c0.275-1.887,0.417-3.827,0.417-5.811 c0-1.984-0.142-3.925-0.417-5.811c-0.184-1.258-0.426-2.493-0.725-3.701c-0.15-0.604-0.313-1.202-0.49-1.793 c-0.354-1.181-0.764-2.335-1.226-3.458c-0.693-1.685-1.504-3.301-2.422-4.84c-0.613-1.026-1.274-2.017-1.98-2.971 c-2.119-2.863-4.646-5.39-7.509-7.509c-1.909-1.412-3.966-2.643-6.15-3.67c-1.638-0.77-3.348-1.426-5.12-1.958 c-1.181-0.355-2.39-0.655-3.624-0.896c-2.468-0.484-5.035-0.737-7.68-0.737c-21.162,0-37.345,16.183-37.345,37.345 C68.657,109.317,84.84,125.5,106.002,125.5z"/>
            </g>
        </svg>`;
    }

    /**
     * 同步到服务器
     */
    async syncToServer(config) {
        try {
            // 这里可以实现与wup.plus服务器的同步
            // 目前只是模拟，实际需要根据API文档实现
            console.log('📡 Syncing to server:', config.id);
            
            // 模拟API调用
            const response = await this.makeApiCall('POST', `/gl/${config.id}`, config);
            return response;
        } catch (error) {
            console.warn('⚠️ Failed to sync to server:', error);
            // 不抛出错误，因为本地存储已成功
        }
    }

    /**
     * 从服务器删除
     */
    async deleteFromServer(linkId) {
        try {
            console.log('📡 Deleting from server:', linkId);
            await this.makeApiCall('DELETE', `/gl/${linkId}`);
        } catch (error) {
            console.warn('⚠️ Failed to delete from server:', error);
        }
    }

    /**
     * 发起API调用
     */
    async makeApiCall(method, endpoint, data = null) {
        // 这里应该实现实际的API调用
        // 目前只是模拟
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({ success: true, data });
            }, 100);
        });
    }

    /**
     * 处理群组链接点击统计
     */
    async trackLinkClick(linkId, groupCode) {
        try {
            console.log('📊 Tracking link click:', linkId, groupCode);
            // 这里可以实现点击统计逻辑
        } catch (error) {
            console.error('❌ Failed to track link click:', error);
        }
    }

    /**
     * 获取链接统计信息
     */
    async getLinkStats(linkId) {
        try {
            // 获取链接的统计信息
            const stats = await this.storage.getLinkStats(linkId);
            return stats || {
                clicks: 0,
                redirects: 0,
                lastAccessed: null
            };
        } catch (error) {
            console.error('❌ Failed to get link stats:', error);
            return { clicks: 0, redirects: 0, lastAccessed: null };
        }
    }
}

// 暴露到全局作用域
window.GroupLinkCore = GroupLinkCore;
