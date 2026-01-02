/**
 * Post Status UI Adapter
 * UI适配器 - 让现有UI组件兼容WA-JS API
 * 
 * @description 这个适配器确保现有的UI组件可以无缝使用WA-JS或WUPE API
 */

(function() {
    'use strict';

    /**
     * UI适配器类
     */
    class PostStatusUIAdapter {
        constructor() {
            this.apiType = this.detectAPI();
            this.core = null;
        }

        /**
         * 检测可用的API
         */
        detectAPI() {
            if (typeof WPP !== 'undefined' && WPP.status) {
                console.log('[UIAdapter] Detected WA-JS API');
                return 'WAJS';
            } else if (typeof WUPE !== 'undefined' && WUPE.status) {
                console.log('[UIAdapter] Detected WUPE API');
                return 'WUPE';
            } else {
                console.warn('[UIAdapter] No WhatsApp API detected');
                return 'NONE';
            }
        }

        /**
         * 初始化适配器
         */
        init() {
            // 获取核心实例
            if (this.apiType === 'WAJS') {
                this.core = window.postStatusCoreWAJS || window.postStatusCore;
            } else if (this.apiType === 'WUPE') {
                this.core = window.postStatusCore;
            }

            if (!this.core) {
                throw new Error('Post Status Core not found');
            }

            console.log('[UIAdapter] Initialized with API:', this.apiType);
        }

        /**
         * 发送文本状态（统一接口）
         * @param {Object} options
         * @param {string} options.text - 文本内容
         * @param {string|Object} options.color - 颜色（hex字符串或RGB对象）
         * @param {number} options.font - 字体样式
         */
        async sendTextStatus(options) {
            if (!this.core) {
                throw new Error('Adapter not initialized');
            }

            // 标准化选项格式
            const normalizedOptions = this.normalizeTextOptions(options);

            // 调用核心API
            return await this.core.sendTextStatus(normalizedOptions);
        }

        /**
         * 发送媒体状态（统一接口）
         * @param {Array<File>} files - 文件数组
         * @param {Object} options - 选项
         */
        async sendMediaStatus(files, options = {}) {
            if (!this.core) {
                throw new Error('Adapter not initialized');
            }

            // 标准化选项格式
            const normalizedOptions = this.normalizeMediaOptions(options);

            // 调用核心API
            return await this.core.sendMediaStatus(files, normalizedOptions);
        }

        /**
         * 标准化文本选项
         */
        normalizeTextOptions(options) {
            const normalized = { ...options };

            // 颜色处理
            if (options.color) {
                if (typeof options.color === 'string') {
                    // hex字符串格式
                    if (this.apiType === 'WUPE') {
                        // WUPE需要RGB对象
                        normalized.color = this.hexToRgb(options.color);
                    }
                    // WA-JS直接使用hex字符串，不需要转换
                } else if (typeof options.color === 'object') {
                    // RGB对象格式
                    if (this.apiType === 'WAJS') {
                        // WA-JS需要hex字符串
                        normalized.color = this.rgbToHex(options.color);
                    }
                    // WUPE直接使用RGB对象，不需要转换
                }
            }

            return normalized;
        }

        /**
         * 标准化媒体选项
         */
        normalizeMediaOptions(options) {
            // 媒体选项格式两个API基本一致
            return { ...options };
        }

        /**
         * RGB转Hex
         */
        rgbToHex(rgb) {
            const { r, g, b } = rgb;
            return '#' + 
                r.toString(16).padStart(2, '0') + 
                g.toString(16).padStart(2, '0') + 
                b.toString(16).padStart(2, '0');
        }

        /**
         * Hex转RGB
         */
        hexToRgb(hex) {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? {
                r: parseInt(result[1], 16),
                g: parseInt(result[2], 16),
                b: parseInt(result[3], 16)
            } : { r: 0, g: 0, b: 0 };
        }

        /**
         * 获取API信息
         */
        getAPIInfo() {
            return {
                type: this.apiType,
                available: this.apiType !== 'NONE',
                core: !!this.core,
                version: this.apiType === 'WAJS' ? 
                    (WPP.version || 'unknown') : 
                    (WUPE._mode || 'unknown')
            };
        }

        /**
         * 检查功能支持
         */
        supports(feature) {
            switch (feature) {
                case 'textStatus':
                    return this.apiType === 'WAJS' || this.apiType === 'WUPE';
                case 'imageStatus':
                    return this.apiType === 'WAJS' || this.apiType === 'WUPE';
                case 'videoStatus':
                    return this.apiType === 'WAJS' || this.apiType === 'WUPE';
                case 'audioStatus':
                    // 音频状态目前都不完全支持
                    return false;
                default:
                    return false;
            }
        }
    }

    /**
     * 创建全局实例
     */
    if (typeof window !== 'undefined') {
        window.PostStatusUIAdapter = PostStatusUIAdapter;
        window.postStatusUIAdapter = new PostStatusUIAdapter();
        
        console.log('✅ Post Status UI Adapter loaded');
    }

})();

