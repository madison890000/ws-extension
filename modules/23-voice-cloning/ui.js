/**
 * Voice Cloning Module - UI
 */

(function() {
    'use strict';

    class VoiceCloningUI {
        constructor() {
            this.core = window.VoiceCloningCore;
            this.locale = window.getVoiceCloningLocale();
            this.samples = [];
        }

        async init() {
            await this.core.init();
            console.log('✅ Voice Cloning UI initialized');
        }

        async show() {
            if (!this.core.initialized) await this.init();

            const html = `
                <div class="card bg-primary mini-stat mb-3">
                    <div class="card-body">
                        <div class="mini-stat-desc">
                            <div class="text-white">${this.locale.description}</div>
                            <div class="mini-stat-icon"><i class="mdi mdi-microphone display-2"></i></div>
                        </div>
                    </div>
                </div>
                <div class="card"><div class="card-body"><div id="voice-list"></div></div></div>
            `;

            alertify.confirm(html)
                .set('title', `<i class="mdi mdi-microphone mr-1"></i> ${this.locale.moduleTitle}`)
                .set('resizable', true)
                .resizeTo('800', '600')
                .set({
                    labels: { ok: this.locale.createVoice, cancel: this.locale.cancel },
                    onok: () => { this.showCreateDialog(); return false; }
                });

            this.loadVoicesList();
        }

        loadVoicesList() {
            const voices = this.core.getVoices();
            const container = document.getElementById('voice-list');
            
            if (!container) return;

            if (voices.length === 0) {
                container.innerHTML = `<p class="text-center text-muted">${this.locale.noVoices}</p>`;
                return;
            }

            container.innerHTML = voices.map(v => `
                <div class="voice-item d-flex align-items-center justify-content-between mb-2 p-2 border rounded">
                    <div>
                        <strong>${v.name}</strong>
                        <small class="badge badge-${v.status === 'ready' ? 'success' : v.status === 'training' ? 'warning' : 'danger'}">${this.locale[v.status]}</small>
                    </div>
                    <button class="btn btn-sm btn-danger delete-voice" data-id="${v.id}">
                        <i class="mdi mdi-delete"></i>
                    </button>
                </div>
            `).join('');

            $('.delete-voice').off('click').on('click', async (e) => {
                const id = $(e.currentTarget).data('id');
                if (await confirm(this.locale.deleteConfirm)) {
                    await this.core.deleteVoice(id);
                    this.loadVoicesList();
                    toastr.success(this.locale.voiceDeleted);
                }
            });
        }

        async showCreateDialog() {
            const html = `
                <div class="form-group">
                    <label>${this.locale.voiceName}</label>
                    <input type="text" id="voice-name" class="form-control">
                </div>
                <div class="form-group">
                    <label>${this.locale.uploadSamples}</label>
                    <input type="file" id="audio-files" class="form-control" accept="audio/*" multiple>
                    <small class="text-muted">${this.locale.minSamples.replace('{count}', '3')}</small>
                </div>
            `;

            alertify.confirm(html)
                .set('title', this.locale.createVoice)
                .set({
                    labels: { ok: this.locale.create, cancel: this.locale.cancel },
                    onok: async () => {
                        const name = $('#voice-name').val();
                        const files = $('#audio-files')[0].files;
                        
                        if (!name) {
                            toastr.error(this.locale.enterNameError);
                            return false;
                        }
                        
                        if (files.length < 3) {
                            toastr.error(this.locale.uploadSamplesError.replace('{count}', '3'));
                            return false;
                        }

                        try {
                            await this.core.createVoice(name, Array.from(files));
                            toastr.success(this.locale.voiceCreated);
                            this.loadVoicesList();
                        } catch (error) {
                            toastr.error(this.locale.errorCreating);
                        }
                    }
                });
        }
    }

    window.VoiceCloningUI = new VoiceCloningUI();

})();

