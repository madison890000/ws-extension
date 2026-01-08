/**
 * WhatsUp+ Background Service Worker
 * 完整版 - 包含代理网络、网络请求拦截、API调用等所有核心功能
 */

// =============================================================================
// API配置
// =============================================================================

// 引入 API 配置
try {
    importScripts('api-config.js');
} catch (e) {
    console.error('Failed to load api-config.js:', e);
}

// 优先使用配置中的 URL
const CONFIG_BASE_URL = globalThis.API_CONFIG?.baseURL || 'https://test-whatsapp.traneasy.com.cn';
const API_BASE = `${CONFIG_BASE_URL}/v1`;  // 添加版本前缀
const PROXY_API_BASE = CONFIG_BASE_URL;    // 代理 API 通常不需要 /v1 前缀，或者按需拼接

/**
 * 本地API调用函数
 */
async function callLocalAPI(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Local API call failed:', error);
    throw error;
  }
}

/**
 * 代理API调用函数（专用于wup.plus）
 */
async function callProxyAPI(endpoint, options = {}) {
  try {
    const response = await fetch(`${PROXY_API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Proxy API call failed:', error);
    throw error;
  }
}

// =============================================================================
// 全局变量和初始化
// =============================================================================

var main = {};
var localStorage = {};

// 从存储中初始化配置
chrome.storage.local.get(["proxy", "versao"], function(data) {
    if (data.proxy) {
        localStorage.proxy = data.proxy;
        console.log("代理IP已加载:", data.proxy);
        // 添加代理认证监听器
        if (!chrome.webRequest.onAuthRequired.hasListener(handleProxyAuth)) {
            chrome.webRequest.onAuthRequired.addListener(
                handleProxyAuth,
                {urls: ["<all_urls>"]},
                ["asyncBlocking"]
            );
            console.log("=> 已添加代理认证监听器");
        }
    }
    if (data.versao) {
        localStorage.versao = data.versao;
        console.log("当前版本:", data.versao);
    }
});

// =============================================================================
// 配置管理函数
// =============================================================================

/**
 * 获取代理凭证
 * @returns {Promise<Object>} 代理凭证对象 {username, password}
 */
async function getProxyCredentials() {
    try {
        // 1. 尝试从 Chrome Storage 获取
        const result = await chrome.storage.local.get(['proxy_config', 'api_config']);
        
        if (result.proxy_config && result.proxy_config.username && result.proxy_config.password) {
            return {
                username: result.proxy_config.username,
                password: result.proxy_config.password
            };
        }
        
        // 2. 尝试从 api_config 中获取（旧格式兼容）
        if (result.api_config && result.api_config.proxy) {
            return {
                username: result.api_config.proxy.username || null,
                password: result.api_config.proxy.password || null
            };
        }
        
        // 3. 如果都没有，返回 null（未配置）
        console.warn('[bg.js] ⚠️ 代理凭证未配置，请在扩展选项中设置');
        return null;
        
    } catch (error) {
        console.error('[bg.js] ❌ 获取代理凭证失败:', error);
        return null;
    }
}

// =============================================================================
// 代理网络系统
// =============================================================================

/**
 * 处理代理认证
 */
function handleProxyAuth(details, callbackFn) {
    if (details.isProxy && localStorage.proxy) {
        console.log("代理认证处理:", localStorage.proxy);
        
        // 检查认证尝试次数，防止无限循环
        if (!localStorage.proxyAuthAttempts) {
            localStorage.proxyAuthAttempts = 0;
        }
        localStorage.proxyAuthAttempts++;
        
        // 如果认证失败超过3次，自动禁用代理
        if (localStorage.proxyAuthAttempts > 3) {
            console.error("❌ 代理认证失败超过3次，自动禁用代理");
            setProxyNetwork('reset');
            localStorage.proxyAuthAttempts = 0;
            return;
        }
        
        // 从配置加载器获取代理凭证
        getProxyCredentials().then(credentials => {
            if (credentials && credentials.username && credentials.password) {
                callbackFn({
                    authCredentials: {
                        username: credentials.username.replace('{IP}', localStorage.proxy || ''),
                        password: credentials.password
                    }
                });
            } else {
                console.warn('⚠️ 代理凭证未配置，使用取消认证');
                callbackFn({cancel: true});
            }
        }).catch(error => {
            console.error('❌ 获取代理凭证失败:', error);
            callbackFn({cancel: true});
        });
    } else {
        // 如果不需要代理认证，取消
        callbackFn({cancel: true});
    }
}

/**
 * 设置代理网络
 * @param {string} proxyIP - 代理IP地址，'reset'表示重置代理
 */
function setProxyNetwork(proxyIP) {
    if (proxyIP === 'reset') {
        // 重置代理
        chrome.storage.local.remove("proxy");
        localStorage.proxy = undefined;
        localStorage.proxyAuthAttempts = 0;
        chrome.proxy.settings.clear({scope: "regular"});
        chrome.webRequest.onAuthRequired.removeListener(handleProxyAuth);
        console.log("✅ 代理已重置");
        
        // 重新加载WhatsApp Web
        setTimeout(() => {
            reloadWhatsAppTabs();
        }, 500);
    } else {
        // 设置新代理
        localStorage.proxy = proxyIP;
        
        // 添加认证监听器
        if (!chrome.webRequest.onAuthRequired.hasListener(handleProxyAuth)) {
            chrome.webRequest.onAuthRequired.addListener(
                handleProxyAuth,
                {urls: ["<all_urls>"]},
                ["asyncBlocking"]
            );
        }
        
        // 生成随机会话ID
        const sessionId = Math.floor(Math.random() * Math.pow(10, 20));
        
        // 设置PAC代理脚本
        chrome.proxy.settings.set({
            value: {
                mode: "pac_script",
                pacScript: {
                    data: `function FindProxyForURL(url, host) {
                        if (shExpMatch(url, "wss://web.whatsapp.com/*") || 
                            localHostOrDomainIs(host, "web.whatsapp.com") || 
                            localHostOrDomainIs(host, "lumtest.com")) {
                            return "PROXY session-${sessionId}.zproxy.lum-superproxy.io:22225;";
                        } else {
                            return "DIRECT";
                        }
                    }`,
                    mandatory: true
                }
            },
            scope: "regular"
        }, function() {
            if (chrome.runtime.lastError) {
                console.error("❌ 代理设置失败:", chrome.runtime.lastError);
                // 清理失败的代理设置
                localStorage.proxy = undefined;
                chrome.storage.local.remove("proxy");
            } else {
                console.log("✅ 代理已设置:", proxyIP);
                // 重置认证失败计数
                localStorage.proxyAuthAttempts = 0;
                
                // 保存到存储
                chrome.storage.local.set({proxy: proxyIP});
                
                // 重新加载WhatsApp Web
                setTimeout(() => {
                    reloadWhatsAppTabs();
                }, 500);
            }
        });
    }
}

/**
 * 获取代理列表
 */
async function getProxyList(licenseId) {
    try {
        const response = await fetch(PROXY_API_BASE + "/proxys/", {
            method: "POST",
            headers: {
                "Accept": "application/json, text/plain, */*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({lid: licenseId || ""})
        });
        
        if (!response.ok) {
            console.error("获取代理列表失败，HTTP状态:", response.status);
            return {
                ip: null,
                online: false,
                pais: null,
                lista: []
            };
        }
        
        const data = await response.json();
        
        // 验证和规范化数据
        // 原版数据格式: {i: "IP地址", c: "国家代码"}
        const lista = Array.isArray(data.lista) ? data.lista.map(proxy => ({
            ip: proxy.i || proxy.ip || 'Unknown',
            country: proxy.c || proxy.country || proxy.pais || 'unknown',
            original: proxy  // 保留原始数据
        })) : [];
        
        return {
            ip: data.ip || null,
            online: localStorage.proxy ? true : false,
            pais: data.pais || null,
            lista: lista
        };
    } catch (error) {
        console.error("获取代理列表失败:", error);
        // 返回空列表而不是 null
        return {
            ip: null,
            online: false,
            pais: null,
            lista: []
        };
    }
}

// =============================================================================
// 网络请求拦截系统 (declarativeNetRequest)
// =============================================================================

/**
 * 从服务器获取并更新网络请求规则
 */
async function updateNetworkRules() {
    try {
        console.log("正在获取网络规则配置...");
        const response = await fetch(PROXY_API_BASE + "/wa-verr-14/");
        const text = await response.text();
        const config = JSON.parse(JSON.parse(text));
        
        // 获取当前规则
        const currentRules = await chrome.declarativeNetRequest.getDynamicRules();
        
        // 提取版本信息
        const jsonRules = config.filter(r => r.url && r.url.endsWith(".json"));
        const versionRules = config.filter(r => r.url && r.url.includes("v-"));
        
        // 检查是否需要更新
        const needUpdate = shouldUpdateRules(currentRules, config, versionRules);
        
        if (needUpdate) {
            console.log("检测到新版本，正在更新规则...");
            
            // 保存新版本号
            if (versionRules[0]) {
                chrome.storage.local.set({versao: versionRules[0].url});
                localStorage.versao = versionRules[0].url;
            }
            
            // 清除所有旧规则
            const oldRuleIds = currentRules.map(r => r.id);
            if (oldRuleIds.length > 0) {
                await chrome.declarativeNetRequest.updateDynamicRules({
                    removeRuleIds: oldRuleIds
                });
            }
            
            // 添加新规则
            await applyNetworkRules(config);
            
            // 提取版本号
            const versionNumber = jsonRules[0] ? 
                jsonRules[0].url.split("-")[3].split(".json")[0] : "unknown";
            
            console.log("✅ 规则更新成功，版本:", versionNumber);
            
            // 重新加载WhatsApp Web以应用新规则
            setTimeout(() => {
                closeAndReopenWhatsApp();
            }, 2000);
        } else {
            console.log("规则已是最新版本");
        }
        
        return true;
    } catch (error) {
        console.error("更新网络规则失败:", error);
        setTimeout(() => {
            closeAndReopenWhatsApp();
        }, 1000);
        return false;
    }
}

/**
 * 判断是否需要更新规则
 */
function shouldUpdateRules(currentRules, newConfig, versionRules) {
    // 如果没有规则，需要安装
    if (!currentRules || currentRules.length === 0) {
        console.log("未检测到规则，需要安装");
        return true;
    }
    
    // 版本号不匹配
    if (versionRules[0] && localStorage.versao !== versionRules[0].url) {
        console.log("版本号不匹配，需要更新");
        return true;
    }
    
    // 规则数量不匹配
    if (newConfig.length !== currentRules.length) {
        console.log("规则数量不匹配，需要更新");
        return true;
    }
    
    return false;
}

/**
 * 应用网络规则
 */
async function applyNetworkRules(config) {
    for (let i = 0; i < config.length; i++) {
        const rule = config[i];
        const ruleId = i + 1;
        
        try {
            switch (rule.t) {
                case "r": // Redirect规则
                    await chrome.declarativeNetRequest.updateDynamicRules({
                        addRules: [{
                            id: ruleId,
                            priority: 2,
                            action: {
                                type: "redirect",
                                redirect: {url: rule.url}
                            },
                            condition: {
                                urlFilter: rule.filter,
                                resourceTypes: rule.type
                            }
                        }],
                        removeRuleIds: [ruleId]
                    });
                    break;
                    
                case "b": // Block规则
                    await chrome.declarativeNetRequest.updateDynamicRules({
                        addRules: [{
                            id: ruleId,
                            priority: 2,
                            action: {type: "block"},
                            condition: {
                                urlFilter: rule.filter,
                                resourceTypes: rule.type
                            }
                        }],
                        removeRuleIds: [ruleId]
                    });
                    break;
                    
                case "h": // ModifyHeaders规则（响应头）
                    await chrome.declarativeNetRequest.updateDynamicRules({
                        addRules: [{
                            id: ruleId,
                            priority: 2,
                            condition: {
                                urlFilter: rule.d || "*://*.whatsapp.com/*",
                                resourceTypes: rule.type
                            },
                            action: {
                                type: "modifyHeaders",
                                responseHeaders: [{
                                    operation: "set",
                                    value: rule.value,
                                    header: rule.key
                                }]
                            }
                        }],
                        removeRuleIds: [ruleId]
                    });
                    break;
                    
                case "h2": // ModifyHeaders规则2（响应头带域名）
                    await chrome.declarativeNetRequest.updateDynamicRules({
                        addRules: [{
                            id: ruleId,
                            priority: 2,
                            condition: {
                                urlFilter: rule.d,
                                resourceTypes: rule.type
                            },
                            action: {
                                type: "modifyHeaders",
                                responseHeaders: [{
                                    operation: "set",
                                    value: rule.value,
                                    header: rule.key
                                }]
                            }
                        }],
                        removeRuleIds: [ruleId]
                    });
                    break;
                    
                case "c": // ModifyHeaders规则（请求头）
                    await chrome.declarativeNetRequest.updateDynamicRules({
                        addRules: [{
                            id: ruleId,
                            action: {
                                type: "modifyHeaders",
                                requestHeaders: [{
                                    operation: "set",
                                    header: rule.key,
                                    value: rule.d
                                }]
                            },
                            condition: {
                                urlFilter: rule.filter,
                                resourceTypes: rule.type
                            }
                        }],
                        removeRuleIds: [ruleId]
                    });
                    break;
                    
                case "p": // Remove header规则
                    await chrome.declarativeNetRequest.updateDynamicRules({
                        addRules: [{
                            id: ruleId,
                            priority: 2,
                            condition: {
                                urlFilter: "*://*.whatsapp.com/*",
                                resourceTypes: rule.type
                            },
                            action: {
                                type: "modifyHeaders",
                                responseHeaders: [{
                                    operation: "remove",
                                    header: rule.key
                                }]
                            }
                        }],
                        removeRuleIds: [ruleId]
                    });
                    break;
            }
        } catch (error) {
            console.error(`应用规则 ${ruleId} 失败:`, error);
        }
    }
}

// =============================================================================
// 浏览数据清理功能
// =============================================================================

/**
 * 清理WhatsApp Web缓存（完全清理）
 */
function clearWhatsAppCache() {
    chrome.browsingData.remove(
        {origins: ["https://web.whatsapp.com"]},
        {
            cacheStorage: true,
            cookies: true,
            fileSystems: true,
            indexedDB: true,
            localStorage: true,
            serviceWorkers: true,
            webSQL: true
        },
        function() {
            console.log("WhatsApp Web缓存已完全清理");
            setTimeout(() => {
                closeAndReopenWhatsApp();
            }, 500);
        }
    );
}

/**
 * 清理WhatsApp Web服务工作者（部分清理）
 */
function clearWhatsAppServiceWorkers() {
    chrome.browsingData.remove(
        {origins: ["https://web.whatsapp.com"]},
        {
            cacheStorage: true,
            cookies: false,
            fileSystems: false,
            indexedDB: false,
            localStorage: false,
            serviceWorkers: true,
            webSQL: false
        },
        function() {
            console.log("WhatsApp Web Service Workers已清理");
        }
    );
}

// =============================================================================
// Google Contacts 集成
// =============================================================================

/**
 * 获取用户信息
 */
async function getUserInfo(interactive = false) {
    try {
        const token = await chrome.identity.getAuthToken({interactive});
        const response = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
            headers: {Authorization: `Bearer ${token}`}
        });
        const userInfo = await response.json();
        console.log("用户信息:", userInfo);
        return userInfo;
    } catch (error) {
        console.error("获取用户信息失败:", error);
        return null;
    }
}

/**
 * 保存联系人到Google Contacts
 */
async function saveContactToGoogle(name, phoneNumber) {
    try {
        console.log("保存联系人:", name, phoneNumber);
        const token = await chrome.identity.getAuthToken({interactive: true});
        
        const response = await fetch(
            "https://people.googleapis.com/v1/people:createContact?key=AIzaSyD9ws3StPQWHim2FQ6COYU2octnE_OF-oU",
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    names: [{givenName: name}],
                    phoneNumbers: [{value: phoneNumber}]
                })
            }
        );
        
        const result = await response.json();
        console.log("联系人保存结果:", result);
        return result;
    } catch (error) {
        console.error("保存联系人失败:", error);
        return null;
    }
}

/**
 * 登出所有Google账户
 */
async function logoutAllGoogleContacts() {
    try {
        const token = await chrome.identity.getAuthToken({interactive: false});
        
        await fetch(`https://accounts.google.com/o/oauth2/revoke?token=${token}`, {
            headers: {Authorization: `Bearer ${token}`}
        });
        
        chrome.identity.clearAllCachedAuthTokens(() => {
            console.log(">> 所有授权令牌已清除");
        });
        
        console.log(">> 已登出所有Google账户");
    } catch (error) {
        console.error("登出失败:", error);
    }
}

// =============================================================================
// API 调用处理（后台服务）
// =============================================================================

/**
 * 获取IP地址信息
 */
async function getMyIPData() {
    console.log('📡 开始获取IP信息...');
    
    // API列表（按优先级）
    const apis = [
        {
            name: 'ipapi.co',
            url: 'https://ipapi.co/json/',
            transform: (data) => ({
                ip: data.ip,
                country: data.country_code || data.country,
                geo: {
                    city: data.city,
                    region: data.region,
                    region_name: data.region
                }
            })
        },
        {
            name: 'ipify + ipapi',
            url: 'https://api.ipify.org?format=json',
            transform: async (data) => {
                // 先获取IP
                const ip = data.ip;
                // 再获取地理位置
                try {
                    const geoResponse = await fetch(`https://ipapi.co/${ip}/json/`);
                    const geoData = await geoResponse.json();
                    return {
                        ip: ip,
                        country: geoData.country_code || geoData.country,
                        geo: {
                            city: geoData.city,
                            region: geoData.region,
                            region_name: geoData.region
                        }
                    };
                } catch {
                    return { ip: ip, country: 'Unknown', geo: {} };
                }
            }
        },
        {
            name: 'ip-api.com',
            url: 'http://ip-api.com/json/',
            transform: (data) => ({
                ip: data.query,
                country: data.countryCode,
                geo: {
                    city: data.city,
                    region: data.regionName,
                    region_name: data.regionName
                }
            })
        }
    ];
    
    // 尝试每个API
    for (const api of apis) {
        try {
            console.log(`📡 尝试 ${api.name}...`);
            const response = await fetch(api.url, {
                method: "GET",
                headers: { "Accept": "application/json" }
            });
            
            if (response.ok) {
                const rawData = await response.json();
                const transformedData = await Promise.resolve(api.transform(rawData));
                const jsonString = JSON.stringify(transformedData);
                
                console.log(`✅ ${api.name} 获取IP成功:`, transformedData);
                return jsonString;
            } else {
                console.warn(`⚠️ ${api.name} HTTP ${response.status}`);
            }
        } catch (error) {
            console.warn(`⚠️ ${api.name} 失败:`, error.message);
        }
    }
    
    console.error('❌ 所有IP API都失败了');
    return null;
}

/**
 * 许可证验证
 */
async function verifyLicense(licenseKey) {
    try {
        const response = await fetch(`${PROXY_API_BASE}/license/${licenseKey}`);
        const data = await response.text();
        return data;
    } catch (error) {
        console.error("许可证验证失败:", error);
        return null;
    }
}

/**
 * 文本转语音
 */
async function textToVoice(text, voice) {
    try {
        const response = await fetch(PROXY_API_BASE + "/voice/", {
            method: "POST",
            headers: {
                "Accept": "application/json, text/plain, */*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({texto: text, voz: voice})
        });
        const data = await response.text();
        return data;
    } catch (error) {
        console.error("文本转语音失败:", error);
        return null;
    }
}

/**
 * 语音转文本
 */
async function transcribeAudio(base64Audio) {
    try {
        const response = await fetch(PROXY_API_BASE + "/transcaudio.png", {
            method: "POST",
            headers: {
                "Accept": "application/json, text/plain, */*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({b64: base64Audio})
        });
        const data = await response.text();
        return data;
    } catch (error) {
        console.error("语音转文本失败:", error);
        return null;
    }
}

/**
 * PTT转文本
 */
async function pttToText(pttFile) {
    try {
        const response = await fetch(PROXY_API_BASE + "/ppttext/", {
            method: "POST",
            headers: {
                "Accept": "application/json, text/plain, */*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ptt: pttFile})
        });
        const data = await response.text();
        return data;
    } catch (error) {
        console.error("PTT转文本失败:", error);
        return null;
    }
}

/**
 * 文件上传
 */
async function uploadFile(number, filename, type, file) {
    try {
        const response = await fetch(PROXY_API_BASE + "/upload-files-wup/", {
            method: "POST",
            headers: {
                "Accept": "application/json, text/plain, */*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                number: number,
                filename: filename,
                type: type,
                file: file
            })
        });
        const data = await response.text();
        return data;
    } catch (error) {
        console.error("文件上传失败:", error);
        return null;
    }
}

/**
 * 链接预览
 * 调用自托管的预览服务获取链接元数据
 */
async function getLinkPreview(link) {
    try {
        // 使用自托管的预览服务
        const encodedLink = encodeURIComponent(link);
        const response = await fetch(`${PROXY_API_BASE}/preview/${encodedLink}`);
        const result = await response.json();
        
        if (result.success && result.data) {
            // 返回与 wup.plus 兼容的格式
            return JSON.stringify({
                title: result.data.title || '',
                description: result.data.description || '',
                url: result.data.url || link,
                image: result.data.image || '',
                mediaType: result.data.mediaType || 'website',
                siteName: result.data.siteName || ''
            });
        }
        
        return JSON.stringify({ error: result.error || 'Preview failed' });
    } catch (error) {
        console.error("获取链接预览失败:", error);
        return JSON.stringify({ error: error.message });
    }
}

/**
 * 获取图片并转换为 base64
 */
async function getImageBase64(imageUrl) {
    try {
        const encodedUrl = encodeURIComponent(imageUrl);
        const response = await fetch(`${PROXY_API_BASE}/preview/image/${encodedUrl}`);
        const result = await response.json();
        
        if (result.success && result.data) {
            return JSON.stringify({
                base64: result.data.base64,
                contentType: result.data.contentType,
                size: result.data.size
            });
        }
        
        return JSON.stringify({ error: result.error || 'Image download failed' });
    } catch (error) {
        console.error("获取图片失败:", error);
        return JSON.stringify({ error: error.message });
    }
}

/**
 * 获取公共群组列表
 */
async function getPublicGroups(query, direction) {
    try {
        const response = await fetch(`${PROXY_API_BASE}/public-groups?&c=${query}&d=${direction}`);
        const data = await response.text();
        return data;
    } catch (error) {
        console.error("获取公共群组失败:", error);
        return null;
    }
}

/**
 * 获取所有群组总数
 */
async function getTotalGroups(query) {
    try {
        const response = await fetch(`${PROXY_API_BASE}/grupos-total/?c=${query}`);
        const data = await response.text();
        return data;
    } catch (error) {
        console.error("获取群组总数失败:", error);
        return null;
    }
}

/**
 * 获取群组详情
 */
async function getGroupDetails(groupId) {
    try {
        const response = await fetch(`${PROXY_API_BASE}/bf/${groupId}`);
        const data = await response.text();
        return data;
    } catch (error) {
        console.error("获取群组详情失败:", error);
        return null;
    }
}

/**
 * Webhook相关操作
 */
async function createWebhook(id, cellphone) {
    try {
        const response = await fetch(`${PROXY_API_BASE}/webhook/${id}`, {
            method: "POST",
            headers: {
                "Accept": "application/json, text/plain, */*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({cellphone})
        });
        const data = await response.text();
        return data;
    } catch (error) {
        console.error("创建Webhook失败:", error);
        return null;
    }
}

async function deleteWebhook(id) {
    try {
        const response = await fetch(`${PROXY_API_BASE}/webhook/${id}`, {
            method: "DELETE",
            headers: {
                "Accept": "application/json, text/plain, */*",
                "Content-Type": "application/json"
            }
        });
        return true;
    } catch (error) {
        console.error("删除Webhook失败:", error);
        return false;
    }
}

async function verifyWebhook(id) {
    try {
        const response = await fetch(`${PROXY_API_BASE}/webhook/${id}`);
        const data = await response.text();
        const parsed = JSON.parse(data);
        
        if (parsed.newmsg !== "off" && parsed.action && parsed.type && 
            parsed.content && parsed.phone && parsed.cellphone) {
            return data;
        }
        return "off";
    } catch (error) {
        console.error("验证Webhook失败:", error);
        return "off";
    }
}

/**
 * Flow流程操作
 */
async function getFlow(id) {
    try {
        const response = await fetch(`${PROXY_API_BASE}/s_flow/${id}`);
        const data = await response.text();
        return data;
    } catch (error) {
        console.error("获取Flow失败:", error);
        return null;
    }
}

async function saveFlow(id, drawflow, msgsalvas) {
    try {
        await fetch(`${PROXY_API_BASE}/s_flow/${id}`, {
            method: "POST",
            headers: {
                "Accept": "application/json, text/plain, */*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({drawflow, msgsalvas})
        });
        return true;
    } catch (error) {
        console.error("保存Flow失败:", error);
        return false;
    }
}

/**
 * 设备管理
 */
async function connectDevice(number, lid) {
    try {
        const response = await fetch(`${PROXY_API_BASE}/s_conecta/${number}?lid=${lid}`);
        const data = await response.json();
        return {
            resposta: data.qr,
            numero: data.number || "",
            online: data.online
        };
    } catch (error) {
        console.error("连接设备失败:", error);
        return null;
    }
}

async function disconnectDevice(number) {
    try {
        await fetch(`${PROXY_API_BASE}/s_desconecta/${number}`);
        return true;
    } catch (error) {
        console.error("断开设备失败:", error);
        return false;
    }
}

async function getQRCode(number) {
    try {
        const response = await fetch(`${PROXY_API_BASE}/loginb/${number}`);
        const data = await response.json();
        return data.qr;
    } catch (error) {
        console.error("获取二维码失败:", error);
        return null;
    }
}

/**
 * 克隆语音
 */
async function createVoiceClone(number, lid, name, audios) {
    try {
        const response = await fetch(`${PROXY_API_BASE}/s_criavoz/${number}`, {
            method: "POST",
            headers: {
                "Accept": "application/json, text/plain, */*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({lid, name, audios})
        });
        const data = await response.json();
        return data;
    } catch (error) {
        console.error("创建克隆语音失败:", error);
        return null;
    }
}

async function deleteVoiceClone(number, lid) {
    try {
        await fetch(`${PROXY_API_BASE}/s_deletavoz/${number}`, {
            method: "POST",
            headers: {
                "Accept": "application/json, text/plain, */*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({lid})
        });
        return true;
    } catch (error) {
        console.error("删除克隆语音失败:", error);
        return false;
    }
}

/**
 * 发送按钮消息
 */
async function sendButtonMessage(number, content, to, buttons, filename, type, file, img) {
    try {
        await fetch(`${PROXY_API_BASE}/enviabotao/${number}`, {
            method: "POST",
            headers: {
                "Accept": "application/json, text/plain, */*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                number, content, to, buttons, filename, type, file, img
            })
        });
        return true;
    } catch (error) {
        console.error("发送按钮消息失败:", error);
        return false;
    }
}

// =============================================================================
// 辅助工具函数
// =============================================================================

/**
 * 重新加载所有WhatsApp Web标签页
 */
function reloadWhatsAppTabs() {
    console.log("reload whatsapp ~~~~~~~~~~~~~~~~~~~~~~~~")
    chrome.tabs.query({url: "*://web.whatsapp.com/*"}, function(tabs) {
        if (tabs && tabs.length > 0) {
            for (let i = 0; i < tabs.length; i++) {
                chrome.tabs.remove(tabs[i].id);
            }
        }
    });
    
    chrome.tabs.create({url: "https://web.whatsapp.com"}, function(tab) {
        console.log("WhatsApp Web已重新打开");
    });
}

/**
 * 关闭并重新打开WhatsApp Web
 */
function closeAndReopenWhatsApp() {
    chrome.tabs.query({url: "*://web.whatsapp.com/*"}, function(tabs) {
        if (tabs && tabs.length > 0) {
            for (let i = 0; i < tabs.length; i++) {
                chrome.tabs.remove(tabs[i].id);
            }
        }
    });
    
    chrome.tabs.create({url: "https://web.whatsapp.com"}, function(tab) {
        // 清理服务工作者
        chrome.browsingData.remove(
            {origins: ["https://web.whatsapp.com"]},
            {
                cacheStorage: true,
                cookies: false,
                fileSystems: false,
                indexedDB: false,
                localStorage: false,
                serviceWorkers: true,
                webSQL: false
            },
            function() {
                // 重新加载页面
                setTimeout(() => {
                    chrome.tabs.query({url: "*://web.whatsapp.com/*"}, function(tabs) {
                        if (tabs && tabs.length > 0) {
                            for (let i = 0; i < tabs.length; i++) {
                                chrome.tabs.reload(tabs[i].id, {bypassCache: true});
                                console.log("#>> 重新加载标签页:", tabs[i].id);
                            }
                        }
                    });
                }, 1000);
            }
        );
    });
}

/**
 * 获取WhatsApp Web标签页
 */
function getWhatsAppTab(callback) {
    chrome.tabs.query({
        currentWindow: true,
        url: "https://web.whatsapp.com/*"
    }, function(tabs) {
        if (tabs.length === 0) {
            chrome.tabs.create({url: "https://web.whatsapp.com/"}, callback);
        } else {
            chrome.tabs.update(tabs[0].id, {selected: true}, callback);
        }
    });
}

/**
 * 将URL转换为Data URL
 */
function toDataUrl(url, callback) {
    fetch(url)
        .then(response => response.blob())
        .then(function(blob) {
            const reader = new FileReader();
            reader.onloadend = function() {
                callback(reader.result);
            };
            reader.readAsDataURL(blob);
        })
        .catch(error => {
            console.error("转换图片失败:", error);
        });
}

// =============================================================================
// 消息监听器（主通信中心）
// =============================================================================

chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    const tipo = request.tipo || request.type || request.action;
    
    // 异步处理消息
    (async () => {
        try {
            switch (tipo) {
                // ===== 网络规则更新 =====
                case "deixaAcontecerNaturalmente":
                    const result = await updateDynamicRules();
                    sendResponse({success: true, result: result});
                    return true;
                
                // ===== 代理网络设置 =====
                case "seta-proxy":
                    setProxyNetwork(request.ip);
                    return true;
                
                case "pega-proxy":
                    const proxyData = await getProxyList(request.lid);
                    return proxyData;
                
                // ===== 浏览数据清理 =====
                case "limpageral":
                    clearWhatsAppCache();
                    return true;
                
                case "limpatudo":
                    clearWhatsAppServiceWorkers();
                    return true;
                
                // ===== Google Contacts =====
                case "getuserinfo":
                    const userInfo = await getUserInfo(request.interactive);
                    return {resposta: JSON.stringify(userInfo)};
                
                case "salvacontato":
                    const saveResult = await saveContactToGoogle(request.name, request.number);
                    return {resposta: saveResult};
                
                case "logoutallgcontacts":
                    await logoutAllGoogleContacts();
                    return true;
                
                // ===== IP信息 =====
                case "myipdata":
                    const ipData = await getMyIPData();
                    return {resposta: ipData};
                
                // ===== 许可证 =====
                case "license":
                case "licensesalva":
                    const licenseData = await verifyLicense(request.license);
                    return {resposta: licenseData};
                
                // ===== 语音相关 =====
                case "voice":
                    const voiceData = await textToVoice(request.texto, request.voz);
                    return {resposta: voiceData, time: request.time};
                
                case "transcreve":
                    const transcribeData = await transcribeAudio(request.b64);
                    return {resposta: transcribeData};
                
                case "pttext":
                    const pttData = await pttToText(request.file);
                    return {resposta: pttData};
                
                case "cria-voz-clonada":
                    const voiceClone = await createVoiceClone(
                        request.number, request.lid, request.name, request.audios
                    );
                    return {json: voiceClone};
                
                case "deleta-voz-clonada":
                    await deleteVoiceClone(request.number, request.lid);
                    return true;
                
                // ===== 文件上传 =====
                case "fazupload":
                    const uploadData = await uploadFile(
                        request.number, request.filename, request.type, request.file
                    );
                    return {resposta: uploadData};
                
                // ===== 链接预览 =====
                case "linkpreview":
                    const previewData = await getLinkPreview(request.link);
                    return {resposta: previewData};
                
                case "getimagebase64":
                    const imageBase64 = await getImageBase64(request.url);
                    return {resposta: imageBase64};
                
                // ===== 群组相关 =====
                case "api-restaga-grupos":
                    const groupsData = await getPublicGroups(request.msg, request.dir);
                    return {resposta: groupsData};
                
                case "api-resgata-todos-grupos":
                    const totalGroupsData = await getTotalGroups(request.msg);
                    return {resposta: totalGroupsData};
                
                case "api-grupos-publicos":
                    const groupDetails = await getGroupDetails(request.groupid);
                    return {resposta: groupDetails};
                
                // ===== Webhook =====
                case "criawebhook":
                    const webhookData = await createWebhook(request.id, request.numero);
                    return {resposta: webhookData};
                
                case "deletawebhook":
                    await deleteWebhook(request.id);
                    return true;
                
                case "verificawebhook":
                    const verifyData = await verifyWebhook(request.id);
                    return {resposta: verifyData};
                
                case "enviawebhook":
                    const webhookResponse = await fetch(request.url, {
                        method: "POST",
                        headers: {
                            "Accept": "application/json, text/plain, */*",
                            "Content-Type": "application/json"
                        },
                        body: request.body
                    });
                    const webhookResult = await webhookResponse.text();
                    return {resposta: webhookResult};
                
                // ===== Flow流程 =====
                case "flow":
                    const flowData = await getFlow(request.id);
                    return {resposta: flowData};
                
                case "salvaflow":
                    await saveFlow(request.id, request.drawflow, request.msgsalvas);
                    return true;
                
                case "msg_teste":
                    const testResponse = await fetch(
                        `${PROXY_API_BASE}/s_pergunta/${request.id}?lid=${request.lid}`,
                        {
                            method: "POST",
                            headers: {
                                "Accept": "application/json, text/plain, */*",
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({text: request.text})
                        }
                    );
                    const testData = await testResponse.text();
                    return {resposta: testData};
                
                // ===== 设备管理 =====
                case "add-dispositivo":
                    const deviceData = await connectDevice(request.number, request.lid);
                    return deviceData;
                
                case "remove-dispositivo":
                    await disconnectDevice(request.number);
                    return true;
                
                case "busca-dispositivo":
                    const searchData = await connectDevice(request.number, request.lid);
                    return {resposta: searchData};
                
                case "qrcode":
                case "qrcode_numeroconectado":
                    const qrCode = await getQRCode(request.number);
                    return {resposta: qrCode};
                
                // ===== 按钮消息 =====
                case "enviabotao":
                    await sendButtonMessage(
                        request.number, request.content, request.to,
                        request.buttons, request.filename, request.type,
                        request.file, request.img
                    );
                    return true;
                
                // ===== 图片分享 =====
                case "enviaIMG":
                    getWhatsAppTab(function(tab) {
                        toDataUrl(request.msg, function(dataUrl) {
                            chrome.tabs.sendMessage(tab.id, {
                                type: "compartilha",
                                tipo: "image",
                                data: dataUrl
                            });
                        });
                    });
                    return true;
                
                // ===== GLI/WRI相关 =====
                case "gli":
                    const gliResponse = await fetch(`${PROXY_API_BASE}/gli/${request.id}`, {
                        method: "PUT",
                        headers: {
                            "Accept": "application/json, text/plain, */*",
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({cellphone: request.numero})
                    });
                    const gliData = await gliResponse.text();
                    return {resposta: gliData};
                
                case "gli2":
                    const wriResponse = await fetch(`${PROXY_API_BASE}/wri/${request.id}`, {
                        method: "PUT",
                        headers: {
                            "Accept": "application/json, text/plain, */*",
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({cellphone: request.numero})
                    });
                    const wriData = await wriResponse.text();
                    return {resposta: wriData};
                
                // ===== 群组链接聚合器 =====
                case "criaagrupador":
                    const agrupadorResponse = await fetch(`${PROXY_API_BASE}/gl/${request.id}`, {
                        method: "POST",
                        headers: {
                            "Accept": "application/json, text/plain, */*",
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({cellphone: request.numero})
                    });
                    const agrupadorData = await agrupadorResponse.text();
                    return {resposta: agrupadorData};
                
                case "envialinkagrupador":
                    await fetch(`${PROXY_API_BASE}/gl/${request.id}`, {
                        method: "POST",
                        headers: {
                            "Accept": "application/json, text/plain, */*",
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            cellphone: request.numero,
                            linkgrupos: request.linkgrupos
                        })
                    });
                    return true;
                
                case "deletaagrupador":
                    await fetch(`${PROXY_API_BASE}/groupslink/${request.id}`, {
                        method: "DELETE",
                        headers: {
                            "Accept": "application/json, text/plain, */*",
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({cellphone: request.numero})
                    });
                    return true;
                
                // ===== Smart Webhook =====
                case "criawebhookpersonal":
                    await fetch(`${PROXY_API_BASE}/smart-webhook/${request.id}`, {
                        method: "POST",
                        headers: {
                            "Accept": "application/json, text/plain, */*",
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({cellphone: request.numero})
                    });
                    return true;
                
                case "salvaparametroswebhookpersonal":
                    await fetch(`${PROXY_API_BASE}/smart-webhook/${request.id}`, {
                        method: "POST",
                        headers: {
                            "Accept": "application/json, text/plain, */*",
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            cellphone: request.numero,
                            parametros: request.parametros
                        })
                    });
                    return true;
                
                case "deletawebhookpersonal":
                    await fetch(`${PROXY_API_BASE}/smart-webhook/${request.id}`, {
                        method: "DELETE",
                        headers: {
                            "Accept": "application/json, text/plain, */*",
                            "Content-Type": "application/json"
                        }
                    });
                    return true;
                
                case "verificawebhookpersonal":
                    const smartWebhookResponse = await fetch(`${PROXY_API_BASE}/smart-webhook/${request.id}`);
                    const smartWebhookData = await smartWebhookResponse.text();
                    const smartWebhookParsed = JSON.parse(smartWebhookData);
                    if (smartWebhookParsed.newmsg !== "off" && 
                        smartWebhookParsed.content && 
                        smartWebhookParsed.cellphone) {
                        return {resposta: smartWebhookData};
                    }
                    return {resposta: "off"};
                
                // ===== Smart WH (第二版) =====
                case "criasmartrsmwh":
                case "criawebhookpersonal2":
                    await fetch(`${PROXY_API_BASE}/smart-wh/${request.id}`, {
                        method: "POST",
                        headers: {
                            "Accept": "application/json, text/plain, */*",
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({cellphone: request.numero})
                    });
                    return true;
                
                case "salvaparametroswebhookpersonal2":
                    await fetch(`${PROXY_API_BASE}/smart-wh/${request.id}`, {
                        method: "POST",
                        headers: {
                            "Accept": "application/json, text/plain, */*",
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            cellphone: request.numero,
                            parametros: request.parametros,
                            msgsalvas: request.msgsalvas
                        })
                    });
                    return true;
                
                case "deletawebhookpersonal2":
                    await fetch(`${PROXY_API_BASE}/smart-wh/${request.id}`, {
                        method: "DELETE",
                        headers: {
                            "Accept": "application/json, text/plain, */*",
                            "Content-Type": "application/json"
                        }
                    });
                    return true;
                
                case "verificawebhookpersonal2":
                    const smartWh2Response = await fetch(`${PROXY_API_BASE}/smart-wh/${request.id}`);
                    const smartWh2Data = await smartWh2Response.text();
                    const smartWh2Parsed = JSON.parse(smartWh2Data);
                    if (smartWh2Parsed.newmsg !== "off" && 
                        smartWh2Parsed.content && 
                        smartWh2Parsed.cellphone) {
                        return {resposta: smartWh2Data};
                    }
                    return {resposta: "off"};
                
                // ===== 个性化数据 =====
                case "pegapersonalia":
                    const personaliaResponse = await fetch(`${PROXY_API_BASE}/s_personal/${request.id}`);
                    const personaliaData = await personaliaResponse.text();
                    return {resposta: personaliaData};
                
                case "salvapersonalia":
                    await fetch(`${PROXY_API_BASE}/s_personal/${request.id}`, {
                        method: "POST",
                        headers: {
                            "Accept": "application/json, text/plain, */*",
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({data: request.data})
                    });
                    return true;
                
                // ===== 群组安装检查 =====
                case "getgrouppublic":
                    chrome.management.getSelf(function(info) {
                        if (info.installType !== "normal") {
                            sendResponse({resposta: "grupo-lotado1"});
                        }
                    });
                    return true;
                
                // ===== 兼容性消息 =====
                case "BlackOn":
                    return {black: true, success: true};
                
                case "test":
                    return {success: true, message: "Extension is working!"};
                
                // ===== 自动更新相关 =====
                case "checkUpdate":
                    try {
                        const updateResult = await performUpdateCheck();
                        return { success: true, data: updateResult };
                    } catch (updateError) {
                        console.error('[UpdateChecker] 检查更新失败:', updateError);
                        return { success: false, error: updateError.message };
                    }
                
                case "getUpdateStatus":
                    try {
                        const statusResult = await chrome.storage.local.get(['updateAvailable', 'latestVersionInfo', 'lastCheckTime']);
                        return {
                            success: true,
                            data: {
                                updateAvailable: statusResult.updateAvailable || false,
                                latestVersionInfo: statusResult.latestVersionInfo || null,
                                lastCheckTime: statusResult.lastCheckTime || null,
                                currentVersion: chrome.runtime.getManifest().version
                            }
                        };
                    } catch (statusError) {
                        return { success: false, error: statusError.message };
                    }
                
                case "applyUpdate":
                    try {
                        await chrome.storage.local.set({ updateAvailable: false });
                        return { success: true };
                    } catch (applyError) {
                        return { success: false, error: applyError.message };
                    }
                
                case "getUpdateHistory":
                    try {
                        const historyResult = await chrome.storage.local.get(['updateHistory']);
                        return {
                            success: true,
                            data: historyResult.updateHistory || []
                        };
                    } catch (historyError) {
                        return { success: false, error: historyError.message };
                    }
                
                default:
                    console.warn("未知消息类型:", tipo);
                    return {success: false, message: "Unknown request type"};
            }
        } catch (error) {
            console.error(`处理消息 "${tipo}" 时出错:`, error);
            return {success: false, error: error.message};
        }
    })().then(sendResponse);
    
    return true; // 保持消息通道开放以支持异步响应
});

// =============================================================================
// 扩展图标点击处理
// =============================================================================

chrome.action.onClicked.addListener(function(tab) {
    const query = {url: "*://web.whatsapp.com/*"};
    chrome.tabs.query(query, function(tabs) {
        if (tabs && tabs.length > 0) {
            // 发送消息到所有WhatsApp标签页
            for (let i = 0; i < tabs.length; i++) {
                chrome.tabs.sendMessage(tabs[i].id, {type: "setblack"});
                chrome.tabs.update(tabs[i].id, {selected: true});
            }
        } else {
            // 创建新的WhatsApp标签页
            chrome.tabs.create({url: "https://web.whatsapp.com"});
        }
    });
});

// =============================================================================
// 右键菜单
// =============================================================================

// 多语言支持
var lng = "en";
var linguas = {};

function setlng() {
    const browserLng = navigator.language.split(/[^a-z]/)[0].toLowerCase();
    return ["en", "fr", "es", "pt", "zh"].includes(browserLng) ? browserLng : "en";
}

lng = setlng();

// 多语言文本 (Task 1.10: 添加中文支持)
linguas.share_site = {
    en: "Share website on WhatsApp",
    fr: "Partager le site Web sur WhatsApp",
    es: "Compartir sitio web en WhatsApp",
    pt: "Compartilhar site no WhatsApp",
    zh: "分享网站到WhatsApp"
};

linguas.share_text = {
    en: "Share text on WhatsApp",
    fr: "Partager du texte sur WhatsApp",
    es: "Compartir texto en WhatsApp",
    pt: "Compartilhar texto no WhatsApp",
    zh: "分享文本到WhatsApp"
};

linguas.share_link = {
    en: "Share link on WhatsApp",
    fr: "Partager le lien sur WhatsApp",
    es: "Compartir enlace en WhatsApp",
    pt: "Compartilhar link no WhatsApp",
    zh: "分享链接到WhatsApp"
};

linguas.share_image = {
    en: "Share image on WhatsApp",
    fr: "Partager l'image sur WhatsApp",
    es: "Compartir imagen en WhatsApp",
    pt: "Compartilhar imagem no WhatsApp",
    zh: "分享图片到WhatsApp"
};

linguas.share_sticker = {
    en: "Share image as sticker on WhatsApp",
    fr: "Partager l'image sous forme d'autocollant sur WhatsApp",
    es: "Compartir imagen como pegatina en WhatsApp",
    pt: "Compartilhar imagem como figurinha no WhatsApp",
    zh: "作为贴纸分享到WhatsApp"
};

linguas.limpar_cache = {
    en: "Clear WhatsApp Web cache",
    fr: "Effacer le cache WhatsApp Web",
    es: "Borrar caché de WhatsApp Web",
    pt: "Limpar cache WhatsApp Web",
    zh: "清除WhatsApp Web缓存"
};

// 上下文菜单处理对象
main.context = {
    clickHandlerGeneric: function(action, data, tipo) {
        getWhatsAppTab(function(tab) {
            if (tipo === "image" || tipo === "sticker") {
                toDataUrl(data, function(dataUrl) {
                    chrome.tabs.sendMessage(tab.id, {
                        type: "compartilha",
                        tipo: tipo,
                        data: dataUrl
                    });
                });
            } else {
                chrome.tabs.sendMessage(tab.id, {
                    type: "compartilha",
                    tipo: tipo,
                    data: data
                });
            }
        });
    },
    
    clickHandlerGeneric2: function() {
        clearWhatsAppCache();
    },
    
    clickHandlerPage: function(info) {
        main.context.clickHandlerGeneric("message", info.pageUrl, "page");
    },
    
    clickHandlerText: function(info) {
        main.context.clickHandlerGeneric("message", info.selectionText, "selection");
    },
    
    clickHandlerLink: function(info) {
        main.context.clickHandlerGeneric("message", info.linkUrl, "link");
    },
    
    clickHandlerImage: function(info) {
        main.context.clickHandlerGeneric("media", info.srcUrl, "image");
    },
    
    clickHandlerSticker: function(info) {
        main.context.clickHandlerGeneric("media", info.srcUrl, "sticker");
    }
};

// 安装时创建右键菜单
chrome.runtime.onInstalled.addListener(function(details) {
    console.log("WhatsUp+ 扩展已安装/更新");
    
    if (chrome.contextMenus) {
        // 创建多个上下文菜单项
        // 注意：已移除 share_site (分享网站) 和 limpar_cache (清除缓存) 菜单项
        
        chrome.contextMenus.create({
            title: linguas.share_text[lng],
            contexts: ["selection"],
            id: "selection"
        }, () => chrome.runtime.lastError);
        
        chrome.contextMenus.create({
            title: linguas.share_link[lng],
            contexts: ["link"],
            id: "link"
        }, () => chrome.runtime.lastError);
        
        chrome.contextMenus.create({
            title: linguas.share_image[lng],
            contexts: ["image"],
            id: "image"
        }, () => chrome.runtime.lastError);
        
        chrome.contextMenus.create({
            title: linguas.share_sticker[lng],
            contexts: ["image"],
            id: "stick"
        }, () => chrome.runtime.lastError);
    }
    
    // 首次安装时，获取并应用网络规则
    updateNetworkRules();
});

// 右键菜单点击事件监听
chrome.contextMenus.onClicked.addListener(info => {
    switch (info.menuItemId) {
        case "selection":
            main.context.clickHandlerGeneric("message", info.selectionText, "selection");
            break;
        case "link":
            main.context.clickHandlerGeneric("message", info.linkUrl, "link");
            break;
        case "image":
            main.context.clickHandlerGeneric("media", info.srcUrl, "image");
            break;
        case "stick":
            main.context.clickHandlerGeneric("media", info.srcUrl, "sticker");
            break;
    }
});

// =============================================================================
// 定时消息 - Alarms 监听器
// =============================================================================

/**
 * Alarms 监听器 - 处理定时消息
 */
chrome.alarms.onAlarm.addListener((alarm) => {
    console.log('⏰ Alarm triggered:', alarm.name);
    
    // 检查是否是定时消息的alarm
    if (alarm.name.startsWith('scheduled_msg_')) {
        const scheduleId = alarm.name.replace('scheduled_msg_', '');
        console.log('📨 Processing scheduled message:', scheduleId);
        
        // 向所有WhatsApp Web标签页发送消息
        chrome.tabs.query({ url: "*://web.whatsapp.com/*" }, (tabs) => {
            tabs.forEach(tab => {
                chrome.tabs.sendMessage(tab.id, {
                    type: 'scheduled-message-alarm-triggered',
                    scheduleId: scheduleId
                }, (response) => {
                    if (chrome.runtime.lastError) {
                        console.error('❌ Failed to send alarm message:', chrome.runtime.lastError);
                    } else {
                        console.log('✅ Alarm message sent to tab:', tab.id);
                    }
                });
            });
        });
    }
});

/**
 * 监听来自content script的定时消息设置请求
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'setup-scheduled-messages-alarm-listener') {
        console.log('✅ Scheduled messages alarm listener setup confirmed');
        sendResponse({ success: true });
        return true;
    }
});

// =============================================================================
// API消息处理器
// =============================================================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  
  // 代理网络 - 获取代理列表
  if (message.tipo === 'pega-proxy') {
    (async () => {
      try {
        const data = await callProxyAPI('/proxys/', {
          method: 'POST',
          body: JSON.stringify({lid: message.lid || ''})
        });
        
        sendResponse({
          ip: data.ip || null,
          online: localStorage.proxy ? true : false,
          pais: data.pais || null,
          lista: data.lista || []
        });
      } catch (error) {
        sendResponse({
          ip: null,
          online: false,
          pais: null,
          lista: [],
          error: error.message
        });
      }
    })();
    return true;
  }
  
  // 代理网络 - 设置代理IP
  if (message.tipo === 'seta-proxy') {
    setProxyNetwork(message.ip);
    sendResponse({success: true});
    return true;
  }
  
  // 许可证管理 - 验证许可证
  if (message.tipo === 'license') {
    (async () => {
      try {
        const data = await callLocalAPI(`/license/${message.license}`);
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // 许可证管理 - 增加设备计数
  if (message.tipo === 'increment-device') {
    (async () => {
      try {
        const data = await callLocalAPI(`/license/${message.license}/increment`, {
          method: 'POST'
        });
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // 许可证管理 - 减少设备计数
  if (message.tipo === 'decrement-device') {
    (async () => {
      try {
        const data = await callLocalAPI(`/license/${message.license}/decrement`, {
          method: 'POST'
        });
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // Webhook管理 - 创建Webhook
  if (message.tipo === 'criawebhook') {
    (async () => {
      try {
        const data = await callLocalAPI(`/webhook/${message.id}`, {
          method: 'POST',
          body: JSON.stringify({
            cellphone: message.numero,
            webhook_url: message.webhook_url || '',
            events: ['message', 'status']
          })
        });
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // Webhook管理 - 删除Webhook
  if (message.tipo === 'deletawebhook') {
    (async () => {
      try {
        const data = await callLocalAPI(`/webhook/${message.id}`, {
          method: 'DELETE'
        });
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // Webhook管理 - 验证Webhook
  if (message.tipo === 'verificawebhook') {
    (async () => {
      try {
        const data = await callLocalAPI(`/webhook/${message.id}`);
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // Webhook管理 - 创建Smart Webhook
  if (message.tipo === 'criasmartrsmwh') {
    (async () => {
      try {
        const data = await callLocalAPI(`/smart-webhook/smart/${message.id}`, {
          method: 'POST',
          body: JSON.stringify({
            cellphone: message.numero,
            webhook_url: message.webhook_url || '',
            config: message.config || {}
          })
        });
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // 文件管理 - 上传文件
  if (message.tipo === 'fazupload') {
    (async () => {
      try {
        const formData = new FormData();
        formData.append('file', message.file);
        formData.append('cellphone', message.number || '');
        
        // 注意：文件上传不使用callLocalAPI（因为是FormData）
        const response = await fetch(`${API_BASE}/upload-files-wup/`, {
          method: 'POST',
          body: formData
        });
        
        const data = await response.json();
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // 文件管理 - 语音转文字
  if (message.tipo === 'pttext') {
    (async () => {
      try {
        const data = await callLocalAPI('/voice/transcribe', {
          method: 'POST',
          body: JSON.stringify({
            audio_data: message.file
          })
        });
        sendResponse(data);
      } catch (error) {
        sendResponse({
          success: false,
          error: error.message
        });
      }
    })();
    return true;
  }
  
  // 群组管理 - 获取公共群组列表
  if (message.tipo === 'api-grupos-publicos') {
    (async () => {
      try {
        const query = message.query || '';
        const data = await callLocalAPI(`/public-groups?c=${encodeURIComponent(query)}&limit=20`);
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // 群组管理 - 获取群组总数
  if (message.tipo === 'get-group-list-total') {
    (async () => {
      try {
        const query = message.query || '';
        const data = await callLocalAPI(`/grupos-total/?c=${encodeURIComponent(query)}`);
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // 群组管理 - 获取群组详情
  if (message.tipo === 'get-group-detail') {
    (async () => {
      try {
        const data = await callLocalAPI(`/bf/${message.groupid}`);
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // 消息功能 - 发送按钮消息
  if (message.tipo === 'enviabotao') {
    (async () => {
      try {
        const data = await callLocalAPI(`/enviabotao/${message.number}`, {
          method: 'POST',
          body: JSON.stringify({
            text: message.content,
            footer: 'Powered by WhatsUp+',
            buttons: message.buttons,
            file: message.file,
            filename: message.filename
          })
        });
        sendResponse(data);
      } catch (error) {
        sendResponse({
          success: false,
          error: error.message
        });
      }
    })();
    return true;
  }
  
  // 消息功能 - 测试消息
  if (message.tipo === 'msg_teste') {
    (async () => {
      try {
        const data = await callLocalAPI(`/s_pergunta/${message.id}?lid=${message.lid || ''}`, {
          method: 'POST',
          body: JSON.stringify({
            cellphone: message.id,
            message: message.text
          })
        });
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // 个人数据 - 获取个人数据
  if (message.tipo === 'get-personal-data') {
    (async () => {
      try {
        const data = await callLocalAPI(`/s_personal/${message.id}`);
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // 个人数据 - 保存个人数据
  if (message.tipo === 'save-personal-data') {
    (async () => {
      try {
        const data = await callLocalAPI(`/s_personal/${message.id}`, {
          method: 'POST',
          body: JSON.stringify({
            cellphone: message.cellphone,
            settings: message.settings || {},
            preferences: message.preferences || {},
            custom_data: message.custom_data || {}
          })
        });
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // Flow管理 - 获取Flow
  if (message.tipo === 'get-flow') {
    (async () => {
      try {
        const data = await callLocalAPI(`/s_flow/${message.id}`);
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
  // 语音功能 - 文字转语音
  if (message.tipo === 'tts') {
    (async () => {
      try {
        const data = await callLocalAPI('/voice/tts', {
          method: 'POST',
          body: JSON.stringify({
            text: message.text,
            voice_id: message.voice_id || 'en-US-1'
          })
        });
        sendResponse(data);
      } catch (error) {
        sendResponse({
          success: false,
          error: error.message
        });
      }
    })();
    return true;
  }
  
  // 统计分析 - 获取消息统计
  if (message.tipo === 'get-message-stats') {
    (async () => {
      try {
        const cellphone = message.cellphone || '';
        const data = await callLocalAPI(`/stats/messages?cellphone=${encodeURIComponent(cellphone)}`);
        sendResponse({resposta: JSON.stringify(data)});
      } catch (error) {
        sendResponse({
          resposta: JSON.stringify({
            success: false,
            error: error.message
          })
        });
      }
    })();
    return true;
  }
  
});

// =============================================================================
// 扩展初始化完成
// =============================================================================

// =============================================================================
// 网络层隐私拦截 - 使用 declarativeNetRequest（参考原版 WhatsUp）
// =============================================================================

/**
 * 应用已读回执拦截规则
 * 参考原版 WhatsUp 的实现，通过 declarativeNetRequest 在网络层拦截
 */
async function applyReadReceiptBlockingRules() {
    console.log('🔒 开始应用已读回执拦截规则（网络层）...');
    
    try {
        // 获取当前规则
        const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
        console.log('当前动态规则数量:', existingRules.length);
        
        // 定义已读回执拦截规则（基于原版 WhatsUp 配置）
        // 
        // 原版策略：移除CSP限制，使自定义脚本能够拦截已读回执
        const privacyRules = [
            // 规则1：移除 Content-Security-Policy（参考原版 type="p" 规则）
            {
                id: 9001,
                priority: 10,
                action: {
                    type: "modifyHeaders",
                    responseHeaders: [
                        { operation: "remove", header: "Content-Security-Policy" },
                        { operation: "remove", header: "Content-Security-Policy-Report-Only" }
                    ]
                },
                condition: {
                    initiatorDomains: ["web.whatsapp.com"],
                    resourceTypes: ["main_frame", "sub_frame", "xmlhttprequest", "script", "image", "other"]
                }
            },
            // 规则2：移除 Permissions-Policy 和其他限制性头
            {
                id: 9002,
                priority: 10,
                action: {
                    type: "modifyHeaders",
                    responseHeaders: [
                        { operation: "remove", header: "Permissions-Policy" },
                        { operation: "remove", header: "Cross-Origin-Embedder-Policy" }
                    ]
                },
                condition: {
                    initiatorDomains: ["web.whatsapp.com"],
                    resourceTypes: ["main_frame", "sub_frame", "xmlhttprequest", "script", "image", "other"]
                }
            },
            // 规则3：设置宽松的 CORS（参考原版最后一条规则）
            {
                id: 9003,
                priority: 10,
                action: {
                    type: "modifyHeaders",
                    responseHeaders: [
                        {
                            operation: "set",
                            header: "Access-Control-Allow-Origin",
                            value: "*"
                        }
                    ]
                },
                condition: {
                    initiatorDomains: ["web.whatsapp.com"],
                    resourceTypes: ["main_frame", "sub_frame", "xmlhttprequest", "script", "image", "other"]
                }
            }
        ];
        
        // 移除旧规则并添加新规则
        await chrome.declarativeNetRequest.updateDynamicRules({
            removeRuleIds: privacyRules.map(r => r.id),
            addRules: privacyRules
        });
        
        console.log('✅ 已读回执拦截规则已应用（网络层）');
        console.log('规则数量:', privacyRules.length);
        
        return true;
        
    } catch (error) {
        console.error('❌ 应用拦截规则失败:', error);
        return false;
    }
}

/**
 * 移除已读回执拦截规则
 */
async function removeReadReceiptBlockingRules() {
    console.log('🔓 移除已读回执拦截规则...');
    
    try {
        await chrome.declarativeNetRequest.updateDynamicRules({
            removeRuleIds: [9001, 9002, 9003]
        });
        
        console.log('✅ 已读回执拦截规则已移除');
        return true;
    } catch (error) {
        console.error('❌ 移除拦截规则失败:', error);
        return false;
    }
}

/**
 * 监听来自 content script 的隐私设置更新
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // 隐私规则更新
    if (message.type === 'updatePrivacyRules') {
        console.log('📡 收到隐私规则更新请求:', message.settings);
        
        if (message.settings && message.settings.disableReadReceipts) {
            applyReadReceiptBlockingRules().then(success => {
                sendResponse({ success });
                
                // 重新加载 WhatsApp Web 标签页使规则生效
                chrome.tabs.query({ url: "*://web.whatsapp.com/*" }, (tabs) => {
                    tabs.forEach(tab => {
                        chrome.tabs.reload(tab.id);
                    });
                });
            });
        } else {
            removeReadReceiptBlockingRules().then(success => {
                sendResponse({ success });
            });
        }
        
        return true; // 异步响应
    }
});

/**
 * 扩展安装或更新时检查并应用规则
 */
chrome.runtime.onInstalled.addListener(async (details) => {
    console.log('🚀 扩展安装/更新事件:', details.reason);
    
    // Task 1.4: 初始化动态规则系统
    console.log('[DynamicRules] 扩展安装/更新，初始化动态规则...');
    await updateDynamicRules();
    
    // 检查 localStorage 中的设置
    const settings = await chrome.storage.local.get(['habilitatickazul']);
    if (settings.habilitatickazul === 'true') {
        console.log('✅ 检测到已启用已读回执禁用，应用网络层规则...');
        await applyReadReceiptBlockingRules();
    }
});

// 扩展启动时检查设置
(async () => {
    const settings = await chrome.storage.local.get(['habilitatickazul']);
    if (settings.habilitatickazul === 'true') {
        console.log('🔒 启动时检测到已启用已读回执禁用');
        await applyReadReceiptBlockingRules();
    }
})();

// =============================================================================
// 动态规则管理系统 (Task 1.2)
// =============================================================================

/**
 * 更新动态规则 - 核心函数
 * 负责管理所有declarativeNetRequest动态规则
 */
async function updateDynamicRules() {
    try {
        console.log('[DynamicRules] 开始更新动态规则...');
        
        // 1. 获取当前所有动态规则
        const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
        const existingRuleIds = existingRules.map(rule => rule.id);
        
        console.log(`[DynamicRules] 现有规则数量: ${existingRuleIds.length}`);
        
        // 2. 定义新规则集
        const newRules = [];
        
        // 3. 检查用户设置，决定是否添加隐私保护规则
        const settings = await chrome.storage.local.get(['habilitatickazul', 'proxy']);
        
        // 规则1: 阻止已读回执 (如果启用)
        if (settings.habilitatickazul === 'true') {
            newRules.push({
                id: 1,
                priority: 1,
                action: {
                    type: 'modifyHeaders',
                    responseHeaders: [
                        { header: 'X-WA-Read-Receipt', operation: 'remove' }
                    ]
                },
                condition: {
                    urlFilter: '*://web.whatsapp.com/*',
                    resourceTypes: ['xmlhttprequest']
                }
            });
            console.log('[DynamicRules] ✓ 添加规则: 已读回执拦截');
        }
        
        // 规则2-5: 代理相关规则 (如果配置了代理)
        if (settings.proxy) {
            console.log('[DynamicRules] ✓ 检测到代理配置:', settings.proxy);
        }
        
        // 4. 更新规则
        await chrome.declarativeNetRequest.updateDynamicRules({
            removeRuleIds: existingRuleIds,
            addRules: newRules
        });
        
        console.log(`[DynamicRules] ✅ 规则更新完成! 新规则数: ${newRules.length}`);
        return { success: true, count: newRules.length };
        
    } catch (error) {
        console.error('[DynamicRules] ❌ 更新失败:', error);
        throw error;
    }
}

/**
 * 应用单个动态规则
 */
async function applyDynamicRule(rule) {
    try {
        await chrome.declarativeNetRequest.updateDynamicRules({
            addRules: [rule]
        });
        console.log(`[DynamicRules] 已应用规则 #${rule.id}`);
    } catch (error) {
        console.error(`[DynamicRules] 应用规则失败:`, error);
        throw error;
    }
}

/**
 * 刷新所有WhatsApp标签页
 */
async function refreshWhatsAppTabs() {
    try {
        const tabs = await chrome.tabs.query({ url: '*://web.whatsapp.com/*' });
        console.log(`[DynamicRules] 找到 ${tabs.length} 个WhatsApp标签页`);
        
        for (const tab of tabs) {
            await chrome.tabs.reload(tab.id);
            console.log(`[DynamicRules] 已刷新标签页 #${tab.id}`);
        }
    } catch (error) {
        console.error('[DynamicRules] 刷新标签页失败:', error);
    }
}

// =============================================================================
// 自动更新检查系统 (Task 10.1)
// _需求: 3.1, 3.2, 3.3, 4.1_
// =============================================================================

const UPDATE_CHECK_ALARM_NAME = 'whatsup-update-check';
const UPDATE_CHECK_INTERVAL_MINUTES = 360; // 6小时
const UPDATE_CHECK_RETRY_MINUTES = 30; // 30分钟后重试

/**
 * 初始化更新检查定时器
 */
async function initUpdateAlarm() {
    try {
        // 检查是否已存在定时器
        const existingAlarm = await chrome.alarms.get(UPDATE_CHECK_ALARM_NAME);
        
        if (!existingAlarm) {
            // 创建定时器：首次延迟1分钟，之后每6小时检查一次
            chrome.alarms.create(UPDATE_CHECK_ALARM_NAME, {
                delayInMinutes: 1,
                periodInMinutes: UPDATE_CHECK_INTERVAL_MINUTES
            });
            console.log('[UpdateChecker] ✅ 更新检查定时器已创建');
        } else {
            console.log('[UpdateChecker] ℹ️ 更新检查定时器已存在');
        }
    } catch (error) {
        console.error('[UpdateChecker] ❌ 创建更新检查定时器失败:', error);
    }
}

/**
 * 处理更新检查定时器触发
 */
async function handleUpdateAlarm(alarm) {
    if (alarm.name !== UPDATE_CHECK_ALARM_NAME) return;
    
    console.log('[UpdateChecker] ⏰ 定时更新检查触发');
    
    try {
        const result = await performUpdateCheck();
        
        if (result.hasUpdate) {
            console.log('[UpdateChecker] 🆕 发现新版本:', result.latestVersion);
            // 保存更新状态，供 content script 查询
            await chrome.storage.local.set({
                updateAvailable: true,
                latestVersionInfo: result
            });
        }
    } catch (error) {
        console.error('[UpdateChecker] ❌ 更新检查失败:', error);
        // 30分钟后重试
        chrome.alarms.create(UPDATE_CHECK_ALARM_NAME + '-retry', {
            delayInMinutes: UPDATE_CHECK_RETRY_MINUTES
        });
    }
}

/**
 * 执行更新检查
 */
async function performUpdateCheck() {
    const currentVersion = chrome.runtime.getManifest().version;
    const apiBaseUrl = globalThis.API_CONFIG?.baseURL || 'https://test-whatsapp.traneasy.com.cn';
    
    console.log('[UpdateChecker] 🔍 检查更新，当前版本:', currentVersion);
    
    const response = await fetch(`${apiBaseUrl}/updates/check?currentVersion=${encodeURIComponent(currentVersion)}`, {
        method: 'GET',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        }
    });
    
    if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const result = await response.json();
    
    if (result.success && result.data) {
        return {
            hasUpdate: result.data.hasUpdate || false,
            currentVersion: currentVersion,
            latestVersion: result.data.latestVersion || null,
            updateType: result.data.updateType || 'full',
            changelog: result.data.changelog || '',
            downloadUrl: result.data.downloadUrl ? `${apiBaseUrl}${result.data.downloadUrl}` : null,
            fileSize: result.data.fileSize || 0,
            checksum: result.data.checksum || null,
            releaseDate: result.data.releaseDate || null
        };
    }
    
    return { hasUpdate: false, currentVersion };
}

// 监听定时器触发
chrome.alarms.onAlarm.addListener(handleUpdateAlarm);

// 扩展启动时初始化更新检查
initUpdateAlarm();

console.log("✅ WhatsUp+ Background Service Worker 已完全加载");
console.log("✅ 包含功能: 代理网络 | 网络请求拦截 | Google Contacts | 浏览数据清理 | API调用 | 定时消息 | 隐私拦截 | 动态规则 | 自动更新检查");
