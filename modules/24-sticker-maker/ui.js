/**
 * Sticker Maker Module - UI Components
 * 贴纸制作工具 - 用户界面
 */

(function() {
    'use strict';

    class StickerMakerUI {
        constructor() {
            this.stickerMaker = null;
            this.stickerManager = new window.StickerManager();
            this.modal = null;
            this.locale = window.getStickerMakerLocale();
            this.currentStep = 'upload'; // upload, edit, preview
            this.selectedFile = null;
        }

        /**
         * Create and show modal
         */
        showModal() {
            if (this.modal) {
                $(this.modal).modal('show');
                return;
            }

            this.modal = this.createModalHTML();
            $('body').append(this.modal);
            
            // Initialize modal
            $(this.modal).modal({
                backdrop: 'static',
                keyboard: false
            });

            // Setup event listeners
            this.setupEventListeners();

            // Initialize sticker maker
            const canvas = this.modal.querySelector('#stickerCanvas');
            this.stickerMaker = this.stickerManager.init(canvas);

            // Show modal
            $(this.modal).modal('show');
        }

        /**
         * Create modal HTML
         */
        createModalHTML() {
            const modal = document.createElement('div');
            modal.className = 'modal fade';
            modal.id = 'stickerMakerModal';
            modal.setAttribute('tabindex', '-1');
            modal.innerHTML = `
                <div class="modal-dialog modal-lg modal-dialog-centered">
                    <div class="modal-content">
                        <div class="modal-header bg-primary text-white">
                            <h5 class="modal-title">
                                <i class="material-icons align-middle">photo_library</i>
                                ${this.locale.modalTitle}
                            </h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            ${this.createUploadSection()}
                            ${this.createEditorSection()}
                            ${this.createPreviewSection()}
                        </div>
                        <div class="modal-footer">
                            <div class="sticker-footer-left">
                                <button type="button" class="btn btn-outline-secondary" id="btnStickerBack" style="display:none;">
                                    <i class="material-icons">arrow_back</i>
                                    ${this.locale.btnBack}
                                </button>
                            </div>
                            <div class="sticker-footer-right">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                                    ${this.locale.btnCancel}
                                </button>
                                <button type="button" class="btn btn-primary" id="btnStickerNext">
                                    ${this.locale.btnNext}
                                    <i class="material-icons">arrow_forward</i>
                                </button>
                                <button type="button" class="btn btn-success" id="btnStickerSend" style="display:none;">
                                    <i class="material-icons">send</i>
                                    ${this.locale.btnSend}
                                </button>
                                <button type="button" class="btn btn-info" id="btnStickerDownload" style="display:none;">
                                    <i class="material-icons">download</i>
                                    ${this.locale.btnDownload}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            return modal;
        }

        /**
         * Create upload section
         */
        createUploadSection() {
            return `
                <div class="sticker-section" id="stickerUploadSection">
                    <h6 class="mb-3">${this.locale.uploadTitle}</h6>
                    <div class="sticker-upload-area" id="stickerUploadArea">
                        <div class="upload-icon">
                            <i class="material-icons" style="font-size: 48px;">cloud_upload</i>
                        </div>
                        <p class="upload-text">${this.locale.uploadDragText}</p>
                        <button type="button" class="btn btn-primary mt-2" id="btnSelectImage">
                            <i class="material-icons">add_photo_alternate</i>
                            ${this.locale.uploadButton}
                        </button>
                        <input type="file" id="stickerFileInput" accept="image/*" style="display:none;">
                        <div class="upload-info mt-3">
                            <small class="text-muted">${this.locale.uploadFormats}</small><br>
                            <small class="text-muted">${this.locale.uploadSizeLimit}</small>
                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * Create editor section
         */
        createEditorSection() {
            return `
                <div class="sticker-section" id="stickerEditorSection" style="display:none;">
                    <h6 class="mb-3">${this.locale.editorTitle}</h6>
                    <div class="row">
                        <div class="col-md-8">
                            <div class="sticker-canvas-container">
                                <canvas id="stickerCanvas"></canvas>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="sticker-tools">
                                <h6 class="mb-3">${this.locale.toolCrop}</h6>
                                
                                <!-- Rotate -->
                                <div class="tool-group mb-3">
                                    <label class="form-label">${this.locale.toolRotate}</label>
                                    <div class="btn-group w-100" role="group">
                                        <button type="button" class="btn btn-outline-secondary" id="btnRotateLeft">
                                            <i class="material-icons">rotate_left</i>
                                        </button>
                                        <button type="button" class="btn btn-outline-secondary" id="btnRotateRight">
                                            <i class="material-icons">rotate_right</i>
                                        </button>
                                    </div>
                                </div>

                                <!-- Flip -->
                                <div class="tool-group mb-3">
                                    <label class="form-label">${this.locale.toolFlip}</label>
                                    <div class="btn-group w-100" role="group">
                                        <button type="button" class="btn btn-outline-secondary" id="btnFlipH">
                                            <i class="material-icons">flip</i> H
                                        </button>
                                        <button type="button" class="btn btn-outline-secondary" id="btnFlipV">
                                            <i class="material-icons" style="transform: rotate(90deg);">flip</i> V
                                        </button>
                                    </div>
                                </div>

                                <!-- Filters -->
                                <div class="tool-group mb-3">
                                    <label class="form-label">${this.locale.toolFilter}</label>
                                    <select class="form-select" id="filterSelect">
                                        <option value="none">${this.locale.filterNone}</option>
                                        <option value="grayscale">${this.locale.filterGrayscale}</option>
                                        <option value="sepia">${this.locale.filterSepia}</option>
                                        <option value="blur">${this.locale.filterBlur}</option>
                                        <option value="brightness">${this.locale.filterBrightness}</option>
                                        <option value="contrast">${this.locale.filterContrast}</option>
                                    </select>
                                </div>

                                <!-- Reset -->
                                <button type="button" class="btn btn-warning w-100" id="btnResetSticker">
                                    <i class="material-icons">refresh</i>
                                    ${this.locale.toolReset}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * Create preview section
         */
        createPreviewSection() {
            return `
                <div class="sticker-section" id="stickerPreviewSection" style="display:none;">
                    <h6 class="mb-3">${this.locale.previewTitle}</h6>
                    <div class="row">
                        <div class="col-md-6">
                            <div class="sticker-preview-container">
                                <img id="stickerPreview" src="" alt="Sticker Preview" class="img-fluid">
                            </div>
                        </div>
                        <div class="col-md-6">
                            <div class="sticker-info">
                                <h6>${this.locale.infoSize}:</h6>
                                <p id="stickerSize">-</p>
                                
                                <h6>${this.locale.infoDimensions}:</h6>
                                <p id="stickerDimensions">512 x 512 px</p>
                                
                                <h6>${this.locale.infoFormat}:</h6>
                                <p id="stickerFormat">WebP</p>

                                <div class="alert alert-info mt-3">
                                    <i class="material-icons align-middle">info</i>
                                    ${this.locale.helpNote}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * Setup event listeners
         */
        setupEventListeners() {
            const modal = this.modal;

            // File input
            const fileInput = modal.querySelector('#stickerFileInput');
            const btnSelect = modal.querySelector('#btnSelectImage');
            const uploadArea = modal.querySelector('#stickerUploadArea');

            btnSelect.addEventListener('click', () => fileInput.click());
            fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

            // Drag and drop
            uploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadArea.classList.add('drag-over');
            });

            uploadArea.addEventListener('dragleave', () => {
                uploadArea.classList.remove('drag-over');
            });

            uploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadArea.classList.remove('drag-over');
                const file = e.dataTransfer.files[0];
                if (file) this.loadImageFile(file);
            });

            // Editor tools
            modal.querySelector('#btnRotateLeft')?.addEventListener('click', () => {
                this.stickerMaker.rotate(-90);
            });

            modal.querySelector('#btnRotateRight')?.addEventListener('click', () => {
                this.stickerMaker.rotate(90);
            });

            modal.querySelector('#btnFlipH')?.addEventListener('click', () => {
                this.stickerMaker.flip('horizontal');
            });

            modal.querySelector('#btnFlipV')?.addEventListener('click', () => {
                this.stickerMaker.flip('vertical');
            });

            modal.querySelector('#filterSelect')?.addEventListener('change', (e) => {
                this.stickerMaker.applyFilter(e.target.value);
            });

            modal.querySelector('#btnResetSticker')?.addEventListener('click', () => {
                this.stickerMaker.reset();
                modal.querySelector('#filterSelect').value = 'none';
            });

            // Navigation
            modal.querySelector('#btnStickerNext')?.addEventListener('click', () => {
                this.nextStep();
            });

            modal.querySelector('#btnStickerBack')?.addEventListener('click', () => {
                this.previousStep();
            });

            modal.querySelector('#btnStickerSend')?.addEventListener('click', () => {
                this.sendSticker();
            });

            modal.querySelector('#btnStickerDownload')?.addEventListener('click', () => {
                this.downloadSticker();
            });
        }

        /**
         * Handle file select
         */
        handleFileSelect(event) {
            const file = event.target.files[0];
            if (file) {
                this.loadImageFile(file);
            }
        }

        /**
         * Load image file
         */
        async loadImageFile(file) {
            try {
                this.selectedFile = file;
                
                // Show loading
                Swal.fire({
                    title: this.locale.msgProcessing,
                    allowOutsideClick: false,
                    didOpen: () => {
                        Swal.showLoading();
                    }
                });

                await this.stickerMaker.loadImage(file);
                
                Swal.close();
                this.nextStep();
                
            } catch (error) {
                Swal.fire({
                    icon: 'error',
                    title: this.locale.msgError,
                    text: error.message
                });
            }
        }

        /**
         * Navigate to next step
         */
        nextStep() {
            if (this.currentStep === 'upload') {
                if (!this.selectedFile) {
                    toastr.warning(this.locale.msgSelectImage);
                    return;
                }
                this.showEditorSection();
            } else if (this.currentStep === 'edit') {
                this.showPreviewSection();
            }
        }

        /**
         * Navigate to previous step
         */
        previousStep() {
            if (this.currentStep === 'preview') {
                this.showEditorSection();
            } else if (this.currentStep === 'edit') {
                this.showUploadSection();
            }
        }

        /**
         * Show upload section
         */
        showUploadSection() {
            this.currentStep = 'upload';
            this.modal.querySelector('#stickerUploadSection').style.display = 'block';
            this.modal.querySelector('#stickerEditorSection').style.display = 'none';
            this.modal.querySelector('#stickerPreviewSection').style.display = 'none';
            this.modal.querySelector('#btnStickerNext').style.display = 'inline-block';
            this.modal.querySelector('#btnStickerBack').style.display = 'none';
            this.modal.querySelector('#btnStickerSend').style.display = 'none';
            this.modal.querySelector('#btnStickerDownload').style.display = 'none';
        }

        /**
         * Show editor section
         */
        showEditorSection() {
            this.currentStep = 'edit';
            this.modal.querySelector('#stickerUploadSection').style.display = 'none';
            this.modal.querySelector('#stickerEditorSection').style.display = 'block';
            this.modal.querySelector('#stickerPreviewSection').style.display = 'none';
            this.modal.querySelector('#btnStickerNext').style.display = 'inline-block';
            this.modal.querySelector('#btnStickerBack').style.display = 'inline-block';
            this.modal.querySelector('#btnStickerSend').style.display = 'none';
            this.modal.querySelector('#btnStickerDownload').style.display = 'none';
        }

        /**
         * Show preview section
         */
        async showPreviewSection() {
            this.currentStep = 'preview';
            
            try {
                // Generate preview
                const blob = await this.stickerMaker.exportAsWebP();
                const url = URL.createObjectURL(blob);
                
                this.modal.querySelector('#stickerPreview').src = url;
                this.modal.querySelector('#stickerSize').textContent = this.formatFileSize(blob.size);
                
                // Update UI
                this.modal.querySelector('#stickerUploadSection').style.display = 'none';
                this.modal.querySelector('#stickerEditorSection').style.display = 'none';
                this.modal.querySelector('#stickerPreviewSection').style.display = 'block';
                this.modal.querySelector('#btnStickerNext').style.display = 'none';
                this.modal.querySelector('#btnStickerBack').style.display = 'inline-block';
                this.modal.querySelector('#btnStickerSend').style.display = 'inline-block';
                this.modal.querySelector('#btnStickerDownload').style.display = 'inline-block';
                
                // Store blob for sending
                this.previewBlob = blob;
                
            } catch (error) {
                Swal.fire({
                    icon: 'error',
                    title: this.locale.msgError,
                    text: error.message
                });
            }
        }

        /**
         * Send sticker
         */
        async sendSticker() {
            try {
                // Get current chat
                const currentChat = window.WUPE?.chat?.getActiveChat();
                if (!currentChat) {
                    toastr.error('No active chat');
                    return;
                }

                // Show sending
                Swal.fire({
                    title: this.locale.msgSending,
                    allowOutsideClick: false,
                    didOpen: () => {
                        Swal.showLoading();
                    }
                });

                // Send sticker
                const result = await this.stickerManager.sendSticker(this.previewBlob, currentChat);
                
                Swal.close();
                
                if (result.success) {
                    toastr.success(this.locale.msgSent);
                    $(this.modal).modal('hide');
                } else {
                    toastr.error(this.locale.msgSendError);
                }
                
            } catch (error) {
                Swal.close();
                toastr.error(this.locale.msgSendError + ': ' + error.message);
            }
        }

        /**
         * Download sticker
         */
        async downloadSticker() {
            const success = this.stickerManager.downloadSticker(this.previewBlob, 'whatsapp-sticker.webp');
            if (success) {
                toastr.success('Sticker downloaded successfully!');
            } else {
                toastr.error('Failed to download sticker');
            }
        }

        /**
         * Format file size
         */
        formatFileSize(bytes) {
            if (bytes < 1024) return bytes + ' B';
            if (bytes < 1048576) return (bytes / 1024).toFixed(2) + ' KB';
            return (bytes / 1048576).toFixed(2) + ' MB';
        }
    }

    // Export to global scope
    window.StickerMakerUI = StickerMakerUI;


})();

