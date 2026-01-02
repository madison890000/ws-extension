/**
 * Group Clone Module - UI
 */

(function() {
    'use strict';

    class GroupCloneUI {
        constructor() {
            this.core = new window.GroupCloneCore();
            this.locale = window.getGroupCloneLocale();
            this.modal = null;
        }

        async showModal() {
            if (this.modal) {
                $(this.modal).modal('show');
                return;
            }

            this.modal = this.createModalHTML();
            $('body').append(this.modal);
            
            $(this.modal).modal({
                backdrop: 'static',
                keyboard: false
            });

            this.setupEventListeners();
            $(this.modal).modal('show');
        }

        createModalHTML() {
            const modal = document.createElement('div');
            modal.className = 'modal fade';
            modal.id = 'groupCloneModal';
            modal.setAttribute('tabindex', '-1');
            modal.innerHTML = `
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header bg-primary text-white">
                            <h5 class="modal-title">
                                <i class="material-icons align-middle">content_copy</i>
                                ${this.locale.modalTitle}
                            </h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <ul class="nav nav-tabs mb-3" role="tablist">
                                <li class="nav-item">
                                    <button class="nav-link active" data-bs-toggle="tab" data-bs-target="#cloneTab">
                                        ${this.locale.tabClone}
                                    </button>
                                </li>
                                <li class="nav-item">
                                    <button class="nav-link" data-bs-toggle="tab" data-bs-target="#joinTab">
                                        ${this.locale.tabJoin}
                                    </button>
                                </li>
                            </ul>
                            
                            <div class="tab-content">
                                ${this.createCloneTab()}
                                ${this.createJoinTab()}
                            </div>
                        </div>
                    </div>
                </div>
            `;
            return modal;
        }

        createCloneTab() {
            return `
                <div class="tab-pane fade show active" id="cloneTab">
                    <h6>${this.locale.cloneTitle}</h6>
                    <p class="text-muted small">${this.locale.cloneDesc}</p>
                    
                    <div class="mb-3">
                        <label class="form-label">${this.locale.groupLink}</label>
                        <input type="text" class="form-control" id="cloneGroupLink" 
                               placeholder="${this.locale.groupLinkPlaceholder}">
                    </div>
                    
                    <div class="mb-3">
                        <label class="form-label">${this.locale.numClones}</label>
                        <input type="number" class="form-control" id="numClones" 
                               value="1" min="1" max="10">
                    </div>
                    
                    <div class="mb-3">
                        <h6>${this.locale.cloneSettings}</h6>
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" id="cloneDescription" checked>
                            <label class="form-check-label" for="cloneDescription">
                                ${this.locale.cloneDesc2}
                            </label>
                        </div>
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" id="cloneImage" checked>
                            <label class="form-check-label" for="cloneImage">
                                ${this.locale.cloneImage}
                            </label>
                        </div>
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" id="cloneMembers">
                            <label class="form-check-label" for="cloneMembers">
                                ${this.locale.cloneMembers}
                            </label>
                        </div>
                    </div>
                    
                    <button class="btn btn-primary" id="btnStartClone">
                        <i class="material-icons">content_copy</i>
                        ${this.locale.btnClone}
                    </button>
                    
                    <div id="cloneProgress" class="mt-3" style="display:none;">
                        <div class="progress">
                            <div class="progress-bar progress-bar-striped progress-bar-animated" 
                                 style="width: 100%"></div>
                        </div>
                    </div>
                </div>
            `;
        }

        createJoinTab() {
            return `
                <div class="tab-pane fade" id="joinTab">
                    <h6>${this.locale.joinTitle}</h6>
                    <p class="text-muted small">${this.locale.joinDesc}</p>
                    
                    <div class="mb-3">
                        <label class="form-label">${this.locale.groupLinks}</label>
                        <textarea class="form-control" id="groupLinks" rows="6" 
                                  placeholder="${this.locale.groupLinksPlaceholder}"></textarea>
                        <small class="text-muted">One link per line</small>
                    </div>
                    
                    <div class="mb-3">
                        <label class="form-label">${this.locale.joinDelay}</label>
                        <input type="number" class="form-control" id="joinDelay" 
                               value="3" min="1" max="30">
                    </div>
                    
                    <button class="btn btn-primary" id="btnStartJoin">
                        <i class="material-icons">group_add</i>
                        ${this.locale.btnJoin}
                    </button>
                    
                    <div id="joinProgress" class="mt-3" style="display:none;">
                        <div class="progress mb-2">
                            <div class="progress-bar" id="joinProgressBar" style="width: 0%"></div>
                        </div>
                        <div id="joinResults"></div>
                    </div>
                </div>
            `;
        }

        setupEventListeners() {
            // Clone button
            this.modal.querySelector('#btnStartClone')?.addEventListener('click', async () => {
                await this.startClone();
            });

            // Join button
            this.modal.querySelector('#btnStartJoin')?.addEventListener('click', async () => {
                await this.startJoin();
            });
        }

        async startClone() {
            const link = this.modal.querySelector('#cloneGroupLink').value.trim();
            const numClones = parseInt(this.modal.querySelector('#numClones').value);
            
            if (!link) {
                toastr.error(this.locale.msgInvalidLink);
                return;
            }

            const options = {
                cloneDescription: this.modal.querySelector('#cloneDescription').checked,
                cloneImage: this.modal.querySelector('#cloneImage').checked,
                cloneMembers: this.modal.querySelector('#cloneMembers').checked
            };

            this.modal.querySelector('#cloneProgress').style.display = 'block';
            
            try {
                for (let i = 0; i < numClones; i++) {
                    const result = await this.core.cloneGroup(link, {
                        ...options,
                        name: numClones > 1 ? `Clone ${i + 1}` : undefined
                    });
                    
                    if (!result.success) {
                        throw new Error(result.error);
                    }
                }
                
                toastr.success(this.locale.msgCloneSuccess);
                this.modal.querySelector('#cloneProgress').style.display = 'none';
                
            } catch (error) {
                toastr.error(this.locale.msgCloneError + ': ' + error.message);
                this.modal.querySelector('#cloneProgress').style.display = 'none';
            }
        }

        async startJoin() {
            const linksText = this.modal.querySelector('#groupLinks').value;
            const links = linksText.split('\n').filter(l => l.trim());
            const delay = parseInt(this.modal.querySelector('#joinDelay').value);
            
            if (links.length === 0) {
                toastr.error(this.locale.msgNoLinks);
                return;
            }

            const progressContainer = this.modal.querySelector('#joinProgress');
            const progressBar = this.modal.querySelector('#joinProgressBar');
            const resultsContainer = this.modal.querySelector('#joinResults');
            
            progressContainer.style.display = 'block';
            resultsContainer.innerHTML = '';
            
            try {
                const results = await this.core.batchJoinGroups(links, delay);
                
                // Update progress
                const successCount = results.filter(r => r.success).length;
                progressBar.style.width = '100%';
                
                // Show results
                resultsContainer.innerHTML = results.map(r => `
                    <div class="alert alert-${r.success ? 'success' : 'danger'} py-1 px-2 mb-1">
                        <small>${r.link}: ${r.success ? '✅' : '❌ ' + r.error}</small>
                    </div>
                `).join('');
                
                const msg = this.locale.msgJoinSuccess.replace('{count}', successCount);
                toastr.success(msg);
                
            } catch (error) {
                toastr.error(this.locale.msgJoinError + ': ' + error.message);
            }
        }
    }

    window.GroupCloneUI = GroupCloneUI;

})();
