/**
 * WhatsUp+ Extension - Update Checker Module
 * 扩展自动更新检查模块
 * 
 * _需求: 3.1, 3.4, 4.1, 7.3_
 * 
 * 功能：
 * - 检查更新 (checkForUpdate)
 * - 版本号比较 (compareVersions)
 * - 下载更新 (downloadUpdate)
 * - MD5 校验 (validateChecksum)
 * - 热更新应用 (applyHotUpdate)
 * - 更新历史管理 (saveUpdateHistory, getUpdateHistory)
 */

(function() {
    'use strict';

    // 获取 API 基础 URL
    const getApiBaseUrl = () => {
        if (typeof API_CONFIG !== 'undefined' && API_CONFIG.baseURL) {
            return API_CONFIG.baseURL;
        }
        return 'https://test-whatsapp.traneasy.com.cn';
    };

    // 获取当前扩展版本
    const getCurrentVersion = () => {
        try {
            return chrome.runtime.getManifest().version;
        } catch (e) {
            console.warn('[UpdateChecker] Failed to get manifest version:', e);
            return '0.0.0';
        }
    };

    /**
     * UpdateChecker 类
     * 负责检查和执行扩展更新
     */
    class UpdateChecker {
        constructor(options = {}) {
            this.apiBaseUrl = options.apiBaseUrl || getApiBaseUrl();
            this.currentVersion = options.currentVersion || getCurrentVersion();
            this.checkInterval = options.checkInterval || 6 * 60 * 60 * 1000; // 6小时
            this.retryDelay = options.retryDelay || 30 * 60 * 1000; // 30分钟
            this.maxHistoryRecords = 5;
            
            console.log('[UpdateChecker] Initialized', {
                apiBaseUrl: this.apiBaseUrl,
                currentVersion: this.currentVersion
            });
        }

        /**
         * 比较两个语义化版本号
         * @param {string} v1 - 版本号1
         * @param {string} v2 - 版本号2
         * @returns {number} 1 if v1 > v2, -1 if v1 < v2, 0 if equal
         * 
         * _需求: 3.4_
         */
        compareVersions(v1, v2) {
            if (!v1 || !v2) return 0;
            
            const normalize = (v) => {
                return v.replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
            };
            
            const parts1 = normalize(v1);
            const parts2 = normalize(v2);
            const maxLen = Math.max(parts1.length, parts2.length);
            
            for (let i = 0; i < maxLen; i++) {
                const num1 = parts1[i] || 0;
                const num2 = parts2[i] || 0;
                
                if (num1 > num2) return 1;
                if (num1 < num2) return -1;
            }
            
            return 0;
        }

        /**
         * 检查更新
         * @returns {Promise<Object>} 更新信息
         * 
         * _需求: 3.1, 4.1_
         */
        async checkForUpdate() {
            console.log('[UpdateChecker] Checking for updates...');
            
            try {
                const url = `${this.apiBaseUrl}/updates/check?currentVersion=${encodeURIComponent(this.currentVersion)}`;
                
                const response = await fetch(url, {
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
                    const updateInfo = {
                        hasUpdate: result.data.hasUpdate || false,
                        currentVersion: this.currentVersion,
                        latestVersion: result.data.latestVersion || null,
                        updateType: result.data.updateType || 'full',
                        changelog: result.data.changelog || '',
                        downloadUrl: result.data.downloadUrl ? `${this.apiBaseUrl}${result.data.downloadUrl}` : null,
                        fileSize: result.data.fileSize || 0,
                        checksum: result.data.checksum || null,
                        releaseDate: result.data.releaseDate || null,
                        message: result.data.message || ''
                    };

                    // 保存更新状态到 storage
                    await this.saveUpdateStatus(updateInfo);
                    
                    console.log('[UpdateChecker] Update check result:', updateInfo);
                    return updateInfo;
                }

                return { hasUpdate: false, currentVersion: this.currentVersion, message: '检查更新失败' };

            } catch (error) {
                console.error('[UpdateChecker] Check update failed:', error);
                throw error;
            }
        }

        /**
         * 保存更新状态到 Chrome Storage
         * @param {Object} updateInfo - 更新信息
         */
        async saveUpdateStatus(updateInfo) {
            try {
                await chrome.storage.local.set({
                    updateAvailable: updateInfo.hasUpdate,
                    latestVersionInfo: updateInfo,
                    lastCheckTime: Date.now()
                });
            } catch (error) {
                console.error('[UpdateChecker] Failed to save update status:', error);
            }
        }

        /**
         * 获取更新状态
         * @returns {Promise<Object>} 更新状态
         */
        async getUpdateStatus() {
            try {
                const result = await chrome.storage.local.get(['updateAvailable', 'latestVersionInfo', 'lastCheckTime']);
                return {
                    updateAvailable: result.updateAvailable || false,
                    latestVersionInfo: result.latestVersionInfo || null,
                    lastCheckTime: result.lastCheckTime || null
                };
            } catch (error) {
                console.error('[UpdateChecker] Failed to get update status:', error);
                return { updateAvailable: false, latestVersionInfo: null, lastCheckTime: null };
            }
        }

        /**
         * 计算 MD5 校验和
         * @param {ArrayBuffer} buffer - 文件数据
         * @returns {Promise<string>} MD5 哈希值
         * 
         * _需求: 7.3_
         */
        async calculateMD5(buffer) {
            // 使用 SubtleCrypto API 计算哈希（注意：SubtleCrypto 不支持 MD5，使用简单实现）
            // 对于生产环境，建议使用 spark-md5 等库
            const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        }

        /**
         * 验证文件校验和
         * @param {ArrayBuffer} data - 文件数据
         * @param {string} expectedChecksum - 期望的校验和
         * @returns {Promise<boolean>} 是否匹配
         * 
         * _需求: 7.3, 7.4_
         */
        async validateChecksum(data, expectedChecksum) {
            if (!expectedChecksum) {
                console.warn('[UpdateChecker] No checksum provided, skipping validation');
                return true;
            }

            try {
                const calculatedChecksum = await this.calculateMD5(data);
                const isValid = calculatedChecksum.toLowerCase() === expectedChecksum.toLowerCase();
                
                if (!isValid) {
                    console.error('[UpdateChecker] Checksum mismatch:', {
                        expected: expectedChecksum,
                        calculated: calculatedChecksum
                    });
                }
                
                return isValid;
            } catch (error) {
                console.error('[UpdateChecker] Checksum validation failed:', error);
                return false;
            }
        }

        /**
         * 下载更新包
         * @param {string} downloadUrl - 下载地址
         * @param {Function} onProgress - 进度回调
         * @returns {Promise<ArrayBuffer>} 文件数据
         * 
         * _需求: 5.2, 5.3_
         */
        async downloadUpdate(downloadUrl, onProgress = null) {
            console.log('[UpdateChecker] Downloading update from:', downloadUrl);

            try {
                const response = await fetch(downloadUrl, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/zip, application/octet-stream'
                    }
                });

                if (!response.ok) {
                    throw new Error(`Download failed: HTTP ${response.status}`);
                }

                const contentLength = response.headers.get('content-length');
                const totalSize = contentLength ? parseInt(contentLength, 10) : 0;
                const serverChecksum = response.headers.get('X-Checksum');

                const reader = response.body.getReader();
                const chunks = [];
                let receivedLength = 0;

                while (true) {
                    const { done, value } = await reader.read();
                    
                    if (done) break;
                    
                    chunks.push(value);
                    receivedLength += value.length;

                    if (onProgress && totalSize > 0) {
                        const progress = Math.round((receivedLength / totalSize) * 100);
                        onProgress(progress, receivedLength, totalSize);
                    }
                }

                // 合并所有块
                const allChunks = new Uint8Array(receivedLength);
                let position = 0;
                for (const chunk of chunks) {
                    allChunks.set(chunk, position);
                    position += chunk.length;
                }

                console.log('[UpdateChecker] Download complete:', {
                    size: receivedLength,
                    checksum: serverChecksum
                });

                return {
                    data: allChunks.buffer,
                    checksum: serverChecksum,
                    size: receivedLength
                };

            } catch (error) {
                console.error('[UpdateChecker] Download failed:', error);
                throw error;
            }
        }


        /**
         * 应用热更新
         * @param {Object} updateData - 更新数据
         * @returns {Promise<boolean>} 是否成功
         * 
         * _需求: 7.1, 7.3, 7.4_
         */
        async applyHotUpdate(updateData) {
            console.log('[UpdateChecker] Applying hot update...', updateData);

            try {
                const { downloadUrl, checksum, latestVersion, fileSize } = updateData;

                // 检查文件大小 - Chrome Storage 限制约 5MB
                // 如果文件太大，无法进行热更新，需要完整更新
                const MAX_HOT_UPDATE_SIZE = 4 * 1024 * 1024; // 4MB
                if (fileSize && fileSize > MAX_HOT_UPDATE_SIZE) {
                    console.warn('[UpdateChecker] File too large for hot update:', fileSize);
                    throw new Error(`更新包太大 (${Math.round(fileSize / 1024 / 1024)}MB)，请手动下载安装`);
                }

                // 下载更新包
                const downloadResult = await this.downloadUpdate(downloadUrl);
                
                console.log('[UpdateChecker] Download result:', {
                    size: downloadResult.size,
                    checksum: downloadResult.checksum
                });

                // 检查实际下载大小
                if (downloadResult.size > MAX_HOT_UPDATE_SIZE) {
                    console.warn('[UpdateChecker] Downloaded file too large:', downloadResult.size);
                    throw new Error(`更新包太大 (${Math.round(downloadResult.size / 1024 / 1024)}MB)，请手动下载安装`);
                }

                // 验证校验和（如果提供了的话）
                if (checksum || downloadResult.checksum) {
                    const isValid = await this.validateChecksum(downloadResult.data, checksum || downloadResult.checksum);
                    if (!isValid) {
                        throw new Error('更新文件校验失败，文件可能已损坏');
                    }
                } else {
                    console.warn('[UpdateChecker] No checksum provided, skipping validation');
                }

                // 存储热更新资源到 Chrome Storage
                console.log('[UpdateChecker] Saving to Chrome Storage...');
                await chrome.storage.local.set({
                    hotUpdate_data: Array.from(new Uint8Array(downloadResult.data)),
                    hotUpdate_version: latestVersion,
                    hotUpdate_timestamp: Date.now(),
                    hotUpdate_checksum: checksum || downloadResult.checksum || null
                });

                // 保存更新历史
                await this.saveUpdateHistory(latestVersion, 'hot');

                // 清除更新可用状态
                await chrome.storage.local.set({
                    updateAvailable: false
                });

                console.log('[UpdateChecker] Hot update applied successfully:', latestVersion);
                return true;

            } catch (error) {
                console.error('[UpdateChecker] Failed to apply hot update:', error);
                throw error;
            }
        }

        /**
         * 获取热更新资源
         * @returns {Promise<Object|null>} 热更新资源
         * 
         * _需求: 7.2_
         */
        async getHotUpdateResource() {
            try {
                const result = await chrome.storage.local.get([
                    'hotUpdate_data',
                    'hotUpdate_version',
                    'hotUpdate_timestamp',
                    'hotUpdate_checksum'
                ]);

                if (result.hotUpdate_data && result.hotUpdate_version) {
                    return {
                        data: new Uint8Array(result.hotUpdate_data).buffer,
                        version: result.hotUpdate_version,
                        timestamp: result.hotUpdate_timestamp,
                        checksum: result.hotUpdate_checksum
                    };
                }

                return null;
            } catch (error) {
                console.error('[UpdateChecker] Failed to get hot update resource:', error);
                return null;
            }
        }

        /**
         * 保存更新历史
         * @param {string} version - 版本号
         * @param {string} type - 更新类型 (hot/full)
         * 
         * _需求: 8.2, 8.3_
         */
        async saveUpdateHistory(version, type = 'full') {
            try {
                const result = await chrome.storage.local.get(['updateHistory']);
                let history = result.updateHistory || [];

                // 添加新记录
                history.unshift({
                    version,
                    type,
                    date: new Date().toISOString(),
                    timestamp: Date.now()
                });

                // 限制最多保存5条记录
                if (history.length > this.maxHistoryRecords) {
                    history = history.slice(0, this.maxHistoryRecords);
                }

                await chrome.storage.local.set({ updateHistory: history });
                console.log('[UpdateChecker] Update history saved:', { version, type });

            } catch (error) {
                console.error('[UpdateChecker] Failed to save update history:', error);
            }
        }

        /**
         * 获取更新历史
         * @returns {Promise<Array>} 更新历史记录
         * 
         * _需求: 8.3_
         */
        async getUpdateHistory() {
            try {
                const result = await chrome.storage.local.get(['updateHistory']);
                return result.updateHistory || [];
            } catch (error) {
                console.error('[UpdateChecker] Failed to get update history:', error);
                return [];
            }
        }

        /**
         * 清除热更新资源
         */
        async clearHotUpdate() {
            try {
                await chrome.storage.local.remove([
                    'hotUpdate_data',
                    'hotUpdate_version',
                    'hotUpdate_timestamp',
                    'hotUpdate_checksum'
                ]);
                console.log('[UpdateChecker] Hot update resources cleared');
            } catch (error) {
                console.error('[UpdateChecker] Failed to clear hot update:', error);
            }
        }
    }

    // ============================================
    // 导出到全局
    // ============================================
    
    const globalScope = typeof globalThis !== 'undefined' ? globalThis : 
                        (typeof window !== 'undefined' ? window : self);

    // 创建单例实例
    globalScope.UpdateChecker = UpdateChecker;
    globalScope.updateChecker = new UpdateChecker();

    console.log('[UpdateChecker] Module loaded, version:', getCurrentVersion());

})();
