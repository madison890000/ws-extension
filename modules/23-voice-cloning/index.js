/**
 * Voice Cloning Module - Main Entry Point
 */

(function() {
    'use strict';

    const VoiceCloningModule = {
        storage: null,
        core: null,
        ui: null,
        integration: null,
        isInitialized: false,

        async init() {
            if (this.isInitialized) return;

            try {
                this.storage = window.VoiceCloningStorage;
                this.core = window.VoiceCloningCore;
                this.ui = window.VoiceCloningUI;
                this.integration = window.VoiceCloningIntegration;

                await this.storage.init();
                await this.core.init();
                await this.ui.init();
                await this.integration.init();

                this.isInitialized = true;
                document.dispatchEvent(new CustomEvent('voiceCloningReady'));
                return true;
            } catch (error) {
                console.error('❌ Failed to initialize Voice Cloning module:', error);
                return false;
            }
        },

        async show() {
            if (!this.isInitialized) await this.init();
            if (this.ui) await this.ui.show();
        },

        async createVoice(name, samples) {
            if (!this.isInitialized) await this.init();
            return await this.core.createVoice(name, samples);
        },

        getVoices() {
            return this.core ? this.core.getVoices() : [];
        }
    };

    window.VoiceCloning = VoiceCloningModule;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => VoiceCloningModule.init(), 1000);
        });
    } else {
        setTimeout(() => VoiceCloningModule.init(), 1000);
    }

    console.log('📦 Voice Cloning module loaded');

})();

