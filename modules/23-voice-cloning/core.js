/**
 * Voice Cloning Module - Core Logic
 */

(function() {
    'use strict';

    class VoiceCloningCore {
        constructor() {
            this.storage = window.VoiceCloningStorage;
            this.initialized = false;
            this.recorder = null;
            this.audioChunks = [];
        }

        async init() {
            if (this.initialized) return;
            
            try {
                await this.storage.init();
                await this.storage.cleanup();
                
                this.initialized = true;
                console.log('✅ Voice Cloning Core initialized');
            } catch (error) {
                console.error('❌ Failed to initialize core:', error);
                throw error;
            }
        }

        async createVoice(name, samples) {
            try {
                // Validate
                if (!name || name.trim().length === 0) {
                    throw new Error('Voice name is required');
                }
                
                if (!samples || samples.length < 3) {
                    throw new Error('At least 3 audio samples required');
                }

                // Convert samples to base64 if needed
                const audioSamples = await Promise.all(
                    samples.map(sample => this.fileToBase64(sample))
                );

                // Create voice via API
                const response = await window.API_CONFIG.post(
                    window.API_CONFIG.endpoints.voice.clone(),
                    {
                        name: name,
                        samples: audioSamples
                    }
                );

                // Store locally
                const voice = await this.storage.addVoice({
                    name: name,
                    samples: audioSamples.map((s, i) => ({ id: i, data: s })),
                    status: 'training',
                    voiceId: response.data?.voice_id
                });

                // Monitor training status
                this.monitorTraining(voice.id, response.data?.voice_id);

                return voice;
            } catch (error) {
                console.error('❌ Failed to create voice:', error);
                throw error;
            }
        }

        async deleteVoice(id) {
            try {
                const voice = this.storage.getVoice(id);
                
                if (!voice) {
                    throw new Error('Voice not found');
                }

                // Delete from server if exists
                if (voice.voiceId) {
                    await window.API_CONFIG.delete(
                        window.API_CONFIG.endpoints.voice.delete(voice.voiceId)
                    );
                }

                // Delete locally
                await this.storage.deleteVoice(id);

                console.log('🗑️ Voice deleted:', id);
                return true;
            } catch (error) {
                console.error('❌ Failed to delete voice:', error);
                throw error;
            }
        }

        async monitorTraining(localId, voiceId) {
            if (!voiceId) return;

            const checkStatus = async () => {
                try {
                    const response = await window.API_CONFIG.get(
                        window.API_CONFIG.endpoints.voice.get(voiceId)
                    );

                    const status = response.data?.status;

                    if (status === 'ready') {
                        await this.storage.updateStatus(localId, 'ready');
                        console.log('✅ Voice training completed:', localId);
                    } else if (status === 'failed') {
                        await this.storage.updateStatus(localId, 'failed');
                        console.error('❌ Voice training failed:', localId);
                    } else {
                        // Still training, check again
                        setTimeout(checkStatus, 5000);
                    }
                } catch (error) {
                    console.error('❌ Failed to check training status:', error);
                    await this.storage.updateStatus(localId, 'failed');
                }
            };

            setTimeout(checkStatus, 5000);
        }

        async startRecording() {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                this.recorder = new MediaRecorder(stream);
                this.audioChunks = [];

                this.recorder.ondataavailable = (event) => {
                    this.audioChunks.push(event.data);
                };

                this.recorder.start();
                console.log('🎤 Recording started');
                
                return true;
            } catch (error) {
                console.error('❌ Failed to start recording:', error);
                throw error;
            }
        }

        async stopRecording() {
            return new Promise((resolve, reject) => {
                if (!this.recorder) {
                    reject(new Error('No active recording'));
                    return;
                }

                this.recorder.onstop = async () => {
                    const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
                    this.recorder.stream.getTracks().forEach(track => track.stop());
                    this.recorder = null;
                    this.audioChunks = [];
                    
                    console.log('🎤 Recording stopped');
                    resolve(audioBlob);
                };

                this.recorder.stop();
            });
        }

        async fileToBase64(file) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
        }

        getVoices() {
            return this.storage.getVoices();
        }

        getVoice(id) {
            return this.storage.getVoice(id);
        }

        getReadyVoices() {
            return this.storage.getReadyVoices();
        }
    }

    window.VoiceCloningCore = new VoiceCloningCore();

})();

