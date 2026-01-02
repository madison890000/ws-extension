/**
 * WhatsUp+ Analytics UI Module
 * 分析界面用户交互组件
 */

class AnalyticsUI {
    constructor() {
        this.core = null;
        this.charts = {};
        this.modal = null;
        this.currentPeriod = 7; // 默认显示7天数据
    }

    /**
     * 创建分析界面
     */
    create(analyticsCore) {
        try {
            this.core = analyticsCore;
            console.log('🎨 Creating Analytics UI...');

            // 获取本地化文本
            const locales = this.getLocales();
            console.log('📝 [Analytics] Locales loaded:', {
                sentToday: locales.sentToday,
                overview: locales.overview,
                exportToExcel: locales.exportToExcel
            });

            // 获取统计数据
            const stats = this.core.getStats();
            const messages = this.core.getMessages(2000); // 最近2000条消息

            // 创建模态框HTML
            const modalHTML = this.buildModalHTML(locales, stats);

            // 添加到页面
            document.body.insertAdjacentHTML('beforeend', modalHTML);

            // 获取模态框元素
            this.modal = document.getElementById('analytics_wup');

            // 绑定事件处理器
            this.bindEventHandlers();

            // 显示模态框
            this.showModal();

            // 初始化图表
            this.initializeCharts(messages, stats);

            // 填充数据表格
            this.populateDataTable(messages);

            console.log('✅ Analytics UI created successfully');

        } catch (error) {
            console.error('❌ Failed to create Analytics UI:', error);
        }
    }

    /**
     * 构建模态框HTML
     */
    buildModalHTML(locales, stats) {
        return `
        <div class="modal fade show" id="analytics_wup" tabindex="-1" aria-modal="true" role="dialog">
            <div class="modal-dialog modal-xl" style="max-width: 1600px; height: 90vh; display: flex; align-items: center;">
                <div class="modal-content" style="height: 90vh; display: flex; flex-direction: column;">
                    <div class="modal-body" style="flex: 1; overflow-y: auto; padding: 2rem;">
                        <button type="button" id="btn-close" class="btn-close" data-bs-dismiss="modal" style="position: absolute; top: 15px; right: 15px; z-index: 10;" aria-label="Close"></button>
                        <div class="text-center" style="margin-top: 10px;margin-bottom: 30px;">
                            <h3 style="font-weight: 600;color: #495057;"><i class="mdi mdi-chart-box-outline mr-2"></i>Analytics</h3>
                        </div>
                        <div class="content-page">
                            <div class="content">
                                <div class="container-fluid">
                                    
                                    <!-- 统计卡片行 -->
                                    <div class="row mb-3">
                                        ${this.buildStatsCards(locales, stats)}
                                    </div>

                                    <!-- 图表和统计行 -->
                                    <div class="row mb-3">
                                        ${this.buildChartsSection(locales)}
                                    </div>
                                    
                                    <!-- 数据表格行 -->
                                    <div class="row">
                                        ${this.buildDataTableSection(locales)}
                                    </div>

                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>`;
    }

    /**
     * 构建统计卡片
     */
    buildStatsCards(locales, stats) {
        const cards = [
            {
                id: 'today',
                title: locales.sentToday,
                value: stats.sentToday || 0,
                chartId: 'today-revenue-chart',
                className: 'enviototalhoje',
                percentClass: 'porcentagem-hoje'
            },
            {
                id: 'excel',
                title: locales.sentExcel,
                value: (stats.byMethod && stats.byMethod.excel) || 0,
                chartId: 'today-product-sold-chart',
                className: 'enviototalexcel',
                percentClass: 'porcentagem-excel'
            },
            {
                id: 'private',
                title: locales.sentPrivate,
                value: (stats.byMethod && stats.byMethod.participantes) || 0,
                chartId: 'today-new-customer-chart',
                className: 'enviototalprivado',
                percentClass: 'porcentagem-participante'
            },
            {
                id: 'scheduled',
                title: locales.sentScheduled,
                value: this.core.getMessages().filter(m => m.agendado === 1).length || 0,
                chartId: 'today-new-visitors-chart',
                className: 'enviototalagendados',
                percentClass: 'porcentagem-agendado'
            }
        ];

        return cards.map(card => `
            <div class="col-md-6 col-xl-3">
                <div class="card">
                    <div class="card-body p-0">
                        <div class="media p-3">
                            <div class="media-body">
                                <span class="text-muted text-uppercase font-size-12 font-weight-bold">${card.title}</span>
                                <h2 id="${card.id}" class="mb-0 doidera ${card.className}">${card.value}</h2>
                            </div>
                            <div class="align-self-center">
                                <div id="${card.chartId}" class="apex-charts"></div>
                                <span class="text-success font-weight-bold font-size-13 ${card.percentClass}">
                                    <i class='uil uil-arrow-up'></i> 0%
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    }

    /**
     * 构建图表区域
     */
    buildChartsSection(locales) {
        return `
            <div class="col-xl-3">
                <div class="card">
                    <div class="card-body p-0">
                        <h5 class="text-muted text-uppercase font-size-12 font-weight-bold border-bottom bordadark p-3 mb-0">${locales.overview}</h5>
                        <div style="overflow-y: scroll;height: 272px;">
                            ${this.buildOverviewStats(locales)}
                        </div>
                    </div>
                </div>
            </div>

            <div class="col-xl-6">
                <div class="card">
                    <div class="card-body pb-0">
                        <ul class="nav card-nav float-right">
                            <li class="nav-item">
                                <a class="nav-link text-muted" href="#" id="relal7">7d</a>
                            </li>
                            <li class="nav-item">
                                <a class="nav-link text-muted" href="#" id="relal15">15d</a>
                            </li>
                            <li class="nav-item">
                                <a class="nav-link text-muted" href="#" id="relal30">1m</a>
                            </li>
                        </ul>
                        <h5 class="text-muted text-uppercase font-size-12 font-weight-bold mb-0">${locales.dailySends}</h5>
                        <div id="revenue-chart" class="apex-charts mt-3" dir="ltr"></div>
                    </div>
                </div>
            </div>

            <div class="col-xl-3">
                <div class="card">
                    <div class="card-body pb-0">
                        <h5 class="text-muted text-uppercase font-size-12 font-weight-bold mb-0">${locales.deviceTypes}</h5>
                        <div id="targets-chart" class="apex-charts" dir="ltr"></div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 构建概览统计
     */
    buildOverviewStats(locales) {
        const stats = this.core.getStats();
        const overviewItems = [
            {
                icon: 'users',
                value: stats.totalSent || 0,
                label: locales.totalSends,
                className: 'totalgeral'
            },
            {
                icon: 'image',
                value: (stats.byType && stats.byType.image) || 0,
                label: locales.totalImages,
                className: 'totalimg'
            },
            {
                icon: 'video',
                value: (stats.byType && stats.byType.video) || 0,
                label: locales.totalVideos,
                className: 'totalvideo'
            },
            {
                icon: 'message-square',
                value: (stats.byType && stats.byType.texto) || 0,
                label: locales.totalTexts,
                className: 'totaltexto'
            },
            {
                icon: 'link',
                value: (stats.byType && stats.byType.link) || 0,
                label: locales.totalLinks,
                className: 'totallink'
            },
            {
                icon: 'mic',
                value: (stats.byType && stats.byType.audio) || 0,
                label: locales.totalAudios,
                className: 'totalaudio'
            }
        ];

        return overviewItems.map((item, index) => `
            <div class="media px-3 py-4 ${index < overviewItems.length - 1 ? 'border-bottom bordadark' : ''}">
                <div class="media-body">
                    <h4 class="mt-0 mb-1 font-size-22 doidera ${item.className}">${item.value}</h4>
                    <span class="text-muted">${item.label}</span>
                </div>
                <i data-feather="${item.icon}" class="align-self-center icon-dual icon-lg"></i>
            </div>
        `).join('');
    }

    /**
     * 构建数据表格区域
     */
    buildDataTableSection(locales) {
        return `
            <div class="col-xl-5">
                <div class="card">
                    <div class="card-body">
                        <h5 class="text-muted text-uppercase font-size-12 font-weight-bold p-3 mb-0">${locales.sendsByCategory}</h5>
                        <div id="sales-by-category-chart" class="apex-charts mb-0 mt-4" dir="ltr"></div>
                    </div>
                </div>
            </div>
            
            <div class="col-xl-7">
                <div class="card">
                    <div class="card-body">
                        <a href="#" id="exportar-enviados" class="btn btn-primary btn-sm float-right">
                            <i class='uil uil-export ml-1'></i> ${locales.exportToExcel}
                        </a>
                        <h5 class="text-muted text-uppercase font-size-12 font-weight-bold p-3 mb-0">${locales.recentSends}</h5>
                        
                        <div class="mt-4" style="overflow-y: scroll;height: 272px;">
                            <table class="table">
                                <thead>
                                    <tr>
                                        <th scope="col">#</th>
                                        <th scope="col">${locales.to}</th>
                                        <th scope="col">${locales.type}</th>
                                        <th scope="col">${locales.sendType}</th>
                                        <th scope="col">${locales.date}</th>
                                        <th scope="col">Status</th>
                                    </tr>
                                </thead>
                                <tbody id="insereaky">
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 绑定事件处理器
     */
    bindEventHandlers() {
        // 关闭按钮
        const closeBtn = document.getElementById('btn-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.close());
        }

        // 时间段选择
        ['relal7', 'relal15', 'relal30'].forEach((id, index) => {
            const btn = document.getElementById(id);
            if (btn) {
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    const days = [7, 15, 30][index];
                    this.updatePeriod(days);
                });
            }
        });

        // 导出按钮
        const exportBtn = document.getElementById('exportar-enviados');
        if (exportBtn) {
            exportBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.core.exportData();
            });
        }

        // ESC键关闭
        this.escKeyHandler = (e) => {
            if (e.key === 'Escape' && this.modal) {
                this.close();
            }
        };
        document.addEventListener('keydown', this.escKeyHandler);
    }

    /**
     * 初始化图表
     */
    initializeCharts(messages, stats) {
        try {
            // 检查ApexCharts是否可用
            if (typeof ApexCharts === 'undefined') {
                console.error('ApexCharts library not available');
                return;
            }

            // 准备数据
            const dailyData = this.prepareDailyData(messages, this.currentPeriod);
            const categoryData = this.prepareCategoryData(stats);
            const targetData = this.prepareTargetData(stats);

            // 创建小型统计图表
            this.createMiniCharts(dailyData);

            // 创建主要图表
            this.createMainChart(dailyData);
            this.createCategoryChart(categoryData);
            this.createTargetChart(targetData);

            console.log('📊 Charts initialized successfully');

        } catch (error) {
            console.error('❌ Failed to initialize charts:', error);
        }
    }

    /**
     * 准备每日数据
     */
    prepareDailyData(messages, days) {
        const groups = this.core.groupByDate(messages, days);
        const labels = [];
        const data = [];

        // 按日期排序
        const sortedDates = Object.keys(groups).sort((a, b) => new Date(a) - new Date(b));

        sortedDates.forEach(date => {
            // 格式化日期显示
            const dateLabel = date.replace(/\/202[0-9]/, '');
            labels.push(dateLabel);
            
            // 使用 count 属性而不是 length
            const count = groups[date].count || 0;
            data.push(count);
        });

        return { labels, data };
    }

    /**
     * 准备分类数据
     */
    prepareCategoryData(stats) {
        const categories = [];
        const values = [];

        Object.entries(stats.byMethod).forEach(([method, count]) => {
            if (count > 0) {
                categories.push(this.getMethodLabel(method));
                values.push(count);
            }
        });

        return { categories, values };
    }

    /**
     * 准备目标数据
     */
    prepareTargetData(stats) {
        const locales = this.getLocales();
        return {
            labels: [locales.contacts, locales.nonContacts, locales.groups],
            data: [
                (stats.byTarget && stats.byTarget.contacts) || 0,
                (stats.byTarget && stats.byTarget.non_contacts) || 0,
                (stats.byTarget && stats.byTarget.groups) || 0
            ]
        };
    }

    /**
     * 创建小型图表
     */
    createMiniCharts(dailyData) {
        const chartConfig = {
            chart: {
                type: 'area',
                height: 45,
                width: 90,
                sparkline: { enabled: true }
            },
            stroke: { width: 2, curve: 'smooth' },
            markers: { size: 0 },
            colors: ['#5d976b'],
            fill: {
                type: 'gradient',
                gradient: {
                    type: 'vertical',
                    shadeIntensity: 1,
                    inverseColors: false,
                    opacityFrom: 0.45,
                    opacityTo: 0.05,
                    stops: [45, 100]
                }
            },
            tooltip: { enabled: false }
        };

        // 为每个小图表创建实例
        ['today-revenue-chart', 'today-product-sold-chart', 'today-new-customer-chart', 'today-new-visitors-chart'].forEach(chartId => {
            const element = document.querySelector(`#${chartId}`);
            if (element) {
                const config = {
                    ...chartConfig,
                    series: [{ data: dailyData.data.length > 0 ? dailyData.data : [0, 0, 0, 0, 0] }]
                };
                this.charts[chartId] = new ApexCharts(element, config);
                this.charts[chartId].render();
            }
        });
    }

    /**
     * 创建主图表
     */
    createMainChart(dailyData) {
        const element = document.querySelector('#revenue-chart');
        if (!element) return;

        const config = {
            chart: {
                height: 270,
                type: 'area'
            },
            grid: { show: false },
            dataLabels: { enabled: false },
            stroke: { curve: 'smooth', width: 4 },
            series: [{
                name: '发送量',
                data: dailyData.data
            }],
            zoom: { enabled: false },
            legend: { show: false },
            colors: ['#5d976b'],
            xaxis: {
                type: 'string',
                categories: dailyData.labels,
                tooltip: { enabled: false },
                axisBorder: { show: false }
            },
            yaxis: {
                labels: {
                    formatter: function(val) {
                        return val + '';
                    }
                }
            },
            fill: {
                type: 'gradient',
                gradient: {
                    type: 'vertical',
                    shadeIntensity: 1,
                    inverseColors: false,
                    opacityFrom: 0.45,
                    opacityTo: 0.05,
                    stops: [45, 100]
                }
            }
        };

        this.charts['revenue-chart'] = new ApexCharts(element, config);
        this.charts['revenue-chart'].render();
    }

    /**
     * 创建分类图表
     */
    createCategoryChart(categoryData) {
        const element = document.querySelector('#sales-by-category-chart');
        if (!element) return;

        const config = {
            plotOptions: {
                pie: {
                    donut: { size: '70%' },
                    expandOnClick: false
                }
            },
            chart: {
                height: 270,
                type: 'donut'
            },
            legend: {
                show: true,
                position: 'right',
                horizontalAlign: 'left',
                itemMargin: {
                    horizontal: 6,
                    vertical: 3
                }
            },
            colors: [
                '#1abc9c', '#2ecc71', '#3498db', '#9b59b6', '#34495e',
                '#16a085', '#27ae60', '#2980b9', '#8e44ad', '#2c3e50'
            ],
            series: categoryData.values.length > 0 ? categoryData.values : [1],
            labels: categoryData.categories.length > 0 ? categoryData.categories : ['无数据'],
            responsive: [{
                breakpoint: 480,
                options: {
                    legend: { position: 'bottom' }
                }
            }],
            tooltip: {
                y: {
                    formatter: function(val) {
                        return val + '';
                    }
                }
            }
        };

        this.charts['sales-by-category-chart'] = new ApexCharts(element, config);
        this.charts['sales-by-category-chart'].render();
    }

    /**
     * 创建目标图表
     */
    createTargetChart(targetData) {
        const element = document.querySelector('#targets-chart');
        if (!element) return;

        // 获取本地化文本
        const locales = this.getLocales();

        const config = {
            chart: {
                height: 286,
                type: 'bar',
                stacked: true,
                toolbar: { show: false }
            },
            plotOptions: {
                bar: {
                    horizontal: false,
                    columnWidth: '45%'
                }
            },
            dataLabels: { enabled: false },
            stroke: {
                show: true,
                width: 2,
                colors: ['transparent']
            },
            series: [{
                name: locales.contacts,
                data: [targetData.data[0]]
            }, {
                name: locales.nonContacts,
                data: [targetData.data[1]]
            }, {
                name: locales.groups,
                data: [targetData.data[2]]
            }],
            xaxis: {
                categories: [locales.targetTypes],
                axisBorder: { show: false }
            },
            legend: {
                show: true,
                position: 'top',
                horizontalAlign: 'right',
                floating: false,
                fontSize: '11px',
                fontFamily: 'Helvetica, Arial',
                fontWeight: 400,
                offsetY: 0,
                itemMargin: {
                    horizontal: 8,
                    vertical: 0
                }
            },
            grid: {
                show: false,
                row: {
                    colors: ['transparent', 'transparent'],
                    opacity: 0.2
                },
                borderColor: '#323d55'
            },
            tooltip: {
                y: {
                    formatter: function(val) {
                        return val;
                    }
                }
            }
        };

        this.charts['targets-chart'] = new ApexCharts(element, config);
        this.charts['targets-chart'].render();
    }

    /**
     * 填充数据表格
     */
    populateDataTable(messages) {
        const tbody = document.getElementById('insereaky');
        if (!tbody) return;

        tbody.innerHTML = '';

        const recentMessages = messages.slice(0, 50); // 显示最近50条
        const locales = this.getLocales();

        recentMessages.forEach((msg, index) => {
            const row = document.createElement('tr');
            const contactName = this.core.getContactName(msg.para || msg.to || '未知');
            const date = msg.data ? new Date(msg.data).toLocaleDateString() : '未知日期';
            const msgType = msg.msg_tipo || msg.type || 'texto';
            const sendMethod = msg.disparo_tipo || msg.method || 'selecionados';

            row.innerHTML = `
                <td>${index + 1}</td>
                <td>${contactName}</td>
                <td>${msgType}</td>
                <td>${this.getMethodLabel(sendMethod)}</td>
                <td>${date}</td>
                <td><span class="badge badge-soft-success py-1">${locales.sent}</span></td>
            `;

            tbody.appendChild(row);
        });
    }

    /**
     * 更新时间段
     */
    updatePeriod(days) {
        this.currentPeriod = days;
        
        // 重新获取数据
        const messages = this.core.getMessages();
        const dailyData = this.prepareDailyData(messages, days);

        // 更新主图表
        if (this.charts['revenue-chart']) {
            this.charts['revenue-chart'].updateOptions({
                xaxis: { categories: dailyData.labels },
                series: [{ data: dailyData.data }]
            });
        }

        // 更新小图表
        ['today-revenue-chart', 'today-product-sold-chart', 'today-new-customer-chart', 'today-new-visitors-chart'].forEach(chartId => {
            if (this.charts[chartId]) {
                this.charts[chartId].updateSeries([{ data: dailyData.data }]);
            }
        });

        console.log(`📊 Updated charts for ${days} days period`);
    }

    /**
     * 显示模态框
     */
    showModal() {
        if (this.modal) {
            // 禁用背景页面滚动
            document.body.style.overflow = 'hidden';
            
            // 禁用WhatsApp主容器滚动
            const appContainer = document.querySelector('#app');
            if (appContainer) {
                appContainer.style.overflow = 'hidden';
            }
            
            // 确保模态框正确显示
            this.modal.classList.add('show');
            this.modal.style.display = 'flex';
            
            // 禁用背景点击关闭功能 - 用户只能通过关闭按钮关闭
            // this.modal.addEventListener('click', (e) => {
            //     if (e.target === this.modal) {
            //         this.close();
            //     }
            // });
            
            console.log('📊 Analytics modal displayed');
        }
    }

    /**
     * 关闭界面
     */
    close() {
        // 恢复背景页面滚动
        document.body.style.overflow = '';
        
        // 恢复WhatsApp主容器滚动
        const appContainer = document.querySelector('#app');
        if (appContainer) {
            appContainer.style.overflow = '';
        }
        
        // 销毁所有图表
        Object.values(this.charts).forEach(chart => {
            if (chart && typeof chart.destroy === 'function') {
                chart.destroy();
            }
        });
        this.charts = {};

        // 移除事件监听器
        if (this.escKeyHandler) {
            document.removeEventListener('keydown', this.escKeyHandler);
            this.escKeyHandler = null;
        }

        // 移除模态框
        if (this.modal) {
            this.modal.remove();
            this.modal = null;
        }

        console.log('🚫 Analytics UI closed');
    }

    /**
     * 获取方法标签
     */
    getMethodLabel(method) {
        const labels = {
            'selecionados': '选中联系人',
            'excel': 'Excel表格',
            'participantes': '群组参与者',
            'todos-contatos': '所有联系人',
            'todos-grupos': '所有群组',
            'etiquetas': '标签分组',
            'colados': '复制粘贴',
            'msg_rapida': '快速消息',
            'msg_salva_chatbot': '聊天机器人',
            'aggregated': '聚合统计',
            'bulk_send': '批量发送',
            'direct': '直接发送',
            'broadcast': '广播消息'
        };
        return labels[method] || (method || '未知方式');
    }

    /**
     * 获取本地化文本
     */
    getLocales() {
        try {
            // 方式1: 优先使用全局 getCurrentLanguage 函数
            let currentLang = null;
            if (typeof window.getCurrentLanguage === 'function') {
                currentLang = window.getCurrentLanguage();
                console.log('[Analytics] 使用全局语言设置:', currentLang);
            }
            
            // 方式2: 从localStorage获取
            if (!currentLang) {
                try {
                    const savedSettings = localStorage.getItem('whatsup-extension-settings');
                    if (savedSettings) {
                        const settings = JSON.parse(savedSettings);
                        if (settings.currentLanguage && settings.currentLanguage !== 'auto') {
                            currentLang = settings.currentLanguage;
                            console.log('[Analytics] 使用保存的语言设置:', currentLang);
                        }
                    }
                } catch (e) {
                    console.warn('[Analytics] Cannot access localStorage:', e);
                }
            }
            
            // 使用本地化模块
            if (typeof window.getAnalyticsLocales === 'function') {
                return window.getAnalyticsLocales(currentLang);
            }
            
            // 后备中文文本
            return {
                sentToday: '今日发送',
                sentExcel: 'Excel发送',
                sentPrivate: '私聊发送',
                sentScheduled: '定时发送',
                overview: '总体概览',
                dailySends: '每日发送',
                deviceTypes: '设备类型',
                targetTypes: '目标类型',
                totalSends: '总发送数',
                totalImages: '图片总数',
                totalVideos: '视频总数',
                totalTexts: '文本总数',
                totalLinks: '链接总数',
                totalAudios: '音频总数',
                sendsByCategory: '分类发送',
                recentSends: '最近发送',
                exportToExcel: '导出到Excel',
                to: '目标',
                type: '类型',
                sendType: '发送方式',
                date: '日期',
                sent: '已发送',
                contacts: '联系人',
                nonContacts: '非联系人',
                groups: '群组'
            };
        } catch (error) {
            console.error('[Analytics] 获取语言文本失败:', error);
            // 返回中文作为最终后备
            return {
                sentToday: '今日发送',
                sentExcel: 'Excel发送',
                sentPrivate: '私聊发送',
                sentScheduled: '定时发送',
                overview: '总体概览',
                dailySends: '每日发送',
                deviceTypes: '设备类型',
                targetTypes: '目标类型',
                totalSends: '总发送数',
                totalImages: '图片总数',
                totalVideos: '视频总数',
                totalTexts: '文本总数',
                totalLinks: '链接总数',
                totalAudios: '音频总数',
                sendsByCategory: '分类发送',
                recentSends: '最近发送',
                exportToExcel: '导出到Excel',
                to: '目标',
                type: '类型',
                sendType: '发送方式',
                date: '日期',
                sent: '已发送',
                contacts: '联系人',
                nonContacts: '非联系人',
                groups: '群组'
            };
        }
    }
}

// 创建全局实例
window.AnalyticsUI = new AnalyticsUI();

