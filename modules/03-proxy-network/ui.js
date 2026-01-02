/**
 * 代理网络模块 - UI界面
 */

(function() {
    'use strict';

    window.ProxyNetworkUI = {
        // UI状态
        isModalOpen: false,
        currentLang: 'en',
        
        /**
         * 初始化UI
         */
        init: function() {
            console.log("代理网络UI初始化");
            
            // 检测语言
            this.currentLang = this.detectLanguage();
            
            // 监听代理状态更新
            window.addEventListener('proxyNetworkUpdate', (e) => {
                console.log('📡 收到代理状态更新事件:', e.detail);
                this.updateUI(e.detail);
            });
            
        },
        
        /**
         * 检测当前语言
         */
        detectLanguage: function() {
            const browserLang = navigator.language.split('-')[0].toLowerCase();
            const supportedLangs = ['en', 'pt', 'es', 'fr'];
            return supportedLangs.includes(browserLang) ? browserLang : 'en';
        },
        
        /**
         * 获取本地化文本
         */
        t: function(key) {
            return window.getProxyLocale(key, this.currentLang);
        },
        
        /**
         * 创建代理网络模态框
         */
        createModal: function() {
            const status = window.ProxyNetworkCore.getStatus();
            
            const html = `
                <div id="proxyNetworkModal" class="wupe-modal fade" tabindex="-1" role="dialog">
                    <div class="modal-dialog" role="document" style="max-width: 35rem;">
                        <div class="modal-content">
                            <div class="modal-header bg-primary text-white">
                                <h5 class="modal-title">
                                    <i class="material-icons" style="vertical-align: middle;">language</i>
                                    Proxy Network
                                </h5>
                                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <div class="modal-body">
                                <!-- 当前状态卡片 -->
                                <div class="card mb-3">
                                    <div class="card-body">
                                        <h6 class="card-title">Status</h6>
                                        <div class="row">
                                            <div class="col-md-4">
                                                <div class="mb-2">
                                                    <small class="text-muted">Current IP</small>
                                                    <div id="proxyCurrentIP" class="fw-bold">
                                                        ${status.currentIP && status.currentIP.ip ? status.currentIP.ip : ''}
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="col-md-4">
                                                <div class="mb-2">
                                                    <small class="text-muted">Location</small>
                                                    <div id="proxyLocation">
                                                        ${status.currentIP && status.currentIP.country ? status.currentIP.country : 'SG'}
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="col-md-4">
                                                <div class="mb-2">
                                                    <small class="text-muted">Status</small>
                                                    <div>
                                                        <span id="proxyStatusBadge" class="badge ${status.isConnected ? 'bg-success' : 'bg-secondary'}">
                                                            ${status.isConnected ? 'Connected' : 'Disconnected'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <!-- 操作按钮 -->
                                        <div class="mt-3 d-flex gap-2">
                                            <button id="btnRefresh1" class="btn btn-sm btn-outline-primary">
                                                REFRESH
                                            </button>
                                            <button id="btnCheckIP" class="btn btn-sm btn-outline-primary">
                                                CHECK MY IP
                                            </button>
                                            <button id="btnSync" class="btn btn-sm btn-outline-primary">
                                                SYNC
                                            </button>
                                            <button id="btnRefresh2" class="btn btn-sm btn-outline-secondary">
                                                REFRESH
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                
                                <!-- 代理列表 -->
                                <div class="card">
                                    <div class="card-body">
                                        <h6 class="card-title">Country</h6>
                                        <div id="proxyListContainer" class="proxy-list">
                                            ${this.renderProxyList(status.proxyList, status.currentProxy)}
                                        </div>
                                    </div>
                                </div>
                                
                                <!-- 说明 -->
                                <div class="alert alert-info mt-3 mb-0">
                                    <small>
                                        <i class="material-icons" style="font-size: 16px; vertical-align: middle;">info</i>
                                        Use proxy servers to hide your real IP address and access WhatsApp from different locations.
                                    </small>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            // 移除旧模态框
            const oldModal = document.getElementById('proxyNetworkModal');
            if (oldModal) {
                oldModal.remove();
            }
            
            // 添加新模态框
            document.body.insertAdjacentHTML('beforeend', html);
            
            // 绑定事件
            this.bindEvents();
        },
        
        /**
         * 渲染代理列表
         */
        renderProxyList: function(proxyList, currentProxy) {
            if (!proxyList || proxyList.length === 0) {
                return `<div class="text-center text-muted py-3">No proxy available</div>`;
            }
            
            return proxyList.map(proxy => {
                // 数据验证
                if (!proxy || !proxy.ip) {
                    console.warn('Invalid proxy data:', proxy);
                    return '';
                }
                
                const isActive = proxy.ip === currentProxy;
                // 显示格式：countries.{CODE}
                const countryDisplay = proxy.country && typeof proxy.country === 'string' ? 
                    `countries.${proxy.country.toUpperCase()}` : 
                    'countries.UNKNOWN';
                
                return `
                    <div class="proxy-item ${isActive ? 'active' : ''}" data-proxy-ip="${proxy.ip}">
                        <div class="proxy-info">
                            <div class="proxy-country">
                                <span class="flag-icon">${this.getCountryFlag(proxy.country)}</span>
                                <span class="country-name">${countryDisplay}</span>
                            </div>
                            <div class="proxy-ip text-muted">${proxy.ip || 'N/A'}</div>
                        </div>
                        <div class="proxy-actions">
                            ${isActive ? 
                                `<span class="badge bg-success">Connected</span>` :
                                `<button class="btn btn-sm btn-primary btnConnectProxy" data-proxy-ip="${proxy.ip}">
                                    CONNECT
                                </button>`
                            }
                        </div>
                    </div>
                `;
            }).filter(html => html !== '').join('');
        },
        
        /**
         * 获取国家旗帜表情
         */
        getCountryFlag: function(countryCode) {
            // 空值检查
            if (!countryCode || typeof countryCode !== 'string') {
                return '🌐';
            }
            
            const flags = {
                us: '🇺🇸', uk: '🇬🇧', ca: '🇨🇦', au: '🇦🇺',
                de: '🇩🇪', fr: '🇫🇷', jp: '🇯🇵', sg: '🇸🇬',
                br: '🇧🇷', nl: '🇳🇱'
            };
            return flags[countryCode.toLowerCase()] || '🌐';
        },
        
        /**
         * 绑定事件处理
         */
        bindEvents: function() {
            const modal = document.getElementById('proxyNetworkModal');
            if (!modal) return;
            
            // REFRESH 1 按钮
            const btnRefresh1 = modal.querySelector('#btnRefresh1');
            if (btnRefresh1) {
                btnRefresh1.addEventListener('click', () => {
                    this.handleRefresh();
                });
            }
            
            // CHECK MY IP按钮
            const btnCheckIP = modal.querySelector('#btnCheckIP');
            if (btnCheckIP) {
                btnCheckIP.addEventListener('click', () => {
                    this.handleCheckIP();
                });
            }
            
            // SYNC按钮
            const btnSync = modal.querySelector('#btnSync');
            if (btnSync) {
                btnSync.addEventListener('click', () => {
                    this.handleSync();
                });
            }
            
            // REFRESH 2按钮
            const btnRefresh2 = modal.querySelector('#btnRefresh2');
            if (btnRefresh2) {
                btnRefresh2.addEventListener('click', () => {
                    this.handleRefresh();
                });
            }
            
            // 连接代理按钮
            const btnConnects = modal.querySelectorAll('.btnConnectProxy');
            btnConnects.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const proxyIP = e.target.getAttribute('data-proxy-ip');
                    this.handleConnect(proxyIP);
                });
            });
        },
        
        /**
         * 处理检查IP（静默获取，不显示loading对话框）
         */
        handleCheckIP: async function() {
            console.log('🔍 正在检查IP...');
            try {
                await window.ProxyNetworkCore.checkCurrentIP();
                console.log('✅ IP检查完成');
            } catch (error) {
                console.error('❌ IP检查失败:', error);
            }
        },
        
        /**
         * 处理同步（静默刷新）
         */
        handleSync: async function() {
            console.log('🔄 正在同步...');
            try {
                await window.ProxyNetworkCore.refresh();
                console.log('✅ 同步完成');
            } catch (error) {
                console.error('❌ 同步失败:', error);
            }
        },
        
        /**
         * 处理刷新（静默刷新）
         */
        handleRefresh: async function() {
            console.log('🔄 正在刷新...');
            try {
                await window.ProxyNetworkCore.refresh();
                console.log('✅ 刷新完成');
            } catch (error) {
                console.error('❌ 刷新失败:', error);
            }
        },
        
        /**
         * 处理连接代理（显示提示）
         */
        handleConnect: async function(proxyIP) {
            console.log('🔗 正在连接代理:', proxyIP);
            
            try {
                const success = await window.ProxyNetworkCore.connectProxy(proxyIP);
                
                if (success) {
                    this.showToast('Connected successfully!', 'success');
                    console.log('✅ 代理连接成功');
                } else {
                    this.showToast('Connection failed', 'error');
                    console.error('❌ 代理连接失败');
                }
            } catch (error) {
                this.showToast('Connection error', 'error');
                console.error('❌ 代理连接错误:', error);
            }
        },
        
        /**
         * 处理断开连接（显示提示）
         */
        handleDisconnect: async function() {
            console.log('🔌 正在断开代理...');
            
            try {
                const success = await window.ProxyNetworkCore.disconnectProxy();
                
                if (success) {
                    this.showToast('Disconnected', 'info');
                    console.log('✅ 代理已断开');
                } else {
                    this.showToast('Error', 'error');
                    console.error('❌ 断开代理失败');
                }
            } catch (error) {
                this.showToast('Error', 'error');
                console.error('❌ 断开代理错误:', error);
            }
        },
        
        /**
         * 更新UI
         */
        updateUI: function(status) {
            if (!this.isModalOpen) {
                console.log('⚠️ 模态框未打开，跳过UI更新');
                return;
            }
            
            console.log('🔄 更新代理UI:', status);
            
            // 更新当前IP
            const ipElement = document.getElementById('proxyCurrentIP');
            if (ipElement) {
                const ipText = (status.currentIP && status.currentIP.ip) ? 
                    status.currentIP.ip : '';
                ipElement.textContent = ipText;
                console.log('📝 更新Current IP:', ipText);
            }
            
            // 更新位置
            const locationElement = document.getElementById('proxyLocation');
            if (locationElement) {
                const locationText = (status.currentIP && status.currentIP.country) ? 
                    status.currentIP.country : 'Unknown';
                locationElement.textContent = locationText;
                console.log('📝 更新Location:', locationText);
            }
            
            // 更新状态徽章
            const statusBadge = document.getElementById('proxyStatusBadge');
            if (statusBadge) {
                statusBadge.className = `badge ${status.isConnected ? 'bg-success' : 'bg-secondary'}`;
                statusBadge.textContent = status.isConnected ? 'Connected' : 'Disconnected';
            }
            
            // 更新代理列表
            const listContainer = document.getElementById('proxyListContainer');
            if (listContainer) {
                listContainer.innerHTML = this.renderProxyList(status.proxyList, status.currentProxy);
                // 重新绑定事件
                this.bindEvents();
            }
        },
        
        /**
         * 显示模态框
         */
        showModal: function() {
            try {
                this.createModal();
                
                const modal = document.getElementById('proxyNetworkModal');
                if (!modal) {
                    console.error('代理网络模态框未找到');
                    return;
                }
                
                // 尝试使用Bootstrap 5的方式
                if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                    const bsModal = new bootstrap.Modal(modal);
                    bsModal.show();
                    this.isModalOpen = true;
                    
                    // 模态框关闭时更新状态
                    modal.addEventListener('hidden.bs.modal', () => {
                        this.isModalOpen = false;
                    }, {once: true});
                }
                // 尝试使用jQuery Bootstrap的方式（Bootstrap 4/3）
                else if (typeof $ !== 'undefined' && $.fn.modal) {
                    $(modal).modal('show');
                    this.isModalOpen = true;
                    
                    // 模态框关闭时更新状态
                    $(modal).on('hidden.bs.modal', () => {
                        this.isModalOpen = false;
                    });
                }
                // 如果都不可用，手动显示
                else {
                    console.warn('⚠️ Bootstrap未加载，使用手动显示方式');
                    
                    // 确保模态框在DOM中
                    if (!document.body.contains(modal)) {
                        document.body.appendChild(modal);
                    }
                    
                    // 设置样式
                    modal.style.display = 'block';
                    modal.classList.add('show');
                    document.body.classList.add('modal-open');
                    document.body.style.overflow = 'hidden';
                    
                    // 添加背景遮罩
                    let backdrop = document.getElementById('proxyNetworkBackdrop');
                    if (!backdrop) {
                        backdrop = document.createElement('div');
                        backdrop.className = 'modal-backdrop fade';
                        backdrop.id = 'proxyNetworkBackdrop';
                        document.body.appendChild(backdrop);
                        
                        // 触发淡入动画
                        setTimeout(() => {
                            backdrop.classList.add('show');
                        }, 10);
                    }
                    
                    // 关闭按钮事件
                    const closeBtn = modal.querySelector('[data-bs-dismiss="modal"]');
                    if (closeBtn) {
                        closeBtn.onclick = (e) => {
                            e.preventDefault();
                            this.hideModal();
                        };
                    }
                    
                    // 点击背景关闭
                    backdrop.onclick = () => {
                        this.hideModal();
                    };
                    
                    // ESC键关闭
                    const escHandler = (e) => {
                        if (e.key === 'Escape') {
                            this.hideModal();
                            document.removeEventListener('keydown', escHandler);
                        }
                    };
                    document.addEventListener('keydown', escHandler);
                    
                    this.isModalOpen = true;
                    console.log('✅ 代理网络模态框已手动显示');
                }
                
                console.log('✅ 代理网络模态框已打开');
                
                // 延迟加载数据（只在用户打开时才获取）
                setTimeout(() => {
                    console.log('📡 开始加载代理数据（延迟加载）...');
                    
                    // 获取IP信息
                    if (window.ProxyNetworkCore) {
                        const status = window.ProxyNetworkCore.getStatus();
                        
                        // 只在数据为空时获取
                        if (!status.currentIP || !status.currentIP.ip) {
                            console.log('🔄 获取当前IP...');
                            this.handleCheckIP();
                        } else {
                            console.log('✅ 使用已缓存的IP:', status.currentIP.ip);
                        }
                        
                        // 只在代理列表为空时获取
                        if (!status.proxyList || status.proxyList.length === 0) {
                            console.log('🔄 获取代理列表...');
                            window.ProxyNetworkCore.loadProxyList();
                        } else {
                            console.log('✅ 使用已缓存的代理列表:', status.proxyList.length, '个代理');
                        }
                    }
                }, 100);
                
            } catch (error) {
                console.error('打开代理网络模态框失败:', error);
                // 使用SweetAlert2作为后备
                if (window.Swal) {
                    Swal.fire({
                        title: 'Proxy Network',
                        text: 'Failed to load modal, please refresh the page',
                        icon: 'error'
                    });
                }
            }
        },
        
        /**
         * 隐藏模态框
         */
        hideModal: function() {
            const modal = document.getElementById('proxyNetworkModal');
            const backdrop = document.getElementById('proxyNetworkBackdrop');
            
            if (modal) {
                // 淡出动画
                modal.classList.remove('show');
                if (backdrop) {
                    backdrop.classList.remove('show');
                }
                
                // 等待动画完成后移除
                setTimeout(() => {
                    modal.style.display = 'none';
                    document.body.classList.remove('modal-open');
                    document.body.style.overflow = '';
                    
                    // 移除背景遮罩
                    if (backdrop && backdrop.parentNode) {
                        backdrop.parentNode.removeChild(backdrop);
                    }
                    
                    // 可选：完全移除模态框
                    if (modal.parentNode) {
                        modal.parentNode.removeChild(modal);
                    }
                }, 150); // 与CSS transition时间匹配
                
                this.isModalOpen = false;
                console.log('✅ 代理网络模态框已关闭');
            }
        },
        
        /**
         * 显示加载提示
         */
        showLoading: function(message = 'Loading...') {
            if (window.Swal) {
                Swal.fire({
                    title: message,
                    allowOutsideClick: false,
                    didOpen: () => {
                        Swal.showLoading();
                    }
                });
            }
        },
        
        /**
         * 隐藏加载提示
         */
        hideLoading: function() {
            if (window.Swal) {
                Swal.close();
            }
        },
        
        /**
         * 显示提示消息
         */
        showToast: function(message, type = 'info') {
            if (window.toastr) {
                toastr[type](message);
            } else if (window.Swal) {
                Swal.fire({
                    icon: type,
                    title: message,
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            }
        }
    };

    // 模块加载完成
    console.log("✅ 代理网络UI模块已加载");
})();

