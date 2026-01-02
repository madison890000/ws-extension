/**
 * 全局国家数据加载器
 * Global Country Data Loader
 */

(function() {
    'use strict';
    
    // 如果已经加载过，直接返回
    if (window.CountryDataLoader) {
        return;
    }
    
    window.CountryDataLoader = {
        loaded: false,
        loading: false,
        callbacks: [],
        
        /**
         * 加载国家数据
         * @param {Function} callback - 加载完成后的回调函数
         */
        load: function(callback) {
            // 如果已经加载完成，直接执行回调
            if (this.loaded && window.CountryCodes) {
                if (callback) callback(window.CountryCodes);
                return;
            }
            
            // 添加回调到队列
            if (callback) {
                this.callbacks.push(callback);
            }
            
            // 如果正在加载，等待完成
            if (this.loading) {
                return;
            }
            
            // 开始加载
            this.loading = true;
            console.log('Loading countries data...');
            
            const script = document.createElement('script');
            script.src = chrome.runtime.getURL('modules/send-to-non-contact/countries.js');
            
            script.onload = () => {
                console.log('Countries data loaded successfully');
                this.loaded = true;
                this.loading = false;
                
                // 执行所有回调
                this.callbacks.forEach(cb => {
                    try {
                        cb(window.CountryCodes);
                    } catch (error) {
                        console.error('Error in country data callback:', error);
                    }
                });
                
                // 清空回调队列
                this.callbacks = [];
            };
            
            script.onerror = (error) => {
                console.error('Failed to load countries data:', error);
                this.loading = false;
                
                // 使用备用数据
                const fallbackCountries = [
                    { name: "中国", nameEn: "China", code: "CN", dialCode: "86", flag: "🇨🇳" },
                    { name: "美国", nameEn: "USA", code: "US", dialCode: "1", flag: "🇺🇸" },
                    { name: "英国", nameEn: "United Kingdom", code: "GB", dialCode: "44", flag: "🇬🇧" },
                    { name: "德国", nameEn: "Germany", code: "DE", dialCode: "49", flag: "🇩🇪" },
                    { name: "法国", nameEn: "France", code: "FR", dialCode: "33", flag: "🇫🇷" },
                    { name: "日本", nameEn: "Japan", code: "JP", dialCode: "81", flag: "🇯🇵" },
                    { name: "加拿大", nameEn: "Canada", code: "CA", dialCode: "1", flag: "🇨🇦" },
                    { name: "澳大利亚", nameEn: "Australia", code: "AU", dialCode: "61", flag: "🇦🇺" }
                ];
                
                window.CountryCodes = fallbackCountries;
                this.loaded = true;
                
                // 执行所有回调
                this.callbacks.forEach(cb => {
                    try {
                        cb(fallbackCountries);
                    } catch (error) {
                        console.error('Error in country data callback:', error);
                    }
                });
                
                // 清空回调队列
                this.callbacks = [];
            };
            
            // 添加到页面
            const target = document.head || document.documentElement || document.body;
            if (target) {
                target.appendChild(script);
            } else {
                // 如果DOM还没准备好，等待一下再试
                setTimeout(() => {
                    const newTarget = document.head || document.documentElement || document.body;
                    if (newTarget) {
                        newTarget.appendChild(script);
                    }
                }, 100);
            }
        },
        
        /**
         * 获取国家数据（同步方式，可能返回undefined）
         * @returns {Array|undefined} 国家数据数组
         */
        getCountries: function() {
            return window.CountryCodes;
        },
        
        /**
         * 搜索国家
         * @param {string} query - 搜索查询
         * @returns {Array} 匹配的国家列表
         */
        searchCountries: function(query) {
            const countries = this.getCountries();
            if (!countries || !query) {
                return countries || [];
            }
            
            const searchTerm = query.toLowerCase();
            return countries.filter(country => 
                country.name.toLowerCase().includes(searchTerm) ||
                (country.nameEn && country.nameEn.toLowerCase().includes(searchTerm)) ||
                country.dialCode.includes(searchTerm) ||
                country.code.toLowerCase().includes(searchTerm)
            );
        },
        
        /**
         * 根据代码获取国家
         * @param {string} code - 国家代码
         * @returns {Object|undefined} 国家对象
         */
        getCountryByCode: function(code) {
            const countries = this.getCountries();
            if (!countries) return undefined;
            
            return countries.find(country => country.code === code);
        },
        
        /**
         * 获取默认国家（基于浏览器语言）
         * @returns {Object} 默认国家对象
         */
        getDefaultCountry: function() {
            const countries = this.getCountries();
            if (!countries) return null;
            
            const lang = navigator.language.split('-')[1] || navigator.language.split('-')[0];
            
            // 根据语言/地区设置默认国家
            const countryMap = {
                'US': 'US',
                'BR': 'BR', 
                'PT': 'BR',
                'IN': 'IN',
                'CN': 'CN',
                'GB': 'GB',
                'DE': 'DE',
                'FR': 'FR',
                'ES': 'ES',
                'IT': 'IT',
                'JP': 'JP',
                'KR': 'KR',
                'RU': 'RU'
            };
            
            const defaultCode = countryMap[lang?.toUpperCase()] || 'CN'; // 默认中国
            return countries.find(country => country.code === defaultCode) || countries[0];
        }
    };
    
    // 自动开始加载
    window.CountryDataLoader.load();
    
})();
