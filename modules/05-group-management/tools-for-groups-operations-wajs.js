/**
 * WhatsUp+ Tools for Groups Module - Operations (WA-JS 版本)
 * 群组工具模块操作方法 - 使用 WA-JS API
 * 
 * 🎯 完全替换为 WA-JS API，不再依赖 WUPE
 */

// 扩展 ToolsForGroups 类的操作方法
if (typeof ToolsForGroups !== 'undefined') {

    /**
     * 🔄 初始化 WA-JS (如果还未加载)
     */
    ToolsForGroups.prototype.ensureWaJs = async function() {
        if (typeof WPP !== 'undefined' && WPP.group) {
            console.log('[ToolsForGroups] ✅ WA-JS 已就绪');
            return true;
        }

        console.log('[ToolsForGroups] 🔄 正在加载 WA-JS...');
        
        // 检查是否有 WaJsLoader
        if (window.WaJsLoader && typeof window.WaJsLoader.load === 'function') {
            try {
                await window.WaJsLoader.load();
                console.log('[ToolsForGroups] ✅ WA-JS 加载成功');
                return true;
            } catch (error) {
                console.error('[ToolsForGroups] ❌ WA-JS 加载失败:', error);
                return false;
            }
        } else {
            console.error('[ToolsForGroups] ❌ WaJsLoader 不可用');
            return false;
        }
    };

    /**
     * 🔍 检查群组编辑权限
     */
    ToolsForGroups.prototype.checkGroupPermissions = async function(groupId) {
        try {
            const isAdmin = await WPP.group.iAmAdmin(groupId);
            const canEdit = await WPP.group.canPromote(groupId);
            
            return {
                isAdmin: isAdmin,
                canEdit: canEdit,
                hasFullPermissions: isAdmin && canEdit
            };
        } catch (error) {
            console.error('[ToolsForGroups] ❌ 权限检查失败:', error);
            return {
                isAdmin: false,
                canEdit: false,
                hasFullPermissions: false
            };
        }
    };

    /**
     * 🔄 标准化联系人ID格式
     * WhatsApp 现在使用 @lid 格式存储联系人，但添加成员需要 @c.us 格式
     * @param {Array} contactIds - 联系人ID数组
     * @returns {Array} 标准化后的ID数组
     */
    ToolsForGroups.prototype.normalizeContactIds = async function(contactIds) {
        console.log('[ToolsForGroups] 🔄 开始标准化联系人ID...');
        const normalizedIds = [];
        
        for (const id of contactIds) {
            try {
                let normalizedId = id;
                
                // 如果是 @lid 格式，尝试转换为 @c.us 格式
                if (id.includes('@lid')) {
                    console.log(`[ToolsForGroups]   - 检测到 @lid 格式: ${id}`);
                    
                    // 方法1: 尝试使用 WPP.contact.getContact 获取联系人信息
                    try {
                        if (WPP.contact && WPP.contact.get) {
                            const contact = await WPP.contact.get(id);
                            if (contact && contact.id) {
                                // 尝试获取 @c.us 格式的ID
                                const phoneNumber = contact.id.user || contact.number;
                                if (phoneNumber) {
                                    normalizedId = `${phoneNumber}@c.us`;
                                    console.log(`[ToolsForGroups]   ✅ 转换成功: ${id} -> ${normalizedId}`);
                                }
                            }
                        }
                    } catch (e) {
                        console.log(`[ToolsForGroups]   ⚠️ 方法1失败:`, e.message);
                    }
                    
                    // 方法2: 尝试从 WUPE 获取联系人映射
                    if (normalizedId === id && window.WUPE && window.WUPE.wa) {
                        try {
                            const allContacts = window.WUPE.wa.allContacts();
                            const contact = allContacts.find(c => {
                                const cId = c.id?._serialized || c.id;
                                return cId === id;
                            });
                            
                            if (contact) {
                                // 尝试获取电话号码
                                const phoneNumber = contact.number || contact.id?.user;
                                if (phoneNumber) {
                                    normalizedId = `${phoneNumber}@c.us`;
                                    console.log(`[ToolsForGroups]   ✅ 从WUPE转换成功: ${id} -> ${normalizedId}`);
                                }
                            }
                        } catch (e) {
                            console.log(`[ToolsForGroups]   ⚠️ 方法2失败:`, e.message);
                        }
                    }
                    
                    // 方法3: 直接尝试使用 @lid 格式（某些版本的WA-JS支持）
                    if (normalizedId === id) {
                        console.log(`[ToolsForGroups]   ⚠️ 无法转换，尝试直接使用 @lid 格式`);
                    }
                }
                
                // 确保ID格式正确
                if (!normalizedId.includes('@')) {
                    normalizedId = `${normalizedId}@c.us`;
                }
                
                normalizedIds.push(normalizedId);
                
            } catch (error) {
                console.error(`[ToolsForGroups]   ❌ 处理ID失败: ${id}`, error);
                // 仍然添加原始ID，让API尝试处理
                normalizedIds.push(id);
            }
        }
        
        console.log(`[ToolsForGroups] ✅ 标准化完成: ${normalizedIds.length} 个ID`);
        return normalizedIds;
    };

    /**
     * 📝 异步应用群组编辑 - WA-JS 版本
     */
    ToolsForGroups.prototype.applyGroupEditsAsync = async function(groupId, config) {
        console.log('[ToolsForGroups] 📝 使用 WA-JS 应用群组编辑:', groupId);
        console.log('[ToolsForGroups] 📋 编辑配置:', config);
        
        try {
            // 确保 WA-JS 已加载
            const waJsReady = await this.ensureWaJs();
            if (!waJsReady) {
                throw new Error('WA-JS 未就绪，无法执行编辑操作');
            }

            // 检查权限
            const permissions = await this.checkGroupPermissions(groupId);
            if (!permissions.isAdmin) {
                throw new Error('你不是该群组的管理员，无法编辑群组');
            }

            let successCount = 0;
            let totalOperations = 0;

            // 1. ✅ 修改群组标题 (setSubject)
            if (config.titulo && config.titulo.trim()) {
                totalOperations++;
                console.log('[ToolsForGroups]   - 修改标题:', config.titulo);
                try {
                    await WPP.group.setSubject(groupId, config.titulo.trim());
                    console.log('[ToolsForGroups]   ✅ 标题修改成功');
                    successCount++;
                } catch (error) {
                    console.error('[ToolsForGroups]   ❌ 标题修改失败:', error.message);
                }
            }
            
            // 2. ✅ 修改群组描述 (setDescription)
            if (config.descricao && config.descricao.trim()) {
                totalOperations++;
                console.log('[ToolsForGroups]   - 修改描述:', config.descricao);
                try {
                    await WPP.group.setDescription(groupId, config.descricao.trim());
                    console.log('[ToolsForGroups]   ✅ 描述修改成功');
                    successCount++;
                } catch (error) {
                    console.error('[ToolsForGroups]   ❌ 描述修改失败:', error.message);
                }
            }
            
            // 3. ✅ 修改群组图片 (setIcon - 注意方法名变化)
            if (config.imageFile) {
                totalOperations++;
                console.log('[ToolsForGroups]   - 修改图片');
                try {
                    // 将文件转换为 base64
                    const base64 = await this.fileToBase64(config.imageFile);
                    
                    // 使用 WA-JS 的 setIcon (而不是 setPicture)
                    await WPP.group.setIcon(groupId, base64);
                    
                    console.log('[ToolsForGroups]   ✅ 图片修改成功');
                    successCount++;
                } catch (error) {
                    console.error('[ToolsForGroups]   ❌ 图片修改失败:', error.message);
                }
            }
            
            // 4. ✅ 修改群组权限 - 仅管理员可编辑 (setProperty 'restrict')
            if (config.soadminedita === 'sim') {
                totalOperations++;
                console.log('[ToolsForGroups]   - 设置仅管理员可编辑');
                try {
                    await WPP.group.setProperty(groupId, 'restrict', true);
                    console.log('[ToolsForGroups]   ✅ 权限设置成功');
                    successCount++;
                } catch (error) {
                    console.error('[ToolsForGroups]   ❌ 权限设置失败:', error.message);
                }
            }
            
            // 5. ✅ 修改群组权限 - 仅管理员可发消息 (setProperty 'announcement')
            // ⚠️ 注意：WA-JS 使用 'announcement' 而不是 'announce'
            if (config.soadminfala === 'sim') {
                totalOperations++;
                console.log('[ToolsForGroups]   - 设置仅管理员可发消息');
                try {
                    await WPP.group.setProperty(groupId, 'announcement', true);
                    console.log('[ToolsForGroups]   ✅ 权限设置成功');
                    successCount++;
                } catch (error) {
                    console.error('[ToolsForGroups]   ❌ 权限设置失败:', error.message);
                }
            }
            
            // 6. ✅ 修改群组权限 - 所有人可发消息 (setProperty 'announcement')
            if (config.todosfala === 'sim') {
                totalOperations++;
                console.log('[ToolsForGroups]   - 设置所有人可发消息');
                try {
                    await WPP.group.setProperty(groupId, 'announcement', false);
                    console.log('[ToolsForGroups]   ✅ 权限设置成功');
                    successCount++;
                } catch (error) {
                    console.error('[ToolsForGroups]   ❌ 权限设置失败:', error.message);
                }
            }
            
            // 7. ✅ 添加联系人到群组 (addParticipants)
            if (config.add && Array.isArray(config.add) && config.add.length > 0) {
                totalOperations++;
                console.log('[ToolsForGroups]   - 添加联系人:', config.add.length, '人');
                console.log('[ToolsForGroups]   - 原始联系人ID列表:', config.add);
                
                try {
                    // 🔧 转换联系人ID格式
                    // WhatsApp 现在使用 @lid 格式存储联系人，但添加成员需要 @c.us 格式
                    const normalizedIds = await this.normalizeContactIds(config.add);
                    console.log('[ToolsForGroups]   - 标准化后的ID列表:', normalizedIds);
                    
                    if (normalizedIds.length === 0) {
                        console.error('[ToolsForGroups]   ❌ 没有有效的联系人ID');
                        throw new Error('没有有效的联系人ID');
                    }
                    
                    // WA-JS 返回详细的添加结果
                    const result = await WPP.group.addParticipants(groupId, normalizedIds);
                    console.log('[ToolsForGroups]   - 添加结果:', result);
                    
                    // 统计成功添加的成员数
                    let addedCount = 0;
                    let failedCount = 0;
                    const addedIds = [];
                    
                    for (const [wid, data] of Object.entries(result)) {
                        if (data.code === 200) {
                            addedCount++;
                            addedIds.push(wid);
                        } else {
                            failedCount++;
                            let errorMsg = data.message || '未知错误';
                            // 友好的错误提示
                            if (data.code === 403) {
                                errorMsg = '隐私设置限制';
                            } else if (data.code === 408) {
                                errorMsg = '用户不存在或已离开WhatsApp';
                            } else if (data.code === 409) {
                                errorMsg = '用户已在群组中';
                            }
                            console.warn(`[ToolsForGroups]     ⚠️ ${wid} 添加失败 (${data.code}): ${errorMsg}`);
                        }
                    }
                    
                    console.log(`[ToolsForGroups]   ✅ 成功添加 ${addedCount}/${normalizedIds.length} 个联系人`);
                    if (failedCount > 0) {
                        console.warn(`[ToolsForGroups]   ⚠️ ${failedCount} 个联系人添加失败`);
                        if (typeof toastr !== 'undefined') {
                            toastr.warning(`${failedCount} 个联系人添加失败，请查看控制台了解详情`);
                        }
                    }
                    
                    if (addedCount > 0) {
                        successCount++;
                        if (typeof toastr !== 'undefined') {
                            toastr.success(`成功添加 ${addedCount} 个联系人到群组`);
                        }
                    }
                    
                    // 8. ✅ 提升为管理员 (promoteParticipants)
                    // 如果需要设为管理员，等待添加完成后再提升
                    if (config.admin && Array.isArray(config.admin) && config.admin.length > 0 && addedIds.length > 0) {
                        totalOperations++;
                        console.log('[ToolsForGroups]   - 提升为管理员:', config.admin.length, '人');
                        
                        // 等待一下，确保成员已添加
                        await new Promise(resolve => setTimeout(resolve, 2000));
                        
                        try {
                            // 只提升成功添加的成员
                            const promoteResult = await WPP.group.promoteParticipants(groupId, addedIds);
                            
                            let promotedCount = 0;
                            for (const [wid, data] of Object.entries(promoteResult)) {
                                if (data.code === 200) {
                                    promotedCount++;
                                } else {
                                    console.warn(`[ToolsForGroups]     ⚠️ ${wid} 提升失败: ${data.message}`);
                                }
                            }
                            
                            console.log(`[ToolsForGroups]   ✅ 成功提升 ${promotedCount}/${addedIds.length} 个成员为管理员`);
                            if (promotedCount > 0) {
                                successCount++;
                                if (typeof toastr !== 'undefined') {
                                    toastr.success(`成功提升 ${promotedCount} 个成员为管理员`);
                                }
                            }
                        } catch (error) {
                            console.error('[ToolsForGroups]   ❌ 提升管理员失败:', error.message);
                        }
                    }
                    
                } catch (error) {
                    console.error('[ToolsForGroups]   ❌ 添加联系人失败:', error.message);
                    if (typeof toastr !== 'undefined') {
                        toastr.error(`添加联系人失败: ${error.message}`);
                    }
                }
            }
            
            // 总结
            console.log(`[ToolsForGroups] 🎉 群组编辑完成: ${successCount}/${totalOperations} 个操作成功`);
            
            if (successCount < totalOperations) {
                throw new Error(`部分操作失败 (${successCount}/${totalOperations} 成功)`);
            }
            
            return true;
            
        } catch (error) {
            console.error('[ToolsForGroups] ❌ 应用群组编辑失败:', error);
            throw error;
        }
    };

    /**
     * 📦 克隆群组 - WA-JS 版本
     */
    ToolsForGroups.prototype.processCloneGroups = async function(originalLink, count) {
        console.log('[ToolsForGroups] 📦 开始处理克隆群组 (WA-JS)...');
        console.log('[ToolsForGroups]   - 原始链接:', originalLink);
        console.log('[ToolsForGroups]   - 克隆数量:', count);
        
        // 获取DOM元素
        const progressBar = document.getElementById('myB4r');
        const statusDiv = document.getElementById('entrou');
        
        let cloned = 0;
        let failed = 0;

        try {
            // 确保 WA-JS 已加载
            const waJsReady = await this.ensureWaJs();
            if (!waJsReady) {
                throw new Error('WA-JS 未就绪，无法执行克隆操作');
            }

            // Step 1: 提取群组邀请码
            const inviteCode = originalLink.split('/').pop().split('?')[0];
            console.log('[ToolsForGroups] 📧 群组邀请码:', inviteCode);
            
            this.updateStatus(statusDiv, '🔍 正在获取原群组信息...');
            
            // Step 2: 使用 WA-JS 获取原群组信息
            let groupInfo = null;
            try {
                console.log('[ToolsForGroups] 🔄 调用 WPP.group.getGroupInfoFromInviteCode...');
                groupInfo = await WPP.group.getGroupInfoFromInviteCode(inviteCode);
                console.log('[ToolsForGroups] ✅ 群组信息获取成功:', groupInfo);
            } catch (error) {
                console.warn('[ToolsForGroups] ⚠️ 获取群组信息失败:', error);
            }
            
            // 设置默认群组名称
            const baseGroupName = groupInfo?.subject || groupInfo?.name || '克隆的群组';
            console.log('[ToolsForGroups] 📝 基础群组名称:', baseGroupName);
            
            // Step 3: 获取延迟时间
            const delaySeconds = parseInt(document.getElementById('range_clona_tempo')?.value || '60');
            console.log('[ToolsForGroups] ⏱️ 延迟时间:', delaySeconds, '秒');
            
            // Step 4: 循环创建群组
            for (let i = 0; i < count && this.operations.cloningGroups; i++) {
                const currentIndex = i + 1;
                console.log(`[ToolsForGroups] 🔄 开始克隆第 ${currentIndex}/${count} 个群组...`);
                
                this.updateStatus(statusDiv, `📋 正在克隆群组 ${currentIndex}/${count}...`);
                
                try {
                    // 生成新群组名称
                    const newGroupName = `${baseGroupName} (${currentIndex})`;
                    console.log('[ToolsForGroups]   - 新群组名称:', newGroupName);
                    
                    // ✅ 使用 WA-JS 创建群组
                    console.log('[ToolsForGroups]   - 调用 WPP.group.create...');
                    const result = await WPP.group.create(newGroupName, []);
                    console.log('[ToolsForGroups]   ✅ 群组创建成功:', result);
                    
                    // 如果有群组描述，设置描述
                    if (groupInfo && groupInfo.desc) {
                        try {
                            await WPP.group.setDescription(result.gid._serialized, groupInfo.desc);
                            console.log('[ToolsForGroups]   ✅ 描述设置成功');
                        } catch (error) {
                            console.warn('[ToolsForGroups]   ⚠️ 设置描述失败:', error.message);
                        }
                    }
                    
                    cloned++;
                    
                } catch (error) {
                    console.error(`[ToolsForGroups]   ❌ 克隆第 ${currentIndex} 个群组失败:`, error);
                    failed++;
                    this.updateStatus(statusDiv, `❌ 第 ${currentIndex} 个群组克隆失败`);
                    await this.sleep(2000);
                }
                
                // 更新进度条
                const progress = (cloned + failed) / count * 100;
                this.updateProgress(progressBar, progress);
                console.log(`[ToolsForGroups]   📊 进度: ${progress.toFixed(1)}%`);
                
                // 延迟（除了最后一个）
                if (currentIndex < count && this.operations.cloningGroups) {
                    console.log(`[ToolsForGroups]   ⏳ 等待 ${delaySeconds} 秒...`);
                    this.updateStatus(statusDiv, `⏳ 等待 ${delaySeconds} 秒后继续...`);
                    await this.sleep(delaySeconds * 1000);
                }
            }

            // Step 5: 完成
            console.log('[ToolsForGroups] 🎉 克隆流程完成');
            console.log('[ToolsForGroups]   - 成功:', cloned);
            console.log('[ToolsForGroups]   - 失败:', failed);
            
            if (cloned > 0) {
                this.updateStatus(statusDiv, `✅ 完成！成功克隆 ${cloned}/${count} 个群组`);
                if (typeof toastr !== 'undefined') {
                    toastr.success(`成功克隆 ${cloned} 个群组`);
                }
            } else {
                this.updateStatus(statusDiv, `❌ 克隆失败，所有群组都未能创建`);
                if (typeof toastr !== 'undefined') {
                    toastr.error('克隆群组失败');
                }
            }
            
        } catch (error) {
            console.error('[ToolsForGroups] ❌ 克隆流程异常:', error);
            this.updateStatus(statusDiv, `❌ 克隆失败: ${error.message}`);
            if (typeof toastr !== 'undefined') {
                toastr.error('克隆群组失败: ' + error.message);
            }
        } finally {
            // 重置状态
            this.operations.cloningGroups = false;
            console.log('[ToolsForGroups] 🔄 克隆状态已重置');
        }
    };

    /**
     * 🚪 自动加入群组 - WA-JS 版本
     */
    ToolsForGroups.prototype.processJoinGroups = async function(links) {
        console.log('[ToolsForGroups] 🚪 开始处理自动加入群组 (WA-JS)...');
        
        const progressBar = document.getElementById('myBar');
        const statusDiv = document.getElementById('entrou');
        const totalLinks = links.length;
        let processed = 0;

        try {
            // 确保 WA-JS 已加载
            const waJsReady = await this.ensureWaJs();
            if (!waJsReady) {
                throw new Error('WA-JS 未就绪，无法执行加入操作');
            }

            for (let i = 0; i < totalLinks && this.operations.joiningGroups; i++) {
                const link = links[i].trim();
                
                try {
                    statusDiv.textContent = `正在加入群组 ${i + 1}/${totalLinks}...`;
                    
                    // 提取群组邀请码
                    const inviteCode = link.split('/').pop().split('?')[0];
                    console.log(`[ToolsForGroups] 🔑 邀请码: ${inviteCode}`);
                    
                    // ✅ 使用 WA-JS 加入群组
                    const result = await WPP.group.join(inviteCode);
                    console.log(`[ToolsForGroups] ✅ 成功加入群组:`, result);
                    
                    processed++;
                    const progress = (processed / totalLinks) * 100;
                    progressBar.style.width = progress + '%';
                    progressBar.setAttribute('aria-valuenow', progress);
                    
                    // 间隔时间 - 从双滑块获取最小值和最大值，随机选择
                    const delay = this.getRandomIntervalFromSlider('range_05', 25, 60);
                    console.log(`[ToolsForGroups] ⏱️ 等待 ${delay} 秒后加入下一个群组...`);
                    await this.sleep(delay * 1000);
                    
                } catch (error) {
                    console.error(`[ToolsForGroups] ❌ 加入群组 ${i + 1} 失败:`, error);
                    statusDiv.textContent = `群组 ${i + 1} 加入失败: ${error.message}`;
                    await this.sleep(2000);
                }
            }

            // 完成
            if (this.operations.joiningGroups) {
                statusDiv.textContent = `✅ 完成！成功加入 ${processed}/${totalLinks} 个群组`;
                if (typeof toastr !== 'undefined') {
                    toastr.success(`成功加入 ${processed}/${totalLinks} 个群组`);
                }
            }

        } catch (error) {
            console.error('[ToolsForGroups] ❌ 加入流程异常:', error);
            if (typeof toastr !== 'undefined') {
                toastr.error('加入群组失败: ' + error.message);
            }
        } finally {
            this.operations.joiningGroups = false;
        }
    };

    /**
     * 🔨 销毁群组 - WA-JS 版本
     */
    ToolsForGroups.prototype.processDestroyGroups = async function(groupIds) {
        console.log('[ToolsForGroups] 🔨 开始处理销毁群组 (WA-JS)...');
        
        let destroyed = 0;

        try {
            // 确保 WA-JS 已加载
            const waJsReady = await this.ensureWaJs();
            if (!waJsReady) {
                throw new Error('WA-JS 未就绪，无法执行销毁操作');
            }

            for (const groupId of groupIds) {
                try {
                    // ✅ 使用 WA-JS 离开群组
                    await WPP.group.leave(groupId);
                    console.log(`[ToolsForGroups] ✅ 已离开群组: ${groupId}`);
                    
                    destroyed++;
                    
                    await this.sleep(5000); // 等待5秒再处理下一个
                    
                } catch (error) {
                    console.error(`[ToolsForGroups] ❌ 销毁群组失败:`, error);
                }
            }

            if (typeof toastr !== 'undefined') {
                toastr.success(`成功销毁 ${destroyed}/${groupIds.length} 个群组`);
            }
            
        } catch (error) {
            console.error('[ToolsForGroups] ❌ 销毁流程异常:', error);
            if (typeof toastr !== 'undefined') {
                toastr.error('销毁群组失败: ' + error.message);
            }
        }
    };

    /**
     * 📊 获取群组列表 - WA-JS 版本
     */
    ToolsForGroups.prototype.getAllGroups = async function() {
        try {
            const waJsReady = await this.ensureWaJs();
            if (!waJsReady) {
                console.warn('[ToolsForGroups] ⚠️ WA-JS 未就绪，使用备用方法');
                return this.getGroupsData(); // 使用现有的备用方法
            }

            // ✅ 使用 WA-JS 获取所有群组
            const groups = await WPP.group.getAllGroups();
            console.log(`[ToolsForGroups] 📊 通过 WA-JS 获取到 ${groups.length} 个群组`);
            
            return groups.map(group => ({
                value: group.id._serialized || group.id,
                text: group.name || group.subject || group.id._serialized
            }));
            
        } catch (error) {
            console.error('[ToolsForGroups] ❌ 获取群组列表失败:', error);
            return this.getGroupsData(); // 降级到备用方法
        }
    };

    /**
     * 🎲 从双滑块获取随机间隔时间
     * @param {string} sliderId - 滑块元素ID
     * @param {number} defaultMin - 默认最小值（秒）
     * @param {number} defaultMax - 默认最大值（秒）
     * @returns {number} 随机间隔时间（秒）
     */
    ToolsForGroups.prototype.getRandomIntervalFromSlider = function(sliderId, defaultMin = 25, defaultMax = 60) {
        try {
            const sliderElement = document.getElementById(sliderId);
            
            if (sliderElement) {
                // 尝试从 ionRangeSlider 获取值
                const sliderData = jQuery(sliderElement).data('ionRangeSlider');
                
                if (sliderData) {
                    const minVal = sliderData.result.from || defaultMin;
                    const maxVal = sliderData.result.to || defaultMax;
                    
                    console.log(`[ToolsForGroups] 📊 滑块范围: ${minVal}秒 - ${maxVal}秒`);
                    
                    // 在范围内随机选择
                    const randomDelay = Math.floor(Math.random() * (maxVal - minVal + 1)) + minVal;
                    return randomDelay;
                }
                
                // 降级：尝试从 data 属性获取
                const fromAttr = sliderElement.getAttribute('data-from');
                const toAttr = sliderElement.getAttribute('data-to');
                
                if (fromAttr && toAttr) {
                    const minVal = parseInt(fromAttr) || defaultMin;
                    const maxVal = parseInt(toAttr) || defaultMax;
                    
                    console.log(`[ToolsForGroups] 📊 从属性获取范围: ${minVal}秒 - ${maxVal}秒`);
                    
                    const randomDelay = Math.floor(Math.random() * (maxVal - minVal + 1)) + minVal;
                    return randomDelay;
                }
            }
            
            // 使用默认值
            console.log(`[ToolsForGroups] ⚠️ 使用默认间隔范围: ${defaultMin}秒 - ${defaultMax}秒`);
            return Math.floor(Math.random() * (defaultMax - defaultMin + 1)) + defaultMin;
            
        } catch (error) {
            console.error('[ToolsForGroups] ❌ 获取滑块值失败:', error);
            return Math.floor(Math.random() * (defaultMax - defaultMin + 1)) + defaultMin;
        }
    };

    console.log('✅ [ToolsForGroups] WA-JS Operations methods loaded');
}

