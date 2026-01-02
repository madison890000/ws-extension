/**
 * 07-multimedia - 多媒体处理模块  
 * 核心业务逻辑
 */

(function(window) {
    'use strict';

    window.MultimediaCore = {
        // 文件大小限制（字节）
        MAX_FILE_SIZE: {
            image: 16 * 1024 * 1024,    // 16MB
            video: 16 * 1024 * 1024,    // 16MB
            audio: 16 * 1024 * 1024,    // 16MB
            document: 100 * 1024 * 1024 // 100MB
        },

        // 支持的文件类型
        SUPPORTED_TYPES: {
            image: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
            video: ['video/mp4', 'video/3gpp', 'video/quicktime', 'video/x-msvideo'],
            audio: ['audio/ogg', 'audio/mpeg', 'audio/mp4', 'audio/amr', 'audio/wav'],
            document: [
                'application/pdf',
                'application/msword',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'application/vnd.ms-excel',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            ]
        },

        /**
         * 初始化模块
         */
        init: function() {
        },

        /**
         * 验证文件
         * @param {File} file - 文件对象
         * @returns {Object} 验证结果
         */
        validateFile: function(file) {
            const result = {
                valid: true,
                error: null,
                fileType: null
            };

            if (!file) {
                result.valid = false;
                result.error = 'No file provided';
                return result;
            }

            // 检测文件类型
            const fileType = this.detectFileType(file);
            result.fileType = fileType;

            if (!fileType) {
                result.valid = false;
                result.error = getMultimediaText('unsupportedFileType');
                return result;
            }

            // 检查文件大小
            const maxSize = this.MAX_FILE_SIZE[fileType];
            if (file.size > maxSize) {
                result.valid = false;
                result.error = `${getMultimediaText('fileTooBig')} (Max: ${this.formatFileSize(maxSize)})`;
                return result;
            }

            return result;
        },

        /**
         * 检测文件类型
         * @param {File} file - 文件对象
         * @returns {string|null} 文件类型
         */
        detectFileType: function(file) {
            const mimeType = file.type;

            for (let [type, mimeTypes] of Object.entries(this.SUPPORTED_TYPES)) {
                if (mimeTypes.includes(mimeType)) {
                    return type;
                }
            }

            return null;
        },

        /**
         * 压缩图片
         * @param {File} file - 图片文件
         * @param {Object} options - 压缩选项
         * @returns {Promise<File>} 压缩后的文件
         */
        compressImage: async function(file, options = {}) {
            const defaultOptions = {
                quality: 0.7,
                maxWidth: 1920,
                maxHeight: 1920
            };

            const config = { ...defaultOptions, ...options };

            try {
                // 检查Compressor.js是否可用
                if (typeof Compressor === 'undefined') {
                    console.warn('[Multimedia] Compressor.js not available, returning original file');
                    return file;
                }

                return new Promise((resolve, reject) => {
                    new Compressor(file, {
                        quality: config.quality,
                        maxWidth: config.maxWidth,
                        maxHeight: config.maxHeight,
                        success(result) {
                            console.log('[Multimedia] Image compressed:', {
                                original: file.size,
                                compressed: result.size,
                                reduction: ((1 - result.size / file.size) * 100).toFixed(2) + '%'
                            });
                            resolve(result);
                        },
                        error(err) {
                            console.error('[Multimedia] Compression error:', err);
                            reject(err);
                        }
                    });
                });
            } catch (error) {
                console.error('[Multimedia] Compress image error:', error);
                return file; // 返回原文件作为降级方案
            }
        },

        /**
         * 读取文件为Base64
         * @param {File} file - 文件对象
         * @returns {Promise<string>} Base64字符串
         */
        fileToBase64: function(file) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                
                reader.onload = () => {
                    resolve(reader.result);
                };
                
                reader.onerror = (error) => {
                    console.error('[Multimedia] FileReader error:', error);
                    reject(error);
                };
                
                reader.readAsDataURL(file);
            });
        },

        /**
         * Base64转Blob
         * @param {string} base64 - Base64字符串
         * @param {string} mimeType - MIME类型
         * @returns {Blob} Blob对象
         */
        base64ToBlob: function(base64, mimeType) {
            try {
                // 移除data URL前缀
                const base64Data = base64.split(',')[1] || base64;
                const byteCharacters = atob(base64Data);
                const byteArrays = [];

                for (let offset = 0; offset < byteCharacters.length; offset += 512) {
                    const slice = byteCharacters.slice(offset, offset + 512);
                    const byteNumbers = new Array(slice.length);
                    
                    for (let i = 0; i < slice.length; i++) {
                        byteNumbers[i] = slice.charCodeAt(i);
                    }
                    
                    const byteArray = new Uint8Array(byteNumbers);
                    byteArrays.push(byteArray);
                }

                return new Blob(byteArrays, { type: mimeType });
            } catch (error) {
                console.error('[Multimedia] Base64 to Blob error:', error);
                return null;
            }
        },

        /**
         * 生成缩略图
         * @param {File} file - 图片或视频文件
         * @param {number} maxSize - 最大尺寸
         * @returns {Promise<string>} 缩略图Base64
         */
        generateThumbnail: async function(file, maxSize = 200) {
            try {
                const fileType = this.detectFileType(file);

                if (fileType === 'image') {
                    return await this.generateImageThumbnail(file, maxSize);
                } else if (fileType === 'video') {
                    return await this.generateVideoThumbnail(file, maxSize);
                }

                return null;
            } catch (error) {
                console.error('[Multimedia] Generate thumbnail error:', error);
                return null;
            }
        },

        /**
         * 生成图片缩略图
         * @param {File} file - 图片文件
         * @param {number} maxSize - 最大尺寸
         * @returns {Promise<string>} 缩略图Base64
         */
        generateImageThumbnail: function(file, maxSize) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                
                reader.onload = (e) => {
                    const img = new Image();
                    
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        let width = img.width;
                        let height = img.height;

                        // 计算缩放比例
                        if (width > height) {
                            if (width > maxSize) {
                                height = height * (maxSize / width);
                                width = maxSize;
                            }
                        } else {
                            if (height > maxSize) {
                                width = width * (maxSize / height);
                                height = maxSize;
                            }
                        }

                        canvas.width = width;
                        canvas.height = height;

                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, width, height);

                        resolve(canvas.toDataURL('image/jpeg', 0.7));
                    };

                    img.onerror = reject;
                    img.src = e.target.result;
                };

                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
        },

        /**
         * 生成视频缩略图
         * @param {File} file - 视频文件
         * @param {number} maxSize - 最大尺寸
         * @returns {Promise<string>} 缩略图Base64
         */
        generateVideoThumbnail: function(file, maxSize) {
            return new Promise((resolve, reject) => {
                const video = document.createElement('video');
                video.preload = 'metadata';
                video.muted = true;

                video.onloadeddata = () => {
                    // 跳到1秒位置
                    video.currentTime = Math.min(1, video.duration / 2);
                };

                video.onseeked = () => {
                    const canvas = document.createElement('canvas');
                    let width = video.videoWidth;
                    let height = video.videoHeight;

                    // 计算缩放比例
                    if (width > height) {
                        if (width > maxSize) {
                            height = height * (maxSize / width);
                            width = maxSize;
                        }
                    } else {
                        if (height > maxSize) {
                            width = width * (maxSize / height);
                            height = maxSize;
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;

                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(video, 0, 0, width, height);

                    resolve(canvas.toDataURL('image/jpeg', 0.7));
                };

                video.onerror = reject;

                // 创建Object URL
                const url = URL.createObjectURL(file);
                video.src = url;
            });
        },

        /**
         * 格式化文件大小
         * @param {number} bytes - 字节数
         * @returns {string} 格式化后的大小
         */
        formatFileSize: function(bytes) {
            if (bytes === 0) return '0 Bytes';

            const k = 1024;
            const sizes = ['Bytes', 'KB', 'MB', 'GB'];
            const i = Math.floor(Math.log(bytes) / Math.log(k));

            return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
        },

        /**
         * 获取文件信息
         * @param {File} file - 文件对象
         * @returns {Object} 文件信息
         */
        getFileInfo: function(file) {
            return {
                name: file.name,
                size: file.size,
                sizeFormatted: this.formatFileSize(file.size),
                type: file.type,
                fileType: this.detectFileType(file),
                lastModified: file.lastModified,
                lastModifiedDate: new Date(file.lastModified)
            };
        }
    };

    // 初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            MultimediaCore.init();
        });
    } else {
        MultimediaCore.init();
    }


})(window);

