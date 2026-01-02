/**
 * Scheduled Messages Module - Main Entry Point
 * Initialize and expose the module
 */

(function() {
    'use strict';

    const ScheduledMessagesModule = {
        storage: null,
        core: null,
        ui: null,
        integration: null,
        recurring: null,
        calendarUI: null,
        isInitialized: false,

        /**
         * Initialize the module
         */
        async init() {
            if (this.isInitialized) {
                return;
            }

            try {

                // Check dependencies
                if (!this.checkDependencies()) {
                    console.error('❌ Missing required dependencies');
                    return false;
                }

                // Initialize components
                this.storage = window.ScheduledMessagesStorage;
                this.core = window.ScheduledMessagesCore;
                this.ui = window.ScheduledMessagesUI;
                this.integration = window.ScheduledMessagesIntegration;
                this.recurring = window.RecurringTasksManager;
                this.calendarUI = window.CalendarUI;

                // Initialize in order
                await this.storage.init();
                await this.core.init();
                await this.ui.init();
                await this.integration.init();
                
                // Setup recurring tasks and calendar UI
                if (this.recurring) {
                    this.recurring.setupUIEventListeners();
                }
                
                console.log('✅ Scheduled Messages Module initialized with recurring tasks and calendar UI');

                this.isInitialized = true;

                // Dispatch ready event
                document.dispatchEvent(new CustomEvent('scheduledMessagesReady'));

                return true;
            } catch (error) {
                console.error('❌ Failed to initialize Scheduled Messages module:', error);
                return false;
            }
        },

        /**
         * Check if required dependencies are available
         */
        checkDependencies() {
            const required = [
                'alertify',
                'toastr',
                'Swal',
                '$',
                'chrome'
            ];

            const missing = required.filter(dep => typeof window[dep] === 'undefined');

            if (missing.length > 0) {
                console.error('❌ Missing dependencies:', missing);
                return false;
            }

            return true;
        },

        /**
         * Show scheduled messages UI
         */
        async show() {
            if (!this.isInitialized) {
                await this.init();
            }

            if (this.ui) {
                await this.ui.show();
            } else {
                console.error('❌ UI component not initialized');
            }
        },

        /**
         * Create a new schedule programmatically
         */
        async createSchedule(scheduleData) {
            if (!this.isInitialized) {
                await this.init();
            }

            if (this.core) {
                return await this.core.createSchedule(scheduleData);
            } else {
                throw new Error('Core component not initialized');
            }
        },

        /**
         * Get all schedules
         */
        getSchedules() {
            if (this.core) {
                return this.core.getSchedules();
            }
            return [];
        },

        /**
         * Get pending schedules
         */
        getPendingSchedules() {
            if (this.core) {
                return this.core.getPendingSchedules();
            }
            return [];
        },

        /**
         * Delete a schedule
         */
        async deleteSchedule(id) {
            if (this.core) {
                return await this.core.deleteSchedule(id);
            } else {
                throw new Error('Core component not initialized');
            }
        }
    };

    // Expose module globally
    window.ScheduledMessages = ScheduledMessagesModule;

    // Auto-initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => ScheduledMessagesModule.init(), 1000);
        });
    } else {
        setTimeout(() => ScheduledMessagesModule.init(), 1000);
    }


})();

