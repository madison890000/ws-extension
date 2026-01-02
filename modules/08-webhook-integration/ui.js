/**
 * Webhook Integration Module - UI Components
 * Webhook集成模块 - 用户界面
 */

(function() {
    'use strict';

    class WebhookUI {
        constructor() {
            this.core = new window.WebhookCore();
            this.storage = new window.WebhookStorage();
            this.locale = window.getWebhookLocale();
            this.modal = null;
            this.currentTab = 'incoming';
        }

        /**
         * Show webhook configuration modal
         */
        async showModal() {
            if (this.modal) {
                $(this.modal).modal('show');
                await this.refreshContent();
                return;
            }

            this.modal = this.createModalHTML();
            $('body').append(this.modal);
            
            $(this.modal).modal({
                backdrop: 'static',
                keyboard: false
            });

            this.setupEventListeners();
            await this.refreshContent();
            
            $(this.modal).modal('show');
        }

        /**
         * Create modal HTML
         */
        createModalHTML() {
            const modal = document.createElement('div');
            modal.className = 'modal fade';
            modal.id = 'webhookModal';
            modal.setAttribute('tabindex', '-1');
            modal.innerHTML = `
                <div class="modal-dialog modal-xl modal-dialog-scrollable">
                    <div class="modal-content">
                        <div class="modal-header bg-primary text-white">
                            <h5 class="modal-title">
                                <i class="material-icons align-middle">webhook</i>
                                ${this.locale.modalTitle}
                            </h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body p-0">
                            ${this.createTabsHTML()}
                            <div class="tab-content p-3" id="webhookTabContent">
                                ${this.createIncomingTabHTML()}
                                ${this.createOutgoingTabHTML()}
                                ${this.createLogsTabHTML()}
                                ${this.createSettingsTabHTML()}
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                                ${this.locale.btnCancel}
                            </button>
                        </div>
                    </div>
                </div>
            `;
            return modal;
        }

        /**
         * Create tabs navigation
         */
        createTabsHTML() {
            return `
                <ul class="nav nav-tabs px-3 pt-3" role="tablist">
                    <li class="nav-item" role="presentation">
                        <button class="nav-link active" id="incoming-tab" data-bs-toggle="tab" 
                                data-bs-target="#incoming" type="button" role="tab">
                            <i class="material-icons align-middle">call_received</i>
                            ${this.locale.tabIncoming}
                        </button>
                    </li>
                    <li class="nav-item" role="presentation">
                        <button class="nav-link" id="outgoing-tab" data-bs-toggle="tab" 
                                data-bs-target="#outgoing" type="button" role="tab">
                            <i class="material-icons align-middle">call_made</i>
                            ${this.locale.tabOutgoing}
                        </button>
                    </li>
                    <li class="nav-item" role="presentation">
                        <button class="nav-link" id="logs-tab" data-bs-toggle="tab" 
                                data-bs-target="#logs" type="button" role="tab">
                            <i class="material-icons align-middle">history</i>
                            ${this.locale.tabLogs}
                        </button>
                    </li>
                    <li class="nav-item" role="presentation">
                        <button class="nav-link" id="settings-tab" data-bs-toggle="tab" 
                                data-bs-target="#settings" type="button" role="tab">
                            <i class="material-icons align-middle">settings</i>
                            ${this.locale.tabSettings}
                        </button>
                    </li>
                </ul>
            `;
        }

        /**
         * Create incoming webhooks tab
         */
        createIncomingTabHTML() {
            return `
                <div class="tab-pane fade show active" id="incoming" role="tabpanel">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <h6 class="mb-0">${this.locale.incomingTitle}</h6>
                        <button type="button" class="btn btn-primary btn-sm" id="btnAddIncoming">
                            <i class="material-icons">add</i>
                            ${this.locale.btnAdd}
                        </button>
                    </div>
                    <p class="text-muted small">${this.locale.incomingDescription}</p>
                    <div id="incomingWebhooksList" class="webhook-list">
                        <!-- Populated dynamically -->
                    </div>
                </div>
            `;
        }

        /**
         * Create outgoing webhooks tab
         */
        createOutgoingTabHTML() {
            return `
                <div class="tab-pane fade" id="outgoing" role="tabpanel">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <h6 class="mb-0">${this.locale.outgoingTitle}</h6>
                        <button type="button" class="btn btn-primary btn-sm" id="btnAddOutgoing">
                            <i class="material-icons">add</i>
                            ${this.locale.btnAdd}
                        </button>
                    </div>
                    <p class="text-muted small">${this.locale.outgoingDescription}</p>
                    <div id="outgoingWebhooksList" class="webhook-list">
                        <!-- Populated dynamically -->
                    </div>
                </div>
            `;
        }

        /**
         * Create logs tab
         */
        createLogsTabHTML() {
            return `
                <div class="tab-pane fade" id="logs" role="tabpanel">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <h6 class="mb-0">${this.locale.logsTitle}</h6>
                        <div class="btn-group">
                            <button type="button" class="btn btn-sm btn-outline-primary" id="btnRefreshLogs">
                                <i class="material-icons">refresh</i>
                                ${this.locale.btnRefresh}
                            </button>
                            <button type="button" class="btn btn-sm btn-outline-secondary" id="btnExportLogs">
                                <i class="material-icons">download</i>
                                ${this.locale.logsExport}
                            </button>
                            <button type="button" class="btn btn-sm btn-outline-danger" id="btnClearLogs">
                                <i class="material-icons">delete</i>
                                ${this.locale.logsClear}
                            </button>
                        </div>
                    </div>
                    <div class="mb-3">
                        <select class="form-select form-select-sm" id="logsStatusFilter">
                            <option value="">${this.locale.logsFilter}</option>
                            <option value="success">${this.locale.statusSuccess}</option>
                            <option value="failed">${this.locale.statusFailed}</option>
                            <option value="pending">${this.locale.statusPending}</option>
                            <option value="retrying">${this.locale.statusRetrying}</option>
                        </select>
                    </div>
                    <div id="webhookLogsList" class="webhook-logs">
                        <!-- Populated dynamically -->
                    </div>
                </div>
            `;
        }

        /**
         * Create settings tab
         */
        createSettingsTabHTML() {
            return `
                <div class="tab-pane fade" id="settings" role="tabpanel">
                    <h6 class="mb-3">${this.locale.settingsTitle}</h6>
                    <form id="webhookSettingsForm">
                        <div class="row">
                            <div class="col-md-6 mb-3">
                                <div class="form-check form-switch">
                                    <input class="form-check-input" type="checkbox" id="settingsRetry">
                                    <label class="form-check-label" for="settingsRetry">
                                        ${this.locale.settingsRetry}
                                    </label>
                                </div>
                            </div>
                            <div class="col-md-6 mb-3">
                                <label class="form-label">${this.locale.settingsRetryAttempts}</label>
                                <input type="number" class="form-control" id="settingsRetryAttempts" 
                                       min="1" max="10" value="3">
                            </div>
                            <div class="col-md-6 mb-3">
                                <label class="form-label">${this.locale.settingsTimeout}</label>
                                <input type="number" class="form-control" id="settingsTimeout" 
                                       min="5" max="120" value="30">
                            </div>
                            <div class="col-md-6 mb-3">
                                <div class="form-check form-switch">
                                    <input class="form-check-input" type="checkbox" id="settingsValidation" checked>
                                    <label class="form-check-label" for="settingsValidation">
                                        ${this.locale.settingsValidation}
                                    </label>
                                </div>
                            </div>
                            <div class="col-12 mb-3">
                                <label class="form-label">${this.locale.settingsHeaders}</label>
                                <textarea class="form-control" id="settingsHeaders" rows="4" 
                                          placeholder='{"Authorization": "Bearer token"}'></textarea>
                                <small class="text-muted">JSON format</small>
                            </div>
                        </div>
                        <button type="submit" class="btn btn-primary">
                            <i class="material-icons">save</i>
                            ${this.locale.btnSave}
                        </button>
                    </form>
                </div>
            `;
        }

        /**
         * Setup event listeners
         */
        setupEventListeners() {
            const modal = this.modal;

            // Add incoming webhook
            modal.querySelector('#btnAddIncoming')?.addEventListener('click', () => {
                this.showAddIncomingWebhookModal();
            });

            // Add outgoing webhook
            modal.querySelector('#btnAddOutgoing')?.addEventListener('click', () => {
                this.showAddOutgoingWebhookModal();
            });

            // Refresh logs
            modal.querySelector('#btnRefreshLogs')?.addEventListener('click', async () => {
                await this.loadLogs();
            });

            // Export logs
            modal.querySelector('#btnExportLogs')?.addEventListener('click', async () => {
                await this.storage.exportLogs();
                toastr.success('Logs exported successfully!');
            });

            // Clear logs
            modal.querySelector('#btnClearLogs')?.addEventListener('click', async () => {
                const confirm = await Swal.fire({
                    icon: 'warning',
                    title: 'Clear All Logs?',
                    text: 'This action cannot be undone',
                    showCancelButton: true,
                    confirmButtonText: 'Yes, clear all',
                    cancelButtonText: 'Cancel'
                });

                if (confirm.isConfirmed) {
                    await this.storage.clearLogs();
                    await this.loadLogs();
                    toastr.success('Logs cleared successfully!');
                }
            });

            // Filter logs
            modal.querySelector('#logsStatusFilter')?.addEventListener('change', async (e) => {
                await this.loadLogs({ status: e.target.value });
            });

            // Settings form
            modal.querySelector('#webhookSettingsForm')?.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.saveSettings();
            });

            // Tab change
            modal.querySelectorAll('[data-bs-toggle="tab"]').forEach(tab => {
                tab.addEventListener('shown.bs.tab', (e) => {
                    const target = e.target.getAttribute('data-bs-target');
                    this.currentTab = target.replace('#', '');
                    this.onTabChange();
                });
            });
        }

        /**
         * Refresh content
         */
        async refreshContent() {
            await this.loadIncomingWebhooks();
            await this.loadOutgoingWebhooks();
            await this.loadLogs();
            await this.loadSettings();
        }

        /**
         * Load incoming webhooks
         */
        async loadIncomingWebhooks() {
            const configs = await this.storage.getConfigs();
            const container = this.modal.querySelector('#incomingWebhooksList');
            
            if (configs.incoming.length === 0) {
                container.innerHTML = '<p class="text-muted text-center py-4">No incoming webhooks configured</p>';
                return;
            }

            container.innerHTML = configs.incoming.map(webhook => this.createWebhookCard(webhook, 'incoming')).join('');
            
            // Add event listeners
            container.querySelectorAll('.btn-test-webhook').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const id = e.target.closest('.webhook-card').dataset.id;
                    await this.testWebhook(id);
                });
            });

            container.querySelectorAll('.btn-delete-webhook').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const id = e.target.closest('.webhook-card').dataset.id;
                    await this.deleteWebhook(id, 'incoming');
                });
            });

            container.querySelectorAll('.webhook-active-toggle').forEach(toggle => {
                toggle.addEventListener('change', async (e) => {
                    const id = e.target.closest('.webhook-card').dataset.id;
                    await this.toggleWebhook(id, 'incoming', e.target.checked);
                });
            });
        }

        /**
         * Load outgoing webhooks  
         */
        async loadOutgoingWebhooks() {
            const configs = await this.storage.getConfigs();
            const container = this.modal.querySelector('#outgoingWebhooksList');
            
            if (configs.outgoing.length === 0) {
                container.innerHTML = '<p class="text-muted text-center py-4">No outgoing webhooks configured</p>';
                return;
            }

            container.innerHTML = configs.outgoing.map(webhook => this.createWebhookCard(webhook, 'outgoing')).join('');
        }

        /**
         * Create webhook card HTML
         */
        createWebhookCard(webhook, type) {
            return `
                <div class="webhook-card card mb-3" data-id="${webhook.id}">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start">
                            <div class="flex-grow-1">
                                <h6 class="card-title">${webhook.name || webhook.url}</h6>
                                <p class="card-text text-muted small mb-2">
                                    <i class="material-icons align-middle" style="font-size: 16px;">link</i>
                                    ${webhook.url}
                                </p>
                                ${webhook.events ? `
                                    <div class="mb-2">
                                        ${webhook.events.map(event => `
                                            <span class="badge bg-secondary">${event}</span>
                                        `).join('')}
                                    </div>
                                ` : ''}
                            </div>
                            <div class="d-flex gap-2">
                                <div class="form-check form-switch">
                                    <input class="form-check-input webhook-active-toggle" type="checkbox" 
                                           ${webhook.active ? 'checked' : ''}>
                                </div>
                                ${type === 'incoming' ? `
                                    <button type="button" class="btn btn-sm btn-outline-primary btn-test-webhook">
                                        ${this.locale.btnTest}
                                    </button>
                                ` : ''}
                                <button type="button" class="btn btn-sm btn-outline-danger btn-delete-webhook">
                                    <i class="material-icons">delete</i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * Load logs
         */
        async loadLogs(filter = {}) {
            const logs = await this.storage.getLogs(filter);
            const container = this.modal.querySelector('#webhookLogsList');
            
            if (logs.length === 0) {
                container.innerHTML = '<p class="text-muted text-center py-4">No logs found</p>';
                return;
            }

            container.innerHTML = `
                <div class="table-responsive">
                    <table class="table table-hover">
                        <thead>
                            <tr>
                                <th>${this.locale.logsTimestamp}</th>
                                <th>${this.locale.logsEvent}</th>
                                <th>${this.locale.logsStatus}</th>
                                <th>${this.locale.logsUrl}</th>
                                <th>Code</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${logs.map(log => `
                                <tr>
                                    <td><small>${new Date(log.timestamp).toLocaleString()}</small></td>
                                    <td><span class="badge bg-info">${log.event}</span></td>
                                    <td>${this.getStatusBadge(log.status)}</td>
                                    <td><small>${log.url}</small></td>
                                    <td>${log.statusCode || '-'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        /**
         * Get status badge HTML
         */
        getStatusBadge(status) {
            const badges = {
                success: 'bg-success',
                failed: 'bg-danger',
                pending: 'bg-warning',
                retrying: 'bg-info'
            };
            return `<span class="badge ${badges[status] || 'bg-secondary'}">${status}</span>`;
        }

        /**
         * Load settings
         */
        async loadSettings() {
            const configs = await this.storage.getConfigs();
            const settings = configs.settings;

            this.modal.querySelector('#settingsRetry').checked = settings.retry;
            this.modal.querySelector('#settingsRetryAttempts').value = settings.retryAttempts;
            this.modal.querySelector('#settingsTimeout').value = settings.timeout;
            this.modal.querySelector('#settingsValidation').checked = settings.validateSSL;
            this.modal.querySelector('#settingsHeaders').value = JSON.stringify(settings.headers, null, 2);
        }

        /**
         * Save settings
         */
        async saveSettings() {
            try {
                const headers = JSON.parse(this.modal.querySelector('#settingsHeaders').value || '{}');
                
                const settings = {
                    retry: this.modal.querySelector('#settingsRetry').checked,
                    retryAttempts: parseInt(this.modal.querySelector('#settingsRetryAttempts').value),
                    timeout: parseInt(this.modal.querySelector('#settingsTimeout').value),
                    validateSSL: this.modal.querySelector('#settingsValidation').checked,
                    headers: headers
                };

                await this.storage.updateSettings(settings);
                toastr.success(this.locale.msgSaved);
            } catch (error) {
                toastr.error('Invalid JSON format in headers');
            }
        }

        /**
         * Show add incoming webhook modal
         */
        showAddIncomingWebhookModal() {
            Swal.fire({
                title: this.locale.btnAdd,
                html: `
                    <input id="webhookName" class="swal2-input" placeholder="Webhook Name">
                    <input id="webhookUrl" class="swal2-input" placeholder="${this.locale.incomingUrlPlaceholder}">
                `,
                showCancelButton: true,
                confirmButtonText: this.locale.btnSave,
                preConfirm: async () => {
                    const name = document.getElementById('webhookName').value;
                    const url = document.getElementById('webhookUrl').value;
                    
                    if (!url) {
                        Swal.showValidationMessage(this.locale.msgRequired);
                        return false;
                    }

                    await this.storage.addIncomingWebhook({
                        name: name,
                        url: url,
                        active: true,
                        events: ['newMessage'],
                        filters: {}
                    });

                    await this.loadIncomingWebhooks();
                    return true;
                }
            });
        }

        /**
         * Show add outgoing webhook modal  
         */
        showAddOutgoingWebhookModal() {
            Swal.fire({
                title: this.locale.btnAdd,
                html: `
                    <input id="webhookName" class="swal2-input" placeholder="Webhook Name">
                    <input id="webhookToken" class="swal2-input" placeholder="${this.locale.outgoingTokenPlaceholder}">
                `,
                showCancelButton: true,
                confirmButtonText: this.locale.btnSave,
                preConfirm: async () => {
                    const name = document.getElementById('webhookName').value;
                    const token = document.getElementById('webhookToken').value;
                    
                    if (!token) {
                        Swal.showValidationMessage(this.locale.msgRequired);
                        return false;
                    }

                    await this.storage.addOutgoingWebhook({
                        name: name,
                        token: token,
                        active: true
                    });

                    await this.loadOutgoingWebhooks();
                    return true;
                }
            });
        }

        /**
         * Test webhook
         */
        async testWebhook(id) {
            const configs = await this.storage.getConfigs();
            const webhook = configs.incoming.find(w => w.id === id);
            
            if (!webhook) return;

            toastr.info(this.locale.msgTesting);
            
            const result = await this.core.testWebhook(webhook);
            
            if (result.success) {
                toastr.success(this.locale.msgTestSuccess);
            } else {
                toastr.error(this.locale.msgTestFailed + ': ' + result.error);
            }

            await this.loadLogs();
        }

        /**
         * Delete webhook
         */
        async deleteWebhook(id, type) {
            const confirm = await Swal.fire({
                icon: 'warning',
                title: this.locale.msgConfirmDelete,
                showCancelButton: true,
                confirmButtonText: this.locale.btnDelete,
                cancelButtonText: this.locale.btnCancel
            });

            if (confirm.isConfirmed) {
                if (type === 'incoming') {
                    await this.storage.deleteIncomingWebhook(id);
                    await this.loadIncomingWebhooks();
                } else {
                    await this.storage.deleteOutgoingWebhook(id);
                    await this.loadOutgoingWebhooks();
                }
                toastr.success(this.locale.msgDeleted);
            }
        }

        /**
         * Toggle webhook active status
         */
        async toggleWebhook(id, type, active) {
            if (type === 'incoming') {
                await this.storage.updateIncomingWebhook(id, { active });
            } else {
                await this.storage.updateOutgoingWebhook(id, { active });
            }
        }

        /**
         * On tab change
         */
        onTabChange() {
            if (this.currentTab === 'logs') {
                this.loadLogs();
            }
        }
    }

    // Export to global scope
    window.WebhookUI = WebhookUI;

})();

