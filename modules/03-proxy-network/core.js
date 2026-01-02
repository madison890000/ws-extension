/**
 * 代理网络模块 - 核心功能
 */

(function() {
    'use strict';

    // 模块状态
    window.ProxyNetworkCore = {
        // 当前状态
        isConnected: false,
        currentProxy: null,
        currentIP: null,
        proxyList: [],
        
        /**
         * 初始化模块
         */
        init: function() {
            console.log("代理网络模块初始化");
            // 不在初始化时加载数据，等用户打开代理设置时才加载
            console.log("💡 代理数据将在打开设置时加载（延迟加载）");
        },
        
        /**
         * 加载代理列表
         */
        loadProxyList: async function() {
            try {
                // 获取许可证ID（如果有）
                const licenseId = await this.getLicenseId();
                
                // 从后台获取代理列表
                const response = await chrome.runtime.sendMessage({
                    tipo: "pega-proxy",
                    lid: licenseId || ""
                });
                
                if (response && response.lista) {
                    this.proxyList = response.lista;
                    this.currentProxy = response.ip;
                    this.isConnected = response.online;
                    
                    console.log("代理列表加载成功:", this.proxyList);
                    
                    // 触发更新事件
                    this.triggerUpdate();
                }
            } catch (error) {
                console.error("加载代理列表失败:", error);
            }
        },
        
        /**
         * 连接到代理
         */
        connectProxy: async function(proxyIP) {
            try {
                console.log("正在连接到代理:", proxyIP);
                
                // 发送连接请求到后台
                await chrome.runtime.sendMessage({
                    tipo: "seta-proxy",
                    ip: proxyIP
                });
                
                // 更新状态
                this.isConnected = true;
                this.currentProxy = proxyIP;
                
                // 触发更新事件
                this.triggerUpdate();
                
                // 稍后检查新IP
                setTimeout(() => {
                    this.checkCurrentIP();
                }, 3000);
                
                return true;
            } catch (error) {
                console.error("连接代理失败:", error);
                return false;
            }
        },
        
        /**
         * 断开代理连接
         */
        disconnectProxy: async function() {
            try {
                console.log("正在断开代理连接");
                
                // 发送断开请求到后台
                await chrome.runtime.sendMessage({
                    tipo: "seta-proxy",
                    ip: "reset"
                });
                
                // 更新状态
                this.isConnected = false;
                this.currentProxy = null;
                
                // 触发更新事件
                this.triggerUpdate();
                
                // 稍后检查新IP
                setTimeout(() => {
                    this.checkCurrentIP();
                }, 3000);
                
                return true;
            } catch (error) {
                console.error("断开代理失败:", error);
                return false;
            }
        },
        
        /**
         * 检查当前IP地址
         */
        checkCurrentIP: async function() {
            try {
                // 从后台获取IP信息
                const response = await chrome.runtime.sendMessage({
                    tipo: "myipdata"
                });
                
                if (response && response.resposta && response.resposta !== 'null') {
                    try {
                        const ipData = JSON.parse(response.resposta);
                        if (ipData && ipData.ip) {
                            this.currentIP = {
                                ip: ipData.ip,
                                country: ipData.country || 'Unknown',
                                geo: ipData.geo || {}
                            };
                            
                            console.log("✅ 当前IP:", this.currentIP);
                            
                            // 触发更新事件
                            this.triggerUpdate();
                            return;
                        }
                    } catch (parseError) {
                        console.error("解析IP数据失败:", parseError);
                    }
                }
                
                // 如果获取失败，设置默认值
                console.warn("⚠️ 无法获取IP信息，使用默认值");
                this.currentIP = {
                    ip: 'Checking...',
                    country: 'Unknown',
                    geo: {}
                };
                this.triggerUpdate();
                
            } catch (error) {
                console.error("❌ 检查IP失败:", error);
                // 设置错误状态
                this.currentIP = {
                    ip: 'Error',
                    country: 'Unknown',
                    geo: {}
                };
                this.triggerUpdate();
            }
        },
        
        /**
         * 获取许可证ID
         */
        getLicenseId: async function() {
            try {
                const storage = await chrome.storage.local.get(['licenseKey']);
                return storage.licenseKey || null;
            } catch (error) {
                console.error("获取许可证失败:", error);
                return null;
            }
        },
        
        /**
         * 触发更新事件
         */
        triggerUpdate: function() {
            const event = new CustomEvent('proxyNetworkUpdate', {
                detail: {
                    isConnected: this.isConnected,
                    currentProxy: this.currentProxy,
                    currentIP: this.currentIP,
                    proxyList: this.proxyList
                }
            });
            window.dispatchEvent(event);
        },
        
        /**
         * 获取代理状态
         */
        getStatus: function() {
            return {
                isConnected: this.isConnected,
                currentProxy: this.currentProxy,
                currentIP: this.currentIP,
                proxyList: this.proxyList
            };
        },
        
        /**
         * 刷新代理列表
         */
        refresh: async function() {
            await this.loadProxyList();
            await this.checkCurrentIP();
        }
    };

    // 模块加载完成
    console.log("✅ 代理网络核心模块已加载");
})();

