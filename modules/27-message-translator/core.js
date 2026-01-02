/**
 * Message Translator - Core Module
 * 消息翻译核心模块
 */

(function() {
    'use strict';

    class MessageTranslator {
        constructor() {
            this.translationCache = new Map();
            this.supportedApis = {
                'google': 'Google Translate',
                'deepl': 'DeepL',
                'microsoft': 'Microsoft Translator',
                'youdao': 'Youdao Translate'
            };
            this.currentApi = 'google';
            this.targetLanguage = 'zh-CN'; // 默认翻译为中文
            this.sourceLanguage = 'auto'; // 自动检测
        }

        /**
         * 初始化翻译器
         */
        async init() {
            console.log('[MessageTranslator] 🌐 Initializing message translator...');
            
            // 加载配置
            await this.loadConfig();
            
            console.log('[MessageTranslator] ✅ Translator initialized');
        }

        /**
         * 翻译文本
         * @param {string} text - 要翻译的文本
         * @param {string} targetLang - 目标语言
         * @param {string} sourceLang - 源语言
         * @returns {Promise<string>} 翻译结果
         */
        async translateText(text, targetLang = null, sourceLang = null) {
            if (!text || text.trim() === '') {
                return text;
            }

            targetLang = targetLang || this.targetLanguage;
            sourceLang = sourceLang || this.sourceLanguage;

            // 检查缓存
            const cacheKey = `${sourceLang}:${targetLang}:${text}`;
            if (this.translationCache.has(cacheKey)) {
                console.log('[MessageTranslator] 📦 Using cached translation');
                return this.translationCache.get(cacheKey);
            }

            console.log('[MessageTranslator] 🔄 Translating:', text.substring(0, 50) + '...');

            try {
                let translation;
                
                switch (this.currentApi) {
                    case 'google':
                        translation = await this.translateWithGoogle(text, targetLang, sourceLang);
                        break;
                    case 'deepl':
                        translation = await this.translateWithDeepL(text, targetLang, sourceLang);
                        break;
                    case 'microsoft':
                        translation = await this.translateWithMicrosoft(text, targetLang, sourceLang);
                        break;
                    case 'youdao':
                        translation = await this.translateWithYoudao(text, targetLang, sourceLang);
                        break;
                    default:
                        translation = await this.translateWithGoogle(text, targetLang, sourceLang);
                }

                // 存入缓存
                this.translationCache.set(cacheKey, translation);
                
                // 限制缓存大小
                if (this.translationCache.size > 100) {
                    const firstKey = this.translationCache.keys().next().value;
                    this.translationCache.delete(firstKey);
                }

                console.log('[MessageTranslator] ✅ Translation completed');
                return translation;

            } catch (error) {
                console.error('[MessageTranslator] ❌ Translation failed:', error);
                throw error;
            }
        }

        /**
         * 使用Google Translate翻译
         * @param {string} text - 文本
         * @param {string} targetLang - 目标语言
         * @param {string} sourceLang - 源语言
         * @returns {Promise<string>} 翻译结果
         */
        async translateWithGoogle(text, targetLang, sourceLang) {
            const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
            
            try {
                const response = await fetch(url);
                const data = await response.json();
                
                // 提取翻译结果
                let translation = '';
                if (data && data[0]) {
                    data[0].forEach(item => {
                        if (item[0]) {
                            translation += item[0];
                        }
                    });
                }
                
                return translation || text;
                
            } catch (error) {
                console.error('[MessageTranslator] Google Translate error:', error);
                throw new Error('Google Translate API failed');
            }
        }

        /**
         * 使用DeepL翻译（需要API密钥）
         * @param {string} text - 文本
         * @param {string} targetLang - 目标语言
         * @param {string} sourceLang - 源语言
         * @returns {Promise<string>} 翻译结果
         */
        async translateWithDeepL(text, targetLang, sourceLang) {
            const apiKey = localStorage.getItem('deepl_api_key');
            
            if (!apiKey) {
                throw new Error('DeepL API key not configured');
            }

            const url = 'https://api-free.deepl.com/v2/translate';
            
            try {
                const response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Authorization': `DeepL-Auth-Key ${apiKey}`,
                        'Content-Type': 'application/x-www-form-urlencoded'
                    },
                    body: new URLSearchParams({
                        text: text,
                        target_lang: targetLang.toUpperCase(),
                        source_lang: sourceLang === 'auto' ? '' : sourceLang.toUpperCase()
                    })
                });

                const data = await response.json();
                
                if (data.translations && data.translations[0]) {
                    return data.translations[0].text;
                }
                
                throw new Error('Invalid DeepL response');
                
            } catch (error) {
                console.error('[MessageTranslator] DeepL error:', error);
                throw new Error('DeepL API failed');
            }
        }

        /**
         * 使用Microsoft Translator翻译（需要API密钥）
         * @param {string} text - 文本
         * @param {string} targetLang - 目标语言
         * @param {string} sourceLang - 源语言
         * @returns {Promise<string>} 翻译结果
         */
        async translateWithMicrosoft(text, targetLang, sourceLang) {
            const apiKey = localStorage.getItem('microsoft_translator_key');
            
            if (!apiKey) {
                throw new Error('Microsoft Translator API key not configured');
            }

            const endpoint = 'https://api.cognitive.microsofttranslator.com/translate?api-version=3.0';
            const url = sourceLang === 'auto' 
                ? `${endpoint}&to=${targetLang}`
                : `${endpoint}&from=${sourceLang}&to=${targetLang}`;
            
            try {
                const response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Ocp-Apim-Subscription-Key': apiKey,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify([{ text: text }])
                });

                const data = await response.json();
                
                if (data && data[0] && data[0].translations && data[0].translations[0]) {
                    return data[0].translations[0].text;
                }
                
                throw new Error('Invalid Microsoft Translator response');
                
            } catch (error) {
                console.error('[MessageTranslator] Microsoft Translator error:', error);
                throw new Error('Microsoft Translator API failed');
            }
        }

        /**
         * 使用有道翻译
         * @param {string} text - 文本
         * @param {string} targetLang - 目标语言
         * @param {string} sourceLang - 源语言
         * @returns {Promise<string>} 翻译结果
         */
        async translateWithYoudao(text, targetLang, sourceLang) {
            // 有道翻译API需要appKey和appSecret
            const appKey = localStorage.getItem('youdao_app_key');
            const appSecret = localStorage.getItem('youdao_app_secret');
            
            if (!appKey || !appSecret) {
                throw new Error('Youdao API credentials not configured');
            }

            // 有道翻译实现略
            throw new Error('Youdao Translate not implemented yet');
        }

        /**
         * 检测文本语言
         * @param {string} text - 文本
         * @returns {Promise<string>} 语言代码
         */
        async detectLanguage(text) {
            try {
                const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(text)}`;
                const response = await fetch(url);
                const data = await response.json();
                
                // Google Translate返回的数据中包含检测到的语言
                if (data && data[2]) {
                    return data[2];
                }
                
                return 'auto';
                
            } catch (error) {
                console.error('[MessageTranslator] Language detection error:', error);
                return 'auto';
            }
        }

        /**
         * 设置翻译API
         * @param {string} api - API名称
         */
        setApi(api) {
            if (this.supportedApis[api]) {
                this.currentApi = api;
                this.saveConfig();
                console.log(`[MessageTranslator] API changed to: ${api}`);
            }
        }

        /**
         * 设置目标语言
         * @param {string} lang - 语言代码
         */
        setTargetLanguage(lang) {
            this.targetLanguage = lang;
            this.saveConfig();
            console.log(`[MessageTranslator] Target language changed to: ${lang}`);
        }

        /**
         * 保存配置
         */
        saveConfig() {
            const config = {
                api: this.currentApi,
                targetLanguage: this.targetLanguage,
                sourceLanguage: this.sourceLanguage
            };
            localStorage.setItem('messageTranslatorConfig', JSON.stringify(config));
        }

        /**
         * 加载配置
         */
        async loadConfig() {
            try {
                const saved = localStorage.getItem('messageTranslatorConfig');
                if (saved) {
                    const config = JSON.parse(saved);
                    this.currentApi = config.api || 'google';
                    this.targetLanguage = config.targetLanguage || 'zh-CN';
                    this.sourceLanguage = config.sourceLanguage || 'auto';
                }
            } catch (error) {
                console.error('[MessageTranslator] Failed to load config:', error);
            }
        }

        /**
         * 清除翻译缓存
         */
        clearCache() {
            this.translationCache.clear();
            console.log('[MessageTranslator] Cache cleared');
        }
    }

    // 导出到全局
    window.MessageTranslator = new MessageTranslator();
    
    console.log('[MessageTranslator] 📦 Core module loaded');
})();
