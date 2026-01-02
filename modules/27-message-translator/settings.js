/**
 * Message Translator - Settings UI
 * 翻译设置界面
 */

(function() {
    'use strict';

    class TranslatorSettings {
        constructor() {
            this.translator = window.MessageTranslator;
        }

        /**
         * 显示设置界面
         */
        show() {
            const html = this.buildSettingsHTML();

            const modal = alertify.confirm(html)
                .set('title', '<i class="mdi mdi-translate mr-1"></i> 翻译设置')
                .set('resizable', true)
                .set('transition', 'fade')
                .resizeTo('600', '500')
                .set({
                    labels: {
                        ok: '保存',
                        cancel: '取消'
                    },
                    onok: () => {
                        this.saveSettings();
                        toastr.success('设置已保存');
                    }
                });

            // 初始化设置UI
            setTimeout(() => this.initializeUI(), 100);
        }

        /**
         * 构建设置HTML
         * @returns {string} HTML字符串
         */
        buildSettingsHTML() {
            const languages = {
                'auto': '自动检测',
                'zh-CN': '简体中文',
                'zh-TW': '繁體中文',
                'en': 'English',
                'ja': '日本語',
                'ko': '한국어',
                'es': 'Español',
                'fr': 'Français',
                'de': 'Deutsch',
                'ru': 'Русский',
                'ar': 'العربية',
                'pt': 'Português',
                'it': 'Italiano',
                'th': 'ภาษาไทย',
                'vi': 'Tiếng Việt'
            };

            return `
                <div class="translator-settings">
                    <div class="card bg-primary mini-stat position-relative mb-3">
                        <div class="card-body">
                            <div class="mini-stat-desc">
                                <div class="text-white">
                                    <span class="ml-2">自动翻译消息到您选择的语言</span>
                                </div>
                                <div class="mini-stat-icon">
                                    <i class="mdi mdi-translate display-2"></i>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-body">
                            <h5 class="header-title mb-3">翻译引擎</h5>
                            
                            <div class="form-group">
                                <label>选择翻译API</label>
                                <select class="form-control" id="translator-api">
                                    <option value="google" ${this.translator.currentApi === 'google' ? 'selected' : ''}>
                                        Google Translate (免费)
                                    </option>
                                    <option value="deepl" ${this.translator.currentApi === 'deepl' ? 'selected' : ''}>
                                        DeepL (需要API密钥)
                                    </option>
                                    <option value="microsoft" ${this.translator.currentApi === 'microsoft' ? 'selected' : ''}>
                                        Microsoft Translator (需要API密钥)
                                    </option>
                                </select>
                            </div>

                            <div class="form-group">
                                <label>目标语言</label>
                                <select class="form-control" id="target-language">
                                    ${Object.entries(languages).map(([code, name]) => `
                                        <option value="${code}" ${this.translator.targetLanguage === code ? 'selected' : ''}>
                                            ${name}
                                        </option>
                                    `).join('')}
                                </select>
                                <small class="form-text text-muted">消息将被翻译成这种语言</small>
                            </div>

                            <div class="form-group">
                                <label>源语言</label>
                                <select class="form-control" id="source-language">
                                    ${Object.entries(languages).map(([code, name]) => `
                                        <option value="${code}" ${this.translator.sourceLanguage === code ? 'selected' : ''}>
                                            ${name}
                                        </option>
                                    `).join('')}
                                </select>
                                <small class="form-text text-muted">建议使用"自动检测"</small>
                            </div>
                        </div>
                    </div>

                    <div class="card mt-3" id="api-key-section" style="display: none;">
                        <div class="card-body">
                            <h5 class="header-title mb-3">API 配置</h5>
                            
                            <div class="form-group" id="deepl-key-group" style="display: none;">
                                <label>DeepL API 密钥</label>
                                <input type="password" class="form-control" id="deepl-api-key" 
                                       placeholder="输入DeepL API密钥"
                                       value="${localStorage.getItem('deepl_api_key') || ''}">
                                <small class="form-text text-muted">
                                    <a href="https://www.deepl.com/pro-api" target="_blank">获取DeepL API密钥</a>
                                </small>
                            </div>

                            <div class="form-group" id="microsoft-key-group" style="display: none;">
                                <label>Microsoft Translator 密钥</label>
                                <input type="password" class="form-control" id="microsoft-api-key" 
                                       placeholder="输入Microsoft Translator密钥"
                                       value="${localStorage.getItem('microsoft_translator_key') || ''}">
                                <small class="form-text text-muted">
                                    <a href="https://azure.microsoft.com/services/cognitive-services/translator/" target="_blank">
                                        获取Microsoft Translator密钥
                                    </a>
                                </small>
                            </div>
                        </div>
                    </div>

                    <div class="card mt-3">
                        <div class="card-body">
                            <h5 class="header-title mb-3">其他选项</h5>
                            
                            <div class="custom-control custom-switch mb-3">
                                <input type="checkbox" class="custom-control-input" id="auto-detect-lang"
                                       ${this.translator.sourceLanguage === 'auto' ? 'checked' : ''}>
                                <label class="custom-control-label" for="auto-detect-lang">
                                    自动检测源语言
                                </label>
                            </div>

                            <div class="custom-control custom-switch mb-3">
                                <input type="checkbox" class="custom-control-input" id="show-translate-button"
                                       ${localStorage.getItem('showTranslateButton') !== 'false' ? 'checked' : ''}>
                                <label class="custom-control-label" for="show-translate-button">
                                    显示翻译按钮
                                </label>
                            </div>

                            <button class="btn btn-outline-secondary btn-sm" onclick="window.MessageTranslator.clearCache()">
                                <i class="mdi mdi-delete-sweep"></i> 清除翻译缓存
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * 初始化UI
         */
        initializeUI() {
            // API选择变化
            $('#translator-api').on('change', (e) => {
                const api = e.target.value;
                this.updateApiKeySection(api);
            });

            // 触发初始API配置显示
            this.updateApiKeySection($('#translator-api').val());

            // 自动检测语言切换
            $('#auto-detect-lang').on('change', (e) => {
                if (e.target.checked) {
                    $('#source-language').val('auto').prop('disabled', true);
                } else {
                    $('#source-language').prop('disabled', false);
                }
            });
        }

        /**
         * 更新API密钥输入区域
         * @param {string} api - API名称
         */
        updateApiKeySection(api) {
            const section = $('#api-key-section');
            const deeplGroup = $('#deepl-key-group');
            const microsoftGroup = $('#microsoft-key-group');

            // 隐藏所有
            deeplGroup.hide();
            microsoftGroup.hide();

            // 根据选择显示对应的输入框
            if (api === 'deepl') {
                section.show();
                deeplGroup.show();
            } else if (api === 'microsoft') {
                section.show();
                microsoftGroup.show();
            } else {
                section.hide();
            }
        }

        /**
         * 保存设置
         */
        saveSettings() {
            // 保存API选择
            const api = $('#translator-api').val();
            this.translator.setApi(api);

            // 保存语言设置
            const targetLang = $('#target-language').val();
            this.translator.setTargetLanguage(targetLang);

            const sourceLang = $('#auto-detect-lang').is(':checked') ? 'auto' : $('#source-language').val();
            this.translator.sourceLanguage = sourceLang;

            // 保存API密钥
            if (api === 'deepl') {
                const deeplKey = $('#deepl-api-key').val();
                if (deeplKey) {
                    localStorage.setItem('deepl_api_key', deeplKey);
                }
            } else if (api === 'microsoft') {
                const microsoftKey = $('#microsoft-api-key').val();
                if (microsoftKey) {
                    localStorage.setItem('microsoft_translator_key', microsoftKey);
                }
            }

            // 保存其他选项
            const showButton = $('#show-translate-button').is(':checked');
            localStorage.setItem('showTranslateButton', showButton);

            // 保存配置
            this.translator.saveConfig();
        }
    }

    // 导出到全局
    window.TranslatorSettings = new TranslatorSettings();

    // 添加全局快捷方法
    window.showTranslatorSettings = function() {
        window.TranslatorSettings.show();
    };

    console.log('[TranslatorSettings] 📦 Settings module loaded');
})();
