/**
 * Status Download Manager - 状态下载管理器
 * 支持图片、视频下载、历史记录和批量下载
 */

(function() {
    'use strict';

    class StatusDownloadManager {
        constructor() {
            this.downloadHistory = [];
            this.isInitialized = false;
            this.maxHistorySize = 100;
        }

        async init() {
            if (this.isInitialized) return;
            await this.loadHistory();
            this.setupClickListeners();
            this.isInitialized = true;
            console.log('[StatusDownloadManager] ✅ Initialized');
        }

        async downloadImage(url, filename = null) {
            try {
                if (!filename) filename = `status_image_${Date.now()}.jpg`;
                await this.downloadFile(url, filename);
                this.addToHistory({ type: 'image', url, filename, timestamp: Date.now() });
                return true;
            } catch (error) {
                console.error('[StatusDownloadManager] Failed to download image:', error);
                return false;
            }
        }

        async downloadVideo(url, filename = null) {
            try {
                if (!filename) filename = `status_video_${Date.now()}.mp4`;
                this.showDownloadProgress(filename);
                await this.downloadFile(url, filename);
                this.hideDownloadProgress();
                this.addToHistory({ type: 'video', url, filename, timestamp: Date.now() });
                return true;
            } catch (error) {
                console.error('[StatusDownloadManager] Failed to download video:', error);
                this.hideDownloadProgress();
                return false;
            }
        }

        async batchDownload(items) {
            const results = { total: items.length, success: 0, failed: 0, errors: [] };
            this.showBatchDownloadProgress(0, items.length);

            for (let i = 0; i < items.length; i++) {
                try {
                    if (items[i].type === 'image') await this.downloadImage(items[i].url, items[i].filename);
                    else if (items[i].type === 'video') await this.downloadVideo(items[i].url, items[i].filename);
                    results.success++;
                } catch (error) {
                    results.failed++;
                    results.errors.push({ item: items[i], error: error.message });
                }
                this.updateBatchDownloadProgress(i + 1, items.length);
                await new Promise(resolve => setTimeout(resolve, 500));
            }

            this.hideBatchDownloadProgress();
            return results;
        }

        async downloadFile(url, filename) {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            
            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = filename;
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            
            setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
        }

        addToHistory(record) {
            this.downloadHistory.unshift(record);
            if (this.downloadHistory.length > this.maxHistorySize) {
                this.downloadHistory = this.downloadHistory.slice(0, this.maxHistorySize);
            }
            this.saveHistory();
        }

        getHistory() { return this.downloadHistory; }
        
        clearHistory() {
            this.downloadHistory = [];
            this.saveHistory();
        }

        saveHistory() {
            try {
                localStorage.setItem('statusDownloadHistory', JSON.stringify(this.downloadHistory));
            } catch (error) {
                console.error('[StatusDownloadManager] Failed to save history:', error);
            }
        }

        async loadHistory() {
            try {
                const saved = localStorage.getItem('statusDownloadHistory');
                if (saved) this.downloadHistory = JSON.parse(saved);
            } catch (error) {
                this.downloadHistory = [];
            }
        }

        setupClickListeners() {
            const autoDownload = localStorage.getItem('statusAutoDownload') === 'true';
            if (!autoDownload) return;

            document.addEventListener('click', (event) => {
                const target = event.target;
                if (target.tagName === 'IMG' && target.closest('[data-testid="status-image"]')) {
                    const url = target.src;
                    if (url && url.startsWith('blob:')) {
                        this.downloadImage(url);
                        this.showToast('Image downloaded', 'success');
                    }
                }
                if (target.tagName === 'VIDEO' && target.closest('[data-testid="status-video"]')) {
                    const url = target.src;
                    if (url && url.startsWith('blob:')) {
                        this.downloadVideo(url);
                        this.showToast('Video downloaded', 'success');
                    }
                }
            }, true);
        }

        showDownloadProgress(filename) {
            if (typeof toastr !== 'undefined') {
                toastr.info(`Downloading ${filename}...`, 'Download', { timeOut: 0, closeButton: true });
            }
        }

        hideDownloadProgress() { if (typeof toastr !== 'undefined') toastr.clear(); }

        showBatchDownloadProgress(current, total) {
            if (typeof toastr !== 'undefined') {
                const percent = Math.round((current / total) * 100);
                toastr.info(`Downloading ${current}/${total} (${percent}%)`, 'Batch Download', {
                    timeOut: 0, closeButton: true, progressBar: true
                });
            }
        }

        updateBatchDownloadProgress(current, total) { this.showBatchDownloadProgress(current, total); }
        hideBatchDownloadProgress() { this.hideDownloadProgress(); }

        showToast(message, type = 'info') {
            if (typeof toastr !== 'undefined') toastr[type](message);
        }

        getStatistics() {
            const stats = { totalDownloads: this.downloadHistory.length, images: 0, videos: 0, lastDownload: null };
            this.downloadHistory.forEach(record => {
                if (record.type === 'image') stats.images++;
                if (record.type === 'video') stats.videos++;
            });
            if (this.downloadHistory.length > 0) stats.lastDownload = this.downloadHistory[0].timestamp;
            return stats;
        }
    }

    window.StatusDownloadManager = new StatusDownloadManager();
    console.log('[StatusDownloadManager] 📦 Module loaded');
})();
