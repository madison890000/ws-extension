/**
 * Group Commands Module - UI
 * 群组命令系统 - 用户界面
 */

(function() {
    'use strict';

    class GroupCommandsUI {
        constructor() {
            this.core = new window.GroupCommandsCore();
            this.storage = new window.GroupCommandsStorage();
            this.locale = window.getGroupCommandsLocale();
            this.modal = null;
        }

        /**
         * Show configuration modal
         */
        async showModal() {
            if (this.modal) {
                $(this.modal).modal('show');
                await this.loadConfig();
                return;
            }

            this.modal = this.createModalHTML();
            $('body').append(this.modal);
            
            $(this.modal).modal({
                backdrop: 'static',
                keyboard: false
            });

            this.setupEventListeners();
            await this.loadConfig();
            
            $(this.modal).modal('show');
        }

        /**
         * Create modal HTML
         */
        createModalHTML() {
            const modal = document.createElement('div');
            modal.className = 'modal fade';
            modal.id = 'groupCommandsModal';
            modal.setAttribute('tabindex', '-1');
            modal.innerHTML = `
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header bg-primary text-white">
                            <h5 class="modal-title">
                                <i class="material-icons align-middle">sports_esports</i>
                                ${this.locale.modalTitle}
                            </h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="mb-4">
                                <div class="form-check form-switch">
                                    <input class="form-check-input" type="checkbox" id="enableCommands">
                                    <label class="form-check-label" for="enableCommands">
                                        <strong>${this.locale.enableCommands}</strong>
                                    </label>
                                </div>
                            </div>

                            <div class="mb-4">
                                <h6>${this.locale.settingsTitle}</h6>
                                <div class="form-check mb-2">
                                    <input class="form-check-input" type="checkbox" id="allowAdmins">
                                    <label class="form-check-label" for="allowAdmins">
                                        ${this.locale.allowAdmins}
                                    </label>
                                </div>
                                <div class="form-check mb-2">
                                    <input class="form-check-input" type="checkbox" id="deleteCommandMsg">
                                    <label class="form-check-label" for="deleteCommandMsg">
                                        ${this.locale.deleteCommandMsg}
                                    </label>
                                </div>
                            </div>

                            <h6>Available Commands</h6>
                            <div id="commandsList" class="list-group">
                                <!-- Populated dynamically -->
                            </div>

                            <div class="alert alert-info mt-3">
                                <i class="material-icons align-middle">info</i>
                                ${this.locale.helpNote}
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                                ${this.locale.btnCancel}
                            </button>
                            <button type="button" class="btn btn-primary" id="btnSaveCommands">
                                <i class="material-icons">save</i>
                                ${this.locale.btnSave}
                            </button>
                        </div>
                    </div>
                </div>
            `;
            return modal;
        }

        /**
         * Setup event listeners
         */
        setupEventListeners() {
            const modal = this.modal;

            // Enable/disable commands
            modal.querySelector('#enableCommands')?.addEventListener('change', async (e) => {
                if (e.target.checked) {
                    await this.core.enable();
                    toastr.success(this.locale.msgEnabled);
                } else {
                    await this.core.disable();
                    toastr.info(this.locale.msgDisabled);
                }
            });

            // Save button
            modal.querySelector('#btnSaveCommands')?.addEventListener('click', async () => {
                await this.saveConfig();
            });
        }

        /**
         * Load configuration
         */
        async loadConfig() {
            const config = await this.storage.getConfig();
            
            // Set main switches
            this.modal.querySelector('#enableCommands').checked = config.enabled;
            this.modal.querySelector('#allowAdmins').checked = config.allowOtherAdmins;
            this.modal.querySelector('#deleteCommandMsg').checked = config.deleteCommandMsg;
            
            // Render commands list
            this.renderCommandsList(config.commands);
        }

        /**
         * Render commands list
         */
        renderCommandsList(commands) {
            const container = this.modal.querySelector('#commandsList');
            
            const commandItems = [
                { name: 'ban', icon: 'block', color: 'danger' },
                { name: 'promote', icon: 'arrow_upward', color: 'success' },
                { name: 'demote', icon: 'arrow_downward', color: 'warning' },
                { name: 'info', icon: 'info', color: 'info' },
                { name: 'mentionAll', icon: 'campaign', color: 'primary' },
                { name: 'welcome', icon: 'waving_hand', color: 'secondary' },
                { name: 'rules', icon: 'rule', color: 'secondary' },
                { name: 'stats', icon: 'analytics', color: 'info' }
            ];
            
            container.innerHTML = commandItems.map(item => {
                const cmd = commands[item.name];
                return `
                    <div class="list-group-item">
                        <div class="d-flex justify-content-between align-items-center">
                            <div class="flex-grow-1">
                                <div class="d-flex align-items-center mb-2">
                                    <span class="badge bg-${item.color} me-2">
                                        <i class="material-icons" style="font-size: 16px;">${item.icon}</i>
                                    </span>
                                    <strong>${this.locale['cmd' + item.name.charAt(0).toUpperCase() + item.name.slice(1)]}</strong>
                                </div>
                                <small class="text-muted">${this.locale['cmd' + item.name.charAt(0).toUpperCase() + item.name.slice(1) + 'Desc']}</small>
                                <div class="mt-2">
                                    <code>${cmd.command}</code>
                                </div>
                            </div>
                            <div class="form-check form-switch">
                                <input class="form-check-input" type="checkbox" 
                                       data-command="${item.name}"
                                       ${cmd.enabled ? 'checked' : ''}>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        /**
         * Save configuration
         */
        async saveConfig() {
            try {
                const config = await this.storage.getConfig();
                
                config.enabled = this.modal.querySelector('#enableCommands').checked;
                config.allowOtherAdmins = this.modal.querySelector('#allowAdmins').checked;
                config.deleteCommandMsg = this.modal.querySelector('#deleteCommandMsg').checked;
                
                // Update command toggles
                this.modal.querySelectorAll('[data-command]').forEach(toggle => {
                    const commandName = toggle.getAttribute('data-command');
                    config.commands[commandName].enabled = toggle.checked;
                });
                
                await this.storage.saveConfig(config);
                
                // Reload core config
                await this.core.init();
                
                toastr.success(this.locale.msgSaved);
                
            } catch (error) {
                console.error('Failed to save config:', error);
                toastr.error('Failed to save configuration');
            }
        }
    }

    // Export to global scope
    window.GroupCommandsUI = GroupCommandsUI;


})();

