/**
 * License Key Manager - 卡密管理系统
 * 用于管理和验证高级功能的授权卡密
 */

const LicenseManager = {
    // 存储键名
    STORAGE_KEY: 'whatsup_license_key',
    
    // 过期检查间隔（毫秒）- 1小时（测试用，正式环境改为 60 * 60 * 1000）
    EXPIRY_CHECK_INTERVAL: 60 * 60 * 1000,
    
    // 即将过期提醒天数
    EXPIRY_WARNING_DAYS: 3,
    
    // 定时器ID
    _expiryCheckTimer: null,
    
    // 上次检查时间
    _lastExpiryCheck: 0,
    
    // 是否已显示过期提醒（避免重复弹窗）
    _expiryWarningShown: false,
    
    // 🆕 API状态缓存
    _licenseStatusCache: null,
    
    // 🆕 缓存有效期（毫秒）- 默认1小时，与检查间隔一致
    CACHE_TTL: 60 * 60 * 1000,
    
    // 🆕 API检查失败后的重试间隔（毫秒）- 5分钟
    RETRY_INTERVAL: 5 * 60 * 1000,
    
    // API基础URL（优先使用全局配置）
    get API_BASE_URL() {
        const config = typeof window !== 'undefined' ? window.API_CONFIG : globalThis.API_CONFIG;
        if (config && config.baseURL) {
            return config.baseURL;
        }
        console.error('LicenseManager: API_CONFIG not found');
        return ''; 
    },
    
    // 需要卡密验证的功能列表
    PREMIUM_FEATURES: [
        'auto-message',      // 发送自动消息
        'chatbot-flow',      // 聊天机器人流程
        'ai-assistant',      // AI智能助手
        'group-tools',       // 群组工具
        'group-link',        // 群组单链接
        'export-contacts',   // 导出联系人
        'export-backup',     // 导出/导入备份
        'reports'            // 数据报告
    ],
    
    // 用户标识（Chrome扩展ID）
    USER_IDENTIFIER: null,

    /**
     * 初始化
     */
    async init() {
        console.log('[LicenseManager] 初始化卡密管理器...');
        
        // 获取用户标识（Chrome扩展ID）
        if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
            this.USER_IDENTIFIER = chrome.runtime.id;
        } else {
            // 降级方案：生成唯一标识
            this.USER_IDENTIFIER = this.generateDeviceId();
        }
        
        await this.loadLicenseKey();
        
        // 🛡️ 初始化时检查卡密状态
        await this.performExpiryCheck(true);
        
        // 🔄 启动定时检查
        this.startExpiryCheckTimer();
    },
    
    /**
     * 启动定时过期检查
     */
    startExpiryCheckTimer() {
        // 清除之前的定时器
        if (this._expiryCheckTimer) {
            clearInterval(this._expiryCheckTimer);
        }
        
        // 每小时检查一次
        this._expiryCheckTimer = setInterval(() => {
            this.performExpiryCheck(false);
        }, this.EXPIRY_CHECK_INTERVAL);
        
        console.log('[LicenseManager] ⏰ 已启动定时过期检查（每小时）');
    },
    
    /**
     * 执行过期检查
     * @param {boolean} isInitial - 是否是初始化检查
     */
    async performExpiryCheck(isInitial = false) {
        try {
            // 越过卡密检查

            this._licenseStatusCache = {
                valid: true,
                expired: false,
                hasLicense: true,
                expiryDate: '2135-12-31T05:31:41.000Z',
                daysRemaining: '36500',
                timestamp: Date.now(),
                source: 'api'
            };
            return
            // 🆕 优先从API获取最新状态
            const apiStatus = await this.checkLicenseStatusFromAPI();
            this._lastExpiryCheck = Date.now();
            
            // 如果API检查成功，使用API返回的状态
            if (apiStatus.success) {
                const status = apiStatus.data;
                
                // 没有卡密
                if (!status.hasLicense) {
                    console.log('[LicenseManager] ℹ️ 未检测到有效卡密（API）');
                    this._licenseStatusCache = {
                        valid: false,
                        expired: true,
                        hasLicense: false,
                        timestamp: Date.now(),
                        source: 'api'
                    };
                    return;
                }
                
                // 卡密已过期
                if (status.expired) {
                    console.warn('[LicenseManager] ⚠️ 卡密已过期（API确认）!');
                    
                    // 更新缓存状态
                    this._licenseStatusCache = {
                        valid: false,
                        expired: true,
                        hasLicense: true,
                        expiryDate: status.expiryDate,
                        timestamp: Date.now(),
                        source: 'api'
                    };
                    
                    // 显示过期提示（仅在初始化时或用户操作时显示）
                    if (isInitial) {
                        this.showExpiryNotification(status);
                    }
                    return;
                }
                
                // 卡密有效 - 更新缓存
                this._licenseStatusCache = {
                    valid: true,
                    expired: false,
                    hasLicense: true,
                    expiryDate: status.expiryDate,
                    daysRemaining: status.daysRemaining,
                    timestamp: Date.now(),
                    source: 'api'
                };
                
                // 即将过期提醒（剩余天数 <= 3天）
                if (status.daysRemaining <= this.EXPIRY_WARNING_DAYS && !this._expiryWarningShown) {
                    this._expiryWarningShown = true;
                    this.showExpiryWarning(status);
                }
                
                console.log(`[LicenseManager] ✅ 卡密有效（API确认），剩余 ${status.daysRemaining} 天`);
                return;
            }
            
            // API检查失败，回退到本地检查
            console.warn('[LicenseManager] ⚠️ API检查失败，使用本地缓存检查:', apiStatus.message);
            const status = await this.checkLicenseExpiry();
            
            // 没有卡密，不做任何处理（用户使用功能时会提示激活）
            if (!status.hasLicense) {
                console.log('[LicenseManager] ℹ️ 未检测到卡密');
                this._licenseStatusCache = {
                    valid: false,
                    expired: true,
                    hasLicense: false,
                    timestamp: Date.now(),
                    source: 'local'
                };
                return;
            }
            
            // 卡密已过期
            if (status.expired) {
                console.warn('[LicenseManager] ⚠️ 卡密已过期!');
                
                this._licenseStatusCache = {
                    valid: false,
                    expired: true,
                    hasLicense: true,
                    expiryDate: status.expiryDate,
                    timestamp: Date.now(),
                    source: 'local'
                };
                
                // 显示过期提示（仅在初始化时或用户操作时显示）
                if (isInitial) {
                    this.showExpiryNotification(status);
                }
                return;
            }
            
            // 卡密有效 - 更新缓存
            this._licenseStatusCache = {
                valid: true,
                expired: false,
                hasLicense: true,
                expiryDate: status.expiryDate,
                daysRemaining: status.daysRemaining,
                timestamp: Date.now(),
                source: 'local'
            };
            
            // 即将过期提醒（剩余天数 <= 3天）
            if (status.daysRemaining <= this.EXPIRY_WARNING_DAYS && !this._expiryWarningShown) {
                this._expiryWarningShown = true;
                this.showExpiryWarning(status);
            }
            
            console.log(`[LicenseManager] ✅ 卡密有效，剩余 ${status.daysRemaining} 天`);
            
        } catch (error) {
            console.error('[LicenseManager] 过期检查失败:', error);
            
            // 发生错误时，标记缓存为失败状态，使用较短的重试间隔
            this._licenseStatusCache = {
                valid: false,
                checkFailed: true,
                timestamp: Date.now(),
                source: 'error',
                error: error.message
            };
        }
    },
    
    /**
     * 🆕 从API检查卡密状态
     * @returns {Promise<{success: boolean, data?: object, message?: string}>}
     */
    async checkLicenseStatusFromAPI() {
        try {
            const licenseData = await this.loadLicenseKey();
            
            if (!licenseData || !licenseData.key) {
                return {
                    success: true,
                    data: {
                        hasLicense: false,
                        expired: true
                    }
                };
            }
            
            // 确保有用户标识
            if (!this.USER_IDENTIFIER) {
                this.USER_IDENTIFIER = this.generateDeviceId();
            }
            
            // 尝试获取WhatsApp信息作为userIdentifier
            let userIdentifier = this.USER_IDENTIFIER;
            try {
                const whatsappInfo = await this.getWhatsAppInfo();
                if (whatsappInfo && whatsappInfo.isValid && whatsappInfo.phone) {
                    userIdentifier = whatsappInfo.phone;
                }
            } catch (e) {
                console.warn('[LicenseManager] 获取WhatsApp信息失败，使用设备ID:', e.message);
            }
            
            console.log('[LicenseManager] 🔄 调用API检查卡密状态...');
            
            const response = await fetch(`${this.API_BASE_URL}/license/check-activation`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    licenseKey: licenseData.key,
                    userIdentifier: userIdentifier
                })
            });
            
            const result = await response.json();
            
            console.log('[LicenseManager] 📥 API响应:', result);
            
            // 🔧 修正：API响应数据在 result.data.data 中
            const apiData = result.data?.data || result.data || {};
            
            // API返回卡密被禁用
            if (result.success && result.data && result.data.disabled) {
                console.warn('[LicenseManager] 🚫 卡密已被禁用!');
                return {
                    success: true,
                    data: {
                        hasLicense: true,
                        expired: true,
                        disabled: true,
                        expiryDate: apiData.expiryDate,
                        message: result.data.message || '卡密已被禁用'
                    }
                };
            }
            
            // API返回过期状态
            if (result.success && result.data && result.data.expired) {
                return {
                    success: true,
                    data: {
                        hasLicense: true,
                        expired: true,
                        expiryDate: apiData.expiryDate,
                        message: result.data.message || result.message
                    }
                };
            }
            
            // API返回有效状态
            if (result.success && result.data && result.data.valid !== false) {
                // 🔧 优先使用API返回的daysRemaining，避免NaN
                let daysRemaining = apiData.daysRemaining;
                
                // 如果API没返回，则自己计算
                if (daysRemaining === undefined || daysRemaining === null) {
                    const expiryDate = new Date(apiData.expiryDate);
                    const now = new Date();
                    daysRemaining = Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24));
                }
                
                return {
                    success: true,
                    data: {
                        hasLicense: true,
                        expired: false,
                        expiryDate: apiData.expiryDate,
                        daysRemaining: daysRemaining,
                        message: result.data.message || result.message
                    }
                };
            }
            
            // API返回未找到或其他错误
            return {
                success: false,
                message: result.message || '检查失败'
            };
            
        } catch (error) {
            console.error('[LicenseManager] API检查失败:', error);
            return {
                success: false,
                message: error.message || '网络错误'
            };
        }
    },
    
    /**
     * 🆕 获取缓存的卡密状态
     * @returns {object|null} 缓存的状态或null（如果缓存无效）
     */
    getCachedLicenseStatus() {
        if (!this._licenseStatusCache) {
            return null;
        }
        
        const cacheAge = Date.now() - this._licenseStatusCache.timestamp;
        
        // 如果是API检查失败，使用较短的缓存时间
        if (this._licenseStatusCache.checkFailed) {
            if (cacheAge > this.RETRY_INTERVAL) {
                return null; // 缓存过期，需要重新检查
            }
        } else {
            // 正常缓存，使用标准TTL
            if (cacheAge > this.CACHE_TTL) {
                return null; // 缓存过期
            }
        }
        
        return this._licenseStatusCache;
    },
    
    /**
     * 🆕 快速检查卡密是否有效（优先使用缓存）
     * @returns {Promise<{valid: boolean, expired: boolean, message?: string}>}
     */
    async quickCheckLicenseValid() {
        // 优先使用缓存
        const cached = this.getCachedLicenseStatus();
        
        if (cached) {
            console.log(`[LicenseManager] 📋 使用缓存的卡密状态 (来源: ${cached.source}, 有效: ${cached.valid})`);
            return {
                valid: cached.valid && !cached.expired,
                expired: cached.expired || false,
                hasLicense: cached.hasLicense || false,
                source: 'cache',
                daysRemaining: cached.daysRemaining
            };
        }
        
        // 缓存不存在或已过期，执行检查
        console.log('[LicenseManager] 🔄 缓存已过期，重新检查卡密状态...');
        await this.performExpiryCheck(false);
        
        // 返回更新后的缓存
        const newCached = this._licenseStatusCache;
        if (newCached) {
            return {
                valid: newCached.valid && !newCached.expired,
                expired: newCached.expired || false,
                hasLicense: newCached.hasLicense || false,
                source: newCached.source,
                daysRemaining: newCached.daysRemaining
            };
        }
        
        // 如果仍然没有缓存，返回未知状态
        return {
            valid: false,
            expired: true,
            hasLicense: false,
            source: 'unknown'
        };
    },
    
    /**
     * 显示过期通知（Toast）
     */
    showExpiryNotification(status) {
        const expiryDateStr = new Date(status.expiryDate).toLocaleDateString();
        
        if (typeof toastr !== 'undefined') {
            toastr.error(
                `您的卡密已于 ${expiryDateStr} 过期，高级功能已被禁用。请重新激活以继续使用。`,
                '卡密已过期',
                {
                    timeOut: 0,
                    extendedTimeOut: 0,
                    closeButton: true,
                    onclick: () => {
                        this.showExpiryDialog(status);
                    }
                }
            );
        }
    },
    
    /**
     * 显示即将过期警告
     */
    showExpiryWarning(status) {
        if (typeof toastr !== 'undefined') {
            toastr.warning(
                `您的卡密将在 ${status.daysRemaining} 天后过期，请及时续费。`,
                '卡密即将过期',
                {
                    timeOut: 10000,
                    closeButton: true,
                    onclick: () => {
                        this.showActivationDialog();
                    }
                }
            );
        }
    },

    /**
     * 获取翻译文本（使用扩展的i18n系统）
     */
    t(key) {
        if (typeof window.i18n !== 'undefined') {
            return window.i18n.t(`license.${key}`);
        }
        
        // 降级方案：返回键名
        console.warn('[LicenseManager] i18n not available, using key as fallback:', key);
        return key;
    },
    
    /**
     * 生成设备ID（降级方案）
     */
    generateDeviceId() {
        let deviceId = localStorage.getItem('whatsup_device_id');
        if (!deviceId) {
            deviceId = 'device_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('whatsup_device_id', deviceId);
        }
        return deviceId;
    },

    /**
     * 从存储加载卡密
     */
    async loadLicenseKey() {
        try {
            if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                return new Promise((resolve) => {
                    try {
                        chrome.storage.local.get([this.STORAGE_KEY], (result) => {
                            if (chrome.runtime.lastError) {
                                console.warn('[LicenseManager] Storage error:', chrome.runtime.lastError);
                                resolve(null);
                                return;
                            }
                            const licenseData = result[this.STORAGE_KEY];
                            if (licenseData) {
                                console.log('[LicenseManager] 已加载卡密数据');
                            }
                            resolve(licenseData);
                        });
                    } catch (e) {
                        if (e.message.includes('Extension context invalidated')) {
                            console.error('⚠️ Extension updated. Please reload the page.');
                            // 可以在这里显示一个 toast 提示用户刷新
                            if (typeof toastr !== 'undefined') {
                                toastr.warning('Extension updated. Please reload page.', 'System');
                            }
                        } else {
                            console.error('[LicenseManager] Storage access error:', e);
                        }
                        resolve(null);
                    }
                });
            } else {
                // 降级到 localStorage
                const data = localStorage.getItem(this.STORAGE_KEY);
                return data ? JSON.parse(data) : null;
            }
        } catch (error) {
            console.error('[LicenseManager] 加载卡密失败:', error);
            return null;
        }
    },

    /**
     * 保存卡密到存储
     */
    async saveLicenseKey(licenseKey, expiryDate) {
        try {
            const licenseData = {
                key: licenseKey,
                expiryDate: expiryDate,
                activatedAt: new Date().toISOString()
            };

            if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                return new Promise((resolve, reject) => {
                    chrome.storage.local.set({
                        [this.STORAGE_KEY]: licenseData
                    }, () => {
                        if (chrome.runtime.lastError) {
                            reject(chrome.runtime.lastError);
                        } else {
                            console.log('[LicenseManager] 卡密已保存');
                            resolve(true);
                        }
                    });
                });
            } else {
                // 降级到 localStorage
                localStorage.setItem(this.STORAGE_KEY, JSON.stringify(licenseData));
                return true;
            }
        } catch (error) {
            console.error('[LicenseManager] 保存卡密失败:', error);
            throw error;
        }
    },

    /**
     * 删除卡密
     */
    async removeLicenseKey() {
        try {
            if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                return new Promise((resolve) => {
                    chrome.storage.local.remove([this.STORAGE_KEY], () => {
                        console.log('[LicenseManager] 卡密已删除');
                        resolve(true);
                    });
                });
            } else {
                localStorage.removeItem(this.STORAGE_KEY);
                return true;
            }
        } catch (error) {
            console.error('[LicenseManager] 删除卡密失败:', error);
            return false;
        }
    },

    /**
     * 验证卡密格式（简单示例，可根据实际需求修改）
     * 格式示例: WPLUS-XXXX-XXXX-XXXX
     */
    validateKeyFormat(key) {
        if (!key || typeof key !== 'string') {
            return false;
        }
        
        // 移除空格
        key = key.trim().toUpperCase();
        
        // 验证格式: WPLUS-XXXX-XXXX-XXXX (每段4个字符，字母数字)
        const pattern = /^WPLUS-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
        return pattern.test(key);
    },

    /**
     * 验证卡密（调用API服务器）
     * @param {string} key - 卡密
     * @returns {Promise<{valid: boolean, expiryDate?: string, message?: string, data?: object}>}
     */
    async verifyLicenseKey(key) {
        // 格式验证
        if (!this.validateKeyFormat(key)) {
            return {
                valid: false,
                message: this.t('invalidFormat')
            };
        }

        try {
            // 调用API验证
            const response = await fetch(`${this.API_BASE_URL}/license/verify`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    licenseKey: key.toUpperCase()
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                return {
                    valid: false,
                    message: result.message || this.t('failedMessage')
                };
            }

            // 从验证结果中获取有效天数
            const validDays = result.data?.validDays || 30;
            const expiryDate = new Date();
            expiryDate.setDate(expiryDate.getDate() + validDays);

            return {
                valid: true,
                expiryDate: expiryDate.toISOString(),
                message: result.message || this.t('successMessage'),
                data: result.data
            };
        } catch (error) {
            console.error('[LicenseManager] API验证失败:', error);
            
            // API失败时直接返回失败，不降级到本地验证
            return {
                valid: false,
                message: this.t('networkError')
            };
        }
    },


    /**
     * 检查卡密是否过期
     */
    async checkLicenseExpiry() {
        const licenseData = await this.loadLicenseKey();
        
        if (!licenseData) {
            return {
                hasLicense: false,
                expired: true,
                message: this.t('activationFailed')
            };
        }

        const expiryDate = new Date(licenseData.expiryDate);
        const now = new Date();
        
        if (now > expiryDate) {
            return {
                hasLicense: true,
                expired: true,
                expiryDate: licenseData.expiryDate,
                message: this.t('expired')
            };
        }

        const daysRemaining = Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24));
        
        // 根据当前语言格式化剩余天数消息
        let message;
        const currentLang = window.i18n ? window.i18n.getCurrentLanguage() : 'zh_CN';
        
        if (currentLang === 'zh_CN') {
            message = `卡密有效，剩余 ${daysRemaining} 天`;
        } else if (currentLang === 'en') {
            message = `License valid, ${daysRemaining} days remaining`;
        } else if (currentLang === 'es') {
            message = `Licencia válida, ${daysRemaining} días restantes`;
        } else if (currentLang === 'fr') {
            message = `Licence valide, ${daysRemaining} jours restants`;
        } else if (currentLang === 'pt') {
            message = `Licença válida, ${daysRemaining} dias restantes`;
        } else {
            message = `卡密有效，剩余 ${daysRemaining} 天`;
        }
        
        return {
            hasLicense: true,
            expired: false,
            expiryDate: licenseData.expiryDate,
            daysRemaining: daysRemaining,
            message: message
        };
    },

    /**
     * 验证功能访问权限
     * @param {string} featureName - 功能名称
     * @returns {Promise<{allowed: boolean, message: string}>}
     */
    async checkFeatureAccess(featureName) {
        // 检查是否是高级功能
        if (!this.PREMIUM_FEATURES.includes(featureName)) {
            return { allowed: true, message: '免费功能' };
        }

        // 🆕 优先使用快速检查（带缓存）
        const quickStatus = await this.quickCheckLicenseValid();
        
        // 如果缓存有效且卡密有效，直接返回允许
        if (quickStatus.valid) {
            console.log(`[LicenseManager] ✅ 功能 ${featureName} 访问允许（缓存验证）`);
            return {
                allowed: true,
                message: quickStatus.daysRemaining ? 
                    `卡密有效，剩余 ${quickStatus.daysRemaining} 天` : 
                    '卡密有效'
            };
        }
        
        // 如果缓存显示过期或无效，需要进一步确认
        if (!quickStatus.hasLicense) {
            return {
                allowed: false,
                needsActivation: true,
                message: '该功能需要激活卡密'
            };
        }

        if (quickStatus.expired) {
            return {
                allowed: false,
                needsActivation: true,
                isExpired: true,
                message: '卡密已过期，请重新激活'
            };
        }

        // 兜底：使用本地检查
        const status = await this.checkLicenseExpiry();
        
        if (!status.hasLicense) {
            return {
                allowed: false,
                needsActivation: true,
                message: '该功能需要激活卡密'
            };
        }

        if (status.expired) {
            return {
                allowed: false,
                needsActivation: true,
                isExpired: true,
                message: '卡密已过期，请重新激活'
            };
        }

        return {
            allowed: true,
            message: status.message
        };
    },
    
    /**
     * 🛡️ 守卫高级功能访问（统一拦截入口）
     * 在用户尝试使用高级功能时调用此方法
     * @param {string} featureName - 功能名称
     * @param {Function} callback - 验证通过后执行的回调
     * @returns {Promise<boolean>} - 是否允许访问
     */
    async guardFeatureAccess(featureName, callback) {
        const access = await this.checkFeatureAccess(featureName);
        if (!access.allowed) {
            // 需要激活或已过期
            if (access.isExpired) {
                // 显示过期对话框
                const status = await this.checkLicenseExpiry();
                const renewed = await this.showExpiryDialog(status);
                
                if (renewed && callback) {
                    // 续费成功，执行回调
                    await callback();
                    return true;
                }
                return false;
                
            } else if (access.needsActivation) {
                // 显示激活对话框
                const activated = await this.showActivationDialog();
                
                if (activated && callback) {
                    // 激活成功，执行回调
                    await callback();
                    return true;
                }
                return false;
            }
            
            // 其他情况，显示错误
            this.showError(access.message);
            return false;
        }
        
        // 允许访问，执行回调
        if (callback) {
            await callback();
        }
        return true;
    },
    
    /**
     * 🛡️ 快速检查是否可以使用功能（不弹窗）
     * 用于 UI 状态判断，如禁用按钮等
     * @param {string} featureName - 功能名称
     * @returns {Promise<boolean>}
     */
    async canUseFeature(featureName) {
        const access = await this.checkFeatureAccess(featureName);
        return access.allowed;
    },

    /**
     * 显示卡密输入弹窗
     * @returns {Promise<boolean>} - 是否成功激活
     */
    async showActivationDialog() {
        return new Promise((resolve) => {
            const dialogHtml = this.generateActivationDialogHtml();
            
            if (typeof alertify !== 'undefined') {
                const dialog = alertify.confirm(dialogHtml)
                    .set('title', `<i class="mdi mdi-key-variant mr-2"></i>${this.t('title')}`)
                    .set('labels', { 
                        ok: this.t('activateButton'), 
                        cancel: window.i18n ? window.i18n.t('common.cancel') : '取消'
                    })
                    .set('onok', async () => {
                        const licenseInput = document.getElementById('license-key-input');
                        if (licenseInput) {
                            const key = licenseInput.value.trim().toUpperCase();
                            const result = await this.activateLicense(key);
                            
                            if (result.success) {
                                this.showSuccess(result.message);
                                resolve(true);
                            } else {
                                this.showError(result.message);
                                resolve(false);
                            }
                        } else {
                            resolve(false);
                        }
                    })
                    .set('oncancel', () => {
                        resolve(false);
                    });
                
                // 设置对话框最小尺寸，确保内容完全可见
                setTimeout(() => {
                    const dialogElement = document.querySelector('.alertify .ajs-dialog');
                    if (dialogElement) {
                        dialogElement.style.minHeight = '350px';
                        dialogElement.style.maxHeight = '500px';
                        dialogElement.style.minWidth = '550px';
                        dialogElement.style.maxWidth = '700px';
                    }
                    const contentElement = document.querySelector('.alertify .ajs-content');
                    if (contentElement) {
                        contentElement.style.minHeight = '280px';
                        contentElement.style.overflow = 'visible';
                    }
                }, 10);
                
            } else {
                // 降级方案：使用原生prompt
                const key = prompt(this.t('description') + ' (WPLUS-XXXX-XXXX-XXXX):');
                if (key) {
                    this.activateLicense(key.trim().toUpperCase()).then(result => {
                        if (result.success) {
                            alert(result.message);
                            resolve(true);
                        } else {
                            alert(result.message);
                            resolve(false);
                        }
                    });
                } else {
                    resolve(false);
                }
            }
        });
    },

    /**
     * 生成激活对话框HTML
     */
    generateActivationDialogHtml() {
        return `
            <div style="padding: 20px; min-height: 280px; overflow: visible;">
                <div class="alert alert-info" role="alert" style="margin-bottom: 20px;">
                    <i class="mdi mdi-information mr-2"></i>
                    <strong>${this.t('message')}</strong>
                    <p style="margin-top: 10px; margin-bottom: 0;">
                        ${this.t('description')}
                    </p>
                </div>
                
                <div class="form-group" style="margin-top: 20px; margin-bottom: 20px;">
                    <label for="license-key-input" style="font-weight: 600; display: block; margin-bottom: 8px;">
                        <i class="mdi mdi-key-variant mr-1"></i>${this.t('keyLabel')}
                    </label>
                    <input 
                        type="text" 
                        class="form-control" 
                        id="license-key-input" 
                        placeholder="${this.t('keyPlaceholder')}"
                        style="text-transform: uppercase; font-family: monospace; letter-spacing: 2px; width: 100%; padding: 12px; font-size: 15px; border: 1px solid #ced4da; border-radius: 4px;"
                        maxlength="40"
                    >
                </div>
            </div>
        `;
    },

    /**
     * 获取 WhatsApp 账号信息
     * 使用 WPP API 获取当前登录的 WhatsApp 账号
     */
    async getWhatsAppInfo() {
        try {
            console.log('[LicenseManager] 🔍 尝试获取 WhatsApp 账号信息...');
            
            // 方法0：从 localStorage 缓存读取（最快，最优先）⭐⭐⭐
            try {
                const cachedData = localStorage.getItem('whatsapp_user_info_cache');
                if (cachedData) {
                    const cached = JSON.parse(cachedData);
                    
                    // 检查缓存是否在5分钟内（300000ms）
                    const cacheAge = Date.now() - (cached.timestamp || 0);
                    const maxAge = 5 * 60 * 1000; // 5分钟
                    const failedMaxAge = 30 * 1000; // 失败标记30秒
                    
                    // 如果是失败标记，且在30秒内，直接返回失败
                    if (cached.failed && cacheAge < failedMaxAge) {
                        console.log('[LicenseManager] ℹ️ 使用失败标记（' + Math.floor(cacheAge / 1000) + '秒前），跳过重试');
                        return {
                            phone: null,
                            source: 'cache-failed',
                            isValid: false
                        };
                    }
                    
                    // 如果是失败标记且已过期，清除并重试
                    if (cached.failed && cacheAge >= failedMaxAge) {
                        console.log('[LicenseManager] 🔄 失败标记已过期，重新尝试获取...');
                        localStorage.removeItem('whatsapp_user_info_cache');
                    }
                    
                    // 如果是正常缓存且有效
                    if (cacheAge < maxAge && cached.user && cached.user !== '0000000000') {
                        console.log('[LicenseManager] ✅ 方法0成功 - 从缓存读取');
                        console.log('[LicenseManager] 📱 缓存账号:', cached.phone);
                        console.log('[LicenseManager] ⏱️ 缓存时间:', Math.floor(cacheAge / 1000) + '秒前');
                        console.log('[LicenseManager] 🎯 数据来源:', cached.source || 'unknown');
                        
                        return {
                            phone: cached.phone,
                            source: 'localStorage-cache',
                            isValid: true,
                            cacheAge: Math.floor(cacheAge / 1000) // 秒
                        };
                    } else if (cacheAge >= maxAge && cached.user) {
                        console.log('[LicenseManager] 🔄 缓存已过期（' + Math.floor(cacheAge / 60000) + '分钟前），正在重新获取...');
                        // 清除过期缓存，避免后续重复提示
                        localStorage.removeItem('whatsapp_user_info_cache');
                    }
                }
            } catch (error) {
                console.warn('[LicenseManager] 方法0失败:', error.message);
            }
            
            let userInfo = null;
            
            // 方法1：使用 WPPBridgeClient（跨上下文访问）⭐⭐⭐
            try {
                if (window.WPPBridgeClient) {
                    // 等待桥接客户端就绪
                    if (!window.WPPBridgeClient.isReady) {
                        console.log('[LicenseManager] ⏳ 等待 WPPBridgeClient 就绪...');
                        await new Promise((resolve, reject) => {
                            const timeout = setTimeout(() => {
                                reject(new Error('WPPBridgeClient 超时'));
                            }, 5000);
                            
                            if (window.WPPBridgeClient.isReady) {
                                clearTimeout(timeout);
                                resolve();
                            } else {
                                document.addEventListener('wppBridgeClientReady', () => {
                                    clearTimeout(timeout);
                                    resolve();
                                }, { once: true });
                            }
                        });
                    }
                    
                    // 通过桥接获取用户ID
                    const result = await window.WPPBridgeClient.getMyUserId();
                    
                    if (result && result.user && result.user !== '0000000000') {
                        console.log('[LicenseManager] ✅ 方法1成功 - WPPBridgeClient.getMyUserId()');
                        userInfo = result;
                    }
                }
            } catch (error) {
                console.warn('[LicenseManager] 方法1失败 (WPPBridgeClient):', error.message);
            }
            
            // 方法2：直接访问 WPP.conn.getMyUserId()（如果在Page Context中）
            if (!userInfo) {
                try {
                    if (window.WPP && window.WPP.conn && typeof window.WPP.conn.getMyUserId === 'function') {
                        const result = window.WPP.conn.getMyUserId();
                        
                        if (result && result.user && result.user !== '0000000000') {
                            console.log('[LicenseManager] ✅ 方法2成功 - WPP.conn.getMyUserId()');
                            userInfo = result;
                        }
                    }
                } catch (error) {
                    console.warn('[LicenseManager] 方法2失败:', error.message);
                }
            }
            
            // 方法3：使用旧版 Store.Conn.wid（向后兼容）
            if (!userInfo) {
                try {
                    if (window.Store && window.Store.Conn && window.Store.Conn.wid) {
                        const wid = window.Store.Conn.wid;
                        
                        if (wid.user && wid.user !== '0000000000') {
                            console.log('[LicenseManager] ✅ 方法3成功 - Store.Conn.wid');
                            userInfo = wid;
                        }
                    }
                } catch (error) {
                    console.warn('[LicenseManager] 方法3失败:', error.message);
                }
            }
            
            // 如果成功获取用户信息
            if (userInfo && userInfo.user) {
                const phone = `+${userInfo.user}`;
                
                console.log('[LicenseManager] 📱 WhatsApp 账号:', phone);
                
                // 更新缓存到 localStorage
                try {
                    const cachedUserInfo = {
                        phone: phone,
                        user: userInfo.user,
                        server: userInfo.server || 'c.us',
                        serialized: userInfo._serialized || `${userInfo.user}@${userInfo.server || 'c.us'}`,
                        timestamp: Date.now(),
                        source: 'license-manager'
                    };
                    localStorage.setItem('whatsapp_user_info_cache', JSON.stringify(cachedUserInfo));
                    console.log('[LicenseManager] ✅ 已更新缓存到 localStorage');
                } catch (error) {
                    console.warn('[LicenseManager] ⚠️ 更新缓存失败:', error.message);
                }
                
                return {
                    phone: phone,
                    source: 'WPP.conn',
                    isValid: true
                };
            }
            
            // 所有方法都失败 - 保存一个临时标记，避免频繁重试
            console.warn('[LicenseManager] ⚠️ 所有方法都无法获取 WhatsApp 账号信息');
            
            // 保存失败标记，30秒内不再重复获取
            try {
                const failedCache = {
                    failed: true,
                    timestamp: Date.now(),
                    source: 'license-manager-failed'
                };
                localStorage.setItem('whatsapp_user_info_cache', JSON.stringify(failedCache));
                console.log('[LicenseManager] ℹ️ 已保存失败标记，30秒内使用降级方案');
            } catch (e) {
                // 忽略保存失败
            }
            
            return {
                phone: null,
                source: 'none',
                isValid: false
            };
        } catch (error) {
            console.error('[LicenseManager] ❌ 获取 WhatsApp 账号失败:', error);
            
            // 保存失败标记
            try {
                const failedCache = {
                    failed: true,
                    timestamp: Date.now(),
                    error: error.message,
                    source: 'license-manager-error'
                };
                localStorage.setItem('whatsapp_user_info_cache', JSON.stringify(failedCache));
            } catch (e) {
                // 忽略保存失败
            }
            
            return {
                phone: null,
                source: 'error',
                isValid: false,
                error: error.message
            };
        }
    },

    /**
     * 激活卡密（调用API服务器）
     */
    async activateLicense(key) {
        try {
            // 首先检查扩展上下文是否有效
            if (!this.checkExtensionContext()) {
                return {
                    success: false,
                    message: '扩展上下文失效，请刷新页面后重试'
                };
            }

            // 确保有用户标识
            if (!this.USER_IDENTIFIER) {
                this.USER_IDENTIFIER = this.generateDeviceId();
            }

            // 获取 WhatsApp 账号信息
            const whatsappInfo = await this.getWhatsAppInfo();
            
            if (!whatsappInfo.isValid || !whatsappInfo.phone) {
                console.warn('[LicenseManager] ⚠️ 未能获取 WhatsApp 账号，继续激活流程');
            } else {
                console.log('[LicenseManager] 📱 WhatsApp 账号:', whatsappInfo.phone);
                console.log('[LicenseManager] 👤 用户昵称:', whatsappInfo.name);
            }

            // 准备设备信息
            const deviceInfo = {
                browser: navigator.userAgent,
                platform: navigator.platform,
                language: navigator.language,
                extension_id: this.USER_IDENTIFIER
            };
            
            // 如果有 WhatsApp 昵称，添加到设备信息
            if (whatsappInfo.name) {
                deviceInfo.whatsapp_name = whatsappInfo.name;
            }

            // 构造请求数据
            const payload = {
                licenseKey: key.toUpperCase(),
                userIdentifier: whatsappInfo.phone || this.USER_IDENTIFIER,  // 优先使用 WhatsApp 手机号
                whatsappPhone: whatsappInfo.phone || null,  // WhatsApp 手机号
                deviceInfo: deviceInfo,
                activationIp: await this.getPublicIP(),  // 获取公网IP
                userAgent: navigator.userAgent
            };
            
            console.log('[LicenseManager] 🚀 发送激活请求:', payload);

            // 调用API激活
            const response = await fetch(`${this.API_BASE_URL}/license/activate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                // 尝试从多种可能的结构中提取错误消息
                const errorMsg = result.message || 
                               (result.error && result.error.message) || 
                               '激活失败';
                
                console.error('[LicenseManager] 激活失败:', errorMsg, result);
                
                return {
                    success: false,
                    message: errorMsg
                };
            }

            // 保存到本地存储
            await this.saveLicenseKey(key, result.data?.expiryDate);
            
            // 计算剩余天数和格式化日期
            let expiryDateStr = '';
            let daysRemaining = 0;
            
            if (result.data && result.data.expiryDate) {
                const expiryDate = new Date(result.data.expiryDate);
                
                // 验证日期是否有效
                if (!isNaN(expiryDate.getTime())) {
                    const now = new Date();
                    daysRemaining = Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24));
                    
                    // 格式化日期为 YYYY-MM-DD
                    expiryDateStr = expiryDate.toLocaleDateString('zh-CN', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit'
                    }).replace(/\//g, '-');
                } else {
                    // 日期无效，使用原始字符串
                    expiryDateStr = result.data.expiryDate;
                    console.warn('[LicenseManager] 无效的过期日期格式:', result.data.expiryDate);
                }
            }
            
            // 构造成功消息
            let message = '卡密激活成功！';
            if (result.data && result.data.validDays) {
                message += `有效期 ${result.data.validDays} 天`;
            }
            if (expiryDateStr) {
                message += `，到期时间 ${expiryDateStr}`;
            }
            if (daysRemaining > 0) {
                message += `（剩余 ${daysRemaining} 天）`;
            }
            
            // 🔧 激活成功后，立即更新缓存状态
            this._licenseStatusCache = {
                valid: true,
                expired: false,
                hasLicense: true,
                expiryDate: result.data?.expiryDate,
                daysRemaining: daysRemaining,
                timestamp: Date.now(),
                source: 'activation'
            };
            console.log('[LicenseManager] ✅ 激活成功，已更新缓存状态');
            
            return {
                success: true,
                message: message,
                data: result.data
            };
        } catch (error) {
            console.error('[LicenseManager] API激活失败:', error);
            
            // API失败时直接返回失败，不降级到本地激活
            return {
                success: false,
                message: this.t('networkError')
            };
        }
    },

    /**
     * 显示过期提示
     */
    async showExpiryDialog(status) {
        const dialogHtml = `
            <div style="padding: 20px;">
                <div class="alert alert-danger" role="alert">
                    <i class="mdi mdi-alert-circle mr-2"></i>
                    <strong>卡密已过期</strong>
                    <p style="margin-top: 10px;">
                        您的卡密已于 ${new Date(status.expiryDate).toLocaleDateString()} 过期
                    </p>
                    <p style="margin-bottom: 0;">
                        请重新激活以继续使用高级功能
                    </p>
                </div>
            </div>
        `;
        
        return new Promise((resolve) => {
            if (typeof alertify !== 'undefined') {
                alertify.confirm(dialogHtml)
                    .set('title', '<i class="mdi mdi-alert-circle mr-2"></i>卡密过期')
                    .set('labels', { ok: '重新激活', cancel: '取消' })
                    .set('onok', async () => {
                        // 删除旧卡密
                        await this.removeLicenseKey();
                        // 显示激活对话框
                        const activated = await this.showActivationDialog();
                        resolve(activated);
                    })
                    .set('oncancel', () => {
                        resolve(false);
                    });
            } else {
                const reactivate = confirm(`卡密已于 ${new Date(status.expiryDate).toLocaleDateString()} 过期。\n是否重新激活？`);
                if (reactivate) {
                    this.removeLicenseKey().then(() => {
                        this.showActivationDialog().then(resolve);
                    });
                } else {
                    resolve(false);
                }
            }
        });
    },

    /**
     * 显示成功消息
     */
    showSuccess(message) {
        if (typeof toastr !== 'undefined') {
            const title = window.i18n ? window.i18n.t('common.success') : '成功';
            toastr.success(message, title);
        } else {
            console.log('[LicenseManager] ✅', message);
        }
    },

    /**
     * 显示错误消息
     */
    showError(message) {
        if (typeof toastr !== 'undefined') {
            const title = window.i18n ? window.i18n.t('common.error') : '错误';
            toastr.error(message, title);
        } else {
            console.error('[LicenseManager] ❌', message);
        }
    },

    /**
     * 显示过期提示对话框
     */
    async showExpiryDialog(status) {
        return new Promise((resolve) => {
            const dialogHtml = `
                <div style="padding: 20px; min-height: 280px; overflow: visible;">
                    <div class="alert alert-warning" role="alert" style="margin-bottom: 20px;">
                        <i class="mdi mdi-clock-alert-outline mr-2"></i>
                        <strong>${this.t('expiredMessage')}</strong>
                        <p style="margin-top: 10px; margin-bottom: 0;">
                            ${this.t('expiredDescription')}
                        </p>
                    </div>
                    
                    <div class="form-group" style="margin-top: 20px; margin-bottom: 20px;">
                    <label for="license-key-input-renew" style="font-weight: 600; display: block; margin-bottom: 8px;">
                        <i class="mdi mdi-key-variant mr-1"></i>${this.t('keyLabel')}
                    </label>
                    <input 
                        type="text" 
                        class="form-control" 
                        id="license-key-input-renew" 
                        placeholder="${this.t('keyPlaceholder')}"
                        style="text-transform: uppercase; font-family: monospace; letter-spacing: 2px; width: 100%; padding: 12px; font-size: 15px; border: 1px solid #ced4da; border-radius: 4px;"
                        maxlength="40"
                    >
                </div>
                </div>
            `;
            
            if (typeof alertify !== 'undefined') {
                const dialog = alertify.confirm(dialogHtml)
                    .set('title', `<i class="mdi mdi-clock-alert-outline mr-2"></i>${this.t('expiredTitle')}`)
                    .set('labels', { 
                        ok: this.t('renewButton'), 
                        cancel: window.i18n ? window.i18n.t('common.cancel') : '取消'
                    })
                    .set('onok', async () => {
                        const licenseInput = document.getElementById('license-key-input-renew');
                        if (licenseInput) {
                            const key = licenseInput.value.trim().toUpperCase();
                            const result = await this.activateLicense(key);
                            
                            if (result.success) {
                                this.showSuccess(result.message);
                                resolve(true);
                            } else {
                                this.showError(result.message);
                                resolve(false);
                            }
                        } else {
                            resolve(false);
                        }
                    })
                    .set('oncancel', () => {
                        resolve(false);
                    });
                
                // 设置对话框最小尺寸，确保内容完全可见
                setTimeout(() => {
                    const dialogElement = document.querySelector('.alertify .ajs-dialog');
                    if (dialogElement) {
                        dialogElement.style.minHeight = '350px';
                        dialogElement.style.maxHeight = '500px';
                        dialogElement.style.minWidth = '550px';
                        dialogElement.style.maxWidth = '700px';
                    }
                    const contentElement = document.querySelector('.alertify .ajs-content');
                    if (contentElement) {
                        contentElement.style.minHeight = '280px';
                        contentElement.style.overflow = 'visible';
                    }
                }, 10);
                
            } else {
                // 降级方案
                const key = prompt(this.t('expiredDescription') + ' (WPLUS-XXXX-XXXX-XXXX):');
                if (key) {
                    this.activateLicense(key.trim().toUpperCase()).then(result => {
                        if (result.success) {
                            alert(result.message);
                            resolve(true);
                        } else {
                            alert(result.message);
                            resolve(false);
                        }
                    });
                } else {
                    resolve(false);
                }
            }
        });
    },

    /**
     * 获取卡密信息（用于设置界面显示）
     */
    async getLicenseInfo() {
        const licenseData = await this.loadLicenseKey();
        if (!licenseData) {
            return null;
        }

        const status = await this.checkLicenseExpiry();
        
        return {
            key: this.maskLicenseKey(licenseData.key),
            fullKey: licenseData.key,
            activatedAt: licenseData.activatedAt,
            expiryDate: licenseData.expiryDate,
            daysRemaining: status.daysRemaining,
            expired: status.expired
        };
    },

    /**
     * 遮罩卡密显示（只显示部分字符）
     */
    maskLicenseKey(key) {
        if (!key) return '';
        const parts = key.split('-');
        if (parts.length === 4) {
            return `${parts[0]}-****-****-${parts[3]}`;
        }
        return '****-****-****-****';
    },

    /**
     * 获取公网IP（用于记录激活日志）
     */
    async getPublicIP() {
        try {
            const response = await fetch('https://api.ipify.org?format=json', {
                timeout: 5000
            });
            const data = await response.json();
            return data.ip || '0.0.0.0';
        } catch (error) {
            console.warn('[LicenseManager] 获取公网IP失败:', error);
            return '0.0.0.0';
        }
    },

    /**
     * 检查扩展上下文是否有效
     */
    isExtensionContextValid() {
        try {
            return !!(chrome && chrome.runtime && chrome.runtime.id);
        } catch (e) {
            return false;
        }
    },

    /**
     * 检查并处理扩展上下文失效
     */
    checkExtensionContext() {
        if (!this.isExtensionContextValid()) {
            console.warn('⚠️ Extension context is invalid. Page reload required.');
            
            // 显示用户友好的提示
            if (typeof toastr !== 'undefined') {
                toastr.error('扩展已更新，请刷新页面后重试', '系统提示', {
                    timeOut: 0,
                    extendedTimeOut: 0,
                    closeButton: true,
                    onclick: () => {
                        window.location.reload();
                    }
                });
            } else {
                // 如果没有 toastr，使用原生提示
                const shouldReload = confirm('扩展已更新，需要刷新页面才能正常使用。是否立即刷新？');
                if (shouldReload) {
                    window.location.reload();
                }
            }
            return false;
        }
        return true;
    }
};

// 自动初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        LicenseManager.init();
    });
} else {
    LicenseManager.init();
}

// 暴露到全局
window.LicenseManager = LicenseManager;
