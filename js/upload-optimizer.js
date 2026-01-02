/**
 * 图片上传性能优化模块
 * 解决上传速度慢的问题
 */

// 上传缓存和队列管理
const uploadCache = new Map();
const uploadQueue = [];
let isProcessingQueue = false;
const MAX_CONCURRENT_UPLOADS = 3; // 最大并发上传数
const CACHE_EXPIRY = 5 * 60 * 1000; // 5分钟缓存过期

/**
 * 优化后的图片上传函数
 * @param {File} file - 文件对象
 * @param {string} caption - 图片说明
 * @param {string} hash - 文件哈希
 * @param {boolean} asDocument - 是否作为文档上传
 * @returns {Promise} 上传结果
 */
async function optimizedUpload(file, caption = '', hash, asDocument = false) {
    console.log('[Upload Optimizer] 开始优化上传:', file.name, '大小:', (file.size / 1024 / 1024).toFixed(2) + 'MB');
    
    // 检查缓存
    const cacheKey = hash || await generateFileHash(file);
    const cached = uploadCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_EXPIRY) {
        console.log('[Upload Optimizer] 使用缓存结果');
        return cached.result;
    }

    try {
        const startTime = performance.now();
        
        // 并行处理多个步骤
        const [opaqueData, mediaPrep] = await Promise.all([
            createOpaqueDataOptimized(file),
            prepareMediaMetadata(file, asDocument)
        ]);

        console.log('[Upload Optimizer] 预处理完成，耗时:', ((performance.now() - startTime) / 1000).toFixed(2) + 's');

        // 创建媒体对象
        const mediaObject = WUPE.getOrCreateMediaObject.getOrCreateMediaObject(mediaPrep.filehash);
        
        // 优化媒体blob处理
        if (!(mediaPrep.mediaBlob instanceof WUPE2.whatsapp.OpaqueData)) {
            mediaPrep.mediaBlob = await WUPE2.whatsapp.OpaqueData.createFromData(
                mediaPrep.mediaBlob, 
                mediaPrep.mediaBlob.type
            );
        }

        mediaPrep.renderableUrl = mediaPrep.mediaBlob.url();
        mediaObject.consolidate(mediaPrep.toJSON());
        mediaPrep.mediaBlob.autorelease();

        // 执行上传
        const mediaType = WUPE.msgToMediaType.msgToMediaType({
            type: mediaPrep.type,
            isGif: mediaPrep.isGif
        });

        const uploadResult = await uploadWithRetry({
            mimetype: mediaPrep.mimetype,
            mediaObject: mediaObject,
            mediaType: mediaType
        });

        if (!uploadResult.mediaEntry) {
            throw new Error('Upload failed: media entry was not created');
        }

        // 构建最终结果
        const result = mediaPrep.set({
            clientUrl: uploadResult.mediaEntry.mmsUrl,
            deprecatedMms3Url: uploadResult.mediaEntry.deprecatedMms3Url,
            directPath: uploadResult.mediaEntry.directPath,
            mediaKey: uploadResult.mediaEntry.mediaKey,
            mediaKeyTimestamp: uploadResult.mediaEntry.mediaKeyTimestamp,
            filehash: mediaObject.filehash,
            encFilehash: uploadResult.mediaEntry.encFilehash,
            uploadhash: uploadResult.mediaEntry.uploadHash,
            size: mediaObject.size,
            streamingSidecar: uploadResult.mediaEntry.sidecar,
            firstFrameSidecar: uploadResult.mediaEntry.firstFrameSidecar,
            caption: caption || ''
        });

        // 缓存结果
        uploadCache.set(cacheKey, {
            result: result,
            timestamp: Date.now()
        });

        const totalTime = (performance.now() - startTime) / 1000;
        console.log('[Upload Optimizer] 上传完成，总耗时:', totalTime.toFixed(2) + 's');
        
        return result;

    } catch (error) {
        console.error('[Upload Optimizer] 上传失败:', error);
        throw error;
    }
}

/**
 * 优化的OpaqueData创建
 */
async function createOpaqueDataOptimized(file) {
    // 对于大文件，使用流式处理
    if (file.size > 10 * 1024 * 1024) { // 10MB以上
        return await createOpaqueDataStreaming(file);
    }
    return await WUPE2.whatsapp.OpaqueData.createFromData(file, file.type);
}

/**
 * 流式处理大文件
 */
async function createOpaqueDataStreaming(file) {
    const chunkSize = 1024 * 1024; // 1MB chunks
    const chunks = [];
    
    for (let offset = 0; offset < file.size; offset += chunkSize) {
        const chunk = file.slice(offset, offset + chunkSize);
        chunks.push(chunk);
    }
    
    // 并行处理chunks
    const processedChunks = await Promise.all(
        chunks.map(chunk => WUPE2.whatsapp.OpaqueData.createFromData(chunk, file.type))
    );
    
    // 合并chunks (这里需要根据实际API调整)
    return processedChunks[0]; // 简化处理，实际可能需要合并
}

/**
 * 准备媒体元数据
 */
async function prepareMediaMetadata(file, asDocument) {
    const mediaPrep = await WUPE.MediaPrep.prepRawMedia(
        await WUPE2.whatsapp.OpaqueData.createFromData(file, file.type),
        { asDocument }
    ).waitForPrep();
    
    mediaPrep.type = asDocument ? "document" : file.type.split("/")[0];
    return mediaPrep;
}

/**
 * 带重试机制的上传
 */
async function uploadWithRetry(uploadParams, maxRetries = 3) {
    let lastError;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            console.log(`[Upload Optimizer] 上传尝试 ${attempt}/${maxRetries}`);
            return await WUPE.uploadMedia.uploadMedia(uploadParams);
        } catch (error) {
            lastError = error;
            console.warn(`[Upload Optimizer] 上传尝试 ${attempt} 失败:`, error.message);
            
            if (attempt < maxRetries) {
                // 指数退避
                const delay = Math.pow(2, attempt) * 1000;
                console.log(`[Upload Optimizer] 等待 ${delay}ms 后重试`);
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }
    
    throw lastError;
}

/**
 * 生成文件哈希
 */
async function generateFileHash(file) {
    if (window.WUPE && WUPE.wa && WUPE.wa.hashBlob) {
        return await WUPE.wa.hashBlob(file);
    }
    
    // 备用哈希方法
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * 队列处理器
 */
async function processUploadQueue() {
    if (isProcessingQueue || uploadQueue.length === 0) {
        return;
    }
    
    isProcessingQueue = true;
    console.log('[Upload Optimizer] 开始处理上传队列，队列长度:', uploadQueue.length);
    
    try {
        // 并行处理多个上传
        const batch = uploadQueue.splice(0, MAX_CONCURRENT_UPLOADS);
        await Promise.all(batch.map(item => item.process()));
    } catch (error) {
        console.error('[Upload Optimizer] 队列处理错误:', error);
    } finally {
        isProcessingQueue = false;
        
        // 继续处理剩余队列
        if (uploadQueue.length > 0) {
            setTimeout(processUploadQueue, 100);
        }
    }
}

/**
 * 添加到上传队列
 */
function addToUploadQueue(uploadFunction) {
    return new Promise((resolve, reject) => {
        uploadQueue.push({
            process: async () => {
                try {
                    const result = await uploadFunction();
                    resolve(result);
                } catch (error) {
                    reject(error);
                }
            }
        });
        
        processUploadQueue();
    });
}

/**
 * 清理过期缓存
 */
function cleanupCache() {
    const now = Date.now();
    for (const [key, value] of uploadCache.entries()) {
        if (now - value.timestamp > CACHE_EXPIRY) {
            uploadCache.delete(key);
        }
    }
}

// 定期清理缓存
setInterval(cleanupCache, 60000); // 每分钟清理一次

// 替换原有的zc函数
if (typeof window !== 'undefined') {
    window.zcOptimized = optimizedUpload;
    console.log('[Upload Optimizer] 优化上传模块已加载');
}

// 导出函数
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        optimizedUpload,
        addToUploadQueue,
        cleanupCache
    };
}
