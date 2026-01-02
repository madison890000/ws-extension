/**
 * WhatsUp+ Tools for Groups Module - Utilities
 * 群组工具模块工具方法
 */

// 扩展 ToolsForGroups 类的工具方法
if (typeof ToolsForGroups !== 'undefined') {

    /**
     * 开始销毁群组 - 使用内联确认提示，避免弹窗被遮挡
     */
    ToolsForGroups.prototype.startDestroyingGroups = async function() {
        try {
            console.log('🚀 Starting to destroy groups...');
            
            // 检查是否选择了群组
            if (!this.selectizers.destroyGroups || !this.selectizers.destroyGroups.getValue().length) {
                toastr.warning('请选择要销毁的群组');
                return false;
            }
            
            const selectedGroupIds = this.selectizers.destroyGroups.getValue();
            const count = selectedGroupIds.length;
            
            // 使用内联确认提示，避免弹窗被遮挡
            const confirmed = await this.showInlineDestroyConfirm(count);
            
            // 用户点击取消
            if (!confirmed) {
                console.log('用户取消了销毁操作');
                return false;
            }
            
            // 用户确认，开始销毁
            console.log(`用户确认销毁 ${count} 个群组`);
            
            // 如果只有一个群组，使用单个销毁方法
            if (count === 1) {
                await this.executeDestroyGroup(selectedGroupIds[0]);
            } else {
                // 多个群组，逐个销毁
                await this.executeDestroyMultipleGroups(selectedGroupIds);
            }
            
            return false; // 阻止模态框关闭
            
        } catch (error) {
            console.error('❌ Failed to start destroying groups:', error);
            toastr.error('开始销毁群组失败: ' + error.message);
            return false;
        }
    };
    
    /**
     * 显示内联销毁确认提示
     */
    ToolsForGroups.prototype.showInlineDestroyConfirm = function(count) {
        return new Promise((resolve) => {
            // 查找销毁群组标签页
            const destroyTab = document.getElementById('destruirgrupo');
            if (!destroyTab) {
                // 降级到原生 confirm
                resolve(confirm(`确定要销毁 ${count} 个群组吗？此操作不可撤销！`));
                return;
            }
            
            // 移除旧的确认提示（如果存在）
            const oldConfirm = destroyTab.querySelector('.destroy-confirm-inline');
            if (oldConfirm) {
                oldConfirm.remove();
            }
            
            // 创建内联确认提示
            const confirmDiv = document.createElement('div');
            confirmDiv.className = 'destroy-confirm-inline';
            confirmDiv.style.cssText = `
                background: linear-gradient(135deg, #fff3cd 0%, #ffeeba 100%);
                border: 2px solid #ffc107;
                border-radius: 8px;
                padding: 16px;
                margin: 16px 0;
                box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            `;
            confirmDiv.innerHTML = `
                <div style="display: flex; align-items: flex-start; gap: 12px;">
                    <div style="font-size: 24px; color: #856404;">⚠️</div>
                    <div style="flex: 1;">
                        <div style="font-weight: bold; color: #856404; font-size: 16px; margin-bottom: 8px;">
                            即将销毁 ${count} 个群组
                        </div>
                        <div style="color: #856404; font-size: 14px; margin-bottom: 12px;">
                            ⚠️ 警告：此操作不可撤销！<br>
                            群组将被永久删除，您将退出这些群组。
                        </div>
                        <div style="display: flex; gap: 12px;">
                            <button type="button" class="btn btn-danger confirm-destroy-btn" style="padding: 8px 20px;">
                                <i class="mdi mdi-delete-forever"></i> 确认销毁
                            </button>
                            <button type="button" class="btn btn-secondary cancel-destroy-btn" style="padding: 8px 20px;">
                                <i class="mdi mdi-close"></i> 取消
                            </button>
                        </div>
                    </div>
                </div>
            `;
            
            // 插入到按钮组之前
            const buttonGroup = destroyTab.querySelector('.button-group');
            if (buttonGroup) {
                buttonGroup.parentNode.insertBefore(confirmDiv, buttonGroup);
            } else {
                destroyTab.appendChild(confirmDiv);
            }
            
            // 滚动到确认提示
            confirmDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
            
            // 绑定按钮事件
            const confirmBtn = confirmDiv.querySelector('.confirm-destroy-btn');
            const cancelBtn = confirmDiv.querySelector('.cancel-destroy-btn');
            
            const cleanup = () => {
                confirmDiv.remove();
            };
            
            confirmBtn.addEventListener('click', () => {
                cleanup();
                resolve(true);
            });
            
            cancelBtn.addEventListener('click', () => {
                cleanup();
                resolve(false);
                if (typeof toastr !== 'undefined') {
                    toastr.info('已取消销毁操作');
                }
            });
        });
    };

    /**
     * 等待 WPPBridgeClient 就绪
     */
    ToolsForGroups.prototype.waitForBridgeClient = async function(timeout = 5000) {
        if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
            return true;
        }
        
        return new Promise((resolve) => {
            const startTime = Date.now();
            
            const checkReady = () => {
                if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                    resolve(true);
                    return;
                }
                
                if (Date.now() - startTime > timeout) {
                    resolve(false);
                    return;
                }
                
                setTimeout(checkReady, 100);
            };
            
            // 监听就绪事件
            document.addEventListener('wppBridgeClientReady', () => resolve(true), { once: true });
            
            checkReady();
        });
    };

    /**
     * 执行销毁多个群组操作
     */
    ToolsForGroups.prototype.executeDestroyMultipleGroups = async function(groupIds) {
        console.log(`💥 Executing destruction of ${groupIds.length} groups`);
        
        let destroyed = 0;
        let failed = 0;
        const errors = [];
        
        try {
            toastr.info(`开始销毁 ${groupIds.length} 个群组...`);
            
            for (let i = 0; i < groupIds.length; i++) {
                const groupId = groupIds[i];
                const groupName = this.getGroupName(groupId);
                const progress = `${i + 1}/${groupIds.length}`;
                
                console.log(`[${progress}] 正在销毁: ${groupName}`);
                toastr.info(`[${progress}] 正在销毁: ${groupName}`);
                
                try {
                    await this.executeDestroyGroup(groupId);
                    destroyed++;
                    console.log(`✅ [${progress}] 成功销毁: ${groupName}`);
                } catch (error) {
                    failed++;
                    errors.push({ groupId, groupName, error: error.message });
                    console.error(`❌ [${progress}] 销毁失败: ${groupName}`, error);
                }
                
                // 添加延迟，避免操作过快
                if (i < groupIds.length - 1) {
                    await new Promise(resolve => setTimeout(resolve, 2000));
                }
            }
            
            // 显示最终结果（使用 toastr 而不是弹窗，避免遮挡）
            if (failed > 0) {
                toastr.warning(`销毁完成！成功: ${destroyed} 个，失败: ${failed} 个`);
                if (errors.length > 0) {
                    console.log('[DestroyGroups] 失败的群组:', errors);
                }
            } else {
                toastr.success(`销毁完成！成功销毁 ${destroyed} 个群组`);
            }
            
            // 🔄 自动刷新群组列表
            console.log('[DestroyGroups] 🔄 销毁完成，刷新群组列表...');
            await this.refreshGroupListAfterDestroy();
            
        } catch (error) {
            console.error('❌ Failed to destroy multiple groups:', error);
            toastr.error('批量销毁失败: ' + error.message);
        }
    };

    /**
     * 执行销毁群组操作
     */
    ToolsForGroups.prototype.executeDestroyGroup = async function(groupId) {
        console.log('💥 Executing group destruction:', groupId);
        
        try {
            // 发送销毁请求到后台
            this.sendToBackground('DestroyGroup-Send');
            
            const groupName = this.getGroupName(groupId);
            toastr.info(`正在销毁群组: ${groupName}`);
            
            // 等待 WPPBridgeClient 就绪
            console.log('[DestroyGroup] 等待 WPPBridgeClient 就绪...');
            const bridgeReady = await this.waitForBridgeClient(5000);
            console.log('[DestroyGroup] WPPBridgeClient 就绪状态:', bridgeReady);
            
            // 调用已有的 destroySingleGroup 方法（在 tools-for-groups.js 中定义）
            if (typeof this.destroySingleGroup === 'function') {
                const result = await this.destroySingleGroup(groupId);
                
                if (result && result.success) {
                    toastr.success(`群组 "${groupName}" 已成功销毁`);
                    Swal.fire('完成', `群组 "${groupName}" 已成功销毁`, 'success');
                } else {
                    throw new Error(result?.error || '销毁失败');
                }
            } else {
                // 备用方法：直接尝试退出群组
                console.log('[DestroyGroup] destroySingleGroup 方法不可用，使用备用方法');
                
                // 尝试方法1: WPPBridgeClient (首选)
                if (window.WPPBridgeClient && window.WPPBridgeClient.isReady) {
                    console.log('[DestroyGroup] 使用 WPPBridgeClient');
                    const result = await window.WPPBridgeClient.leaveGroup(groupId);
                    if (result && result.success) {
                        toastr.success(`已退出群组: ${groupName}`);
                        Swal.fire('完成', `群组 "${groupName}" 已成功销毁`, 'success');
                        return;
                    }
                    throw new Error('WPPBridgeClient 返回失败');
                }
                // 尝试方法2: WPP.group.leave
                else if (window.WPP?.group?.leave) {
                    await window.WPP.group.leave(groupId);
                    toastr.success(`已退出群组: ${groupName}`);
                    Swal.fire('完成', `群组 "${groupName}" 已成功销毁`, 'success');
                }
                // 尝试方法3: WUPE.group.leave
                else if (window.WUPE?.group?.leave) {
                    await window.WUPE.group.leave(groupId);
                    toastr.success(`已退出群组: ${groupName}`);
                    Swal.fire('完成', `群组 "${groupName}" 已成功销毁`, 'success');
                }
                else {
                    // 列出可用的 API
                    console.log('[DestroyGroup] API 可用性检查:');
                    console.log('  - WPPBridgeClient:', !!window.WPPBridgeClient, 'isReady:', window.WPPBridgeClient?.isReady);
                    console.log('  - WPP.group.leave:', !!window.WPP?.group?.leave);
                    console.log('  - WUPE.group.leave:', !!window.WUPE?.group?.leave);
                    throw new Error('没有可用的 API 来销毁群组，请刷新页面重试');
                }
            }
            
        } catch (error) {
            console.error('❌ Failed to destroy group:', error);
            toastr.error('销毁群组失败: ' + error.message);
        }
    };

    /**
     * 完成编辑群组
     */
    ToolsForGroups.prototype.finishEditingGroups = function() {
        console.log('✅ Finished editing groups');
        
        this.operations.editingGroups = false;
        
        // 显示完成消息
        Swal.fire('完成', '群组编辑操作已完成', 'success');
        
        // 恢复界面
        document.getElementById('corpoautoedita').style.display = 'block';
        document.getElementById('editando').style.display = 'none';
        
        // 重置进度条
        const progressBar = document.getElementById('myB4r22');
        progressBar.style.width = '0%';
        document.getElementById('entrou').innerHTML = '';
        
        // 清理定时器
        this.clearEditTimers();
        
        // 重置编辑表单
        this.resetEditForm();
    };

    /**
     * 停止编辑群组
     */
    ToolsForGroups.prototype.stopEditingGroups = function() {
        console.log('⏹️ Stopping edit groups operation');
        
        this.operations.editingGroups = false;
        
        // 清理定时器
        this.clearEditTimers();
        
        // 恢复界面
        document.getElementById('corpoautoedita').style.display = 'block';
        document.getElementById('editando').style.display = 'none';
        
        // 重置进度条
        const progressBar = document.getElementById('myB4r22');
        progressBar.style.width = '0%';
        document.getElementById('entrou').innerHTML = '';
        
        toastr.info('已停止编辑群组');
    };

    /**
     * 重置编辑表单
     */
    ToolsForGroups.prototype.resetEditForm = function() {
        // 清空输入框
        document.getElementById('edittitulogrupo').value = '';
        document.getElementById('textareadesc').value = '';
        document.getElementById('imagemeditagrupo').value = '';
        
        // 取消所有复选框
        this.hideEditOptions();
        
        // 清空选择器
        if (this.selectizers.editGroups) {
            this.selectizers.editGroups.clear();
        }
        
        if (this.selectizers.adminContacts) {
            this.selectizers.adminContacts.clear();
        }
    };

    /**
     * 停止所有操作
     */
    ToolsForGroups.prototype.stopAllOperations = function() {
        if (this.operations.joiningGroups) {
            this.stopJoiningGroups();
        }
        
        if (this.operations.cloningGroups) {
            this.stopCloningGroups();
        }
        
        if (this.operations.editingGroups) {
            this.stopEditingGroups();
        }
    };

    /**
     * 清理选择器
     */
    ToolsForGroups.prototype.cleanupSelectizers = function() {
        Object.keys(this.selectizers).forEach(key => {
            if (this.selectizers[key]) {
                try {
                    this.selectizers[key].destroy();
                } catch (error) {
                    console.warn(`Failed to destroy selectizer ${key}:`, error);
                }
                this.selectizers[key] = null;
            }
        });
    };

    /**
     * 重置操作状态
     */
    ToolsForGroups.prototype.resetOperationStates = function() {
        this.operations = {
            joiningGroups: false,
            cloningGroups: false,
            editingGroups: false
        };
    };

    /**
     * 清理加入定时器
     */
    ToolsForGroups.prototype.clearJoinTimers = function() {
        if (this.joinTimers) {
            this.joinTimers.forEach(timer => clearTimeout(timer));
            this.joinTimers = [];
        }
    };

    /**
     * 清理克隆定时器
     */
    ToolsForGroups.prototype.clearCloneTimers = function() {
        if (this.cloneTimers) {
            this.cloneTimers.forEach(timer => clearTimeout(timer));
            this.cloneTimers = [];
        }
    };

    /**
     * 清理编辑定时器
     */
    ToolsForGroups.prototype.clearEditTimers = function() {
        if (this.editTimers) {
            this.editTimers.forEach(timer => clearTimeout(timer));
            this.editTimers = [];
        }
    };

    /**
     * 获取滑块值
     */
    ToolsForGroups.prototype.getSliderValue = function(sliderId, property = null) {
        try {
            if (typeof $ !== 'undefined' && $.fn.ionRangeSlider) {
                const slider = $("#" + sliderId).data("ionRangeSlider");
                if (slider && slider.result) {
                    if (property) {
                        return slider.result[property];
                    }
                    return slider.result;
                }
            }
            
            // 返回默认值
            return property === 'from' ? 1 : { from: 25, to: 120 };
            
        } catch (error) {
            console.error('Failed to get slider value:', sliderId, error);
            return property === 'from' ? 1 : { from: 25, to: 120 };
        }
    };

    /**
     * 计算延迟时间
     */
    ToolsForGroups.prototype.calculateDelay = function(index, timeRange) {
        const min = timeRange.from || 25;
        const max = timeRange.to || 120;
        const randomDelay = Math.floor(Math.random() * (max - min + 1) + min);
        return randomDelay * index * 1000; // 转换为毫秒
    };

    /**
     * 获取群组名称
     */
    ToolsForGroups.prototype.getGroupName = function(groupId) {
        try {
            if (typeof WUPE !== 'undefined' && WUPE.chat) {
                return WUPE.chat.getName(groupId) || '未知群组';
            }
            return '未知群组';
        } catch (error) {
            console.error('Failed to get group name:', groupId, error);
            return '未知群组';
        }
    };

    /**
     * 发送消息到后台脚本
     */
    ToolsForGroups.prototype.sendToBackground = function(type, data = {}) {
        try {
            if (typeof chrome !== 'undefined' && chrome.runtime) {
                const message = {
                    tipo: type,
                    ...data
                };
                
                // 添加用户和许可证信息
                if (typeof window.Z !== 'undefined') {
                    const userInfo = (typeof window.mEandMe !== 'undefined' && window.mEandMe !== null && window.mEandMe.user && window.mEandMe.user !== '0000000000') ? 
                        window.mEandMe.user + '_' + window.Z : 
                        'user_' + window.Z;
                    message.user = userInfo;
                }
                
                chrome.runtime.sendMessage(message, (response) => {
                    if (chrome.runtime.lastError) {
                        console.warn('Background message failed:', chrome.runtime.lastError);
                    }
                });
            }
        } catch (error) {
            console.error('Failed to send message to background:', error);
        }
    };

    /**
     * 获取模块状态
     */
    ToolsForGroups.prototype.getStatus = function() {
        return {
            isInitialized: this.isInitialized,
            operations: { ...this.operations },
            hasActiveModal: !!this.currentModal,
            selectizers: Object.keys(this.selectizers).reduce((acc, key) => {
                acc[key] = !!this.selectizers[key];
                return acc;
            }, {})
        };
    };

    /**
     * 清理资源
     */
    ToolsForGroups.prototype.cleanup = function() {
        console.log('🧹 Cleaning up Tools for Groups module...');
        
        // 停止所有操作
        this.stopAllOperations();
        
        // 清理选择器
        this.cleanupSelectizers();
        
        // 关闭模态框
        if (this.currentModal) {
            try {
                // 检查是否是 alertify 对话框（有 close 方法）
                if (typeof this.currentModal.close === 'function') {
                    this.currentModal.close();
                } 
                // 检查是否是 DOM 元素
                else if (this.currentModal instanceof HTMLElement) {
                    this.currentModal.remove();
                }
                // 检查是否有 destroy 方法
                else if (typeof this.currentModal.destroy === 'function') {
                    this.currentModal.destroy();
                }
            } catch (error) {
                console.warn('Failed to close modal:', error);
                // 尝试直接移除 DOM 元素
                try {
                    const modalOverlay = document.getElementById('toolsForGroupsModalOverlay');
                    if (modalOverlay) {
                        modalOverlay.remove();
                    }
                } catch (e) {
                    console.warn('Failed to remove modal overlay:', e);
                }
            }
            this.currentModal = null;
        }
        
        // 重置状态
        this.resetOperationStates();
        this.isProcessing = false;
        
        console.log('✅ Tools for Groups module cleaned up');
    };

    /**
     * 销毁模块
     */
    ToolsForGroups.prototype.destroy = function() {
        console.log('💥 Destroying Tools for Groups module...');
        
        // 清理资源
        this.cleanup();
        
        // 标记为未初始化
        this.isInitialized = false;
        
        console.log('✅ Tools for Groups module destroyed');
    };

    /**
     * 销毁群组后刷新群组列表
     */
    ToolsForGroups.prototype.refreshGroupListAfterDestroy = async function() {
        console.log('[DestroyGroups] 🔄 刷新群组列表...');
        
        try {
            // 显示刷新提示
            toastr.info('正在刷新群组列表...');
            
            // 等待一小段时间让 WhatsApp 更新数据
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // 重新获取群组列表 - 使用正确的方法名
            let groups = [];
            if (typeof this.getGroupsDataAsync === 'function') {
                groups = await this.getGroupsDataAsync();
            } else if (typeof this.getAllGroups === 'function') {
                groups = await this.getAllGroups();
            } else if (typeof this.getGroupsData === 'function') {
                groups = this.getGroupsData();
            } else {
                console.warn('[DestroyGroups] ⚠️ 没有可用的获取群组方法');
                throw new Error('没有可用的获取群组方法');
            }
            
            if (groups && groups.length >= 0) {
                console.log(`[DestroyGroups] ✅ 获取到 ${groups.length} 个群组`);
                
                // 更新销毁群组选择器
                if (this.selectizers.destroyGroups) {
                    this.selectizers.destroyGroups.clearOptions();
                    this.selectizers.destroyGroups.clear();
                    
                    groups.forEach(group => {
                        this.selectizers.destroyGroups.addOption({
                            value: group.id,
                            text: group.name || group.id
                        });
                    });
                    
                    this.selectizers.destroyGroups.refreshOptions(false);
                    console.log('[DestroyGroups] ✅ 销毁群组选择器已更新');
                }
                
                // 同时更新其他选择器（如果存在）
                if (this.selectizers.editGroups) {
                    this.selectizers.editGroups.clearOptions();
                    this.selectizers.editGroups.clear();
                    
                    groups.forEach(group => {
                        this.selectizers.editGroups.addOption({
                            value: group.id,
                            text: group.name || group.id
                        });
                    });
                    
                    this.selectizers.editGroups.refreshOptions(false);
                }
                
                toastr.success(`群组列表已刷新，共 ${groups.length} 个群组`);
            } else {
                console.warn('[DestroyGroups] ⚠️ 获取群组列表失败或为空');
                toastr.warning('刷新群组列表失败，请手动刷新');
            }
            
        } catch (error) {
            console.error('[DestroyGroups] ❌ 刷新群组列表失败:', error);
            toastr.error('刷新群组列表失败: ' + error.message);
        }
    };
}
