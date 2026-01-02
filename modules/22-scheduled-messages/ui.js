/**
 * Scheduled Messages Module - UI
 * User interface for creating and managing scheduled messages
 */

(function() {
    'use strict';

    class ScheduledMessagesUI {
        constructor() {
            this.core = window.ScheduledMessagesCore;
            this.locale = window.getScheduledMessagesLocale();
            this.modal = null;
            this.initialized = false;
        }

        /**
         * Initialize UI
         */
        async init() {
            if (this.initialized) return;
            
            try {
                await this.core.init();
                this.initialized = true;
            } catch (error) {
                console.error('❌ Failed to initialize UI:', error);
                throw error;
            }
        }

        /**
         * Show scheduled messages modal
         */
        async show() {
            try {
                if (!this.initialized) {
                    await this.init();
                }

                const html = this.buildModalHTML();
                
                this.modal = alertify.confirm(html)
                    .set('title', `<i class="mdi mdi-clock-outline mr-1"></i> ${this.locale.moduleTitle}`)
                    .set('resizable', true)
                    .set('maximizable', true)
                    .set('transition', 'fade')
                    .set('modal', false)
                    .resizeTo('800', '600')
                    .pin()
                    .set({
                        labels: {
                            ok: this.locale.createSchedule,
                            cancel: this.locale.cancel
                        },
                        onok: async (evt, value) => {
                            this.showCreateDialog();
                            return false; // Prevent modal from closing
                        },
                        oncancel: () => {
                            console.log('Scheduled Messages modal closed');
                        }
                    });

                // Load and display schedules
                this.loadSchedulesList();
                
            } catch (error) {
                console.error('❌ Failed to show modal:', error);
                this.showError(this.locale.error, error.message);
            }
        }

        /**
         * Build modal HTML
         */
        buildModalHTML() {
            return `
                <div class="scheduled-messages-container">
                    <!-- Header Card -->
                    <div class="card bg-primary mini-stat position-relative mb-3">
                        <div class="card-body">
                            <div class="mini-stat-desc">
                                <div class="text-white">
                                    <span class="ml-2" style="color: #e8f1ff;">${this.locale.description}</span>
                                    <h6 class="text-uppercase verti-label text-white-50" style="font-size: 0.50rem; top: 30px;">
                                        <strong>WhatsUp+</strong>
                                    </h6>
                                </div>
                                <div class="mini-stat-icon">
                                    <i class="mdi mdi-clock-outline display-2"></i>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Schedules List -->
                    <div class="card">
                        <div class="card-body">
                            <h4 class="header-title mb-3">${this.locale.scheduleList}</h4>
                            
                            <div id="schedules-list" class="table-responsive">
                                <table class="table table-hover table-centered mb-0">
                                    <thead>
                                        <tr>
                                            <th>${this.locale.recipient}</th>
                                            <th>${this.locale.message}</th>
                                            <th>${this.locale.scheduledFor}</th>
                                            <th>${this.locale.status}</th>
                                            <th>${this.locale.actions}</th>
                                        </tr>
                                    </thead>
                                    <tbody id="schedules-table-body">
                                        <tr>
                                            <td colspan="5" class="text-center">
                                                <div class="spinner-border text-primary" role="status">
                                                    <span class="sr-only">Loading...</span>
                                                </div>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * Load and display schedules list
         */
        loadSchedulesList() {
            const schedules = this.core.getSchedules();
            const tbody = document.getElementById('schedules-table-body');
            
            if (!tbody) return;

            if (schedules.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="5" class="text-center text-muted">
                            <i class="mdi mdi-calendar-blank-outline" style="font-size: 48px;"></i>
                            <p class="mt-2">${this.locale.noSchedules}</p>
                        </td>
                    </tr>
                `;
                return;
            }

            tbody.innerHTML = schedules
                .sort((a, b) => b.scheduledTime - a.scheduledTime)
                .map(schedule => this.buildScheduleRow(schedule))
                .join('');

            // Attach event listeners
            this.attachScheduleEventListeners();
        }

        /**
         * Build single schedule row
         */
        buildScheduleRow(schedule) {
            const statusBadge = this.getStatusBadge(schedule.status);
            const scheduledDate = new Date(schedule.scheduledTime).toLocaleString();
            const messagePreview = this.truncateMessage(schedule.messageContent, 50);

            return `
                <tr data-schedule-id="${schedule.id}">
                    <td>
                        <div class="d-flex align-items-center">
                            <i class="mdi mdi-${schedule.recipientType === 'group' ? 'account-group' : 'account'} mr-2"></i>
                            <span>${schedule.recipientName}</span>
                        </div>
                    </td>
                    <td>
                        <div class="d-flex align-items-center">
                            <i class="mdi mdi-${this.getMessageIcon(schedule.messageType)} mr-2"></i>
                            <span>${messagePreview}</span>
                        </div>
                    </td>
                    <td>${scheduledDate}</td>
                    <td>${statusBadge}</td>
                    <td>
                        ${schedule.status === 'pending' ? `
                            <button class="btn btn-sm btn-outline-primary schedule-edit-btn" data-id="${schedule.id}">
                                <i class="mdi mdi-pencil"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger schedule-delete-btn" data-id="${schedule.id}">
                                <i class="mdi mdi-delete"></i>
                            </button>
                        ` : ''}
                    </td>
                </tr>
            `;
        }

        /**
         * Get status badge HTML
         */
        getStatusBadge(status) {
            const badges = {
                'pending': `<span class="badge badge-warning">${this.locale.pending}</span>`,
                'sent': `<span class="badge badge-success">${this.locale.sent}</span>`,
                'failed': `<span class="badge badge-danger">${this.locale.failed}</span>`,
                'cancelled': `<span class="badge badge-secondary">${this.locale.cancelled}</span>`
            };

            return badges[status] || status;
        }

        /**
         * Get message type icon
         */
        getMessageIcon(type) {
            const icons = {
                'text': 'message-text-outline',
                'image': 'image-outline',
                'video': 'video-outline',
                'document': 'file-document-outline'
            };

            return icons[type] || 'message-outline';
        }

        /**
         * Truncate message
         */
        truncateMessage(message, maxLength) {
            if (!message) return '';
            if (message.length <= maxLength) return message;
            return message.substring(0, maxLength) + '...';
        }

        /**
         * Show create schedule dialog
         */
        async showCreateDialog(editSchedule = null) {
            const isEdit = editSchedule !== null;
            const title = isEdit ? this.locale.editSchedule : this.locale.createSchedule;

            const html = this.buildCreateDialogHTML(editSchedule);

            const createModal = alertify.confirm(html)
                .set('title', `<i class="mdi mdi-${isEdit ? 'pencil' : 'plus'}-circle-outline mr-1"></i> ${title}`)
                .set('resizable', true)
                .set('transition', 'fade')
                .resizeTo('600', '500')
                .set({
                    labels: {
                        ok: isEdit ? this.locale.save : this.locale.schedule,
                        cancel: this.locale.cancel
                    },
                    onok: async (evt, value) => {
                        try {
                            const formData = this.getFormData();
                            
                            if (isEdit) {
                                await this.core.updateSchedule(editSchedule.id, formData);
                                toastr.success(this.locale.scheduleUpdated);
                            } else {
                                await this.core.createSchedule(formData);
                                toastr.success(this.locale.scheduleCreated);
                            }

                            this.loadSchedulesList();
                        } catch (error) {
                            console.error('❌ Error saving schedule:', error);
                            toastr.error(error.message);
                            return false; // Prevent modal from closing
                        }
                    }
                });

            // Initialize form components
            setTimeout(() => {
                this.initializeCreateForm(editSchedule);
            }, 100);
        }

        /**
         * Build create/edit dialog HTML
         */
        buildCreateDialogHTML(schedule = null) {
            const now = new Date();
            const minDate = now.toISOString().slice(0, 16);
            
            return `
                <div class="create-schedule-form">
                    <div class="form-group">
                        <label>${this.locale.selectRecipient}</label>
                        <select id="recipient-select" class="form-control">
                            <option value="">${this.locale.selectContact}</option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label>${this.locale.messageType}</label>
                        <select id="message-type" class="form-control">
                            <option value="text" ${!schedule || schedule.messageType === 'text' ? 'selected' : ''}>
                                ${this.locale.textMessage}
                            </option>
                            <option value="image" ${schedule && schedule.messageType === 'image' ? 'selected' : ''}>
                                ${this.locale.imageMessage}
                            </option>
                            <option value="video" ${schedule && schedule.messageType === 'video' ? 'selected' : ''}>
                                ${this.locale.videoMessage}
                            </option>
                            <option value="document" ${schedule && schedule.messageType === 'document' ? 'selected' : ''}>
                                ${this.locale.documentMessage}
                            </option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label>${this.locale.messageContent}</label>
                        <textarea id="message-content" class="form-control" rows="4">${schedule ? schedule.messageContent : ''}</textarea>
                    </div>

                    <div class="form-group" id="media-url-group" style="display: none;">
                        <label>Media URL</label>
                        <input type="url" id="media-url" class="form-control" value="${schedule ? schedule.mediaUrl || '' : ''}">
                    </div>

                    <div class="form-row">
                        <div class="form-group col-md-12">
                            <label>
                                <i class="mdi mdi-calendar-clock"></i> ${this.locale.scheduleDate}
                            </label>
                            <input type="text" id="schedule-datetime" class="form-control" 
                                   placeholder="Select date and time..."
                                   value="${schedule ? new Date(schedule.scheduledTime).toISOString().slice(0, 16) : ''}"
                                   readonly>
                        </div>
                    </div>

                    <!-- Recurring Options (新增) -->
                    ${window.RecurringTasksManager ? window.RecurringTasksManager.getRecurringUI(schedule, this.locale) : ''}
                </div>
            `;
        }

        /**
         * Initialize create form
         */
        initializeCreateForm(schedule) {
            // Initialize recipient select (Selectize)
            const recipientSelect = $('#recipient-select').selectize({
                create: false,
                placeholder: this.locale.selectContact
            });

            // Load contacts
            this.loadContacts(recipientSelect[0].selectize, schedule);

            // Initialize Flatpickr calendar (新增)
            if (window.CalendarUI) {
                const minDate = new Date();
                const initialDate = schedule ? new Date(schedule.scheduledTime) : null;
                
                window.CalendarUI.initDateTimePicker('#schedule-datetime', {
                    minDate: minDate,
                    defaultDate: initialDate,
                    onChange: (selectedDates, dateStr, instance) => {
                        console.log('Date selected:', dateStr);
                    }
                });
            }

            // Handle message type change
            $('#message-type').on('change', (e) => {
                const type = e.target.value;
                const mediaGroup = $('#media-url-group');
                
                if (type === 'text') {
                    mediaGroup.hide();
                } else {
                    mediaGroup.show();
                }
            });

            // Trigger initial state
            $('#message-type').trigger('change');
        }

        /**
         * Load contacts for selection
         */
        async loadContacts(selectize, schedule) {
            try {
                // Get contacts from WhatsApp (simplified - needs proper implementation)
                const contacts = await this.getWhatsAppContacts();
                
                contacts.forEach(contact => {
                    selectize.addOption({
                        value: contact.id,
                        text: contact.name
                    });
                });

                if (schedule) {
                    selectize.setValue(schedule.recipientId);
                }
            } catch (error) {
                console.error('❌ Failed to load contacts:', error);
            }
        }

        /**
         * Get WhatsApp contacts (placeholder)
         */
        async getWhatsAppContacts() {
            // This should integrate with WhatsApp Web to get actual contacts
            // For now, return mock data
            return [
                { id: '1', name: 'Contact 1' },
                { id: '2', name: 'Contact 2' },
                { id: '3', name: 'Group 1' }
            ];
        }

        /**
         * Get form data
         */
        getFormData() {
            const recipientId = $('#recipient-select').val();
            const recipientName = $('#recipient-select option:selected').text();
            const messageType = $('#message-type').val();
            const messageContent = $('#message-content').val();
            const mediaUrl = $('#media-url').val();
            
            // Get scheduled time from Flatpickr or fallback to input value
            let scheduledTime;
            if (window.CalendarUI && window.CalendarUI.flatpickrInstance) {
                const selectedDate = window.CalendarUI.getSelectedDateTime();
                scheduledTime = selectedDate ? selectedDate.getTime() : null;
            } else {
                scheduledTime = new Date($('#schedule-datetime').val()).getTime();
            }

            // Get recurring configuration (新增)
            const recurringConfig = window.RecurringTasksManager ? 
                                   window.RecurringTasksManager.getRecurringConfigFromUI() : 
                                   { recurring: 'none' };

            // Validate
            if (!recipientId) {
                throw new Error(this.locale.selectRecipientError);
            }

            if (!messageContent && messageType === 'text') {
                throw new Error(this.locale.enterMessageError);
            }

            if (!scheduledTime || isNaN(scheduledTime)) {
                throw new Error(this.locale.selectDateTimeError);
            }

            if (scheduledTime <= Date.now()) {
                throw new Error(this.locale.pastDateError);
            }

            // Validate recurring config
            if (window.RecurringTasksManager && !window.RecurringTasksManager.validateRecurringConfig(recurringConfig)) {
                throw new Error('Invalid recurring configuration');
            }

            return {
                recipientId,
                recipientName,
                recipientType: this.detectRecipientType(recipientId), // 检测是否为群组
                messageType,
                messageContent,
                mediaUrl: messageType !== 'text' ? mediaUrl : null,
                scheduledTime,
                // 循环任务配置 (新增)
                ...recurringConfig
            };
        }

        /**
         * 检测收件人类型（联系人还是群组）
         * @param {string} recipientId - 收件人ID
         * @returns {string} 'contact' 或 'group'
         */
        detectRecipientType(recipientId) {
            try {
                // 检查WhatsApp Store中的群组
                if (window.Store && window.Store.GroupMetadata) {
                    const group = window.Store.GroupMetadata.get(recipientId);
                    if (group) {
                        return 'group';
                    }
                }
                
                // 检查本地存储的群组列表
                const groups = this.getStoredGroups();
                if (groups.some(group => group.id === recipientId)) {
                    return 'group';
                }
                
                // 默认返回联系人
                return 'contact';
            } catch (error) {
                console.error('[ScheduledMessages] 检测收件人类型失败:', error);
                return 'contact';
            }
        }

        /**
         * 获取存储的群组列表
         * @returns {Array}
         */
        getStoredGroups() {
            try {
                const groups = localStorage.getItem('wupe_groups');
                return groups ? JSON.parse(groups) : [];
            } catch (error) {
                console.error('[ScheduledMessages] 获取存储群组失败:', error);
                return [];
            }
        }

        /**
         * Attach event listeners for schedule actions
         */
        attachScheduleEventListeners() {
            // Edit button
            $('.schedule-edit-btn').off('click').on('click', async (e) => {
                const id = $(e.currentTarget).data('id');
                const schedule = this.core.getSchedule(id);
                
                if (schedule) {
                    this.showCreateDialog(schedule);
                }
            });

            // Delete button
            $('.schedule-delete-btn').off('click').on('click', async (e) => {
                const id = $(e.currentTarget).data('id');
                
                const confirmed = await Swal.fire({
                    title: this.locale.deleteConfirm,
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonText: this.locale.delete,
                    cancelButtonText: this.locale.cancel
                });

                if (confirmed.isConfirmed) {
                    try {
                        await this.core.deleteSchedule(id);
                        toastr.success(this.locale.scheduleDeleted);
                        this.loadSchedulesList();
                    } catch (error) {
                        console.error('❌ Delete error:', error);
                        toastr.error(this.locale.errorDeleting);
                    }
                }
            });
        }

        /**
         * Show error notification
         */
        showError(title, message) {
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    icon: 'error',
                    title: title,
                    text: message
                });
            } else {
                toastr.error(message, title);
            }
        }
    }

    // Export as singleton
    window.ScheduledMessagesUI = new ScheduledMessagesUI();

})();

