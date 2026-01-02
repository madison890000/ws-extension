/**
 * 07-multimedia - 多媒体处理模块
 * 模块入口
 */

(function(window) {
    'use strict';

    const MODULE_VERSION = '1.0.0';
    const MODULE_NAME = '07-multimedia';

    /**
     * 多媒体处理模块主类
     */
    window.Multimedia = {
        version: MODULE_VERSION,
        name: MODULE_NAME,
        initialized: false,

        /**
         * 初始化模块
         */
        init: function() {
            if (this.initialized) {
                console.warn(`[${MODULE_NAME}] Already initialized`);
                return;
            }

            try {
                console.log(`[${MODULE_NAME}] Initializing version ${MODULE_VERSION}...`);

                // 检查依赖
                if (!this.checkDependencies()) {
                    console.error(`[${MODULE_NAME}] Missing dependencies`);
                    return false;
                }

                // 初始化核心模块
                if (typeof MultimediaCore !== 'undefined') {
                    // Core已经自动初始化
                    console.log(`[${MODULE_NAME}] Core ready`);
                }

                this.initialized = true;

                // 注册到全局模块列表
                if (window.WupeModules) {
                    window.WupeModules.register(MODULE_NAME);
                }

                console.log(`[${MODULE_NAME}] ✅ Initialized successfully`);
                return true;

            } catch (error) {
                console.error(`[${MODULE_NAME}] Initialization error:`, error);
                
                if (window.WupeModules) {
                    window.WupeModules.registerError(MODULE_NAME, error);
                }
                
                return false;
            }
        },

        /**
         * 检查依赖项
         * @returns {boolean} 是否满足所有依赖
         */
        checkDependencies: function() {
            const required = [
                { name: 'WupeUtils', obj: window.WupeUtils }
            ];

            const optional = [
                { name: 'Compressor', obj: window.Compressor },
                { name: 'Dropzone', obj: window.Dropzone }
            ];

            let allRequired = true;

            // 检查必需依赖
            required.forEach(dep => {
                if (!dep.obj) {
                    console.error(`[${MODULE_NAME}] Missing required dependency: ${dep.name}`);
                    allRequired = false;
                }
            });

            // 检查可选依赖（只警告）
            optional.forEach(dep => {
                if (!dep.obj) {
                    console.warn(`[${MODULE_NAME}] Missing optional dependency: ${dep.name} (some features may be limited)`);
                }
            });

            return allRequired;
        },

        /**
         * 验证文件
         * @param {File} file - 文件对象
         * @returns {Object} 验证结果
         */
        validateFile: function(file) {
            if (typeof MultimediaCore !== 'undefined') {
                return MultimediaCore.validateFile(file);
            }
            return { valid: false, error: 'Core module not loaded' };
        },

        /**
         * 压缩图片
         * @param {File} file - 图片文件
         * @param {Object} options - 压缩选项
         * @returns {Promise<File>} 压缩后的文件
         */
        compressImage: async function(file, options) {
            if (typeof MultimediaCore !== 'undefined') {
                return await MultimediaCore.compressImage(file, options);
            }
            return file;
        },

        /**
         * 文件转Base64
         * @param {File} file - 文件对象
         * @returns {Promise<string>} Base64字符串
         */
        fileToBase64: function(file) {
            if (typeof MultimediaCore !== 'undefined') {
                return MultimediaCore.fileToBase64(file);
            }
            return Promise.reject('Core module not loaded');
        },

        /**
         * Base64转Blob
         * @param {string} base64 - Base64字符串
         * @param {string} mimeType - MIME类型
         * @returns {Blob} Blob对象
         */
        base64ToBlob: function(base64, mimeType) {
            if (typeof MultimediaCore !== 'undefined') {
                return MultimediaCore.base64ToBlob(base64, mimeType);
            }
            return null;
        },

        /**
         * 生成缩略图
         * @param {File} file - 文件对象
         * @param {number} maxSize - 最大尺寸
         * @returns {Promise<string>} 缩略图Base64
         */
        generateThumbnail: async function(file, maxSize) {
            if (typeof MultimediaCore !== 'undefined') {
                return await MultimediaCore.generateThumbnail(file, maxSize);
            }
            return null;
        },

        /**
         * 格式化文件大小
         * @param {number} bytes - 字节数
         * @returns {string} 格式化后的大小
         */
        formatFileSize: function(bytes) {
            if (typeof MultimediaCore !== 'undefined') {
                return MultimediaCore.formatFileSize(bytes);
            }
            return bytes + ' bytes';
        },

        /**
         * 获取文件信息
         * @param {File} file - 文件对象
         * @returns {Object} 文件信息
         */
        getFileInfo: function(file) {
            if (typeof MultimediaCore !== 'undefined') {
                return MultimediaCore.getFileInfo(file);
            }
            return null;
        },

        /**
         * 获取模块状态
         * @returns {Object} 状态信息
         */
        getStatus: function() {
            return {
                version: this.version,
                initialized: this.initialized,
                compressorAvailable: typeof Compressor !== 'undefined',
                dropzoneAvailable: typeof Dropzone !== 'undefined'
            };
        }
    };

    // 自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            Multimedia.init();
        });
    } else {
        setTimeout(() => {
            Multimedia.init();
        }, 100);
    }


})(window);

