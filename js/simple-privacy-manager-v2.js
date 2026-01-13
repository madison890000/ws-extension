/**
 * Simple Privacy Manager V2 - Dark Theme Controller
 * 完整复刻 WhatsUp 项目中的 Dark theme 功能
 * 使用完整的原版CSS样式
 */

// Dark Theme Controller - 复刻 WhatsUp 中的 od 对象
var od = new function() {
    var themeStyleElement;
    
    return {
        set: function() {
            // 移除现有样式
            $(themeStyleElement).remove();
            document.body.classList.add('dark');
            document.body.classList.remove('light');
            // 创建新的暗色主题样式元素
            themeStyleElement = $('<style type="text/css" id="temaEscuro"></style>');
            
            // 暗色主题CSS - 完整复刻自 WhatsUp 原版，并添加额外的筛选标签样式
            themeStyleElement.html('.dark:not(#z),:root:not(#z){--version:"🌚 WhatsUp+ v0.108 — July 27nd";--ui-font:"font_name",Segoe UI,Helvetica Neue,Helvetica,Lucida Grande,Arial,Ubuntu,Cantarell,Fira Sans,sans-serif;--r-menus:4px;--r-inputs:24px;--r-avatars:50%;--c-m-hover:0.6s;--c-m-delay:1.2s;--blur-in:0.4s;--blur-out:0.2s;--app-width:1396px;--emoji-o:0.8;--bg-image:url("chrome-extension://__MSG_@@extension_id__/img/bg-blur-high.jpg");--bg-opacity:0.4;--bg-blur:0px;--bg-blur-s:calc(-2 * var(--bg-blur));--bg-hue:320deg;--bg-invert:0;--bg-size:cover;--bg-pos:center;--bg-rep:no-repeat;--chat-image:url("https://web.whatsapp.com/img/bg-chat-tile_9e8a2898faedb7db9bf5638405cf81ae.png");--chat-bg-o:0.15;--chat-bg-i:0.6;--chat-bg-s:initial;--chat-bg-p:top left;--chat-bg-r:repeat;--msg-in-0:var(--bg-4);--msg-in-0-rgb:var(--bg-4-rgb);--msg-in-1:var(--bg-3);--msg-in-1-rgb:var(--bg-3-rgb);--msg-out-0:var(--ac-4);--msg-out-0-rgb:var(--ac-4-rgb);--msg-out-1:var(--ac-5);--msg-out-1-rgb:var(--ac-5-rgb);--msg-ack:var(--ac-0);--msg-ack-rgb:var(--ac-0-rgb);--gray-30:var(--bg-5);--gray-30-rgb:var(--bg-5-rgb);--gray-700:var(--fg-4);--gray-700-rgb:var(--fg-4-rgb);--pale-blue-green:var(--b6-4);--pale-blue-green-rgb:var(--b6-4-rgb);--pale-green:var(--b4-4);--pale-green-rgb:var(--b4-4-rgb);--pale-yellow:var(--b3-4);--pale-yellow-rgb:var(--b3-4-rgb);--teal:var(--ac-0);--teal-rgb:var(--ac-0-rgb);--teal-light:var(--ac-1);--teal-light-rgb:var(--ac-1-rgb);--teal-lighter:var(--ac-2);--teal-lighter-rgb:var(--ac-2);--green-deep:var(--ac-2);--green-deep-rgb:var(--ac-2-rgb);--blue-ocean:var(--bg-2);--blue-ocean-rgb:var(--bg-2-rgb);--active-tab-marker:var(--ac-0);--active-tab-marker-rgb:var(--ac-0-rgb);--app-background-stripe:var(--bg-1);--app-background-stripe-rgb:var(--bg-1-rgb);--app-background:var(--bg-0);--app-background-rgb:var(--bg-0-rgb);--app-background-deeper:var(--bg-0);--app-background-deeper-rgb:var(--bg-0-rgb);--attach-media-drop-border:var(--fg-3);--attach-media-drop-border-rgb:var(--fg-3-rgb);--attach-media-drop-overlay:var(--bg-2);--attach-media-drop-overlay-rgb:var(--bg-2-rgb);--audio-progress-incoming:var(--b4-0);--audio-progress-incoming-rgb:var(--b4-0-rgb);--audio-progress-outgoing:var(--ac-2);--audio-progress-outgoing-rgb:var(--ac-2-rgb);--audio-progress-played-incoming:var(--b6-0);--audio-progress-played-incoming-rgb:var(--b6-0-rgb);--audio-progress-played-outgoing:var(--b6-0);--audio-progress-played-outgoing-rgb:var(--b6-0-rgb);--audio-track-incoming:var(--fg-4);--audio-track-incoming-rgb:var(--fg-4-rgb);--audio-track-outgoing:var(--fg-4);--audio-track-outgoing-rgb:var(--fg-4-rgb);--avatar-background:var(--bg-1);--avatar-background-rgb:var(--bg-1-rgb);--avatar-border:var(--bg-3);--avatar-border-rgb:var(--bg-3-rgb);--avatar-placeholder-background:var(--bg-5);--avatar-placeholder-background-rgb:var(--bg-5-rgb);--avatar-placeholder-primary:var(--fg-3);--avatar-placeholder-primary-rgb:var(--fg-3-rgb);--background-default:transparent;--background-default-rgb:var(--bg-2-rgb);--background-default-active:var(--bg-4);--background-default-active-rgb:var(--bg-4-rgb);--background-default-hover:var(--bg-3);--background-default-hover-rgb:var(--bg-3-rgb);--border-bubble:var(--shadow);--border-bubble-rgb:var(--shadow-rgb);--border-default:var(--bg-3);--border-default-rgb:var(--bg-3-rgb);--border-list:var(--bg-3);--border-list-rgb:var(--bg-3-rgb);--border-panel:var(--bg-5);--border-panel-rgb:var(--bg-5-rgb);--border-strong:var(--bg-5);--border-strong-rgb:var(--bg-5-rgb);--border-stronger:var(--bg-5);--border-stronger-rgb:var(--fg-5-rgb);--bubble-meta:var(--fg-3);--bubble-meta-rgb:var(--fg-3-rgb);--bubble-meta-icon:var(--fg-3);--bubble-meta-icon-rgb:var(--fg-3-rgb);--butterbar-battery-background:var(--b1-4);--butterbar-battery-background-rgb:var(--b1-4-rgb);--butterbar-battery-icon:var(--b1-0);--butterbar-battery-icon-rgb:var(--b1-0-rgb);--butterbar-battery-primary:var(--fg-0);--butterbar-battery-primary-rgb:var(--fg-0-rgb);--butterbar-battery-secondary:var(--fg-4);--butterbar-battery-secondary-rgb:var(--fg-4-rgb);--butterbar-connection-background:var(--b3-4);--butterbar-connection-background-rgb:var(--b3-4-rgb);--butterbar-connection-primary:var(--fg-0);--butterbar-connection-primary-rgb:var(--fg-0-rgb);--butterbar-connection-secondary:var(--fg-4);--butterbar-connection-secondary-rgb:var(--fg-4-rgb);--butterbar-default-background:var(--b6-4);--butterbar-default-background-rgb:var(--b6-4);--butterbar-icon:var(--b3-0);--butterbar-icon-rgb:var(--b3-0-rgb);--butterbar-notification-icon:var(--b6-0);--butterbar-notification-icon-rgb:var(--b6-0-rgb);--butterbar-primary:var(--fg-0);--butterbar-primary-rgb:var(--fg-0-rgb);--butterbar-secondary:var(--fg-4);--butterbar-secondary-rgb:var(--fg-4-rgb);--butterbar-update-background:var(--b4-4);--butterbar-update-background-rgb:var(--b4-4-rgb);--butterbar-update-icon:var(--b4-0);--butterbar-update-icon-rgb:var(--b4-0-rgb);--button-alternative:var(--ac-1);--button-alternative-rgb:var(--ac-1-rgb);--button-alternative-background:var(--bg-3);--button-alternative-background-rgb:var(--bg-3-rgb);--button-background-disabled:var(--bg-2);--button-background-disabled-rgb:var(--bg-2-rgb);--button-bubble:var(--ac-0);--button-bubble-rgb:var(--ac-0-rgb);--button-plain-background:var(--bg-4);--button-plain-background-rgb:var(--bg-4-rgb);--button-primary:var(--white);--button-primary-rgb:var(--white-rgb);--button-primary-background:var(--ac-0);--button-primary-background-rgb:var(--ac-0-rgb);--button-primary-background-hover:var(--ac-3);--button-primary-background-hover-rgb:var(--ac-3-rgb);--button-round-background:var(--ac-0);--button-round-background-rgb:var(--ac-0-rgb);--button-secondary:var(--ac-0);--button-secondary-rgb:var(--ac-0-rgb);--button-secondary-background:transparent;--button-secondary-background-rgb:0,0,0;--button-secondary-background-hover:rgba(241,241,242,0.051);--button-secondary-background-hover-rgb:var(--fg-3-rgb);--button-secondary-hover:var(--ac-0);--button-secondary-hover-rgb:var(--ac-0-rgb);--chat-marker:var(--fg-3);--chat-marker-rgb:var(--fg-3-rgb);--chat-marker-admin:var(--ac-0);--chat-marker-admin-rgb:var(--ac-0-rgb);--chat-marker-admin-border:var(--ac-0);--chat-marker-admin-border-rgb:var(--ac-0-rgb);--chat-marker-border:var(--fg-3);--chat-marker-border-rgb:var(--fg-3-rgb);--chatlist-icon:var(--fg-5);--chatlist-icon-rgb:var(--fg-5-rgb);--checkbox-background:var(--ac-0);--checkbox-background-rgb:var(--ac-0-rgb);--checkbox-mark:var(--white);--checkbox-mark-rgb:var(--white-rgb);--chevron-button-background:var(--bg-3);--chevron-button-background-rgb:var(--bg-3-rgb);--compose-input-background-focused:var(--bg-0);--compose-input-background-focused-rgb:var(--bg-0-rgb);--compose-input-background:var(--bg-1);--compose-input-background-rgb:var(--bg-1-rgb);--compose-input-border:var(--bg-5);--compose-input-border-rgb:var(--bg-5-rgb);--compose-input-border-focused:var(--bg-5);--compose-input-border-focused-rgb:var(--bg-5-rgb);--compose-panel-background:var(--bg-3);--compose-panel-background-rgb:var(--bg-3-rgb);--compose-panel-background-hover:var(--bg-4);--compose-panel-background-hover-rgb:var(--ac-4-rgb);--compose-primary:var(--fg-1);--compose-primary-rgb:var(--fg-1-rgb);--conversation-panel-background:var(--bg-1);--conversation-panel-background-rgb:var(--bg-1-rgb);--conversation-panel-border:var(--bg-5);--conversation-panel-border-rgb:var(--fg-3-rgb);--danger:var(--b1-0);--danger-rgb:var(--b1-0-rgb);--drawer-background:var(--bg-1);--drawer-background-rgb:var(--bg-1-rgb);--drawer-background-deep:var(--bg-0);--drawer-background-deep-rgb:var(--bg-0-rgb);--drawer-gallery-background:var(--bg-1);--drawer-gallery-background-rgb:var(--bg-1-rgb);--drawer-gallery-background-active:var(--bg-0);--drawer-gallery-background-active-rgb:var(--bg-0-rgb);--drawer-gallery-background-hover:var(--bg-0);--drawer-gallery-background-hover-rgb:var(--bg-0-rgb);--drawer-header-title:var(--fg-1);--drawer-header-title-rgb:var(--fg-1-rgb);--drawer-section-background:var(--bg-2);--drawer-section-background-rgb:var(--bg-2-rgb);--dropdown-background:var(--bg-2);--dropdown-background-rgb:var(--bg-2-rgb);--dropdown-background-hover:var(--bg-3);--dropdown-background-hover-rgb:var(--bg-3-rgb);--empty-state-background:var(--bg-3);--empty-state-background-rgb:var(--bg-3-rgb);--empty-state-icon:var(--fg-4);--empty-state-icon-rgb:var(--fg-4-rgb);--focus:var(--ac-3);--focus-rgb:var(--ac-3-rgb);--focus-animation:var(--ac-3);--focus-animation-rgb:var(--ac-3-rgb);--focus-animation-deeper:var(--ac-3);--focus-animation-deeper-rgb:var(--ac-3-rgb);--focus-lighter:var(--ac-3);--focus-lighter-rgb:var(--ac-3-rgb);--highlight:var(--ac-0);--highlight-rgb:var(--ac-0-rgb);--icon:var(--fg-3);--icon-rgb:var(--fg-3-rgb);--icon-ack:var(--msg-ack);--icon-ack-rgb:var(--msg-ack-rgb);--icon-disabled:var(--fg-5);--icon-disabled-rgb:var(--fg-5-rgb);--icon-fixed:var(--fg-3);--icon-fixed-rgb:var(--fg-3-rgb);--icon-lighter:var(--fg-5);--icon-lighter-rgb:var(--fg-0-rgb);--icon-search-back:var(--ac-2);--icon-search-back-rgb:var(--ac-2-rgb);--icon-strong:var(--fg-1);--icon-strong-rgb:var(--fg-1-rgb);--incoming-background:var(--msg-in-0);--incoming-background-rgb:var(--msg-in-0-rgb);--incoming-background-deeper:var(--msg-in-1);--incoming-background-deeper-rgb:var(--msg-in-1-rgb);--incoming-background-highlight:#ccc;--incoming-background-highlight-rgb:204,204,204;--incoming-primary:var(--fg-3);--incoming-primary-rgb:var(--fg-3-rgb);--input-border-active:var(--ac-0);--input-border-active-rgb:var(--ac-0-rgb);--input-placeholder:var(--fg-4);--input-placeholder-rgb:var(--fg-4);--intro-background:var(--bg-1);--intro-background-rgb:var(--bg-1-rgb);--intro-border:var(--ac-2);--intro-border-rgb:var(--ac-2-rgb);--intro-logo:var(--fg-3);--intro-logo-rgb:var(--fg-3-rgb);--intro-secondary:var(--fg-3);--intro-secondary-rgb:var(--fg-3-rgb);--inverse:var(--fg-0);--inverse-rgb:var(--fg-0-rgb);--labels-icon:rgba(241,241,242,0.4);--labels-icon-rgb:var(--fg-3-rgb);--link:var(--ac-0);--link-rgb:var(--ac-0-rgb);--live-location-footer-background:var(--bg-2);--live-location-footer-background-rgb:var(--bg-2-rgb);--live-location-glow:rgba(var(--ac-1-rgb), 0.5);--live-location-glow-rgb:var(--ac-1-rgb);--live-location-glow-stale:rgba(var(--red-rgb), 0.5);--live-location-glow-stale-rgb:var(--b1-0-rgb);--location-cluster-background:var(--bg-1);--location-cluster-background-rgb:var(--bg-1-rgb);--media-editor-control:#1c313f;--media-editor-control-rgb:28,49,63;--media-viewer-background:rgba(var(--bg-1-rgb), 0.8);--media-viewer-background-rgb:var(--bg-1-rgb);--media-viewer-button-background:var(--bg-3);--media-viewer-button-background-rgb:var(--bg-3-rgb);--media-viewer-button-icon:#f1f1f2;--media-viewer-button-icon-rgb:var(--fg-3-rgb);--menu-tabs-list-active:var(--ac-0);--menu-tabs-list-active-rgb:var(--ac-0-rgb);--message-background-deep:var(--bg-0);--message-background-deep-rgb:var(--bg-0-rgb);--message-placeholder-icon:var(--fg-3);--message-placeholder-icon-rgb:var(--fg-3-rgb);--message-primary:var(--fg-1);--message-primary-rgb:var(--fg-1-rgb);--message-selection-highlight:rgba(var(--ac-0-rgb), 0.1);--message-selection-highlight-rgb:var(--ac-0-rgb);--modal-backdrop:rgba(var(--bg-1-rgb), 0.7);--modal-backdrop-rgb:var(--bg-0-rgb);--modal-backdrop-solid:var(--bg-0);--modal-backdrop-solid-rgb:var(--bg-0-rgb);--modal-background:var(--bg-2);--modal-background-rgb:var(--bg-2-rgb);--bg-0:#1b1e24;--bg-0-rgb:27,30,36;--bg-1:#1f232a;--bg-1-rgb:31,35,42;--bg-2:#21252c;--bg-2-rgb:33,37,44;--bg-3:#2a2f39;--bg-3-rgb:42,47,57;--bg-4:#333a45;--bg-4-rgb:51,58,69;--bg-5:#3d4452;--bg-5-rgb:61,68,82;--fg-0:#cacaca;--fg-0-rgb:202,202,202;--fg-1:#eee;--fg-1-rgb:238,238,238;--fg-2:#9b9b9b;--fg-2-rgb:155,155,155;--fg-3:#838383;--fg-3-rgb:131,131,131;--fg-4:#6b6b6b;--fg-4-rgb:107,107,107;--fg-5:#535353;--fg-5-rgb:83,83,83;--ac-0:#7289da;--ac-0-rgb:114,137,218;--ac-1:#6377bd;--ac-1-rgb:99,119,189;--ac-2:#5566a0;--ac-2-rgb:85,102,160;--ac-3:#475483;--ac-3-rgb:71,84,131;--ac-4:#2f3756;--ac-4-rgb:47,55,86;--ac-5:#282f46;--ac-5-rgb:40,47,70;--white:#fff;--white-rgb:255,255,255;--sh:rgba(0,0,0,0.145);--sh-rgb:0,0,0;--t:transparent;--bshadow:0 4px 8px 2px var(--shadow);--intro-image:url("data:image/svg+xml;utf8,<svg xmlns=\\"http://www.w3.org/2000/svg\\" height=\\"256\\" width=\\"256\\"><g stroke=\\"%237289da\\"><path d=\\"M128.4901 30.8659a95.4375 95.4375 0 00-95.4375 95.4375 95.4375 95.4375 0 0014.168 50.0332L35.6698 221.276l44.7989-12.498a95.4375 95.4375 0 0048.0214 12.9629 95.4375 95.4375 0 0095.4375-95.4375 95.4375 95.4375 0 00-95.4375-95.4375z\\" fill=\\"%2321252c\\" fill-rule=\\"evenodd\\" stroke-width=\\"18\\" stroke-linecap=\\"square\\"/><path d=\\"M97.8104 79.8463c-4.9671.0406-13.5028 2.0796-17.7812 14.8946-6.8318 20.4631 12.5737 43.3028 27.2438 57.4735 14.7975 14.2938 43.1559 26.507 58.0098 21.08 20.5566-8.9065 15.2475-22.9479 15.2475-22.9479l-22.9727-11.0878s-2.062-1.206-3.4146.5737c-1.0042 1.3213-9.4409 11.3755-9.4409 11.3755s-1.449 1.668-3.827.7402c-5.7574-2.2462-14.2018-7.4856-18.5314-10.7795-6.8875-5.2399-12.957-13.0846-16.9473-19.668-1.2556-2.5597.6953-4.709.6953-4.709s6.0303-8.2629 7.0176-9.5566c1.0068-1.3194.2539-3.3633.2539-3.3633l-10.539-23.2285s-2.0334-.8212-5.0138-.7969z\\" fill=\\"%237289da\\" stroke-linejoin=\\"round\\"/></g></svg>")}html>body{background-image:none!important;color:var(--fg-0)!important;background-color:var(--bg-0)!important}html>body,html>body button,html>body input{font-family:var(--ui-font)}html>body ._1Ftww{color:var(--fg-1)!important;border:1px solid var(--bg-5)!important}html>body ._1Ftww button:nth-child(2){color:var(--ac-1)!important}html>body ._1Ftww button:nth-child(3){color:var(--fg-4)!important}html>body [data-asset-intro-image-dark],html>body [data-asset-intro-image-light]{max-width:240px;max-height:240px;background-image:var(--intro-image);transition:opacity .6s ease;border-radius:0!important}html>body [data-asset-intro-image-dark]+div h1,html>body [data-asset-intro-image-light]+div h1{color:var(--fg-0)!important}html>body [data-asset-intro-image-dark]+div h1+div[class],html>body [data-asset-intro-image-light]+div h1+div[class]{font-size:0!important;color:var(--fg-1)!important}html>body [data-asset-intro-image-dark]+div h1+div[class]::before,html>body [data-asset-intro-image-light]+div h1+div[class]::before{display:block;font-size:16px;margin-bottom:-16px;white-space:pre-wrap;content:var(--message) var(--changes)}html>body [data-asset-intro-image-dark]+div h1+div[class]::after,html>body [data-asset-intro-image-light]+div h1+div[class]::after{display:block;font-size:16px;margin-top:16px;padding-top:24px;margin-bottom:-16px;content:var(--version);border-top:1px solid var(--bg-4)!important}#app>div>[tabindex]{background-color:var(--bg-1)!important}#app>div>[tabindex]::after{content:unset!important}#app>div>[tabindex] #side>header{border-bottom:1px solid var(--bg-5)!important}#app>div>[tabindex].three>div:nth-child(2)>div:nth-child(3){border-left:1px solid var(--bg-5)!important}#main>header{border-bottom:1px solid var(--bg-5)!important;box-shadow:none!important;border-color:var(--bg-5)!important}#main>header::after{content:unset}#main>footer ._31enr{border-top:1px solid var(--bg-5)!important;border-left:1px solid var(--bg-5)!important}#main>footer+span>.OVz7E{border-top:1px solid var(--bg-5)!important;border-left:1px solid var(--bg-5)!important}#main>footer ._2A8P4{border-radius:var(--r-inputs)!important}.dark #side header+div{background-color:var(--bg-1)!important}.dark #side header+div>div{background-color:var(--bg-2)!important}.dark #side header+div>div>div{background-color:var(--bg-2)!important;border-radius:18px!important}.dark #side header+div>div>div>span{background-color:var(--bg-3)!important;color:var(--fg-1)!important;border-radius:18px!important}.dark #side header+div>div>div>span:hover{background-color:var(--bg-4)!important}.dark #side header+div>div>div>span[aria-selected="true"]{background-color:var(--ac-0)!important;color:var(--white)!important}.dark [data-testid="chatlist-header"]+div{background-color:var(--bg-1)!important}.dark [data-testid="chatlist-header"]+div>div{background-color:var(--bg-2)!important}.dark [data-testid="chatlist-header"]+div>div>div{background-color:var(--bg-2)!important}.dark [data-testid="chatlist-header"]+div>div>div>span{background-color:var(--bg-3)!important;color:var(--fg-1)!important;border:1px solid var(--bg-4)!important}.dark [data-testid="chatlist-header"]+div>div>div>span:hover{background-color:var(--bg-4)!important}.dark [data-testid="chatlist-header"]+div>div>div>span[aria-selected="true"]{background-color:var(--ac-0)!important;color:var(--white)!important;border-color:var(--ac-0)!important}.dark header.x14bqcqg{background-color:var(--bg-1)!important}.dark header.x14bqcqg h1{color:var(--fg-1)!important}.dark header.x14bqcqg .x1okw0bk{background-color:var(--bg-1)!important}.dark header.x14bqcqg button{background-color:var(--bg-2)!important;color:var(--fg-1)!important}.dark header.x14bqcqg button:hover{background-color:var(--bg-3)!important}.dark header.x14bqcqg .btn-outline{background-color:var(--bg-2)!important;border-color:var(--bg-4)!important;color:var(--fg-1)!important}.dark header.x14bqcqg .btn-outline:hover{background-color:var(--bg-3)!important}.dark header.x14bqcqg .dropdown-menu{background-color:var(--bg-2)!important;border-color:var(--bg-4)!important}.dark header.x14bqcqg .dropdown-item{background-color:var(--bg-2)!important;color:var(--fg-1)!important}.dark header.x14bqcqg .dropdown-item:hover{background-color:var(--bg-3)!important}.dark header .x14bqcqg{background-color:var(--bg-1)!important}.dark [data-testid="chatlist-header"]{background-color:var(--bg-1)!important;border-bottom:1px solid var(--bg-5)!important}.dark [data-testid="chatlist-header"] h1{color:var(--fg-1)!important}.dark [data-testid="chatlist-header"] span{color:var(--fg-1)!important}.dark [data-testid="chatlist-header"] button{background-color:var(--bg-2)!important;color:var(--fg-1)!important}.dark [data-testid="chatlist-header"] button:hover{background-color:var(--bg-3)!important}');
            
            // 添加到document
            $(document.body).append(themeStyleElement);
        },
        
        reset: function() {
            // 移除暗色主题样式
            document.body.classList.add('light');
            document.body.classList.remove('dark');
            $(themeStyleElement).remove();
        }
    };
}();

// 暴露 od 对象到全局，供 mainscript.js 使用
window.od = od;

// 暴露 updateQuickMessagePanelTheme 函数到全局，供主题切换时调用
// 注意：函数定义在后面，这里先声明，后面会赋值
window.updateQuickMessagePanelTheme = null;

// 使用统一的 i18n 模块
// 为了向后兼容，保留 getText 函数，但使用 i18n 模块
function getText(key) {
    if (window.i18n) {
        // 映射旧的键名到新的 i18n 键名
        const keyMap = {
            'temaclaro': 'menu.lightTheme',
            'temaescuro': 'menu.darkTheme'
        };
        return window.i18n.t(keyMap[key] || key);
    }
    
    // 备用方案（如果 i18n 未加载）
    const fallback = {
        'temaclaro': 'Light theme',
        'temaescuro': 'Dark theme'
    };
    return fallback[key] || key;
}

// 全局主题切换函数 - 复刻 WhatsUp 中的 Je() 函数
function toggleDarkTheme() {
    const isDarkThemeActive = document.getElementById("temaEscuro");
    const modoEscuroBtn = document.getElementById("modo-escuro");
    
    if (isDarkThemeActive) {
        // 当前是暗色主题，切换到亮色主题
        od.reset();
        
        // 更新按钮文本和样式
        if (modoEscuroBtn) {
            modoEscuroBtn.innerHTML = `<i class="mdi mdi-weather-night mr-1 pr-2"></i>${getText('temaescuro')}`;
        }
        
        // 更新界面元素样式
        $(".btn.btn-outline.border").removeClass("border-light");
        $(".btn.btn-outline.border").addClass("border-dark");
        $("i.mdi.mdi-wrench").css("color", "rgb(84 101 111)");
        $(".btn.btn-outline.border").css("border-color", "rgb(145 145 145)");
        
        // 保存状态到localStorage
        localStorage.setItem("blacktheme", "false");
        
        // 移除dark类
        document.body.classList.remove("dark");
        
        console.log("Switched to light theme");
        
    } else {
        // 当前是亮色主题，切换到暗色主题
        od.set();
        
        // 更新按钮文本和样式
        if (modoEscuroBtn) {
            modoEscuroBtn.innerHTML = `<i class="mdi mdi-brightness-7 mr-1 pr-2"></i>${getText('temaclaro')}`;
        }
        
        // 更新界面元素样式
        $(".btn.btn-outline.border").removeClass("border-dark");
        $(".btn.btn-outline.border").addClass("border-light");
        $("i.mdi.mdi-wrench").css("color", "#bebebe");
        $(".btn.btn-outline.border").css("border-color", "#bebebe");
        
        // 保存状态到localStorage
        localStorage.setItem("blacktheme", "true");
        
        // 添加dark类
        document.body.classList.add("dark");
        
        console.log("Switched to dark theme");
    }
}

// 初始化暗色主题 - 增强版
function initializeDarkTheme() {
    console.log("initializeDarkTheme: blacktheme:", localStorage.getItem("blacktheme"));
    // 检查localStorage中保存的主题设置
    const isBlackTheme = localStorage.getItem("blacktheme") === "true";
    
    // 等待按钮元素出现，最多等待5秒
    let attempts = 0;
    const maxAttempts = 50; // 5秒 (50 * 100ms)
    
    const waitForButton = () => {
        
        const modoEscuroBtn = document.getElementById("app");
        attempts++;
        
        if (modoEscuroBtn || attempts >= maxAttempts) {
            console.log("waitForButton:", localStorage.getItem("blacktheme"));
            if (isBlackTheme) {
                // 应用深色主题
                od.set();
                document.body.classList.add("dark");
                
                // 🔧 关键：调用 WPP Bridge 设置 WhatsApp 原生主题
                // 等待 WPPBridgeClient 就绪后调用
                waitForWPPBridgeAndSetTheme(true);
                
                // 更新按钮：显示太阳图标，表示点击后切换到浅色
                // if (modoEscuroBtn) {
                //     modoEscuroBtn.innerHTML = `<i class="mdi mdi-brightness-7 mr-1 pr-2"></i>${getText('temaclaro')}`;
                //     modoEscuroBtn.title = getText('temaclaro');
                // }
                
                // 更新界面样式
                $(".btn.btn-outline.border").removeClass("border-dark").addClass("border-light");
                $("i.mdi.mdi-wrench").css("color", "#bebebe");
                $(".btn.btn-outline.border").css("border-color", "#bebebe");
                
                console.log('[DarkTheme] ✅ 初始化：深色主题已应用');
                
            } else {
                // 应用浅色主题
                od.reset();
                document.body.classList.remove("dark");
                
                // 🔧 关键：调用 WPP Bridge 设置 WhatsApp 原生主题
                waitForWPPBridgeAndSetTheme(false);
                
                // 更新按钮：显示月亮图标，表示点击后切换到深色
                // if (modoEscuroBtn) {
                //     modoEscuroBtn.innerHTML = `<i class="mdi mdi-weather-night mr-1 pr-2"></i>${getText('temaescuro')}`;
                //     modoEscuroBtn.title = getText('temaescuro');
                // }
                
                // 更新界面样式
                $(".btn.btn-outline.border").removeClass("border-light").addClass("border-dark");
                $("i.mdi.mdi-wrench").css("color", "rgb(84 101 111)");
                $(".btn.btn-outline.border").css("border-color", "rgb(145 145 145)");
                
                console.log('[DarkTheme] ✅ 初始化：浅色主题已应用');
            }
        } else {
            // 继续等待按钮出现
            setTimeout(waitForButton, 100);
        }
    };
    
    // 开始等待按钮
    waitForButton();
}

/**
 * 等待 WPPBridgeClient 和 WhatsApp 原生 API 就绪后设置主题
 * @param {boolean} isDark - 是否为暗色主题
 */
function waitForWPPBridgeAndSetTheme(isDark) {
    let bridgeAttempts = 0;
    const maxBridgeAttempts = 150; // 最多等待15秒 (150 * 100ms)
    
    const trySetTheme = () => {
        bridgeAttempts++;
        
        // 检查 WPPBridgeClient 是否就绪
        if (!window.WPPBridgeClient || !window.WPPBridgeClient.isReady) {
            if (bridgeAttempts < maxBridgeAttempts) {
                setTimeout(trySetTheme, 100);
            } else {
                console.log('[DarkTheme] ⚠️ WPPBridgeClient 未就绪，跳过原生主题设置');
            }
            return;
        }
        
        // 🔧 关键：检查 WhatsApp 是否完全加载
        // 通过检查 .app-wrapper-web 元素和 WhatsApp 聊天列表是否存在
        const appWrapper = document.querySelector('.app-wrapper-web');
        const chatList = document.querySelector('[data-testid="chat-list"]') || 
                         document.querySelector('[aria-label*="Chat list"]') ||
                         document.querySelector('div[data-tab="3"]');
        
        if (!appWrapper || !chatList) {
            if (bridgeAttempts < maxBridgeAttempts) {
                // WhatsApp 还没完全加载，继续等待
                if (bridgeAttempts % 20 === 0) {
                    console.log('[DarkTheme] ⏳ 等待 WhatsApp 完全加载... (尝试', bridgeAttempts, '/', maxBridgeAttempts, ')');
                }
                setTimeout(trySetTheme, 100);
            } else {
                console.log('[DarkTheme] ⚠️ WhatsApp 未完全加载，跳过原生主题设置');
            }
            return;
        }
        
        // WhatsApp 已完全加载，设置主题
        console.log('[DarkTheme] 🚀 WhatsApp 已加载，设置原生主题:', isDark, isDark ? 'dark' : 'light');
        window.WPPBridgeClient.setTheme(isDark).then(result => {
            console.log('[DarkTheme] ✅ WhatsApp 原生主题设置成功:', result);
        }).catch(e => {
            console.log('[DarkTheme] ⚠️ WhatsApp 原生主题设置失败:', e.message);
        });
    };
    
    // 开始尝试
    trySetTheme();
}

// 与Extension Options集成
function integrateWithExtensionOptions() {
    // 检查Extension Options是否存在
    if (window.ExtensionOptions && window.ExtensionOptions.getConfig) {
        try {
            const extensionTheme = window.ExtensionOptions.getConfig('theme.currentTheme');
            const localStorageTheme = localStorage.getItem('blacktheme') === 'true' ? 'dark' : 'light';
            
            // 如果两个主题设置不一致，以localStorage为准（WhatsUp原版行为）
            if ((extensionTheme === 'dark') !== (localStorageTheme === 'dark')) {
                if (window.ExtensionOptions.setConfig) {
                    window.ExtensionOptions.setConfig('theme.currentTheme', localStorageTheme);
                }
            }
        } catch (error) {
            console.warn('⚠️ Theme integration warning:', error);
        }
    }
}

// 监听Extension Options的主题变化
function setupExtensionOptionsListener() {
    document.addEventListener('extensionOptionsReady', () => {
        integrateWithExtensionOptions();
    });
    
    // 如果Extension Options已经准备好，立即集成
    if (window.ExtensionOptions && window.ExtensionOptions.isInitialized) {
        integrateWithExtensionOptions();
    }
}

/**
 * 获取当前主题状态
 * @returns {string} 'dark' 或 'light'
 */
function getCurrentTheme() {
    // 检查 WhatsApp 原生主题设置
    try {
        // 方法1: 检查 body 类
        if (document.body.classList.contains('dark')) {
            return 'dark';
        }
        
        // 方法2: 检查 localStorage
        if (localStorage.getItem('blacktheme') === 'true') {
            return 'dark';
        }
        
        // 方法3: 检查 WhatsApp 原生主题存储
        const waTheme = localStorage.getItem('theme');
        if (waTheme === 'dark') {
            return 'dark';
        }
        
        // 方法4: 检查 temaEscuro 样式元素
        if (document.getElementById('temaEscuro')) {
            return 'dark';
        }
    } catch (e) {
        console.warn('[DarkTheme] 获取主题状态失败:', e);
    }
    
    return 'light';
}

/**
 * 设置主题（带动画）
 * @param {string} theme - 'dark' 或 'light'
 * @param {boolean} animate - 是否使用动画过渡
 */
function setTheme(theme, animate = true) {
    const isDark = theme === 'dark';
    const modoEscuroBtn = document.getElementById("modo-escuro");
    
    console.log('[DarkTheme] 🎨 设置主题:', theme);
    
    // 添加过渡动画
    if (animate) {
        document.body.style.transition = 'background-color 0.3s ease, color 0.3s ease';
        setTimeout(() => {
            document.body.style.transition = '';
        }, 300);
    }
    
    // 尝试使用 WhatsApp 原生主题切换
    let nativeSuccess = false;
    
    // 方法1: 通过 localStorage 触发 WhatsApp 原生监听
    try {
        const oldValue = localStorage.getItem('theme');
        localStorage.setItem('theme', theme);
        
        // 触发 storage 事件
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'theme',
            oldValue: oldValue,
            newValue: theme,
            storageArea: localStorage
        }));
        
        console.log('[DarkTheme] 📦 localStorage 已更新');
    } catch (e) {
        console.warn('[DarkTheme] localStorage 更新失败:', e);
    }
    
    // 方法2: 尝试调用 WhatsApp 内部 API
    try {
        if (typeof window.require === 'function') {
            try {
                const UserPrefsGeneral = window.require('WAWebUserPrefsGeneral');
                if (UserPrefsGeneral && UserPrefsGeneral.setTheme) {
                    UserPrefsGeneral.setTheme(theme);
                    nativeSuccess = true;
                    console.log('[DarkTheme] ✅ WAWebUserPrefsGeneral.setTheme() 成功');
                }
            } catch (e) {}
        }
        
        if (!nativeSuccess && window.Store && window.Store.Theme && window.Store.Theme.setTheme) {
            window.Store.Theme.setTheme(theme);
            nativeSuccess = true;
            console.log('[DarkTheme] ✅ Store.Theme.setTheme() 成功');
        }
    } catch (e) {
        console.log('[DarkTheme] 原生 API 调用失败:', e);
    }
    
    // 应用自定义 CSS（作为备用或增强）
    if (isDark) {
        // 切换到深色主题
        od.set();
        document.body.classList.add('dark');
        localStorage.setItem('blacktheme', 'true');
        
        // 更新按钮
        if (modoEscuroBtn) {
            modoEscuroBtn.innerHTML = `<i class="mdi mdi-brightness-7 mr-1 pr-2"></i>${getText('temaclaro')}`;
            modoEscuroBtn.title = getText('temaclaro');
        }
        
        // 更新界面元素
        $(".btn.btn-outline.border").removeClass("border-dark").addClass("border-light");
        $("i.mdi.mdi-wrench").css("color", "#bebebe");
        $(".btn.btn-outline.border").css("border-color", "#bebebe");
        
        console.log('[DarkTheme] ✅ 已切换到深色主题');
    } else {
        // 切换到浅色主题
        od.reset();
        document.body.classList.remove('dark');
        localStorage.setItem('blacktheme', 'false');
        
        // 更新按钮
        if (modoEscuroBtn) {
            modoEscuroBtn.innerHTML = `<i class="mdi mdi-weather-night mr-1 pr-2"></i>${getText('temaescuro')}`;
            modoEscuroBtn.title = getText('temaescuro');
        }
        
        // 更新界面元素
        $(".btn.btn-outline.border").removeClass("border-light").addClass("border-dark");
        $("i.mdi.mdi-wrench").css("color", "rgb(84 101 111)");
        $(".btn.btn-outline.border").css("border-color", "rgb(145 145 145)");
        
        console.log('[DarkTheme] ✅ 已切换到浅色主题');
    }
    
    // 触发主题变更事件
    document.dispatchEvent(new CustomEvent('themeChanged', { 
        detail: { theme: isDark ? 'dark' : 'light' } 
    }));
}

/**
 * 跟随系统主题
 */
function followSystemTheme() {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
    
    // 设置初始主题
    setTheme(prefersDark.matches ? 'dark' : 'light', false);
    
    // 监听系统主题变化
    prefersDark.addEventListener('change', (e) => {
        console.log('[DarkTheme] 系统主题变化:', e.matches ? 'dark' : 'light');
        setTheme(e.matches ? 'dark' : 'light');
    });
    
    localStorage.setItem('themeMode', 'system');
    console.log('[DarkTheme] ✅ 已启用跟随系统主题');
}

/**
 * 尝试使用 WhatsApp 原生主题切换
 * 复刻 WhatsAppNew 的完整实现
 * WhatsAppNew 使用布尔值: true = dark, false = light
 * @returns {boolean} 是否成功使用原生 API
 */
function tryNativeThemeToggle() {
    const currentTheme = getCurrentTheme();
    const isDark = currentTheme !== 'dark'; // 切换到相反的主题
    const newTheme = isDark ? 'dark' : 'light';
    
    console.log('[DarkTheme] 🎨 尝试切换主题到:', newTheme, '(isDark:', isDark, ')');
    
    try {
        // 🔧 方法1: 通过 WPPBridgeClient.setTheme 调用（推荐，解决上下文隔离问题）
        // 这是最可靠的方法，因为它在页面上下文中执行，可以访问 WhatsApp 内部 API
        // WhatsAppNew 使用布尔值: WUPE.opcoes.temaEscuro(!0) = dark, WUPE.opcoes.temaEscuro(!1) = light
        if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
            console.log('[DarkTheme] 🚀 使用 WPPBridgeClient.setTheme()...');
            
            // 传递布尔值，与 WhatsAppNew 保持一致
            window.WPPBridgeClient.setTheme(isDark)
                .then(result => {
                    if (result && result.success) {
                        console.log('[DarkTheme] ✅ WPPBridgeClient.setTheme() 成功:', result.method);
                        console.log('[DarkTheme] 📋 使用的方法:', result.methods);
                        
                        // 同步本地状态
                        syncThemeState(newTheme);
                        
                        // 应用自定义 CSS 样式（增强效果）
                        applyCustomThemeCSS(newTheme);
                    } else {
                        console.log('[DarkTheme] ⚠️ WPPBridgeClient.setTheme() 返回失败:', result);
                        // 降级到自定义 CSS 方案
                        applyCustomThemeCSS(newTheme);
                        syncThemeState(newTheme);
                    }
                })
                .catch(e => {
                    console.log('[DarkTheme] ❌ WPPBridgeClient.setTheme() 执行失败:', e);
                    // 降级到自定义 CSS 方案
                    applyCustomThemeCSS(newTheme);
                    syncThemeState(newTheme);
                });
            
            // 立即返回 true，因为我们已经启动了异步操作
            // 同时应用自定义 CSS 作为即时反馈
            applyCustomThemeCSS(newTheme);
            syncThemeState(newTheme);
            return true;
        }
        
        // 方法2: 直接在 content script 中尝试（可能因上下文隔离而失败）
        // 这些方法在 Manifest V3 中通常不可用，但保留作为备用
        if (typeof window.require === 'function') {
            try {
                const UserPrefsGeneral = window.require('WAWebUserPrefsGeneral');
                if (UserPrefsGeneral && UserPrefsGeneral.setTheme) {
                    UserPrefsGeneral.setTheme(newTheme);
                    console.log('[DarkTheme] ✅ WAWebUserPrefsGeneral.setTheme() 成功');
                    syncThemeState(newTheme);
                    applyCustomThemeCSS(newTheme);
                    return true;
                }
            } catch (e) {
                console.log('[DarkTheme] WAWebUserPrefsGeneral 不可用（预期行为）');
            }
        }
        
        // 方法3: 尝试 Store.Theme（通常也不可用）
        if (window.Store && window.Store.Theme && typeof window.Store.Theme.setTheme === 'function') {
            try {
                window.Store.Theme.setTheme(newTheme);
                console.log('[DarkTheme] ✅ Store.Theme.setTheme() 成功');
                syncThemeState(newTheme);
                applyCustomThemeCSS(newTheme);
                return true;
            } catch (e) {
                console.log('[DarkTheme] Store.Theme 不可用');
            }
        }
        
        // 方法4: 降级方案 - 使用自定义 CSS + localStorage
        console.log('[DarkTheme] 📦 使用降级方案: 自定义 CSS + localStorage');
        
        // 更新 localStorage
        localStorage.setItem('theme', newTheme);
        
        // 触发 storage 事件（可能触发 WhatsApp 原生监听）
        try {
            window.dispatchEvent(new StorageEvent('storage', {
                key: 'theme',
                oldValue: newTheme === 'dark' ? 'light' : 'dark',
                newValue: newTheme,
                storageArea: localStorage
            }));
        } catch (e) {
            console.log('[DarkTheme] StorageEvent 触发失败:', e);
        }
        
        // 应用自定义 CSS
        applyCustomThemeCSS(newTheme);
        syncThemeState(newTheme);
        
        console.log('[DarkTheme] ✅ 降级方案执行完成');
        return true;
        
    } catch (e) {
        console.log('[DarkTheme] ❌ 主题切换失败:', e);
        // 最后的降级方案
        applyCustomThemeCSS(newTheme);
        syncThemeState(newTheme);
        return true;
    }
}

/**
 * 应用自定义主题 CSS
 * @param {string} theme - 'dark' 或 'light'
 */
function applyCustomThemeCSS(theme) {
    const isDark = theme === 'dark';
    
    if (isDark) {
        // 应用深色主题 CSS
        od.set();
        document.body.classList.add('dark');
        console.log('[DarkTheme] 🌙 已应用深色主题 CSS');
    } else {
        // 移除深色主题 CSS
        od.reset();
        document.body.classList.remove('dark');
        console.log('[DarkTheme] ☀️ 已移除深色主题 CSS');
    }
    
    // 更新按钮状态
    updateButtonState();
    
    // 🎨 更新快捷消息面板样式
    updateQuickMessagePanelTheme(isDark);
}

/**
 * 更新快捷消息面板的主题样式
 * @param {boolean} isDark - 是否为暗色主题
 */
function updateQuickMessagePanelTheme(isDark) {
    const themeStyles = {
        headerBg: isDark ? '#2a2f39' : '#f0f2f5',
        headerBorder: isDark ? '#3d4452' : '#e9edef',
        textColor: isDark ? '#e9edef' : '#54656f',
        contentBg: isDark ? '#1f232a' : '#fff',
        inputBorder: isDark ? '#3d4452' : '#d1d7db',
        inputBg: isDark ? '#2a2f39' : '#fff',
        inputText: isDark ? '#e9edef' : '#3b4a54',
        btnBg: isDark ? '#2f3756' : '#e7f8ee',
        btnColor: isDark ? '#7289da' : '#027eb5',
        btnBorder: isDark ? '#475483' : '#d1f4e0',
        deleteColor: isDark ? '#6b6b6b' : '#8696a0',
        footerBg: isDark ? '#2a2f39' : '#f0f2f5',
        panelBg: isDark ? '#2a2f39' : '#f0f2f5'
    };
    
    // 🎨 更新 footer 背景色
    const footerEl = document.querySelector('footer[data-testid="conversation-compose-box-input"]') ||
                     document.querySelector('footer[tabindex="-1"]') ||
                     document.querySelector('#main footer') ||
                     document.querySelector('footer.copyable-area');
    if (footerEl && footerEl.querySelector('.msgsalvasrapidasdiv')) {
        footerEl.style.setProperty('background', themeStyles.footerBg, 'important');
        console.log('[DarkTheme] 🎨 已更新 footer 背景色:', themeStyles.footerBg);
    }
    
    // 🎨 更新快捷消息面板容器的背景色和 dark 类
    document.querySelectorAll('.msgsalvasrapidasdiv').forEach(el => {
        el.style.setProperty('background', themeStyles.panelBg, 'important');
        if (isDark) {
            el.classList.add('dark');
        } else {
            el.classList.remove('dark');
        }
    });
    
    // // 更新面板头部样式（包括内联样式）
    // document.querySelectorAll('.quick-msg-header, .card-header[id^="headingTwo_"]').forEach(el => {
    //     el.style.setProperty('background', themeStyles.headerBg, 'important');
    //     el.style.setProperty('border-bottom-color', themeStyles.headerBorder, 'important');
    //     if (isDark) {
    //         el.classList.add('dark');
    //     } else {
    //         el.classList.remove('dark');
    //     }
    // });
    
    // 更新切换按钮文字颜色（包括内联样式）
    document.querySelectorAll('.quick-msg-toggle, a[id^="toggleCollapse_"]').forEach(el => {
        el.style.setProperty('color', themeStyles.textColor, 'important');
    });
    
    // 更新内容区域样式
    document.querySelectorAll('.quick-msg-content, .msgsalvasrapidas').forEach(el => {
        el.style.setProperty('background', themeStyles.contentBg, 'important');
        el.style.setProperty('border-bottom-color', themeStyles.headerBorder, 'important');
        if (isDark) {
            el.classList.add('dark');
        } else {
            el.classList.remove('dark');
        }
    });
    
    // 更新搜索框样式（包括内联样式）
    document.querySelectorAll('.quick-msg-search, input[id^="filtro-msgs-salvas_"]').forEach(el => {
        el.style.setProperty('background', themeStyles.inputBg, 'important');
        el.style.setProperty('border-color', themeStyles.inputBorder, 'important');
        el.style.setProperty('color', themeStyles.inputText, 'important');
    });
    
    // 更新模板按钮样式
    document.querySelectorAll('.quick-msg-btn, .adicionamsgrapida').forEach(el => {
        el.style.setProperty('background', themeStyles.btnBg, 'important');
        el.style.setProperty('color', themeStyles.btnColor, 'important');
        el.style.setProperty('border-color', themeStyles.btnBorder, 'important');
    });
    
    // 更新删除按钮样式
    document.querySelectorAll('.quick-msg-delete, .deletamsgrapida').forEach(el => {
        el.style.setProperty('color', themeStyles.deleteColor, 'important');
    });
    
    console.log('[DarkTheme] 📋 快捷消息面板主题已更新:', isDark ? '暗色' : '亮色');
}

// 暴露函数到全局
window.updateQuickMessagePanelTheme = updateQuickMessagePanelTheme;

/**
 * 同步主题状态到所有存储位置
 */
function syncThemeState(theme) {
    const isDark = theme === 'dark';
    
    // 同步 localStorage
    localStorage.setItem('blacktheme', isDark ? 'true' : 'false');
    localStorage.setItem('theme', theme);
    
    // 同步 body 类
    if (isDark) {
        document.body.classList.add('dark');
    } else {
        document.body.classList.remove('dark');
    }
    
    // 更新按钮状态
    setTimeout(updateButtonState, 50);
}

// 增强的主题切换函数 - 点击菜单直接切换
function enhancedToggleDarkTheme() {
    console.log('[DarkTheme] 🔄 开始切换主题...');
    const currentTheme = getCurrentTheme();
    console.log('[DarkTheme] 当前主题:', currentTheme);
    
    // 尝试使用原生 API（方法4会始终返回 true）
    if (tryNativeThemeToggle()) {
        return;
    }
    
    // 备用：使用自定义 CSS 实现
    console.log('[DarkTheme] 使用自定义 CSS 实现');
    setTheme(currentTheme === 'dark' ? 'light' : 'dark');
}

// 更新按钮状态
function updateButtonState() {
    const modoEscuroBtn = document.getElementById("modo-escuro");
    if (!modoEscuroBtn) return;
    
    const isDark = getCurrentTheme() === 'dark';
    
    if (isDark) {
        modoEscuroBtn.innerHTML = `<i class="mdi mdi-brightness-7 mr-1 pr-2"></i>${getText('temaclaro')}`;
        modoEscuroBtn.title = getText('temaclaro');
    } else {
        modoEscuroBtn.innerHTML = `<i class="mdi mdi-weather-night mr-1 pr-2"></i>${getText('temaescuro')}`;
        modoEscuroBtn.title = getText('temaescuro');
    }
}

// 导出函数供其他模块使用
window.darkThemeManager = {
    toggle: enhancedToggleDarkTheme,
    init: initializeDarkTheme,
    od: od,
    integrate: integrateWithExtensionOptions,
    getText: getText,
    // 新增功能
    getCurrentTheme: getCurrentTheme,
    setTheme: setTheme,
    followSystem: followSystemTheme,
    updateButton: updateButtonState,
    isDark: () => getCurrentTheme() === 'dark'
};

// 设置监听器
setupExtensionOptionsListener();

// 自动初始化暗色主题 - 复刻原版WhatsUp的自动初始化
// 立即检查并应用主题，确保在页面渲染前就应用样式
// (function() {
//     const isBlackTheme = localStorage.getItem("blacktheme") === "true";
    
//     if (isBlackTheme) {
//         // 立即应用暗色主题CSS，避免闪烁
//         od.set();
//         document.body.classList.add("dark");
//     }
// })();

// 等待DOM加载完成后设置按钮文本和其他UI元素
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(initializeDarkTheme, 100);
    });
} else {
    // DOM已经加载完成
    setTimeout(initializeDarkTheme, 100);
}

// ============================================
// Privacy Manager - 隐私设置管理
// 使用 WUPE.priv API（参考 WhatsAppNew 项目）
// ============================================

/**
 * 隐私管理器 - 使用 WUPE API
 */
const privacyManager = {
    // 存储键名（与原版保持一致）
    STORAGE_KEYS: {
        HIDE_ONLINE: 'esconderonline',           // 隐藏在线状态
        HIDE_TYPING: 'esconderescrevendo',       // 隐藏正在输入
        HIDE_READ_RECEIPTS: 'habilitatickazul',  // 禁用已读回执
        HIDE_AUDIO_READ: 'escondeouviuaudio',    // 禁用音频已听
        HIDE_STATUS_VIEW: 'desabilitaviustatus'  // 禁用状态查看
    },
    
    // 是否已初始化
    _initialized: false,
    
    /**
     * 获取当前隐私设置状态
     */
    getSettings() {
        return {
            hideOnline: localStorage.getItem(this.STORAGE_KEYS.HIDE_ONLINE) === 'true',
            hideTyping: localStorage.getItem(this.STORAGE_KEYS.HIDE_TYPING) === 'true',
            hideReadReceipts: localStorage.getItem(this.STORAGE_KEYS.HIDE_READ_RECEIPTS) === 'true',
            hideAudioRead: localStorage.getItem(this.STORAGE_KEYS.HIDE_AUDIO_READ) === 'true',
            hideStatusView: localStorage.getItem(this.STORAGE_KEYS.HIDE_STATUS_VIEW) === 'true'
        };
    },
    
    /**
     * 检查 WUPE.priv API 是否可用
     */
    isWUPEAvailable() {
        return !!(window.WUPE && window.WUPE.priv);
    },
    
    /**
     * 1. 隐藏在线状态（隐身模式）
     */
    setHideOnline(enabled) {
        console.log(`[Privacy] 设置隐藏在线状态: ${enabled}`);
        
        try {
            localStorage.setItem(this.STORAGE_KEYS.HIDE_ONLINE, enabled.toString());
            
            if (this.isWUPEAvailable() && typeof WUPE.priv.online === 'function') {
                const result = WUPE.priv.online(enabled);
                console.log('[Privacy] ✅ WUPE.priv.online 调用结果:', result);
                return result.success !== false;
            } else {
                console.warn('[Privacy] WUPE.priv.online 不可用');
                return false;
            }
        } catch (e) {
            console.error('[Privacy] 设置在线状态失败:', e);
            return false;
        }
    },
    
    /**
     * 2. 隐藏正在输入状态
     */
    setHideTyping(enabled) {
        console.log(`[Privacy] 设置隐藏输入状态: ${enabled}`);
        
        try {
            localStorage.setItem(this.STORAGE_KEYS.HIDE_TYPING, enabled.toString());
            
            if (this.isWUPEAvailable() && typeof WUPE.priv.digitando === 'function') {
                const result = WUPE.priv.digitando(enabled);
                console.log('[Privacy] ✅ WUPE.priv.digitando 调用结果:', result);
                return result.success !== false;
            } else {
                console.warn('[Privacy] WUPE.priv.digitando 不可用');
                return false;
            }
        } catch (e) {
            console.error('[Privacy] 设置输入状态失败:', e);
            return false;
        }
    },
    
    /**
     * 3. 禁用已读回执（蓝色双勾）
     */
    setHideReadReceipts(enabled) {
        console.log(`[Privacy] 设置禁用已读回执: ${enabled}`);
        
        try {
            localStorage.setItem(this.STORAGE_KEYS.HIDE_READ_RECEIPTS, enabled.toString());
            
            if (this.isWUPEAvailable() && typeof WUPE.priv.visualizou === 'function') {
                const result = WUPE.priv.visualizou(enabled);
                console.log('[Privacy] ✅ WUPE.priv.visualizou 调用结果:', result);
                return result.success !== false;
            } else {
                console.warn('[Privacy] WUPE.priv.visualizou 不可用');
                return false;
            }
        } catch (e) {
            console.error('[Privacy] 设置已读回执失败:', e);
            return false;
        }
    },
    
    /**
     * 4. 禁用音频消息已听回执
     */
    setHideAudioRead(enabled) {
        console.log(`[Privacy] 设置禁用音频已听: ${enabled}`);
        
        try {
            localStorage.setItem(this.STORAGE_KEYS.HIDE_AUDIO_READ, enabled.toString());
            
            if (this.isWUPEAvailable() && typeof WUPE.priv.ouvindo === 'function') {
                const result = WUPE.priv.ouvindo(enabled);
                console.log('[Privacy] ✅ WUPE.priv.ouvindo 调用结果:', result);
                return result.success !== false;
            } else {
                console.warn('[Privacy] WUPE.priv.ouvindo 不可用');
                return false;
            }
        } catch (e) {
            console.error('[Privacy] 设置音频回执失败:', e);
            return false;
        }
    },
    
    /**
     * 5. 禁用状态查看回执
     */
    setHideStatusView(enabled) {
        console.log(`[Privacy] 设置禁用状态查看: ${enabled}`);
        
        try {
            localStorage.setItem(this.STORAGE_KEYS.HIDE_STATUS_VIEW, enabled.toString());
            
            if (this.isWUPEAvailable() && typeof WUPE.priv.viustatus === 'function') {
                const result = WUPE.priv.viustatus(enabled);
                console.log('[Privacy] ✅ WUPE.priv.viustatus 调用结果:', result);
                return result.success !== false;
            } else {
                console.warn('[Privacy] WUPE.priv.viustatus 不可用');
                return false;
            }
        } catch (e) {
            console.error('[Privacy] 设置状态查看失败:', e);
            return false;
        }
    },
    
    /**
     * 切换指定隐私设置
     */
    toggle(settingName) {
        const settings = this.getSettings();
        
        switch (settingName) {
            case 'hideOnline':
                return this.setHideOnline(!settings.hideOnline);
            case 'hideTyping':
                return this.setHideTyping(!settings.hideTyping);
            case 'hideReadReceipts':
                return this.setHideReadReceipts(!settings.hideReadReceipts);
            case 'hideAudioRead':
                return this.setHideAudioRead(!settings.hideAudioRead);
            case 'hideStatusView':
                return this.setHideStatusView(!settings.hideStatusView);
            default:
                console.warn('[Privacy] 未知设置:', settingName);
                return false;
        }
    },
    
    /**
     * 应用所有保存的设置
     */
    applyAllSettings() {
        const settings = this.getSettings();
        console.log('[Privacy] 应用保存的设置:', settings);
        
        if (settings.hideOnline) this.setHideOnline(true);
        if (settings.hideTyping) this.setHideTyping(true);
        if (settings.hideReadReceipts) this.setHideReadReceipts(true);
        if (settings.hideAudioRead) this.setHideAudioRead(true);
        if (settings.hideStatusView) this.setHideStatusView(true);
    },
    
    /**
     * 重置所有隐私设置
     */
    resetAll() {
        console.log('[Privacy] 重置所有隐私设置');
        
        this.setHideOnline(false);
        this.setHideTyping(false);
        this.setHideReadReceipts(false);
        this.setHideAudioRead(false);
        this.setHideStatusView(false);
    },
    
    /**
     * 初始化 - 等待 WUPE 就绪后恢复设置
     */
    async init() {
        if (this._initialized) return;
        
        console.log('[Privacy] 🔄 初始化隐私管理器...');
        
        // 等待 WUPE 就绪
        let attempts = 0;
        const maxAttempts = 100; // 20秒超时
        
        while (!this.isWUPEAvailable() && attempts < maxAttempts) {
            await new Promise(r => setTimeout(r, 200));
            attempts++;
        }
        
        if (!this.isWUPEAvailable()) {
            console.warn('[Privacy] ⚠️ WUPE.priv 未就绪，隐私功能可能不可用');
            return;
        }
        
        // 应用保存的设置
        this.applyAllSettings();
        
        this._initialized = true;
        console.log('[Privacy] ✅ 隐私管理器初始化完成');
    }
};

// 导出隐私管理器
window.privacyManager = privacyManager;

// 延迟初始化（等待 WUPE 加载）
setTimeout(() => {
    privacyManager.init();
}, 3000);

// 监听 WUPE 就绪事件
document.addEventListener('WUPEReady', () => {
    console.log('[Privacy] WUPE 已就绪');
    privacyManager._initialized = false;
    privacyManager.init();
});

