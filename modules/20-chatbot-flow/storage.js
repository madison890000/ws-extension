/**
 * Chatbot Flow Module - Storage
 * 数据存储管理
 */

class ChatbotFlowStorage {
    constructor() {
        // 使用统一的 API 配置
        this.apiBaseUrl = window.API_CONFIG?.baseURL ? 
            `${window.API_CONFIG.baseURL}/s_flow/` : 
            'https://wup.plus/s_flow/';
        this.userId = null;
    }

    /**
     * 初始化存储
     * 智能等待 WhatsApp Web 和 WUPE API 准备就绪
     */
    async init() {
        
        // 等待 WUPE API 准备就绪
        await this.waitForWUPE();
        
        // 监听 mEandMe 更新事件
        window.addEventListener('mEandMeUpdated', (event) => {
            // event.detail.user 可能是字符串或对象
            let newUserId;
            if (typeof event.detail.user === 'string') {
                // 如果是字符串（如 "85264391531"）
                newUserId = event.detail.user.includes('@') ? event.detail.user : (event.detail.user + '@c.us');
            } else if (event.detail.user && typeof event.detail.user === 'object') {
                // 如果是对象
                newUserId = event.detail.user._serialized || (event.detail.user.user + '@c.us');
            } else {
                // 如果无法从event获取，直接从window.mEandMe读取
                if (window.mEandMe && window.mEandMe.user !== '0000000000') {
                    newUserId = window.mEandMe._serialized || (window.mEandMe.user + '@c.us');
                }
            }
            
            if (newUserId && newUserId !== this.userId && !newUserId.startsWith('temp_')) {
                console.log('[ChatbotFlow] 🔄 检测到用户信息更新:', newUserId);
                this.userId = newUserId;
                localStorage.setItem('chatbot_flow_user_id', newUserId);
            }
        });
        
        // 获取用户ID
        this.userId = this.getUserId();
        
        // 如果获取到的是临时ID，尝试定期重新获取真实ID
        if (this.userId && this.userId.startsWith('temp_')) {
            console.warn('[ChatbotFlow] 当前使用临时ID，将定期尝试获取真实用户ID');
            this.startUserIdPolling();
        }
        
    }

    /**
     * 等待 WUPE API 准备就绪
     * 优先监听事件，超时后使用降级方案
     */
    async waitForWUPE() {
        return new Promise((resolve) => {
            // 如果 WUPE 已经准备好，直接返回
            if (typeof WUPE !== 'undefined' && WUPE._isFullyInitialized) {
                console.log('[ChatbotFlow] ✅ WUPE API 已准备就绪（已初始化）');
                resolve(true);
                return;
            }

            // 方法1：监听 wupeReady 事件（推荐）
            const onWupeReady = () => {
                console.log('[ChatbotFlow] ✅ WUPE API 准备就绪（通过事件）');
                clearTimeout(timeoutId);
                resolve(true);
            };
            
            window.addEventListener('wupeReady', onWupeReady, { once: true });

            // 方法2：轮询检查（作为备用）
            let attempts = 0;
            const maxAttempts = 60; // 增加到60秒，给WUPE足够时间初始化
            
            const checkWUPE = () => {
                attempts++;
                
                // 检查 WUPE 是否可用（不检查用户ID）
                if (typeof WUPE !== 'undefined' && WUPE.wa && typeof WUPE.wa.getMaybeMeUser === 'function') {
                    window.removeEventListener('wupeReady', onWupeReady);
                    clearTimeout(timeoutId);
                    resolve(true);
                    return;
                }
                
                // 超时
                if (attempts >= maxAttempts) {
                    console.warn('[ChatbotFlow] ⚠️ WUPE API 等待超时，继续使用降级方案');
                    window.removeEventListener('wupeReady', onWupeReady);
                    clearTimeout(timeoutId);
                    resolve(false);
                    return;
                }
                
                // 继续等待
                timeoutId = setTimeout(checkWUPE, 1000);
            };
            
            let timeoutId = setTimeout(checkWUPE, 1000);
        });
    }

    /**
     * 定期轮询真实用户ID
     * 当初始化时无法获取真实ID时使用
     */
    startUserIdPolling() {
        let attempts = 0;
        const maxAttempts = 10; // 最多尝试10次
        
        const pollInterval = setInterval(() => {
            attempts++;
            
            const newUserId = this.getUserId();
            
            // 如果获取到了真实ID
            if (newUserId && !newUserId.startsWith('temp_')) {
                console.log('[ChatbotFlow] ✅ 成功获取真实用户ID:', newUserId);
                this.userId = newUserId;
                
                // 缓存到localStorage
                localStorage.setItem('chatbot_flow_user_id', newUserId);
                
                clearInterval(pollInterval);
            }
            
            // 达到最大尝试次数
            if (attempts >= maxAttempts) {
                console.warn('[ChatbotFlow] ⚠️ 无法获取真实用户ID，将继续使用临时ID');
                clearInterval(pollInterval);
            }
        }, 3000); // 每3秒尝试一次
    }

    /**
     * 获取用户ID
     * 使用原版 WhatsUp 的方法：优先从全局 mEandMe 变量获取
     * 不使用多重降级方案，保持代码简洁
     * @returns {string} 用户ID（格式: 手机号@c.us）
     */
    getUserId() {
        // 方法1：使用全局 mEandMe 变量（主要方法）
        if (window.mEandMe && window.mEandMe.user && window.mEandMe.user !== '0000000000') {
            const userId = window.mEandMe._serialized || (window.mEandMe.user + '@c.us');
            console.log('[ChatbotFlow] ✅ 使用 WhatsApp 账号:', userId);
            localStorage.setItem('chatbot_flow_user_id', userId);
            return userId;
        }
        
        // 方法2：使用 mEandMe22（兼容变量）
        if (window.mEandMe22 && window.mEandMe22.user && window.mEandMe22.user !== '0000000000') {
            const userId = window.mEandMe22._serialized || (window.mEandMe22.user + '@c.us');
            console.log('[ChatbotFlow] ✅ 使用 WhatsApp 账号:', userId);
            localStorage.setItem('chatbot_flow_user_id', userId);
            return userId;
        }
        
        // 方法3：使用缓存（如果之前成功获取过）
        const cachedUserId = localStorage.getItem('chatbot_flow_user_id');
        if (cachedUserId && 
            !cachedUserId.startsWith('temp_') &&
            cachedUserId.includes('@c.us')) {
            console.log('[ChatbotFlow] ♻️ 使用缓存的账号:', cachedUserId);
            return cachedUserId;
        }
        
        // 无法获取：使用临时ID，等待后续轮询获取真实ID
        const tempUserId = 'temp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        console.log('[ChatbotFlow] ⏳ WhatsApp 正在初始化，暂时使用临时ID...');
        
        return tempUserId;
    }

    /**
     * 保存流程到服务器
     * @param {Object} drawflowData - Drawflow 数据
     * @param {Array} savedMessages - 保存的消息列表
     * @returns {Promise<Object>} 保存结果
     */
    async saveFlow(drawflowData, savedMessages = []) {
        try {
            // 步骤1：确保有有效的用户ID（每次保存时重新检查）
            if (!this.userId || this.userId.startsWith('temp_') || this.userId === '0000000000') {
                console.log('[ChatbotFlow] 🔄 保存前重新获取用户ID...');
                this.userId = this.getUserId();
            }
            
            // 验证用户ID
            if (!this.userId) {
                throw new Error('无法获取用户ID，请刷新页面后重试');
            }
            
            // 警告：使用临时ID
            if (this.userId.startsWith('temp_')) {
                console.warn('[ChatbotFlow] ⚠️ 正在使用临时用户ID保存，数据可能无法在其他设备访问');
            }
            
            // 步骤2：准备保存数据
            const url = `${this.apiBaseUrl}${this.userId}`;
            const data = {
                drawflow: drawflowData,
                msgsalvas: savedMessages,
                userId: this.userId,
                license: window.Z || '',
                timestamp: Date.now(),
                version: '1.0'
            };
            
            console.log('[ChatbotFlow] 💾 正在保存流程...');
            console.log('  - URL:', url);
            console.log('  - 用户ID:', this.userId);
            console.log('  - 许可证:', window.Z ? '有效' : '无');
            
            // 步骤3：发送到服务器（移除自定义头，避免CORS问题）
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Accept': 'application/json, text/plain, */*',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
            
            // 步骤4：检查响应
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`服务器错误 ${response.status}: ${errorText || response.statusText}`);
            }
            
            const result = await response.text();
            console.log('[ChatbotFlow] ✅ 服务器保存成功:', result);
            
            // 步骤5：同时保存到本地作为备份
            this.saveToLocal(data);
            
            return {
                success: true,
                message: typeof getChatbotFlowText === 'function' ? getChatbotFlowText('saveSuccess') : 'Flow saved successfully',
                userId: this.userId,
                isTemporary: this.userId.startsWith('temp_'),
                data: result
            };
            
        } catch (error) {
            console.error('[ChatbotFlow] ❌ 保存失败:', error);
            
            // 错误时仍然保存到本地
            try {
                this.saveToLocal({ 
                    drawflow: drawflowData, 
                    msgsalvas: savedMessages,
                    timestamp: Date.now()
                });
                console.log('[ChatbotFlow] ✅ 已保存到本地缓存');
            } catch (localError) {
                console.error('[ChatbotFlow] ❌ 本地保存也失败:', localError);
            }
            
            // 返回详细错误信息
            return {
                success: false,
                message: error.message,
                savedLocally: true,
                userId: this.userId || '未知',
                error: {
                    name: error.name,
                    message: error.message,
                    stack: error.stack
                }
            };
        }
    }

    /**
     * 从服务器加载流程
     * @returns {Promise<Object>} 流程数据
     */
    async loadFlow() {
        try {
            // 检查并更新用户ID（可能在初始化后才获取到真实ID）
            if (!this.userId || this.userId.startsWith('temp_') || this.userId === '0000000000') {
                console.log('[ChatbotFlow] 🔄 用户ID无效，重新获取...');
                this.userId = this.getUserId();
            }
            
            // 再次检查用户ID
            if (!this.userId || this.userId.startsWith('temp_') || this.userId === '0000000000') {
                console.log('[ChatbotFlow] 💡 用户ID仍然无效，跳过服务器加载，直接使用本地数据');
                return this.loadFromLocal();
            }
            
            const url = `${this.apiBaseUrl}${this.userId}`;
            console.log('[ChatbotFlow] Loading flow from server:', url);

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json'
                }
            });
            
            // 404表示服务器没有数据，不是错误
            if (response.status === 404) {
                console.log('[ChatbotFlow] 💡 服务器无数据，使用本地数据或空白流程');
                return this.loadFromLocal();
            }
            
            if (!response.ok) {
                console.warn(`[ChatbotFlow] ⚠️ 服务器返回 ${response.status}，使用本地数据`);
                return this.loadFromLocal();
            }
            
            const result = await response.text();
            console.log('[ChatbotFlow] Server response:', result.substring(0, 200) + '...');

            let flowData;
            try {
                flowData = JSON.parse(result);
            } catch (e) {
                // 如果服务器响应不是JSON，尝试从本地加载
                console.warn('[ChatbotFlow] Server response not JSON, loading from local');
                return this.loadFromLocal();
            }

            // 解析服务器返回的数据格式
            // 服务器返回格式: { success: true, data: {...} } 或 { success: true, data: null }
            // data 内容: { drawflow: {...}, msgsalvas: [...] }
            let parsedData = {
                drawflow: null,
                msgsalvas: []
            };
            
            // 检查是否是 { success, data } 格式的响应
            if (flowData.success !== undefined) {
                // 服务器 API 响应格式
                if (!flowData.data || flowData.data === null) {
                    // 服务器没有保存的数据，使用本地数据
                    console.log('[ChatbotFlow] 💡 服务器无保存数据，使用本地数据');
                    return this.loadFromLocal();
                }
                
                // 从 data 字段提取流程数据
                const serverData = flowData.data;
                if (serverData.drawflow) {
                    parsedData.drawflow = serverData.drawflow;
                    parsedData.msgsalvas = serverData.msgsalvas || serverData.messages || [];
                } else if (typeof serverData === 'object' && serverData.drawflow === undefined) {
                    // serverData 本身可能就是 drawflow 数据
                    parsedData.drawflow = serverData;
                    parsedData.msgsalvas = [];
                }
            } else if (flowData.drawflow) {
                // 直接包含drawflow字段的格式
                parsedData.drawflow = flowData.drawflow;
                parsedData.msgsalvas = flowData.msgsalvas || flowData.messages || [];
            } else if (typeof flowData === 'object' && flowData.drawflow === undefined) {
                // 整个对象就是drawflow数据（兼容旧格式）
                parsedData.drawflow = flowData;
                parsedData.msgsalvas = [];
            }
            
            // 验证drawflow数据结构
            if (!parsedData.drawflow || !parsedData.drawflow.drawflow) {
                console.log('[ChatbotFlow] 💡 服务器数据为空或格式不匹配，使用本地数据');
                return this.loadFromLocal();
            }

            console.log('[ChatbotFlow] ✅ Flow loaded from server');
            console.log('[ChatbotFlow] Drawflow nodes count:', Object.keys(parsedData.drawflow.drawflow?.Home?.data || {}).length);
            
            return {
                success: true,
                data: parsedData,
                source: 'server'
            };

        } catch (error) {
            console.log('[ChatbotFlow] ⚠️ 服务器加载失败，使用本地数据:', error.message);
            
            // 错误时从本地加载（静默处理，不显示错误）
            return this.loadFromLocal();
        }
    }

    /**
     * 保存到本地存储
     * @param {Object} data - 要保存的数据
     */
    saveToLocal(data) {
        try {
            const key = `chatbot_flow_${this.userId}`;
            localStorage.setItem(key, JSON.stringify(data));
            console.log('[ChatbotFlow] Saved to local storage:', key);
        } catch (error) {
            console.error('[ChatbotFlow] Error saving to local:', error);
        }
    }

    /**
     * 从本地存储加载
     * @returns {Object} 流程数据
     */
    loadFromLocal() {
        try {
            const key = `chatbot_flow_${this.userId}`;
            const data = localStorage.getItem(key);
            
            if (data) {
                console.log('[ChatbotFlow] Loaded from local storage:', key);
                return {
                    success: true,
                    data: JSON.parse(data),
                    source: 'local'
                };
            }

            return {
                success: false,
                data: {
                    drawflow: { drawflow: { Home: { data: {} } } },
                    msgsalvas: []
                },
                source: 'empty'
            };

        } catch (error) {
            console.error('[ChatbotFlow] Error loading from local:', error);
            return {
                success: false,
                data: {
                    drawflow: { drawflow: { Home: { data: {} } } },
                    msgsalvas: []
                },
                source: 'error'
            };
        }
    }

    /**
     * 删除流程
     * @returns {Promise<boolean>} 删除结果
     */
    async deleteFlow() {
        try {
            const url = `${this.apiBaseUrl}${this.userId}`;
            
            const response = await fetch(url, {
                method: 'DELETE',
                headers: {
                    'Accept': 'application/json, text/plain, */*',
                    'Content-Type': 'application/json'
                }
            });

            // 同时删除本地数据
            const key = `chatbot_flow_${this.userId}`;
            localStorage.removeItem(key);

            // 检查响应状态
            if (response.ok) {
                console.log('[ChatbotFlow] ✅ 服务器和本地数据都已删除');
            } else if (response.status === 404) {
                // 404 表示服务器本来就没有数据，本地数据已删除，也算成功
                console.log('[ChatbotFlow] 💡 服务器无数据，本地数据已删除');
            } else {
                console.warn(`[ChatbotFlow] ⚠️ 服务器删除返回 ${response.status}，但本地数据已删除`);
            }
            
            return true;

        } catch (error) {
            // 网络错误时，仍然尝试删除本地数据
            console.error('[ChatbotFlow] ⚠️ 服务器删除失败:', error.message);
            try {
                const key = `chatbot_flow_${this.userId}`;
                localStorage.removeItem(key);
                console.log('[ChatbotFlow] 💡 本地数据已删除');
                return true;
            } catch (localError) {
                console.error('[ChatbotFlow] ❌ 本地数据删除也失败:', localError);
                return false;
            }
        }
    }

    /**
     * 获取保存的消息列表
     * @returns {Array} 保存的消息列表
     */
    getSavedMessages() {
        try {
            const messages = localStorage.getItem('TodasAsMsgsQueForamSalvas');
            return messages ? JSON.parse(messages) : [];
        } catch (error) {
            console.error('[ChatbotFlow] Error getting saved messages:', error);
            return [];
        }
    }

    /**
     * 清除所有数据
     */
    clearAll() {
        const key = `chatbot_flow_${this.userId}`;
        localStorage.removeItem(key);
        console.log('[ChatbotFlow] All data cleared');
    }
}

// 创建全局实例
if (typeof window !== 'undefined') {
    window.chatbotFlowStorage = new ChatbotFlowStorage();
}

