/**
 * WhatsUp+ Utilities - Mutex and Helper Functions
 * Provides synchronization and utility functions for the extension
 */

// Mutex implementation for thread synchronization
var Mutex = function(lifo) {
    this.lifo = lifo || false;
    this.locked = false;
    this.waitingQueue = [];
};

Mutex.prototype.lock = function(callback) {
    if (this.locked) {
        this.waitingQueue.push(callback);
    } else {
        this.locked = true;
        setTimeout(callback, 0);
    }
};

Mutex.prototype.unlock = function() {
    var callback;
    if (this.waitingQueue.length > 0) {
        callback = this.lifo ? 
            this.waitingQueue.pop() : 
            this.waitingQueue.shift();
        setTimeout(callback, 0);
    } else {
        this.locked = false;
    }
};

// Majordomo class for inter-frame communication
var Majordomo = function(targetWindow, isParent, targetOrigin, sourceOrigin) {
    this.targetWindow = targetWindow;
    this.isParent = isParent;
    this.targetOrigin = targetOrigin;
    this.sourceOrigin = sourceOrigin;
    this.messageId = 0;
    this.callbacks = {};
    this.listener = null;
};

Majordomo.prototype.setUpListener = function(callback) {
    this.listener = callback;
    const self = this;
    
    window.addEventListener('message', function(event) {
        if (event.origin !== self.sourceOrigin && event.origin !== self.targetOrigin) {
            return;
        }
        
        if (event.data && event.data.majordomoMessage) {
            self.handleMessage(event.data);
        }
    });
};

Majordomo.prototype.handleMessage = function(data) {
    if (data.type === 'response' && this.callbacks[data.messageId]) {
        this.callbacks[data.messageId](data.payload);
        delete this.callbacks[data.messageId];
    } else if (data.type === 'request' && this.listener) {
        const response = this.listener(data.payload);
        if (response !== undefined) {
            this.sendResponse(data.messageId, response);
        }
    }
};

Majordomo.prototype.sendData = function(data, callback) {
    const messageId = ++this.messageId;
    
    if (callback) {
        this.callbacks[messageId] = callback;
    }
    
    const message = {
        majordomoMessage: true,
        type: 'request',
        messageId: messageId,
        payload: data
    };
    
    this.targetWindow.postMessage(message, this.targetOrigin);
};

Majordomo.prototype.sendResponse = function(messageId, data) {
    const message = {
        majordomoMessage: true,
        type: 'response',
        messageId: messageId,
        payload: data
    };
    
    this.targetWindow.postMessage(message, this.targetOrigin);
};

// Utility functions
var Utils = {
    // Generate unique ID
    generateId: function() {
        return 'id_' + Math.random().toString(36).substr(2, 9);
    },
    
    // Debounce function
    debounce: function(func, wait, immediate) {
        var timeout;
        return function() {
            var context = this, args = arguments;
            var later = function() {
                timeout = null;
                if (!immediate) func.apply(context, args);
            };
            var callNow = immediate && !timeout;
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
            if (callNow) func.apply(context, args);
        };
    },
    
    // Throttle function
    throttle: function(func, limit) {
        var inThrottle;
        return function() {
            var args = arguments;
            var context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },
    
    // Deep clone object
    deepClone: function(obj) {
        if (obj === null || typeof obj !== "object") {
            return obj;
        }
        
        if (obj instanceof Date) {
            return new Date(obj.getTime());
        }
        
        if (obj instanceof Array) {
            return obj.map(item => this.deepClone(item));
        }
        
        if (typeof obj === "object") {
            const clonedObj = {};
            for (let key in obj) {
                if (obj.hasOwnProperty(key)) {
                    clonedObj[key] = this.deepClone(obj[key]);
                }
            }
            return clonedObj;
        }
    },
    
    // Format date
    formatDate: function(date, format) {
        const d = new Date(date);
        const map = {
            'yyyy': d.getFullYear(),
            'MM': ('0' + (d.getMonth() + 1)).slice(-2),
            'dd': ('0' + d.getDate()).slice(-2),
            'HH': ('0' + d.getHours()).slice(-2),
            'mm': ('0' + d.getMinutes()).slice(-2),
            'ss': ('0' + d.getSeconds()).slice(-2)
        };
        
        return format.replace(/yyyy|MM|dd|HH|mm|ss/g, matched => map[matched]);
    },
    
    // Validate email
    isValidEmail: function(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },
    
    // Validate phone number
    isValidPhone: function(phone) {
        const re = /^[\+]?[1-9][\d]{0,15}$/;
        return re.test(phone.replace(/[\s\-\(\)]/g, ''));
    },
    
    // Escape HTML
    escapeHtml: function(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },
    
    // Parse query string
    parseQueryString: function(url) {
        const query = {};
        const pairs = (url.split('?')[1] || '').split('&');
        
        pairs.forEach(pair => {
            const [key, value] = pair.split('=');
            if (key) {
                query[decodeURIComponent(key)] = decodeURIComponent(value || '');
            }
        });
        
        return query;
    },
    
    // Convert file to base64
    fileToBase64: function(file, callback) {
        const reader = new FileReader();
        reader.onload = function(e) {
            callback(e.target.result);
        };
        reader.readAsDataURL(file);
    },
    
    // Download data as file
    downloadFile: function(data, filename, type) {
        const blob = new Blob([data], {type: type});
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    },
    
    // Wait for element to appear
    waitForElement: function(selector, timeout = 10000) {
        return new Promise((resolve, reject) => {
            const element = document.querySelector(selector);
            if (element) {
                resolve(element);
                return;
            }
            
            const observer = new MutationObserver((mutations, obs) => {
                const element = document.querySelector(selector);
                if (element) {
                    obs.disconnect();
                    resolve(element);
                }
            });
            
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
            
            setTimeout(() => {
                observer.disconnect();
                reject(new Error(`Element ${selector} not found within ${timeout}ms`));
            }, timeout);
        });
    },
    
    // Simulate click event
    simulateClick: function(element) {
        const event = new MouseEvent('click', {
            view: window,
            bubbles: true,
            cancelable: true
        });
        element.dispatchEvent(event);
    },
    
    // Get element text content safely
    getTextContent: function(element) {
        if (!element) return '';
        return element.textContent || element.innerText || '';
    },
    
    // Check if element is visible
    isElementVisible: function(element) {
        if (!element) return false;
        
        const style = window.getComputedStyle(element);
        return style.display !== 'none' && 
               style.visibility !== 'hidden' && 
               style.opacity !== '0';
    },
    
    // Scroll element into view
    scrollToElement: function(element, behavior = 'smooth') {
        if (element) {
            element.scrollIntoView({
                behavior: behavior,
                block: 'center'
            });
        }
    },
    
    // Local storage helpers
    storage: {
        set: function(key, value) {
            try {
                localStorage.setItem(key, JSON.stringify(value));
                return true;
            } catch (e) {
                console.error('Storage set error:', e);
                return false;
            }
        },
        
        get: function(key, defaultValue = null) {
            try {
                const item = localStorage.getItem(key);
                return item ? JSON.parse(item) : defaultValue;
            } catch (e) {
                console.error('Storage get error:', e);
                return defaultValue;
            }
        },
        
        remove: function(key) {
            try {
                localStorage.removeItem(key);
                return true;
            } catch (e) {
                console.error('Storage remove error:', e);
                return false;
            }
        },
        
        clear: function() {
            try {
                localStorage.clear();
                return true;
            } catch (e) {
                console.error('Storage clear error:', e);
                return false;
            }
        }
    },
    
    // Cookie helpers
    cookie: {
        set: function(name, value, days = 30) {
            const date = new Date();
            date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
            const expires = "expires=" + date.toUTCString();
            document.cookie = name + "=" + value + ";" + expires + ";path=/";
        },
        
        get: function(name) {
            const nameEQ = name + "=";
            const ca = document.cookie.split(';');
            for (let i = 0; i < ca.length; i++) {
                let c = ca[i];
                while (c.charAt(0) === ' ') c = c.substring(1, c.length);
                if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
            }
            return null;
        },
        
        remove: function(name) {
            document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
        }
    }
};

// Export utilities to global scope
window.Mutex = Mutex;
window.Majordomo = Majordomo;
window.Utils = Utils;

console.log("WhatsUp+ Utilities loaded");


