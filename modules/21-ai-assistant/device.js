/**
 * A.I. Assistant Module - Device Management
 * 设备管理模块
 */

const AIAssistantDevice = {
    /**
     * 初始化设备管理模块
     */
    init() {
        console.log('[AIAssistantDevice] Device management module initialized');
        // 可以在这里添加初始化逻辑，如果需要的话
    },
    
    /**
     * 连接设备
     * @param {string} number - 手机号码
     * @returns {Promise<Object>} 连接结果
     */
    async connectDevice(number) {
        try {
            console.log('Connecting device...', { number });
            
            const licenseId = this.getLicenseId();
            if (!licenseId) {
                throw new Error('License ID not found');
            }
            
            // 使用统一的 API 配置
            const apiUrl = window.API_CONFIG?.endpoints.devices.connectDevice(number) || `https://wup.plus/s_conecta/${number}`;
            const response = await fetch(`${apiUrl}?lid=${licenseId}`, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json, text/plain, */*'
                }
            });
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Device connection failed: ${response.status} - ${errorText}`);
            }
            
            const data = await response.json();
            console.log('Device connection response:', data);
            
            return {
                success: true,
                qr: data.qr,
                number: data.number || '',
                online: data.online || false,
                message: 'Device connection initiated'
            };
        } catch (error) {
            console.error('Device connection failed:', error);
            return {
                success: false,
                error: error.message,
                qr: null,
                number: '',
                online: false
            };
        }
    },
    
    /**
     * 断开设备
     * @param {string} number - 手机号码
     * @returns {Promise<Object>} 断开结果
     */
    async disconnectDevice(number) {
        try {
            console.log('Disconnecting device...', { number });
            
            // 使用统一的 API 配置
            const apiUrl = window.API_CONFIG?.endpoints.devices.disconnectDevice(number) || `https://wup.plus/s_desconecta/${number}`;
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Accept': 'application/json, text/plain, */*'
                }
            });
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Device disconnection failed: ${response.status} - ${errorText}`);
            }
            
            console.log('Device disconnected successfully');
            
            return {
                success: true,
                message: 'Device disconnected successfully'
            };
        } catch (error) {
            console.error('Device disconnection failed:', error);
            return {
                success: false,
                error: error.message
            };
        }
    },
    
    /**
     * 获取设备状态
     * @param {string} number - 手机号码
     * @returns {Promise<Object>} 设备状态
     */
    async getDeviceStatus(number) {
        try {
            console.log('Getting device status...', { number });
            
            const licenseId = this.getLicenseId();
            if (!licenseId) {
                throw new Error('License ID not found');
            }
            
            // 使用统一的 API 配置
            const apiUrl = window.API_CONFIG?.endpoints.devices.connectDevice(number) || `https://wup.plus/s_conecta/${number}`;
            const response = await fetch(`${apiUrl}?lid=${licenseId}`, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json, text/plain, */*'
                }
            });
            
            if (!response.ok) {
                throw new Error(`Device status check failed: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('Device status:', data);
            
            return {
                success: true,
                online: data.online || false,
                number: data.number || number,
                qr: data.qr || null,
                status: data.status || 'unknown',
                lastSeen: data.lastSeen || null
            };
        } catch (error) {
            console.error('Device status check failed:', error);
            return {
                success: false,
                error: error.message,
                online: false,
                number: number,
                qr: null,
                status: 'error'
            };
        }
    },
    
    /**
     * 获取QR码
     * @param {string} number - 手机号码
     * @returns {Promise<string>} QR码数据
     */
    async getQRCode(number) {
        try {
            console.log('Getting QR code...', { number });
            
            // 使用统一的 API 配置
            const apiUrl = window.API_CONFIG?.endpoints.devices.loginQR(number) || `https://wup.plus/loginb/${number}`;
            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json, text/plain, */*'
                }
            });
            
            if (!response.ok) {
                throw new Error(`QR code generation failed: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('QR code generated');
            
            return data.qr;
        } catch (error) {
            console.error('QR code generation failed:', error);
            return null;
        }
    },
    
    /**
     * 检查设备是否在线
     * @param {string} number - 手机号码
     * @returns {Promise<boolean>} 是否在线
     */
    async isDeviceOnline(number) {
        try {
            const status = await this.getDeviceStatus(number);
            return status.success && status.online;
        } catch (error) {
            console.error('Failed to check device online status:', error);
            return false;
        }
    },
    
    /**
     * 获取所有设备列表
     * @returns {Promise<Array>} 设备列表
     */
    async getAllDevices() {
        try {
            console.log('Getting all devices...');
            
            const licenseId = this.getLicenseId();
            if (!licenseId) {
                throw new Error('License ID not found');
            }
            
            const response = await fetch(`https://wup.plus/devices/?lid=${licenseId}`, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json, text/plain, */*'
                }
            });
            
            if (!response.ok) {
                throw new Error(`Failed to get devices: ${response.status}`);
            }
            
            const devices = await response.json();
            console.log('Devices fetched:', devices.length);
            
            return devices;
        } catch (error) {
            console.error('Failed to get devices:', error);
            return [];
        }
    },
    
    /**
     * 切换设备
     * @param {string} number - 手机号码
     * @returns {Promise<Object>} 切换结果
     */
    async switchDevice(number) {
        try {
            console.log('Switching device...', { number });
            
            // 检查设备是否在线
            const isOnline = await this.isDeviceOnline(number);
            if (!isOnline) {
                throw new Error('Device is not online');
            }
            
            // 更新当前设备
            await this.setCurrentDevice(number);
            
            return {
                success: true,
                message: 'Device switched successfully',
                currentDevice: number
            };
        } catch (error) {
            console.error('Device switch failed:', error);
            return {
                success: false,
                error: error.message
            };
        }
    },
    
    /**
     * 设置当前设备
     * @param {string} number - 手机号码
     */
    async setCurrentDevice(number) {
        try {
            await chrome.storage.local.set({
                'ai_assistant_current_device': number
            });
            console.log('Current device set to:', number);
        } catch (error) {
            console.error('Failed to set current device:', error);
        }
    },
    
    /**
     * 获取当前设备
     * @returns {Promise<string>} 当前设备号码
     */
    async getCurrentDevice() {
        try {
            const result = await chrome.storage.local.get('ai_assistant_current_device');
            return result.ai_assistant_current_device || null;
        } catch (error) {
            console.error('Failed to get current device:', error);
            return null;
        }
    },
    
    /**
     * 监控设备状态
     * @param {string} number - 手机号码
     * @param {Function} callback - 状态变化回调
     * @returns {Object} 监控控制器
     */
    monitorDeviceStatus(number, callback) {
        let isMonitoring = true;
        let lastStatus = null;
        
        const checkStatus = async () => {
            if (!isMonitoring) return;
            
            try {
                const status = await this.getDeviceStatus(number);
                
                if (status.success && status.online !== lastStatus) {
                    lastStatus = status.online;
                    callback(status);
                }
            } catch (error) {
                console.error('Device monitoring error:', error);
            }
            
            if (isMonitoring) {
                setTimeout(checkStatus, 5000); // 每5秒检查一次
            }
        };
        
        // 开始监控
        checkStatus();
        
        // 返回停止监控的函数
        return {
            stop: () => {
                isMonitoring = false;
            }
        };
    },
    
    /**
     * 验证手机号码格式
     * @param {string} number - 手机号码
     * @returns {boolean} 是否有效
     */
    validatePhoneNumber(number) {
        if (!number || typeof number !== 'string') {
            return false;
        }
        
        // 移除所有非数字字符
        const cleanNumber = number.replace(/\D/g, '');
        
        // 检查长度（通常10-15位）
        if (cleanNumber.length < 10 || cleanNumber.length > 15) {
            return false;
        }
        
        return true;
    },
    
    /**
     * 格式化手机号码
     * @param {string} number - 手机号码
     * @returns {string} 格式化后的号码
     */
    formatPhoneNumber(number) {
        if (!this.validatePhoneNumber(number)) {
            throw new Error('Invalid phone number format');
        }
        
        // 移除所有非数字字符
        const cleanNumber = number.replace(/\D/g, '');
        
        // 如果以0开头，移除0
        if (cleanNumber.startsWith('0')) {
            return cleanNumber.substring(1);
        }
        
        return cleanNumber;
    },
    
    /**
     * 获取许可证ID
     * @returns {string} 许可证ID
     */
    getLicenseId() {
        return localStorage.getItem('wup_license_key') || 
               localStorage.getItem('wup_license_id') || 
               null;
    },
    
    /**
     * 处理设备连接错误
     * @param {Error} error - 错误对象
     * @returns {string} 用户友好的错误消息
     */
    handleConnectionError(error) {
        const errorMessage = error.message.toLowerCase();
        
        if (errorMessage.includes('license')) {
            return '许可证验证失败，请检查您的许可证状态';
        } else if (errorMessage.includes('network')) {
            return '网络连接失败，请检查您的网络连接';
        } else if (errorMessage.includes('timeout')) {
            return '连接超时，请重试';
        } else if (errorMessage.includes('unauthorized')) {
            return '未授权访问，请检查您的权限';
        } else {
            return '设备连接失败：' + error.message;
        }
    },
    
    /**
     * 获取设备连接历史
     * @returns {Promise<Array>} 连接历史
     */
    async getConnectionHistory() {
        try {
            const result = await chrome.storage.local.get('ai_assistant_connection_history');
            return result.ai_assistant_connection_history || [];
        } catch (error) {
            console.error('Failed to get connection history:', error);
            return [];
        }
    },
    
    /**
     * 记录设备连接
     * @param {string} number - 手机号码
     * @param {string} status - 连接状态
     * @param {string} action - 操作类型
     */
    async recordConnection(number, status, action) {
        try {
            const history = await this.getConnectionHistory();
            const record = {
                number: number,
                status: status,
                action: action,
                timestamp: new Date().toISOString()
            };
            
            history.unshift(record);
            
            // 只保留最近50条记录
            if (history.length > 50) {
                history.splice(50);
            }
            
            await chrome.storage.local.set({
                'ai_assistant_connection_history': history
            });
            
            console.log('Connection recorded:', record);
        } catch (error) {
            console.error('Failed to record connection:', error);
        }
    }
};

// 导出到全局作用域（浏览器环境）
if (typeof window !== 'undefined') {
    window.AIAssistantDevice = AIAssistantDevice;
}

// 同时支持 Node.js 环境（用于测试）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIAssistantDevice;
}
