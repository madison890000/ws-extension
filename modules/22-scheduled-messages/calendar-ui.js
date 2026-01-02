/**
 * Calendar UI Integration - Flatpickr日历界面集成
 * 使用Flatpickr提供更好的日期时间选择体验
 */

(function() {
    'use strict';

    class CalendarUI {
        constructor() {
            this.flatpickrInstance = null;
            this.initialized = false;
        }

        /**
         * 初始化Flatpickr日历
         * @param {string} selector - 输入框选择器
         * @param {Object} options - Flatpickr选项
         * @returns {Object} Flatpickr实例
         */
        initDateTimePicker(selector, options = {}) {
            if (typeof flatpickr === 'undefined') {
                console.error('[CalendarUI] Flatpickr library not loaded');
                return null;
            }

            const defaultOptions = {
                enableTime: true,
                dateFormat: 'Y-m-d H:i',
                time_24hr: true,
                minuteIncrement: 1,
                minDate: 'today',
                defaultDate: null,
                locale: this.getLocale(),
                // 主题
                theme: this.getTheme(),
                // 快捷选择
                plugins: [
                    this.getShortcutsPlugin()
                ],
                // 回调
                onChange: options.onChange || null,
                onOpen: options.onOpen || null,
                onClose: options.onClose || null
            };

            const finalOptions = { ...defaultOptions, ...options };

            try {
                this.flatpickrInstance = flatpickr(selector, finalOptions);
                console.log('[CalendarUI] ✅ Flatpickr initialized');
                return this.flatpickrInstance;
            } catch (error) {
                console.error('[CalendarUI] Failed to initialize Flatpickr:', error);
                return null;
            }
        }

        /**
         * 获取语言配置
         * @returns {Object} 语言配置
         */
        getLocale() {
            // 检测当前语言
            const lang = navigator.language || 'en';
            
            // 简化的语言配置
            const locales = {
                'zh': {
                    weekdays: {
                        shorthand: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
                        longhand: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
                    },
                    months: {
                        shorthand: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
                        longhand: ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
                    },
                    rangeSeparator: ' 至 ',
                    weekAbbreviation: '周',
                    scrollTitle: '滚动切换',
                    toggleTitle: '点击切换 12/24 小时时制'
                },
                'es': {
                    weekdays: {
                        shorthand: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
                        longhand: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
                    },
                    months: {
                        shorthand: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
                        longhand: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
                    },
                    rangeSeparator: ' a ',
                    weekAbbreviation: 'Sem',
                    scrollTitle: 'Desplazar para aumentar',
                    toggleTitle: 'Hacer clic para cambiar'
                },
                'pt': {
                    weekdays: {
                        shorthand: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
                        longhand: ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']
                    },
                    months: {
                        shorthand: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
                        longhand: ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
                    },
                    rangeSeparator: ' até ',
                    weekAbbreviation: 'Sem',
                    scrollTitle: 'Rolar para aumentar',
                    toggleTitle: 'Clique para alternar'
                },
                'fr': {
                    weekdays: {
                        shorthand: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
                        longhand: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
                    },
                    months: {
                        shorthand: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'],
                        longhand: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
                    },
                    rangeSeparator: ' au ',
                    weekAbbreviation: 'Sem',
                    scrollTitle: 'Défiler pour augmenter',
                    toggleTitle: 'Cliquer pour basculer'
                }
            };

            const langCode = lang.split('-')[0];
            return locales[langCode] || null;
        }

        /**
         * 获取主题
         * @returns {string} 主题名称
         */
        getTheme() {
            // 检测深色主题
            if (document.body.classList.contains('whatsup-theme-dark') || 
                document.body.classList.contains('dark')) {
                return 'dark';
            }
            return 'light';
        }

        /**
         * 获取快捷选择插件
         * @returns {Function} 插件函数
         */
        getShortcutsPlugin() {
            return function(fp) {
                return {
                    onReady() {
                        const shortcuts = [
                            { label: '1 Hour', offset: 1 },
                            { label: '3 Hours', offset: 3 },
                            { label: '1 Day', offset: 24 },
                            { label: '1 Week', offset: 24 * 7 }
                        ];

                        const container = document.createElement('div');
                        container.className = 'flatpickr-shortcuts';
                        container.style.cssText = 'display: flex; gap: 4px; padding: 8px; border-top: 1px solid #e2e8f0;';

                        shortcuts.forEach(shortcut => {
                            const button = document.createElement('button');
                            button.type = 'button';
                            button.className = 'btn btn-sm btn-outline-primary';
                            button.textContent = shortcut.label;
                            button.style.cssText = 'flex: 1; font-size: 11px; padding: 4px 8px;';
                            
                            button.addEventListener('click', () => {
                                const now = new Date();
                                now.setHours(now.getHours() + shortcut.offset);
                                fp.setDate(now);
                            });

                            container.appendChild(button);
                        });

                        fp.calendarContainer.appendChild(container);
                    }
                };
            };
        }

        /**
         * 创建日历输入框HTML
         * @param {string} id - 输入框ID
         * @param {string} label - 标签文本
         * @param {string} value - 初始值
         * @returns {string} HTML字符串
         */
        createCalendarInputHTML(id, label, value = '') {
            const minDate = new Date().toISOString().slice(0, 16);
            
            return `
                <div class="form-group">
                    <label for="${id}">
                        <i class="mdi mdi-calendar-clock"></i> ${label}
                    </label>
                    <div class="input-group">
                        <input type="text" 
                               id="${id}" 
                               class="form-control flatpickr-input" 
                               placeholder="Select date and time..."
                               value="${value}"
                               readonly="readonly">
                        <div class="input-group-append">
                            <button class="btn btn-outline-secondary" type="button" id="${id}-clear">
                                <i class="mdi mdi-close"></i>
                            </button>
                        </div>
                    </div>
                    <small class="form-text text-muted">
                        Click to select date and time, or use quick shortcuts
                    </small>
                </div>
            `;
        }

        /**
         * 增强现有的datetime-local输入框
         * @param {string} selector - 输入框选择器
         * @param {Object} options - 选项
         * @returns {Object} Flatpickr实例
         */
        enhanceDateTimeInput(selector, options = {}) {
            const input = document.querySelector(selector);
            if (!input) {
                console.warn('[CalendarUI] Input not found:', selector);
                return null;
            }

            // 获取现有的min/max值
            const minDate = input.getAttribute('min');
            const maxDate = input.getAttribute('max');
            const currentValue = input.value;

            const flatpickrOptions = {
                ...options,
                minDate: minDate || 'today',
                maxDate: maxDate || null,
                defaultDate: currentValue || null
            };

            return this.initDateTimePicker(selector, flatpickrOptions);
        }

        /**
         * 获取选中的日期时间
         * @returns {Date|null} 选中的日期
         */
        getSelectedDateTime() {
            if (!this.flatpickrInstance) {
                return null;
            }

            const selectedDates = this.flatpickrInstance.selectedDates;
            return selectedDates.length > 0 ? selectedDates[0] : null;
        }

        /**
         * 设置日期时间
         * @param {Date|string} date - 日期
         */
        setDateTime(date) {
            if (this.flatpickrInstance) {
                this.flatpickrInstance.setDate(date);
            }
        }

        /**
         * 清除选择
         */
        clear() {
            if (this.flatpickrInstance) {
                this.flatpickrInstance.clear();
            }
        }

        /**
         * 销毁实例
         */
        destroy() {
            if (this.flatpickrInstance) {
                this.flatpickrInstance.destroy();
                this.flatpickrInstance = null;
            }
        }

        /**
         * 格式化日期时间显示
         * @param {Date|number} date - 日期
         * @param {string} format - 格式
         * @returns {string} 格式化后的字符串
         */
        formatDateTime(date, format = 'Y-m-d H:i') {
            if (!date) return '';

            const d = date instanceof Date ? date : new Date(date);
            
            const pad = (n) => String(n).padStart(2, '0');

            const replacements = {
                'Y': d.getFullYear(),
                'm': pad(d.getMonth() + 1),
                'd': pad(d.getDate()),
                'H': pad(d.getHours()),
                'i': pad(d.getMinutes()),
                's': pad(d.getSeconds())
            };

            let result = format;
            for (const [key, value] of Object.entries(replacements)) {
                result = result.replace(new RegExp(key, 'g'), value);
            }

            return result;
        }

        /**
         * 添加样式增强
         */
        addCustomStyles() {
            if (document.getElementById('calendar-ui-custom-styles')) {
                return;
            }

            const style = document.createElement('style');
            style.id = 'calendar-ui-custom-styles';
            style.textContent = `
                /* Flatpickr自定义样式 */
                .flatpickr-calendar {
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15) !important;
                    border-radius: 8px !important;
                }

                .flatpickr-day.selected {
                    background: #667eea !important;
                    border-color: #667eea !important;
                }

                .flatpickr-day.selected:hover {
                    background: #5a67d8 !important;
                    border-color: #5a67d8 !important;
                }

                .flatpickr-time input:hover,
                .flatpickr-time input:focus {
                    background: #f8f9fa !important;
                }

                .flatpickr-shortcuts button:hover {
                    background: #667eea !important;
                    color: white !important;
                    border-color: #667eea !important;
                }

                /* 深色主题 */
                .whatsup-theme-dark .flatpickr-calendar {
                    background: #1f2937 !important;
                    color: #f9fafb !important;
                    border: 1px solid #4b5563 !important;
                }

                .whatsup-theme-dark .flatpickr-day {
                    color: #f9fafb !important;
                }

                .whatsup-theme-dark .flatpickr-day:hover {
                    background: #374151 !important;
                    border-color: #4b5563 !important;
                }

                .whatsup-theme-dark .flatpickr-months .flatpickr-month,
                .whatsup-theme-dark .flatpickr-current-month .flatpickr-monthDropdown-months {
                    background: #1f2937 !important;
                    color: #f9fafb !important;
                }

                .whatsup-theme-dark .flatpickr-time input {
                    background: #374151 !important;
                    color: #f9fafb !important;
                    border-color: #4b5563 !important;
                }
            `;

            document.head.appendChild(style);
        }
    }

    // 导出到全局
    window.CalendarUI = new CalendarUI();

    // 初始化时添加自定义样式
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.CalendarUI.addCustomStyles();
        });
    } else {
        window.CalendarUI.addCustomStyles();
    }

    console.log('[CalendarUI] 📦 Module loaded');
})();
