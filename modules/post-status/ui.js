/**
 * Post Status Module - UI Components
 * Post Status功能的UI界面组件
 */

class PostStatusUI {
    constructor() {
        this.modal = null;
        this.dropzone = null;
        this.files = [];
        this.currentLanguage = getCurrentLanguage();
        this.isInitialized = false;
        this.wppBridge = null;
        this.bridgeReady = false;
        this.isSending = false;
        // 注意: statusMessagesManager 在 MAIN world 中，content script 无法直接访问
        // 状态数据通过 WPPBridgeClient 获取
    }

    /**
     * 初始化UI组件
     */
    async init() {
        if (this.isInitialized) return;

        this.createModal();
        this.setupEventListeners();

        // 获取 WPP Bridge Client
        this.wppBridge = window.WPPBridgeClient;
        if (!this.wppBridge) {
            console.warn('[PostStatus] WPP Bridge Client 未找到，将在发送时重试');
        }

        // 尝试初始化桥接（静默）
        this.ensureBridgeReady().catch(error => {
            console.warn('[PostStatus] 桥接预初始化失败（将在发送时重试）:', error.message);
        });

        // 注意: StatusMessagesManager 在 MAIN world 中，content script 无法直接访问
        // 状态数据通过 WPPBridgeClient 获取

        this.isInitialized = true;
    }

    /**
     * 更新状态统计信息
     * 注意: 由于上下文隔离，这里通过 WPPBridgeClient 获取数据
     */
    async updateStatusStatistics() {
        try {
            if (!window.WPPBridgeClient) {
                console.log('[PostStatus] WPPBridgeClient 未就绪，跳过状态统计');
                return;
            }

            // 通过桥接获取状态数据
            const statusData = await window.WPPBridgeClient.getStatusV2();
            
            if (statusData) {
                console.log('[PostStatus] 📊 状态统计:', statusData);

                // 触发自定义事件，通知其他模块
                window.dispatchEvent(new CustomEvent('statusStatisticsUpdated', {
                    detail: {
                        total: statusData.totalCount || 0,
                        viewersCount: statusData.readCount || 0
                    }
                }));
            }
        } catch (error) {
            console.error('[PostStatus] 更新状态统计失败:', error);
        }
    }

    /**
     * 获取我的状态消息列表
     * 注意: 由于上下文隔离，返回空数组，实际数据通过 WPPBridgeClient 获取
     */
    getMyStatusMessages() {
        console.warn('[PostStatus] getMyStatusMessages 已弃用，请使用 WPPBridgeClient');
        return [];
    }

    /**
     * 确保桥接已就绪
     */
    async ensureBridgeReady() {
        // 如果已经就绪，直接返回
        if (this.bridgeReady) {
            console.log('[PostStatus] 桥接已就绪');
            return true;
        }

        console.log('[PostStatus] 🔄 初始化 WPP Bridge...');

        // 获取 WPP Bridge Client
        if (!this.wppBridge) {
            this.wppBridge = window.WPPBridgeClient;
            if (!this.wppBridge) {
                throw new Error('WPP Bridge Client 不可用');
            }
        }

        // 初始化桥接
        if (!this.wppBridge.isReady) {
            console.log('[PostStatus] 正在初始化桥接...');
            await this.wppBridge.init();
        }

        // 检查 WPP 是否可用
        console.log('[PostStatus] 检查 WPP 状态...');
        const wppStatus = await this.wppBridge.checkWPP();
        
        if (!wppStatus.exists) {
            throw new Error('WPP 不存在。请确保 WA-JS 已加载。');
        }

        console.log('[PostStatus] ✅ WPP 状态:', wppStatus);
        this.bridgeReady = true;
        return true;
    }

    /**
     * 创建模态框
     */
    createModal() {
        const modalHTML = this.generateModalHTML();
        
        // 使用Alertify创建模态框
        if (typeof alertify !== 'undefined') {
            alertify.dialog('postStatusModal', function() {
                return {
                    main: function(content) {
                        this.setContent(content);
                    },
                    setup: function() {
                        return {
                            buttons: [
                                {
                                    text: getPostStatusText('enviar'),
                                    key: 13, // Enter key
                                    className: 'ajs-button ajs-ok post-status-btn-primary',
                                    action: 'send'
                                },
                                {
                                    text: getPostStatusText('fechar'),
                                    key: 27, // Escape key  
                                    className: 'ajs-button ajs-cancel post-status-btn-secondary',
                                    action: 'close'
                                }
                            ],
                            options: {
                                title: getPostStatusText('postarstatustitulo'),
                                resizable: false,
                                maximizable: false,
                                modal: true,  // 启用模态遮罩层
                                movable: true,
                                closable: true,
                                transition: 'fade',
                                width: 'min(85vw, 1000px)',
                                maxWidth: '90vw',
                                padding: false  // 移除默认padding
                            }
                        };
                    },
                    callback: (closeEvent) => {
                        if (closeEvent.index === 0) { // Send button
                            this.handleSend(closeEvent);
                        } else { // Close button
                            this.handleClose();
                        }
                    }
                };
            }, true, 'confirm');
        }
    }

    /**
     * 生成模态框HTML - 使用新版WhatsAppNew样式
     */
    generateModalHTML() {
        const currentLang = getCurrentLanguage();
        
        return `
            <div class="post-status-new-container">
                ${this.generateStatsCards()}
                
                ${this.generateTabsSection()}
                
                <div class="tab-content">
                    <div class="tab-pane active show" id="enviar_agora" role="tabpanel">
                        <!-- Tipo de Status: Imagem/Vídeo ou Texto -->
                        <div style="margin: 15px 15px 10px 15px; display: flex; gap: 10px;">
                            <button type="button" class="btn btn-primary flex-1" id="btn-media-type" style="flex: 1; padding: 15px; font-size: 1rem; font-weight: 600;">
                                <i class="mdi mdi-image-outline mr-2" style="font-size: 1.3rem;"></i> ${getPostStatusText('postarstatusmsg1') || 'Imagem/Vídeo'}
                            </button>
                            <button type="button" class="btn btn-outline-secondary flex-1" id="btn-text-type" style="flex: 1; padding: 15px; font-size: 1rem; font-weight: 600;">
                                <i class="mdi mdi-text mr-2" style="font-size: 1.3rem;"></i> ${getPostStatusText('textodostatus') || 'Texto'}
                            </button>
                        </div>
                        
                        <div style="display: flex; gap: 15px; flex-wrap: wrap; margin-bottom: 10px;">
                            ${this.generateScheduleCard()}
                            ${this.generateMentionCard()}
                        </div>
                        
                        <!-- Área de Mídia (inicialmente visível) -->
                        <div id="media-upload-area">
                            ${this.generateMediaUploadCard()}
                        </div>
                        
                        <!-- Área de Texto (inicialmente oculta) -->
                        <div id="text-input-area" style="display: none;">
                            ${this.generateTextInputCard()}
                        </div>
                    </div>
                    
                    <div class="tab-pane fade" id="agendados" role="tabpanel">
                        ${this.generateScheduledStatusTable()}
                    </div>
                    
                    <div class="tab-pane fade" id="rankings" role="tabpanel">
                        ${this.generateRankingsContent()}
                    </div>
                    
                    <div class="tab-pane fade" id="atividades" role="tabpanel">
                        ${this.generateAtividadesContent()}
                    </div>
                    
                    <div class="tab-pane fade" id="analytics" role="tabpanel">
                        ${this.generateAnalyticsContent()}
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 生成定时发送卡片 - 参考 WhatsAppNew 的设计，添加重复发送功能
     */
    generateScheduleCard() {
        return `
            <div class="card" style="flex: 1; min-width: 300px; margin: 15px 0 0 15px;">
                <div class="card-body" style="padding: 0.55rem;">
                    <div class="custom-control custom-switch mt-1 cardprog">
                        <input type="checkbox" class="custom-control-input" id="settings-checkmsgprog" name="settings-checkmsgprog">
                        <label class="custom-control-label font-weight-normal" style="cursor:pointer" for="settings-checkmsgprog">
                            ${getPostStatusText('agendarenviostatus') || 'Agendar envio do status'}
                        </label>
                        <div class="badge badge-success ml-2" style="background-color:#06d755">
                            ${getPostStatusText('novomsg1') || 'New!'}
                        </div>
                        <a href="#" id="infoprogramada" class="mdi mdi-information-outline" data-container="body" data-toggle="popover" data-placement="top" data-content="${getPostStatusText('configureunicoorecorrente') || 'Configure envio único ou recorrente'}"></a>
                    </div>
                    <div class="mt-1 dataprogramada" style="display: none;">
                        <input type="text" id="multiple-datepicker" class="form-control flatpickr-input" placeholder="${getPostStatusText('selecionedata') || '18 Novembro 2025 - 21:13'}" readonly="readonly">
                        
                        <!-- Opções de repetição -->
                        <div class="mt-3" style="display: flex; gap: 10px;">
                            <button type="button" class="btn btn-outline-primary flex-1" id="btn-unico" style="flex: 1;">
                                <i class="mdi mdi-calendar-check"></i> ${getPostStatusText('unico') || 'Único'}
                            </button>
                            <button type="button" class="btn btn-primary flex-1" id="btn-repetir" style="flex: 1;">
                                <i class="mdi mdi-sync"></i> ${getPostStatusText('repetir') || 'Repetir'}
                            </button>
                        </div>
                        
                        <!-- Configurações de repetição (hidden by default) -->
                        <div id="repeat-settings" style="display: none; margin-top: 15px;">
                            <div style="display: flex; gap: 8px; margin-bottom: 10px;">
                                <button type="button" class="btn btn-sm btn-primary repeat-interval" data-interval="minutes">
                                    <i class="mdi mdi-clock-outline"></i> ${getPostStatusText('minutos') || 'Minutos'}
                                </button>
                                <button type="button" class="btn btn-sm btn-outline-secondary repeat-interval" data-interval="hours">
                                    <i class="mdi mdi-clock-outline"></i> ${getPostStatusText('horas') || 'Horas'}
                                </button>
                                <button type="button" class="btn btn-sm btn-outline-secondary repeat-interval" data-interval="daily">
                                    <i class="mdi mdi-calendar"></i> ${getPostStatusText('diario') || 'Diário'}
                                </button>
                                <button type="button" class="btn btn-sm btn-outline-secondary repeat-interval" data-interval="weekly">
                                    <i class="mdi mdi-calendar-week"></i> ${getPostStatusText('semanal') || 'Semanal'}
                                </button>
                                <button type="button" class="btn btn-sm btn-outline-secondary repeat-interval" data-interval="monthly">
                                    <i class="mdi mdi-calendar-month"></i> ${getPostStatusText('mensal') || 'Mensal'}
                                </button>
                            </div>
                            
                            <div class="form-group" style="margin-bottom: 10px;">
                                <label style="font-size: 0.8rem; margin-bottom: 5px;">
                                    <i class="mdi mdi-sync"></i> ${getPostStatusText('repetiracada') || 'Repetir a cada'}
                                </label>
                                <div style="display: flex; align-items: center; gap: 10px;">
                                    <input type="number" class="form-control" id="repeat-every" value="30" min="1" style="height: 35px; width: 100px;">
                                    <small class="text-muted" id="repeat-unit" style="white-space: nowrap;">${getPostStatusText('minutos') || 'Minutos'}</small>
                                </div>
                            </div>
                            
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 生成头部区域（渐变背景）- 已禁用
     */
    // generateHeaderSection() {
    //     return ``;
    // }

    /**
     * 生成标签页导航 - 完整五页面版本
     */
    generateTabsSection() {
        return `
            <div class="post-status-tabs-container">
                <div class="post-status-tabs">
                    <button class="post-status-tab active" data-tab="enviar-agora">
                        <i class="mdi mdi-send-outline"></i>
                        <span>${getPostStatusText('enviaragora') || 'Enviar Agora'}</span>
                    </button>
                    <button class="post-status-tab" data-tab="agendamentos">
                        <i class="mdi mdi-calendar-clock"></i>
                        <span>${getPostStatusText('agendamentos') || 'Agendamentos'}</span>
                        <span class="post-status-tab-badge">PRO</span>
                    </button>
                    <button class="post-status-tab" data-tab="rankings">
                        <i class="mdi mdi-trophy-outline"></i>
                        <span>${getPostStatusText('rankings') || 'Rankings'}</span>
                    </button>
                    <button class="post-status-tab" data-tab="atividades">
                        <i class="mdi mdi-history"></i>
                        <span>${getPostStatusText('atividades') || 'Atividades'}</span>
                    </button>
                    <button class="post-status-tab" data-tab="analytics">
                        <i class="mdi mdi-chart-areaspline"></i>
                        <span>${getPostStatusText('analytics') || 'Analytics'}</span>
                        <span class="post-status-tab-badge">PRO</span>
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * 生成统计卡片 - 参考 WhatsAppNew Dashboard
     */
    generateStatsCards() {
        // 从 localStorage 获取统计数据
        const stats = this.getStatusStats();
        
        return `
            <div class="post-status-stats-row">
                <!-- TOTAL ENVIADOS -->
                <div class="post-status-stat-card">
                    <div class="post-status-stat-content">
                        <div class="post-status-stat-icon primary">
                            <i class="mdi mdi-check-circle"></i>
                        </div>
                        <div class="post-status-stat-details">
                            <div class="post-status-stat-label">${getPostStatusText('totalenviados') || 'TOTAL ENVIADOS'}</div>
                            <div class="post-status-stat-value">${stats.totalSent}</div>
                            <div class="post-status-stat-sub">
                                <i class="mdi mdi-calendar"></i>
                                <span>${stats.sentThisWeek} ${getPostStatusText('estasemana') || 'esta semana'}</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- TOTAL AGENDADOS -->
                <div class="post-status-stat-card">
                    <div class="post-status-stat-content">
                        <div class="post-status-stat-icon info">
                            <i class="mdi mdi-clock-outline"></i>
                        </div>
                        <div class="post-status-stat-details">
                            <div class="post-status-stat-label">${getPostStatusText('totalagendados') || 'TOTAL AGENDADOS'}</div>
                            <div class="post-status-stat-value">${stats.totalScheduled}</div>
                            <div class="post-status-stat-sub">
                                <i class="mdi mdi-calendar-clock"></i>
                                <span>${stats.pendingScheduled} ${getPostStatusText('pendentes') || 'pendentes'}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 生成Rankings内容 - 优化版双栏布局
     */
    generateRankingsContent() {
        return `
            <div class="card">
                <div class="card-body" style="padding: 15px;">
                    <!-- 使用新的双栏排行榜组件 -->
                    <div id="status-rankings-dual-container" class="rankings-wrapper">
                        <div class="rankings-dual-container">
                            <div class="rankings-panel">
                                <div class="rankings-loading-compact">
                                    <div class="loading-spinner-sm"></div>
                                    <span>${getPostStatusText('loadingRankings') || '加载中...'}</span>
                                </div>
                            </div>
                            <div class="rankings-panel">
                                <div class="rankings-loading-compact">
                                    <div class="loading-spinner-sm"></div>
                                    <span>${getPostStatusText('loadingRankings') || '加载中...'}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="alert alert-info mt-3" role="alert" style="margin: 15px 15px 0; border-radius: 10px; background: linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 100%); border: 1px solid #7dd3fc;">
                        <i class="mdi mdi-information-outline mr-2" style="color: #0284c7;"></i>
                        <span style="color: #0369a1; font-size: 13px;">
                            ${getPostStatusText('rankingsinfo') || '排行榜基于您的状态互动数据自动更新。'}
                        </span>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 生成活动内容 - 两栏布局：左边浏览记录，右边互动/评论
     */
    generateAtividadesContent() {
        return `
            <div class="row">
                <!-- 左边：最近浏览 -->
                <div class="col-md-6">
                    <div class="card border" style="height: 100%;">
                        <div class="card-body" style="padding: 15px;">
                            <div class="d-flex justify-content-between align-items-center mb-3">
                                <h6 class="card-subtitle mb-0 text-muted">
                                    <i class="mdi mdi-eye-outline" style="color: #7c3aed;"></i> 
                                    ${getPostStatusText('recentViews') || 'Visualizações Recentes'}
                                </h6>
                                <small class="text-muted" id="views-count-label">
                                    ${getPostStatusText('lastViews') || 'Últimas 10 visualizações'}
                                </small>
                            </div>
                            
                            <div id="recent-views-list" class="activity-list-container" style="max-height: 400px; overflow-y: auto;">
                                <div class="text-center text-muted" style="padding: 40px 0;">
                                    <i class="mdi mdi-loading mdi-spin" style="font-size: 2rem;"></i>
                                    <p style="margin-top: 10px;">${getPostStatusText('loadingViewers') || 'Loading...'}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- 右边：最近互动/评论 -->
                <div class="col-md-6">
                    <div class="card border" style="height: 100%;">
                        <div class="card-body" style="padding: 15px;">
                            <div class="d-flex justify-content-between align-items-center mb-3">
                                <h6 class="card-subtitle mb-0 text-muted">
                                    <i class="mdi mdi-message-reply-text-outline" style="color: #7c3aed;"></i> 
                                    ${getPostStatusText('recentInteractions') || 'Interações Recentes'}
                                </h6>
                                <small class="text-muted" id="interactions-count-label">
                                    ${getPostStatusText('lastInteractions') || 'Últimas 10 respostas'}
                                </small>
                            </div>
                            
                            <div id="recent-interactions-list" class="activity-list-container" style="max-height: 400px; overflow-y: auto;">
                                <div class="text-center text-muted" style="padding: 40px 0;">
                                    <i class="mdi mdi-loading mdi-spin" style="font-size: 2rem;"></i>
                                    <p style="margin-top: 10px;">${getPostStatusText('loadingReplies') || 'Loading...'}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- 清除按钮 -->
            <div class="text-end mt-3">
                <button class="btn btn-sm btn-outline-secondary" id="clear-activities-btn">
                    <i class="mdi mdi-delete-outline"></i> ${getPostStatusText('excluir') || 'Limpar'}
                </button>
            </div>
        `;
    }

    /**
     * 生成Analytics内容 - 复刻 WhatsAppNew 设计
     */
    generateAnalyticsContent() {
        return `
            <div class="analytics-container-new">
                <!-- 时间范围选择器 - 复刻 WhatsAppNew -->
                <div class="analytics-period-compact">
                    <button class="period-btn-compact active" data-period="7">
                        <i class="mdi mdi-calendar-week"></i>
                        <span>${getPostStatusText('7dias') || '7 dias'}</span>
                    </button>
                    <button class="period-btn-compact" data-period="15">
                        <i class="mdi mdi-calendar-range"></i>
                        <span>15 ${getPostStatusText('dias') || 'dias'}</span>
                    </button>
                    <button class="period-btn-compact" data-period="30">
                        <i class="mdi mdi-calendar-month"></i>
                        <span>${getPostStatusText('30dias') || '30 dias'}</span>
                    </button>
                    <button class="period-btn-compact" data-period="90">
                        <i class="mdi mdi-calendar-multiple"></i>
                        <span>90 ${getPostStatusText('dias') || 'dias'}</span>
                    </button>
                    <button class="period-btn-compact" data-period="180">
                        <i class="mdi mdi-calendar-today"></i>
                        <span>6 ${getPostStatusText('meses') || 'meses'}</span>
                    </button>
                </div>

                <!-- 子导航标签 - 复刻 WhatsAppNew -->
                <div class="analytics-subnav">
                    <button class="analytics-subnav-btn active" data-view="visualizacoes">
                        <i class="mdi mdi-eye-outline"></i>
                        <span>${getPostStatusText('visualizacoes') || 'Visualizações'}</span>
                    </button>
                    <button class="analytics-subnav-btn" data-view="engajamento">
                        <i class="mdi mdi-message-reply-text"></i>
                        <span>${getPostStatusText('engajamento') || 'Engajamento'}</span>
                    </button>
                    <button class="analytics-subnav-btn" data-view="tipos">
                        <i class="mdi mdi-shape"></i>
                        <span>${getPostStatusText('tipos') || 'Tipos'}</span>
                    </button>
                    <button class="analytics-subnav-btn" data-view="horarios">
                        <i class="mdi mdi-clock-outline"></i>
                        <span>${getPostStatusText('horarios') || 'Horários'}</span>
                    </button>
                    <button class="analytics-subnav-btn" data-view="conversao">
                        <i class="mdi mdi-percent"></i>
                        <span>${getPostStatusText('conversao') || 'Conversão'}</span>
                    </button>
                    <button class="analytics-subnav-btn" data-view="performance">
                        <i class="mdi mdi-chart-bar"></i>
                        <span>${getPostStatusText('performance') || 'Performance'}</span>
                    </button>
                </div>

                <!-- VIEW: 可视化 -->
                <div class="analytics-view active" data-view-content="visualizacoes">
                    <div class="chart-card-compact">
                        <div class="chart-header-compact">
                            <div class="chart-title-compact">
                                <i class="mdi mdi-eye-outline"></i>
                                <span>${getPostStatusText('visualizacoesPorDia') || 'Visualizações por dia'}</span>
                            </div>
                            <div class="chart-badges-compact">
                                <span class="badge-compact badge-primary">
                                    <strong id="badge-total-views">0</strong>
                                    <span>${getPostStatusText('total') || 'total'}</span>
                                </span>
                                <span class="badge-compact badge-success">
                                    <strong id="badge-avg-views">0</strong>
                                    <span>${getPostStatusText('mediaDia') || 'média/dia'}</span>
                                </span>
                                <span class="badge-compact badge-info">
                                    <strong id="badge-peak-views">0</strong>
                                    <span>${getPostStatusText('pico') || 'pico'}</span>
                                </span>
                            </div>
                        </div>
                        <div id="chart-views-compact" class="chart-body-compact">
                            <div class="chart-loading">
                                <i class="mdi mdi-loading mdi-spin"></i>
                                <p>${getPostStatusText('carregando') || 'Carregando...'}</p>
                            </div>
                        </div>
                        <div class="chart-info-compact">
                            <i class="mdi mdi-information-outline"></i>
                            <span>${getPostStatusText('chartViewsInfo') || 'Mostra quantas pessoas visualizaram seus status a cada dia. Valores mais altos indicam maior alcance.'}</span>
                        </div>
                    </div>
                </div>

                <!-- VIEW: 互动 -->
                <div class="analytics-view" data-view-content="engajamento" style="display: none;">
                    <div class="chart-card-compact">
                        <div class="chart-header-compact">
                            <div class="chart-title-compact">
                                <i class="mdi mdi-message-reply-text"></i>
                                <span>${getPostStatusText('interacoesPorDia') || 'Interações por dia'}</span>
                            </div>
                            <div class="chart-badges-compact">
                                <span class="badge-compact badge-primary">
                                    <strong id="badge-total-engagement">0</strong>
                                    <span>${getPostStatusText('respostas') || 'respostas'}</span>
                                </span>
                                <span class="badge-compact badge-warning">
                                    <strong id="badge-engagement-rate">0%</strong>
                                    <span>${getPostStatusText('taxa') || 'taxa'}</span>
                                </span>
                            </div>
                        </div>
                        <div id="chart-engagement-compact" class="chart-body-compact">
                            <div class="chart-loading">
                                <i class="mdi mdi-loading mdi-spin"></i>
                                <p>${getPostStatusText('carregando') || 'Carregando...'}</p>
                            </div>
                        </div>
                        <div class="chart-info-compact">
                            <i class="mdi mdi-information-outline"></i>
                            <span>${getPostStatusText('chartEngagementInfo') || 'Mostra quantas respostas seus status receberam. Taxa de engajamento = respostas / visualizações.'}</span>
                        </div>
                    </div>
                </div>

                <!-- VIEW: 类型 -->
                <div class="analytics-view" data-view-content="tipos" style="display: none;">
                    <div class="chart-card-compact">
                        <div class="chart-header-compact">
                            <div class="chart-title-compact">
                                <i class="mdi mdi-shape"></i>
                                <span>${getPostStatusText('tiposDeStatus') || 'Tipos de Status'}</span>
                            </div>
                        </div>
                        <div id="chart-types-compact" class="chart-body-compact">
                            <div class="chart-loading">
                                <i class="mdi mdi-loading mdi-spin"></i>
                                <p>${getPostStatusText('carregando') || 'Carregando...'}</p>
                            </div>
                        </div>
                        <div class="chart-info-compact">
                            <i class="mdi mdi-information-outline"></i>
                            <span>${getPostStatusText('chartTypesInfo') || 'Distribuição dos tipos de status enviados: imagem, vídeo, texto, etc.'}</span>
                        </div>
                    </div>
                </div>

                <!-- VIEW: 时间 -->
                <div class="analytics-view" data-view-content="horarios" style="display: none;">
                    <div class="chart-card-compact">
                        <div class="chart-header-compact">
                            <div class="chart-title-compact">
                                <i class="mdi mdi-clock-outline"></i>
                                <span>${getPostStatusText('melhoresHorarios') || 'Melhores Horários'}</span>
                            </div>
                        </div>
                        <div id="chart-hours-compact" class="chart-body-compact">
                            <div class="chart-loading">
                                <i class="mdi mdi-loading mdi-spin"></i>
                                <p>${getPostStatusText('carregando') || 'Carregando...'}</p>
                            </div>
                        </div>
                        <div class="chart-info-compact">
                            <i class="mdi mdi-information-outline"></i>
                            <span>${getPostStatusText('chartHoursInfo') || 'Horários com mais visualizações. Poste nesses horários para maior alcance.'}</span>
                        </div>
                    </div>
                </div>

                <!-- VIEW: 转化 -->
                <div class="analytics-view" data-view-content="conversao" style="display: none;">
                    <div class="chart-card-compact">
                        <div class="chart-header-compact">
                            <div class="chart-title-compact">
                                <i class="mdi mdi-percent"></i>
                                <span>${getPostStatusText('taxaDeConversao') || 'Taxa de Conversão'}</span>
                            </div>
                            <div class="chart-badges-compact">
                                <span class="badge-compact badge-success">
                                    <strong id="badge-conversion-rate">0%</strong>
                                    <span>${getPostStatusText('conversao') || 'conversão'}</span>
                                </span>
                            </div>
                        </div>
                        <div id="chart-conversion-compact" class="chart-body-compact">
                            <div class="chart-loading">
                                <i class="mdi mdi-loading mdi-spin"></i>
                                <p>${getPostStatusText('carregando') || 'Carregando...'}</p>
                            </div>
                        </div>
                        <div class="chart-info-compact">
                            <i class="mdi mdi-information-outline"></i>
                            <span>${getPostStatusText('chartConversionInfo') || 'Porcentagem de visualizadores que interagiram com seus status.'}</span>
                        </div>
                    </div>
                </div>

                <!-- VIEW: 性能 -->
                <div class="analytics-view" data-view-content="performance" style="display: none;">
                    <div class="chart-card-compact">
                        <div class="chart-header-compact">
                            <div class="chart-title-compact">
                                <i class="mdi mdi-chart-bar"></i>
                                <span>${getPostStatusText('performanceGeral') || 'Performance Geral'}</span>
                            </div>
                        </div>
                        <div id="chart-performance-compact" class="chart-body-compact">
                            <div class="chart-loading">
                                <i class="mdi mdi-loading mdi-spin"></i>
                                <p>${getPostStatusText('carregando') || 'Carregando...'}</p>
                            </div>
                        </div>
                        <div class="chart-info-compact">
                            <i class="mdi mdi-information-outline"></i>
                            <span>${getPostStatusText('chartPerformanceInfo') || 'Comparação entre status enviados e visualizações recebidas.'}</span>
                        </div>
                    </div>
                </div>

                <!-- 导出功能 -->
                <div class="analytics-export-section">
                    <div class="export-buttons-compact">
                        <button class="export-btn-compact" id="export-json-btn">
                            <i class="mdi mdi-code-json"></i>
                            <span>${getPostStatusText('exportJSON') || 'Exportar JSON'}</span>
                        </button>
                        <button class="export-btn-compact" id="export-csv-btn">
                            <i class="mdi mdi-file-excel"></i>
                            <span>${getPostStatusText('exportCSV') || 'Exportar CSV'}</span>
                        </button>
                        <button class="export-btn-compact" id="refresh-analytics-btn">
                            <i class="mdi mdi-refresh"></i>
                            <span>${getPostStatusText('refresh') || 'Atualizar'}</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
    
    /**
     * 初始化 Analytics 组件 - 复刻 WhatsAppNew 设计
     */
    initAnalyticsComponents() {
        // 防止重复初始化
        if (this._analyticsInitialized) {
            console.log('[PostStatus] Analytics 组件已初始化，跳过重复加载');
            return;
        }
        
        console.log('[PostStatus] 初始化 Analytics 组件（新设计）...');
        this._analyticsInitialized = true;
        
        // 初始化时间范围选择器
        this._initPeriodButtons();
        
        // 初始化子导航标签
        this._initSubnavButtons();
        
        // 绑定导出按钮事件
        this.bindExportEvents();
        
        // 加载默认数据（7天，可视化视图）
        this._loadAnalyticsData(7);
    }
    
    /**
     * 初始化时间范围选择器
     */
    _initPeriodButtons() {
        const periodButtons = document.querySelectorAll('.period-btn-compact');
        periodButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                // 移除所有活动状态
                periodButtons.forEach(b => b.classList.remove('active'));
                // 添加当前活动状态
                btn.classList.add('active');
                // 获取时间范围并加载数据
                const period = parseInt(btn.getAttribute('data-period'));
                this._loadAnalyticsData(period);
            });
        });
    }
    
    /**
     * 初始化子导航标签
     */
    _initSubnavButtons() {
        const subnavButtons = document.querySelectorAll('.analytics-subnav-btn');
        subnavButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                // 移除所有活动状态
                subnavButtons.forEach(b => b.classList.remove('active'));
                // 添加当前活动状态
                btn.classList.add('active');
                
                // 获取视图类型
                const viewType = btn.getAttribute('data-view');
                
                // 切换视图
                const views = document.querySelectorAll('.analytics-view');
                views.forEach(view => {
                    if (view.getAttribute('data-view-content') === viewType) {
                        view.classList.add('active');
                        view.style.display = 'block';
                    } else {
                        view.classList.remove('active');
                        view.style.display = 'none';
                    }
                });
                
                // 加载对应视图的数据
                const activePeriodBtn = document.querySelector('.period-btn-compact.active');
                const period = activePeriodBtn ? parseInt(activePeriodBtn.getAttribute('data-period')) : 7;
                this._renderAnalyticsView(viewType, period);
            });
        });
    }
    
    /**
     * 加载 Analytics 数据
     */
    async _loadAnalyticsData(period = 7) {
        console.log('[PostStatus] 📊 加载 Analytics 数据，周期:', period, '天');
        
        // 获取当前活动的视图
        const activeSubnav = document.querySelector('.analytics-subnav-btn.active');
        const viewType = activeSubnav ? activeSubnav.getAttribute('data-view') : 'visualizacoes';
        
        // 渲染对应视图
        await this._renderAnalyticsView(viewType, period);
    }
    
    /**
     * 渲染 Analytics 视图
     */
    async _renderAnalyticsView(viewType, period) {
        console.log('[PostStatus] 渲染视图:', viewType, '周期:', period);
        
        try {
            // 获取数据
            const data = await this._fetchAnalyticsData(period);
            
            switch (viewType) {
                case 'visualizacoes':
                    await this._renderViewsChart(data, period);
                    break;
                case 'engajamento':
                    await this._renderEngagementChart(data, period);
                    break;
                case 'tipos':
                    await this._renderTypesChart(data);
                    break;
                case 'horarios':
                    await this._renderHoursChart(data);
                    break;
                case 'conversao':
                    await this._renderConversionChart(data, period);
                    break;
                case 'performance':
                    await this._renderPerformanceChart(data, period);
                    break;
            }
        } catch (error) {
            console.error('[PostStatus] 渲染视图失败:', error);
        }
    }
    
    /**
     * 获取 Analytics 数据 - 优化版本
     * 通过消息传递从 MAIN world 的 postStatusDB 获取数据
     */
    async _fetchAnalyticsData(period) {
        try {
            console.log('[PostStatus] 📊 获取 Analytics 数据，周期:', period, '天');
            
            // 通过消息传递从 MAIN world 获取数据
            const data = await this._fetchAnalyticsDataViaBridge(period);
            
            if (data && (data.views > 0 || data.replies > 0 || data.rawViews?.length > 0)) {
                console.log('[PostStatus] ✅ 通过桥接获取数据成功:', {
                    views: data.views,
                    replies: data.replies
                });
                return data;
            }
            
            console.log('[PostStatus] ⚠️ 桥接返回空数据，尝试本地数据源...');
            
            // 备用：尝试直接访问 postStatusDB（如果在同一 world）
            if (window.postStatusDB) {
                return await this._fetchAnalyticsDataLocal(period);
            }
            
            console.log('[PostStatus] ⚠️ 没有可用的数据源');
            return this._getEmptyAnalyticsData();
            
        } catch (error) {
            console.error('[PostStatus] ❌ 获取数据失败:', error);
            return this._getEmptyAnalyticsData();
        }
    }
    
    /**
     * 通过桥接从 MAIN world 获取 Analytics 数据
     */
    async _fetchAnalyticsDataViaBridge(period) {
        return new Promise((resolve) => {
            const requestId = 'analytics_' + Date.now();
            const timeout = 5000; // 5秒超时
            
            const handleResponse = (event) => {
                if (event.source !== window) return;
                if (!event.data || event.data.source !== 'whatsup-main') return;
                if (event.data.requestId !== requestId) return;
                
                window.removeEventListener('message', handleResponse);
                clearTimeout(timeoutId);
                
                if (event.data.response?.success) {
                    console.log('[PostStatus] ✅ 桥接响应成功');
                    resolve(event.data.response.data);
                } else {
                    console.warn('[PostStatus] ⚠️ 桥接响应失败:', event.data.response?.error);
                    resolve(this._getEmptyAnalyticsData());
                }
            };
            
            window.addEventListener('message', handleResponse);
            
            // 设置超时
            const timeoutId = setTimeout(() => {
                window.removeEventListener('message', handleResponse);
                console.warn('[PostStatus] ⚠️ 桥接请求超时');
                resolve(this._getEmptyAnalyticsData());
            }, timeout);
            
            // 发送请求到 MAIN world
            console.log('[PostStatus] 📤 发送桥接请求...');
            window.postMessage({
                source: 'whatsup-isolated',
                action: 'GET_ANALYTICS_DATA',
                requestId: requestId,
                payload: { period: period }
            }, '*');
        });
    }
    
    /**
     * 本地获取 Analytics 数据（备用方案）
     */
    async _fetchAnalyticsDataLocal(period) {
        const now = Date.now();
        const periodMs = period * 24 * 60 * 60 * 1000;
        const startTime = now - periodMs;
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayTimestamp = today.getTime();
        
        try {
            await window.postStatusDB.ensureReady();
            
            const allViews = await window.postStatusDB.getAllStatusViews('all');
            const filteredViews = allViews.filter(v => {
                const ts = v.extra?.timestamp || v.timestamp || 0;
                return ts >= startTime;
            });
            
            const allEngagements = await window.postStatusDB.getAllEngagements(null, 10000, 0);
            const filteredEngagement = (allEngagements.data || []).filter(e => {
                const ts = e.timestamp || 0;
                return ts >= startTime && e.type === 'reply';
            });
            
            const todayViews = allViews.filter(v => {
                const ts = v.extra?.timestamp || v.timestamp || 0;
                return ts >= todayTimestamp;
            }).length;
            
            const todayReplies = (allEngagements.data || []).filter(e => {
                const ts = e.timestamp || 0;
                return ts >= todayTimestamp && e.type === 'reply';
            }).length;
            
            const dailyData = this._calculateDailyData(filteredViews, period);
            const hourlyData = this._calculateHourlyData(filteredViews);
            
            const scheduledStatuses = await window.postStatusDB.getAllStatuses(null, 1000, 0);
            const completedStatuses = (scheduledStatuses.data || []).filter(s => 
                s.status === 'completed' && s.lastExecutionTime >= startTime
            );
            const typeData = this._calculateTypeDataFromStatuses(completedStatuses);
            
            const totalViews = filteredViews.length;
            const totalReplies = filteredEngagement.length;
            const engagementRate = totalViews > 0 ? (totalReplies / totalViews * 100) : 0;
            
            return {
                views: totalViews,
                viewsToday: todayViews,
                viewsThisWeek: filteredViews.length,
                replies: totalReplies,
                repliesToday: todayReplies,
                engagementRate: engagementRate,
                dailyData: dailyData,
                typeData: typeData,
                hourlyData: hourlyData,
                rawViews: filteredViews,
                rawEngagement: filteredEngagement,
                rawSent: completedStatuses
            };
        } catch (error) {
            console.error('[PostStatus] 本地数据获取失败:', error);
            return this._getEmptyAnalyticsData();
        }
    }
    
    /**
     * 从定时状态计算类型数据
     */
    _calculateTypeDataFromStatuses(statuses) {
        const typeMap = {
            image: 0,
            video: 0,
            text: 0,
            audio: 0
        };
        
        statuses.forEach(s => {
            const type = s.type || 'text';
            if (type === 'media') {
                typeMap.image++;
            } else if (type === 'text') {
                typeMap.text++;
            } else if (type.includes('image')) {
                typeMap.image++;
            } else if (type.includes('video')) {
                typeMap.video++;
            } else if (type.includes('audio') || type.includes('ptt')) {
                typeMap.audio++;
            } else {
                typeMap.text++;
            }
        });
        
        return Object.entries(typeMap).map(([type, count]) => ({ type, count }));
    }
    
    /**
     * 获取空的 Analytics 数据
     */
    _getEmptyAnalyticsData() {
        return {
            views: 0,
            viewsToday: 0,
            viewsThisWeek: 0,
            replies: 0,
            repliesToday: 0,
            engagementRate: 0,
            dailyData: [],
            typeData: [],
            hourlyData: [],
            rawViews: [],
            rawEngagement: [],
            rawSent: []
        };
    }
    
    /**
     * 计算每日数据
     */
    _calculateDailyData(views, period) {
        const dailyMap = {};
        
        // 初始化每天的数据
        for (let i = period - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateKey = date.toISOString().split('T')[0];
            dailyMap[dateKey] = { date: dateKey, count: 0 };
        }
        
        // 统计每天的浏览数
        views.forEach(v => {
            const ts = v.extra?.timestamp || v.timestamp || 0;
            const date = new Date(ts);
            const dateKey = date.toISOString().split('T')[0];
            if (dailyMap[dateKey]) {
                dailyMap[dateKey].count++;
            }
        });
        
        return Object.values(dailyMap);
    }
    
    /**
     * 计算类型数据
     */
    _calculateTypeData(sentData) {
        const typeMap = {
            image: 0,
            video: 0,
            text: 0,
            audio: 0
        };
        
        sentData.forEach(s => {
            const type = s.type || 'text';
            if (type.includes('image')) typeMap.image++;
            else if (type.includes('video')) typeMap.video++;
            else if (type.includes('audio') || type.includes('ptt')) typeMap.audio++;
            else typeMap.text++;
        });
        
        return Object.entries(typeMap).map(([type, count]) => ({ type, count }));
    }
    
    /**
     * 计算小时数据
     */
    _calculateHourlyData(views) {
        const hourlyMap = Array(24).fill(0);
        
        views.forEach(v => {
            const ts = v.extra?.timestamp || v.timestamp || 0;
            const hour = new Date(ts).getHours();
            hourlyMap[hour]++;
        });
        
        return hourlyMap.map((count, hour) => ({ hour, count }));
    }
    
    /**
     * 渲染可视化图表 - 复刻自 WhatsAppNew
     */
    async _renderViewsChart(data, period) {
        const container = document.getElementById('chart-views-compact');
        if (!container) {
            console.warn('[PostStatus] chart-views-compact 容器不存在');
            return;
        }
        
        // 更新徽章
        const totalBadge = document.getElementById('badge-total-views');
        const avgBadge = document.getElementById('badge-avg-views');
        const peakBadge = document.getElementById('badge-peak-views');
        
        const total = data.views || 0;
        const avg = period > 0 ? (total / period).toFixed(1) : 0;
        const peak = data.dailyData?.length > 0 ? Math.max(...data.dailyData.map(d => d.count || 0)) : 0;
        
        if (totalBadge) totalBadge.textContent = total;
        if (avgBadge) avgBadge.textContent = avg;
        if (peakBadge) peakBadge.textContent = peak;
        
        // 检查是否有 ApexCharts
        if (typeof ApexCharts === 'undefined') {
            console.warn('[PostStatus] ApexCharts 未加载');
            container.innerHTML = `
                <div class="chart-placeholder" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 280px; color: #94a3b8;">
                    <i class="mdi mdi-chart-line" style="font-size: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
                    <p style="font-size: 14px; margin: 0;">${getPostStatusText('dadosinsuficientes') || 'Dados insuficientes'}</p>
                    <small style="margin-top: 8px;">${getPostStatusText('enviestatusparaveranalytics') || 'Envie mais status para ver análises'}</small>
                </div>
            `;
            return;
        }
        
        // 生成日期标签和数据
        const labels = [];
        const values = [];
        
        for (let i = period - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            labels.push(date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }));
            
            // 查找对应日期的数据
            const dateKey = date.toISOString().split('T')[0];
            const dayData = data.dailyData?.find(d => d.date === dateKey);
            values.push(dayData?.count || 0);
        }
        
        console.log('[PostStatus] 图表数据:', { labels, values, total, avg, peak });
        
        // 清空容器
        container.innerHTML = '';
        
        // 销毁旧图表
        if (this._viewsChart) {
            this._viewsChart.destroy();
            this._viewsChart = null;
        }
        
        // 创建图表 - 复刻 WhatsAppNew 样式
        const options = {
            series: [{
                name: getPostStatusText('visualizacoes') || 'Visualizações',
                data: values
            }],
            chart: {
                type: 'area',
                height: 280,
                toolbar: { show: false },
                zoom: { enabled: false },
                animations: {
                    enabled: true,
                    easing: 'easeinout',
                    speed: 800
                }
            },
            dataLabels: { enabled: false },
            stroke: {
                curve: 'smooth',
                width: 3
            },
            fill: {
                type: 'gradient',
                gradient: {
                    shadeIntensity: 1,
                    opacityFrom: 0.45,
                    opacityTo: 0.05,
                    stops: [0, 100]
                }
            },
            colors: ['#667eea'],
            xaxis: {
                categories: labels,
                labels: {
                    style: { fontSize: '11px', colors: '#94a3b8' }
                },
                axisBorder: { show: false }
            },
            yaxis: {
                labels: {
                    style: { fontSize: '11px', colors: '#94a3b8' }
                }
            },
            grid: {
                borderColor: '#f1f5f9',
                strokeDashArray: 4
            },
            tooltip: {
                theme: 'light',
                fixed: {
                    enabled: true,
                    position: 'topRight',
                    offsetX: 0,
                    offsetY: 0
                }
            }
        };
        
        this._viewsChart = new ApexCharts(container, options);
        await this._viewsChart.render();
        
        console.log('[PostStatus] ✅ 可视化图表已渲染');
    }
    
    /**
     * 渲染互动图表 - 复刻自 WhatsAppNew
     */
    async _renderEngagementChart(data, period) {
        const container = document.getElementById('chart-engagement-compact');
        if (!container) return;
        
        // 更新徽章
        const totalBadge = document.getElementById('badge-total-engagement');
        const rateBadge = document.getElementById('badge-engagement-rate');
        
        if (totalBadge) totalBadge.textContent = data.replies || 0;
        if (rateBadge) rateBadge.textContent = (data.engagementRate || 0).toFixed(1) + '%';
        
        // 检查是否有 ApexCharts
        if (typeof ApexCharts === 'undefined') {
            container.innerHTML = `
                <div class="chart-placeholder" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 280px; color: #94a3b8;">
                    <i class="mdi mdi-message-reply-text" style="font-size: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
                    <p style="font-size: 14px; margin: 0;">${data.replies || 0} ${getPostStatusText('respostas') || 'respostas'}</p>
                    <small style="margin-top: 8px;">${getPostStatusText('taxaEngajamento') || 'Taxa de engajamento'}: ${(data.engagementRate || 0).toFixed(1)}%</small>
                </div>
            `;
            return;
        }
        
        // 计算每日互动数据
        const labels = [];
        const values = [];
        
        for (let i = period - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            labels.push(date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }));
            
            // 统计当天的互动数
            const dateStart = new Date(date);
            dateStart.setHours(0, 0, 0, 0);
            const dateEnd = new Date(date);
            dateEnd.setHours(23, 59, 59, 999);
            
            const dayCount = (data.rawEngagement || []).filter(e => {
                const ts = e.extra?.timestamp || e.timestamp || 0;
                return ts >= dateStart.getTime() && ts <= dateEnd.getTime();
            }).length;
            
            values.push(dayCount);
        }
        
        // 清空容器
        container.innerHTML = '';
        
        // 销毁旧图表
        if (this._engagementChart) {
            this._engagementChart.destroy();
            this._engagementChart = null;
        }
        
        // 创建图表
        const options = {
            series: [{
                name: getPostStatusText('respostas') || 'Respostas',
                data: values
            }],
            chart: {
                type: 'bar',
                height: 280,
                toolbar: { show: false },
                animations: {
                    enabled: true,
                    easing: 'easeinout',
                    speed: 800
                }
            },
            plotOptions: {
                bar: {
                    borderRadius: 6,
                    columnWidth: '60%'
                }
            },
            dataLabels: { enabled: false },
            colors: ['#10b981'],
            xaxis: {
                categories: labels,
                labels: {
                    style: { fontSize: '11px', colors: '#94a3b8' }
                }
            },
            yaxis: {
                labels: {
                    style: { fontSize: '11px', colors: '#94a3b8' }
                }
            },
            grid: {
                borderColor: '#f1f5f9',
                strokeDashArray: 4
            },
            tooltip: {
                theme: 'light'
            }
        };
        
        this._engagementChart = new ApexCharts(container, options);
        await this._engagementChart.render();
        
        console.log('[PostStatus] ✅ 互动图表已渲染');
    }
    
    /**
     * 渲染类型图表 - 复刻自 WhatsAppNew
     */
    async _renderTypesChart(data) {
        const container = document.getElementById('chart-types-compact');
        if (!container) return;
        
        // 检查是否有 ApexCharts
        if (typeof ApexCharts === 'undefined' || !data.typeData || data.typeData.length === 0) {
            container.innerHTML = `
                <div class="chart-placeholder" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 280px; color: #94a3b8;">
                    <i class="mdi mdi-shape" style="font-size: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
                    <p style="font-size: 14px; margin: 0;">${getPostStatusText('dadosinsuficientes') || 'Dados insuficientes'}</p>
                    <small style="margin-top: 8px;">${getPostStatusText('enviestatusparaveranalytics') || 'Envie mais status para ver análises'}</small>
                </div>
            `;
            return;
        }
        
        // 准备数据
        const typeLabels = {
            image: getPostStatusText('imagem') || 'Imagem',
            video: getPostStatusText('video') || 'Vídeo',
            text: getPostStatusText('texto') || 'Texto',
            audio: getPostStatusText('audio') || 'Áudio'
        };
        
        const labels = data.typeData.map(t => typeLabels[t.type] || t.type);
        const values = data.typeData.map(t => t.count);
        
        // 清空容器
        container.innerHTML = '';
        
        // 销毁旧图表
        if (this._typesChart) {
            this._typesChart.destroy();
            this._typesChart = null;
        }
        
        // 创建饼图
        const options = {
            series: values,
            chart: {
                type: 'donut',
                height: 280,
                animations: {
                    enabled: true,
                    easing: 'easeinout',
                    speed: 800
                }
            },
            labels: labels,
            colors: ['#667eea', '#f59e0b', '#10b981', '#8b5cf6'],
            legend: {
                position: 'bottom',
                fontSize: '12px'
            },
            plotOptions: {
                pie: {
                    donut: {
                        size: '60%',
                        labels: {
                            show: true,
                            total: {
                                show: true,
                                label: 'Total',
                                fontSize: '14px',
                                fontWeight: 600
                            }
                        }
                    }
                }
            },
            dataLabels: {
                enabled: true,
                formatter: function(val) {
                    return val.toFixed(1) + '%';
                }
            }
        };
        
        this._typesChart = new ApexCharts(container, options);
        await this._typesChart.render();
        
        console.log('[PostStatus] ✅ 类型图表已渲染');
    }
    
    /**
     * 渲染时间图表 - 复刻自 WhatsAppNew
     * 显示每小时的浏览分布
     */
    async _renderHoursChart(data) {
        const container = document.getElementById('chart-hours-compact');
        if (!container) return;
        
        // 更新徽章
        const peakBadge = document.getElementById('badge-peak-hour');
        const totalBadge = document.getElementById('badge-hours-total');
        
        // 计算峰值小时
        const hourlyData = data.hourlyData || [];
        let peakHour = 0;
        let peakCount = 0;
        hourlyData.forEach(h => {
            if (h.count > peakCount) {
                peakCount = h.count;
                peakHour = h.hour;
            }
        });
        
        if (peakBadge) peakBadge.textContent = peakHour + 'h';
        if (totalBadge) totalBadge.textContent = data.views || 0;
        
        // 检查是否有 ApexCharts
        if (typeof ApexCharts === 'undefined') {
            container.innerHTML = `
                <div class="chart-placeholder" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 280px; color: #94a3b8;">
                    <i class="mdi mdi-clock-outline" style="font-size: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
                    <p style="font-size: 14px; margin: 0;">${getPostStatusText('dadosinsuficientes') || 'Dados insuficientes'}</p>
                    <small style="margin-top: 8px;">${getPostStatusText('enviestatusparaveranalytics') || 'Envie mais status para ver análises'}</small>
                </div>
            `;
            return;
        }
        
        // 准备数据 - 24小时
        const categories = Array.from({ length: 24 }, (_, i) => i + 'h');
        const values = hourlyData.map(h => h.count || 0);
        
        // 如果没有数据，显示占位符
        if (values.every(v => v === 0)) {
            container.innerHTML = `
                <div class="chart-placeholder" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 280px; color: #94a3b8;">
                    <i class="mdi mdi-clock-outline" style="font-size: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
                    <p style="font-size: 14px; margin: 0;">${getPostStatusText('dadosinsuficientes') || 'Dados insuficientes'}</p>
                    <small style="margin-top: 8px;">${getPostStatusText('enviestatusparaveranalytics') || 'Envie mais status para ver análises'}</small>
                </div>
            `;
            return;
        }
        
        // 清空容器
        container.innerHTML = '';
        
        // 销毁旧图表
        if (this._hoursChart) {
            this._hoursChart.destroy();
            this._hoursChart = null;
        }
        
        // 创建图表 - 复刻 WhatsAppNew 样式
        const options = {
            series: [{
                name: getPostStatusText('visualizacoes') || 'Visualizações',
                data: values
            }],
            chart: {
                type: 'bar',
                height: 280,
                toolbar: { show: false },
                animations: {
                    enabled: true,
                    easing: 'easeinout',
                    speed: 800
                }
            },
            plotOptions: {
                bar: {
                    borderRadius: 6,
                    columnWidth: '70%',
                    distributed: false
                }
            },
            dataLabels: { enabled: false },
            colors: ['#8b5cf6'],
            xaxis: {
                categories: categories,
                labels: {
                    style: { fontSize: '10px', colors: '#94a3b8' },
                    rotate: -45
                },
                axisBorder: { show: false }
            },
            yaxis: {
                labels: {
                    style: { fontSize: '11px', colors: '#94a3b8' }
                }
            },
            grid: {
                borderColor: '#f1f5f9',
                strokeDashArray: 4
            },
            tooltip: {
                theme: 'light',
                fixed: {
                    enabled: true,
                    position: 'topRight',
                    offsetX: 0,
                    offsetY: 0
                }
            }
        };
        
        this._hoursChart = new ApexCharts(container, options);
        await this._hoursChart.render();
        
        console.log('[PostStatus] ✅ 时间图表已渲染');
    }
    
    /**
     * 渲染转化图表 - 复刻自 WhatsAppNew
     * 显示每日转化率趋势
     */
    async _renderConversionChart(data, period) {
        const container = document.getElementById('chart-conversion-compact');
        if (!container) return;
        
        const conversionRate = data.views > 0 ? ((data.replies / data.views) * 100).toFixed(1) : 0;
        
        // 更新徽章
        const rateBadge = document.getElementById('badge-conversion-rate');
        if (rateBadge) rateBadge.textContent = conversionRate + '%';
        
        // 检查是否有 ApexCharts
        if (typeof ApexCharts === 'undefined') {
            container.innerHTML = `
                <div class="chart-placeholder" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 280px; color: #94a3b8;">
                    <i class="mdi mdi-percent" style="font-size: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
                    <p style="font-size: 24px; font-weight: 700; margin: 0; color: #667eea;">${conversionRate}%</p>
                    <small style="margin-top: 8px;">${getPostStatusText('taxaDeConversao') || 'Taxa de conversão'}</small>
                </div>
            `;
            return;
        }
        
        // 计算每日转化率
        const labels = [];
        const values = [];
        
        for (let i = period - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            labels.push(date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }));
            
            // 统计当天的数据
            const dateStart = new Date(date);
            dateStart.setHours(0, 0, 0, 0);
            const dateEnd = new Date(date);
            dateEnd.setHours(23, 59, 59, 999);
            
            const dayViews = (data.rawViews || []).filter(v => {
                const ts = v.extra?.timestamp || v.timestamp || 0;
                return ts >= dateStart.getTime() && ts <= dateEnd.getTime();
            }).length;
            
            const dayReplies = (data.rawEngagement || []).filter(e => {
                const ts = e.extra?.timestamp || e.timestamp || 0;
                return ts >= dateStart.getTime() && ts <= dateEnd.getTime();
            }).length;
            
            const dayRate = dayViews > 0 ? ((dayReplies / dayViews) * 100).toFixed(1) : 0;
            values.push(parseFloat(dayRate));
        }
        
        // 清空容器
        container.innerHTML = '';
        
        // 销毁旧图表
        if (this._conversionChart) {
            this._conversionChart.destroy();
            this._conversionChart = null;
        }
        
        // 创建图表 - 复刻 WhatsAppNew 样式
        const options = {
            series: [{
                name: getPostStatusText('taxaDeConversao') || 'Taxa de conversão',
                data: values
            }],
            chart: {
                type: 'line',
                height: 280,
                toolbar: { show: false },
                animations: {
                    enabled: true,
                    easing: 'easeinout',
                    speed: 800
                }
            },
            dataLabels: { enabled: false },
            stroke: {
                curve: 'smooth',
                width: 3
            },
            colors: ['#f59e0b'],
            markers: {
                size: 4,
                colors: ['#f59e0b'],
                strokeColors: '#fff',
                strokeWidth: 2
            },
            xaxis: {
                categories: labels,
                labels: {
                    style: { fontSize: '11px', colors: '#94a3b8' }
                }
            },
            yaxis: {
                labels: {
                    style: { fontSize: '11px', colors: '#94a3b8' },
                    formatter: (val) => val.toFixed(1) + '%'
                }
            },
            grid: {
                borderColor: '#f1f5f9',
                strokeDashArray: 4
            },
            tooltip: {
                theme: 'light',
                fixed: {
                    enabled: true,
                    position: 'topRight',
                    offsetX: 0,
                    offsetY: 0
                }
            }
        };
        
        this._conversionChart = new ApexCharts(container, options);
        await this._conversionChart.render();
        
        console.log('[PostStatus] ✅ 转化图表已渲染');
    }
    
    /**
     * 渲染性能图表 - 复刻自 WhatsAppNew
     * 显示每周各天的性能对比
     */
    async _renderPerformanceChart(data, period) {
        const container = document.getElementById('chart-performance-compact');
        if (!container) return;
        
        // 检查是否有 ApexCharts
        if (typeof ApexCharts === 'undefined') {
            container.innerHTML = `
                <div class="chart-placeholder" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 280px; color: #94a3b8;">
                    <i class="mdi mdi-chart-bar" style="font-size: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
                    <p style="font-size: 14px; margin: 0;">${getPostStatusText('dadosinsuficientes') || 'Dados insuficientes'}</p>
                    <small style="margin-top: 8px;">${getPostStatusText('enviestatusparaveranalytics') || 'Envie mais status para ver análises'}</small>
                </div>
            `;
            return;
        }
        
        // 计算每周各天的数据
        const weekdayNames = [
            getPostStatusText('domingo') || 'Dom',
            getPostStatusText('segunda') || 'Seg',
            getPostStatusText('terca') || 'Ter',
            getPostStatusText('quarta') || 'Qua',
            getPostStatusText('quinta') || 'Qui',
            getPostStatusText('sexta') || 'Sex',
            getPostStatusText('sabado') || 'Sáb'
        ];
        
        const viewsByDay = Array(7).fill(0);
        const repliesByDay = Array(7).fill(0);
        const sentByDay = Array(7).fill(0);
        
        // 统计浏览数据
        (data.rawViews || []).forEach(v => {
            const ts = v.extra?.timestamp || v.timestamp || 0;
            const day = new Date(ts).getDay();
            viewsByDay[day]++;
        });
        
        // 统计互动数据
        (data.rawEngagement || []).forEach(e => {
            const ts = e.extra?.timestamp || e.timestamp || 0;
            const day = new Date(ts).getDay();
            repliesByDay[day]++;
        });
        
        // 统计发送数据
        (data.rawSent || []).forEach(s => {
            const ts = s.timestamp || 0;
            const day = new Date(ts).getDay();
            sentByDay[day]++;
        });
        
        // 如果没有数据，显示占位符
        if (viewsByDay.every(v => v === 0) && repliesByDay.every(v => v === 0)) {
            container.innerHTML = `
                <div class="chart-placeholder" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 280px; color: #94a3b8;">
                    <i class="mdi mdi-chart-bar" style="font-size: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
                    <p style="font-size: 14px; margin: 0;">${getPostStatusText('dadosinsuficientes') || 'Dados insuficientes'}</p>
                    <small style="margin-top: 8px;">${getPostStatusText('enviestatusparaveranalytics') || 'Envie mais status para ver análises'}</small>
                </div>
            `;
            return;
        }
        
        // 清空容器
        container.innerHTML = '';
        
        // 销毁旧图表
        if (this._performanceChart) {
            this._performanceChart.destroy();
            this._performanceChart = null;
        }
        
        // 创建图表 - 复刻 WhatsAppNew 样式
        const options = {
            series: [
                {
                    name: getPostStatusText('enviados') || 'Enviados',
                    data: sentByDay
                },
                {
                    name: getPostStatusText('visualizacoes') || 'Visualizações',
                    data: viewsByDay
                },
                {
                    name: getPostStatusText('respostas') || 'Respostas',
                    data: repliesByDay
                }
            ],
            chart: {
                type: 'bar',
                height: 280,
                toolbar: { show: false },
                animations: {
                    enabled: true,
                    easing: 'easeinout',
                    speed: 800
                }
            },
            plotOptions: {
                bar: {
                    borderRadius: 6,
                    columnWidth: '65%'
                }
            },
            dataLabels: { enabled: false },
            colors: ['#667eea', '#3b82f6', '#10b981'],
            xaxis: {
                categories: weekdayNames,
                labels: {
                    style: { fontSize: '11px', colors: '#94a3b8' }
                }
            },
            yaxis: {
                labels: {
                    style: { fontSize: '11px', colors: '#94a3b8' }
                }
            },
            grid: {
                borderColor: '#f1f5f9',
                strokeDashArray: 4
            },
            legend: {
                position: 'top',
                horizontalAlign: 'right',
                fontSize: '12px'
            },
            tooltip: {
                theme: 'light',
                fixed: {
                    enabled: true,
                    position: 'topRight',
                    offsetX: 0,
                    offsetY: 0
                }
            }
        };
        
        this._performanceChart = new ApexCharts(container, options);
        await this._performanceChart.render();
        
        console.log('[PostStatus] ✅ 性能图表已渲染');
    }
    
    /**
     * 通过桥接加载浏览者列表
     */
    _loadViewersViaBridge(container) {
        // 显示加载状态
        const loadingText = typeof getPostStatusText === 'function' ? getPostStatusText('loadingViewers') : '加载中...';
        container.innerHTML = `
            <div class="viewer-list-loading" style="text-align: center; padding: 40px 20px;">
                <div class="loading-spinner" style="width: 30px; height: 30px; border: 3px solid #f3f3f3; border-top: 3px solid #25D366; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 10px;"></div>
                <div class="loading-text" style="color: #888;">${loadingText}</div>
            </div>
            <style>@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }</style>
        `;
        
        // 发送消息到 MAIN world
        const requestId = 'viewers_' + Date.now();
        
        const handleResponse = (event) => {
            if (event.source !== window) return;
            if (!event.data || event.data.source !== 'whatsup-main') return;
            if (event.data.requestId !== requestId) return;
            
            window.removeEventListener('message', handleResponse);
            
            if (!event.data.response?.success) {
                console.warn('[PostStatus] 加载浏览者列表失败:', event.data.response?.error);
                this._renderFallbackViewers(container);
            }
            // 如果成功，MAIN world 已经渲染了内容
        };
        
        window.addEventListener('message', handleResponse);
        
        // 设置超时
        setTimeout(() => {
            window.removeEventListener('message', handleResponse);
            // 检查容器是否仍然显示加载状态
            if (container.querySelector('.viewer-list-loading')) {
                console.warn('[PostStatus] 加载浏览者列表超时');
                this._renderFallbackViewers(container);
            }
        }, 10000);
        
        window.postMessage({
            source: 'whatsup-isolated',
            action: 'LOAD_VIEWERS',
            requestId: requestId,
            payload: { containerId: 'status-viewers-container' }
        }, '*');
    }
    
    /**
     * 通过桥接加载排行榜
     */
    _loadRankingsViaBridge(container) {
        // 显示加载状态
        const loadingText = typeof getPostStatusText === 'function' ? getPostStatusText('loadingRankings') : '加载中...';
        container.innerHTML = `
            <div class="rankings-loading" style="text-align: center; padding: 40px 20px;">
                <div class="loading-spinner" style="width: 30px; height: 30px; border: 3px solid #f3f3f3; border-top: 3px solid #25D366; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 10px;"></div>
                <div class="loading-text" style="color: #888;">${loadingText}</div>
            </div>
            <style>@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }</style>
        `;
        
        // 发送消息到 MAIN world
        const requestId = 'rankings_' + Date.now();
        
        const handleResponse = (event) => {
            if (event.source !== window) return;
            if (!event.data || event.data.source !== 'whatsup-main') return;
            if (event.data.requestId !== requestId) return;
            
            window.removeEventListener('message', handleResponse);
            
            if (!event.data.response?.success) {
                console.warn('[PostStatus] 加载排行榜失败:', event.data.response?.error);
                this._renderFallbackRankings(container);
            }
            // 如果成功，MAIN world 已经渲染了内容
        };
        
        window.addEventListener('message', handleResponse);
        
        // 设置超时
        setTimeout(() => {
            window.removeEventListener('message', handleResponse);
            // 检查容器是否仍然显示加载状态
            if (container.querySelector('.rankings-loading')) {
                console.warn('[PostStatus] 加载排行榜超时');
                this._renderFallbackRankings(container);
            }
        }, 10000);
        
        window.postMessage({
            source: 'whatsup-isolated',
            action: 'LOAD_RANKINGS',
            requestId: requestId,
            payload: { containerId: 'status-rankings-container', period: 'all', type: 'views' }
        }, '*');
    }
    
    /**
     * 渲染备用浏览者列表 UI
     */
    _renderFallbackViewers(container) {
        const noViewersText = typeof getPostStatusText === 'function' ? getPostStatusText('noViewers') : '暂无浏览记录';
        const noViewersHintText = typeof getPostStatusText === 'function' ? getPostStatusText('noViewersHint') : '发布状态后，浏览者将显示在这里';
        
        container.innerHTML = `
            <div class="viewer-list-empty" style="text-align: center; padding: 40px 20px; color: #888;">
                <div class="empty-icon" style="font-size: 3rem; margin-bottom: 10px;">👀</div>
                <div class="empty-text" style="font-size: 1rem; margin-bottom: 5px;">${noViewersText}</div>
                <div class="empty-hint" style="font-size: 0.85rem; opacity: 0.7;">${noViewersHintText}</div>
            </div>
        `;
    }
    
    /**
     * 渲染备用排行榜 UI
     */
    _renderFallbackRankings(container) {
        const noRankingsText = typeof getPostStatusText === 'function' ? getPostStatusText('noRankingsData') : '暂无排行数据';
        const noRankingsHintText = typeof getPostStatusText === 'function' ? getPostStatusText('noRankingsHint') : '发布更多状态后，排行榜将显示在这里';
        
        container.innerHTML = `
            <div class="rankings-empty" style="text-align: center; padding: 40px 20px; color: #888;">
                <div class="empty-icon" style="font-size: 3rem; margin-bottom: 10px;">📊</div>
                <div class="empty-text" style="font-size: 1rem; margin-bottom: 5px;">${noRankingsText}</div>
                <div class="empty-hint" style="font-size: 0.85rem; opacity: 0.7;">${noRankingsHintText}</div>
            </div>
        `;
    }
    
    /**
     * 刷新 Analytics 数据（手动刷新时调用）
     */
    refreshAnalyticsData() {
        console.log('[PostStatus] 手动刷新 Analytics 数据...');
        
        // 发送刷新消息到 MAIN world
        window.postMessage({
            source: 'whatsup-isolated',
            action: 'REFRESH_ANALYTICS',
            requestId: 'refresh_' + Date.now(),
            payload: {}
        }, '*');
        
        // 重新加载组件
        const viewersContainer = document.getElementById('status-viewers-container');
        if (viewersContainer) {
            this._loadViewersViaBridge(viewersContainer);
        }
        
        const rankingsContainer = document.getElementById('status-rankings-container');
        if (rankingsContainer) {
            this._loadRankingsViaBridge(rankingsContainer);
        }
    }
    
    /**
     * 绑定导出按钮事件
     */
    bindExportEvents() {
        // 防止重复绑定
        if (this._exportEventsBound) {
            console.log('[PostStatus] 导出按钮事件已绑定，跳过');
            return;
        }
        this._exportEventsBound = true;
        
        const exportJsonBtn = document.getElementById('export-json-btn');
        const exportCsvBtn = document.getElementById('export-csv-btn');
        const refreshBtn = document.getElementById('refresh-analytics-btn');
        
        if (exportJsonBtn) {
            exportJsonBtn.addEventListener('click', async () => {
                if (window.statusAnalytics) {
                    exportJsonBtn.disabled = true;
                    exportJsonBtn.innerHTML = '<i class="mdi mdi-loading mdi-spin"></i> 导出中...';
                    try {
                        await window.statusAnalytics.downloadExport('json');
                        exportJsonBtn.innerHTML = '<i class="mdi mdi-check"></i> 导出成功';
                    } catch (e) {
                        exportJsonBtn.innerHTML = '<i class="mdi mdi-alert"></i> 导出失败';
                    }
                    setTimeout(() => {
                        exportJsonBtn.disabled = false;
                        exportJsonBtn.innerHTML = '<i class="mdi mdi-code-json"></i> 导出 JSON';
                    }, 2000);
                }
            });
        }
        
        if (exportCsvBtn) {
            exportCsvBtn.addEventListener('click', async () => {
                if (window.statusAnalytics) {
                    exportCsvBtn.disabled = true;
                    exportCsvBtn.innerHTML = '<i class="mdi mdi-loading mdi-spin"></i> 导出中...';
                    try {
                        await window.statusAnalytics.downloadExport('csv');
                        exportCsvBtn.innerHTML = '<i class="mdi mdi-check"></i> 导出成功';
                    } catch (e) {
                        exportCsvBtn.innerHTML = '<i class="mdi mdi-alert"></i> 导出失败';
                    }
                    setTimeout(() => {
                        exportCsvBtn.disabled = false;
                        exportCsvBtn.innerHTML = '<i class="mdi mdi-file-excel"></i> 导出 CSV';
                    }, 2000);
                }
            });
        }
        
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.refreshAnalytics();
            });
        }
    }
    
    /**
     * 刷新 Analytics 数据（刷新按钮调用）
     */
    refreshAnalytics() {
        console.log('[PostStatus] 用户点击刷新 Analytics 数据...');
        
        // 调用手动刷新函数
        this.refreshAnalyticsData();
    }

    /**
     * 获取状态统计数据
     */
    getStatusStats() {
        // 从 localStorage 获取统计数据
        const statsData = localStorage.getItem('status_stats');
        const defaultStats = {
            totalSent: 0,
            sentThisWeek: 0,
            totalScheduled: 0,
            pendingScheduled: 0,
            totalViews: 0,
            viewsToday: 0,
            totalEngagement: 0,
            engagementRate: 0,
            engagementTrend: 0,
            lastWeekReset: Date.now()
        };
        
        if (!statsData) {
            return defaultStats;
        }
        
        try {
            const stats = { ...defaultStats, ...JSON.parse(statsData) };
            
            // 检查是否需要重置本周数据
            const now = Date.now();
            const oneWeek = 7 * 24 * 60 * 60 * 1000;
            if (now - stats.lastWeekReset > oneWeek) {
                stats.sentThisWeek = 0;
                stats.lastWeekReset = now;
                this.saveStatusStats(stats);
            }
            
            return stats;
        } catch (error) {
            console.warn('[PostStatus] Failed to parse stats:', error);
            return defaultStats;
        }
    }

    /**
     * 保存状态统计数据
     */
    saveStatusStats(stats) {
        try {
            localStorage.setItem('status_stats', JSON.stringify(stats));
            console.log('[PostStatus] Stats saved:', stats);
        } catch (error) {
            console.error('[PostStatus] Failed to save stats:', error);
        }
    }

    /**
     * 更新状态统计数据
     */
    updateStatusStats(type = 'sent') {
        try {
            const stats = this.getStatusStats();
            
            if (type === 'sent') {
                stats.totalSent += 1;
                stats.sentThisWeek += 1;
            } else if (type === 'scheduled') {
                stats.totalScheduled += 1;
                stats.pendingScheduled += 1;
            } else if (type === 'scheduled_executed') {
                // 定时任务执行成功：已发送+1，待发送-1
                stats.totalSent += 1;
                stats.sentThisWeek += 1;
                stats.pendingScheduled = Math.max(0, stats.pendingScheduled - 1);
            }
            
            this.saveStatusStats(stats);
            console.log('[PostStatus] Stats updated:', type, stats);
            
            // 刷新界面上的统计数据显示
            this.refreshStatsDisplay(stats);
        } catch (error) {
            console.error('[PostStatus] Failed to update stats:', error);
        }
    }

    /**
     * 获取真实的状态浏览数和参与度数据
     * 通过 WPP Bridge 调用 WhatsApp API
     */
    async fetchRealStatusStats() {
        console.log('[PostStatus] 📊 开始获取真实状态统计数据...');
        
        try {
            // 🔧 同步统计数据：从 scheduler 获取真实的待发送数量（与 loadScheduledStatuses 保持一致）
            try {
                if (window.statusScheduler) {
                    const schedulerStats = window.statusScheduler.getStatistics();
                    const localStats = this.getStatusStats();
                    
                    if (localStats.pendingScheduled !== schedulerStats.pending || 
                    localStats.totalScheduled !== schedulerStats.total) {
                    console.log('[PostStatus] 🔄 同步 scheduler 统计数据:', {
                        local: { pending: localStats.pendingScheduled, total: localStats.totalScheduled },
                        scheduler: { pending: schedulerStats.pending, total: schedulerStats.total }
                    });
                    localStats.pendingScheduled = schedulerStats.pending;
                    localStats.totalScheduled = schedulerStats.total;
                    this.saveStatusStats(localStats);
                }
                }
            } catch (error) {
                console.error('[PostStatus] Failed to sync scheduler stats:', error);
            }
            
            // 确保桥接已就绪
            await this.ensureBridgeReady();
            
            // 获取状态查看记录
            const statusData = await window.WPPBridgeClient.getStatusV2();
            console.log('[PostStatus] 📊 获取到状态数据:', statusData);
            
            if (!statusData) {
                console.warn('[PostStatus] 没有获取到状态数据，刷新本地统计显示');
                this.refreshStatsDisplay(this.getStatusStats());
                return null;
            }
            
            // 计算总浏览数
            const totalViews = statusData.readCount || 0;
            const viewers = statusData.readKeys || [];
            
            // 计算参与度（基于查看者数量和状态数量）
            const totalStatuses = statusData.totalCount || 1;
            const engagementRate = totalStatuses > 0 ? ((totalViews / totalStatuses) * 100).toFixed(1) : 0;
            
            // 更新本地统计数据
            const stats = this.getStatusStats();
            stats.totalViews = totalViews;
            stats.engagementRate = engagementRate;
            this.saveStatusStats(stats);
            
            // 刷新界面显示
            this.refreshStatsDisplay(stats);
            
            // 返回查看者列表用于排行榜
            return {
                totalViews,
                engagementRate,
                viewers,
                totalStatuses
            };
            
        } catch (error) {
            console.error('[PostStatus] 获取真实状态统计失败:', error);
            this.refreshStatsDisplay(this.getStatusStats());
            return null;
        }
    }

    /**
     * 加载排行榜数据
     */
    async loadRankingsData() {
        console.log('[PostStatus] 🏆 加载排行榜数据...');
        
        // 优先使用新的双栏排行榜容器
        const dualContainer = document.getElementById('status-rankings-dual-container');
        if (dualContainer && window.rankings && typeof window.rankings.loadAndRenderDual === 'function') {
            console.log('[PostStatus] 使用新的双栏排行榜组件');
            await window.rankings.loadAndRenderDual(dualContainer, 'week');
            return;
        }
        
        // 如果有双栏容器但没有完整的 rankings 组件，使用内联渲染
        if (dualContainer) {
            console.log('[PostStatus] Rankings 组件未就绪，使用内联渲染');
            await this._renderInlineRankings(dualContainer);
            return;
        }
        
        // 备用：旧版单独容器
        const rankingViewsContainer = document.getElementById('ranking-views');
        const rankingRepliesContainer = document.getElementById('ranking-replies');
        
        if (!rankingViewsContainer && !rankingRepliesContainer) {
            console.log('[PostStatus] 排行榜容器未找到');
            return;
        }
        
        // 显示加载状态
        if (rankingViewsContainer) {
            rankingViewsContainer.innerHTML = `
                <div class="text-center" style="padding: 40px 0;">
                    <i class="mdi mdi-loading mdi-spin" style="font-size: 2rem; color: #667eea;"></i>
                    <p style="margin-top: 10px;">${getPostStatusText('carregando') || '加载中...'}</p>
                </div>
            `;
        }
        
        try {
            // 尝试使用 Rankings 组件
            if (window.rankings && window.statusAnalytics) {
                if (rankingViewsContainer) {
                    await window.rankings.loadAndRender(rankingViewsContainer, 'week', 'views');
                }
                if (rankingRepliesContainer) {
                    await window.rankings.loadAndRender(rankingRepliesContainer, 'week', 'interactions');
                }
                console.log('[PostStatus] ✅ 排行榜数据加载完成（使用Rankings组件）');
                return;
            }
            
            // 备用方案：获取真实数据
            const statusData = await this.fetchRealStatusStats();
            
            if (!statusData || !statusData.viewers || statusData.viewers.length === 0) {
                // 没有数据，显示空状态
                if (rankingViewsContainer) {
                    rankingViewsContainer.innerHTML = `
                        <div class="text-center text-muted" style="padding: 40px 0;">
                            <i class="mdi mdi-information-outline" style="font-size: 3rem; opacity: 0.3;"></i>
                            <p style="margin-top: 10px;">${getPostStatusText('nenhumavisualizacaoainda') || '暂无浏览记录'}</p>
                        </div>
                    `;
                }
                return;
            }
            
            // 统计每个查看者的查看次数
            const viewerCounts = {};
            statusData.viewers.forEach(viewer => {
                const id = viewer.id || viewer._serialized || viewer;
                const name = viewer.name || viewer.pushname || id;
                
                if (!viewerCounts[id]) {
                    viewerCounts[id] = {
                        id: id,
                        name: name,
                        count: 0,
                        lastSeen: viewer.t || Date.now()
                    };
                }
                viewerCounts[id].count++;
            });
            
            // 转换为数组并排序
            const sortedViewers = Object.values(viewerCounts)
                .sort((a, b) => b.count - a.count)
                .slice(0, 10); // 取前10名
            
            // 生成排行榜HTML
            if (rankingViewsContainer && sortedViewers.length > 0) {
                let html = '<div class="ranking-list">';
                sortedViewers.forEach((viewer, index) => {
                    const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
                    html += `
                        <div class="ranking-item" style="display: flex; align-items: center; padding: 10px; border-bottom: 1px solid #eee;">
                            <span class="ranking-position" style="font-size: 1.2rem; width: 40px;">${medal}</span>
                            <div class="ranking-info" style="flex: 1;">
                                <div class="ranking-name" style="font-weight: 500;">${viewer.name}</div>
                                <small class="text-muted">${viewer.id}</small>
                            </div>
                            <div class="ranking-count" style="text-align: right;">
                                <span class="badge badge-primary">${viewer.count} ${getPostStatusText('visualizacoes') || '次'}</span>
                            </div>
                        </div>
                    `;
                });
                html += '</div>';
                rankingViewsContainer.innerHTML = html;
            }
            
            console.log('[PostStatus] ✅ 排行榜数据加载完成');
            
        } catch (error) {
            console.error('[PostStatus] 加载排行榜数据失败:', error);
            if (rankingViewsContainer) {
                rankingViewsContainer.innerHTML = `
                    <div class="text-center text-muted" style="padding: 40px 0;">
                        <i class="mdi mdi-alert-circle-outline" style="font-size: 3rem; opacity: 0.3; color: #dc3545;"></i>
                        <p style="margin-top: 10px;">${getPostStatusText('erroaocarregar') || '加载失败'}</p>
                        <small>${error.message}</small>
                    </div>
                `;
            }
        }
    }


    /**
     * 刷新统计数据显示
     */
    refreshStatsDisplay(stats) {
        try {
            // 新版自定义模态框的统计卡片
            const newStatsRow = document.querySelector('.post-status-stats-row');
            if (newStatsRow) {
                const statCards = newStatsRow.querySelectorAll('.post-status-stat-card');
                if (statCards.length >= 2) {
                    // 第1个卡片：总发送数
                    const card1Value = statCards[0].querySelector('.post-status-stat-value');
                    if (card1Value) card1Value.textContent = stats.totalSent;
                    
                    // 第2个卡片：总预约数
                    const card2Value = statCards[1].querySelector('.post-status-stat-value');
                    if (card2Value) card2Value.textContent = stats.totalScheduled;
                    
                    // 更新待发送数量（第2个卡片的子文本）
                    const card2Sub = statCards[1].querySelector('.post-status-stat-sub span');
                    if (card2Sub) card2Sub.textContent = `${stats.pendingScheduled} ${getPostStatusText('pendentes') || 'pendentes'}`;
                    
                    console.log('[PostStatus] 新版统计卡片已刷新:', stats);
                    return;
                }
            }
            
            // 兼容旧版 alertify 模态框
            const statsRow = document.querySelector('.ajs-dialog .row[style*="padding: 0 15px"]');
            if (!statsRow) {
                console.log('[PostStatus] Stats row not found, skipping refresh');
                return;
            }
            
            const statsCols = statsRow.querySelectorAll('.col-md-3');
            if (statsCols.length >= 4) {
                // 第1列：总发送数
                const col1 = statsCols[0];
                const totalSentH5 = col1.querySelector('h5');
                const sentWeekP = col1.querySelectorAll('p.text-muted')[1];
                if (totalSentH5) totalSentH5.textContent = stats.totalSent;
                if (sentWeekP) {
                    sentWeekP.innerHTML = `<i class="mdi mdi-calendar" style="font-size: 0.7rem;"></i> ${stats.sentThisWeek} ${getPostStatusText('estasemana') || 'esta semana'}`;
                }
                
                // 第2列：总预约数
                const col2 = statsCols[1];
                const totalScheduledH5 = col2.querySelector('h5');
                const pendingP = col2.querySelectorAll('p.text-muted')[1];
                if (totalScheduledH5) totalScheduledH5.textContent = stats.totalScheduled;
                if (pendingP) {
                    pendingP.innerHTML = `<i class="mdi mdi-calendar-clock" style="font-size: 0.7rem;"></i> ${stats.pendingScheduled} ${getPostStatusText('pendentes') || 'pendentes'}`;
                }
                
                // 第3列：总浏览数
                const col3 = statsCols[2];
                const totalViewsH5 = col3.querySelector('h5');
                if (totalViewsH5) totalViewsH5.textContent = stats.totalViews;
                
                // 第4列：总参与度
                const col4 = statsCols[3];
                const engagementH5 = col4.querySelector('h5');
                if (engagementH5) {
                    engagementH5.innerHTML = `${stats.totalEngagement} <small style="font-size: 0.7rem;">(${stats.engagementRate}%)</small>`;
                }
                
                console.log('[PostStatus] Stats display refreshed:', stats);
            }
        } catch (error) {
            console.warn('[PostStatus] Failed to refresh stats display:', error);
        }
    }

    /**
     * 生成群组@提及卡片
     */
    generateMentionCard() {
        return `
            <div class="card" style="flex: 1; min-width: 300px; margin: 15px 15px 0 0;">
                <div class="card-body" style="padding: 0.55rem;">
                    <div class="custom-control custom-switch mt-1 cardprog">
                        <input type="checkbox" class="custom-control-input" id="settings-checkmentiongroup" name="settings-checkmentiongroup">
                        <label class="custom-control-label font-weight-normal" style="cursor:pointer" for="settings-checkmentiongroup">
                            ${getPostStatusText('msgautomsg231_mencao') || 'Mention in Groups'}
                        </label>
                        <div class="badge badge-success ml-2" style="background-color:#06d755">
                            ${getPostStatusText('novomsg1') || 'New!'}
                        </div>
                        <a href="#" id="infomention" class="mdi mdi-information-outline" data-container="body" data-toggle="popover" data-placement="top" data-content="${getPostStatusText('aumente_visu') || 'Increase your Status views by mentioning in groups'}"></a>
                    </div>
                    <div class="mt-2 listadementions" id="listadementions" style="display: none; min-height: 38px;">
                        <select id="selectmencionagrupos" class="selectizemencionagrupos" multiple style="width: 100%;"></select>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 生成媒体上传卡片
     */
    generateMediaUploadCard() {
        return `
            <div class="card mt-2 mr-3 ml-3">
                <div class="card-body" style="padding: 0.55rem;">
                    <h5 style="text-align: center; margin-bottom: 12px; font-size: 1rem;">
                        <i class="mdi mdi-image-multiple-outline mr-2"></i>
                        <strong>${getPostStatusText('postarmidiastatus') || 'Postar Status com Imagem/Vídeo/Áudio'}</strong>
                    </h5>
                    <form action="#" class="dropzone" style="height: auto;min-height: 150px;overflow: visible;">
                        <div class="fallback">
                            <input name="file" type="file" multiple="multiple">
                        </div>
                        <div class="dz-message needsclick" style="margin: 10px 0; padding: 10px 0;">
                            <div style="margin-bottom: 8px;">
                                <i class="mdi mdi-cloud-upload-outline" style="font-size: 3rem; color: #6c757d;"></i>
                            </div>
                            <h4 style="font-size: 0.95rem; margin: 0;">${getPostStatusText('postarstatusmsg2')}</h4>
                        </div>
                    </form>
                </div>
            </div>
        `;
    }

    /**
     * 生成文本输入卡片
     */
    generateTextInputCard() {
        return `
            <div class="card mt-2 mr-3 ml-3" style="margin-bottom: 10px;">
                <div class="card-body" style="padding: 0.55rem;">
                    <h5 style="text-align: center; margin-bottom: 12px; font-size: 1rem;">
                        <i class="mdi mdi-text mr-2"></i>
                        <strong>${getPostStatusText('postartextostatus') || 'Postar Status de Texto'}</strong>
                    </h5>
                    <div style="margin-top: 8px;">
                        <div class="form-group form-group-custom" style="width: 100%; max-width: 720px; margin-bottom: 10px;">
                            <textarea type="text" class="form-control" id="textostatus" required="" style="width: 100%;height: 44px;"></textarea>
                            <label for="textostatus" style="padding-top: 12px;padding-left: 4px;">
                                ${getPostStatusText('textodostatus') || 'Status text'}
                            </label>
                        </div>
                        <div style="display: flex; gap: 10px; align-items: flex-start; flex-wrap: wrap;">
                            <div style="flex: 1; min-width: 200px;">
                                <label style="font-size: 0.70em;color: #827e7e; display: block; margin-bottom: 5px;">
                                    <strong>${getPostStatusText('tipofontstatus') || 'Font Type'}</strong>
                                </label>
                                <select class="form-control" id="tipofonte" style="height: 45px; width: 100%;">
                                    <option style="font-family: 'Droid Serif',serif;">${getPostStatusText('tipofontstatus0')} 1</option>
                                    <option style="font-family: Norican;">${getPostStatusText('tipofontstatus0')} 2</option>
                                    <option style="font-family: Bryndan-Write;">${getPostStatusText('tipofontstatus0')} 3</option>
                                    <option style="font-family: sans-serif;">${getPostStatusText('tipofontstatus0')} 4</option>
                                    <option style="font-family: Oswald;">${getPostStatusText('tipofontstatus0')} 5</option>
                                </select>
                            </div>
                            <div style="min-width: 150px;">
                                <label style="font-size: 0.70em;color: #827e7e; display: block; margin-bottom: 5px;">
                                    <strong>${getPostStatusText('corfundostatus') || 'Background Color'}</strong>
                                </label>
                                <input class="form-control" type="color" value="#3051d3" id="example-color-input" style="width:100px;height: 45px;">
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 生成已定时状态表格
     */
    generateScheduledStatusTable() {
        // 🆕 使用新的 ScheduledStatusList 组件
        return `
            <div class="card">
                <div class="card-body">
                    <div id="scheduled-status-list-container">
                        <div class="text-center text-muted" style="padding: 40px 0;">
                            <i class="mdi mdi-loading mdi-spin" style="font-size: 2rem;"></i>
                            <p style="margin-top: 10px;">${getPostStatusText('loadingScheduled') || '加载中...'}</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    
    /**
     * 初始化定时任务列表组件
     */
    async initScheduledStatusList() {
        const container = document.getElementById('scheduled-status-list-container');
        if (!container) {
            console.warn('[PostStatus] 定时任务列表容器不存在');
            return;
        }
        
        // 使用 ScheduledStatusList 组件
        if (window.ScheduledStatusList) {
            if (!this._scheduledStatusList) {
                this._scheduledStatusList = new window.ScheduledStatusList();
            }
            
            // 等待组件初始化完成（现在是异步的）
            const initSuccess = await this._scheduledStatusList.init(container);
            
            if (initSuccess && this._scheduledStatusList.scheduler) {
                this._scheduledStatusList.render();
                console.log('[PostStatus] ✅ 定时任务列表组件已初始化');
            } else {
                console.warn('[PostStatus] ScheduledStatusList 组件初始化失败，使用备用方案');
                this.loadScheduledStatusesFallback(container);
            }
        } else {
            console.warn('[PostStatus] ScheduledStatusList 组件未加载，使用备用方案');
            this.loadScheduledStatusesFallback(container);
        }
    }

    /**
     * 备用方案：加载定时任务列表
     * 当 ScheduledStatusList 组件不可用时使用
     */
    async loadScheduledStatusesFallback(container) {
        if (!container) {
            container = document.getElementById('scheduled-status-list-container');
        }
        if (!container) {
            console.warn('[PostStatus] 定时任务容器不存在');
            return;
        }

        // 显示加载状态
        container.innerHTML = `
            <div class="text-center text-muted" style="padding: 40px 0;">
                <i class="mdi mdi-loading mdi-spin" style="font-size: 2rem;"></i>
                <p style="margin-top: 10px;">加载定时任务...</p>
            </div>
        `;

        try {
            let tasks = [];

            // 优先从本地调度器获取
            if (window.statusScheduler) {
                tasks = window.statusScheduler.getTasks('pending') || [];
                console.log('[PostStatus] 从本地调度器获取到', tasks.length, '个任务');
                
                // 🔧 同步统计数据
                const schedulerStats = window.statusScheduler.getStatistics();
                const localStats = this.getStatusStats();
                if (localStats.pendingScheduled !== schedulerStats.pending) {
                    localStats.pendingScheduled = schedulerStats.pending;
                    localStats.totalScheduled = schedulerStats.total;
                    this.saveStatusStats(localStats);
                    this.refreshStatsDisplay(localStats);
                }
            } 
            // 备用：从 localStorage 获取
            else {
                // 尝试多个可能的 localStorage key
                const storageKeys = ['whatsup_scheduled_status_tasks', 'scheduledStatuses'];
                for (const key of storageKeys) {
                    const stored = localStorage.getItem(key);
                    if (stored) {
                        try {
                            const parsed = JSON.parse(stored);
                            tasks = Array.isArray(parsed) ? parsed.filter(t => t.status === 'pending') : [];
                            if (tasks.length > 0) {
                                console.log('[PostStatus] 从 localStorage (' + key + ') 获取到', tasks.length, '个任务');
                                break;
                            }
                        } catch (e) {
                            console.warn('[PostStatus] 解析 localStorage (' + key + ') 失败:', e);
                        }
                    }
                }
                if (tasks.length === 0) {
                    console.log('[PostStatus] localStorage 中没有定时任务');
                }
            }

            // 🔧 同步统计数据：确保显示的待发送数量与实际任务数量一致
            const localStats = this.getStatusStats();
            if (localStats.pendingScheduled !== tasks.length) {
                console.log('[PostStatus] 🔄 同步待发送数量:', localStats.pendingScheduled, '->', tasks.length);
                localStats.pendingScheduled = tasks.length;
                this.saveStatusStats(localStats);
                this.refreshStatsDisplay(localStats);
            }

            if (tasks.length === 0) {
                container.innerHTML = `
                    <div class="text-center text-muted" style="padding: 60px 20px;">
                        <i class="mdi mdi-calendar-clock" style="font-size: 3rem; opacity: 0.3;"></i>
                        <p style="margin-top: 15px; font-size: 16px;">暂无定时任务</p>
                        <p style="font-size: 13px; color: #94a3b8;">在"立即发送"标签页中设置定时发送</p>
                    </div>
                `;
                return;
            }

            // 按计划时间排序
            tasks.sort((a, b) => (a.nextExecutionTime || a.scheduled_time || 0) - (b.nextExecutionTime || b.scheduled_time || 0));

            // 渲染任务列表
            let html = '<div class="scheduled-tasks-list" style="padding: 15px;">';
            
            tasks.forEach((task, index) => {
                const scheduledTime = task.nextExecutionTime || task.scheduled_time || Date.now();
                const date = new Date(scheduledTime);
                const dateStr = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
                const content = task.content || task.text || '媒体状态';
                const displayContent = content.length > 50 ? content.substring(0, 50) + '...' : content;
                const taskId = task.id || task.task_id || index;
                const typeIcon = task.type === 'text' ? '📝' : task.type === 'image' ? '🖼️' : task.type === 'video' ? '🎥' : '📄';

                html += `
                    <div class="scheduled-task-item" style="display: flex; align-items: center; padding: 15px; margin-bottom: 10px; background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">
                        <div style="font-size: 24px; margin-right: 15px;">${typeIcon}</div>
                        <div style="flex: 1; min-width: 0;">
                            <div style="font-size: 14px; font-weight: 500; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${this._escapeHtmlForRanking(displayContent)}</div>
                            <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
                                <i class="mdi mdi-clock-outline"></i> ${dateStr}
                                ${task.repeat ? '<span style="margin-left: 8px;"><i class="mdi mdi-repeat"></i> 重复</span>' : ''}
                            </div>
                        </div>
                        <button class="btn btn-sm btn-outline-danger delete-scheduled-btn" data-task-id="${taskId}" style="margin-left: 10px;">
                            <i class="mdi mdi-delete"></i>
                        </button>
                    </div>
                `;
            });

            html += '</div>';
            container.innerHTML = html;

            // 绑定删除按钮事件
            container.querySelectorAll('.delete-scheduled-btn').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    e.preventDefault();
                    const taskId = btn.dataset.taskId;
                    if (confirm('确定要删除这个定时任务吗？')) {
                        await this.removeScheduledStatusById(taskId);
                        this.loadScheduledStatusesFallback(container);
                    }
                });
            });

            console.log('[PostStatus] ✅ 渲染了', tasks.length, '个定时任务');

        } catch (error) {
            console.error('[PostStatus] 加载定时任务失败:', error);
            container.innerHTML = `
                <div class="text-center text-danger" style="padding: 40px 20px;">
                    <i class="mdi mdi-alert-circle" style="font-size: 2rem;"></i>
                    <p style="margin-top: 10px;">加载失败: ${error.message}</p>
                    <button class="btn btn-sm btn-primary" onclick="window.postStatusUI?.loadScheduledStatusesFallback()">重试</button>
                </div>
            `;
        }
    }

    /**
     * 初始化组件 - 复制原版WhatsUp的组件初始化逻辑
     */
    initializeComponents() {
        this.initializeDropzone();
        this.initializeDatePicker();
        // 不在这里初始化群组选择器，而是在用户勾选开关时初始化
        // this.initializeGroupSelector();
        this.initializeTabSwitching();
        this.initializePopovers();
    }

    /**
     * 初始化Dropzone上传组件
     */
    initializeDropzone() {
        if (typeof Dropzone !== 'undefined') {
            console.log('[PostStatus] Initializing Dropzone...');
            
            // 查找 dropzone 元素
            const dropzoneElement = document.querySelector(".dropzone");
            if (!dropzoneElement) {
                console.warn('[PostStatus] Dropzone element not found');
                return;
            }
            
            // 检查是否已经初始化
            if (dropzoneElement.dropzone) {
                console.log('[PostStatus] Dropzone already initialized, destroying...');
                dropzoneElement.dropzone.destroy();
            }
            
            // 如果已有实例，先销毁
            if (this.dropzone) {
                console.log('[PostStatus] Destroying existing dropzone instance...');
                try {
                    this.dropzone.destroy();
                } catch (error) {
                    console.warn('[PostStatus] Error destroying dropzone:', error);
                }
                this.dropzone = null;
            }
            
            try {
                // 创建新实例
                this.dropzone = new Dropzone(".dropzone", {
                    addRemoveLinks: true,
                    autoQueue: false,
                    dictRemoveFile: getPostStatusText('excluir') || 'Delete',
                    maxFiles: 50,
                    maxFilesize: 100,  // 100MB limit (与原版 WhatsUp 一致)
                    acceptedFiles: "image/*,video/*,audio/*",
                    dictMaxFilesExceeded: (getPostStatusText('erromax') || 'Error! The maximum allowed files are') + ' {{maxFiles}}',
                    dictFileTooBig: (getPostStatusText('errogrande') || 'File too large, maximum allowed') + ' {{maxFilesize}}MB',
                    init: function() {
                        this.on("maxfilesexceeded", function(file) {
                            this.removeFile(file);
                        });
                    }
                });

                // 文件添加事件处理
                this.dropzone.on("addedfile", (file) => {
                    this.handleFileAdded(file);
                });
                
                console.log('[PostStatus] Dropzone initialized successfully');
            } catch (error) {
                console.error('[PostStatus] Error initializing Dropzone:', error);
            }
        } else {
            console.warn('[PostStatus] Dropzone library not available');
        }
    }

    /**
     * 初始化日期时间选择器
     */
    initializeDatePicker() {
        if (typeof flatpickr !== 'undefined') {
            console.log('[PostStatus] Initializing DatePicker...');
            
            const datePickerElement = document.getElementById("multiple-datepicker");
            if (!datePickerElement) {
                console.warn('[PostStatus] DatePicker element not found');
                return;
            }
            
            // 如果已有实例，先销毁
            if (this.datePicker) {
                console.log('[PostStatus] Destroying existing datepicker instance...');
                try {
                    this.datePicker.destroy();
                } catch (error) {
                    console.warn('[PostStatus] Error destroying datepicker:', error);
                }
                this.datePicker = null;
            }
            
            try {
                // 保存this引用
                const self = this;
                
                this.datePicker = flatpickr("#multiple-datepicker", {
                    mode: "multiple",
                    enableTime: true,
                    dateFormat: "d-m-Y H:i",
                    defaultDate: new Date(),
                    minDate: "today",
                    time_24hr: true,
                    minuteIncrement: 1,
                    altInput: true,
                    altFormat: "j F Y - H:i",
                    conjunction: " // ",
                    // 点击输入框时打开日历
                    clickOpens: true,
                    // 允许输入
                    allowInput: false,
                    // 打开时的回调
                    onOpen: function(selectedDates, dateStr, instance) {
                        console.log('[PostStatus] Flatpickr opened');
                        // 确保日历在最上层
                        if (instance.calendarContainer) {
                            instance.calendarContainer.style.zIndex = '9999999';
                        }
                    },
                    // 关闭时的回调
                    onClose: function(selectedDates, dateStr, instance) {
                        console.log('[PostStatus] Flatpickr closed');
                    }
                });
                
                // 监听模态框关闭，同时关闭日历
                const modalOverlay = document.getElementById('postStatusModalOverlay');
                if (modalOverlay) {
                    // 使用 MutationObserver 监听模态框移除
                    const observer = new MutationObserver((mutations) => {
                        mutations.forEach((mutation) => {
                            if (mutation.type === 'childList') {
                                mutation.removedNodes.forEach((node) => {
                                    if (node.id === 'postStatusModalOverlay' || node === modalOverlay) {
                                        // 模态框被移除，关闭日历
                                        if (self.datePicker) {
                                            self.datePicker.close();
                                        }
                                        observer.disconnect();
                                    }
                                });
                            }
                        });
                    });
                    observer.observe(document.body, { childList: true });
                }
                
                console.log('[PostStatus] DatePicker initialized successfully');
            } catch (error) {
                console.error('[PostStatus] Error initializing DatePicker:', error);
            }
        } else {
            console.warn('[PostStatus] flatpickr library not available');
        }
    }

    /**
     * 初始化群组选择器
     */
    async initializeGroupSelector() {
        console.log('[PostStatus] 🎬 开始初始化群组选择器...');
        
        // 检查依赖
        if (typeof $ === 'undefined') {
            console.error('[PostStatus] ❌ jQuery不可用');
            return;
        }
        
        if (!$.fn.selectize) {
            console.error('[PostStatus] ❌ Selectize插件不可用');
            return;
        }
        
        // 确保元素存在
        const selectElement = document.getElementById("selectmencionagrupos");
        if (!selectElement) {
            console.error('[PostStatus] ❌ 群组选择器元素未找到 (#selectmencionagrupos)');
            return;
        }
        
        console.log('[PostStatus] ✅ 元素和依赖检查通过');
        
        // 销毁已存在的Selectize实例
        if (selectElement.selectize) {
            console.log('[PostStatus] 🔄 销毁现有Selectize实例');
            try {
                selectElement.selectize.destroy();
            } catch (error) {
                console.warn('[PostStatus] ⚠️ 销毁Selectize失败:', error);
            }
        }
        
        // 填充群组选项
        console.log('[PostStatus] 📋 填充群组选项');
        const groupCount = await this.populateGroupOptions();
        console.log(`[PostStatus] 📊 初始加载了 ${groupCount} 个群组`);
        
        // 初始化Selectize
        try {
            console.log('[PostStatus] 🎨 初始化Selectize控件');
            this.groupSelector = $("#selectmencionagrupos").selectize({
                maxItems: 5,
                placeholder: getPostStatusText('selecionegruposparamencionar') || '选择要@提及的群组',
                onChange: (value) => {
                    console.log('[PostStatus] 👥 群组选择变化:', value);
                },
                sortField: [{field: "text", direction: "asc"}],
                plugins: ["remove_button", "restore_on_backspace"],
                create: false,
                persist: false,
                openOnFocus: true,
                dropdownParent: 'body'  // 将下拉菜单附加到body，避免被对话框overflow裁剪
            });
            
            if (this.groupSelector && this.groupSelector[0] && this.groupSelector[0].selectize) {
                console.log('[PostStatus] ✅ 群组选择器初始化成功');
                // 刷新选项以确保显示正确
                this.groupSelector[0].selectize.refreshOptions();
            } else {
                console.error('[PostStatus] ❌ Selectize初始化失败：实例无效');
            }
        } catch (error) {
            console.error('[PostStatus] ❌ 初始化Selectize时出错:', error);
            console.error('[PostStatus] 错误堆栈:', error.stack);
        }
    }

    /**
     * 安全获取属性（避免触发getter导致栈溢出）
     */
    safeGetProperty(obj, prop, defaultValue = '') {
        try {
            if (obj && Object.prototype.hasOwnProperty.call(obj, prop)) {
                return obj[prop];
            }
            // 尝试直接访问（某些属性可能不在hasOwnProperty中）
            if (obj && obj[prop] !== undefined) {
                return obj[prop];
            }
            return defaultValue;
        } catch (e) {
            return defaultValue;
        }
    }

    /**
     * 填充群组选项 - 与消息群发功能保持一致的群组获取方式
     */
    async populateGroupOptions() {
        const selectElement = document.getElementById("selectmencionagrupos");
        if (!selectElement) {
            console.warn('[PostStatus] Select element not found');
            return 0;
        }

        console.log('[PostStatus] 🔍 开始加载群组列表（与消息群发一致）...');

        // 清空现有选项
        selectElement.innerHTML = '';

        let groupCount = 0;
        const foundGroups = new Map(); // 使用Map避免重复

        // 🔥 方案1: 优先使用 ContactExportFix 安全方法（与消息群发一致）
        if (window.ContactExportFix && typeof window.ContactExportFix.safeGetAllGroups === 'function') {
            console.log('[PostStatus] 🚀 使用 ContactExportFix 安全方法');
            try {
                const groups = await window.ContactExportFix.safeGetAllGroups();

                if (groups && groups.length > 0) {
                    console.log(`[PostStatus] ✅ 安全方法成功获取 ${groups.length} 个群组`);

                    groups.forEach((g) => {
                        try {
                            const groupId = g.group_id || g.id || '';
                            const groupName = g.name || g.subject || 'Unknown Group';

                            if (groupId && !foundGroups.has(groupId)) {
                                foundGroups.set(groupId, groupName);
                            }
                        } catch (e) {
                            console.warn('[PostStatus] 处理群组时出错:', e.message);
                        }
                    });

                    console.log('[PostStatus] ✅ ContactExportFix 群组处理完成:', foundGroups.size);
                }
            } catch (error) {
                console.warn('[PostStatus] ContactExportFix 获取群组失败，尝试降级方案:', error);
            }
        }

        // 🔥 方案2: 使用 WPPBridgeClient（降级方案）
        if (foundGroups.size === 0 && window.WPPBridgeClient) {
            console.log('[PostStatus] 🚀 使用 WPPBridgeClient 方法');
            try {
                // 等待桥接客户端就绪
                if (!window.WPPBridgeClient.isReady) {
                    console.log('[PostStatus] ⏳ 等待桥接客户端就绪...');
                    const maxWaitTime = 3000;
                    const startTime = Date.now();

                    while (!window.WPPBridgeClient.isReady && (Date.now() - startTime < maxWaitTime)) {
                        await new Promise(resolve => setTimeout(resolve, 100));
                    }

                    if (!window.WPPBridgeClient.isReady) {
                        throw new Error('桥接客户端等待超时');
                    }
                }
                
                console.log('[PostStatus] 🚀 调用 WPPBridgeClient.getAllGroups()...');
                const groups = await window.WPPBridgeClient.getAllGroups();
                
                if (Array.isArray(groups)) {
                    console.log('[PostStatus] ✅ WPPBridgeClient.getAllGroups() 返回:', groups.length, '个群组');

                    groups.forEach((g) => {
                        try {
                            if (!g) return;

                            let chatId = '';
                            if (g.id) {
                                if (typeof g.id === 'string') {
                                    chatId = g.id;
                                } else if (typeof g.id === 'object') {
                                    chatId = g.id._serialized || g.id.user || String(g.id);
                                }
                            } else if (g.group_id) {
                                chatId = String(g.group_id);
                            }
                            
                            chatId = String(chatId);

                            if (!chatId) return;
                            if (!chatId.includes('@g.us') && !chatId.includes('@c.us')) {
                                chatId = chatId + '@g.us';
                            }
                            if (!chatId.includes('@g.us')) return;

                            const name = g.name || g.subject || g.formattedTitle || 'Unknown Group';

                            if (!foundGroups.has(chatId)) {
                                foundGroups.set(chatId, name);
                            }
                        } catch (e) {
                            console.warn('[PostStatus] 处理WPPBridgeClient群组时出错:', e.message);
                        }
                    });

                    console.log('[PostStatus] ✅ WPPBridgeClient 群组处理完成:', foundGroups.size);
                }
            } catch (error) {
                console.error('[PostStatus] ⚠️ WPPBridgeClient 获取群组失败:', error.message);
            }
        }

        // 🔥 方案3: 直接从 Store.Chat 获取（最后降级方案）
        if (foundGroups.size === 0 && window.Store && window.Store.Chat) {
            console.log('[PostStatus] 🚀 使用 Store.Chat 直接获取群组');
            try {
                const chats = window.Store.Chat.getModelsArray?.() || 
                             Object.values(window.Store.Chat._models || {});
                console.log(`[PostStatus] Store.Chat找到 ${chats?.length || 0} 个聊天`);

                for (const chat of chats) {
                    if (chat.id && chat.id.server === 'g.us' && chat.isGroup) {
                        const chatId = chat.id._serialized || chat.id.toString();
                        const name = chat.name || chat.formattedTitle || 'Unnamed Group';
                        
                        if (!foundGroups.has(chatId)) {
                            foundGroups.set(chatId, name);
                        }
                    }
                }

                console.log(`[PostStatus] ✅ Store.Chat 成功获取 ${foundGroups.size} 个群组`);
            } catch (storeError) {
                console.warn('[PostStatus] ⚠️ Store.Chat 获取失败:', storeError.message);
            }
        }

        // 🔥 方案4: WUPE API（兼容旧版本）
        if (foundGroups.size === 0 && typeof WUPE !== 'undefined' && WUPE.wa) {
            console.log('[PostStatus] 尝试备用方法: WUPE.wa.allGroups()');
            try {
                if (typeof WUPE.wa.allGroups === 'function') {
                    const groups = WUPE.wa.allGroups();
                    console.log(`[PostStatus] WUPE找到 ${groups?.length || 0} 个群组`);
                    
                    if (groups && groups.length > 0) {
                        groups.forEach(group => {
                            try {
                                const groupId = group.id?._serialized || group.id;
                                if (groupId && String(groupId).includes('@g.us')) {
                                    const groupName = group.name || group.subject || groupId;
                                    foundGroups.set(groupId, groupName);
                                }
                            } catch (err) {
                                console.warn('[PostStatus] 处理群组时出错:', err);
                            }
                        });
                    }
                }
            } catch (error) {
                console.warn('[PostStatus] ⚠️ WUPE方法失败:', error.message);
            }
        }

        // 添加找到的群组到select
        if (foundGroups.size > 0) {
            // 按名称排序
            const sortedGroups = Array.from(foundGroups.entries()).sort((a, b) => 
                a[1].localeCompare(b[1])
            );
            
            sortedGroups.forEach(([groupId, groupName]) => {
                const option = document.createElement("option");
                option.text = groupName;
                option.value = groupId;
                selectElement.add(option);
                groupCount++;
            });
            
            console.log(`[PostStatus] ✅ 成功加载 ${groupCount} 个群组`);
        } else {
            // 没有找到群组
            console.warn('[PostStatus] ❌ 未找到任何群组');
            const option = document.createElement("option");
            option.text = getPostStatusText('nogroups') || '没有可用的群组';
            option.value = "";
            option.disabled = true;
            selectElement.add(option);
        }

        return groupCount;
    }

    /**
     * 初始化Tab切换和新功能事件
     */
    initializeTabSwitching() {
        // 定时发送开关
        $("#settings-checkmsgprog").on('click', () => {
            const isChecked = document.getElementById("settings-checkmsgprog").checked;
            if (isChecked) {
                $(".dataprogramada").show();
                // 更新按钮文本 - 支持新模态框和旧alertify
                const sendBtn = document.getElementById('postStatusSendBtn') || document.querySelector('.ajs-ok');
                if (sendBtn) {
                    sendBtn.innerHTML = '<i class="mdi mdi-calendar-clock"></i> ' + (getPostStatusText('agendar') || 'Agendar');
                }
            } else {
                $(".dataprogramada").hide();
                const sendBtn = document.getElementById('postStatusSendBtn') || document.querySelector('.ajs-ok');
                if (sendBtn) {
                    sendBtn.innerHTML = '<i class="mdi mdi-send"></i> ' + (getPostStatusText('enviar') || 'Enviar');
                }
            }
        });
        
        // Único/Repetir 按钮切换
        $("#btn-unico").on('click', function() {
            $(this).removeClass('btn-outline-primary').addClass('btn-primary');
            $('#btn-repetir').removeClass('btn-primary').addClass('btn-outline-primary');
            $('#repeat-settings').slideUp();
        });
        
        $("#btn-repetir").on('click', function() {
            $(this).removeClass('btn-outline-primary').addClass('btn-primary');
            $('#btn-unico').removeClass('btn-primary').addClass('btn-outline-primary');
            $('#repeat-settings').slideDown();
        });
        
        // 重复间隔按钮切换
        $('.repeat-interval').on('click', function() {
            $('.repeat-interval').removeClass('btn-primary').addClass('btn-outline-secondary');
            $(this).removeClass('btn-outline-secondary').addClass('btn-primary');
            
            const interval = $(this).data('interval');
            let unitText = '';
            switch(interval) {
                case 'minutes': unitText = getPostStatusText('minutos') || 'Minutos'; break;
                case 'hours': unitText = getPostStatusText('horas') || 'Horas'; break;
                case 'daily': unitText = getPostStatusText('dias') || 'Dias'; break;
                case 'weekly': unitText = getPostStatusText('semanas') || 'Semanas'; break;
                case 'monthly': unitText = getPostStatusText('meses') || 'Meses'; break;
            }
            $('#repeat-unit').text(unitText);
        });
        
        // Imagem/Vídeo 和 Texto 按钮切换
        $("#btn-media-type").on('click', function() {
            $(this).removeClass('btn-outline-secondary').addClass('btn-primary');
            $('#btn-text-type').removeClass('btn-primary').addClass('btn-outline-secondary');
            $('#media-upload-area').slideDown();
            $('#text-input-area').slideUp();
        });
        
        $("#btn-text-type").on('click', function() {
            $(this).removeClass('btn-outline-secondary').addClass('btn-primary');
            $('#btn-media-type').removeClass('btn-primary').addClass('btn-outline-secondary');
            $('#text-input-area').slideDown();
            $('#media-upload-area').slideUp();
        });

        // 群组提及开关
        $("#settings-checkmentiongroup").on('click', () => {
            const isChecked = document.getElementById("settings-checkmentiongroup").checked;
            if (isChecked) {
                console.log('[PostStatus] 📱 显示群组提及区域');
                $("#listadementions").show();
                
                // 显示加载提示
                const selectElement = document.getElementById("selectmencionagrupos");
                if (selectElement) {
                    selectElement.innerHTML = '<option disabled>正在加载群组...</option>';
                }
                
                // 延迟初始化以确保DOM已准备好
                setTimeout(() => {
                    console.log('[PostStatus] 🔄 初始化群组选择器');
                    this.initializeGroupSelector();
                    
                    let retryCount = 0;
                    const maxRetries = 6;  // 增加重试次数
                    
                    // 重试获取群组
                    const retryGetGroups = async () => {
                        retryCount++;
                        const selectElem = document.getElementById("selectmencionagrupos");
                        
                        if (!selectElem) {
                            console.warn('[PostStatus] ⚠️ Select元素不存在');
                            return;
                        }
                        
                        // 如果已经有群组，跳过
                        if (selectElem.options.length > 1) {
                            console.log(`[PostStatus] ✅ 已有 ${selectElem.options.length} 个群组，停止重试`);
                            return;
                        }
                        
                        console.log(`[PostStatus] 🔄 第 ${retryCount}/${maxRetries} 次尝试加载群组...`);
                        const groupCount = await this.populateGroupOptions();
                        
                        // 如果找到群组，更新selectize
                        if (groupCount > 0 && this.groupSelector && this.groupSelector[0] && this.groupSelector[0].selectize) {
                            console.log('[PostStatus] 🔄 更新Selectize选项');
                            try {
                                this.groupSelector[0].selectize.clearOptions();
                                Array.from(selectElem.options).forEach(option => {
                                    if (option.value) {
                                        this.groupSelector[0].selectize.addOption({
                                            value: option.value,
                                            text: option.text
                                        });
                                    }
                                });
                                this.groupSelector[0].selectize.refreshOptions();
                                console.log('[PostStatus] ✅ Selectize已更新');
                            } catch (error) {
                                console.error('[PostStatus] ❌ 更新Selectize失败:', error);
                            }
                        } else if (retryCount < maxRetries) {
                            // 继续重试
                            const nextDelay = retryCount * 500; // 递增延迟
                            console.log(`[PostStatus] ⏳ ${nextDelay}ms后继续重试...`);
                            setTimeout(retryGetGroups, nextDelay);
                        } else {
                            console.warn('[PostStatus] ❌ 达到最大重试次数，仍未找到群组');
                        }
                    };
                    
                    // 启动重试逻辑（只启动一次，后续由函数内部递归处理）
                    setTimeout(retryGetGroups, 500);
                }, 100);
            } else {
                console.log('[PostStatus] 📱 隐藏群组提及区域');
                $("#listadementions").hide();
            }
        });

        // Tab切换事件 - 使用Bootstrap的正确方式
        $('a[data-toggle="tab"]').on('shown.bs.tab', (e) => {
            const target = $(e.target).attr("href");
            if (target === '#agendados') {
                // 当切换到定时状态页面时，加载定时状态列表
                this.loadScheduledStatuses();
            }
        });
        
        // 直接点击事件作为备用
        $("#opcoes_item").on('click', (e) => {
            e.preventDefault();
            
            // 手动切换Tab状态
            $('.nav-link').removeClass('active');
            $('.tab-pane').removeClass('active show');
            
            $(e.target).addClass('active');
            $('#agendados').addClass('active show');
            $('#enviar_agora').removeClass('active show');
            
            // 加载定时状态列表
            setTimeout(() => {
                this.loadScheduledStatuses();
            }, 100);
        });
        
        // 发送/定时Tab点击事件
        $("#treinamento_item").on('click', (e) => {
            e.preventDefault();
            
            // 手动切换Tab状态
            $('.nav-link').removeClass('active');
            $('.tab-pane').removeClass('active show');
            
            $(e.target).addClass('active');
            $('#enviar_agora').addClass('active show');
            $('#agendados').removeClass('active show');
        });
    }

    /**
     * 初始化提示弹窗
     */
    initializePopovers() {
        if (typeof $ !== 'undefined' && $.fn.popover) {
            $('[data-toggle="popover"]').popover();
        }
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 直接设置事件监听器（外层已经有 setTimeout 了）
        this.setupTextInputEvents();
        this.setupColorAndFontEvents();
        this.setupNewTabEvents();  // 新版标签页事件
        this.setupHeaderButtonEvents();  // 头部按钮事件
    }

    /**
     * 设置新版标签页事件
     */
    setupNewTabEvents() {
        // 防止重复绑定
        if (this._tabEventsBound) {
            console.log('[PostStatus] 标签页事件已绑定，跳过 setupNewTabEvents');
            return;
        }
        this._tabEventsBound = true;
        
        console.log('[PostStatus] 设置新版标签页事件...');
        
        const tabs = document.querySelectorAll('.post-status-tab');
        console.log('[PostStatus] 找到新版标签页:', tabs.length);
        
        tabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                const targetTab = tab.dataset.tab;
                console.log('[PostStatus] 标签页点击:', targetTab);
                
                // 移除所有active类
                document.querySelectorAll('.post-status-tab').forEach(t => {
                    t.classList.remove('active');
                });
                
                // 添加active到当前标签
                tab.classList.add('active');
                
                // 切换内容区域（如果使用旧版Bootstrap标签页结构）
                const oldTabPanes = document.querySelectorAll('.tab-pane');
                if (oldTabPanes.length > 0) {
                    oldTabPanes.forEach(pane => {
                        pane.classList.remove('active', 'show');
                    });
                    
                    // 映射新标签名到旧ID
                    const tabMap = {
                        'enviar-agora': '#enviar_agora',
                        'agendamentos': '#agendados',
                        'rankings': '#rankings',
                        'atividades': '#atividades',
                        'analytics': '#analytics'
                    };
                    
                    const oldTabId = tabMap[targetTab];
                    if (oldTabId) {
                        const targetPane = document.querySelector(oldTabId);
                        if (targetPane) {
                            targetPane.classList.add('active', 'show');
                            console.log('[PostStatus] ✅ 已切换到:', oldTabId);
                            
                            // 根据标签页加载相应内容
                            if (targetTab === 'agendamentos') {
                                this.loadScheduledStatuses();
                            } else if (targetTab === 'rankings') {
                                this.loadRankingsData();
                            } else if (targetTab === 'atividades') {
                                this.loadActivitiesData();
                            } else if (targetTab === 'analytics') {
                                this.loadAnalyticsData();
                            }
                        }
                    }
                }
            });
        });
        
        // 🆕 绑定清除活动按钮事件
        const clearActivitiesBtn = document.getElementById('clear-activities-btn');
        if (clearActivitiesBtn) {
            clearActivitiesBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleClearActivities();
            });
        }
        
        console.log('[PostStatus] ✅ 新版标签页事件设置完成');
    }
    
    /**
     * 处理清除活动记录
     */
    handleClearActivities() {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: getPostStatusText('confirmClear') || '确认清除',
                text: getPostStatusText('clearActivitiesConfirm') || '确定要清除所有活动记录吗？',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#d33',
                cancelButtonColor: '#3085d6',
                confirmButtonText: getPostStatusText('confirm') || '确定',
                cancelButtonText: getPostStatusText('cancel') || '取消'
            }).then((result) => {
                if (result.isConfirmed) {
                    // 使用 ActivityLog 组件清除
                    if (window.activityLog) {
                        window.activityLog.clearActivities();
                    }
                    // 同时清除本地存储
                    localStorage.removeItem('whatsup_status_activities');
                    localStorage.removeItem('postStatusActivities');
                    
                    // 重新加载活动记录
                    this.loadActivitiesData();
                    
                    Swal.fire({
                        icon: 'success',
                        title: getPostStatusText('success') || '成功',
                        text: getPostStatusText('activitiesCleared') || '活动记录已清除',
                        timer: 2000,
                        showConfirmButton: false
                    });
                }
            });
        } else {
            if (confirm(getPostStatusText('clearActivitiesConfirm') || '确定要清除所有活动记录吗？')) {
                if (window.activityLog) {
                    window.activityLog.clearActivities();
                }
                localStorage.removeItem('whatsup_status_activities');
                localStorage.removeItem('postStatusActivities');
                this.loadActivitiesData();
            }
        }
    }

    /**
     * 设置头部按钮事件
     */
    setupHeaderButtonEvents() {
        console.log('[PostStatus] 设置头部按钮事件...');
        
        // 刷新按钮
        const btnRefresh = document.getElementById('btn-refresh-header');
        if (btnRefresh) {
            btnRefresh.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('[PostStatus] 刷新统计数据');
                this.refreshStatsDisplay(this.getStatusStats());
            });
        }
        
        // 设置按钮
        const btnSettings = document.getElementById('btn-settings-header');
        if (btnSettings) {
            btnSettings.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('[PostStatus] 打开设置');
                // TODO: 打开设置界面
            });
        }
        
        // 关闭按钮
        const btnClose = document.getElementById('btn-close-header');
        if (btnClose) {
            btnClose.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('[PostStatus] 关闭对话框');
                this.handleClose();
            });
        }
        
        console.log('[PostStatus] ✅ 头部按钮事件设置完成');
    }

    /**
     * 设置拖拽上传事件
     * 
     * 注意：setupTabEvents 函数已被删除，因为它的功能已被 setupNewTabEvents 完全覆盖。
     * 如果需要支持旧版 alertify 标签页，请在 setupNewTabEvents 中添加相应的逻辑。
     */
    setupDropzoneEvents() {
        const dropzone = document.getElementById('postStatusDropzone');
        const fileInput = document.getElementById('postStatusFileInput');
        
        if (!dropzone || !fileInput) return;

        // 点击上传
        dropzone.addEventListener('click', () => {
            fileInput.click();
        });

        // 文件选择
        fileInput.addEventListener('change', (e) => {
            this.handleFiles(e.target.files);
        });

        // 拖拽事件
        dropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropzone.classList.add('dragover');
        });

        dropzone.addEventListener('dragleave', (e) => {
            e.preventDefault();
            dropzone.classList.remove('dragover');
        });

        dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropzone.classList.remove('dragover');
            this.handleFiles(e.dataTransfer.files);
        });
    }

    /**
     * 处理文件添加
     */
    handleFileAdded(file) {
        // 文件类型检查和预览生成
        const fileType = file.type.split('/')[0];
        
        // 设置文件预览样式
        $(file.previewElement).find(".dz-image").attr("style", 
            "border-radius:20px; background:#999; background:linear-gradient(to bottom, #eee, #ddd)");
        
        setTimeout(() => {
            $(".dz-details").attr("style", 
                "padding-bottom: 0px;opacity:1;-webkit-transition:'';-moz-transition:'';-ms-transition:'';-o-transition:'';transition:''");
        }, 100);

        // 根据文件类型设置不同的预览
        if (fileType === 'audio') {
            this.setupAudioPreview(file);
        } else if (fileType === 'video') {
            this.setupVideoPreview(file);
        } else if (fileType === 'image') {
            this.setupImagePreview(file);
        }
    }

    /**
     * 设置音频文件预览
     */
    setupAudioPreview(file) {
        const audioIconSrc = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAACXBIWXMAAAsTAAALEwEAmpwYAAAHDklEQVR4nO1b+0/TVxRny7af9s6y3/f4A7Zk+zscsi1uUUymoOgypEBhDgRNZlSGS5YJ+IDNoKLMR/l+y0OdOh84UCbQ+63MF5DMiFAQcaAgwtk5t+2Xlpa2tue2GHaSEy7fe++55/O570eTkhRL9pGOt6268alVM4ryNKMmTxd/5elGN/5/D/9/TCrD+I3irLo4gN825GkihfKq9k+J5GviYwSy3aoJgUCmERxEpZhX2tBFaa7N8VGicYWUoobrr6KzOVh7V6MGHEaRVCeVkWvreiXReE3JajLeRMc2epqxEuABRMiyRHG+3fFG4pADPIdOpKIzA/ECHqSLDKEPmUVF8HxcsefXGe9jU29OGPCArmFcyGkQ78UFfJ7uSMZChxMNOlDFA+yKS5QBp2aGtf5j4oGGJaKUvUsU1Rovyfk54eAiJmF/elvbi3zgNVHP6WCurRPW7mqEtNKDUilM31hJ0Ax77CTgSI+j/F5OxzJ2aJCSVgCLlmX7aUp6IcbprCRQq42pO3D3+bTSQwHAZ2taaS13lyiJCny+3fkZpyPrqs/BotScsARQmnX7zrOSgNP2F08FnuZUrP37nE4sKygLD96jqYXlvK0AseCq8d3I0NMKT8EiJyWtMGICaDzgLh9XjecIW1j8mHAle+GoETV/n26gwgdcMS4PCZ42NjiHupQQECl4j6rwAbU/81j766Fqf5OigucLATQebAgK3r2fV7elnT8EiKGg5wnyMENVofOJAF2eJ1iCESAWDAG6cPqBpzM8lQXONwKk2pwfztS+LrYvOAJ8l8g49RkLjgBNtEvwdPYe09H1s0vAtEX7+60kurSIQ3ObfwSgWu1iMTX/4gVLgG4UJrmvqxYmAdgN9uH8b7RxGTx9wwUTT6bw7wA7AaFsx9ACLtH6v5fL4JOpaSCZxL/cBISyHYN2J7lvV3gM+go3AaFsR6/CRYugiQVLgCbG/yeAswtM4iDlle/qnf4ExHAiRLa8QmWwEUBdgHMQHHwwZjq65fdrfnGLV6yPmABK65t366nrpl3XyCgjATgIck6DN/uGTEcrW3r84pZYtkZMwBLLNr+8VS29pt0bdwbZCJDTIOed3/H2W6ajF7tdfnErtx+M+F5gZekhv7x/9gyadhvbb/IRoBnVSfLxEpPBH/RW09HR8Ukoauwy477eewqWFuwIC35pYZlM681X3NQFYxOTpt0SvYWvC2iigMaAFC6DmfvOQv/9UdNZWr1543KOXoFVZTZI3bQbkld8GwCevi3ftEemobTefH/cdJn27g7/K8tgI0B3JLNuh7MPX4aKpkumw1PT01DV2mvGr6tphvQdNkj7+Sgs/75KtghSCtM3iqM03vR7sO+TDa+UNbRCzuE2nuaviym5HeY+D8zYaYdrt2dq7eHjJ1De3G3GZx1qgdWYhsD6Kn2jOG+6CsxDeb3S9c8AZOyqZ6t9JOCKkiMxApFd1eg3JdI6Xjf6YL3dszbQBFh+uwSZBy5IpTB9ozhKozv7zLW/e+obA0tlA1hqWxkJMLaZBNAjRC7DpGsqj8PGg6dhePQR+IprdAJs4g5sPnktIM9mXDdQHKXxFbJRXHNK2uT0McdufKDsWNxa54DVFfVg/bUJevqHYbZQ3T7AWeL2/Yeoj2R4OiAVYN570sbqnWjL5uBs/v7H4iouRmgkp36dUa5B9ZkOGBkbDwIxuIyOT8CRi05YU6FJG76zAgsBwS5G6LqI+2rMauuENXua5CCXubseiWgHR+9deOyzZ/AKfevs6ZNpvtntHiQpr5X97dAcV2OewXAja2HuAiGr5qLfyL+qrA6OX5lZ31OYvpkzQoUOmfvPmwMja6XQOeBcQm9vVT19pXGBiFhbdRJWldfBseZOkwAK07e1VSdkGkqrxAfduJt3su21OQkgwdXRVyoKn62NHT0mARSOR5m5mlgWErwUehqnGxeUE+CY2eFRWHV5OMifjeiJDImKR1IJJmA48kdSHuG8Mdp2+joMjvkvcEIJpaU8bLVPN0DRCD085nDAjkvbpxXKw0KAZmyNCrwUOR6IX2J1YsuJqzAwMhYetUdoS015YidA7I/55Tg9OI71sTRteGbv/tJ+OgxfFpdJpfDseMoTIwE634vxM2dewPVBZbTO5B5rD7oFnkspLeWJus9rRjUbeFPkb4SMEpZ+qUrpYIf6fKTTXTSSqzk/iecvxCKvdTGCK8jPlQH3FZpT6e1tokH7gD+bXdfxTlzAm+L52Rw60J/AJj+UbzfSlTb5cEJvbz2/9WW7Ygtb47oYpF1d2I1NPKWo1niZDhpUvjhz/xbZyKKyEo03pNAjRHS4BAnpoOPnGGp6ip6z0QFmwBnesyJ09k5rcbqFoZUZ1uBlJOYWdRm6mpfX8xSW34zL9G7HndaRbJ7bK5T/AP662/JM2pB6AAAAAElFTkSuQmCC";
        
        $(file.previewElement).find(".dz-image img").attr("src", audioIconSrc);
        $(file.previewElement).find(".dz-image img").attr("style", "width:40%;display:block;margin-left:auto;margin-right:auto;margin-top:15px;");
        $(file.previewElement).find(".dz-filename").hide();
        $(file.previewElement).find(".dz-size").empty();
        $(file.previewElement).find(".dz-size").attr("style", "margin-bottom: 0px;padding-top: 38px;");
        $(file.previewElement).find(".dz-details").append(`<div class="dz-id" data-dz-id="${file.upload.uuid}" style="display: none;"></div>`);
        $(file.previewElement).find(".dz-size").append(`<strong style="font-size: 0.7rem;">${getPostStatusText('corfundostatus') || 'Background Color'}:</strong>`);
        $(file.previewElement).find(".dz-size").append(`<input class="form-control ml-1 mt-1" type="color" value="#3051d3" id="${file.upload.uuid}" style="width:52px;height: 25px;margin-left: 23px !important;padding: 2px;">`);
    }

    /**
     * 设置视频文件预览
     */
    setupVideoPreview(file) {
        const videoIconSrc = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAAXNSR0IArs4c6QAAC6BJREFUeF7lW3l0lNUV/91v9iwkobIkiFaMAZwESqS1VYtylHqUJCxaKlQROZZTW21Yk7EVMmzHZAg72lpaxFaIohVJAlXQpgXraQsRSDIUBEJYjED2mGQmmcl3e75JmOQLM/lmhgmE9P1DeO++u/zeffd77747hB5uCz84OlDQqMcBMBJ4BMBxgBDFzJFECJPEM6OBiGoBsYaJT5CoOk5gq9PZeiB76ujLPaki9QRzU27Jd1kQp7NIEwgwgigwOczMgJWI9rLIOZZJCYeCrW9ginnQwrznZD+b0z4HoNkgjAy2oi5+xMcg4k1mzRuWSSO+CYaMawZg3kfW/lonp7KIl4gQFQyllHgwo0Yg3gDi9ZlJo2qU6LsbDxwAZkrPtz7DTNlEPOBalAh4LnM1CMsMhfEbzWYSA+ETEACmXdZYFvgtAPcFIjTYc5jwTxb42VWPJ5z2l7ffAJjyiqcwaAuASH+F9Sw9fwOiOVlJ8e/4I8dnAMxmFmyJ1tUgzPVHwA2gXWMoNC7ydUv4BIB5h1XbFNK6lViYfgMMCkTk9ppo+6zfjx3rUJqsCIDLeL24k4geV2LWu8Zpd020bYoSCN0DIEX6XOtWCJjZu4zzTRsmMSfkUMLT3W2HbgFIzy1Z29v2vHSmHBCqQ7ia8fnfD0Cl1qB/nBGCVucZFaLsrCTjIm+QeQXAlG/9MTPv8A3rnqNyNDXi1igDEodF49ZIA26NMECnFpCW/Ra+LCp2CQ4dPARDx/3IqxLEmJGZEp/jicAjAIv2FN8pOIVCEEf0nGlXc2aHA42Vl2CvqYStqhLNNZXQ61R4zfJrRBi07gkFhcexfv0fpWtUWx8R4ibPgKDpoJFxZ6ojoTUxM2lUaVepVwPQdsL7rKcPOVqVgJgIPYZEGDAkQo/B4TpYNmxF2Un5WSZ1/s8x/juxbr3tLQ7MmrsS9oYGmS2xE5KhjrrFuxeIOJCZYnwQRO2otWPXdYYpt+R5JmwO6sqLIux1NbBVV6K5ugJxt0fD9FwyhE6XxF0HjuLNzX+WiR0ZPxwrFz0vo1v++jso/Jf8UnjnXcMwfspkfFbW/bWACbMsSfHSCdbdZB7gutg4xBMAeYdSARmJ4S1hOgyNNIBa7Pgg5y9orq2C2NrqmqnWqLEhezFiokLdnC7VNuKlRSvR0tzi7lOrVViTacJtAzvuVyWnzmPxio1gsePYL920s19NRyOrsP1wudK6XW52OoavmzKm9gqhDABTXskyBhYrcek87mxqgq2mEveNisX374rBkEg99GqVlOTA0k05OHKwUMbu6Wen4cmHv+fuk/xx+ca38cXBIzK6n0yfjOmPPSDre26hBTWX5fmRqU8mYWbKQ6hubIal4JSy6kwZWSnGZVcBIN3nm5zNZd1eaZnRePlr2KoqXIHKXl0Jp60Jt995B1Yv/gXUQgee+4+ewprVv5MpFB0TjXXLU6HTqN39//jiONau+4OMblDMIGxYPk9Gt/m9vdidt1dGN2DQAGxcuQB6rRotzla8+ulJ2Bxtnua1MVcza759JZ/g1jg9t3ghiFZ1MxFnC/bAVilfARIEZK5Mw/AhHbumvsmOF9OzUF8nz1msXDofxjti3CIabM140bQKtTVuj3SNLV2SitGxQzu2SFUtXkizQHS0bxEiaEJCMe6RcYjoH4Wyy7W4VGdHeMxtyh7QRrEgKzl+jfSHG4C03OJiIor3xsFeXYGyT/KvGn708YfxwlOPyfo3/CkXf/tkv6xvwqPj8cufTpT1vbZtN/Z9XCDrG//IOKTOTJFtkd+sexul58qhCQuHJjQM6tAwSMB3biQQImLuuKrfoz3Ex7KSEoxuAFw5PMJ/uoOvpb4OpR99ICOJiIrApsw0hBs6TmElpV/hFfNaGV14RD+8npWO8JAOuuPnLuLlJWtkAS0sLBQrMuai3taMcxV1OFtRi9MXq9Fo7wiOLqUJUGl0UOn0UGu0UOkMrhOha8DHRiIlZk4yHnbNSM8vWgMW5nU312m3oXTP+xCdTjfZwgVz8MDoOPf/Hc5WpGasR/l5eTSeN/d5PJg4wk3nbBUxb+lGfHXha9dqasP6tf3brx9IMqRLU2k0bcZqJYN1ELRaEMk9wEe7O8jaj8htAOQVlQCCyyW8NdHpwNlPd6O5ru1bO/qeUTCnzuzYQwBy/voZ3s35UMZidGICzHOfhQTO+Yo6lF2uwdHSr3DsTDlUesNV4gSVBmqttKp6qHV610p3dXe/jfU0QeQjWZMSxpCUt1ephYtKqWvp21v68U44vql3edqEh+/DnBmTIH2vpXahshapaZlodTpdrFSGENeeTbw3EXYWUF5dD1GUHcIgqFQuA9U6HVTS6mr1IFUbvx5vzOwk7UBKy7M+SeD3lARWFB9C1X/bLh9X2tSk8Xhm2kRcrm3Ab3fsxenzF11GewtSkpEug7WS0XoIHtxdSY9gjjPxE2TKKzYzKEOJ8ancd+G0N8nItHodhtx7P5qa5YkXd5CSDJWMllzZzyClpE8wxpmwhNLzSqRr4lNKDE/m5qDVbpeTSce9TpE3JMSAZRnzEBvdX0ZXVlGPV5auRUO9/FwQEhqCZRnzETtYnl/1l37/4RNYv+kttDpaMGLac0qmuMdJ5G20KLfkkEC4R2nWhc8/RcOFczIyp6PZFZWlFixjrsV4SQ9/ABCBg2TKLS5jotuVAKi7cAb1Z0+5QZDQdjpaoA/tB4PBAPMrL2L40EEyNqfLK5CxYhMaGhpl/cGiL/h3MTa+sU32afYHAIDOUHpucRWI5D7rAQ1bbRXs9TUo25frHtVo9QiP7N9rjPfXAwCupLS84mYCeUmldEKCGba6apzY2XZnV6u1vc74u+NHQLz7B0rO3DHO3Ow7AO3Tju940/VXsNzY323iye0lfeJGxsE8fxaW7TvpHwC+boErXCUAeqvxITotTPlW3wGQtoCvQbAzAH5IuO6kfgdBXz+DfREA12cwLb9ouz9vfldiwHVfWh8F+uMBItPb0l0gg8BmH/mjLwEAYDGZckueYML7/48AEHiqz9fhvhYDGCy2QjvIlRBRygd29o6+sgUY4mFL8qhEn1Nifc8DaJUl2ZjW5gG7iseSQAd9iQN9xQNEgcasmmg84nNavE95QNe0uGSc4sNIl7uAL95yI2h8PAd4eBjZdTwc5DyrVO15028Bb09jLi/IL1kKxpLuVu5mB0DKA1qS4pdfsVH+OpxfFCWKqhPdlb7ezAAwcIn09uFZE8bWeQRA6jTlF89mJqn+xGO7qQFgnmlJSZBVYXgskUnbbT1AjPs9IfDlh9sgtsjf6m5EsPMkU6XV4a7JMzyqw8z7LcnxDymWyEizuyuSulR0EHWlX/Y6ECTjw4fFYvCojuKLTkjUEon3+FYk1T7L24tRXflZSO+EvbFJ74oRQ65OcEsvQJakBPnTdrsB3RdK5pWsBjC/s7EOWxOaaip6HQiS8SHfGgCNPqTr2liykuPTvS2YcqnsbusWMGb1xhX3QafthkLjMwGXykoC5hw6pIks1314sxVLE5BfHW2fem3F0u0QmwsK1LaGgW8APNsH1G84iZTqqouxzVYyXlLU95oSqYJ09zELmBfecAu9KSD9yo5oVVaS0dT1cxdYDPAwKy3v2GSwuEXpznDdQWKuB/CzrJQEvwq8ffeAThaZ8ouGoVXYygJ+eN0N9SBQOuSIEGdlp4w+468+AQHgEtL+szkAUm3hQH8FB4WeuZoEejlzonGzry7fVW7gALRzmrvzcKROpf0VIKb68cocDMMZLL1oryedfUPni00gvK8ZgCtCzTusYTYDzwHE2UoVZ4Eo2uZ0XCKAtujttNk8zSivlw+QadAA6CzftMs6hlWYwSJPAHECIbCiPil1TSKKWBD2sYDtUg4vQDu9TusRADpLW5B34hYVtYwjprsBjAQjjoH+BI7k9p/PE6OBQbUEVBPzCRbI9fN5B7QHVicPrwy20Z35/Q9wPx+CPuZHqQAAAABJRU5ErkJggg==";
        
        $(file.previewElement).find(".dz-image img").attr("src", videoIconSrc);
        $(file.previewElement).find(".dz-image img").attr("style", "width:40%;display:block;margin-left:auto;margin-right:auto;margin-top:15px;");
        $(file.previewElement).find(".dz-size").empty();
        $(file.previewElement).find(".dz-size").attr("style", "margin-bottom: 0px;padding-top: 38px;");
        $(file.previewElement).find(".dz-size").append(`<strong style="font-size: 0.7rem;">${getPostStatusText('msgastatusconfig1') || 'Caption'}</strong>`);
        $(file.previewElement).find(".dz-filename").empty();
        $(file.previewElement).find(".dz-details").append(`<div class="dz-id" data-dz-id="${file.upload.uuid}" style="display: none;"></div>`);
        $(file.previewElement).find(".dz-filename").append(`<input data-dz-name="" id="caption_${file.upload.uuid}" type="text" placeholder="${getPostStatusText('msgastatusconfig2') || 'Enter caption'}" class="form-control" required="" style="width: 100%;max-width: 720px;height: 25px;padding-left: 4px;font-weight: 400;">`);
    }

    /**
     * 设置图片文件预览
     */
    setupImagePreview(file) {
        $(file.previewElement).find(".dz-filename").empty();
        $(file.previewElement).find(".dz-filename").append(`<input data-dz-name="" id="caption_${file.upload.uuid}" placeholder="${getPostStatusText('msgastatusconfig2') || 'Enter caption'}" type="text" class="form-control" required="" style="width: 100%;max-width: 720px;height: 25px;padding-left: 4px;font-weight: 400;">`);
        $(file.previewElement).find(".dz-details").append(`<div class="dz-id" data-dz-id="${file.upload.uuid}" style="display: none;"></div>`);
        $(file.previewElement).find(".dz-size").empty();
        $(file.previewElement).find(".dz-size").attr("style", "margin-bottom: 0px;padding-top: 38px;");
        $(file.previewElement).find(".dz-size").append(`<strong style="font-size: 0.7rem;">${getPostStatusText('msgastatusconfig1') || 'Caption'}</strong>`);
    }

    /**
     * 加载定时状态列表（从API按需获取）
     * 只在点击"已定时"标签时调用，不后台轮询
     * 添加防抖和缓存机制避免重复请求
     */
    async loadScheduledStatuses(forceRefresh = false) {
        // 防抖：如果正在加载中，直接返回
        if (this._loadingScheduledStatuses) {
            console.log('[PostStatus] ⏳ 定时任务正在加载中，跳过重复请求');
            return;
        }
        
        // 缓存：如果5秒内已加载过且不是强制刷新，使用缓存
        const now = Date.now();
        if (!forceRefresh && this._lastScheduledStatusesLoad && (now - this._lastScheduledStatusesLoad < 5000)) {
            console.log('[PostStatus] 📦 使用缓存的定时任务数据（5秒内）');
            return;
        }
        
        this._loadingScheduledStatuses = true;
        
        try {
            const container = document.getElementById('scheduled-status-list-container');
            
            // 🔧 修复：等待 statusScheduler 初始化完成（最多等待2秒）
            if (!window.statusScheduler) {
                console.log('[PostStatus] ⏳ 等待 statusScheduler 初始化...');
                for (let i = 0; i < 10; i++) {
                    await new Promise(resolve => setTimeout(resolve, 200));
                    if (window.statusScheduler) {
                        console.log('[PostStatus] ✅ statusScheduler 已就绪');
                        break;
                    }
                }
            }
            
            // 🔧 同步统计数据：从 scheduler 获取真实的待发送数量
            if (window.statusScheduler) {
                const schedulerStats = window.statusScheduler.getStatistics();
                const localStats = this.getStatusStats();
                
                // 如果本地统计与 scheduler 不一致，更新本地统计
                if (localStats.pendingScheduled !== schedulerStats.pending || 
                    localStats.totalScheduled !== schedulerStats.total) {
                    console.log('[PostStatus] 🔄 同步统计数据:', {
                        local: { pending: localStats.pendingScheduled, total: localStats.totalScheduled },
                        scheduler: { pending: schedulerStats.pending, total: schedulerStats.total }
                    });
                    localStats.pendingScheduled = schedulerStats.pending;
                    localStats.totalScheduled = schedulerStats.total;
                    this.saveStatusStats(localStats);
                    this.refreshStatsDisplay(localStats);
                }
            }
            
            // 🆕 优先使用新的 ScheduledStatusList 组件
            if (container && window.ScheduledStatusList && window.statusScheduler) {
                if (!this._scheduledStatusList) {
                    this._scheduledStatusList = new window.ScheduledStatusList();
                }
                
                // 等待组件初始化完成（现在是异步的）
                const initSuccess = await this._scheduledStatusList.init(container);
                
                // 检查组件是否正确初始化
                if (initSuccess && this._scheduledStatusList.scheduler) {
                    this._scheduledStatusList.render();
                    this._lastScheduledStatusesLoad = Date.now();
                    this._loadingScheduledStatuses = false;
                    console.log('[PostStatus] ✅ 使用 ScheduledStatusList 组件加载定时任务');
                    return;
                } else {
                    console.warn('[PostStatus] ScheduledStatusList 组件初始化失败，使用备用方案');
                }
            }
            
            // 🆕 如果 statusScheduler 存在但 ScheduledStatusList 不存在，也尝试使用组件
            if (container && window.ScheduledStatusList && !window.statusScheduler) {
                console.log('[PostStatus] ⏳ statusScheduler 不存在，尝试初始化组件并等待...');
                if (!this._scheduledStatusList) {
                    this._scheduledStatusList = new window.ScheduledStatusList();
                }
                
                // 组件会自己等待 scheduler
                const initSuccess = await this._scheduledStatusList.init(container);
                
                if (initSuccess && this._scheduledStatusList.scheduler) {
                    this._scheduledStatusList.render();
                    this._lastScheduledStatusesLoad = Date.now();
                    this._loadingScheduledStatuses = false;
                    console.log('[PostStatus] ✅ 组件等待后成功加载定时任务');
                    return;
                }
            }
            
            // 🆕 如果有容器但组件不可用，使用备用方案
            if (container) {
                this._loadingScheduledStatuses = false;
                await this.loadScheduledStatusesFallback(container);
                this._lastScheduledStatusesLoad = Date.now();
                return;
            }
            
            // 备用方案：使用旧的表格方式
            const tbody = document.getElementById('insereakipow');
            if (!tbody) {
                this._loadingScheduledStatuses = false;
                console.warn('[PostStatus] 定时任务容器不存在');
                return;
            }

            tbody.innerHTML = '<tr><td colspan="4" class="text-center">加载中...</td></tr>';
            
            console.log('[PostStatus] 📡 从API加载定时任务...');
            
            // 🆕 优先使用本地调度器
            let statuses = [];
            if (window.statusScheduler) {
                const tasks = window.statusScheduler.getTasks('pending');
                statuses = tasks.map(task => ({
                    task_id: task.id,
                    scheduled_time: task.nextExecutionTime,
                    type: task.type,
                    text: task.content,
                    status: task.status,
                    repeat: task.repeat
                }));
            } else if (window.scheduledStatusAPI) {
                // 检查API客户端是否可用
                const response = await window.scheduledStatusAPI.getPendingStatuses();
            
                if (!response.success) {
                    throw new Error(response.error || '加载失败');
                }
            
                statuses = response.data || [];
            } else {
                throw new Error('调度器和API客户端都未初始化');
            }
            
            // 更新缓存时间
            this._lastScheduledStatusesLoad = Date.now();
            this._cachedScheduledStatuses = statuses;
            
            tbody.innerHTML = '';
            
            if (statuses.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">暂无定时任务</td></tr>';
                console.log('[PostStatus] ℹ️ 没有定时任务');
                return;
            }
            
            // 按计划时间排序
            statuses.sort((a, b) => a.scheduled_time - b.scheduled_time);
            
            // 渲染列表
            statuses.forEach(status => {
                const date = new Date(status.scheduled_time);
                const dateStr = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
                
                const row = document.createElement('tr');
                const statusName = status.text ? status.text.substring(0, 30) + '...' : 'Media Status';
                const statusBadge = status.status === 'pending' ? '<span class="badge badge-warning">待执行</span>' : 
                                   status.status === 'completed' ? '<span class="badge badge-success">已完成</span>' :
                                   '<span class="badge badge-danger">失败</span>';
                
                row.innerHTML = `
                    <td>${statusName}</td>
                    <td>${dateStr}</td>
                    <td>${statusBadge}</td>
                    <td><button class="btn btn-sm btn-danger btn-delete-scheduled" data-task-id="${status.task_id}">删除</button></td>
                `;
                
                tbody.appendChild(row);
                
                // 使用事件监听器代替内联onclick（CSP兼容）
                const deleteBtn = row.querySelector('.btn-delete-scheduled');
                if (deleteBtn) {
                    deleteBtn.addEventListener('click', (e) => {
                        e.preventDefault();
                        const taskId = e.target.getAttribute('data-task-id');
                        this.removeScheduledStatusById(taskId);
                    });
                }
            });
            
            console.log(`[PostStatus] ✅ 从API加载了 ${statuses.length} 个定时任务`);
        } catch (error) {
            console.error('[PostStatus] ❌ 加载定时任务失败:', error);
            const tbody = document.getElementById('insereakipow');
            if (tbody) {
                tbody.innerHTML = '<tr><td colspan="4" class="text-center text-danger">加载失败: ' + error.message + '</td></tr>';
            }
        } finally {
            this._loadingScheduledStatuses = false;
        }
    }

    /**
     * 删除定时状态（使用后端API，带本地存储备用方案）
     */
    async removeScheduledStatusById(taskId) {
        try {
            console.log('[PostStatus] 🗑️ 删除定时任务:', taskId);
            
            let deleted = false;
            
            // 🆕 方法1: 尝试使用本地调度器删除
            if (window.statusScheduler) {
                deleted = await window.statusScheduler.deleteTask(taskId);
                if (deleted) {
                    console.log('[PostStatus] ✅ 定时任务已从本地调度器删除');
                }
            }
            
            // 方法2: 尝试使用后端API删除
            if (!deleted && window.scheduledStatusAPI) {
                try {
                    const response = await window.scheduledStatusAPI.deleteStatus(taskId);
                    if (response.success) {
                        console.log('[PostStatus] ✅ 定时任务已从API删除');
                        deleted = true;
                    }
                } catch (apiError) {
                    console.warn('[PostStatus] ⚠️ API删除失败，尝试本地存储删除:', apiError.message);
                }
            }
            
            // 方法3: 从本地存储删除（备用方案）
            if (!deleted) {
                // 尝试从 scheduledStatuses 数组中删除
                try {
                    const scheduledStatuses = JSON.parse(localStorage.getItem('scheduledStatuses') || '[]');
                    const index = scheduledStatuses.findIndex(s => s.task_id === taskId || s.id === taskId);
                    if (index !== -1) {
                        // 如果有 storageKey，也删除独立存储的项
                        if (scheduledStatuses[index].storageKey) {
                            localStorage.removeItem(scheduledStatuses[index].storageKey);
                        }
                        scheduledStatuses.splice(index, 1);
                        localStorage.setItem('scheduledStatuses', JSON.stringify(scheduledStatuses));
                        console.log('[PostStatus] ✅ 定时任务已从本地存储删除');
                        deleted = true;
                    }
                } catch (localError) {
                    console.warn('[PostStatus] ⚠️ 本地存储删除失败:', localError.message);
                }
                
                // 尝试删除独立存储的定时状态 (key格式: scheduledStatus_xxx)
                try {
                    const key = `scheduledStatus_${taskId}`;
                    if (localStorage.getItem(key)) {
                        localStorage.removeItem(key);
                        console.log('[PostStatus] ✅ 独立存储的定时任务已删除');
                        deleted = true;
                    }
                } catch (e) {}
            }
            
            // 从DOM中直接移除该行（即时反馈）
            const tbody = document.getElementById('insereakipow');
            if (tbody) {
                const rows = tbody.querySelectorAll('tr');
                rows.forEach(row => {
                    const btn = row.querySelector('button');
                    if (btn && btn.onclick && btn.getAttribute('onclick')?.includes(taskId)) {
                        row.remove();
                        deleted = true;
                    }
                });
            }
            
            // 重新加载列表（强制刷新）
            await this.loadScheduledStatuses(true);
            
            if (deleted) {
                if (typeof toastr !== 'undefined') {
                    toastr.success('定时任务已删除');
                }
            } else {
                throw new Error('未找到该任务');
            }
        } catch (error) {
            console.error('[PostStatus] ❌ 删除定时任务失败:', error);
            if (typeof toastr !== 'undefined') {
                toastr.error('删除失败: ' + error.message);
            }
        }
    }

    /**
     * 删除定时状态（旧方法，保持向后兼容）
     */
    removeScheduledStatus(index) {
        try {
            const scheduledStatuses = JSON.parse(localStorage.getItem('scheduledStatuses') || '[]');
            
            // 如果有 storageKey，也删除独立存储的项
            if (scheduledStatuses[index] && scheduledStatuses[index].storageKey) {
                localStorage.removeItem(scheduledStatuses[index].storageKey);
            }
            
            scheduledStatuses.splice(index, 1);
            localStorage.setItem('scheduledStatuses', JSON.stringify(scheduledStatuses));
            this.loadScheduledStatuses();
            
            if (typeof toastr !== 'undefined') {
                toastr.success(getPostStatusText('successDeleted') || 'Scheduled status deleted');
            }
        } catch (error) {
            console.error('[PostStatus] Error removing scheduled status:', error);
            if (typeof toastr !== 'undefined') {
                toastr.error('Failed to delete scheduled status');
            }
        }
    }

    /**
     * 通过 key 删除定时状态（与原版一致）
     */
    removeScheduledStatusByKey(key) {
        try {
            // 删除独立存储的定时状态
            localStorage.removeItem(key);
            
            // 同时从统一列表中删除（保持一致性）
            const scheduledStatuses = JSON.parse(localStorage.getItem('scheduledStatuses') || '[]');
            const updatedStatuses = scheduledStatuses.filter(s => s.storageKey !== key);
            localStorage.setItem('scheduledStatuses', JSON.stringify(updatedStatuses));
            
            // 刷新列表
            this.loadScheduledStatuses();
            
            if (typeof toastr !== 'undefined') {
                toastr.success(getPostStatusText('successDeleted') || 'Scheduled status deleted');
            }
        } catch (error) {
            console.error('[PostStatus] Error removing scheduled status:', error);
            if (typeof toastr !== 'undefined') {
                toastr.error('Failed to delete scheduled status');
            }
        }
    }

    /**
     * 设置文本输入事件
     */
    setupTextInputEvents() {
        const textarea = document.getElementById('textostatus');
        if (!textarea) return;

        textarea.addEventListener('input', () => {
            // 文本变化处理
        });

        textarea.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') {
                this.handleSend();
            }
        });
    }

    /**
     * 设置颜色和字体事件
     */
    setupColorAndFontEvents() {
        const colorInput = document.getElementById('postStatusColorInput');
        const fontSelect = document.getElementById('postStatusFontSelect');

        if (colorInput) {
            colorInput.addEventListener('change', () => {
                this.updatePreview();
            });
        }

        if (fontSelect) {
            fontSelect.addEventListener('change', () => {
                this.updatePreview();
            });
        }
    }

    /**
     * 处理文件上传
     */
    handleFiles(fileList) {
        const files = Array.from(fileList);
        
        // 验证文件类型和大小
        const validFiles = files.filter(file => {
            const isValidType = file.type.startsWith('image/') || 
                               file.type.startsWith('video/') || 
                               file.type.startsWith('audio/');
            const isValidSize = file.size <= 16 * 1024 * 1024; // 16MB limit
            
            if (!isValidType) {
                this.showError(`文件 ${file.name} 类型不支持`);
                return false;
            }
            
            if (!isValidSize) {
                this.showError(`文件 ${file.name} 超过16MB限制`);
                return false;
            }
            
            return true;
        });

        // 添加到文件列表
        validFiles.forEach(file => {
            const fileObj = {
                file: file,
                id: this.generateId(),
                type: file.type.split('/')[0],
                name: file.name,
                size: file.size,
                url: URL.createObjectURL(file)
            };
            
            this.files.push(fileObj);
        });

        this.updateFilePreview();
    }

    /**
     * 更新文件预览
     */
    updateFilePreview() {
        const preview = document.getElementById('postStatusFilePreview');
        if (!preview) return;

        preview.innerHTML = '';

        this.files.forEach(fileObj => {
            const fileElement = document.createElement('div');
            fileElement.className = 'post-status-file-item';
            fileElement.dataset.fileId = fileObj.id;

            let content = '';
            if (fileObj.type === 'image') {
                content = `<img src="${fileObj.url}" alt="${fileObj.name}">`;
            } else if (fileObj.type === 'video') {
                content = `<video src="${fileObj.url}" muted></video>`;
            } else if (fileObj.type === 'audio') {
                content = `<div class="audio-placeholder"><i class="mdi mdi-music"></i></div>`;
            }

            fileElement.innerHTML = `
                ${content}
                <div class="post-status-file-remove" onclick="postStatusUI.removeFile('${fileObj.id}')">
                    <i class="mdi mdi-close"></i>
                </div>
            `;

            preview.appendChild(fileElement);
        });
    }

    /**
     * 移除文件
     */
    removeFile(fileId) {
        const index = this.files.findIndex(f => f.id === fileId);
        if (index > -1) {
            // 释放URL对象
            URL.revokeObjectURL(this.files[index].url);
            this.files.splice(index, 1);
            this.updateFilePreview();
        }
    }

    /**
     * 更新预览
     */
    updatePreview() {
        const textarea = document.getElementById('postStatusTextarea');
        const colorInput = document.getElementById('postStatusColorInput');
        const fontSelect = document.getElementById('postStatusFontSelect');
        const preview = document.getElementById('postStatusPreview');
        const previewContent = document.getElementById('postStatusPreviewContent');

        if (!textarea || !preview || !previewContent) return;

        const text = textarea.value.trim();
        
        if (text) {
            const color = colorInput ? colorInput.value : '#ffffff';
            const font = fontSelect ? fontSelect.value : '0';
            
            previewContent.style.color = color;
            previewContent.style.fontFamily = this.getFontFamily(font);
            previewContent.textContent = text;
            
            preview.style.display = 'block';
        } else {
            preview.style.display = 'none';
        }
    }

    /**
     * 获取字体名称
     */
    getFontName(fontIndex) {
        const fonts = [
            'Droid Serif, serif',
            'Norican, cursive',
            'Bryndan Write, cursive',
            'Bevan, cursive',
            'Oswald, sans-serif',
            'Courier New, monospace',
            'Helvetica, sans-serif'
        ];
        return fonts[parseInt(fontIndex)] || fonts[0];
    }

    /**
     * 从字体选择框获取字体索引
     */
    getFontIndexFromSelect(fontSelect) {
        if (!fontSelect || !fontSelect.value) {
            return 0;
        }
        
        const fontValue = fontSelect.value;
        console.log('[PostStatus] 原始字体值:', fontValue);
        
        // 从 "字体 1", "Font 1" 等格式中提取数字
        const match = fontValue.match(/(\d+)/);
        if (match) {
            const fontIndex = parseInt(match[1]) - 1; // 转换为0-based索引
            const result = Math.max(0, Math.min(fontIndex, 6)); // 限制在0-6范围内
            console.log('[PostStatus] 解析字体索引:', result);
            return result;
        }
        
        console.warn('[PostStatus] 无法解析字体值，使用默认:', fontValue);
        return 0;
    }

    /**
     * 显示模态框 - 使用自定义模态框替代alertify
     */
    show() {
        if (!this.isInitialized) {
            this.init();
        }

        // 重置状态
        this.reset();

        // 在显示界面时初始化桥接（在用户填写内容时后台初始化）
        if (!this.bridgeReady) {
            console.log('[PostStatus] 界面已显示，后台初始化桥接...');
            this.ensureBridgeReady().catch(error => {
                console.warn('[PostStatus] 后台初始化桥接失败（将在发送时重试）:', error.message);
            });
        }

        // 使用自定义模态框
        this.showCustomModal();
    }

    /**
     * 显示自定义模态框
     */
    showCustomModal() {
        // 移除已存在的模态框
        const existingModal = document.getElementById('postStatusModalOverlay');
        if (existingModal) {
            existingModal.remove();
        }

        // 创建模态框HTML
        const modalHTML = `
            <div id="postStatusModalOverlay" class="post-status-modal-overlay">
                <div class="post-status-modal">
                    <div class="post-status-modal-header">
                        <div class="post-status-modal-title">
                            <i class="mdi mdi-medal"></i>
                            ${getPostStatusText('postarstatustitulo') || '发布状态'}
                        </div>
                        <button type="button" class="post-status-modal-close" id="postStatusCloseBtn">
                            <i class="mdi mdi-close"></i>
                        </button>
                    </div>
                    <div class="post-status-modal-body">
                        ${this.generateModalHTML()}
                    </div>
                    <div class="post-status-modal-footer">
                        <button type="button" class="btn btn-secondary" id="postStatusCancelBtn">
                            <i class="mdi mdi-close"></i> ${getPostStatusText('fechar') || '关闭'}
                        </button>
                        <button type="button" class="btn btn-primary" id="postStatusSendBtn">
                            <i class="mdi mdi-send"></i> ${getPostStatusText('enviar') || '发送'}
                        </button>
                    </div>
                </div>
            </div>
        `;

        // 添加样式
        this.injectModalStyles();

        // 添加到页面
        document.body.insertAdjacentHTML('beforeend', modalHTML);

        // 绑定事件
        this.bindModalEvents();

        // 设置事件监听器和初始化组件
        setTimeout(() => {
            this.setupEventListeners();
            this.initializeComponents();
            // 标签页事件在 setupEventListeners -> setupNewTabEvents 中处理
            
            // 自动获取真实的统计数据
            this.fetchRealStatusStats().catch(err => {
                console.warn('[PostStatus] 自动获取统计数据失败:', err.message);
            });
        }, 100);
    }

    /**
     * 注入模态框样式
     */
    injectModalStyles() {
        if (document.getElementById('postStatusModalStyles')) return;

        const styles = `
            <style id="postStatusModalStyles">
                /* 模态框遮罩层 */
                #postStatusModalOverlay.post-status-modal-overlay {
                    position: fixed !important;
                    top: 0 !important;
                    left: 0 !important;
                    right: 0 !important;
                    bottom: 0 !important;
                    width: 100vw !important;
                    height: 100vh !important;
                    background: rgba(0, 0, 0, 0.5) !important;
                    display: flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                    z-index: 999999 !important;
                    padding: 20px !important;
                    margin: 0 !important;
                    box-sizing: border-box !important;
                }

                /* 模态框主体 */
                #postStatusModalOverlay .post-status-modal {
                    background: #fff !important;
                    border-radius: 12px !important;
                    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3) !important;
                    width: 950px !important;
                    max-width: calc(100vw - 40px) !important;
                    height: 85vh !important;
                    max-height: 850px !important;
                    min-height: 600px !important;
                    display: flex !important;
                    flex-direction: column !important;
                    position: relative !important;
                    overflow: hidden !important;
                    margin: 0 !important;
                }

                /* 模态框头部 */
                #postStatusModalOverlay .post-status-modal-header {
                    padding: 16px 20px !important;
                    border-bottom: none !important;
                    display: flex !important;
                    align-items: center !important;
                    justify-content: space-between !important;
                    flex-shrink: 0 !important;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
                    border-radius: 12px 12px 0 0 !important;
                }

                #postStatusModalOverlay .post-status-modal-title {
                    font-size: 18px;
                    font-weight: 600;
                    color: #fff;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                #postStatusModalOverlay .post-status-modal-title i {
                    font-size: 24px !important;
                }

                #postStatusModalOverlay .post-status-modal-close {
                    background: rgba(255,255,255,0.2) !important;
                    border: none !important;
                    font-size: 20px !important;
                    color: #fff !important;
                    cursor: pointer !important;
                    padding: 0 !important;
                    width: 32px !important;
                    height: 32px !important;
                    display: flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                    border-radius: 6px !important;
                    transition: all 0.2s ease !important;
                }

                #postStatusModalOverlay .post-status-modal-close:hover {
                    background: rgba(255,255,255,0.3) !important;
                }

                /* 模态框主体内容 */
                #postStatusModalOverlay .post-status-modal-body {
                    padding: 0 !important;
                    overflow-y: auto !important;
                    flex: 1 1 auto !important;
                    display: block !important;
                    background: #fff !important;
                }

                /* 模态框底部 */
                #postStatusModalOverlay .post-status-modal-footer {
                    padding: 12px 20px !important;
                    border-top: 1px solid #e9ecef !important;
                    display: flex !important;
                    gap: 12px !important;
                    justify-content: flex-end !important;
                    flex-shrink: 0 !important;
                    background: #f8f9fa !important;
                    border-radius: 0 0 12px 12px !important;
                    box-sizing: border-box !important;
                }

                #postStatusModalOverlay .post-status-modal-footer .btn {
                    padding: 10px 24px !important;
                    font-size: 14px !important;
                    font-weight: 500 !important;
                    border-radius: 8px !important;
                    border: none !important;
                    cursor: pointer !important;
                    display: inline-flex !important;
                    align-items: center !important;
                    gap: 8px !important;
                }

                #postStatusModalOverlay .post-status-modal-footer .btn:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                }

                #postStatusModalOverlay .post-status-modal-footer .btn-primary {
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
                    color: white !important;
                }

                #postStatusModalOverlay .post-status-modal-footer .btn-secondary {
                    background: #6c757d !important;
                    color: white !important;
                }

                /* 响应式 */
                @media (max-width: 768px) {
                    #postStatusModalOverlay .post-status-modal {
                        width: calc(100vw - 20px) !important;
                        max-height: calc(100vh - 20px) !important;
                    }

                    #postStatusModalOverlay .post-status-modal-header {
                        padding: 12px 16px !important;
                    }

                    #postStatusModalOverlay .post-status-modal-title {
                        font-size: 16px !important;
                    }

                    .post-status-modal-body {
                        max-height: calc(95vh - 120px);
                    }

                    #postStatusModalOverlay .post-status-modal-footer {
                        padding: 10px 16px !important;
                    }

                    #postStatusModalOverlay .post-status-modal-footer .btn {
                        padding: 8px 16px !important;
                        font-size: 13px !important;
                    }
                }

                /* Spinner动画 */
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }

                /* Flatpickr日历弹出层 - 确保在模态框之上 */
                .flatpickr-calendar {
                    z-index: 9999999 !important;
                }
                
                .flatpickr-calendar.open {
                    z-index: 9999999 !important;
                }

                /* 内容容器 */
                #postStatusModalOverlay .post-status-new-container {
                    display: block !important;
                    width: 100% !important;
                    padding: 0 !important;
                }

                /* Tab标签容器 */
                #postStatusModalOverlay .post-status-tabs-container {
                    background: #f8f9fa !important;
                    padding: 12px 16px !important;
                    border-bottom: 1px solid #e9ecef !important;
                }

                #postStatusModalOverlay .post-status-tabs {
                    display: flex !important;
                    gap: 8px !important;
                    flex-wrap: wrap !important;
                }

                /* Tab标签按钮 */
                #postStatusModalOverlay .post-status-tab {
                    display: inline-flex !important;
                    align-items: center !important;
                    gap: 6px !important;
                    padding: 8px 16px !important;
                    background: #fff !important;
                    border: 1px solid #e0e0e0 !important;
                    border-radius: 20px !important;
                    font-size: 13px !important;
                    font-weight: 500 !important;
                    color: #666 !important;
                    cursor: pointer !important;
                    white-space: nowrap !important;
                }

                #postStatusModalOverlay .post-status-tab:hover {
                    background: #f0f0f0 !important;
                    border-color: #ccc !important;
                }

                #postStatusModalOverlay .post-status-tab.active {
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
                    border-color: transparent !important;
                    color: #fff !important;
                }

                #postStatusModalOverlay .post-status-tab i {
                    font-size: 16px !important;
                }

                /* PRO徽章 */
                .post-status-tab-badge {
                    background: #ff9800;
                    color: #fff;
                    font-size: 10px;
                    font-weight: 600;
                    padding: 2px 6px;
                    border-radius: 10px;
                    margin-left: 4px;
                }

                .post-status-tab.active .post-status-tab-badge {
                    background: rgba(255,255,255,0.3);
                }
            </style>
        `;

        document.head.insertAdjacentHTML('beforeend', styles);
    }

    /**
     * 绑定模态框事件
     */
    bindModalEvents() {
        const overlay = document.getElementById('postStatusModalOverlay');
        const closeBtn = document.getElementById('postStatusCloseBtn');
        const cancelBtn = document.getElementById('postStatusCancelBtn');
        const sendBtn = document.getElementById('postStatusSendBtn');

        // 关闭按钮
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.closeCustomModal());
        }

        // 取消按钮
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => this.closeCustomModal());
        }

        // 发送按钮
        if (sendBtn) {
            sendBtn.addEventListener('click', () => this.handleSend({ cancel: false }));
        }

        // 禁止点击遮罩层关闭（用户只能通过关闭按钮或取消按钮关闭）
        // if (overlay) {
        //     overlay.addEventListener('click', (e) => {
        //         if (e.target === overlay) {
        //             this.closeCustomModal();
        //         }
        //     });
        // }

        // ESC键关闭
        document.addEventListener('keydown', this.handleEscKey.bind(this));
    }

    /**
     * 处理ESC键
     */
    handleEscKey(e) {
        if (e.key === 'Escape') {
            const modal = document.getElementById('postStatusModalOverlay');
            if (modal) {
                this.closeCustomModal();
            }
        }
    }

    /**
     * 关闭自定义模态框
     */
    closeCustomModal() {
        // 先关闭日期选择器
        if (this.datePicker) {
            try {
                this.datePicker.close();
            } catch (e) {
                console.warn('[PostStatus] Error closing datepicker:', e);
            }
        }
        
        const modal = document.getElementById('postStatusModalOverlay');
        if (modal) {
            modal.style.animation = 'postStatusFadeIn 0.2s ease reverse';
            setTimeout(() => {
                modal.remove();
            }, 200);
        }
        document.removeEventListener('keydown', this.handleEscKey.bind(this));
        this.handleClose();
    }

    /**
     * 处理发送 - 完全复制原版WhatsUp的发送逻辑
     */
    handleSend(closeEvent) {
        // 防止重复发送
        if (this.isSending) {
            console.log('[PostStatus] 发送中，忽略重复点击');
            if (closeEvent) closeEvent.cancel = true;
            return;
        }
        
        const textarea = document.getElementById('textostatus');
        const text = textarea ? textarea.value.trim() : '';
        const files = this.dropzone ? this.dropzone.getAcceptedFiles() : [];
        
        // 检查是否启用定时发送
        const isScheduled = document.getElementById('settings-checkmsgprog') && document.getElementById('settings-checkmsgprog').checked;
        
        if (isScheduled) {
            this.handleScheduledSend(text, files, closeEvent);
        } else {
            this.handleImmediateSend(text, files, closeEvent);
        }
    }

    /**
     * 处理定时发送
     */
    async handleScheduledSend(text, files, closeEvent) {
        if (!text && files.length === 0) {
            this.showError(getPostStatusText('postarstatuserro1'));
            if (closeEvent) closeEvent.cancel = true;
            return;
        }

        // 获取选定的时间
        const selectedDates = this.datePicker ? this.datePicker.selectedDates : [];
        if (selectedDates.length === 0) {
            this.showError(getPostStatusText('msgautomsg234'));
            if (closeEvent) closeEvent.cancel = true;
            return;
        }

        const scheduledTime = selectedDates[0].getTime();
        const currentTime = Date.now();
        
        console.log('[PostStatus] 时间验证:', {
            scheduledTime: scheduledTime,
            scheduledTime_date: new Date(scheduledTime).toLocaleString(),
            currentTime: currentTime,
            currentTime_date: new Date(currentTime).toLocaleString(),
            timeDiff: scheduledTime - currentTime,
            timeDiffSeconds: ((scheduledTime - currentTime) / 1000).toFixed(2)
        });

        // 验证定时时间必须是未来时间
        if (currentTime >= scheduledTime) {
            this.showError(getPostStatusText('errorPastDate') || 'Scheduled time must be in the future!');
            if (closeEvent) closeEvent.cancel = true;
            return;
        }

        // 🔍 调试日志：检查Dropzone状态
        if (this.dropzone) {
            const allFiles = this.dropzone.files;
            const acceptedFiles = this.dropzone.getAcceptedFiles();
            console.log('[PostStatus] Dropzone 状态检查:', {
                allFilesCount: allFiles.length,
                acceptedFilesCount: acceptedFiles.length,
                files: allFiles.map(f => ({ name: f.name, size: f.size, type: f.type, status: f.status, accepted: f.accepted }))
            });
            
            if (allFiles.length > 0 && acceptedFiles.length === 0) {
                console.warn('[PostStatus] ⚠️ 有文件但未被接受，可能是格式或大小限制。');
            }
        } else {
            console.error('[PostStatus] ❌ Dropzone 实例不存在！');
        }

        // 设置发送中标志
        this.isSending = true;
        
        // 显示加载状态
        this.showLoading(true);

        // 处理群组提及
        let mentions = [];
        if (document.getElementById('settings-checkmentiongroup') && document.getElementById('settings-checkmentiongroup').checked) {
            if (this.groupSelector && this.groupSelector[0].selectize) {
                mentions = this.groupSelector[0].selectize.getValue();
            }
        }

        try {
            // 处理文件上传
            const filesData = [];
            if (files.length > 0) {
                console.log('[PostStatus] 处理媒体文件:', files.length);
                for (const file of files) {
                    try {
                        // 读取文件为Base64
                        const base64Data = await new Promise((resolve, reject) => {
                            const reader = new FileReader();
                            reader.onload = () => resolve(reader.result);
                            reader.onerror = reject;
                            reader.readAsDataURL(file);
                        });
                        
                        const fileType = file.type.split('/')[0];
                        const captionInput = file.previewElement.querySelector('textarea');
                        const colorInput = document.getElementById('example-color-input');
                        
                        filesData.push({
                            name: file.name,
                            size: file.size,
                            type: file.type, // 保存完整的 MIME 类型，如 'image/png'
                            media_data: base64Data, // 保存Base64数据
                            file: file, // 保留原始文件对象用于FormData上传
                            caption: captionInput ? captionInput.value : '',
                            backgroundColor: colorInput ? colorInput.value : '#3051d3'
                        });
                    } catch (error) {
                        console.warn('[PostStatus] 处理文件失败:', file.name, error);
                    }
                }
            }

            // 保存定时任务
            await this.saveScheduledStatus({
                text: text,
                files: filesData,
                scheduledTime: scheduledTime,
                mentions: mentions,
                color: document.getElementById('example-color-input') ? document.getElementById('example-color-input').value : '#3051d3',
                font: this.getFontIndexFromSelect(document.getElementById('tipofonte'))
            });

            this.showLoading(false);
            this.showSuccess(getPostStatusText('successScheduled') || 'Status scheduled successfully!');
            
            // 更新统计数据
            this.updateStatusStats('scheduled');
            
            setTimeout(() => {
                this.isSending = false;
                this.close();
            }, 2000);

        } catch (error) {
            console.error('[PostStatus] Error scheduling status:', error);
            this.isSending = false;
            this.showLoading(false);
            this.showError('Failed to schedule status: ' + error.message);
            if (closeEvent) closeEvent.cancel = true;
        }
    }

    /**
     * 处理立即发送
     */
    async handleImmediateSend(text, files, closeEvent) {
        // 验证输入
        if (!text && files.length === 0) {
            this.showError(getPostStatusText('postarstatuserro1'));
            if (closeEvent) closeEvent.cancel = true;
            return;
        }

        // 设置发送中标志
        this.isSending = true;
        
        // 显示加载状态
        this.showLoading(true);

        // 保存群组提及设置（与原版一致）
        if (document.getElementById('settings-checkmentiongroup') && document.getElementById('settings-checkmentiongroup').checked) {
            if (this.groupSelector && this.groupSelector[0] && this.groupSelector[0].selectize) {
                const mentions = this.groupSelector[0].selectize.getValue();
                console.log('[PostStatus] Mentions selected:', mentions);
                localStorage.setItem('status_marcados', JSON.stringify(mentions));
            }
        }

        try {
            // 发送状态
            if (files.length > 0) {
                await this.sendMediaStatus(files);
            } else if (text) {
                await this.sendTextStatus(text);
            }
            
            // 发送成功，阻止对话框关闭（已在sendTextStatus和sendMediaStatus中处理）
        } catch (error) {
            console.error('[PostStatus] 发送失败:', error);
            this.isSending = false;
            this.showError('发送失败: ' + error.message);
            this.showLoading(false);
        }
        
        // 阻止对话框立即关闭（与原版一致）
        if (closeEvent) closeEvent.cancel = true;
    }

    /**
     * 保存定时状态（使用后端API）
     */
    async saveScheduledStatus(statusData) {
        try {
            // 🆕 优先使用本地调度器（如果可用）
            if (window.statusScheduler) {
                return await this.saveScheduledStatusLocal(statusData);
            }
            
            // 检查API客户端是否可用
            if (!window.scheduledStatusAPI) {
                throw new Error('API客户端未初始化');
            }
            
            // 准备任务数据
            let taskType = 'text';
            let mediaUrl = '';
            let mediaData = null;
            let mediaType = 'image';
            let caption = statusData.text;
            
            // 检查是否有文件
            if (statusData.files && statusData.files.length > 0) {
                taskType = 'media';
                const file = statusData.files[0]; // 目前只支持单个文件定时发送
                mediaData = file.media_data; // Base64数据
                mediaType = file.type || 'image';
                // 提取原始文件对象用于上传
                var rawFile = file.file;
                caption = file.caption || statusData.text;
                
                console.log('[PostStatus] 准备媒体任务:', {
                    type: mediaType,
                    size: file.size,
                    hasData: !!mediaData,
                    hasRawFile: !!rawFile,
                    rawFileType: rawFile ? rawFile.constructor.name : 'N/A',
                    rawFileName: rawFile ? rawFile.name : 'N/A'
                });
            }

            console.log('[PostStatus] 💾 保存定时任务到API:', {
                scheduledTime: new Date(statusData.scheduledTime).toLocaleString(),
                type: taskType,
                text: caption?.substring(0, 30) + '...',
                color: statusData.color,
                font: statusData.font
            });
            
            // 调用后端API保存
            const response = await window.scheduledStatusAPI.createScheduledStatus({
                scheduledTime: statusData.scheduledTime,
                type: taskType, // 明确指定类型
                text: caption,  // 对于媒体任务，text作为caption
                mediaData: mediaData, // 传递媒体数据
                mediaType: mediaType,
                mediaFile: rawFile, // 传递原始文件对象用于FormData上传
                color: statusData.color,
                font: statusData.font,
                mentions: statusData.mentions || [],
                repeatEnabled: false,
                repeatConfig: statusData.repeatConfig || null
            });
            
            if (!response.success) {
                throw new Error(response.error || '保存失败');
            }
            
            console.log('[PostStatus] ✅ 定时任务已保存到API:', response.data);
            
            // ✅ 添加到缓存系统
            if (window.postStatusCore && response.data) {
                const taskData = {
                    task_id: response.data.task_id,
                    phone: window.scheduledStatusAPI.getPhone(),
                    scheduled_time: statusData.scheduledTime,
                    type: taskType,
                    text: caption,
                    // 如果后端返回了 media_url，使用它；否则（降级）使用 Base64
                    media_url: response.data.media_url || null,
                    media_data: response.data.media_url ? null : mediaData, 
                    media_type: mediaType,
                    color: statusData.color,
                    font: statusData.font,
                    mentions: statusData.mentions || []
                };
                
                window.postStatusCore.addNewTask(taskData);
                console.log('[PostStatus] 📝 任务已添加到缓存:', response.data.task_id);
            }
            
            return response.data;
            
        } catch (error) {
            console.error('[PostStatus] ❌ 保存定时任务失败:', error);
            throw error;
        }
    }

    /**
     * 🆕 使用本地调度器保存定时任务
     * @param {Object} statusData - 状态数据
     */
    async saveScheduledStatusLocal(statusData) {
        try {
            console.log('[PostStatus] 💾 使用本地调度器保存任务');
            
            // 准备任务数据
            let taskType = 'text';
            let taskFiles = [];
            
            // 检查是否有文件
            if (statusData.files && statusData.files.length > 0) {
                // 从完整 MIME 类型中提取类型（如 'image/png' -> 'image'）
                const firstFileType = statusData.files[0].type || '';
                taskType = firstFileType.includes('/') ? firstFileType.split('/')[0] : firstFileType;
                if (!taskType || (taskType !== 'image' && taskType !== 'video')) {
                    taskType = 'image'; // 默认为图片
                }
                taskFiles = statusData.files.map(f => ({
                    name: f.name,
                    size: f.size,
                    type: f.type, // 保存完整的 MIME 类型
                    data: f.media_data, // Base64 数据
                    caption: f.caption || statusData.text
                }));
            }
            
            // 获取重复发送配置
            let repeatConfig = null;
            const repeatEnabled = document.getElementById('settings-checkrepeatmsg') && 
                                 document.getElementById('settings-checkrepeatmsg').checked;
            
            if (repeatEnabled) {
                const repeatType = document.getElementById('repeatType') ? 
                                  document.getElementById('repeatType').value : 'day';
                const repeatInterval = document.getElementById('repeatInterval') ? 
                                      parseInt(document.getElementById('repeatInterval').value) || 1 : 1;
                
                repeatConfig = {
                    type: repeatType,
                    interval: repeatInterval
                };
            }
            
            // 添加任务到调度器
            const taskId = await window.statusScheduler.addTask({
                type: taskType,
                content: statusData.text,
                files: taskFiles,
                mentions: statusData.mentions || [],
                scheduledTime: statusData.scheduledTime,
                repeat: repeatConfig,
                color: statusData.color,
                font: statusData.font
            });
            
            console.log('[PostStatus] ✅ 任务已添加到本地调度器:', taskId);
            
            return {
                task_id: taskId,
                scheduled_time: statusData.scheduledTime,
                type: taskType,
                text: statusData.text
            };
            
        } catch (error) {
            console.error('[PostStatus] ❌ 本地调度器保存失败:', error);
            throw error;
        }
    }

    /**
     * 发送文本状态 - 使用 WPP Bridge
     * @param {string} text - 文本内容
     * @param {Object} options - 可选参数（用于定时任务）
     * @param {string} options.color - 背景颜色
     * @param {number} options.font - 字体索引
     */
    async sendTextStatus(text, options = null) {
        try {
            // 确保桥接已就绪
            if (!this.bridgeReady) {
                console.log('[PostStatus] 桥接未就绪，正在初始化...');
                await this.ensureBridgeReady();
            }

            let colorValue, fontIndex;
            
            // 如果提供了options（定时任务调用），使用options中的值
            if (options && options.color !== undefined) {
                colorValue = options.color || '#3051d3';
                fontIndex = options.font || 0;
                console.log('[PostStatus] 使用定时任务参数');
            } else {
                // 否则从DOM元素读取（正常发送）
                const colorInput = document.getElementById('example-color-input');
                const fontSelect = document.getElementById('tipofonte');
                
                colorValue = colorInput ? colorInput.value : '#3051d3';
                const fontValue = fontSelect ? fontSelect.value : '字体 1';
                
                // 从字体值中提取数字（与原版一致）
                fontIndex = parseInt(fontValue.replace(getPostStatusText('tipofontstatus0') || '字体', '').trim()) - 1;
            }
            
            console.log('[PostStatus] 发送文本状态 (via Bridge):', {
                text: text,
                color: colorValue,
                fontIndex: fontIndex,
                isScheduled: options !== null
            });

            // 使用 WPP Bridge 发送文本状态
            const statusOptions = {
                backgroundColor: colorValue,
                font: fontIndex
            };

            await this.wppBridge.sendTextStatus(text, statusOptions);

            this.showSuccess(getPostStatusText('postarstatusucesso'));
            this.trackEvent('Send-Status-Text-WAJS');
            
            // 更新统计数据
            this.updateStatusStats(options ? 'scheduled_executed' : 'sent');
            
            // 记录活动
            this.recordActivity({
                type: 'text',
                text: text,
                color: options?.color || colorValue,
                font: options?.font || fontIndex,
                scheduled: !!options
            });
            
            // 处理群组提及（与原版一致）
            await this.handleMentions();
            
            // 如果不是定时任务调用，才处理UI状态和关闭对话框
            if (!options) {
                // 恢复按钮状态
                this.showLoading(false);
                
                setTimeout(() => {
                    this.isSending = false;
                    this.close();
                }, 2000);
            } else {
                // 定时任务执行完成，清除发送标志
                this.isSending = false;
            }
            
        } catch (error) {
            console.error('[PostStatus] 发送文本状态失败:', error);
            this.isSending = false;
            
            // 如果不是定时任务，恢复UI状态
            if (!options) {
                this.showError('发送失败，请重试: ' + error.message);
                this.showLoading(false);
            }
            
            // 重新抛出错误，让调用者知道失败了
            throw error;
        }
    }

    /**
     * 发送媒体状态 - 使用 WPP Bridge
     * 支持 Dropzone 文件数组（即时发送）和 单个任务对象（定时发送）
     */
    async sendMediaStatus(filesOrTask) {
        try {
            // 确保桥接已就绪
            if (!this.bridgeReady) {
                console.log('[PostStatus] 桥接未就绪，正在初始化...');
                await this.ensureBridgeReady();
            }

            let filesToProcess = [];
            let isScheduledTask = false;

            // 判断参数类型
            if (Array.isArray(filesOrTask)) {
                // 即时发送：Dropzone 文件数组
                filesToProcess = filesOrTask;
            } else if (filesOrTask && (filesOrTask.media_url || filesOrTask.media_data)) {
                // 定时发送：单个任务对象
                isScheduledTask = true;
                console.log('[PostStatus] 处理定时媒体任务:', filesOrTask);
                
                try {
                    // 将 URL 或 Base64 转换为 File 对象
                    let blob;
                    if (filesOrTask.media_url) {
                        console.log('[PostStatus] 从 URL 加载图片:', filesOrTask.media_url);
                        const fetchUrl = filesOrTask.media_url.startsWith('http') 
                            ? filesOrTask.media_url 
                            : `${window.scheduledStatusAPI.baseURL}${filesOrTask.media_url}`;
                        
                        console.log('[PostStatus] 完整图片URL:', fetchUrl);
                        const response = await fetch(fetchUrl);
                        
                        if (!response.ok) {
                            throw new Error(`图片加载失败: ${response.status} ${response.statusText}`);
                        }
                        
                        blob = await response.blob();
                        
                        // 验证是否是有效的图片/视频
                        if (!blob.type.startsWith('image/') && !blob.type.startsWith('video/') && !blob.type.startsWith('audio/')) {
                            console.error('[PostStatus] 无效的媒体类型:', blob.type);
                            throw new Error(`无效的媒体类型: ${blob.type}`);
                        }
                    } else if (filesOrTask.media_data) {
                        console.log('[PostStatus] 从 Base64 加载图片');
                        const byteString = atob(filesOrTask.media_data.split(',')[1]);
                        const mimeString = filesOrTask.media_data.split(',')[0].split(':')[1].split(';')[0];
                        const ab = new ArrayBuffer(byteString.length);
                        const ia = new Uint8Array(ab);
                        for (let i = 0; i < byteString.length; i++) {
                            ia[i] = byteString.charCodeAt(i);
                        }
                        blob = new Blob([ab], {type: mimeString});
                    }

                    if (blob) {
                    // 创建 File 对象
                    const extension = blob.type.split('/')[1] || 'jpg';
                    const fileName = `status_${Date.now()}.${extension}`;
                    const file = new File([blob], fileName, { type: blob.type });
                    
                    // 附加 caption
                    file.caption = filesOrTask.caption || '';
                    
                    filesToProcess = [file];
                }
            } catch (error) {
                console.error('[PostStatus] 转换媒体文件失败:', error);
                throw new Error('无法加载媒体文件: ' + error.message);
            }
        } else {
            // 尝试使用 Dropzone
            filesToProcess = this.dropzone ? this.dropzone.getAcceptedFiles() : [];
        }
        
        if (filesToProcess.length === 0) {
            this.showError('No files selected');
            this.showLoading(false);
            return;
        }
        
        console.log('[PostStatus] 发送媒体状态 (via Bridge), files:', filesToProcess.length);
        
        // 逐个发送文件
        for (let i = 0; i < filesToProcess.length; i++) {
            const file = filesToProcess[i];
            const fileType = file.type.split('/')[0];
            
            console.log(`[PostStatus] 发送文件 ${i + 1}/${filesToProcess.length}:`, {
                name: file.name,
                type: fileType,
                size: file.size
            });
            
            const sendOptions = {};
            
            // 获取caption
            if (isScheduledTask) {
                sendOptions.caption = file.caption || '';
            } else {
                // 从 DOM 获取 (即时发送)
                // 检查 file.upload 是否存在 (Dropzone 文件)
                if (file.upload && file.upload.uuid) {
                    const captionInput = document.getElementById(`caption_${file.upload.uuid}`);
                    if (captionInput && captionInput.value) {
                        sendOptions.caption = captionInput.value;
                    }
                }
            }
            
            // 根据文件类型使用不同的 Bridge 方法
            if (fileType === 'image') {
                // 发送图片状态
                await this.wppBridge.sendImageStatus(file, sendOptions);
                
            } else if (fileType === 'video') {
                // 发送视频状态
                await this.wppBridge.sendVideoStatus(file, sendOptions);
                
            } else if (fileType === 'audio') {
                // 音频状态不支持
                console.warn('[PostStatus] 音频状态暂不支持，跳过...');
                continue;
            }
            
            // 延迟一点，避免发送太快
            if (i < filesToProcess.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }

        this.showSuccess(getPostStatusText('postarstatusucesso'));
        this.trackEvent('Send-Status-Media-WAJS');
        
        // 更新统计数据
        this.updateStatusStats(isScheduledTask ? 'scheduled_executed' : 'sent');
        
        // 记录活动
        this.recordActivity({
            type: 'media',
            count: filesToProcess.length,
            scheduled: isScheduledTask
        });
        
        // 处理群组提及
        await this.handleMentions();
        
        // 如果不是定时任务调用，才处理UI状态和关闭对话框
        if (!isScheduledTask) {
            this.showLoading(false);
            setTimeout(() => {
                this.isSending = false;
                this.close();
            }, 2000);
        } else {
            this.isSending = false;
        }

    } catch (error) {
        console.error('[PostStatus] 发送媒体状态失败:', error);
        this.isSending = false;
            
        if (!filesOrTask || (!filesOrTask.media_url && !filesOrTask.media_data)) {
                this.showError('发送失败: ' + error.message);
                this.showLoading(false);
            }
            
            // 重新抛出错误，让调用者知道失败了
            throw error;
        }
    }

    /**
     * 处理群组提及
     */
    async handleMentions() {
        try {
            // 检查是否启用了群组提及
            const mentionCheckbox = document.getElementById('settings-checkmentiongroup');
            if (!mentionCheckbox || !mentionCheckbox.checked) {
                console.log('[PostStatus] 群组提及未启用');
                return;
            }
            
            // 获取存储的群组列表
            const statusMarcados = localStorage.getItem('status_marcados');
            if (!statusMarcados) {
                console.log('[PostStatus] 没有选择群组');
                return;
            }
            
            const groupIds = JSON.parse(statusMarcados);
            if (!groupIds || groupIds.length === 0) {
                console.log('[PostStatus] 群组列表为空');
                return;
            }
            
            console.log('[PostStatus] 开始向群组发送提及 (via Bridge):', groupIds);
            
            // 发送提及到每个群组
            for (const groupId of groupIds) {
                try {
                    // 发送简单的提及消息
                    const message = getPostStatusText('checkmystatus') || 'Check out my new status! 📱';
                    await this.wppBridge.sendTextMessage(groupId, message);
                    
                    console.log('[PostStatus] 已发送提及到群组 (via Bridge):', groupId);
                    
                    // 延迟避免限流
                    await new Promise(resolve => setTimeout(resolve, 1500));
                } catch (error) {
                    console.warn('[PostStatus] 发送群组提及失败:', groupId, error);
                }
            }
            
            // 清理群组提及状态（与原版一致）
            localStorage.removeItem('status_marcados');
            
            // 重置群组选择器
            if (mentionCheckbox) {
                mentionCheckbox.checked = false;
            }
            const listElement = document.getElementById('listadementions');
            if (listElement) {
                $(listElement).hide();
            }
            if (this.groupSelector && this.groupSelector[0] && this.groupSelector[0].selectize) {
                this.groupSelector[0].selectize.clear();
                this.groupSelector[0].selectize.refreshItems();
                this.groupSelector[0].selectize.refreshOptions();
            }
            
            console.log('[PostStatus] 群组提及处理完成 (via Bridge)');
            
        } catch (error) {
            console.error('[PostStatus] 处理群组提及时出错:', error);
        }
    }

    /**
     * 处理关闭
     */
    handleClose() {
        this.close();
    }

    /**
     * 关闭模态框
     */
    close() {
        // 先关闭日期选择器
        if (this.datePicker) {
            try {
                this.datePicker.close();
            } catch (e) {
                console.warn('[PostStatus] Error closing datepicker:', e);
            }
        }
        
        // 关闭自定义模态框
        const customModal = document.getElementById('postStatusModalOverlay');
        if (customModal) {
            customModal.remove();
        }
        
        // 兼容旧的alertify模态框
        if (typeof alertify !== 'undefined') {
            alertify.closeAll();
        }
        this.reset();
    }

    /**
     * 重置状态
     */
    reset() {
        console.log('[PostStatus] Resetting UI state...');
        
        // 重置发送状态
        this.isSending = false;
        
        // 重置事件绑定标志（下次打开时重新绑定）
        this._tabEventsBound = false;
        this._analyticsInitialized = false;
        this._exportEventsBound = false;
        
        // 清理文件对象
        this.files.forEach(fileObj => {
            if (fileObj.url) {
                URL.revokeObjectURL(fileObj.url);
            }
        });
        this.files = [];
        
        // 清理 Dropzone 实例
        if (this.dropzone) {
            console.log('[PostStatus] Destroying dropzone in reset...');
            try {
                this.dropzone.destroy();
                this.dropzone = null;
            } catch (error) {
                console.warn('[PostStatus] Error destroying dropzone in reset:', error);
            }
        }
        
        // 清理 DatePicker 实例
        if (this.datePicker) {
            try {
                this.datePicker.destroy();
                this.datePicker = null;
            } catch (error) {
                console.warn('[PostStatus] Error destroying datepicker:', error);
            }
        }
        
        // 清理 GroupSelector 实例
        if (this.groupSelector && this.groupSelector[0] && this.groupSelector[0].selectize) {
            try {
                this.groupSelector[0].selectize.destroy();
                this.groupSelector = null;
            } catch (error) {
                console.warn('[PostStatus] Error destroying group selector:', error);
            }
        }
        
        console.log('[PostStatus] Reset complete');
    }

    /**
     * 显示加载状态
     */
    showLoading(show) {
        // 支持新模态框和旧alertify
        const sendBtn = document.getElementById('postStatusSendBtn') || document.querySelector('.ajs-ok');
        if (!sendBtn) return;

        if (show) {
            sendBtn.disabled = true;
            sendBtn.innerHTML = `
                <div class="post-status-loading" style="display: flex; align-items: center; gap: 8px;">
                    <div class="post-status-spinner" style="width: 16px; height: 16px; border: 2px solid #fff; border-top-color: transparent; border-radius: 50%; animation: spin 1s linear infinite;"></div>
                    发送中...
                </div>
            `;
        } else {
            sendBtn.disabled = false;
            sendBtn.innerHTML = '<i class="mdi mdi-send"></i> ' + getPostStatusText('enviar');
        }
    }

    /**
     * 显示成功消息
     */
    showSuccess(message) {
        if (typeof toastr !== 'undefined') {
            toastr.success(message);
        } else {
            alert(message);
        }
    }

    /**
     * 显示错误消息
     */
    showError(message) {
        if (typeof toastr !== 'undefined') {
            toastr.error(message);
        } else {
            alert(message);
        }
    }

    /**
     * 事件跟踪
     */
    trackEvent(eventName) {
        // 实现事件跟踪逻辑
        console.log('Post Status Event:', eventName);
    }

    /**
     * 加载排行榜数据
     */
    async loadRankingsData() {
        try {
            console.log('[PostStatus] 📊 开始加载排行榜数据...');
            
            // 优先使用新的双栏排行榜容器
            const dualContainer = document.getElementById('status-rankings-dual-container');
            if (dualContainer && window.rankings && typeof window.rankings.loadAndRenderDual === 'function') {
                console.log('[PostStatus] 使用新的双栏排行榜组件');
                await window.rankings.loadAndRenderDual(dualContainer, 'week');
                return;
            }
            
            // 如果 rankings 组件存在但没有 loadAndRenderDual 方法，尝试使用 loadAndRender
            if (dualContainer && window.rankings && typeof window.rankings.loadAndRender === 'function') {
                console.log('[PostStatus] 使用单栏排行榜组件（兼容模式）');
                await window.rankings.loadAndRender(dualContainer, 'week', 'views');
                return;
            }
            
            // 如果有双栏容器但没有 rankings 组件，显示内联排行榜
            if (dualContainer) {
                console.log('[PostStatus] Rankings 组件未就绪，使用内联渲染');
                await this._renderInlineRankings(dualContainer);
                return;
            }
            
            // 备用：旧版单独容器
            const containers = ['ranking-views', 'ranking-replies'];
            let hasContainer = false;
            containers.forEach(id => {
                const container = document.getElementById(id);
                if (container) {
                    hasContainer = true;
                    container.innerHTML = `
                        <div class="text-center text-muted" style="padding: 40px 0;">
                            <i class="mdi mdi-loading mdi-spin" style="font-size: 3rem;"></i>
                            <p style="margin-top: 10px;">正在加载...</p>
                        </div>
                    `;
                }
            });
            
            if (!hasContainer) {
                console.log('[PostStatus] 排行榜容器未找到');
                return;
            }
            
            // ✅ 使用全局 WhatsAppAPI 服务
            if (!window.WhatsAppAPI) {
                console.error('[PostStatus] ❌ WhatsAppAPI 服务未加载');
                this.showRankingsError('服务未就绪，请刷新页面重试');
                return;
            }
            
            // 等待服务就绪
            try {
                console.log('[PostStatus] ⏳ 等待 WhatsAppAPI 服务就绪...');
                await window.WhatsAppAPI.waitReady();
                console.log('[PostStatus] ✅ WhatsAppAPI 服务已就绪');
            } catch (error) {
                console.error('[PostStatus] ❌ WhatsAppAPI 服务初始化失败:', error);
                this.showRankingsError('服务初始化失败: ' + error.message);
                return;
            }
            
            // 通过 WhatsAppAPI 获取我的状态数据
            let myStatus;
            try {
                console.log('[PostStatus] 📱 获取我的状态...');
                myStatus = await window.WhatsAppAPI.getMyStatus();
                console.log('[PostStatus] 获取状态数据结果:', !!myStatus);
            } catch (error) {
                console.error('[PostStatus] ❌ 获取状态数据失败:', error);
                this.showRankingsError('获取数据失败: ' + error.message);
                return;
            }
            
            if (!myStatus) {
                console.log('[PostStatus] ℹ️ 没有状态数据');
                this.showRankingsEmpty();
                return;
            }
            
            console.log('[PostStatus] ✅ 获取到状态数据:', {
                readCount: myStatus.readCount,
                totalCount: myStatus.totalCount,
                hasReadKeys: !!myStatus.readKeys
            });
            
            // 处理查看者数据
            const viewers = await this.processStatusViewers(myStatus);
            
            // 显示查看排行榜
            this.displayViewersRanking(viewers);
            
            // 处理回复数据（如果有）
            const repliers = await this.processStatusRepliers();
            this.displayRepliersRanking(repliers);
            
        } catch (error) {
            console.error('[PostStatus] ❌ 加载排行榜数据失败:', error);
            this.showRankingsError(error.message);
        }
    }

    /**
     * 处理状态查看者数据
     */
    async processStatusViewers(myStatus) {
        const viewers = [];
        
        if (!myStatus.readKeys || !Array.isArray(myStatus.readKeys)) {
            console.log('[PostStatus] ℹ️ 没有查看者数据');
            return viewers;
        }
        
        console.log(`[PostStatus] 📋 处理 ${myStatus.readKeys.length} 个查看记录`);
        
        // 统计每个查看者的查看次数
        const viewerMap = new Map();
        
        for (const readKey of myStatus.readKeys) {
            try {
                const viewerId = readKey.id?._serialized || readKey.id || readKey;
                // 秒级时间戳转换为毫秒
                let viewTime = readKey.t || Date.now();
                if (viewTime < 10000000000) {
                    viewTime = viewTime * 1000;
                }
                
                if (!viewerMap.has(viewerId)) {
                    // ✅ 通过 WhatsAppAPI 获取联系人信息
                    let contact;
                    try {
                        contact = await window.WhatsAppAPI.getContact(viewerId);
                    } catch (err) {
                        console.warn('[PostStatus] 获取联系人失败:', viewerId, err);
                    }
                    
                    viewerMap.set(viewerId, {
                        id: viewerId,
                        name: contact?.name || contact?.pushname || contact?.formattedName || 'Unknown',
                        profilePic: contact?.profilePicThumb?.eurl || null,
                        count: 0,
                        lastViewTime: viewTime
                    });
                }
                
                const viewer = viewerMap.get(viewerId);
                viewer.count++;
                viewer.lastViewTime = Math.max(viewer.lastViewTime, viewTime);
                
            } catch (err) {
                console.warn('[PostStatus] 处理查看记录失败:', err);
            }
        }
        
        // 转换为数组并排序
        const viewersArray = Array.from(viewerMap.values());
        viewersArray.sort((a, b) => b.count - a.count);
        
        console.log(`[PostStatus] ✅ 统计出 ${viewersArray.length} 个查看者`);
        
        return viewersArray;
    }

    /**
     * 处理状态回复者数据
     */
    async processStatusRepliers() {
        // TODO: 需要从聊天记录中提取回复到状态的消息
        // 暂时返回空数组
        return [];
    }

    /**
     * 显示查看者排行榜
     */
    displayViewersRanking(viewers) {
        const container = document.getElementById('ranking-views');
        if (!container) {
            console.warn('[PostStatus] 查看排行榜容器不存在');
            return;
        }
        
        if (viewers.length === 0) {
            container.innerHTML = `
                <div class="text-center text-muted" style="padding: 40px 0;">
                    <i class="mdi mdi-information-outline" style="font-size: 3rem; opacity: 0.3;"></i>
                    <p style="margin-top: 10px;">暂无查看记录</p>
                </div>
            `;
            return;
        }
        
        // 只显示前10名
        const top10 = viewers.slice(0, 10);
        
        let html = '<div class="list-group">';
        
        top10.forEach((viewer, index) => {
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
            const profilePic = viewer.profilePic || 'https://via.placeholder.com/40';
            
            html += `
                <div class="list-group-item d-flex align-items-center" style="padding: 10px 15px;">
                    <span style="font-size: 1.2rem; margin-right: 10px; min-width: 30px;">${medal}</span>
                    <img src="${profilePic}" alt="${viewer.name}" 
                         style="width: 40px; height: 40px; border-radius: 50%; margin-right: 10px; object-fit: cover;"
                         onerror="this.src='https://via.placeholder.com/40'">
                    <div class="flex-grow-1">
                        <strong>${viewer.name}</strong>
                        <br>
                        <small class="text-muted">${viewer.count} 次查看</small>
                    </div>
                    <div class="badge badge-primary">${viewer.count}</div>
                </div>
            `;
        });
        
        html += '</div>';
        
        container.innerHTML = html;
        console.log(`[PostStatus] ✅ 显示了 ${top10.length} 个查看者`);
    }

    /**
     * 显示回复者排行榜
     */
    displayRepliersRanking(repliers) {
        const container = document.getElementById('ranking-replies');
        if (!container) {
            console.warn('[PostStatus] 回复排行榜容器不存在');
            return;
        }
        
        if (repliers.length === 0) {
            container.innerHTML = `
                <div class="text-center text-muted" style="padding: 40px 0;">
                    <i class="mdi mdi-information-outline" style="font-size: 3rem; opacity: 0.3;"></i>
                    <p style="margin-top: 10px;">暂无回复记录</p>
                    <small>此功能需要更多数据支持</small>
                </div>
            `;
            return;
        }
        
        // 显示回复者（实现类似查看者的逻辑）
        let html = '<div class="list-group">';
        repliers.forEach((replier, index) => {
            html += `
                <div class="list-group-item">
                    ${index + 1}. ${replier.name} - ${replier.count} 次回复
                </div>
            `;
        });
        html += '</div>';
        
        container.innerHTML = html;
    }

    /**
     * 显示排行榜错误
     */
    showRankingsError(message) {
        const containers = ['ranking-views', 'ranking-replies'];
        containers.forEach(id => {
            const container = document.getElementById(id);
            if (container) {
                container.innerHTML = `
                    <div class="text-center text-danger" style="padding: 40px 0;">
                        <i class="mdi mdi-alert-circle-outline" style="font-size: 3rem;"></i>
                        <p style="margin-top: 10px;">加载失败</p>
                        <small>${message}</small>
                    </div>
                `;
            }
        });
    }

    /**
     * 显示排行榜空状态
     */
    showRankingsEmpty() {
        const containers = ['ranking-views', 'ranking-replies'];
        containers.forEach(id => {
            const container = document.getElementById(id);
            if (container) {
                container.innerHTML = `
                    <div class="text-center text-muted" style="padding: 40px 0;">
                        <i class="mdi mdi-information-outline" style="font-size: 3rem; opacity: 0.3;"></i>
                        <p style="margin-top: 10px;">还没有发布状态</p>
                        <small>发布状态后，这里会显示互动数据</small>
                    </div>
                `;
            }
        });
    }

    /**
     * 内联渲染排行榜（当 Rankings 组件不可用时的备用方案）
     * 🔧 使用 WPPBridgeClient 获取数据（与活动页面相同的数据源）
     */
    async _renderInlineRankings(container) {
        // 显示加载状态
        container.innerHTML = `
            <div class="rankings-dual-container" style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; padding: 15px;">
                <div class="rankings-panel" style="background: white; border: 2px solid #e5e7eb; border-radius: 16px; padding: 20px;">
                    <div style="text-align: center; padding: 40px 0;">
                        <div class="loading-spinner-sm" style="width: 28px; height: 28px; border: 3px solid #e2e8f0; border-top-color: #667eea; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 12px;"></div>
                        <span style="color: #64748b;">加载中...</span>
                    </div>
                </div>
                <div class="rankings-panel" style="background: white; border: 2px solid #e5e7eb; border-radius: 16px; padding: 20px;">
                    <div style="text-align: center; padding: 40px 0;">
                        <div class="loading-spinner-sm" style="width: 28px; height: 28px; border: 3px solid #e2e8f0; border-top-color: #667eea; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 12px;"></div>
                        <span style="color: #64748b;">加载中...</span>
                    </div>
                </div>
            </div>
        `;

        try {
            let viewsRankings = [];
            let interactionsRankings = [];

            // 🔧 优先使用 WPPBridgeClient（与活动页面相同的数据源）
            if (window.WPPBridgeClient) {
                console.log('[PostStatus] 📊 使用 WPPBridgeClient 获取排行榜数据...');
                
                // 等待桥接就绪
                if (!window.WPPBridgeClient.isReady) {
                    await window.WPPBridgeClient.init();
                }

                // 并行获取浏览者和回复数据
                const [viewersData, repliesData] = await Promise.all([
                    window.WPPBridgeClient.getStatusViewers().catch(e => {
                        console.warn('[PostStatus] 获取浏览者失败:', e);
                        return null;
                    }),
                    window.WPPBridgeClient.getStatusReplies().catch(e => {
                        console.warn('[PostStatus] 获取回复失败:', e);
                        return null;
                    })
                ]);

                // 处理浏览者数据 - 直接使用浏览者列表
                // 注意：getStatusViewers() 返回的是所有状态的浏览者合并后的去重列表
                // 每个人只出现一次，viewCount 表示该用户浏览的状态数量
                if (viewersData && viewersData.viewers && viewersData.viewers.length > 0) {
                    // 直接使用浏览者列表，每个人的 viewCount 设为 1
                    // 因为当前 API 返回的是去重后的列表
                    viewsRankings = viewersData.viewers
                        .map(viewer => ({
                            id: viewer.id,
                            name: viewer.name || viewer.pushname || '',
                            profilePic: viewer.profilePic || '',
                            viewCount: 1, // 每个人至少浏览了 1 次
                            lastViewTime: viewer.viewTime || 0
                        }))
                        .sort((a, b) => (b.lastViewTime || 0) - (a.lastViewTime || 0)) // 按最近浏览时间排序
                        .slice(0, 10);
                    
                    console.log('[PostStatus] ✅ 浏览排行榜:', viewsRankings.length, '人');
                }

                // 处理回复数据 - 统计每个人的回复次数
                if (repliesData && repliesData.replies && repliesData.replies.length > 0) {
                    const replierCountMap = new Map();
                    
                    for (const reply of repliesData.replies) {
                        const id = reply.senderId || reply.from;
                        if (!id) continue;
                        
                        if (!replierCountMap.has(id)) {
                            replierCountMap.set(id, {
                                id: id,
                                name: reply.senderName || '',
                                replyCount: 0,
                                lastReplyTime: reply.timestamp || 0
                            });
                        }
                        const entry = replierCountMap.get(id);
                        entry.replyCount++;
                        entry.lastReplyTime = Math.max(entry.lastReplyTime, reply.timestamp || 0);
                    }

                    // 转换为数组并按回复次数排序
                    interactionsRankings = Array.from(replierCountMap.values())
                        .sort((a, b) => b.replyCount - a.replyCount)
                        .slice(0, 10);
                    
                    console.log('[PostStatus] ✅ 回复排行榜:', interactionsRankings.length, '人');
                }
            } 
            // 备用方案：使用 statusAnalytics
            else if (window.statusAnalytics) {
                console.log('[PostStatus] 📊 使用 statusAnalytics 获取排行榜数据...');
                [viewsRankings, interactionsRankings] = await Promise.all([
                    window.statusAnalytics.getViewerRankings('week').catch(() => []),
                    window.statusAnalytics.getInteractionRankings('week').catch(() => [])
                ]);
            }

            // 渲染结果
            container.innerHTML = this._generateInlineRankingsHTML(viewsRankings, interactionsRankings);

        } catch (error) {
            console.error('[PostStatus] 内联排行榜渲染失败:', error);
            container.innerHTML = `
                <div style="text-align: center; padding: 40px 20px; color: #ef4444;">
                    <span>❌ 加载失败: ${error.message}</span>
                </div>
            `;
        }
    }

    /**
     * 生成内联排行榜 HTML
     */
    _generateInlineRankingsHTML(viewsRankings, interactionsRankings) {
        const generateItems = (rankings, type) => {
            if (!rankings || rankings.length === 0) {
                return `
                    <div style="text-align: center; padding: 40px 20px; color: #64748b;">
                        <div style="font-size: 32px; margin-bottom: 12px; opacity: 0.6;">ℹ️</div>
                        <div style="font-size: 14px; font-weight: 600;">${type === 'views' ? '暂无浏览记录' : '暂无回复记录'}</div>
                        <div style="font-size: 12px; color: #94a3b8; margin-top: 4px;">此功能需要更多数据支持</div>
                    </div>
                `;
            }

            return rankings.slice(0, 10).map((item, index) => {
                const position = index + 1;
                const medal = position === 1 ? '🥇' : position === 2 ? '🥈' : position === 3 ? '🥉' : position + '.';
                const name = item.name || item.pushname || this._formatPhoneForRanking(item.id);
                const count = type === 'views' ? item.viewCount : (item.replyCount || 0);
                const countText = type === 'views' ? '次查看' : '次回复';
                const bgColor = position === 1 ? 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)' :
                               position === 2 ? 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)' :
                               position === 3 ? 'linear-gradient(135deg, #fed7aa 0%, #fdba74 100%)' : '#f8fafc';

                return `
                    <div style="display: flex; align-items: center; padding: 10px 12px; background: ${bgColor}; border-radius: 10px; margin-bottom: 8px; cursor: pointer;">
                        <span style="width: 28px; font-size: 16px; font-weight: 700; color: #64748b; text-align: center;">${medal}</span>
                        <div style="flex: 1; min-width: 0; margin-left: 10px;">
                            <div style="font-size: 13px; font-weight: 600; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${this._escapeHtmlForRanking(name)}</div>
                            <div style="font-size: 11px; color: #64748b;">${count} ${countText}</div>
                        </div>
                        <span style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 12px;">${count}</span>
                    </div>
                `;
            }).join('');
        };

        return `
            <div class="rankings-dual-container" style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; padding: 15px;">
                <div class="rankings-panel" style="background: white; border: 2px solid #e5e7eb; border-radius: 16px; overflow: hidden;">
                    <div style="padding: 16px 20px; background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%); border-bottom: 1px solid #e5e7eb;">
                        <div style="font-size: 14px; font-weight: 700; color: #1e293b; margin-bottom: 4px;">👁️ 查看谁最多浏览了你的状态</div>
                        <div style="font-size: 12px; color: #94a3b8;">前10个联系人</div>
                    </div>
                    <div style="padding: 12px; max-height: 350px; overflow-y: auto;">
                        ${generateItems(viewsRankings, 'views')}
                    </div>
                </div>
                <div class="rankings-panel" style="background: white; border: 2px solid #e5e7eb; border-radius: 16px; overflow: hidden;">
                    <div style="padding: 16px 20px; background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%); border-bottom: 1px solid #e5e7eb;">
                        <div style="font-size: 14px; font-weight: 700; color: #1e293b; margin-bottom: 4px;">💬 查看谁最多回复了你的状态</div>
                        <div style="font-size: 12px; color: #94a3b8;">前10个联系人</div>
                    </div>
                    <div style="padding: 12px; max-height: 350px; overflow-y: auto;">
                        ${generateItems(interactionsRankings, 'interactions')}
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 格式化电话号码（排行榜用）
     */
    _formatPhoneForRanking(id) {
        if (!id) return '未知用户';
        const phone = id.replace(/@c\.us$/, '').replace(/@s\.whatsapp\.net$/, '');
        if (phone.length > 10) {
            return '+' + phone;
        }
        return phone || '未知用户';
    }

    /**
     * HTML 转义（排行榜用）
     */
    _escapeHtmlForRanking(str) {
        if (typeof str !== 'string') return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    /**
     * 加载活动记录数据 - 两栏布局：左边浏览记录，右边互动/评论
     */
    async loadActivitiesData() {
        try {
            console.log('[PostStatus] 📋 开始加载活动记录（两栏布局）...');
            
            // 注入活动记录样式
            this.injectActivitiesStyles();
            
            // 并行加载浏览记录和互动记录
            await Promise.all([
                this.loadRecentViews(),
                this.loadRecentInteractions()
            ]);
            
            console.log('[PostStatus] ✅ 活动记录加载完成');
            
        } catch (error) {
            console.error('[PostStatus] ❌ 加载活动记录失败:', error);
        }
    }
    
    /**
     * 加载最近浏览记录（左栏）
     * 🔧 使用 WPPBridgeClient 解决上下文隔离问题
     */
    async loadRecentViews() {
        const container = document.getElementById('recent-views-list');
        if (!container) {
            console.warn('[PostStatus] 浏览记录容器不存在');
            return;
        }

        try {
            console.log('[PostStatus] 📋 开始加载浏览记录...');

            // 🔧 使用 WPPBridgeClient 获取浏览者数据（解决上下文隔离问题）
            if (!window.WPPBridgeClient) {
                console.error('[PostStatus] ❌ WPPBridgeClient 未加载');
                container.innerHTML = this.renderEmptyState('views');
                return;
            }

            // 等待桥接就绪
            if (!window.WPPBridgeClient.isReady) {
                console.log('[PostStatus] ⏳ 等待桥接就绪...');
                await window.WPPBridgeClient.init();
            }

            // 通过桥接获取浏览者详细信息
            console.log('[PostStatus] 🚀 通过 WPPBridgeClient.getStatusViewers() 获取浏览者...');
            const viewersData = await window.WPPBridgeClient.getStatusViewers();
            
            console.log('[PostStatus] 📊 获取到浏览者数据:', viewersData);

            if (!viewersData || !viewersData.viewers || viewersData.viewers.length === 0) {
                console.log('[PostStatus] ⚠️ 没有浏览者数据');
                container.innerHTML = this.renderEmptyState('views');
                return;
            }

            // 格式化浏览者数据
            let viewers = viewersData.viewers
                .sort((a, b) => (b.viewTime || 0) - (a.viewTime || 0))
                .slice(0, 10)
                .map(viewer => ({
                    id: viewer.id,
                    name: viewer.name || viewer.pushname || '',
                    phone: viewer.id?.split('@')[0] || '',
                    avatar: viewer.profilePic || '',
                    timestamp: viewer.viewTime || Date.now()
                }));

            console.log(`[PostStatus] ✅ 处理后有 ${viewers.length} 个浏览者`);

            if (viewers.length === 0) {
                container.innerHTML = this.renderEmptyState('views');
                return;
            }

            // 更新计数标签
            const countLabel = document.getElementById('views-count-label');
            if (countLabel) {
                countLabel.textContent = `${getPostStatusText('lastViews') || 'Últimas'} ${viewers.length} ${getPostStatusText('views') || 'visualizações'}`;
            }

            // 渲染浏览者列表
            container.innerHTML = this.renderViewersList(viewers);

        } catch (error) {
            console.error('[PostStatus] ❌ 加载浏览记录失败:', error);
            console.error('[PostStatus] 错误堆栈:', error.stack);
            container.innerHTML = this.renderEmptyState('views');
        }
    }
    
    /**
     * 加载最近互动/评论记录（右栏）
     * 🔧 使用 WPPBridgeClient 解决上下文隔离问题
     */
    async loadRecentInteractions() {
        const container = document.getElementById('recent-interactions-list');
        if (!container) {
            console.warn('[PostStatus] 互动记录容器不存在');
            return;
        }

        try {
            console.log('[PostStatus] 📋 开始加载互动记录...');

            // 🔧 使用 WPPBridgeClient 获取回复数据（解决上下文隔离问题）
            if (!window.WPPBridgeClient) {
                console.error('[PostStatus] ❌ WPPBridgeClient 未加载');
                container.innerHTML = this.renderEmptyState('interactions');
                return;
            }

            // 等待桥接就绪
            if (!window.WPPBridgeClient.isReady) {
                console.log('[PostStatus] ⏳ 等待桥接就绪...');
                await window.WPPBridgeClient.init();
            }

            // 通过桥接获取回复数据
            console.log('[PostStatus] 🚀 通过 WPPBridgeClient.getStatusReplies() 获取回复...');
            const repliesData = await window.WPPBridgeClient.getStatusReplies();
            
            console.log('[PostStatus] 📊 获取到回复数据:', repliesData);

            let allReplies = [];
            let totalReplies = 0;

            if (repliesData && repliesData.replies && repliesData.replies.length > 0) {
                // 直接使用回复列表，显示每个回复的详细信息
                allReplies = repliesData.replies.slice(0, 20); // 最多显示20条
                totalReplies = repliesData.totalCount || repliesData.replies.length;
            }

            console.log(`[PostStatus] ✅ 总共有 ${totalReplies} 个回复`);

            if (totalReplies === 0) {
                container.innerHTML = this.renderEmptyState('interactions');
                return;
            }

            // 更新计数标签
            const countLabel = document.getElementById('interactions-count-label');
            if (countLabel) {
                countLabel.textContent = `${getPostStatusText('totalReplies') || 'Total'} ${totalReplies} ${getPostStatusText('replies') || 'respostas'}`;
            }

            // 渲染回复列表（详细版）
            container.innerHTML = this.renderRepliesDetailList(allReplies, totalReplies);

        } catch (error) {
            console.error('[PostStatus] ❌ 加载互动记录失败:', error);
            container.innerHTML = this.renderEmptyState('interactions');
        }
    }

    /**
     * 渲染回复详细列表
     */
    renderRepliesDetailList(replies, totalReplies) {
        if (!replies || replies.length === 0) {
            return this.renderEmptyState('interactions');
        }

        return `
            <div class="activity-interactions-list">
                ${replies.map(reply => `
                    <div class="activity-interaction-item" data-id="${reply.senderId}" onclick="window.postStatusUI?.openChat('${reply.senderId}')">
                        <div class="interaction-avatar">
                            <div class="avatar-fallback"><i class="mdi mdi-account"></i></div>
                        </div>
                        <div class="interaction-info">
                            <div class="interaction-name">${reply.senderName || this.formatPhoneNumber(reply.senderId)}</div>
                            <div class="interaction-content">
                                <i class="mdi mdi-reply"></i>
                                ${reply.content ? this.escapeHtml(reply.content.substring(0, 50)) + (reply.content.length > 50 ? '...' : '') : '[' + (reply.type || 'media') + ']'}
                            </div>
                        </div>
                        <div class="interaction-time">
                            <i class="mdi mdi-clock-outline"></i>
                            ${this.formatRelativeTime(reply.timestamp)}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    /**
     * HTML 转义
     */
    escapeHtml(str) {
        if (typeof str !== 'string') return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
    
    /**
     * 渲染浏览者列表
     */
    renderViewersList(viewers) {
        if (!viewers || viewers.length === 0) {
            return this.renderEmptyState('views');
        }
        
        return `
            <div class="activity-viewers-list">
                ${viewers.map(viewer => `
                    <div class="activity-viewer-item" data-id="${viewer.id}" onclick="window.postStatusUI?.openChat('${viewer.id}')">
                        <div class="activity-viewer-avatar">
                            ${viewer.avatar 
                                ? `<img src="${viewer.avatar}" alt="${viewer.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                                   <div class="avatar-fallback" style="display:none;"><i class="mdi mdi-account"></i></div>`
                                : `<div class="avatar-fallback"><i class="mdi mdi-account"></i></div>`
                            }
                        </div>
                        <div class="activity-viewer-info">
                            <div class="activity-viewer-name">${viewer.name}</div>
                            <div class="activity-viewer-phone">${viewer.phone}</div>
                        </div>
                        <div class="activity-viewer-time">
                            <i class="mdi mdi-clock-outline"></i>
                            ${this.formatRelativeTime(viewer.timestamp)}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }
    
    /**
     * 渲染互动/评论列表
     */
    renderInteractionsList(interactions) {
        if (!interactions || interactions.length === 0) {
            return this.renderEmptyState('interactions');
        }
        
        return `
            <div class="activity-interactions-list">
                ${interactions.map(interaction => `
                    <div class="activity-interaction-item" data-id="${interaction.id}" onclick="window.postStatusUI?.openChat('${interaction.id}')">
                        <div class="activity-interaction-avatar">
                            ${interaction.avatar 
                                ? `<img src="${interaction.avatar}" alt="${interaction.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                                   <div class="avatar-fallback" style="display:none;"><i class="mdi mdi-account"></i></div>`
                                : `<div class="avatar-fallback"><i class="mdi mdi-account"></i></div>`
                            }
                        </div>
                        <div class="activity-interaction-content">
                            <div class="activity-interaction-header">
                                <span class="activity-interaction-name">${interaction.name}</span>
                                <span class="activity-interaction-time">
                                    <i class="mdi mdi-clock-outline"></i>
                                    ${this.formatRelativeTime(interaction.timestamp)}
                                </span>
                            </div>
                            <div class="activity-interaction-phone">${interaction.phone}</div>
                            ${interaction.message ? `
                                <div class="activity-interaction-message">
                                    ${interaction.message.length > 50 ? interaction.message.substring(0, 50) + '...' : interaction.message}
                                </div>
                            ` : ''}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }
    
    /**
     * 渲染空状态
     */
    renderEmptyState(type) {
        const config = {
            views: {
                icon: 'mdi-eye-off-outline',
                title: getPostStatusText('noViews') || 'Nenhuma visualização',
                desc: getPostStatusText('noViewsDesc') || 'As visualizações dos seus status aparecerão aqui'
            },
            interactions: {
                icon: 'mdi-message-off-outline',
                title: getPostStatusText('noInteractions') || 'Nenhuma interação',
                desc: getPostStatusText('noInteractionsDesc') || 'As respostas aos seus status aparecerão aqui'
            }
        };
        
        const c = config[type] || config.views;
        
        return `
            <div class="activity-empty-state">
                <div class="activity-empty-icon">
                    <i class="mdi ${c.icon}"></i>
                </div>
                <p class="activity-empty-title">${c.title}</p>
                <p class="activity-empty-desc">${c.desc}</p>
            </div>
        `;
    }
    
    /**
     * 格式化电话号码
     */
    formatPhoneNumber(jid) {
        if (!jid) return '';
        const phone = jid.replace('@c.us', '').replace('@s.whatsapp.net', '');
        if (phone.length > 10) {
            return `+${phone.substring(0, 2)} ${phone.substring(2, 4)} ${phone.substring(4)}`;
        }
        return phone;
    }
    
    /**
     * 格式化相对时间
     */
    formatRelativeTime(timestamp) {
        if (!timestamp) return '';
        
        const now = Date.now();
        const diff = now - timestamp;
        
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);
        
        if (minutes < 1) return getPostStatusText('justNow') || 'agora';
        if (minutes < 60) return `${minutes}min`;
        if (hours < 24) return `${hours}h`;
        if (days < 7) return `${days}${getPostStatusText('days') || 'dias'}`;
        
        return new Date(timestamp).toLocaleDateString();
    }
    
    /**
     * 打开与联系人的聊天
     */
    openChat(contactId) {
        if (!contactId) return;
        
        try {
            // 使用 WPP 打开聊天
            if (this.wppBridge && this.wppBridge.isReady) {
                this.wppBridge.request('OPEN_CHAT', { chatId: contactId });
            } else {
                // 备用方案：使用 URL
                const phone = contactId.replace('@c.us', '').replace('@s.whatsapp.net', '');
                window.open(`https://web.whatsapp.com/send?phone=${phone}`, '_blank');
            }
        } catch (error) {
            console.error('[PostStatus] 打开聊天失败:', error);
        }
    }
    
    /**
     * 按日期分组活动记录
     */
    groupActivitiesByDate(activities) {
        const groups = {};
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        
        activities.forEach(activity => {
            const date = new Date(activity.timestamp);
            let dateKey;
            
            if (date.toDateString() === today.toDateString()) {
                dateKey = '今天';
            } else if (date.toDateString() === yesterday.toDateString()) {
                dateKey = '昨天';
            } else {
                dateKey = date.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' });
            }
            
            if (!groups[dateKey]) {
                groups[dateKey] = [];
            }
            groups[dateKey].push(activity);
        });
        
        return groups;
    }
    
    /**
     * 注入活动记录样式
     */
    injectActivitiesStyles() {
        if (document.getElementById('activities-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'activities-styles';
        style.textContent = `
            #postStatusModalOverlay .activities-container {
                padding: 8px 0 !important;
            }
            
            #postStatusModalOverlay .activities-date-group {
                margin-bottom: 16px !important;
            }
            
            #postStatusModalOverlay .activities-date-header {
                display: flex !important;
                align-items: center !important;
                gap: 8px !important;
                padding: 8px 12px !important;
                font-size: 12px !important;
                font-weight: 600 !important;
                color: #64748b !important;
                text-transform: uppercase !important;
                letter-spacing: 0.5px !important;
            }
            
            #postStatusModalOverlay .activities-date-header i {
                font-size: 14px !important;
                color: #94a3b8 !important;
            }
            
            #postStatusModalOverlay .activities-list {
                display: flex !important;
                flex-direction: column !important;
                gap: 8px !important;
                padding: 0 8px !important;
            }
            
            #postStatusModalOverlay .activity-item {
                display: flex !important;
                gap: 12px !important;
                padding: 12px !important;
                background: #ffffff !important;
                border-radius: 12px !important;
                border: 1px solid #f1f5f9 !important;
                transition: all 0.2s ease !important;
                animation: activitySlideIn 0.3s ease-out backwards !important;
            }
            
            #postStatusModalOverlay .activity-item:hover {
                background: #fafbfc !important;
                border-color: #e2e8f0 !important;
                transform: translateX(4px) !important;
            }
            
            #postStatusModalOverlay .activity-icon {
                width: 40px !important;
                height: 40px !important;
                border-radius: 10px !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                flex-shrink: 0 !important;
            }
            
            #postStatusModalOverlay .activity-icon i {
                font-size: 18px !important;
            }
            
            #postStatusModalOverlay .activity-content {
                flex: 1 !important;
                min-width: 0 !important;
            }
            
            #postStatusModalOverlay .activity-header {
                display: flex !important;
                justify-content: space-between !important;
                align-items: center !important;
                margin-bottom: 4px !important;
            }
            
            #postStatusModalOverlay .activity-title {
                font-size: 13px !important;
                font-weight: 600 !important;
                color: #1e293b !important;
            }
            
            #postStatusModalOverlay .activity-time {
                display: flex !important;
                align-items: center !important;
                gap: 4px !important;
                font-size: 11px !important;
                color: #94a3b8 !important;
            }
            
            #postStatusModalOverlay .activity-time i {
                font-size: 12px !important;
            }
            
            #postStatusModalOverlay .activity-preview {
                padding: 8px 10px !important;
                background: #f8fafc !important;
                border-radius: 8px !important;
                border-left: 3px solid #667eea !important;
                margin: 8px 0 !important;
            }
            
            #postStatusModalOverlay .activity-preview p {
                margin: 0 !important;
                font-size: 12px !important;
                color: #64748b !important;
                line-height: 1.5 !important;
                word-break: break-word !important;
            }
            
            #postStatusModalOverlay .activity-tags {
                display: flex !important;
                gap: 6px !important;
                flex-wrap: wrap !important;
                margin-top: 8px !important;
            }
            
            #postStatusModalOverlay .activity-tag {
                padding: 3px 8px !important;
                border-radius: 6px !important;
                font-size: 10px !important;
                font-weight: 600 !important;
            }
            
            #postStatusModalOverlay .activities-empty {
                display: flex !important;
                flex-direction: column !important;
                align-items: center !important;
                justify-content: center !important;
                padding: 60px 20px !important;
                text-align: center !important;
            }
            
            #postStatusModalOverlay .activities-empty-icon {
                width: 64px !important;
                height: 64px !important;
                border-radius: 50% !important;
                background: #f1f5f9 !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                margin-bottom: 16px !important;
            }
            
            #postStatusModalOverlay .activities-empty-icon i {
                font-size: 28px !important;
                color: #94a3b8 !important;
            }
            
            #postStatusModalOverlay .activities-empty-title {
                font-size: 15px !important;
                font-weight: 600 !important;
                color: #475569 !important;
                margin: 0 0 4px 0 !important;
            }
            
            #postStatusModalOverlay .activities-empty-desc {
                font-size: 13px !important;
                color: #94a3b8 !important;
                margin: 0 !important;
            }
            
            @keyframes activitySlideIn {
                from {
                    opacity: 0;
                    transform: translateY(8px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }
            
            /* ==================== 两栏活动布局样式 ==================== */
            #postStatusModalOverlay .activity-list-container {
                padding: 0 !important;
            }
            
            #postStatusModalOverlay .activity-viewers-list,
            #postStatusModalOverlay .activity-interactions-list {
                display: flex !important;
                flex-direction: column !important;
                gap: 8px !important;
            }
            
            /* 浏览者列表项 */
            #postStatusModalOverlay .activity-viewer-item {
                display: flex !important;
                align-items: center !important;
                gap: 12px !important;
                padding: 10px 12px !important;
                background: #ffffff !important;
                border-radius: 10px !important;
                border: 1px solid #f1f5f9 !important;
                cursor: pointer !important;
                transition: all 0.2s ease !important;
            }
            
            #postStatusModalOverlay .activity-viewer-item:hover {
                background: #f8fafc !important;
                border-color: #e2e8f0 !important;
                transform: translateX(4px) !important;
            }
            
            #postStatusModalOverlay .activity-viewer-avatar {
                width: 40px !important;
                height: 40px !important;
                border-radius: 50% !important;
                overflow: hidden !important;
                flex-shrink: 0 !important;
                background: #f1f5f9 !important;
            }
            
            #postStatusModalOverlay .activity-viewer-avatar img {
                width: 100% !important;
                height: 100% !important;
                object-fit: cover !important;
            }
            
            #postStatusModalOverlay .avatar-fallback {
                width: 100% !important;
                height: 100% !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
                color: white !important;
            }
            
            #postStatusModalOverlay .avatar-fallback i {
                font-size: 20px !important;
            }
            
            #postStatusModalOverlay .activity-viewer-info {
                flex: 1 !important;
                min-width: 0 !important;
            }
            
            #postStatusModalOverlay .activity-viewer-name {
                font-size: 13px !important;
                font-weight: 600 !important;
                color: #1e293b !important;
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
            }
            
            #postStatusModalOverlay .activity-viewer-phone {
                font-size: 11px !important;
                color: #94a3b8 !important;
            }
            
            #postStatusModalOverlay .activity-viewer-time {
                display: flex !important;
                align-items: center !important;
                gap: 4px !important;
                font-size: 11px !important;
                color: #94a3b8 !important;
                flex-shrink: 0 !important;
            }
            
            #postStatusModalOverlay .activity-viewer-time i {
                font-size: 12px !important;
            }
            
            /* 互动列表项 */
            #postStatusModalOverlay .activity-interaction-item {
                display: flex !important;
                gap: 12px !important;
                padding: 12px !important;
                background: #ffffff !important;
                border-radius: 10px !important;
                border: 1px solid #f1f5f9 !important;
                cursor: pointer !important;
                transition: all 0.2s ease !important;
            }
            
            #postStatusModalOverlay .activity-interaction-item:hover {
                background: #f8fafc !important;
                border-color: #e2e8f0 !important;
                transform: translateX(4px) !important;
            }
            
            #postStatusModalOverlay .activity-interaction-avatar {
                width: 40px !important;
                height: 40px !important;
                border-radius: 50% !important;
                overflow: hidden !important;
                flex-shrink: 0 !important;
                background: #f1f5f9 !important;
            }
            
            #postStatusModalOverlay .activity-interaction-avatar img {
                width: 100% !important;
                height: 100% !important;
                object-fit: cover !important;
            }
            
            #postStatusModalOverlay .activity-interaction-content {
                flex: 1 !important;
                min-width: 0 !important;
            }
            
            #postStatusModalOverlay .activity-interaction-header {
                display: flex !important;
                justify-content: space-between !important;
                align-items: center !important;
                margin-bottom: 2px !important;
            }
            
            #postStatusModalOverlay .activity-interaction-name {
                font-size: 13px !important;
                font-weight: 600 !important;
                color: #1e293b !important;
            }
            
            #postStatusModalOverlay .activity-interaction-time {
                display: flex !important;
                align-items: center !important;
                gap: 4px !important;
                font-size: 11px !important;
                color: #94a3b8 !important;
            }
            
            #postStatusModalOverlay .activity-interaction-time i {
                font-size: 12px !important;
            }
            
            #postStatusModalOverlay .activity-interaction-phone {
                font-size: 11px !important;
                color: #94a3b8 !important;
                margin-bottom: 6px !important;
            }
            
            #postStatusModalOverlay .activity-interaction-message {
                padding: 8px 10px !important;
                background: #f8fafc !important;
                border-radius: 8px !important;
                border-left: 3px solid #7c3aed !important;
                font-size: 12px !important;
                color: #64748b !important;
                line-height: 1.4 !important;
            }
            
            /* 空状态样式 */
            #postStatusModalOverlay .activity-empty-state {
                display: flex !important;
                flex-direction: column !important;
                align-items: center !important;
                justify-content: center !important;
                padding: 40px 20px !important;
                text-align: center !important;
            }
            
            #postStatusModalOverlay .activity-empty-icon {
                width: 56px !important;
                height: 56px !important;
                border-radius: 50% !important;
                background: #f1f5f9 !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                margin-bottom: 12px !important;
            }
            
            #postStatusModalOverlay .activity-empty-icon i {
                font-size: 24px !important;
                color: #94a3b8 !important;
            }
            
            #postStatusModalOverlay .activity-empty-title {
                font-size: 14px !important;
                font-weight: 600 !important;
                color: #475569 !important;
                margin: 0 0 4px 0 !important;
            }
            
            #postStatusModalOverlay .activity-empty-desc {
                font-size: 12px !important;
                color: #94a3b8 !important;
                margin: 0 !important;
            }
        `;
        document.head.appendChild(style);
    }

    /**
     * 获取存储的活动记录
     */
    getStoredActivities() {
        try {
            const stored = localStorage.getItem('status_activities');
            if (!stored) return [];
            
            const activities = JSON.parse(stored);
            
            // 只保留最近30天的记录
            const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
            return activities.filter(a => a.timestamp > thirtyDaysAgo)
                .sort((a, b) => b.timestamp - a.timestamp)
                .slice(0, 50); // 最多50条
                
        } catch (error) {
            console.error('[PostStatus] 读取活动记录失败:', error);
            return [];
        }
    }

    /**
     * 记录活动
     */
    recordActivity(activity) {
        try {
            const activities = this.getStoredActivities();
            activities.unshift({
                ...activity,
                timestamp: Date.now()
            });
            
            // 只保留最近100条
            const trimmed = activities.slice(0, 100);
            localStorage.setItem('status_activities', JSON.stringify(trimmed));
            
            console.log('[PostStatus] ✅ 活动已记录');
        } catch (error) {
            console.error('[PostStatus] 记录活动失败:', error);
        }
    }

    /**
     * 加载分析数据
     * 注意: 新设计使用 initAnalyticsComponents() 处理所有 Analytics 逻辑
     */
    async loadAnalyticsData() {
        try {
            console.log('[PostStatus] 📈 开始加载分析数据...');
            
            // 初始化新的 Analytics 组件（使用新设计的图表容器）
            this.initAnalyticsComponents();
            
            console.log('[PostStatus] ✅ 分析数据已显示');
            
        } catch (error) {
            console.error('[PostStatus] ❌ 加载分析数据失败:', error);
        }
    }
    
    /**
     * 准备图表数据
     */
    prepareChartData(activities) {
        // 按日期分组统计
        const dailyStats = {};
        
        activities.forEach(activity => {
            const date = new Date(activity.timestamp);
            const dateKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
            
            if (!dailyStats[dateKey]) {
                dailyStats[dateKey] = { text: 0, media: 0, total: 0 };
            }
            
            dailyStats[dateKey].total++;
            if (activity.type === 'text') {
                dailyStats[dateKey].text++;
            } else {
                dailyStats[dateKey].media++;
            }
        });
        
        return dailyStats;
    }
    
    /**
     * 渲染趋势图表
     */
    renderTrendChart(chartData, days = 7) {
        const chartContainer = document.getElementById('status-trend-chart');
        if (!chartContainer) return;
        
        // 检查 ApexCharts 是否可用
        if (typeof ApexCharts === 'undefined') {
            console.warn('[PostStatus] ApexCharts 未加载');
            chartContainer.innerHTML = `
                <div class="text-center text-muted" style="padding: 80px 0;">
                    <i class="mdi mdi-chart-line" style="font-size: 2rem; opacity: 0.3;"></i>
                    <p style="margin-top: 10px;">图表库未加载</p>
                </div>
            `;
            return;
        }
        
        // 生成日期范围
        const dates = [];
        const textData = [];
        const mediaData = [];
        
        for (let i = days - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateKey = date.toISOString().split('T')[0];
            
            dates.push(date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }));
            textData.push(chartData[dateKey]?.text || 0);
            mediaData.push(chartData[dateKey]?.media || 0);
        }
        
        // 销毁旧图表
        if (this._trendChart) {
            this._trendChart.destroy();
        }
        
        // 创建新图表
        const options = {
            series: [{
                name: getPostStatusText('textodostatus') || '文本状态',
                data: textData
            }, {
                name: getPostStatusText('postarstatusmsg1') || '媒体状态',
                data: mediaData
            }],
            chart: {
                type: 'area',
                height: 250,
                toolbar: { show: false },
                fontFamily: 'inherit'
            },
            colors: ['#667eea', '#10b981'],
            dataLabels: { enabled: false },
            stroke: {
                curve: 'smooth',
                width: 2
            },
            fill: {
                type: 'gradient',
                gradient: {
                    shadeIntensity: 1,
                    opacityFrom: 0.4,
                    opacityTo: 0.1,
                    stops: [0, 90, 100]
                }
            },
            xaxis: {
                categories: dates,
                labels: {
                    style: { fontSize: '11px' }
                }
            },
            yaxis: {
                labels: {
                    formatter: (val) => Math.round(val)
                }
            },
            tooltip: {
                shared: true,
                intersect: false
            },
            legend: {
                position: 'top',
                horizontalAlign: 'right'
            }
        };
        
        this._trendChart = new ApexCharts(chartContainer, options);
        this._trendChart.render();
    }
    
    /**
     * 绑定分析时间范围切换事件
     */
    bindAnalyticsPeriodEvents() {
        const buttons = document.querySelectorAll('.analytics-period');
        buttons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                // 更新按钮状态
                buttons.forEach(b => {
                    b.classList.remove('btn-primary');
                    b.classList.add('btn-outline-secondary');
                });
                e.target.classList.remove('btn-outline-secondary');
                e.target.classList.add('btn-primary');
                
                // 重新渲染图表
                const period = parseInt(e.target.dataset.period);
                const activities = this.getStoredActivities();
                const chartData = this.prepareChartData(activities);
                this.renderTrendChart(chartData, period);
            });
        });
    }

    /**
     * 计算统计数据
     */
    calculateStats(activities) {
        const stats = {
            total: activities.length,
            textCount: activities.filter(a => a.type === 'text').length,
            mediaCount: activities.filter(a => a.type !== 'text').length,
            scheduledCount: activities.filter(a => a.scheduled).length
        };
        
        stats.textPercentage = stats.total > 0 ? Math.round((stats.textCount / stats.total) * 100) : 0;
        stats.mediaPercentage = stats.total > 0 ? Math.round((stats.mediaCount / stats.total) * 100) : 0;
        
        return stats;
    }

    /**
     * 颜色转换
     */
    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : { r: 255, g: 255, b: 255 };
    }

    /**
     * 生成唯一ID
     */
    generateId() {
        return 'file_' + Math.random().toString(36).substr(2, 9);
    }
}

// 创建全局实例
if (typeof window !== 'undefined') {
    window.postStatusUI = new PostStatusUI();
}
