/**
 * Scheduled Messages Module - Storage
 * Handle data persistence for scheduled messages
 */

(function() {
    'use strict';

    const STORAGE_KEY = 'scheduled_messages';
    const ALARMS_KEY_PREFIX = 'scheduled_msg_';

    class ScheduledMessagesStorage {
        constructor() {
            this.schedules = [];
            this.initialized = false;
        }

        /**
         * Initialize storage
         */
        async init() {
            if (this.initialized) return;
            
            try {
                await this.loadSchedules();
                this.initialized = true;
            } catch (error) {
                console.error('❌ Failed to initialize storage:', error);
                throw error;
            }
        }

        /**
         * Load schedules from Chrome storage
         */
        async loadSchedules() {
            return new Promise((resolve, reject) => {
                chrome.storage.local.get(STORAGE_KEY, (result) => {
                    if (chrome.runtime.lastError) {
                        reject(chrome.runtime.lastError);
                        return;
                    }
                    
                    this.schedules = result[STORAGE_KEY] || [];
                    console.log(`📋 Loaded ${this.schedules.length} schedules`);
                    resolve(this.schedules);
                });
            });
        }

        /**
         * Save schedules to Chrome storage
         */
        async saveSchedules() {
            return new Promise((resolve, reject) => {
                chrome.storage.local.set({
                    [STORAGE_KEY]: this.schedules
                }, () => {
                    if (chrome.runtime.lastError) {
                        reject(chrome.runtime.lastError);
                        return;
                    }
                    
                    console.log(`💾 Saved ${this.schedules.length} schedules`);
                    resolve();
                });
            });
        }

        /**
         * Create a new schedule
         */
        async createSchedule(scheduleData) {
            const schedule = {
                id: this.generateId(),
                recipientId: scheduleData.recipientId,
                recipientName: scheduleData.recipientName,
                recipientType: scheduleData.recipientType, // 'contact' or 'group'
                messageType: scheduleData.messageType || 'text', // 'text', 'image', 'video', 'document'
                messageContent: scheduleData.messageContent,
                mediaUrl: scheduleData.mediaUrl || null,
                scheduledTime: scheduleData.scheduledTime, // Unix timestamp
                status: 'pending', // 'pending', 'sent', 'failed', 'cancelled'
                createdAt: Date.now(),
                updatedAt: Date.now()
            };

            this.schedules.push(schedule);
            await this.saveSchedules();
            
            // Create Chrome alarm for this schedule
            await this.createAlarm(schedule);
            
            return schedule;
        }

        /**
         * Update an existing schedule
         */
        async updateSchedule(id, updates) {
            const index = this.schedules.findIndex(s => s.id === id);
            
            if (index === -1) {
                throw new Error('Schedule not found');
            }

            const oldSchedule = this.schedules[index];
            const newSchedule = {
                ...oldSchedule,
                ...updates,
                updatedAt: Date.now()
            };

            this.schedules[index] = newSchedule;
            await this.saveSchedules();

            // If time changed, update the alarm
            if (updates.scheduledTime && updates.scheduledTime !== oldSchedule.scheduledTime) {
                await this.deleteAlarm(oldSchedule.id);
                await this.createAlarm(newSchedule);
            }

            return newSchedule;
        }

        /**
         * Delete a schedule
         */
        async deleteSchedule(id) {
            const index = this.schedules.findIndex(s => s.id === id);
            
            if (index === -1) {
                throw new Error('Schedule not found');
            }

            this.schedules.splice(index, 1);
            await this.saveSchedules();
            
            // Delete the associated alarm
            await this.deleteAlarm(id);
            
            return true;
        }

        /**
         * Get all schedules
         */
        getSchedules() {
            return this.schedules;
        }

        /**
         * Get pending schedules
         */
        getPendingSchedules() {
            return this.schedules.filter(s => s.status === 'pending');
        }

        /**
         * Get schedule by ID
         */
        getSchedule(id) {
            return this.schedules.find(s => s.id === id);
        }

        /**
         * Update schedule status
         */
        async updateStatus(id, status) {
            const index = this.schedules.findIndex(s => s.id === id);
            
            if (index === -1) {
                throw new Error('Schedule not found');
            }

            this.schedules[index].status = status;
            this.schedules[index].updatedAt = Date.now();
            
            await this.saveSchedules();
            
            return this.schedules[index];
        }

        /**
         * Create Chrome alarm for schedule
         */
        async createAlarm(schedule) {
            const alarmName = ALARMS_KEY_PREFIX + schedule.id;
            const when = schedule.scheduledTime;

            return new Promise((resolve, reject) => {
                chrome.alarms.create(alarmName, { when }, () => {
                    if (chrome.runtime.lastError) {
                        reject(chrome.runtime.lastError);
                        return;
                    }
                    
                    console.log(`⏰ Alarm created for schedule ${schedule.id} at ${new Date(when)}`);
                    resolve();
                });
            });
        }

        /**
         * Delete Chrome alarm for schedule
         */
        async deleteAlarm(scheduleId) {
            const alarmName = ALARMS_KEY_PREFIX + scheduleId;

            return new Promise((resolve, reject) => {
                chrome.alarms.clear(alarmName, (wasCleared) => {
                    if (chrome.runtime.lastError) {
                        reject(chrome.runtime.lastError);
                        return;
                    }
                    
                    console.log(`🔕 Alarm ${wasCleared ? 'cleared' : 'not found'} for schedule ${scheduleId}`);
                    resolve(wasCleared);
                });
            });
        }

        /**
         * Generate unique ID
         */
        generateId() {
            return 'sch_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        }

        /**
         * Clean up sent/failed schedules older than 7 days
         */
        async cleanup() {
            const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
            const before = this.schedules.length;
            
            this.schedules = this.schedules.filter(schedule => {
                if (schedule.status === 'pending' || schedule.status === 'cancelled') {
                    return true; // Keep pending and cancelled
                }
                
                return schedule.updatedAt > sevenDaysAgo; // Keep recent sent/failed
            });
            
            if (this.schedules.length < before) {
                await this.saveSchedules();
                console.log(`🧹 Cleaned up ${before - this.schedules.length} old schedules`);
            }
        }
    }

    // Export as singleton
    window.ScheduledMessagesStorage = new ScheduledMessagesStorage();

})();

