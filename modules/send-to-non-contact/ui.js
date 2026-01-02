/**
 * Send to Non Contact - UI Management
 * UI界面管理模块
 */

class SendToNonContactUI {
    constructor() {
        this.currentLanguage = getCurrentLanguage();
        this.selectedCountry = getDefaultCountry();
        this.isDropdownOpen = false;
        this.phoneInput = null;
        this.countrySearchInput = null;
        this.countryDropdown = null;
        this.countryDropdownContent = null;
        this.filteredCountries = CountryCodes;
        this.isDropdownOpen = false;
        
        this.bindEvents();
    }

    /**
     * 更新语言设置
     */
    updateLanguage() {
        this.currentLanguage = getCurrentLanguage();
        if (window.WupeDebug) {
            WupeDebug.log('[SendToNonContact] Language updated to:', this.currentLanguage);
        }
    }

    /**
     * 根据当前语言获取国家名称
     */
    getCountryName(country) {
        if (this.currentLanguage === 'zh_CN') {
            return country.name; // 中文名称
        } else {
            return country.nameEn || country.name; // 英文名称，回退到中文
        }
    }

    /**
     * 处理搜索输入
     */
    handleSearchInput(e) {
        const query = e.target.value.toLowerCase().trim();
        
        // 检查是否是完整的国家选择显示（包含flag和+号）
        const isCompleteSelection = e.target.value.includes('+') && 
                                  (e.target.value.includes('🇨🇳') || e.target.value.includes('🇺🇸') || 
                                   /[\u{1F1E6}-\u{1F1FF}]/u.test(e.target.value));
        
        if (isCompleteSelection && !this.isDropdownOpen) {
            // 如果是完整选择且下拉未打开，不执行搜索
            return;
        }
        
        if (query === '') {
            this.filteredCountries = CountryCodes;
        } else {
            // 多维度搜索：国家名称（中英文）、国家代码、区号
            this.filteredCountries = CountryCodes.filter(country => {
                const nameMatch = country.name.toLowerCase().includes(query) ||
                                (country.nameEn && country.nameEn.toLowerCase().includes(query));
                const codeMatch = country.code.toLowerCase().includes(query);
                const dialCodeMatch = country.dialCode.includes(query);
                
                return nameMatch || codeMatch || dialCodeMatch;
            });
        }
        
        this.renderDropdownOptions();
        this.showDropdown();
    }

    /**
     * 处理键盘导航
     */
    handleKeyNavigation(e) {
        const options = this.countryDropdownContent.querySelectorAll('.country-option');
        let currentIndex = Array.from(options).findIndex(option => 
            option.classList.contains('highlighted')
        );

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                currentIndex = currentIndex < options.length - 1 ? currentIndex + 1 : 0;
                this.highlightOption(options[currentIndex]);
                break;
            case 'ArrowUp':
                e.preventDefault();
                currentIndex = currentIndex > 0 ? currentIndex - 1 : options.length - 1;
                this.highlightOption(options[currentIndex]);
                break;
            case 'Enter':
                e.preventDefault();
                if (currentIndex >= 0 && options[currentIndex]) {
                    const countryCode = options[currentIndex].dataset.countryCode;
                    this.selectCountry(countryCode);
                    this.closeDropdown();
                }
                break;
            case 'Escape':
                e.preventDefault();
                this.closeDropdown();
                break;
        }
    }

    /**
     * 高亮选项
     */
    highlightOption(option) {
        // 移除所有高亮
        this.countryDropdownContent.querySelectorAll('.country-option').forEach(opt => {
            opt.classList.remove('highlighted');
        });
        
        // 添加新高亮
        if (option) {
            option.classList.add('highlighted');
            option.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    }

    /**
     * 渲染下拉选项
     */
    renderDropdownOptions() {
        if (!this.countryDropdownContent) return;
        
        const texts = SendToNonContactLocales[this.currentLanguage];
        
        if (this.filteredCountries.length === 0) {
            this.countryDropdownContent.innerHTML = `
                <div class="no-results">
                    <span>${texts.noResults}</span>
                </div>
            `;
            return;
        }
        
        // 限制显示数量以提高性能
        const maxResults = 100;
        const countriesToShow = this.filteredCountries.slice(0, maxResults);
        
        const html = countriesToShow.map(country => `
            <div class="country-option" data-country-code="${country.code}">
                <span class="country-flag">${country.flag}</span>
                <div class="country-info">
                    <span class="country-name">${this.getCountryName(country)}</span>
                    <span class="country-code">+${country.dialCode}</span>
                </div>
            </div>
        `).join('');
        
        this.countryDropdownContent.innerHTML = html;
        
        if (this.filteredCountries.length > maxResults) {
            this.countryDropdownContent.innerHTML += `
                <div class="more-results">
                    <span>${this.filteredCountries.length - maxResults} ${texts.moreResults}</span>
                </div>
            `;
        }
    }

    /**
     * 显示下拉菜单
     */
    showDropdown() {
        if (!this.countryDropdown) return;
        
        this.renderDropdownOptions();
        this.countryDropdown.style.display = 'block';
        this.isDropdownOpen = true;
    }

    /**
     * 绑定事件监听器
     */
    bindEvents() {
        // 点击外部关闭下拉菜单
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.country-search-container')) {
                this.closeDropdown();
            }
        });

        // ESC键关闭下拉菜单
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeDropdown();
            }
        });
    }

    /**
     * 创建并显示对话框
     */
    showDialog() {
        const html = this.generateDialogHTML();
        
        // 检查 SweetAlert2 是否可用
        if (typeof Swal === 'undefined') {
            console.error('[SendToNonContact] SweetAlert2 not available, using fallback');
            this.showNativeDialog();
            return;
        }
        
        // 使用SweetAlert2显示对话框
        Swal.fire({
            html: html,
            width: '500px',
            padding: '0',
            background: 'transparent',
            showConfirmButton: false,
            showCancelButton: false,
            allowOutsideClick: false, // 禁止点击遮罩层关闭
            allowEscapeKey: true, // 允许 ESC 键关闭
            customClass: {
                container: 'send-non-contact-swal-container',
                popup: 'send-non-contact-swal-popup'
            },
            didOpen: () => {
                this.initializeDialogElements();
                this.setupEventListeners();
            },
            willClose: () => {
                this.cleanup();
            }
        });
    }

    /**
     * 生成对话框HTML
     */
    generateDialogHTML() {
        const texts = SendToNonContactLocales[this.currentLanguage];
        
        return `
            <div class="send-non-contact-container fade-in">
                ${this.generateHeaderHTML(texts)}
                ${this.generateFormHTML(texts)}
            </div>
        `;
    }

    /**
     * 生成头部HTML
     */
    generateHeaderHTML(texts) {
        return `
            <div class="send-non-contact-header">
                <h3 class="send-non-contact-title">${texts.title}</h3>
                <p class="send-non-contact-subtitle">${texts.subtitle}</p>
                <i class="mdi mdi-contact-phone-outline send-non-contact-icon"></i>
            </div>
        `;
    }

    /**
     * 生成表单HTML
     */
    generateFormHTML(texts) {
        return `
            <div class="send-non-contact-form slide-up">
                <form id="send-non-contact-form">
                    ${this.generateCountrySelectHTML(texts)}
                    ${this.generatePhoneInputHTML(texts)}
                    ${this.generateButtonsHTML(texts)}
                </form>
            </div>
        `;
    }

    /**
     * 生成国家选择器HTML
     */
    generateCountrySelectHTML(texts) {
        const initialDisplayText = `${this.selectedCountry.flag} ${this.getCountryName(this.selectedCountry)} +${this.selectedCountry.dialCode}`;
        
        return `
            <div class="form-group">
                <label class="form-label">${texts.country}</label>
                <div class="country-search-container">
                    <div class="country-search-input-wrapper">
                        <input type="text" 
                               id="country-search-input" 
                               class="country-search-input" 
                               placeholder="${texts.country}..."
                               value="${initialDisplayText}"
                               autocomplete="off">
                        <div class="search-dropdown-arrow">
                            <svg width="12" height="8" viewBox="0 0 12 8" fill="none">
                                <path d="M1 1L6 6L11 1" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                            </div>
                        </div>
                    <div class="country-dropdown" id="country-dropdown" style="display: none;">
                        <div class="country-dropdown-content" id="country-dropdown-content">
                            <!-- 搜索结果将在这里动态加载 -->
                    </div>
                    </div>
                </div>
            </div>
        `;
    }


    /**
     * 生成电话号码输入HTML
     */
    generatePhoneInputHTML(texts) {
        return `
            <div class="form-group" id="phone-group">
                <label class="form-label">${texts.phoneNumber}</label>
                <div class="phone-input-container">
                    <input 
                        type="tel" 
                        class="phone-number-input" 
                        id="phone-number-input"
                        placeholder="${texts.phoneNumberPlaceholder || texts.phoneNumber}"
                        autocomplete="tel-national"
                    />
                </div>
                <div class="validation-message" id="validation-message"></div>
            </div>
        `;
    }

    /**
     * 生成按钮HTML
     */
    generateButtonsHTML(texts) {
        return `
            <div class="btn-container">
                <button type="button" class="btn btn-secondary" id="cancel-btn">
                    <i class="mdi mdi-close"></i>
                    ${texts.cancel}
                </button>
                <button type="submit" class="btn btn-primary" id="submit-btn">
                    <i class="mdi mdi-message-outline"></i>
                    ${texts.openConversation}
                </button>
            </div>
        `;
    }

    /**
     * 初始化对话框元素
     */
    initializeDialogElements() {
        // 等待 DOM 元素准备好
        const maxRetries = 10;
        let retries = 0;
        
        const initElements = () => {
            this.countrySearchInput = document.getElementById('country-search-input');
            this.countryDropdown = document.getElementById('country-dropdown');
            this.countryDropdownContent = document.getElementById('country-dropdown-content');
            this.phoneInput = document.getElementById('phone-number-input');
            this.validationMessage = document.getElementById('validation-message');
            this.phoneGroup = document.getElementById('phone-group');
            this.submitBtn = document.getElementById('submit-btn');
            this.cancelBtn = document.getElementById('cancel-btn');
            
            // 验证关键元素是否存在
            const requiredElements = [
                { element: this.countrySearchInput, name: 'country-search-input' },
                { element: this.countryDropdown, name: 'country-dropdown' },
                { element: this.countryDropdownContent, name: 'country-dropdown-content' },
                { element: this.phoneInput, name: 'phone-input' }
            ];
            
            const missingElements = requiredElements.filter(item => !item.element);
            
            if (missingElements.length > 0 && retries < maxRetries) {
                console.warn(`Missing elements: ${missingElements.map(item => item.name).join(', ')}, retry ${retries + 1}/${maxRetries}`);
                retries++;
                setTimeout(initElements, 100);
                return;
            }
            
            if (missingElements.length > 0) {
                console.error('Failed to initialize dialog elements after maximum retries:', missingElements.map(item => item.name));
                return;
            }
            
            if (window.WupeDebug) {
                WupeDebug.log('✅ Dialog elements initialized successfully');
            }
        };
        
        initElements();
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 检查元素是否存在再添加监听器
        if (!this.countrySearchInput || !this.countryDropdown || !this.countryDropdownContent || !this.phoneInput) {
            console.warn('Essential elements not found, skipping event listener setup');
            return;
        }

        try {
            // 搜索输入框事件
            this.countrySearchInput.addEventListener('input', (e) => {
                this.handleSearchInput(e);
            });

            this.countrySearchInput.addEventListener('focus', () => {
                this.showDropdown();
            });

            this.countrySearchInput.addEventListener('keydown', (e) => {
                this.handleKeyNavigation(e);
            });

            // 国家选项点击事件
            this.countryDropdownContent.addEventListener('click', (e) => {
                if (window.WupeDebug) {
                    WupeDebug.log('[SendToNonContact] Dropdown clicked, target:', e.target);
                }
                const option = e.target.closest('.country-option');
                if (window.WupeDebug) {
                    WupeDebug.log('[SendToNonContact] Closest option found:', option);
                }
                if (option) {
                    const countryCode = option.dataset.countryCode;
                    if (window.WupeDebug) {
                        WupeDebug.log('[SendToNonContact] Country code from dataset:', countryCode);
                    }
                    this.selectCountry(countryCode);
                    if (window.WupeDebug) {
                        WupeDebug.log('[SendToNonContact] About to close dropdown...');
                    }
                    this.closeDropdown();
                } else {
                    console.warn('[SendToNonContact] No country option found for click target');
                }
            });

            // 电话号码输入事件
            this.phoneInput.addEventListener('input', () => {
                this.validatePhoneNumber();
            });

            this.phoneInput.addEventListener('keypress', (e) => {
                // 只允许数字输入
                if (!/\d/.test(e.key) && !['Backspace', 'Delete', 'Tab', 'Enter'].includes(e.key)) {
                    e.preventDefault();
                }
            });

            // 表单提交事件
            const form = document.getElementById('send-non-contact-form');
            if (form) {
                form.addEventListener('submit', (e) => {
                    e.preventDefault();
                    this.handleSubmit();
                });
            }

            // 点击外部关闭下拉菜单 (在bindEvents中已处理)

            // 取消按钮事件
            if (this.cancelBtn) {
                this.cancelBtn.addEventListener('click', () => {
                    Swal.close();
                });
            }
            
            if (window.WupeDebug) {
                WupeDebug.log('✅ Event listeners set up successfully');
            }
        } catch (error) {
            console.error('Error setting up event listeners:', error);
        }

        // 聚焦到电话号码输入框
        setTimeout(() => {
            this.phoneInput.focus();
        }, 100);
    }


    /**
     * 关闭下拉菜单
     */
    closeDropdown() {
        if (!this.countryDropdown) return;
        
        this.countryDropdown.style.display = 'none';
            this.isDropdownOpen = false;
        
        // 重置过滤结果
        this.filteredCountries = CountryCodes;
        
        if (window.WupeDebug) {
            WupeDebug.log('[SendToNonContact] Dropdown closed');
        }
    }

    /**
     * 选择国家
     */
    selectCountry(countryCode) {
        if (window.WupeDebug) {
            WupeDebug.log('[SendToNonContact] Selecting country:', countryCode);
        }
        const country = CountryCodes.find(c => c.code === countryCode);
        if (country) {
            if (window.WupeDebug) {
                WupeDebug.log('[SendToNonContact] Found country:', country);
            }
            this.selectedCountry = country;
            
            // 在输入框中显示选择的国家
            if (this.countrySearchInput) {
                const displayText = `${country.flag} ${this.getCountryName(country)} +${country.dialCode}`;
                this.countrySearchInput.value = displayText;
                this.countrySearchInput.blur();
            }
            
            this.validatePhoneNumber();
            if (window.WupeDebug) {
                WupeDebug.log('[SendToNonContact] Country selection completed');
            }
        } else {
            console.error('[SendToNonContact] Country not found for code:', countryCode);
        }
    }


    /**
     * 验证电话号码
     */
    validatePhoneNumber() {
        const phoneNumber = this.phoneInput.value.trim();
        const texts = SendToNonContactLocales[this.currentLanguage];
        
        // 清除之前的验证状态
        this.clearValidation();
        
        if (!phoneNumber) {
            this.showValidationError(texts.validation.required);
            return false;
        }

        // 基本格式验证
        if (!/^\d+$/.test(phoneNumber)) {
            this.showValidationError(texts.validation.invalid);
            return false;
        }

        // 长度验证
        if (phoneNumber.length < 4) {
            this.showValidationError(texts.validation.tooShort);
            return false;
        }

        if (phoneNumber.length > 15) {
            this.showValidationError(texts.validation.tooLong);
            return false;
        }

        // 验证通过
        this.showValidationSuccess();
        return true;
    }

    /**
     * 显示验证错误
     */
    showValidationError(message) {
        this.phoneGroup.classList.add('error');
        this.phoneGroup.classList.remove('success');
        this.validationMessage.innerHTML = `
            <div class="error-message">
                <i class="mdi mdi-alert-circle"></i>
                ${message}
            </div>
        `;
        this.submitBtn.disabled = true;
    }

    /**
     * 显示验证成功
     */
    showValidationSuccess() {
        this.phoneGroup.classList.add('success');
        this.phoneGroup.classList.remove('error');
        this.validationMessage.innerHTML = '';
        this.submitBtn.disabled = false;
    }

    /**
     * 清除验证状态
     */
    clearValidation() {
        this.phoneGroup.classList.remove('error', 'success');
        this.validationMessage.innerHTML = '';
        this.submitBtn.disabled = false;
    }

    /**
     * 处理表单提交 (与原版WhatsUp完全一致)
     */
    async handleSubmit() {
        if (!this.validatePhoneNumber()) {
            return;
        }

        const phoneNumber = this.phoneInput.value.trim();
        const countryCode = this.selectedCountry.dialCode;
        const fullNumber = `${countryCode}${phoneNumber}`;
        const texts = SendToNonContactLocales[this.currentLanguage];

        // 验证输入不为空 (与原版完全相同的验证逻辑)
        if (!phoneNumber) {
            toastr.warning(texts.error);
            return;
        }

        try {
            // 显示成功提示 (与原版完全相同)
            toastr.success(`${texts.success}+${fullNumber}`);
            
            // 使用原版WhatsUp的AbreConversaCom2方法 - 一比一复刻
            this.AbreConversaCom2(fullNumber);
            
            // 关闭对话框
            setTimeout(() => {
                Swal.close();
            }, 500);
            
        } catch (error) {
            console.error('Error opening conversation:', error);
            toastr.warning(texts.error);
        }
    }


    /**
     * 原版WhatsUp的AbreConversaCom2函数 - 一比一复刻
     * 使用whatsapp://协议打开WhatsApp应用
     */
    AbreConversaCom2(phoneNumber) {
        if (window.WupeDebug) {
            WupeDebug.log('[SendToNonContact] Using AbreConversaCom2 method (original WhatsUp)');
        }
        if (window.WupeDebug) {
            WupeDebug.log('[SendToNonContact] Opening WhatsApp with phone:', phoneNumber);
        }
        
        if (phoneNumber) {
            // 与原版WhatsUp完全相同的实现
            const link = document.createElement("a");
            link.setAttribute("href", "whatsapp://send?phone=" + phoneNumber);
            document.body.appendChild(link);
            link.click();
            link.outerHTML = "";
            
            if (window.WupeDebug) {
                WupeDebug.log('[SendToNonContact] WhatsApp link clicked:', "whatsapp://send?phone=" + phoneNumber);
            }
            } else {
            console.error('[SendToNonContact] No phone number provided to AbreConversaCom2');
        }
    }


    /**
     * 备用原生对话框 (当 SweetAlert2 不可用时)
     */
    showNativeDialog() {
        if (window.WupeDebug) {
            WupeDebug.log('[SendToNonContact] Using native dialog fallback');
        }
        
        const texts = SendToNonContactLocales[this.currentLanguage];
        
        const dialog = document.createElement('div');
        dialog.id = 'send-to-non-contact-native-dialog';
        dialog.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0,0,0,0.5);
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
        `;
        
        const content = document.createElement('div');
        content.style.cssText = `
            background: white;
            border-radius: 8px;
            padding: 30px;
            max-width: 400px;
            width: 90%;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
            font-family: Arial, sans-serif;
        `;
        
        content.innerHTML = `
            <h3 style="margin: 0 0 20px 0; color: #333;">${texts.title}</h3>
            <p style="margin: 0 0 15px 0; color: #666;">${texts.subtitle}</p>
            
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: bold;">${texts.country}:</label>
                <select id="native-country-code" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                    <option value="86">🇨🇳 中国 (+86)</option>
                    <option value="1">🇺🇸 美国 (+1)</option>
                    <option value="44">🇬🇧 英国 (+44)</option>
                </select>
            </div>
            
            <div style="margin-bottom: 20px;">
                <label style="display: block; margin-bottom: 5px; font-weight: bold;">${texts.phoneNumber}:</label>
                <input type="tel" id="native-phone-number" placeholder="${texts.phoneNumberPlaceholder}" 
                       style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box;">
            </div>
            
            <div style="display: flex; gap: 10px; justify-content: flex-end;">
                <button id="native-cancel-btn" style="
                    padding: 10px 20px;
                    border: 1px solid #ddd;
                    background: white;
                    border-radius: 4px;
                    cursor: pointer;
                ">${texts.cancel}</button>
                <button id="native-send-btn" style="
                    padding: 10px 20px;
                    border: none;
                    background: #25d366;
                    color: white;
                    border-radius: 4px;
                    cursor: pointer;
                ">${texts.openConversation}</button>
            </div>
        `;
        
        dialog.appendChild(content);
        document.body.appendChild(dialog);
        
        // 事件处理
        const countrySelect = document.getElementById('native-country-code');
        const phoneInput = document.getElementById('native-phone-number');
        const cancelBtn = document.getElementById('native-cancel-btn');
        const sendBtn = document.getElementById('native-send-btn');
        
        // 如果有完整的国家数据，填充选项
        if (typeof CountryCodes !== 'undefined') {
            countrySelect.innerHTML = '';
            CountryCodes.slice(0, 20).forEach(country => { // 只显示前20个避免太长
                const option = document.createElement('option');
                option.value = country.dialCode;
                option.textContent = `${country.flag} ${this.getCountryName(country)} (+${country.dialCode})`;
                if (country.code === 'CN') option.selected = true;
                countrySelect.appendChild(option);
            });
        }
        
        // 取消按钮
        cancelBtn.addEventListener('click', () => {
            document.body.removeChild(dialog);
        });
        
        // 禁用点击外部关闭 - 用户只能通过按钮关闭
        // dialog.addEventListener('click', (e) => {
        //     if (e.target === dialog) {
        //         document.body.removeChild(dialog);
        //     }
        // });
        
        // 发送按钮 - 使用原版WhatsUp的方法
        sendBtn.addEventListener('click', () => {
            const countryCode = countrySelect.value;
            const phoneNumber = phoneInput.value.trim();
            
            if (!phoneNumber) {
                alert(texts.error);
                return;
            }
            
            const cleanNumber = phoneNumber.replace(/[^\d]/g, '');
            if (cleanNumber.length < 6) {
                alert(texts.validation.invalid);
                return;
            }
            
            const fullNumber = countryCode + cleanNumber;
            
            // 使用原版WhatsUp的AbreConversaCom2方法
            if (typeof AbreConversaCom2 === 'function') {
                AbreConversaCom2(fullNumber);
            } else {
                // 备用方法：直接使用whatsapp://协议
                const link = document.createElement("a");
                link.setAttribute("href", "whatsapp://send?phone=" + fullNumber);
                document.body.appendChild(link);
                link.click();
                link.outerHTML = "";
            }
            
            // 关闭对话框
            document.body.removeChild(dialog);
        });
        
        // 聚焦到电话号码输入框
        setTimeout(() => {
            phoneInput.focus();
        }, 100);
        
        // 回车键提交
        phoneInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                sendBtn.click();
            }
        });
    }

    /**
     * 清理资源
     */
    cleanup() {
        // 清理事件监听器和资源
        this.countrySelect = null;
        this.countryDropdown = null;
        this.phoneInput = null;
        this.isDropdownOpen = false;
    }
}

// 导出模块到全局
if (typeof window !== 'undefined') {
    window.SendToNonContactUI = SendToNonContactUI;
}

// Node.js 环境导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SendToNonContactUI;
}
