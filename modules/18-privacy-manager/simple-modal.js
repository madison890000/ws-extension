/**
 * WhatsUp+ Simple Privacy Modal
 * 基于原版实现的简化模态框组件
 */

window.SimplePrivacyModal = {
    // 显示隐私设置模态框 - 完全匹配原版界面
    showPrivacyModal() {
        console.log('🔒 显示隐私设置模态框');
        
        const strings = window.SimplePrivacyCore.getLocalizedStrings();
        console.log('🌐 当前语言:', window.SimplePrivacyCore.currentLang, '字符串:', strings);
        
        // 获取当前设置状态
        const currentSettings = {
            blurRecentMessages: localStorage.getItem("blurrecentmsgs") === "true",
            blurContactNames: localStorage.getItem("blurcontactnames") === "true",
            blurContactPhotos: localStorage.getItem("blurcontactphotos") === "true",
            blurMessages: localStorage.getItem("blurmessages") === "true",
            hideOnlineStatus: localStorage.getItem("esconderonline") === "true",
            hideTypingStatus: localStorage.getItem("esconderescrevendo") === "true",
            hideReadReceipts: localStorage.getItem("habilitatickazul") === "true",
            hideAudioListened: localStorage.getItem("escondeouviuaudio") === "true",
            disableStatusViewed: localStorage.getItem("desabilitaviustatus") === "true",
            contactOnlineNotify: localStorage.getItem("contactonlinenotify") === "true",
            specificContactNotify: localStorage.getItem("specificcontactnotify") === "true"
        };
        
        console.log('⚙️ 当前设置状态:', currentSettings);
        
        // 创建完全匹配原版的模态框HTML
        const modalHTML = `
            <div style="max-width: 600px; width: 100%;">
                <!-- 顶部蓝色说明区域 -->
                <div class="col-xl-12 mt-2">
                    <div class="card bg-primary mini-stat position-relative">
                        <div class="card-body">
                            <div class="mini-stat-desc">
                                <div class="text-white" style="font-size: 0.80rem;">
                                    <p><span class="ml-2">${strings.privacyDescription}</span></p>
                                    <p><span class="ml-2">${strings.privacyDescription2}</span></p>
                                    <h6 class="text-uppercase verti-label text-white-50" style="font-size: 0.50rem; position: absolute; right: 15px; top: 30px;"><strong>WHATSUP+</strong></h6>
                                </div>
                                <div class="mini-stat-icon" style="position: absolute; right: 15px; top: 50%; transform: translateY(-50%);">
                                    <i class="mdi mdi-fingerprint-off" style="font-size: 3rem; opacity: 0.7;"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- DISPLAY 部分 - 4个选项 -->
                <div class="card mt-3 mr-3 ml-3">
                    <div class="card-body" style="padding: 0.75rem;">
                        <h4 class="header-title mb-3" style="font-size: 16px; font-weight: 600; color: #495057;">${strings.privacyBlurTitle}</h4>
                        
                        <div class="custom-control custom-switch mb-2">
                            <input type="checkbox" class="custom-control-input" id="settings-check2455" name="settings-check2455" ${currentSettings.blurRecentMessages ? 'checked' : ''}>
                            <label class="custom-control-label font-weight-normal" for="settings-check2455" style="font-size: 14px;">${strings.blurRecentMessages}</label>
                        </div>
                        
                        <div class="custom-control custom-switch mb-2">
                            <input type="checkbox" class="custom-control-input" id="settings-check2456" name="settings-check2456" ${currentSettings.blurContactNames ? 'checked' : ''}>
                            <label class="custom-control-label font-weight-normal" for="settings-check2456" style="font-size: 14px;">${strings.blurContactNames}</label>
                        </div>
                        
                        <div class="custom-control custom-switch mb-2">
                            <input type="checkbox" class="custom-control-input" id="settings-check2457" name="settings-check2457" ${currentSettings.blurContactPhotos ? 'checked' : ''}>
                            <label class="custom-control-label font-weight-normal" for="settings-check2457" style="font-size: 14px;">${strings.blurContactPhotos}</label>
                        </div>
                        
                        <div class="custom-control custom-switch mb-2">
                            <input type="checkbox" class="custom-control-input" id="settings-check2458" name="settings-check2458" ${currentSettings.blurMessages ? 'checked' : ''}>
                            <label class="custom-control-label font-weight-normal" for="settings-check2458" style="font-size: 14px;">${strings.blurMessages}</label>
                        </div>
                    </div>
                </div>
                
                <!-- CONVERSATIONS 部分 - 7个选项（完整版本） -->
                <div class="card mt-3 mr-3 ml-3">
                    <div class="card-body" style="padding: 0.75rem;">
                        <h4 class="header-title mb-3" style="font-size: 16px; font-weight: 600; color: #495057;">${strings.stealthModeTitle}</h4>
                        
                        <div class="custom-control custom-switch mb-2">
                            <input type="checkbox" class="custom-control-input" id="settings-check22" name="settings-check22" ${currentSettings.hideOnlineStatus ? 'checked' : ''}>
                            <label class="custom-control-label font-weight-normal" for="settings-check22" style="font-size: 14px;">${strings.hideOnlineStatus}</label>
                        </div>
                        
                        <div class="custom-control custom-switch mb-2">
                            <input type="checkbox" class="custom-control-input" id="settings-check2" name="settings-check2" ${currentSettings.hideTypingStatus ? 'checked' : ''}>
                            <label class="custom-control-label font-weight-normal" for="settings-check2" style="font-size: 14px;">${strings.hideTypingStatus}</label>
                        </div>
                        
                        <div class="custom-control custom-switch mb-2">
                            <input type="checkbox" class="custom-control-input" id="settings-check2459" name="settings-check2459" ${currentSettings.hideAudioListened ? 'checked' : ''}>
                            <label class="custom-control-label font-weight-normal" for="settings-check2459" style="font-size: 14px;">${strings.hideAudioListened}</label>
                        </div>
                        
                        <div class="custom-control custom-switch mb-2">
                            <input type="checkbox" class="custom-control-input" id="settings-check2845968" name="settings-check2845968" ${currentSettings.hideReadReceipts ? 'checked' : ''}>
                            <label class="custom-control-label font-weight-normal" for="settings-check2845968" style="font-size: 14px;">${strings.hideReadReceipts}</label>
                        </div>
                        
                        <div class="custom-control custom-switch mb-2">
                            <input type="checkbox" class="custom-control-input" id="settings-check2845968111" name="settings-check2845968111" ${currentSettings.disableStatusViewed ? 'checked' : ''}>
                            <label class="custom-control-label font-weight-normal" for="settings-check2845968111" style="font-size: 14px;">${strings.disableStatusViewed}</label>
                        </div>
                        
                        <!-- 联系人通知功能暂时隐藏 -->
                        <div class="custom-control custom-switch mb-2" style="display: none;">
                            <input type="checkbox" class="custom-control-input" id="settings-check222" name="settings-check222" ${currentSettings.contactOnlineNotify ? 'checked' : ''}>
                            <label class="custom-control-label font-weight-normal" for="settings-check222" style="font-size: 14px;">${strings.contactOnlineNotify}</label>
                        </div>
                        
                        <div class="custom-control custom-switch mb-2" style="display: none;">
                            <input type="checkbox" class="custom-control-input" id="settings-check2460" name="settings-check2460" ${currentSettings.specificContactNotify ? 'checked' : ''}>
                            <label class="custom-control-label font-weight-normal" for="settings-check2460" style="font-size: 14px;">${strings.specificContactNotify}</label>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // 使用可用的模态框库显示
        console.log('📚 检查可用的模态框库...');
        console.log('Alertify可用:', typeof alertify !== 'undefined');
        console.log('SweetAlert2可用:', typeof Swal !== 'undefined');
        
        if (typeof alertify !== 'undefined') {
            console.log('✅ 使用Alertify显示模态框');
            this.showAlertifyModal(modalHTML, strings);
        } else if (typeof Swal !== 'undefined') {
            console.log('✅ 使用SweetAlert2显示模态框');
            this.showSwalModal(modalHTML, strings);
        } else {
            console.log('✅ 使用原生模态框');
            this.showNativeModal(modalHTML, strings);
        }
    },
    
    // 使用Alertify显示模态框 - 基于原版的同步保存机制
    showAlertifyModal(modalHTML, strings) {
        const self = this;
        
        alertify.confirm(modalHTML, 
            // 确认回调 - 同步保存设置
            function(e, v) {
                try {
                    console.log('🔄 保存按钮被点击');
                    // 直接同步保存设置 - 基于原版实现
                    self.saveSettingsFromModal();
                    
                    // 显示成功消息
                    if (typeof toastr !== 'undefined') {
                        toastr.success(strings.success);
                    } else {
                        alert(strings.success);
                    }
                    console.log('✅ 隐私设置保存成功');
                } catch (error) {
                    console.error('❌ Failed to save privacy settings:', error);
                    if (typeof toastr !== 'undefined') {
                        toastr.error('保存失败: ' + error.message);
                    } else {
                        alert('保存失败: ' + error.message);
                    }
                }
            },
            // 取消回调 - 恢复之前的设置
            function() {
                console.log('🔄 取消按钮被点击');
                window.SimplePrivacyCore.loadSavedSettings();
                console.log('✅ 隐私设置已恢复');
            }
        )
        .set('title', `<i class="mdi mdi-fingerprint-off mr-1 pr-2"></i> ${strings.privacyTitle}`)
        .set('resizable', true)
        .set('transition', 'fade')
        .resizeTo('625', '650')
        .set('maximizable', false)
        .set('modal', false)
        .pin()
        .set({
            labels: {
                ok: strings.save,
                cancel: strings.close
            }
        });
        
        // 等待模态框渲染完成后设置实时预览
        setTimeout(() => {
            this.setupRealTimePreview();
            console.log('✅ 实时预览已设置');
        }, 100);
    },
    
    // 使用SweetAlert2显示模态框
    showSwalModal(modalHTML, strings) {
        Swal.fire({
            title: `<i class="mdi mdi-fingerprint-off mr-1 pr-2"></i> ${strings.privacyTitle}`,
            html: modalHTML,
            width: '650px',
            showCancelButton: true,
            confirmButtonText: strings.save,
            cancelButtonText: strings.close,
            confirmButtonColor: '#00a884',
            cancelButtonColor: '#6c757d',
            customClass: {
                popup: 'privacy-swal-popup',
                title: 'privacy-swal-title',
                htmlContainer: 'privacy-swal-content',
                confirmButton: 'privacy-swal-confirm',
                cancelButton: 'privacy-swal-cancel'
            },
            preConfirm: () => {
                try {
                    this.saveSettingsFromModal();
                    return true;
                } catch (error) {
                    Swal.showValidationMessage('Failed to save settings');
                    return false;
                }
            }
        }).then((result) => {
            if (result.isConfirmed) {
                Swal.fire({
                    icon: 'success',
                    title: strings.success,
                    showConfirmButton: false,
                    timer: 2000,
                    customClass: {
                        popup: 'privacy-success-popup'
                    }
                });
            } else {
                window.SimplePrivacyCore.loadSavedSettings();
            }
        });
        
        // 添加自定义样式
        this.addSwalStyles();
        
        // 设置实时预览
        setTimeout(() => {
            this.setupRealTimePreview();
        }, 100);
    },
    
    // 原生模态框实现
    showNativeModal(modalHTML, strings) {
        const modal = document.createElement('div');
        modal.id = 'simple-privacy-modal';
        modal.innerHTML = `
            <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.7); display: flex; align-items: center; justify-content: center; z-index: 999999;">
                <div style="background: white; border-radius: 12px; padding: 30px; max-width: 600px; width: 90%; max-height: 80vh; overflow-y: auto;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                        <h2 style="margin: 0; color: #333;">🔒 ${strings.privacyTitle}</h2>
                        <button id="privacy-modal-close" style="background: none; border: none; font-size: 24px; cursor: pointer;">&times;</button>
                    </div>
                    ${modalHTML}
                    <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 20px;">
                        <button id="privacy-modal-cancel" style="padding: 10px 20px; border: 1px solid #ddd; background: white; border-radius: 6px; cursor: pointer;">${strings.close}</button>
                        <button id="privacy-modal-save" style="padding: 10px 20px; border: none; background: #00a884; color: white; border-radius: 6px; cursor: pointer;">${strings.save}</button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // 设置事件处理器
        const closeModal = () => {
            document.body.removeChild(modal);
            window.SimplePrivacyCore.loadSavedSettings();
        };
        
        const saveModal = () => {
            try {
                this.saveSettingsFromModal();
                document.body.removeChild(modal);
                alert(strings.success);
            } catch (error) {
                alert('Failed to save settings');
            }
        };
        
        document.getElementById('privacy-modal-close').addEventListener('click', closeModal);
        document.getElementById('privacy-modal-cancel').addEventListener('click', closeModal);
        document.getElementById('privacy-modal-save').addEventListener('click', saveModal);
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal();
            }
        });
        
        // 设置实时预览
        this.setupRealTimePreview();
    },
    
    // 添加SweetAlert2自定义样式
    addSwalStyles() {
        const existingStyle = document.getElementById('privacy-swal-styles');
        if (existingStyle) {
            return; // 样式已存在
        }

        const style = document.createElement('style');
        style.id = 'privacy-swal-styles';
        style.textContent = `
            /* Privacy SweetAlert2 自定义样式 */
            .privacy-swal-popup {
                border-radius: 12px !important;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
            }
            
            .privacy-swal-title {
                font-size: 18px !important;
                font-weight: 600 !important;
                color: #495057 !important;
                padding: 20px 20px 10px 20px !important;
            }
            
            .privacy-swal-content {
                padding: 0 !important;
                margin: 0 !important;
            }
            
            .privacy-swal-confirm {
                font-weight: 600 !important;
                text-transform: uppercase !important;
                font-size: 13px !important;
                letter-spacing: 0.5px !important;
                padding: 10px 25px !important;
                border-radius: 6px !important;
            }
            
            .privacy-swal-cancel {
                font-weight: 600 !important;
                text-transform: uppercase !important;
                font-size: 13px !important;
                letter-spacing: 0.5px !important;
                padding: 10px 25px !important;
                border-radius: 6px !important;
            }
            
            .privacy-success-popup {
                border-radius: 8px !important;
            }
            
            /* Bootstrap样式支持 */
            .card {
                background-color: #fff;
                border: 1px solid rgba(0,0,0,.125);
                border-radius: 0.375rem;
                box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075);
                margin-bottom: 1.5rem;
            }
            
            .card-body {
                flex: 1 1 auto;
                padding: 1rem;
            }
            
            .bg-primary {
                background: linear-gradient(45deg, #667eea 0%, #764ba2 100%) !important;
            }
            
            .text-white {
                color: #fff !important;
            }
            
            .custom-control {
                position: relative;
                display: block;
                min-height: 1.5rem;
                padding-left: 2.5rem;
                margin-bottom: 0.5rem;
            }
            
            .custom-control-input {
                position: absolute;
                left: 0;
                z-index: -1;
                width: 1rem;
                height: 1.25rem;
                opacity: 0;
            }
            
            .custom-control-label {
                position: relative;
                margin-bottom: 0;
                vertical-align: top;
                font-size: 14px;
                line-height: 1.5;
                color: #495057;
            }
            
            .custom-control-label::before {
                position: absolute;
                top: 0.125rem;
                left: -2.5rem;
                display: block;
                width: 2rem;
                height: 1rem;
                pointer-events: none;
                content: "";
                background-color: #adb5bd;
                border-radius: 0.5rem;
                transition: background-color 0.15s ease-in-out, border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out;
            }
            
            .custom-control-label::after {
                position: absolute;
                top: calc(0.125rem + 2px);
                left: calc(-2.5rem + 2px);
                display: block;
                width: calc(1rem - 4px);
                height: calc(1rem - 4px);
                content: "";
                background: #fff;
                border-radius: 50%;
                transition: transform 0.15s ease-in-out, background-color 0.15s ease-in-out, border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out;
            }
            
            .custom-control-input:checked ~ .custom-control-label::before {
                color: #fff;
                border-color: #00a884;
                background-color: #00a884;
            }
            
            .custom-control-input:checked ~ .custom-control-label::after {
                background-color: #fff;
                transform: translateX(0.75rem);
            }
            
            .header-title {
                font-size: 16px;
                font-weight: 600;
                color: #495057;
                margin-bottom: 1rem;
            }
            
            .mt-2 { margin-top: 0.5rem !important; }
            .mt-3 { margin-top: 1rem !important; }
            .mb-2 { margin-bottom: 0.5rem !important; }
            .mb-3 { margin-bottom: 1rem !important; }
            .mr-3 { margin-right: 1rem !important; }
            .ml-2 { margin-left: 0.5rem !important; }
            .ml-3 { margin-left: 1rem !important; }
            .font-weight-normal { font-weight: 400 !important; }
        `;
        
        document.head.appendChild(style);
    },
    
    // 设置实时预览 - 基于原版实现
    setupRealTimePreview() {
        // 模糊设置实时预览
        $(document).on("click", "#settings-check2455", (e) => {
            window.SimplePrivacyCore.applyBlurRecentMessages(e.target.checked);
        });
        
        $(document).on("click", "#settings-check2456", (e) => {
            window.SimplePrivacyCore.applyBlurContactNames(e.target.checked);
        });
        
        $(document).on("click", "#settings-check2457", (e) => {
            window.SimplePrivacyCore.applyBlurContactPhotos(e.target.checked);
        });
        
        $(document).on("click", "#settings-check2458", (e) => {
            window.SimplePrivacyCore.applyBlurMessages(e.target.checked);
        });
        
        // 隐身设置实时预览（如果WUPE可用）
        $(document).on("click", "#settings-check22", (e) => {
            if (window.WUPE && window.WUPE.priv) {
                WUPE.priv.online(e.target.checked);
            }
        });
        
        $(document).on("click", "#settings-check2", (e) => {
            if (window.WUPE && window.WUPE.priv) {
                WUPE.priv.digitando(e.target.checked);
            }
        });
        
        $(document).on("click", "#settings-check2845968", (e) => {
            if (window.WUPE && window.WUPE.priv) {
                WUPE.priv.visualizou(e.target.checked);
            }
        });
        
        $(document).on("click", "#settings-check2845968111", (e) => {
            if (window.WUPE && window.WUPE.priv) {
                WUPE.priv.viustatus(e.target.checked);
            }
        });
        
        $(document).on("click", "#settings-check2459", (e) => {
            if (window.WUPE && window.WUPE.priv) {
                WUPE.priv.ouvindo(e.target.checked);
            }
        });
        
        // 新增的通知选项实时预览 - 基于原版实现
        $(document).on("click", "#settings-check222", (e) => {
            // 联系人上线通知
            console.log('联系人上线通知设置:', e.target.checked);
            if (window.SimplePrivacyCore) {
                window.SimplePrivacyCore.enableContactOnlineNotify(e.target.checked);
            }
        });
        
        $(document).on("click", "#settings-check2460", (e) => {
            // 特定联系人上线通知
            console.log('特定联系人上线通知设置:', e.target.checked);
            if (window.SimplePrivacyCore) {
                // 获取已选择的特定联系人（如果有的话）
                const specificContacts = this.getSelectedSpecificContacts();
                window.SimplePrivacyCore.enableSpecificContactNotify(e.target.checked, specificContacts);
            }
        });
    },
    
    // 从模态框保存设置 - 基于原版的同步保存机制
    saveSettingsFromModal() {
        try {
            console.log('%c💾 开始保存隐私设置...', 'color: #2196F3; font-weight: bold; font-size: 14px;');
            
            // 获取所有设置
            const settings = {
                blurRecentMessages: document.getElementById("settings-check2455")?.checked || false,
                blurContactNames: document.getElementById("settings-check2456")?.checked || false,
                blurContactPhotos: document.getElementById("settings-check2457")?.checked || false,
                blurMessages: document.getElementById("settings-check2458")?.checked || false,
                hideOnlineStatus: document.getElementById("settings-check22")?.checked || false,
                hideTypingStatus: document.getElementById("settings-check2")?.checked || false,
                hideReadReceipts: document.getElementById("settings-check2845968")?.checked || false,
                hideAudioListened: document.getElementById("settings-check2459")?.checked || false,
                disableStatusViewed: document.getElementById("settings-check2845968111")?.checked || false,
                contactOnlineNotify: document.getElementById("settings-check222")?.checked || false,
                specificContactNotify: document.getElementById("settings-check2460")?.checked || false
            };
            
            console.log('📋 读取到的设置值:', settings);
            console.log('🔑 已读回执复选框状态:', {
                element: document.getElementById("settings-check2845968"),
                checked: document.getElementById("settings-check2845968")?.checked,
                value: settings.hideReadReceipts
            });
            
            // 同步保存到localStorage - 基于原版实现，添加错误处理
            try {
                console.log('💾 正在保存到 localStorage...');
                
                localStorage.setItem("blurrecentmsgs", settings.blurRecentMessages.toString());
                localStorage.setItem("blurcontactnames", settings.blurContactNames.toString());
                localStorage.setItem("blurcontactphotos", settings.blurContactPhotos.toString());
                localStorage.setItem("blurmessages", settings.blurMessages.toString());
                localStorage.setItem("esconderonline", settings.hideOnlineStatus.toString());
                localStorage.setItem("esconderescrevendo", settings.hideTypingStatus.toString());
                localStorage.setItem("habilitatickazul", settings.hideReadReceipts.toString());
                localStorage.setItem("escondeouviuaudio", settings.hideAudioListened.toString());
                localStorage.setItem("desabilitaviustatus", settings.disableStatusViewed.toString());
                localStorage.setItem("contactonlinenotify", settings.contactOnlineNotify.toString());
                localStorage.setItem("specificcontactnotify", settings.specificContactNotify.toString());
                
                console.log('✅ localStorage 保存完成');
                console.log('🔑 验证 habilitatickazul:', localStorage.getItem("habilitatickazul"));
                
            } catch (storageError) {
                console.error('❌ Failed to save to localStorage:', storageError);
                throw new Error('Failed to save settings to storage');
            }
            
            // 立即应用所有设置，添加错误处理
            try {
                window.SimplePrivacyCore.applyBlurRecentMessages(settings.blurRecentMessages);
                window.SimplePrivacyCore.applyBlurContactNames(settings.blurContactNames);
                window.SimplePrivacyCore.applyBlurContactPhotos(settings.blurContactPhotos);
                window.SimplePrivacyCore.applyBlurMessages(settings.blurMessages);
            } catch (blurError) {
                console.error('❌ Failed to apply blur settings:', blurError);
                // 继续执行，不抛出错误，因为这不是致命错误
            }
            
            // 应用隐身设置（如果WUPE可用），添加错误处理
            try {
                if (window.WUPE && window.WUPE.priv) {
                    if (typeof WUPE.priv.online === 'function') {
                        WUPE.priv.online(settings.hideOnlineStatus);
                    }
                    if (typeof WUPE.priv.digitando === 'function') {
                        WUPE.priv.digitando(settings.hideTypingStatus);
                    }
                    if (typeof WUPE.priv.visualizou === 'function') {
                        WUPE.priv.visualizou(settings.hideReadReceipts);
                    }
                    if (typeof WUPE.priv.viustatus === 'function') {
                        WUPE.priv.viustatus(settings.disableStatusViewed);
                    }
                    if (typeof WUPE.priv.ouvindo === 'function') {
                        WUPE.priv.ouvindo(settings.hideAudioListened);
                    }
                } else {
                    console.warn('⚠️ WUPE privacy functions not available');
                }
                
                // 立即通知页面上下文拦截器
                console.log('📡 通知页面拦截器更新设置...');
                if (settings.hideReadReceipts) {
                    window.dispatchEvent(new CustomEvent('WUPE_PRIVACY_COMMAND', {
                        detail: { action: 'readReceipts', enabled: true }
                    }));
                    console.log('✅ 已通知拦截器启用已读回执禁用');
                } else {
                    window.dispatchEvent(new CustomEvent('WUPE_PRIVACY_COMMAND', {
                        detail: { action: 'readReceipts', enabled: false }
                    }));
                    console.log('✅ 已通知拦截器禁用已读回执禁用');
                }
                
                // 通知 Background Script 应用网络层规则
                console.log('📡 通知 Background Script 应用网络层规则...');
                chrome.runtime.sendMessage({
                    type: 'updatePrivacyRules',
                    settings: {
                        disableReadReceipts: settings.hideReadReceipts
                    }
                }, (response) => {
                    if (response && response.success) {
                        console.log('✅ 网络层规则已应用');
                        console.log('⚠️ 页面将重新加载以使规则生效');
                    } else {
                        console.warn('⚠️ 网络层规则应用失败');
                    }
                });
                
            } catch (wupeError) {
                console.error('❌ Failed to apply WUPE privacy settings:', wupeError);
                // 继续执行，不抛出错误，因为这不是致命错误
            }
            
            // 应用联系人通知设置
            try {
                if (window.SimplePrivacyCore) {
                    // 应用联系人上线通知设置
                    if (settings.contactOnlineNotify) {
                        window.SimplePrivacyCore.enableContactOnlineNotify(true);
                    } else {
                        window.SimplePrivacyCore.enableContactOnlineNotify(false);
                    }
                    
                    // 应用特定联系人通知设置
                    if (settings.specificContactNotify) {
                        const specificContacts = this.getSelectedSpecificContacts();
                        window.SimplePrivacyCore.enableSpecificContactNotify(true, specificContacts);
                    } else {
                        window.SimplePrivacyCore.enableSpecificContactNotify(false, []);
                    }
                }
            } catch (notificationError) {
                console.error('❌ Failed to apply contact notification settings:', notificationError);
                // 继续执行，不抛出错误，因为这不是致命错误
            }
            
            console.log('✅ Privacy settings saved successfully', settings);
            
        } catch (error) {
            console.error('❌ Failed to save privacy settings:', error);
            // 重新抛出错误以便上层处理
            throw new Error(`Failed to save privacy settings: ${error.message}`);
        }
    },
    
    // 获取选中的特定联系人 - 基于原版实现
    getSelectedSpecificContacts() {
        try {
            // 尝试从localStorage获取已保存的特定联系人
            const savedContacts = localStorage.getItem("contatosrecebenotifi");
            if (savedContacts) {
                return JSON.parse(savedContacts);
            }
            
            // 如果没有保存的联系人，返回空数组
            return [];
            
        } catch (error) {
            console.error('Failed to get specific contacts:', error);
            return [];
        }
    },
    
    // 设置特定联系人列表
    setSpecificContacts(contacts) {
        try {
            localStorage.setItem("contatosrecebenotifi", JSON.stringify(contacts));
            console.log('Specific contacts saved:', contacts);
        } catch (error) {
            console.error('Failed to save specific contacts:', error);
        }
    }
};

