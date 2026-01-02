/**
 * Sticker Maker Module - Core Logic
 * 贴纸制作工具 - 核心逻辑
 */

(function() {
    'use strict';

    // Sticker Maker Core Class
    class StickerMaker {
        constructor() {
            this.currentImage = null;
            this.originalImage = null;
            this.canvas = null;
            this.ctx = null;
            this.cropData = null;
            this.currentFilter = 'none';
            this.rotation = 0;
            this.flipH = false;
            this.flipV = false;
            
            // Sticker dimensions (WhatsApp standard)
            this.STICKER_SIZE = 512;
            this.MAX_FILE_SIZE = 500 * 1024; // 500KB
        }

        /**
         * Initialize canvas
         */
        initCanvas(canvasElement) {
            this.canvas = canvasElement;
            this.ctx = this.canvas.getContext('2d');
            this.canvas.width = this.STICKER_SIZE;
            this.canvas.height = this.STICKER_SIZE;
        }

        /**
         * Load image from file
         */
        async loadImage(file) {
            return new Promise((resolve, reject) => {
                // Check file size
                if (file.size > this.MAX_FILE_SIZE) {
                    reject(new Error('File size exceeds 500KB limit'));
                    return;
                }

                // Check file type
                if (!file.type.match(/^image\/(jpeg|jpg|png|gif|webp)$/i)) {
                    reject(new Error('Unsupported file format'));
                    return;
                }

                const reader = new FileReader();
                
                reader.onload = (e) => {
                    const img = new Image();
                    
                    img.onload = () => {
                        this.originalImage = img;
                        this.currentImage = img;
                        this.drawImageOnCanvas(img);
                        resolve(img);
                    };
                    
                    img.onerror = () => {
                        reject(new Error('Failed to load image'));
                    };
                    
                    img.src = e.target.result;
                };
                
                reader.onerror = () => {
                    reject(new Error('Failed to read file'));
                };
                
                reader.readAsDataURL(file);
            });
        }

        /**
         * Draw image on canvas
         */
        drawImageOnCanvas(img) {
            if (!this.canvas || !this.ctx) return;

            // Clear canvas
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

            // Calculate dimensions to fit in 512x512
            const size = Math.min(img.width, img.height);
            const x = (img.width - size) / 2;
            const y = (img.height - size) / 2;

            // Save context state
            this.ctx.save();

            // Apply transformations
            this.ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
            this.ctx.rotate((this.rotation * Math.PI) / 180);
            this.ctx.scale(this.flipH ? -1 : 1, this.flipV ? -1 : 1);
            this.ctx.translate(-this.canvas.width / 2, -this.canvas.height / 2);

            // Apply filter
            this.ctx.filter = this.getFilterCSS();

            // Draw image
            this.ctx.drawImage(
                img,
                x, y, size, size,
                0, 0, this.canvas.width, this.canvas.height
            );

            // Restore context state
            this.ctx.restore();
        }

        /**
         * Get CSS filter string
         */
        getFilterCSS() {
            switch(this.currentFilter) {
                case 'grayscale':
                    return 'grayscale(100%)';
                case 'sepia':
                    return 'sepia(100%)';
                case 'blur':
                    return 'blur(2px)';
                case 'brightness':
                    return 'brightness(1.2)';
                case 'contrast':
                    return 'contrast(1.3)';
                default:
                    return 'none';
            }
        }

        /**
         * Rotate image
         */
        rotate(degrees) {
            this.rotation = (this.rotation + degrees) % 360;
            this.drawImageOnCanvas(this.currentImage);
        }

        /**
         * Flip image
         */
        flip(direction) {
            if (direction === 'horizontal') {
                this.flipH = !this.flipH;
            } else {
                this.flipV = !this.flipV;
            }
            this.drawImageOnCanvas(this.currentImage);
        }

        /**
         * Apply filter
         */
        applyFilter(filterType) {
            this.currentFilter = filterType;
            this.drawImageOnCanvas(this.currentImage);
        }

        /**
         * Reset all transformations
         */
        reset() {
            this.rotation = 0;
            this.flipH = false;
            this.flipV = false;
            this.currentFilter = 'none';
            this.drawImageOnCanvas(this.originalImage);
        }

        /**
         * Export sticker as WebP (WhatsApp preferred format)
         */
        async exportAsWebP(quality = 0.8) {
            return new Promise((resolve, reject) => {
                // Try WebP format first
                this.canvas.toBlob((blob) => {
                    if (blob) {
                        // Check if file size is acceptable
                        if (blob.size > this.MAX_FILE_SIZE) {
                            // Try again with lower quality
                            this.canvas.toBlob((newBlob) => {
                                if (newBlob && newBlob.size <= this.MAX_FILE_SIZE) {
                                    resolve(newBlob);
                                } else {
                                    reject(new Error('Unable to compress image to acceptable size'));
                                }
                            }, 'image/webp', quality * 0.7);
                        } else {
                            resolve(blob);
                        }
                    } else {
                        reject(new Error('Failed to export image'));
                    }
                }, 'image/webp', quality);
            });
        }

        /**
         * Export sticker as PNG (fallback)
         */
        async exportAsPNG() {
            return new Promise((resolve, reject) => {
                this.canvas.toBlob((blob) => {
                    if (blob) {
                        if (blob.size > this.MAX_FILE_SIZE) {
                            reject(new Error('Image size exceeds limit'));
                        } else {
                            resolve(blob);
                        }
                    } else {
                        reject(new Error('Failed to export image'));
                    }
                }, 'image/png');
            });
        }

        /**
         * Get data URL for preview
         */
        getDataURL() {
            return this.canvas.toDataURL('image/png');
        }

        /**
         * Convert blob to base64
         */
        async blobToBase64(blob) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
        }

        /**
         * Get image info
         */
        getImageInfo() {
            if (!this.originalImage) return null;

            return {
                width: this.originalImage.width,
                height: this.originalImage.height,
                size: this.canvas.toDataURL().length,
                format: 'WebP/PNG'
            };
        }
    }

    // Export to global scope
    window.StickerMaker = StickerMaker;

    // Sticker Manager Class
    class StickerManager {
        constructor() {
            this.stickerMaker = null;
        }

        /**
         * Initialize sticker maker
         */
        init(canvasElement) {
            this.stickerMaker = new StickerMaker();
            this.stickerMaker.initCanvas(canvasElement);
            return this.stickerMaker;
        }

        /**
         * Send sticker to WhatsApp
         */
        async sendSticker(blob, chat) {
            try {
                if (!window.WUPE || !window.WUPE.chat) {
                    throw new Error('WhatsApp Web API not available');
                }

                // Convert blob to base64
                const base64 = await this.blobToBase64(blob);

                // Send sticker
                const result = await window.WUPE.chat.sendSticker(chat, base64);
                
                return {
                    success: true,
                    result: result
                };
            } catch (error) {
                console.error('Failed to send sticker:', error);
                return {
                    success: false,
                    error: error.message
                };
            }
        }

        /**
         * Download sticker
         */
        downloadSticker(blob, filename = 'sticker.webp') {
            try {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                return true;
            } catch (error) {
                console.error('Failed to download sticker:', error);
                return false;
            }
        }

        /**
         * Helper: blob to base64
         */
        async blobToBase64(blob) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
        }
    }

    // Export to global scope
    window.StickerManager = StickerManager;


})();

