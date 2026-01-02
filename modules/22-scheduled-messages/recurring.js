/**
 * Recurring Tasks Manager - 循环任务管理器
 * 管理定时消息的循环任务（每天/每周/每月）
 */

(function() {
    'use strict';

    class RecurringTasksManager {
        constructor() {
            this.recurringTypes = {
                'none': 'None',
                'daily': 'Every Day',
                'weekly': 'Every Week',
                'monthly': 'Every Month',
                'weekdays': 'Weekdays Only',
                'custom': 'Custom'
            };
        }

        /**
         * 计算下一次执行时间
         * @param {Object} schedule - 计划对象
         * @returns {number} 下一次执行时间戳
         */
        getNextRunTime(schedule) {
            if (!schedule.recurring || schedule.recurring === 'none') {
                return null;
            }

            const now = Date.now();
            let baseTime = schedule.scheduledTime;

            // 如果基准时间已过，从现在开始计算
            if (baseTime < now) {
                baseTime = now;
            }

            const date = new Date(baseTime);

            switch (schedule.recurring) {
                case 'daily':
                    return this.calculateDaily(date);
                
                case 'weekly':
                    return this.calculateWeekly(date, schedule.recurringDays);
                
                case 'monthly':
                    return this.calculateMonthly(date);
                
                case 'weekdays':
                    return this.calculateWeekdays(date);
                
                case 'custom':
                    return this.calculateCustom(date, schedule.recurringPattern);
                
                default:
                    return null;
            }
        }

        /**
         * 计算每天执行
         * @param {Date} baseDate - 基准日期
         * @returns {number} 时间戳
         */
        calculateDaily(baseDate) {
            const nextDate = new Date(baseDate);
            nextDate.setDate(nextDate.getDate() + 1);
            return nextDate.getTime();
        }

        /**
         * 计算每周执行
         * @param {Date} baseDate - 基准日期
         * @param {Array} days - 星期几数组 [0-6]
         * @returns {number} 时间戳
         */
        calculateWeekly(baseDate, days = null) {
            const nextDate = new Date(baseDate);
            
            if (!days || days.length === 0) {
                // 默认每周同一天
                nextDate.setDate(nextDate.getDate() + 7);
                return nextDate.getTime();
            }

            // 找到下一个符合的星期几
            const currentDay = nextDate.getDay();
            let daysToAdd = null;

            // 排序days
            const sortedDays = [...days].sort((a, b) => a - b);

            for (const day of sortedDays) {
                if (day > currentDay) {
                    daysToAdd = day - currentDay;
                    break;
                }
            }

            // 如果没找到，使用下周的第一个
            if (daysToAdd === null) {
                daysToAdd = 7 - currentDay + sortedDays[0];
            }

            nextDate.setDate(nextDate.getDate() + daysToAdd);
            return nextDate.getTime();
        }

        /**
         * 计算每月执行
         * @param {Date} baseDate - 基准日期
         * @returns {number} 时间戳
         */
        calculateMonthly(baseDate) {
            const nextDate = new Date(baseDate);
            nextDate.setMonth(nextDate.getMonth() + 1);

            // 处理月份天数不同的情况（例如1月31日 -> 2月28/29日）
            if (nextDate.getDate() !== baseDate.getDate()) {
                nextDate.setDate(0); // 设置为上个月最后一天
            }

            return nextDate.getTime();
        }

        /**
         * 计算工作日执行
         * @param {Date} baseDate - 基准日期
         * @returns {number} 时间戳
         */
        calculateWeekdays(baseDate) {
            const nextDate = new Date(baseDate);
            let daysToAdd = 1;

            // 检查下一天是否为工作日
            while (true) {
                const testDate = new Date(nextDate);
                testDate.setDate(testDate.getDate() + daysToAdd);
                const dayOfWeek = testDate.getDay();

                // 0 = Sunday, 6 = Saturday
                if (dayOfWeek !== 0 && dayOfWeek !== 6) {
                    nextDate.setDate(nextDate.getDate() + daysToAdd);
                    return nextDate.getTime();
                }

                daysToAdd++;
            }
        }

        /**
         * 计算自定义模式
         * @param {Date} baseDate - 基准日期
         * @param {Object} pattern - 自定义模式
         * @returns {number} 时间戳
         */
        calculateCustom(baseDate, pattern) {
            if (!pattern || !pattern.interval || !pattern.unit) {
                return this.calculateDaily(baseDate);
            }

            const nextDate = new Date(baseDate);
            const interval = parseInt(pattern.interval) || 1;

            switch (pattern.unit) {
                case 'hours':
                    nextDate.setHours(nextDate.getHours() + interval);
                    break;
                case 'days':
                    nextDate.setDate(nextDate.getDate() + interval);
                    break;
                case 'weeks':
                    nextDate.setDate(nextDate.getDate() + (interval * 7));
                    break;
                case 'months':
                    nextDate.setMonth(nextDate.getMonth() + interval);
                    break;
                default:
                    nextDate.setDate(nextDate.getDate() + interval);
            }

            return nextDate.getTime();
        }

        /**
         * 获取循环任务描述文本
         * @param {Object} schedule - 计划对象
         * @param {Object} locale - 语言包
         * @returns {string} 描述文本
         */
        getRecurringDescription(schedule, locale) {
            if (!schedule.recurring || schedule.recurring === 'none') {
                return locale.oneTime || 'One-time';
            }

            switch (schedule.recurring) {
                case 'daily':
                    return locale.everyDay || 'Every day';
                
                case 'weekly':
                    if (schedule.recurringDays && schedule.recurringDays.length > 0) {
                        const dayNames = this.getDayNames(schedule.recurringDays, locale);
                        return `${locale.everyWeek || 'Every'} ${dayNames.join(', ')}`;
                    }
                    return locale.everyWeek || 'Every week';
                
                case 'monthly':
                    return locale.everyMonth || 'Every month';
                
                case 'weekdays':
                    return locale.weekdaysOnly || 'Weekdays only';
                
                case 'custom':
                    if (schedule.recurringPattern) {
                        const { interval, unit } = schedule.recurringPattern;
                        return `${locale.every || 'Every'} ${interval} ${locale[unit] || unit}`;
                    }
                    return locale.custom || 'Custom';
                
                default:
                    return '';
            }
        }

        /**
         * 获取星期几名称
         * @param {Array} days - 星期几数组
         * @param {Object} locale - 语言包
         * @returns {Array} 名称数组
         */
        getDayNames(days, locale) {
            const dayNames = locale.dayNames || [
                'Sunday', 'Monday', 'Tuesday', 'Wednesday', 
                'Thursday', 'Friday', 'Saturday'
            ];

            return days.map(day => dayNames[day]);
        }

        /**
         * 验证循环配置
         * @param {Object} config - 循环配置
         * @returns {boolean} 是否有效
         */
        validateRecurringConfig(config) {
            if (!config || !config.recurring) {
                return true; // None is valid
            }

            switch (config.recurring) {
                case 'none':
                    return true;
                
                case 'daily':
                case 'monthly':
                case 'weekdays':
                    return true;
                
                case 'weekly':
                    // 需要至少选择一天
                    return config.recurringDays && config.recurringDays.length > 0;
                
                case 'custom':
                    // 需要有效的模式
                    return config.recurringPattern && 
                           config.recurringPattern.interval > 0 && 
                           config.recurringPattern.unit;
                
                default:
                    return false;
            }
        }

        /**
         * 生成循环选择UI HTML
         * @param {Object} schedule - 现有计划（编辑时）
         * @param {Object} locale - 语言包
         * @returns {string} HTML字符串
         */
        getRecurringUI(schedule = null, locale = {}) {
            const recurring = schedule?.recurring || 'none';

            return `
                <div class="form-group">
                    <label for="recurring-type">
                        <i class="mdi mdi-repeat"></i> ${locale.recurringType || 'Recurring Type'}
                    </label>
                    <select class="form-control" id="recurring-type">
                        <option value="none" ${recurring === 'none' ? 'selected' : ''}>${locale.oneTime || 'One-time'}</option>
                        <option value="daily" ${recurring === 'daily' ? 'selected' : ''}>${locale.everyDay || 'Every Day'}</option>
                        <option value="weekly" ${recurring === 'weekly' ? 'selected' : ''}>${locale.everyWeek || 'Every Week'}</option>
                        <option value="monthly" ${recurring === 'monthly' ? 'selected' : ''}>${locale.everyMonth || 'Every Month'}</option>
                        <option value="weekdays" ${recurring === 'weekdays' ? 'selected' : ''}>${locale.weekdaysOnly || 'Weekdays Only'}</option>
                        <option value="custom" ${recurring === 'custom' ? 'selected' : ''}>${locale.custom || 'Custom'}</option>
                    </select>
                </div>

                <!-- Weekly Options -->
                <div class="form-group" id="recurring-weekly-options" style="display: ${recurring === 'weekly' ? 'block' : 'none'};">
                    <label>${locale.selectDays || 'Select Days'}</label>
                    <div class="btn-group-toggle d-flex flex-wrap" data-toggle="buttons">
                        ${this.generateDayButtons(schedule?.recurringDays, locale)}
                    </div>
                </div>

                <!-- Custom Options -->
                <div class="form-group" id="recurring-custom-options" style="display: ${recurring === 'custom' ? 'block' : 'none'};">
                    <label>${locale.customInterval || 'Custom Interval'}</label>
                    <div class="input-group">
                        <input type="number" class="form-control" id="recurring-interval" 
                               min="1" value="${schedule?.recurringPattern?.interval || 1}" 
                               placeholder="${locale.interval || 'Interval'}">
                        <select class="form-control" id="recurring-unit">
                            <option value="hours" ${schedule?.recurringPattern?.unit === 'hours' ? 'selected' : ''}>${locale.hours || 'Hours'}</option>
                            <option value="days" ${schedule?.recurringPattern?.unit === 'days' ? 'selected' : ''}>${locale.days || 'Days'}</option>
                            <option value="weeks" ${schedule?.recurringPattern?.unit === 'weeks' ? 'selected' : ''}>${locale.weeks || 'Weeks'}</option>
                            <option value="months" ${schedule?.recurringPattern?.unit === 'months' ? 'selected' : ''}>${locale.months || 'Months'}</option>
                        </select>
                    </div>
                </div>
            `;
        }

        /**
         * 生成星期几按钮
         * @param {Array} selectedDays - 已选择的天
         * @param {Object} locale - 语言包
         * @returns {string} HTML字符串
         */
        generateDayButtons(selectedDays = [], locale = {}) {
            const dayNames = locale.dayNamesShort || ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            const selected = selectedDays || [];

            return dayNames.map((name, index) => `
                <label class="btn btn-outline-primary btn-sm mr-1 mb-1 ${selected.includes(index) ? 'active' : ''}" 
                       style="min-width: 50px;">
                    <input type="checkbox" class="recurring-day" value="${index}" 
                           ${selected.includes(index) ? 'checked' : ''}> ${name}
                </label>
            `).join('');
        }

        /**
         * 获取UI选择的循环配置
         * @returns {Object} 循环配置
         */
        getRecurringConfigFromUI() {
            const recurringType = $('#recurring-type').val();
            
            const config = {
                recurring: recurringType
            };

            if (recurringType === 'weekly') {
                config.recurringDays = [];
                $('.recurring-day:checked').each(function() {
                    config.recurringDays.push(parseInt($(this).val()));
                });
            } else if (recurringType === 'custom') {
                config.recurringPattern = {
                    interval: parseInt($('#recurring-interval').val()) || 1,
                    unit: $('#recurring-unit').val()
                };
            }

            return config;
        }

        /**
         * 设置UI事件监听器
         */
        setupUIEventListeners() {
            // 循环类型变化
            $(document).on('change', '#recurring-type', function() {
                const type = $(this).val();
                
                $('#recurring-weekly-options').toggle(type === 'weekly');
                $('#recurring-custom-options').toggle(type === 'custom');
            });
        }
    }

    // 导出到全局
    window.RecurringTasksManager = new RecurringTasksManager();
    
    console.log('[RecurringTasksManager] 📦 Module loaded');
})();
