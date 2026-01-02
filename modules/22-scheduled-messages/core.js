/**
 * Scheduled Messages Module - Core Logic
 * Handle message scheduling and sending
 */

(function() {
    'use strict';

    class ScheduledMessagesCore {
        constructor() {
            this.storage = window.ScheduledMessagesStorage;
            this.initialized = false;
        }

        /**
         * Initialize core module
         */
        async init() {
            if (this.initialized) return;
            
            try {
                // Initialize storage
                await this.storage.init();
                
                // Set up alarm listener in background
                this.setupAlarmListener();
                
                // Clean up old schedules
                await this.storage.cleanup();
                
                this.initialized = true;
            } catch (error) {
                console.error('❌ Failed to initialize core:', error);
                throw error;
            }
        }

        /**
         * Create a new scheduled message
         */
        async createSchedule(scheduleData) {
            try {
                // Validate data
                this.validateScheduleData(scheduleData);
                
                // Create schedule
                const schedule = await this.storage.createSchedule(scheduleData);
                
                console.log('📅 Schedule created:', schedule);
                return schedule;
            } catch (error) {
                console.error('❌ Failed to create schedule:', error);
                throw error;
            }
        }

        /**
         * Update an existing schedule
         */
        async updateSchedule(id, updates) {
            try {
                const schedule = await this.storage.updateSchedule(id, updates);
                console.log('✏️ Schedule updated:', schedule);
                return schedule;
            } catch (error) {
                console.error('❌ Failed to update schedule:', error);
                throw error;
            }
        }

        /**
         * Delete a schedule
         */
        async deleteSchedule(id) {
            try {
                await this.storage.deleteSchedule(id);
                console.log('🗑️ Schedule deleted:', id);
                return true;
            } catch (error) {
                console.error('❌ Failed to delete schedule:', error);
                throw error;
            }
        }

        /**
         * Cancel a pending schedule
         */
        async cancelSchedule(id) {
            try {
                const schedule = await this.storage.updateStatus(id, 'cancelled');
                await this.storage.deleteAlarm(id);
                console.log('❌ Schedule cancelled:', id);
                return schedule;
            } catch (error) {
                console.error('❌ Failed to cancel schedule:', error);
                throw error;
            }
        }

        /**
         * Send scheduled message
         */
        async sendScheduledMessage(scheduleId) {
            try {
                const schedule = this.storage.getSchedule(scheduleId);
                
                if (!schedule) {
                    throw new Error('Schedule not found');
                }

                if (schedule.status !== 'pending') {
                    console.warn('⚠️ Schedule already processed:', schedule.status);
                    return;
                }

                console.log('📤 Sending scheduled message:', schedule);

                // Send message based on type
                switch (schedule.messageType) {
                    case 'text':
                        await this.sendTextMessage(schedule);
                        break;
                    case 'image':
                        await this.sendMediaMessage(schedule, 'image');
                        break;
                    case 'video':
                        await this.sendMediaMessage(schedule, 'video');
                        break;
                    case 'document':
                        await this.sendMediaMessage(schedule, 'document');
                        break;
                    default:
                        throw new Error('Unknown message type: ' + schedule.messageType);
                }

                // Update status to sent
                await this.storage.updateStatus(scheduleId, 'sent');
                
                console.log('✅ Scheduled message sent successfully');
            } catch (error) {
                console.error('❌ Failed to send scheduled message:', error);
                
                // Update status to failed
                try {
                    await this.storage.updateStatus(scheduleId, 'failed');
                } catch (updateError) {
                    console.error('❌ Failed to update status:', updateError);
                }
                
                throw error;
            }
        }

        /**
         * Send text message
         */
        async sendTextMessage(schedule) {
            return new Promise((resolve, reject) => {
                // Dispatch custom event to send message
                const event = new CustomEvent('send-scheduled-text-message', {
                    detail: {
                        recipientId: schedule.recipientId,
                        message: schedule.messageContent
                    }
                });
                
                window.dispatchEvent(event);
                
                // Wait for confirmation (simplified - in reality we'd need proper response handling)
                setTimeout(() => {
                    resolve();
                }, 1000);
            });
        }

        /**
         * Send media message
         */
        async sendMediaMessage(schedule, type) {
            return new Promise((resolve, reject) => {
                // Dispatch custom event to send media message
                const event = new CustomEvent('send-scheduled-media-message', {
                    detail: {
                        recipientId: schedule.recipientId,
                        message: schedule.messageContent,
                        mediaUrl: schedule.mediaUrl,
                        mediaType: type
                    }
                });
                
                window.dispatchEvent(event);
                
                // Wait for confirmation
                setTimeout(() => {
                    resolve();
                }, 2000);
            });
        }

        /**
         * Validate schedule data
         */
        validateScheduleData(data) {
            if (!data.recipientId) {
                throw new Error('Recipient ID is required');
            }

            if (!data.messageContent && !data.mediaUrl) {
                throw new Error('Message content or media URL is required');
            }

            if (!data.scheduledTime) {
                throw new Error('Scheduled time is required');
            }

            const scheduledTime = new Date(data.scheduledTime).getTime();
            const now = Date.now();

            if (scheduledTime <= now) {
                throw new Error('Scheduled time must be in the future');
            }

            return true;
        }

        /**
         * Set up alarm listener (this should be in background script)
         */
        setupAlarmListener() {
            // Send message to background script to set up listener
            if (typeof chrome !== 'undefined' && chrome.runtime) {
                chrome.runtime.sendMessage({
                    type: 'setup-scheduled-messages-alarm-listener'
                });
            }
        }

        /**
         * Get all schedules
         */
        getSchedules() {
            return this.storage.getSchedules();
        }

        /**
         * Get pending schedules
         */
        getPendingSchedules() {
            return this.storage.getPendingSchedules();
        }

        /**
         * Get schedule by ID
         */
        getSchedule(id) {
            return this.storage.getSchedule(id);
        }
    }

    // Export as singleton
    window.ScheduledMessagesCore = new ScheduledMessagesCore();

})();

