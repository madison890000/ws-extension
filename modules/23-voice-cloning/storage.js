/**
 * Voice Cloning Module - Storage
 * Handle data persistence for voice clones
 */

(function() {
    'use strict';

    const STORAGE_KEY = 'voice_clones';

    class VoiceCloningStorage {
        constructor() {
            this.voices = [];
            this.initialized = false;
        }

        /**
         * Initialize storage
         */
        async init() {
            if (this.initialized) return;
            
            try {
                await this.loadVoices();
                this.initialized = true;
                console.log('✅ Voice Cloning Storage initialized');
            } catch (error) {
                console.error('❌ Failed to initialize storage:', error);
                throw error;
            }
        }

        /**
         * Load voices from Chrome storage
         */
        async loadVoices() {
            return new Promise((resolve, reject) => {
                chrome.storage.local.get(STORAGE_KEY, (result) => {
                    if (chrome.runtime.lastError) {
                        reject(chrome.runtime.lastError);
                        return;
                    }
                    
                    this.voices = result[STORAGE_KEY] || [];
                    console.log(`📋 Loaded ${this.voices.length} voice clones`);
                    resolve(this.voices);
                });
            });
        }

        /**
         * Save voices to Chrome storage
         */
        async saveVoices() {
            return new Promise((resolve, reject) => {
                chrome.storage.local.set({
                    [STORAGE_KEY]: this.voices
                }, () => {
                    if (chrome.runtime.lastError) {
                        reject(chrome.runtime.lastError);
                        return;
                    }
                    
                    console.log(`💾 Saved ${this.voices.length} voice clones`);
                    resolve();
                });
            });
        }

        /**
         * Add a new voice clone
         */
        async addVoice(voiceData) {
            const voice = {
                id: voiceData.id || this.generateId(),
                name: voiceData.name,
                samples: voiceData.samples || [],
                status: voiceData.status || 'processing', // 'processing', 'training', 'ready', 'failed'
                createdAt: Date.now(),
                updatedAt: Date.now(),
                voiceId: voiceData.voiceId || null, // Server-side voice ID
                metadata: voiceData.metadata || {}
            };

            this.voices.push(voice);
            await this.saveVoices();
            
            return voice;
        }

        /**
         * Update a voice clone
         */
        async updateVoice(id, updates) {
            const index = this.voices.findIndex(v => v.id === id);
            
            if (index === -1) {
                throw new Error('Voice not found');
            }

            this.voices[index] = {
                ...this.voices[index],
                ...updates,
                updatedAt: Date.now()
            };

            await this.saveVoices();
            
            return this.voices[index];
        }

        /**
         * Delete a voice clone
         */
        async deleteVoice(id) {
            const index = this.voices.findIndex(v => v.id === id);
            
            if (index === -1) {
                throw new Error('Voice not found');
            }

            this.voices.splice(index, 1);
            await this.saveVoices();
            
            return true;
        }

        /**
         * Get all voices
         */
        getVoices() {
            return this.voices;
        }

        /**
         * Get voice by ID
         */
        getVoice(id) {
            return this.voices.find(v => v.id === id);
        }

        /**
         * Get ready voices
         */
        getReadyVoices() {
            return this.voices.filter(v => v.status === 'ready');
        }

        /**
         * Update voice status
         */
        async updateStatus(id, status) {
            const index = this.voices.findIndex(v => v.id === id);
            
            if (index === -1) {
                throw new Error('Voice not found');
            }

            this.voices[index].status = status;
            this.voices[index].updatedAt = Date.now();
            
            await this.saveVoices();
            
            return this.voices[index];
        }

        /**
         * Generate unique ID
         */
        generateId() {
            return 'voice_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        }

        /**
         * Clean up failed voices older than 7 days
         */
        async cleanup() {
            const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
            const before = this.voices.length;
            
            this.voices = this.voices.filter(voice => {
                if (voice.status === 'failed') {
                    return voice.updatedAt > sevenDaysAgo; // Keep recent failures
                }
                return true; // Keep all non-failed voices
            });
            
            if (this.voices.length < before) {
                await this.saveVoices();
                console.log(`🧹 Cleaned up ${before - this.voices.length} failed voices`);
            }
        }
    }

    // Export as singleton
    window.VoiceCloningStorage = new VoiceCloningStorage();

})();

