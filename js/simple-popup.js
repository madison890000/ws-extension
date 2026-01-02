/**
 * 简单直接的现代化弹窗 - 解决作用域问题
 */

// 立即执行函数，确保正确创建
(function() {
    'use strict';
    
    console.log('🔧 [SimplePopup] 开始创建简单弹窗');

    // 直接在window上创建对象
    window.SimplePopupUI = {
        isOpen: false,
        
        show: function() {
            console.log('🚀 [SimplePopup] 显示弹窗');
            
            if (this.isOpen) {
                console.log('⚠️ [SimplePopup] 弹窗已打开');
                return;
            }
            
            this.createAndShowPopup();
        },
        
        createAndShowPopup: function() {
            console.log('🎨 [SimplePopup] 创建弹窗');
            
            // 创建弹窗HTML
            const popupHTML = `
                <div id="simplePopupOverlay" style="
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0, 0, 0, 0.6);
                    backdrop-filter: blur(4px);
                    z-index: 99999;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    animation: fadeIn 0.3s ease;
                ">
                    <div id="simplePopupContainer" style="
                        background: white;
                        border-radius: 16px;
                        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
                        width: 90%;
                        max-width: 700px;
                        max-height: 85vh;
                        overflow: hidden;
                        animation: slideUp 0.3s ease;
                        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    ">
                        <!-- 头部 -->
                        <div style="
                            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                            color: white;
                            padding: 24px;
                            display: flex;
                            justify-content: space-between;
                            align-items: center;
                        ">
                            <div style="display: flex; align-items: center; gap: 12px;">
                                <i class="mdi mdi-send-circle" style="font-size: 24px;"></i>
                                <h2 style="margin: 0; font-size: 20px; font-weight: 600;">消息群发</h2>
                            </div>
                            <button onclick="window.SimplePopupUI.close()" style="
                                background: rgba(255, 255, 255, 0.2);
                                border: none;
                                color: white;
                                width: 36px;
                                height: 36px;
                                border-radius: 50%;
                                cursor: pointer;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                font-size: 18px;
                                transition: background 0.2s ease;
                            " onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.2)'">
                                ✕
                            </button>
                        </div>
                        
                        <!-- 内容区域 -->
                        <div style="padding: 0; max-height: 60vh; overflow-y: auto;">
                            
                            <!-- 定时发送 -->
                            <div style="padding: 24px; border-bottom: 1px solid #e9ecef;">
                                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px;">
                                    <i class="mdi mdi-clock-outline" style="color: #667eea; font-size: 18px;"></i>
                                    <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #2c3e50;">定时发送</h3>
                                </div>
                                <label style="display: flex; align-items: center; gap: 12px; cursor: pointer; margin-bottom: 16px;">
                                    <input type="checkbox" id="enableSchedule" style="width: 18px; height: 18px; accent-color: #667eea;">
                                    <span style="font-size: 14px; color: #495057;">启用定时发送</span>
                                </label>
                                <div id="scheduleSettings" style="display: none; grid-template-columns: 1fr 1fr; gap: 12px;">
                                    <div>
                                        <label style="display: block; font-size: 13px; color: #6c757d; margin-bottom: 4px;">日期</label>
                                        <input type="date" id="scheduleDate" style="
                                            width: 100%;
                                            padding: 10px;
                                            border: 1px solid #ced4da;
                                            border-radius: 6px;
                                            font-size: 14px;
                                        ">
                                    </div>
                                    <div>
                                        <label style="display: block; font-size: 13px; color: #6c757d; margin-bottom: 4px;">时间</label>
                                        <input type="time" id="scheduleTime" style="
                                            width: 100%;
                                            padding: 10px;
                                            border: 1px solid #ced4da;
                                            border-radius: 6px;
                                            font-size: 14px;
                                        ">
                                    </div>
                                </div>
                            </div>
                            
                            <!-- 消息内容 -->
                            <div style="padding: 24px; border-bottom: 1px solid #e9ecef;">
                                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px;">
                                    <i class="mdi mdi-message-text-outline" style="color: #667eea; font-size: 18px;"></i>
                                    <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #2c3e50;">消息内容</h3>
                                </div>
                                <div style="margin-bottom: 16px;">
                                    <label style="display: block; font-size: 13px; color: #6c757d; margin-bottom: 6px;">消息文本</label>
                                    <textarea id="messageText" placeholder="输入要发送的消息内容..." style="
                                        width: 100%;
                                        height: 100px;
                                        padding: 12px;
                                        border: 1px solid #ced4da;
                                        border-radius: 8px;
                                        font-size: 14px;
                                        font-family: inherit;
                                        resize: vertical;
                                        transition: border-color 0.2s ease;
                                    " onfocus="this.style.borderColor='#667eea'" onblur="this.style.borderColor='#ced4da'"></textarea>
                                    <div style="margin-top: 8px; display: flex; gap: 8px; flex-wrap: wrap;">
                                        <span onclick="window.SimplePopupUI.insertVariable('%nc')" style="
                                            display: inline-flex;
                                            align-items: center;
                                            gap: 4px;
                                            padding: 6px 12px;
                                            background: #667eea;
                                            color: white;
                                            border-radius: 20px;
                                            font-size: 12px;
                                            cursor: pointer;
                                            transition: all 0.2s ease;
                                        " onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 12px rgba(102,126,234,0.3)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                                            <i class="mdi mdi-account"></i>联系人姓名
                                        </span>
                                        <span onclick="window.SimplePopupUI.insertVariable('%nr')" style="
                                            display: inline-flex;
                                            align-items: center;
                                            gap: 4px;
                                            padding: 6px 12px;
                                            background: #667eea;
                                            color: white;
                                            border-radius: 20px;
                                            font-size: 12px;
                                            cursor: pointer;
                                            transition: all 0.2s ease;
                                        " onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 12px rgba(102,126,234,0.3)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                                            <i class="mdi mdi-account-details"></i>真实姓名
                                        </span>
                                        <span onclick="window.SimplePopupUI.insertVariable('%sa')" style="
                                            display: inline-flex;
                                            align-items: center;
                                            gap: 4px;
                                            padding: 6px 12px;
                                            background: #667eea;
                                            color: white;
                                            border-radius: 20px;
                                            font-size: 12px;
                                            cursor: pointer;
                                            transition: all 0.2s ease;
                                        " onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 12px rgba(102,126,234,0.3)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                                            <i class="mdi mdi-hand-wave"></i>问候语
                                        </span>
                                    </div>
                                </div>
                                <div>
                                    <label style="display: block; font-size: 13px; color: #6c757d; margin-bottom: 6px;">添加媒体文件</label>
                                    <div onclick="document.getElementById('mediaFile').click()" style="
                                        border: 2px dashed #ced4da;
                                        border-radius: 8px;
                                        padding: 24px;
                                        text-align: center;
                                        cursor: pointer;
                                        background: #f8f9fa;
                                        transition: all 0.2s ease;
                                    " onmouseover="this.style.borderColor='#667eea'; this.style.background='#f0f2ff'" onmouseout="this.style.borderColor='#ced4da'; this.style.background='#f8f9fa'">
                                        <i class="mdi mdi-cloud-upload" style="font-size: 32px; color: #667eea; margin-bottom: 8px; display: block;"></i>
                                        <p style="margin: 0; font-weight: 500; color: #495057;">拖放文件到这里或点击选择</p>
                                        <small style="color: #6c757d;">支持图片、视频、音频、文档</small>
                                    </div>
                                    <input type="file" id="mediaFile" style="display: none;" accept="image/*,video/*,audio/*,.pdf,.doc,.docx">
                                </div>
                            </div>
                            
                            <!-- 接收者选择 -->
                            <div style="padding: 24px;">
                                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px;">
                                    <i class="mdi mdi-account-multiple-outline" style="color: #667eea; font-size: 18px;"></i>
                                    <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #2c3e50;">选择接收者</h3>
                                </div>
                                <div style="display: flex; gap: 20px; margin-bottom: 16px; flex-wrap: wrap;">
                                    <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                                        <input type="radio" name="recipientType" value="contacts" checked style="accent-color: #667eea;">
                                        <span style="font-size: 14px; color: #495057;">联系人</span>
                                    </label>
                                    <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                                        <input type="radio" name="recipientType" value="groups" style="accent-color: #667eea;">
                                        <span style="font-size: 14px; color: #495057;">群组</span>
                                    </label>
                                    <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                                        <input type="radio" name="recipientType" value="excel" style="accent-color: #667eea;">
                                        <span style="font-size: 14px; color: #495057;">Excel文件</span>
                                    </label>
                                </div>
                                <select id="recipientsList" multiple style="
                                    width: 100%;
                                    height: 120px;
                                    padding: 10px;
                                    border: 1px solid #ced4da;
                                    border-radius: 6px;
                                    font-size: 14px;
                                ">
                                    <option>正在加载联系人...</option>
                                </select>
                            </div>
                        </div>
                        
                        <!-- 底部按钮 -->
                        <div style="
                            padding: 20px 24px;
                            background: #f8f9fa;
                            border-top: 1px solid #e9ecef;
                            display: flex;
                            justify-content: flex-end;
                            gap: 12px;
                        ">
                            <button onclick="window.SimplePopupUI.close()" style="
                                padding: 10px 20px;
                                border: 1px solid #6c757d;
                                background: white;
                                color: #6c757d;
                                border-radius: 6px;
                                cursor: pointer;
                                font-size: 14px;
                                font-weight: 500;
                                transition: all 0.2s ease;
                            " onmouseover="this.style.background='#6c757d'; this.style.color='white'" onmouseout="this.style.background='white'; this.style.color='#6c757d'">
                                取消
                            </button>
                            <button onclick="window.SimplePopupUI.startSending()" style="
                                padding: 10px 20px;
                                border: none;
                                background: #667eea;
                                color: white;
                                border-radius: 6px;
                                cursor: pointer;
                                font-size: 14px;
                                font-weight: 500;
                                transition: all 0.2s ease;
                            " onmouseover="this.style.background='#5a6fd8'; this.style.transform='translateY(-1px)'" onmouseout="this.style.background='#667eea'; this.style.transform='translateY(0)'">
                                <i class="mdi mdi-send"></i> 开始发送
                            </button>
                        </div>
                    </div>
                </div>
                
                <style>
                    @keyframes fadeIn {
                        from { opacity: 0; }
                        to { opacity: 1; }
                    }
                    
                    @keyframes slideUp {
                        from { 
                            opacity: 0;
                            transform: translateY(30px) scale(0.95);
                        }
                        to { 
                            opacity: 1;
                            transform: translateY(0) scale(1);
                        }
                    }
                    
                    #scheduleSettings {
                        display: grid !important;
                    }
                    
                    @media (max-width: 768px) {
                        #simplePopupContainer {
                            width: 95% !important;
                            margin: 10px !important;
                        }
                        
                        #scheduleSettings {
                            grid-template-columns: 1fr !important;
                        }
                    }
                </style>
            `;
            
            // 添加到页面
            document.body.insertAdjacentHTML('beforeend', popupHTML);
            
            // 绑定事件
            this.bindEvents();
            this.isOpen = true;
            
            console.log('✅ [SimplePopup] 弹窗创建成功');
        },
        
        bindEvents: function() {
            console.log('🔗 [SimplePopup] 绑定事件');
            
            // 定时发送切换
            const scheduleCheckbox = document.getElementById('enableSchedule');
            const scheduleSettings = document.getElementById('scheduleSettings');
            
            if (scheduleCheckbox && scheduleSettings) {
                scheduleCheckbox.addEventListener('change', function() {
                    scheduleSettings.style.display = this.checked ? 'grid' : 'none';
                });
            }
            
            // ESC键关闭
            document.addEventListener('keydown', function(e) {
                if (e.key === 'Escape' && window.SimplePopupUI.isOpen) {
                    window.SimplePopupUI.close();
                }
            });
            
            // 点击遮罩关闭
            const overlay = document.getElementById('simplePopupOverlay');
            if (overlay) {
                overlay.addEventListener('click', function(e) {
                    if (e.target === overlay) {
                        window.SimplePopupUI.close();
                    }
                });
            }
        },
        
        insertVariable: function(variable) {
            const textarea = document.getElementById('messageText');
            if (textarea) {
                const cursorPos = textarea.selectionStart;
                const textBefore = textarea.value.substring(0, cursorPos);
                const textAfter = textarea.value.substring(cursorPos);
                textarea.value = textBefore + variable + textAfter;
                textarea.focus();
                textarea.setSelectionRange(cursorPos + variable.length, cursorPos + variable.length);
            }
        },
        
        startSending: function() {
            console.log('📤 [SimplePopup] 开始发送');
            
            const messageText = document.getElementById('messageText').value;
            const recipientType = document.querySelector('input[name="recipientType"]:checked').value;
            
            if (!messageText.trim()) {
                alert('请输入消息内容');
                return;
            }
            
            alert('发送功能开发中...\n\n消息内容: ' + messageText + '\n接收者类型: ' + recipientType);
        },
        
        close: function() {
            console.log('❌ [SimplePopup] 关闭弹窗');
            
            const overlay = document.getElementById('simplePopupOverlay');
            if (overlay) {
                overlay.style.animation = 'fadeOut 0.3s ease';
                setTimeout(() => {
                    overlay.remove();
                    this.isOpen = false;
                }, 300);
            }
        }
    };
    
    // 添加fadeOut动画
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeOut {
            from { opacity: 1; }
            to { opacity: 0; }
        }
    `;
    document.head.appendChild(style);
    
    console.log('✅ [SimplePopup] 简单弹窗UI创建完成');
    console.log('🔍 [SimplePopup] window.SimplePopupUI存在:', !!window.SimplePopupUI);
    console.log('🔍 [SimplePopup] window.SimplePopupUI.show存在:', !!(window.SimplePopupUI && window.SimplePopupUI.show));
    
})();
