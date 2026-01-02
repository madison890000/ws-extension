/**
 * WhatsUp+ Simple Privacy Manager Core
 * 基于原版实现的简化核心功能，直接整合到模块中
 */

window.SimplePrivacyCore = {
    // 语言和本地化
    currentLang: 'en',
    
    // 初始化
    init() {
        this.detectLanguage();
        
        // 延迟加载设置，等待DOM准备好
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                this.loadSavedSettings();
            });
        } else {
            // DOM已准备好，延迟一点确保head元素存在
            setTimeout(() => {
                this.loadSavedSettings();
            }, 100);
        }
        
        this.applyExistingSettings();
    },
    
    // 检测语言
    detectLanguage() {
        // 优先使用 Chrome i18n API 获取扩展的UI语言
        let fullLang = 'en';
        if (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getUILanguage) {
            fullLang = chrome.i18n.getUILanguage().toLowerCase();
            console.log('🌐 Chrome扩展语言:', fullLang);
        } else {
            // 回退到浏览器语言
            fullLang = (navigator.language || 'en').toLowerCase();
            console.log('🌐 浏览器语言:', fullLang);
        }
        
        const lang = fullLang.split(/[^a-z]/)[0];
        
        // 处理中文语言
        if (fullLang.includes('zh')) {
            // 简体中文
            if (fullLang.includes('cn') || fullLang.includes('hans')) {
                this.currentLang = 'zh_CN';
                return;
            }
            // 默认为简体中文
            this.currentLang = 'zh_CN';
            return;
        }
        
        this.currentLang = ['en', 'fr', 'es', 'pt'].includes(lang) ? lang : 'en';
        console.log('🌐 检测到的语言:', this.currentLang);
    },
    
    // 加载已保存的设置
    loadSavedSettings() {
        try {
            // 在页面加载时应用已保存的设置
            if (localStorage.getItem("blurrecentmsgs") === "true") {
                this.applyBlurRecentMessages(true);
            }
            if (localStorage.getItem("blurcontactnames") === "true") {
                this.applyBlurContactNames(true);
            }
            if (localStorage.getItem("blurcontactphotos") === "true") {
                this.applyBlurContactPhotos(true);
            }
            if (localStorage.getItem("blurmessages") === "true") {
                this.applyBlurMessages(true);
            }
        } catch (error) {
            console.error('Failed to load saved privacy settings:', error);
        }
    },
    
    // 应用现有设置（页面刷新后恢复）
    applyExistingSettings() {
        // 这里会在DOM准备好后应用设置
        const checkDOM = setInterval(() => {
            if (document.querySelector('#pane-side')) {
                clearInterval(checkDOM);
                this.loadSavedSettings();
            }
        }, 100);
    },
    
    // 获取本地化字符串
    getLocalizedStrings() {
        const strings = {
            en: {
                privacyTitle: 'Privacy options',
                privacyDescription: 'Ensure your privacy according to your needs.',
                privacyDescription2: 'You can continue to have access to your contact information without needing to share your information as well.',
                privacyBlurTitle: 'DISPLAY',
                stealthModeTitle: 'CONVERSATIONS',
                blurRecentMessages: 'Blur recent messages',
                blurContactNames: 'Blur contact names',
                blurContactPhotos: 'Blur contact photos',
                blurMessages: 'Blur conversation messages',
                hideOnlineStatus: 'Hide online (Stealth Mode)',
                hideTypingStatus: 'Hide by typing...',
                hideReadReceipts: 'Disable Letting Them Know You\'ve Viewed Messages (Blue Ticks)',
                hideAudioListened: 'Disable Letting Them Know You\'ve Heard Audio Messages',
                disableStatusViewed: 'Disable letting people know you\'ve seen status',
                contactOnlineNotify: 'Receive notification when contacts go online/offline',
                specificContactNotify: 'Receive notification when SPECIFIC contacts go online/offline',
                save: 'SAVE',
                close: 'CLOSE',
                success: 'Privacy options saved successfully!'
            },
            pt: {
                privacyTitle: 'Opções de Privacidade',
                privacyDescription: 'Garanta sua privacidade de acordo com suas necessidades.',
                privacyDescription2: 'Você pode continuar a ter acesso às informações de contato sem precisar compartilhar suas informações também.',
                privacyBlurTitle: 'DISPLAY',
                stealthModeTitle: 'CONVERSATIONS',
                blurRecentMessages: 'Esconder mensagens recentes',
                blurContactNames: 'Esconder nome dos contatos',
                blurContactPhotos: 'Esconder fotos dos contatos',
                blurMessages: 'Esconder mensagens das conversas',
                hideOnlineStatus: 'Esconder online (Modo Stealth)',
                hideTypingStatus: 'Esconder digitando...',
                hideReadReceipts: 'Desabilitar ticks azuis',
                hideAudioListened: 'Impedir que saibam que você ouviu mensagens de áudio',
                disableStatusViewed: 'Impedir que saibam que você visualizou status',
                contactOnlineNotify: 'Receber notificação quando qualquer contato ficar online/offline',
                specificContactNotify: 'Receber notificação quando contatos ESPECÍFICOS ficarem online/offline',
                save: 'SAVE',
                close: 'CLOSE',
                success: 'Opções de privacidade salvas com sucesso!'
            },
            es: {
                privacyTitle: 'Opciones de Privacidad',
                privacyDescription: 'Asegure su privacidad según sus necesidades.',
                privacyDescription2: 'Puede continuar teniendo acceso a la información de sus contactos sin necesidad de compartir su información también.',
                privacyBlurTitle: 'DISPLAY',
                stealthModeTitle: 'CONVERSATIONS',
                blurRecentMessages: 'Desenfocar mensajes recientes',
                blurContactNames: 'Desenfocar los nombres de los contactos',
                blurContactPhotos: 'Desenfocar fotos de contacto',
                blurMessages: 'Desenfocar mensajes de conversación',
                hideOnlineStatus: 'Ocultar en línea (Modo sigilo)',
                hideTypingStatus: 'Ocultar escribiendo...',
                hideReadReceipts: 'Deshabilitar ticks azules',
                hideAudioListened: 'Desactive la opción para informarles que ha escuchado mensajes de audio',
                disableStatusViewed: 'Inhabilita que la gente sepa que has visto el estado',
                contactOnlineNotify: 'Reciba notificaciones cuando los contactos se conecten / desconecten',
                specificContactNotify: 'Reciba notificaciones cuando contactos ESPECÍFICOS se conecten/desconecten',
                save: 'SAVE',
                close: 'CLOSE',
                success: '¡Las opciones de privacidad se guardaron correctamente!'
            },
            fr: {
                privacyTitle: 'Options de Confidentialité',
                privacyDescription: 'Assurez votre confidentialité selon vos besoins.',
                privacyDescription2: 'Vous pouvez continuer à avoir accès aux informations de vos contacts sans avoir besoin de partager vos informations également.',
                privacyBlurTitle: 'DISPLAY',
                stealthModeTitle: 'CONVERSATIONS',
                blurRecentMessages: 'Flou les messages récents',
                blurContactNames: 'Flou des noms de contacts',
                blurContactPhotos: 'Flou des photos de contact',
                blurMessages: 'Flou des messages de conversation',
                hideOnlineStatus: 'Cachez-vous en ligne (Mode furtif)',
                hideTypingStatus: 'Cacher en tapant...',
                hideReadReceipts: 'Désactiver les ticks bleus',
                hideAudioListened: 'Désactiver leur faire savoir que vous avez entendu des messages audio',
                disableStatusViewed: 'Désactiver le fait d\'informer les gens que vous avez vu le statut',
                contactOnlineNotify: 'Recevez une notification lorsque les contacts sont en ligne/hors ligne',
                specificContactNotify: 'Recevez une notification lorsque des contacts SPÉCIFIQUES passent en ligne/hors ligne',
                save: 'SAVE',
                close: 'CLOSE',
                success: 'Les options de confidentialité ont été enregistrées avec succès!'
            },
            zh_CN: {
                privacyTitle: '隐私设置',
                privacyDescription: '根据您的需求确保隐私保护。',
                privacyDescription2: '您可以继续访问联系人信息，而无需共享您的信息。',
                privacyBlurTitle: '显示',
                stealthModeTitle: '对话',
                blurRecentMessages: '模糊最近消息',
                blurContactNames: '模糊联系人姓名',
                blurContactPhotos: '模糊联系人头像',
                blurMessages: '模糊对话消息',
                hideOnlineStatus: '隐藏在线状态（隐身模式）',
                hideTypingStatus: '隐藏正在输入状态',
                hideReadReceipts: '禁用已读回执（蓝色勾选）',
                hideAudioListened: '禁用让他们知道您已收听音频消息',
                disableStatusViewed: '禁用让人们知道您已查看状态',
                contactOnlineNotify: '当联系人上线/下线时接收通知',
                specificContactNotify: '当特定联系人上线/下线时接收通知',
                save: '保存',
                close: '关闭',
                success: '隐私设置保存成功！'
            }
        };
        return strings[this.currentLang] || strings.en;
    },
    
    // 应用模糊效果 - 最近消息（使用原版验证过的选择器）
    applyBlurRecentMessages(enable) {
        const styleId = 'blurrecentmsgs';
        const existingStyle = document.getElementById(styleId);
        
        if (enable) {
            if (!existingStyle) {
                const style = document.createElement('style');
                style.id = styleId;
                // 使用原版验证过的选择器
                style.innerText = '._ak8j { filter: blur(4px) !important; transition: filter 0.3s ease !important; } ._ak8j:hover { filter: blur(0) !important; }';
                
                // 安全检查：确保document.head存在
                const head = document.head || document.getElementsByTagName('head')[0] || document.documentElement;
                if (head) {
                    head.appendChild(style);
                }
            }
        } else {
            if (existingStyle) {
                existingStyle.remove();
            }
        }
        
        // 强制重新渲染样式（安全检查）
        if (document.body) {
            document.body.offsetHeight;
        }
    },
    
    // 应用模糊效果 - 联系人姓名（使用原版验证过的选择器）
    applyBlurContactNames(enable) {
        const styleId = 'blurcontactnames';
        const existingStyle = document.getElementById(styleId);
        
        if (enable) {
            if (!existingStyle) {
                const style = document.createElement('style');
                style.id = styleId;
                // 使用原版验证过的选择器
                style.innerText = '._ak8q, ._aou8, ._amig, ._3q9s6, ._2au8k, ._3WYXy, .hooVq, .zoWT4, ._2YPr_, .czcZD { filter: blur(4px) !important; transition: filter 0.3s ease !important; } ._ak8q:hover, ._2au8k:hover, ._3WYXy:hover, .hooVq:hover, .zoWT4:hover, ._2YPr_:hover, .czcZD:hover { filter: blur(0) !important; }';
                
                // 安全检查：确保document.head存在
                const head = document.head || document.getElementsByTagName('head')[0] || document.documentElement;
                if (head) {
                    head.appendChild(style);
                }
            }
        } else {
            if (existingStyle) {
                existingStyle.remove();
            }
        }
        
        // 强制重新渲染样式（安全检查）
        if (document.body) {
            document.body.offsetHeight;
        }
    },
    
    // 应用模糊效果 - 联系人头像（使用原版验证过的选择器）
    applyBlurContactPhotos(enable) {
        const styleId = 'blurcontactphotos';
        const existingStyle = document.getElementById(styleId);
        
        if (enable) {
            if (!existingStyle) {
                const style = document.createElement('style');
                style.id = styleId;
                // 使用原版验证过的选择器
                style.innerText = '._2YnE3, ._2pr2H, ._ak8h { filter: blur(4px) !important; transition: filter 0.3s ease !important; } ._ak8h:hover, ._2YnE3:hover { filter: blur(0) !important; }';
                
                // 安全检查：确保document.head存在
                const head = document.head || document.getElementsByTagName('head')[0] || document.documentElement;
                if (head) {
                    head.appendChild(style);
                }
            }
        } else {
            if (existingStyle) {
                existingStyle.remove();
            }
        }
        
        // 强制重新渲染样式（安全检查）
        if (document.body) {
            document.body.offsetHeight;
        }
    },
    
    // 应用模糊效果 - 消息内容（使用原版验证过的选择器）
    applyBlurMessages(enable) {
        const styleId = 'blurmessages';
        const existingStyle = document.getElementById(styleId);
        
        if (enable) {
            if (!existingStyle) {
                const style = document.createElement('style');
                style.id = styleId;
                // 使用原版验证过的选择器
                style.innerText = '.message-out, .message-in { filter: blur(4px) !important; transition: filter 0.3s ease !important; } .message-out:hover, .message-in:hover { filter: blur(0) !important; }';
                
                // 安全检查：确保document.head存在
                const head = document.head || document.getElementsByTagName('head')[0] || document.documentElement;
                if (head) {
                    head.appendChild(style);
                }
            }
        } else {
            if (existingStyle) {
                existingStyle.remove();
            }
        }
        
        // 强制重新渲染样式（安全检查）
        if (document.body) {
            document.body.offsetHeight;
        }
    },
    
    // 联系人在线通知管理
    contactNotificationState: {
        isEnabled: false,
        specificContactsEnabled: false,
        onlinePresenceInterval: null,
        onlineStates: {},
        specificContacts: [],
        notificationHandlers: {}
    },
    
    // 启用/禁用联系人上线通知 - 基于原版实现
    enableContactOnlineNotify(enable) {
        console.log(`📡 Contact online notifications: ${enable ? 'Enabled' : 'Disabled'}`);
        
        this.contactNotificationState.isEnabled = enable;
        
        if (enable) {
            this.initContactPresenceMonitoring();
        } else {
            this.stopContactPresenceMonitoring();
        }
        
        localStorage.setItem("contactonlinenotify", enable.toString());
    },
    
    // 启用/禁用特定联系人上线通知
    enableSpecificContactNotify(enable, specificContacts = []) {
        console.log(`📡 Specific contact notifications: ${enable ? 'Enabled' : 'Disabled'}`);
        
        this.contactNotificationState.specificContactsEnabled = enable;
        this.contactNotificationState.specificContacts = specificContacts;
        
        if (enable && specificContacts.length > 0) {
            this.initSpecificContactMonitoring(specificContacts);
        } else {
            this.stopSpecificContactMonitoring();
        }
        
        localStorage.setItem("specificcontactnotify", enable.toString());
        if (specificContacts.length > 0) {
            localStorage.setItem("contatosrecebenotifi", JSON.stringify(specificContacts));
        }
    },
    
    // 初始化联系人在线状态监控 - 基于原版逻辑
    initContactPresenceMonitoring() {
        if (!window.WUPE || !window.WUPE.presence) {
            console.warn('⚠️ WUPE presence system not available');
            return;
        }
        
        try {
            // 清理现有监听器
            window.WUPE.presence().removeAllListeners();
            
            // 设置在线状态变化监听器 - 基于原版实现
            window.WUPE.presence().on("change:isOnline", async (contact, isOnline) => {
                if (!contact.__x_isUser) return;
                
                const contactId = contact.__x_id.user;
                const contactInfo = window.WUPE.wa.getContact(contact.id._serialized);
                
                if (isOnline) {
                    // 联系人上线
                    this.contactNotificationState.onlineStates[contactId] = Date.now();
                    this.showContactOnlineNotification(contactInfo, true);
                    
                    // 播放声音（如果启用）
                    if (localStorage.getItem("ativasom") === "true") {
                        this.playNotificationSound();
                    }
                    
                } else {
                    // 联系人下线
                    delete this.contactNotificationState.onlineStates[contactId];
                    this.showContactOnlineNotification(contactInfo, false);
                }
            });
            
            console.log('✅ Contact presence monitoring initialized');
            
        } catch (error) {
            console.error('❌ Failed to initialize contact presence monitoring:', error);
        }
    },
    
    // 初始化特定联系人监控
    initSpecificContactMonitoring(specificContacts) {
        if (!window.WUPE || !window.WUPE.presence) {
            console.warn('⚠️ WUPE presence system not available for specific contacts');
            return;
        }
        
        try {
            // 为特定联系人设置专门的监听器
            window.WUPE.presence().on("change:isOnline", async (contact, isOnline) => {
                if (!contact.__x_isUser) return;
                
                const contactId = contact.__x_id.user;
                const contactInfo = window.WUPE.wa.getContact(contact.id._serialized);
                
                // 检查是否是指定的联系人
                const isSpecificContact = specificContacts.some(sc => 
                    sc.id === contactId || 
                    sc.number === contactInfo.id._serialized ||
                    sc.name === contactInfo.name ||
                    sc.pushname === contactInfo.pushname
                );
                
                if (isSpecificContact) {
                    if (isOnline) {
                        this.showSpecificContactNotification(contactInfo, true);
                        this.playNotificationSound();
                    } else {
                        this.showSpecificContactNotification(contactInfo, false);
                    }
                }
            });
            
            console.log('✅ Specific contact monitoring initialized for:', specificContacts.length, 'contacts');
            
        } catch (error) {
            console.error('❌ Failed to initialize specific contact monitoring:', error);
        }
    },
    
    // 显示联系人上线通知 - 基于原版UI实现
    showContactOnlineNotification(contactInfo, isOnline) {
        if (!contactInfo) return;
        
        const status = isOnline ? 'Online' : 'Offline';
        const statusColor = isOnline ? '#06d755' : '#f0656f';
        
        // 获取联系人头像
        window.WUPE.chat.getProfilePic(contactInfo.id, {preview: false}).then(profileData => {
            let profileImageSrc = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADIAAAAyCAYAAAAeP4ixAAAAAXNSR0IArs4c6QAABqhJREFUaEPFWVtoHOcV/s6MtFppdbFWtrSzI1seOSb08tA2hDR1HwKBQvKQXtLcnEBIAoVC05okprTULwFTk5YGO9CXFBJCgtNcaFNKU5K0UEgcArk9hOAQR7uyd3ZWsleXXe1FuztzyhlZsmyttLv/jOUDy7Lsf75zvv9yLv9PCEm+dJxdXXU+AJ2+BeB6AsYZGAEQA8EF0yKAWQKmwd5p6PRJPZE4tZ9oOQwXKAhIanY2Qa57P7v8ExB9TwGLQXgLHt7Q3NrLExMT8woYvooSkWnH+brr8WMEekTV8JV6BHjM9GzD5RP7J4zPO8XtiAgzR1K283sieqxTQ52N5xONcs+R/ftHCu3qtU0kfc65DRpOMHBdu+CBxjGyDByaHDdebQenLSIp2/k1gGPtAIY+huiYlUz8phVuSyJTtvMMAb9oBXR1/+eTlpk8uJWNLYlM2dm/hHmgA5L9h2UaP9wMY1MiaduR8/BoQONhq79imcY9zUCbEpmyncMEPBW2F2HgEdHTe5OJDVFzA5HpXO5Wz+V3wjB6FTEetkzjufX4G4ikbOczAN+4ik6EAV1CDd+0LCO9CnYZkXTWeZIZR4Ja6u3pQaS7C5HubvREuqERod5wwcxYqlSwVK4ENQEiOrk3mViLZGtEMpnMeJ30s6ply6pnu4Z3INYb3dLRcrWK+cIS6o1GIEIM7weTpvm2gKwRSdvOHxh4QhVZZj+5S4rd9qRWr2MmPw/X89pTaD7q35Zp3LZGhJm7U9lcnoABFVSZjT3GmCx3R+qV5WXMzi34W05VdOIb9ySTH/qWUxnnQRCeVwUbGRrEQKxPSb1YL"; // 默认头像
            
            if (profileData.eurl) {
                profileImageSrc = profileData.eurl;
            }
            
            // 使用toastr显示通知 - 基于原版样式
            if (typeof toastr !== 'undefined') {
                const notificationContent = `
                    <div class="row">
                        <img class="rounded-circle header-profile-user" src="${profileImageSrc}" alt="avatar" height="40" width="40">
                        <span style="padding-top:10px;padding-left:5px">${contactInfo.name || contactInfo.pushname || 'Unknown'}</span>
                    </div>
                    <div class="_1beEj">
                        <div class="x13yyeie xx3o462 xuxw1ft x78zum5 x6s0dn4 x12lo8hy x152skdk" data-testid="msg-meta">
                            <span class="x1rg5ohu x16dsc37" dir="auto">${this.getCurrentTime()}</span>
                        </div>
                    </div>
                `;
                
                const toastrOptions = {
                    closeButton: true,
                    tapToDismiss: false,
                    progressBar: true,
                    timeOut: 15000,
                    fadeIn: 300,
                    fadeOut: 1000,
                    rtl: false,
                    onclick: () => {
                        // 点击通知打开对话
                        this.openConversationWith(contactInfo.id._serialized);
                    }
                };
                
                if (isOnline) {
                    toastr.success(notificationContent, status, toastrOptions);
                } else {
                    toastr.error(notificationContent, status, toastrOptions);
                }
            }
        }).catch(error => {
            console.error('Failed to get profile picture:', error);
            // 使用默认头像显示通知
            this.showSimpleNotification(contactInfo, isOnline);
        });
    },
    
    // 显示特定联系人通知
    showSpecificContactNotification(contactInfo, isOnline) {
        // 为特定联系人使用更突出的通知样式
        this.showContactOnlineNotification(contactInfo, isOnline);
        
        // 额外的特定联系人标识
        console.log(`🎯 Specific contact ${contactInfo.name || contactInfo.pushname} is now ${isOnline ? 'online' : 'offline'}`);
    },
    
    // 简单通知（备用方案）
    showSimpleNotification(contactInfo, isOnline) {
        const status = isOnline ? 'Online' : 'Offline';
        const message = `${contactInfo.name || contactInfo.pushname || 'Contact'} is now ${status}`;
        
        if (typeof toastr !== 'undefined') {
            if (isOnline) {
                toastr.success(message);
            } else {
                toastr.error(message);
            }
        } else {
            console.log(`📱 ${message}`);
        }
    },
    
    // 播放通知音效
    playNotificationSound() {
        try {
            const audio = new Audio('chrome-extension://' + chrome.runtime.id + '/audio/n2.wav');
            audio.volume = 0.5;
            audio.play().catch(error => {
                console.log('Could not play notification sound:', error);
            });
        } catch (error) {
            console.log('Audio notification not available:', error);
        }
    },
    
    // 获取当前时间（格式化）
    getCurrentTime() {
        const now = new Date();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        const seconds = now.getSeconds();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const displayHours = hours % 12 || 12;
        
        return `${displayHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')} ${ampm}`;
    },
    
    // 打开与指定联系人的对话
    openConversationWith(contactId) {
        try {
            if (window.AbreConversaCom) {
                window.AbreConversaCom(contactId);
            } else if (window.WUPE && window.WUPE.chat) {
                // 备用方法
                const chat = window.WUPE.wa.allChats().find(c => c.id._serialized === contactId);
                if (chat) {
                    window.require("WAWebCmd").Cmd.openChat(chat);
                }
            }
        } catch (error) {
            console.error('Failed to open conversation:', error);
        }
    },
    
    // 停止联系人在线状态监控
    stopContactPresenceMonitoring() {
        try {
            if (window.WUPE && window.WUPE.presence) {
                window.WUPE.presence().removeAllListeners();
            }
            
            if (this.contactNotificationState.onlinePresenceInterval) {
                clearInterval(this.contactNotificationState.onlinePresenceInterval);
                this.contactNotificationState.onlinePresenceInterval = null;
            }
            
            this.contactNotificationState.onlineStates = {};
            console.log('📡 Contact presence monitoring stopped');
            
        } catch (error) {
            console.error('❌ Failed to stop contact presence monitoring:', error);
        }
    },
    
    // 停止特定联系人监控
    stopSpecificContactMonitoring() {
        this.contactNotificationState.specificContacts = [];
        // 通用的停止逻辑
        this.stopContactPresenceMonitoring();
    },
    
    // 重置所有设置
    resetAllSettings() {
        try {
            // 停止所有监控
            this.stopContactPresenceMonitoring();
            this.stopSpecificContactMonitoring();
            
            // 清除localStorage
            localStorage.removeItem("blurrecentmsgs");
            localStorage.removeItem("blurcontactnames");
            localStorage.removeItem("blurcontactphotos");
            localStorage.removeItem("blurmessages");
            localStorage.removeItem("esconderonline");
            localStorage.removeItem("esconderescrevendo");
            localStorage.removeItem("habilitatickazul");
            localStorage.removeItem("escondeouviuaudio");
            localStorage.removeItem("desabilitaviustatus");
            localStorage.removeItem("contactonlinenotify");
            localStorage.removeItem("specificcontactnotify");
            localStorage.removeItem("contatosrecebenotifi");
            
            // 移除所有样式
            const styleIds = ['blurrecentmsgs', 'blurcontactnames', 'blurcontactphotos', 'blurmessages'];
            styleIds.forEach(id => {
                const element = document.getElementById(id);
                if (element) {
                    element.remove();
                }
            });
            
            // 重置WUPE设置（如果可用）
            if (window.WUPE && window.WUPE.priv) {
                WUPE.priv.online(false);
                WUPE.priv.digitando(false);
                WUPE.priv.visualizou(false);
                WUPE.priv.viustatus(false);
                WUPE.priv.ouvindo(false);
            }
            
            // 重置通知状态
            this.contactNotificationState.isEnabled = false;
            this.contactNotificationState.specificContactsEnabled = false;
            
            console.log('✅ Privacy settings reset successfully');
            
        } catch (error) {
            console.error('❌ Failed to reset privacy settings:', error);
            throw error;
        }
    }
};

// 自动初始化
window.SimplePrivacyCore.init();

