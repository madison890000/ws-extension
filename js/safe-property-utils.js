/**
 * 安全属性访问工具 - 避免触发WhatsApp内部API的getter递归
 * 
 * 这个工具文件提供了安全访问WhatsApp对象属性的方法，
 * 避免触发可能导致栈溢出的getter函数
 */

(function() {
    'use strict';
    
    /**
     * 超级安全的属性访问函数 - 避免触发getter导致的递归
     */
    function ultraSafeGetProperty(obj, prop, defaultValue = undefined) {
        try {
            // 方法1：使用Object.getOwnPropertyDescriptor检查自身属性
            const descriptor = Object.getOwnPropertyDescriptor(obj, prop);
            if (descriptor && descriptor.value !== undefined) {
                return descriptor.value;
            }
            
            // 方法2：检查原型链上的属性描述符
            let current = obj;
            let depth = 0;
            while (current && depth < 10) { // 限制原型链深度，防止无限循环
                const desc = Object.getOwnPropertyDescriptor(current, prop);
                if (desc) {
                    // 如果是getter，跳过以避免触发递归
                    if (desc.get) {
                        return defaultValue;
                    }
                    if (desc.value !== undefined) {
                        return desc.value;
                    }
                }
                current = Object.getPrototypeOf(current);
                depth++;
            }
            
            return defaultValue;
        } catch (e) {
            console.warn(`[SafeProperty] 超级安全访问属性 ${prop} 失败:`, e.message);
            return defaultValue;
        }
    }
    
    /**
     * 基于ID格式判断联系人/聊天类型（避免访问危险属性）
     */
    function getContactTypeFromId(contactId) {
        if (!contactId) return { isUser: false, isGroup: false, isMe: false };
        
        const idStr = typeof contactId === 'string' ? contactId : 
                     (contactId._serialized || contactId.toString());
        
        return {
            isUser: idStr.includes('@c.us') || idStr.includes('@s.whatsapp.net'),
            isGroup: idStr.includes('@g.us'),
            isMe: false // 暂时不判断，后续可以通过用户信息对比
        };
    }
    
    /**
     * 安全判断是否为群组聊天
     */
    function safeIsGroup(chatObj) {
        if (!chatObj) return false;
        
        // 优先通过ID判断
        const chatId = chatObj.id?._serialized || chatObj.id;
        if (String(chatId).includes('@g.us')) {
            return true;
        }
        
        // 辅助检查其他安全属性
        try {
            // 检查kind属性
            const kind = chatObj.hasOwnProperty('kind') ? chatObj.kind : null;
            if (kind === 'group') return true;
            
            // 检查id.server属性
            if (chatObj.id && chatObj.id.hasOwnProperty('server') && chatObj.id.server === 'g.us') {
                return true;
            }
        } catch (e) {
            // 忽略错误，保持原判断
        }
        
        return false;
    }
    
    /**
     * 安全判断是否为用户联系人
     */
    function safeIsUser(contactObj) {
        if (!contactObj) return false;
        
        const contactId = contactObj.id?._serialized || contactObj.id;
        const typeInfo = getContactTypeFromId(contactId);
        
        return typeInfo.isUser && !typeInfo.isGroup;
    }
    
    /**
     * 安全获取聊天/联系人名称
     */
    function safeName(obj) {
        if (!obj) return 'Unknown';
        
        // 尝试多种名称属性，使用安全访问
        const name = ultraSafeGetProperty(obj, 'pushname', '') || 
                    ultraSafeGetProperty(obj, 'name', '') || 
                    ultraSafeGetProperty(obj, 'formattedTitle', '') || 
                    ultraSafeGetProperty(obj, 'formattedName', '') || 
                    'Unknown';
        
        return name;
    }
    
    /**
     * 全局递归检测和修复工具
     */
    function createRecursionSafeWrapper(obj, dangerousProps = ['isGroup', 'isUser', 'isMe', 'isFromMe', 'isNotification', 'isGroupMsg']) {
        if (!obj || typeof obj !== 'object') return obj;
        
        const wrapper = {};
        
        // 复制所有安全属性
        for (const key in obj) {
            if (obj.hasOwnProperty(key) && !dangerousProps.includes(key)) {
                try {
                    wrapper[key] = obj[key];
                } catch (e) {
                    // 跳过无法访问的属性
                }
            }
        }
        
        // 为危险属性提供安全访问器
        dangerousProps.forEach(prop => {
            Object.defineProperty(wrapper, prop, {
                get: function() {
                    try {
                        // 使用超级安全访问
                        return ultraSafeGetProperty(obj, prop, false);
                    } catch (e) {
                        console.warn(`[SafeProperty] 安全访问 ${prop} 失败:`, e.message);
                        return false;
                    }
                },
                enumerable: true,
                configurable: true
            });
        });
        
        return wrapper;
    }
    
    /**
     * 批量修复消息对象数组
     */
    function safeFixMessageArray(messages) {
        if (!Array.isArray(messages)) return messages;
        
        return messages.map(msg => {
            if (!msg || typeof msg !== 'object') return msg;
            
            // 创建安全的消息对象
            const safeMsg = createRecursionSafeWrapper(msg);
            
            // 添加安全的类型判断方法
            safeMsg.safeIsGroup = function() {
                const msgId = this.id?._serialized || this.id || this.from;
                return String(msgId).includes('@g.us');
            };
            
            safeMsg.safeIsFromMe = function() {
                return ultraSafeGetProperty(msg, 'isFromMe', false) || 
                       ultraSafeGetProperty(msg, 'fromMe', false);
            };
            
            return safeMsg;
        });
    }
    
    // 暴露到全局对象
    window.SafeProperty = {
        ultraSafeGetProperty,
        getContactTypeFromId,
        safeIsGroup,
        safeIsUser,
        safeName,
        createRecursionSafeWrapper,
        safeFixMessageArray
    };
    
    // 全局递归修复函数
    window.safeFixRecursion = createRecursionSafeWrapper;
    window.safeFixMessages = safeFixMessageArray;
    
    console.log('[SafeProperty] 🛡️ 安全属性访问工具已加载（增强版）');
    
})();
